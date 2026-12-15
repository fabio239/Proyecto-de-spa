import { createServer } from 'node:http'
import { normalizarTelefono } from './shared/telefono.js'
import { readFile } from 'node:fs/promises'
import { randomUUID, scrypt, timingSafeEqual } from 'node:crypto'
import { parseArgs, promisify } from 'node:util'
import { initialize, query, cita, origenCita } from './database/index.js'
import { consultarAsistente, historialAsistente } from './database/asistente.js'
import { accesoAdmin, cuentaAdmin, digest, editarCita, eliminarCita } from './database/admin.js'
import { errorApi } from './shared/erroresApi.js'

const { values } = parseArgs({ options: {
  host: { type: 'string', default: '127.0.0.1' },
  port: { type: 'string', default: process.env.PORT || '3001' },
  db: { type: 'string', default: 'db.json' },
  'init-db': { type: 'boolean' }
} })
const derivarClave = promisify(scrypt)
const origenesWeb = new Set((process.env.SPA_WEB_ORIGINS ?? '').split(',').map(origen => origen.trim()).filter(Boolean))
const adminKey = process.env.SPA_ADMIN_KEY || await readFile('.admin-key', 'utf8')
  .then(value => value.trim())
  .catch(error => {
    if (error.code !== 'ENOENT') throw error
    return ''
  })
await initialize(values.db, adminKey ? digest(adminKey).toString('hex') : null)
if (values['init-db']) {
  console.log('Base de datos inicializada.')
  process.exit(0)
}
const catalogo = () => query('SELECT id, nombre, descripcion, duracion, precio FROM dbo.Servicios ORDER BY orden')
const horarios = ['10:00', '12:00', '15:00', '17:00']
const zonaHoraria = 'America/La_Paz'
const formatoFecha = new Intl.DateTimeFormat('sv-SE', { timeZone: zonaHoraria })
function reply(res, status, value) {
  if (status === 429) res.setHeader('Retry-After', '60')
  const body = JSON.stringify(status < 400 ? value : {
    ...value,
    ...errorApi(status, value.mensaje, res.getHeader('X-Request-Id'))
  })
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff'
  })
  res.end(body)
}

function agenda() {
  const fechaMinima = formatoFecha.format(new Date())
  const max = new Date(fechaMinima + 'T00:00:00Z')
  max.setUTCDate(max.getUTCDate() + 30)
  return { fechaMinima, fechaMaxima: max.toISOString().slice(0, 10), zonaHoraria }
}

function fechaValida(fecha, rango) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha) || fecha < rango.fechaMinima || fecha > rango.fechaMaxima) return false
  const parsed = new Date(fecha + 'T00:00:00Z')
  return !Number.isNaN(parsed.valueOf()) && parsed.toISOString().slice(0, 10) === fecha
}

async function horasLibres(servicioId, fecha) {
  const ocupadas = await query(`SELECT CONVERT(char(5), hora, 108) AS hora FROM dbo.Solicitudes
    WHERE servicioId = @servicioId AND fecha = @fecha AND estado <> N'cancelada'`, { servicioId, fecha })
  return horarios.filter(hora =>
    new Date(fecha + 'T' + hora + ':00-04:00') > new Date() &&
    !ocupadas.some(s => s.hora === hora)
  )
}

async function sesionCliente(req) {
  const token = req.headers.authorization?.match(/^Bearer (\S+)$/)?.[1]
  if (!token) return null
  const [sesion] = await query('SELECT clienteId FROM dbo.Sesiones WHERE hash = @hash AND vence > SYSUTCDATETIME()',
    { hash: digest(token).toString('hex') })
  return sesion
}

async function accesoAsistente(req) {
  if (req.headers.authorization) return sesionCliente(req)
  const token = req.headers['x-guest-token']
  if (typeof token !== 'string' || !/^[\da-f]{32}$/.test(token)) return null
  return { invitadoHash: digest(token).toString('hex') }
}

async function cancelarSolicitud(folio) {
  const [solicitud] = await query(`UPDATE dbo.Solicitudes SET estado = N'cancelada' WHERE id = @folio;
    SELECT ${cita} ${origenCita} WHERE s.id = @folio;`, { folio })
  if (!solicitud) return [404, { mensaje: 'No encontramos una solicitud con ese folio.' }]
  return [200, solicitud]
}

async function cuentaCliente(pathname, datos) {
  const telefono = normalizarTelefono(datos?.telefono)
  if (pathname === '/clientes' && telefono === false) {
    return [422, { mensaje: 'Ingresa un teléfono de 7 a 15 dígitos o deja el campo vacío.' }]
  }
  const nombre = typeof datos?.nombre === 'string' ? datos.nombre.trim() : ''
  const correo = typeof datos?.correo === 'string' ? datos.correo.trim().toLowerCase() : ''
  const clave = datos?.clave
  const registro = pathname === '/clientes'
  if (correo.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo) ||
      typeof clave !== 'string' || clave.length < 8 || clave.length > 128 ||
      (registro && (nombre.length < 2 || nombre.length > 100))) {
    return [422, { mensaje: 'Revisa tus datos. La contraseña debe tener entre 8 y 128 caracteres.' }]
  }
  let [cliente] = registro ? [] : await query('SELECT id, nombre, telefono, sal, hash FROM dbo.Clientes WHERE correo = @correo', { correo })
  const sal = registro ? randomUUID() : cliente?.sal ?? 'sin-cuenta'
  const hash = await derivarClave(clave, sal, 64)
  if (registro) {
    const [nuevo] = await query(`BEGIN TRY
      INSERT dbo.Clientes (id, nombre, correo, sal, hash, telefono) VALUES (@id, @nombre, @correo, @sal, @hash, NULLIF(@telefono, N''));
    END TRY BEGIN CATCH
      IF ERROR_NUMBER() NOT IN (2601, 2627) THROW;
    END CATCH;
    SELECT id, nombre, telefono FROM dbo.Clientes WHERE id = @id;`,
    { id: randomUUID(), nombre, correo, telefono: telefono ?? '', sal, hash: hash.toString('hex') })
    cliente = nuevo
    if (!cliente) return [409, { mensaje: 'Ese correo ya está registrado. Inicia sesión.' }]
  } else if (!cliente || !timingSafeEqual(hash, Buffer.from(cliente.hash, 'hex'))) {
    return [401, { mensaje: 'Correo o contraseña incorrectos.' }]
  }
  const token = randomUUID()
  await query(`DELETE dbo.Sesiones WHERE vence <= SYSUTCDATETIME();
    INSERT dbo.Sesiones VALUES (@hash, @clienteId, DATEADD(hour, 8, SYSUTCDATETIME()));`,
    { hash: digest(token).toString('hex'), clienteId: cliente.id })
  return [registro ? 201 : 200, { token, nombre: cliente.nombre, telefono: cliente.telefono }]
}

async function guardarSolicitud({ servicioId, fecha, hora, referencia, clienteId, telefono }) {
  const id = randomUUID()
  const [anterior] = await query(`
    BEGIN TRY
      IF @instante > SYSUTCDATETIME()
        INSERT dbo.Solicitudes (id, servicioId, fecha, hora, referencia, clienteId, estado, nombreRegistrado, telefonoCita)
          SELECT @id, @servicioId, @fecha, @hora, @referencia, id, N'simulada', nombre, COALESCE(@telefono, telefono)
          FROM dbo.Clientes WHERE id = @clienteId;
    END TRY BEGIN CATCH
      IF ERROR_NUMBER() NOT IN (2601, 2627) THROW;
    END CATCH;
    SELECT ${cita} ${origenCita} WHERE s.clienteId = @clienteId AND s.referencia = @referencia;`,
    { id, servicioId, fecha, hora, referencia, clienteId, telefono, instante: new Date(fecha + 'T' + hora + ':00-04:00').toISOString().slice(0, -1) })
  if (anterior) {
    if (anterior.servicioId === servicioId && anterior.fecha === fecha && anterior.hora === hora) return [anterior.id === id ? 201 : 200, anterior]
    return [409, { mensaje: 'La referencia ya pertenece a otra solicitud.' }]
  }
  return [409, { mensaje: 'El horario ya no está disponible. Elige otro.' }]
}

createServer(async (req, res) => {
  const solicitudId = randomUUID()
  res.setHeader('X-Request-Id', solicitudId)
  const origenPermitido = origenesWeb.has(req.headers.origin)
  if (origenesWeb.size) res.setHeader('Vary', 'Origin')
  if (origenPermitido) {
    res.setHeader('Access-Control-Allow-Origin', req.headers.origin)
    res.setHeader('Access-Control-Expose-Headers', 'X-Request-Id, Retry-After')
  }
  let url
  try {
    url = new URL(req.url, 'http://localhost')
  } catch {
    return reply(res, 400, { mensaje: 'La dirección de la solicitud no es válida.' })
  }
  const { pathname } = url
  const methods = {
    '/salud': 'GET, HEAD',
    '/servicios': 'GET',
    '/agenda': 'GET',
    '/disponibilidad': 'GET',
    '/solicitudes': 'GET, POST',
    '/clientes': 'POST',
    '/clientes/sesion': 'POST'
  }
  const folio = pathname.match(/^\/solicitudes\/([A-Za-z0-9_-]{1,80})$/)?.[1]
  const [, adminFolio, adminAccion] = pathname.match(/^\/admin\/citas\/([A-Za-z0-9_-]{1,80})(?:\/(cancelar|eliminar))?$/) ?? []
  const listaAdmin = pathname === '/admin/citas'
  const registroAdmin = pathname === '/admin/cuentas'
  const sesionAdmin = pathname === '/admin/sesion'
  const chat = pathname === '/asistente'
  const allowed = chat ? 'GET, POST' : listaAdmin ? 'GET' :
    sesionAdmin ? 'POST, DELETE' : registroAdmin || adminAccion === 'cancelar' ? 'POST' :
    adminAccion === 'eliminar' ? 'DELETE' : adminFolio ? 'PATCH, DELETE' :
    folio ? 'GET, DELETE' : Object.hasOwn(methods, pathname) ? methods[pathname] : null
  if (!allowed) return reply(res, 404, { mensaje: 'Ruta no encontrada.' })
  if (req.method === 'OPTIONS' && origenPermitido && allowed.split(', ').includes(req.headers['access-control-request-method'])) {
    res.writeHead(204, {
      'Access-Control-Allow-Methods': allowed,
      'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Guest-Token'
    })
    return res.end()
  }
  if (!allowed.split(', ').includes(req.method)) {
    res.setHeader('Allow', allowed)
    return reply(res, 405, { mensaje: 'Método no permitido.' })
  }
  try {
    if (pathname === '/salud') return reply(res, 200, { estado: 'operativo', alcance: 'http' })
    if (pathname === '/solicitudes' && req.method === 'GET') {
      const sesion = await sesionCliente(req)
      if (!sesion) return reply(res, 401, { mensaje: 'Inicia sesión para ver tus citas.' })
      const historial = await query(`SELECT ${cita} ${origenCita}
        WHERE s.clienteId = @clienteId ORDER BY s.fecha DESC, s.hora DESC, s.id`,
        { clienteId: sesion.clienteId })
      return reply(res, 200, historial)
    }
    if (chat && req.method === 'GET') {
      const acceso = await accesoAsistente(req)
      if (!acceso) return reply(res, 401, { mensaje: 'No se pudo abrir la conversación.' })
      return reply(res, 200, await historialAsistente(acceso))
    }
    if ((listaAdmin || adminFolio || registroAdmin) && !(await accesoAdmin(req))) {
      return reply(res, 401, { mensaje: 'Acceso de administración no válido.' })
    }
    if (listaAdmin) {
      const filas = await query(`SELECT ${cita}, COALESCE(c.nombre, s.nombreRegistrado) AS nombre, c.correo,
        COALESCE(s.telefonoCita, c.telefono) AS telefono ${origenCita}
        LEFT JOIN dbo.Clientes c ON c.id = s.clienteId ORDER BY s.fecha, s.hora`)
      const citas = filas.map(({ nombre, correo, telefono, ...solicitud }) => ({
        ...solicitud, cliente: nombre ? { nombre, correo, telefono } : null
      }))
      return reply(res, 200, citas)
    }
    if (adminAccion === 'eliminar') return reply(res, ...(await eliminarCita(adminFolio)))
    if (adminFolio && (adminAccion === 'cancelar' || req.method === 'DELETE')) {
      return reply(res, ...(await cancelarSolicitud(adminFolio)))
    }
    if (sesionAdmin && req.method === 'DELETE') {
      const token = req.headers.authorization?.match(/^Bearer (\S+)$/)?.[1]
      if (token) await query('DELETE dbo.SesionesAdmin WHERE hash = @hash', { hash: digest(token).toString('hex') })
      return reply(res, 200, { cerrado: true })
    }
    if (folio) {
      if (req.method === 'DELETE') return reply(res, ...(await cancelarSolicitud(folio)))
      const sesion = await sesionCliente(req)
      const [solicitud] = await query(`SELECT ${cita}, c.nombre AS nombreCliente ${origenCita}
        LEFT JOIN dbo.Clientes c ON c.id = s.clienteId AND c.id = @clienteId
        WHERE s.id = @folio`, { folio, clienteId: sesion?.clienteId ?? null })
      if (!solicitud) return reply(res, 404, { mensaje: 'No encontramos una solicitud con ese folio.' })
      if (!solicitud.nombreCliente) delete solicitud.nombreCliente
      return reply(res, 200, solicitud)
    }
    if (pathname === '/servicios') return reply(res, 200, await catalogo())
    if (pathname === '/agenda') return reply(res, 200, agenda())
    if (pathname === '/disponibilidad') {
      const servicioId = url.searchParams.get('servicioId')
      const fecha = url.searchParams.get('fecha')
      if (!fechaValida(fecha, agenda()) || !(await catalogo()).some(s => s.id === servicioId)) {
        return reply(res, 422, { mensaje: 'Selecciona un servicio y una fecha válidos.' })
      }
      return reply(res, 200, { horas: await horasLibres(servicioId, fecha) })
    }
    if (req.headers['content-type']?.split(';')[0].trim().toLowerCase() !== 'application/json') {
      return reply(res, 415, { mensaje: 'Envía la solicitud como JSON.' })
    }
    const limite = chat ? 8192 : 4096
    const chunks = []
    let recibidos = 0
    if (Number(req.headers['content-length']) <= limite || req.headers['content-length'] === undefined) {
      for await (const chunk of req.iterator({ destroyOnReturn: false })) {
        recibidos += chunk.length
        if (recibidos > limite) break
        chunks.push(chunk)
      }
    } else {
      recibidos = limite + 1
    }
    if (recibidos > limite) {
      res.setHeader('Connection', 'close')
      return reply(res, 413, { mensaje: 'Solicitud demasiado grande.' })
    }
    let datos
    try { datos = JSON.parse(Buffer.concat(chunks, recibidos).toString('utf8')) } catch {
      return reply(res, 400, { mensaje: 'El JSON no es válido.' })
    }
    if (registroAdmin || sesionAdmin) return reply(res, ...(await cuentaAdmin(datos, registroAdmin)))
    if (adminFolio) {
      const { servicioId, fecha, hora } = datos ?? {}
      if (!(await catalogo()).some(s => s.id === servicioId) || !fechaValida(fecha, agenda()) ||
          !horarios.includes(hora) || new Date(fecha + 'T' + hora + ':00-04:00') <= new Date()) {
        return reply(res, 422, { mensaje: 'Elige un servicio y un horario futuro dentro de la agenda.' })
      }
      return reply(res, ...(await editarCita(adminFolio, { servicioId, fecha, hora })))
    }
    if (pathname === '/clientes' || pathname === '/clientes/sesion') return reply(res, ...(await cuentaCliente(pathname, datos)))
    if (chat) {
      const acceso = await accesoAsistente(req)
      if (!acceso) return reply(res, 401, { mensaje: 'No se pudo abrir la conversación.' })
      return reply(res, ...(await consultarAsistente(acceso, datos, catalogo)))
    }
    const sesion = await sesionCliente(req)
    if (!sesion) return reply(res, 401, { mensaje: 'Inicia sesión para registrar la cita.' })
    const { servicioId, fecha, hora, referencia = randomUUID() } = datos ?? {}
    if (!(await catalogo()).some(s => s.id === servicioId) || !fechaValida(fecha, agenda()) ||
        !horarios.includes(hora) || typeof referencia !== 'string' || !/^[a-zA-Z0-9-]{1,80}$/.test(referencia)) {
      return reply(res, 422, { mensaje: 'Revisa el servicio, la fecha y el horario.' })
    }
    const telefono = normalizarTelefono(datos?.telefono)
    if (telefono === false) return reply(res, 422, { mensaje: 'Ingresa un teléfono de 7 a 15 dígitos.' })
    reply(res, ...(await guardarSolicitud({ servicioId, fecha, hora, referencia, telefono, clienteId: sesion.clienteId })))
  } catch (error) {
    console.error(`[${solicitudId}] Error al procesar la solicitud:`, error)
    if (!res.headersSent && !res.destroyed) reply(res, 500, { mensaje: 'No se pudo completar la operación.' })
  }
}).listen(Number(values.port), values.host, () => {
  console.log('API Bienestar: http://' + values.host + ':' + values.port)
})
