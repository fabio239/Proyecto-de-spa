import { normalizarTelefono } from '../shared/telefono.js'
import { servicios } from '../db.json'
import { respuestaDelCatalogo } from '../shared/respuestaCatalogo.js'
import { errorApi } from '../shared/erroresApi.js'

export const demoCliente = { nombre: 'Cliente de prueba', token: 'demo-cliente' }
const datosClienteDePrueba = { id: demoCliente.token, nombre: demoCliente.nombre, correo: 'cliente@example.test' }
const sesionesCliente = new Map()
const horas = ['10:00', '12:00', '15:00', '17:00']
const zonaHoraria = 'America/La_Paz'
const agenda = () => {
  const fechaMinima = new Intl.DateTimeFormat('sv-SE', { timeZone: zonaHoraria }).format(new Date())
  const fin = new Date(fechaMinima + 'T00:00:00Z')
  fin.setUTCDate(fin.getUTCDate() + 30)
  return { fechaMinima, fechaMaxima: fin.toISOString().slice(0, 10), zonaHoraria }
}

async function derivarClave(clave, sal) {
  const codificador = new TextEncoder()
  const material = await crypto.subtle.importKey('raw', codificador.encode(clave), 'PBKDF2', false, ['deriveBits'])
  const hash = await crypto.subtle.deriveBits({
    name: 'PBKDF2', hash: 'SHA-256', salt: codificador.encode(sal), iterations: 600_000
  }, material, 256)
  return btoa(String.fromCharCode(...new Uint8Array(hash)))
}

export async function demoApi(config) {
  const { url, method, params } = config
  const datos = config.data ? JSON.parse(config.data) : {}
  const solicitudId = globalThis.crypto?.randomUUID?.()
  const headers = { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }
  if (solicitudId) headers['x-request-id'] = solicitudId
  const responder = (data, status = 200) => ({ data, status, config, headers })
  const error = (status, mensaje) => {
    throw Object.assign(new Error(mensaje), { response: responder(errorApi(status, mensaje, solicitudId), status) })
  }
  const leer = clave => JSON.parse(localStorage.getItem('bienestar-demo-' + clave) || '[]')
  const guardar = (clave, datos) => localStorage.setItem('bienestar-demo-' + clave, JSON.stringify(datos))
  if (url === '/salud' && method === 'get') return responder({ estado: 'operativo', alcance: 'simulacion' })
  if (url === '/servicios') return responder(servicios)
  if (url === '/agenda') return responder(agenda())
  if (method === 'post' && (url === '/clientes' || url === '/clientes/sesion')) {
    const registro = url === '/clientes'
    const nombre = typeof datos.nombre === 'string' ? datos.nombre.trim() : ''
    const correo = typeof datos.correo === 'string' ? datos.correo.trim().toLowerCase() : ''
    const { clave } = datos
    if (correo.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo) ||
        typeof clave !== 'string' || clave.length < 8 || clave.length > 128 ||
        (registro && (nombre.length < 2 || nombre.length > 100))) {
      return error(422, 'Revisa tus datos. La contraseña debe tener entre 8 y 128 caracteres.')
    }
    let cliente = leer('clientes').find(item => item.correo === correo)
    if (registro) {
      if (cliente) return error(409, 'Ese correo ya está registrado. Inicia sesión.')
      const sal = crypto.randomUUID()
      const hash = await derivarClave(clave, sal)
      const clientes = leer('clientes')
      if (clientes.some(item => item.correo === correo)) return error(409, 'Ese correo ya está registrado. Inicia sesión.')
      const telefono = normalizarTelefono(datos.telefono)
      if (telefono === false) return error(422, 'Ingresa un teléfono de 7 a 15 dígitos o deja el campo vacío.')
      cliente = { id: crypto.randomUUID(), nombre, correo, telefono, sal, hash }
      guardar('clientes', [...clientes, cliente])
    } else if (!cliente || await derivarClave(clave, cliente.sal) !== cliente.hash) {
      return error(401, 'Correo o contraseña incorrectos.')
    }
    const token = crypto.randomUUID()
    sesionesCliente.set(token, { id: cliente.id, nombre: cliente.nombre, correo: cliente.correo, telefono: cliente.telefono })
    return responder({ id: cliente.id, nombre: cliente.nombre, telefono: cliente.telefono, token }, registro ? 201 : 200)
  }
  const autorizacion = config.headers.get('Authorization')
  const cliente = sesionesCliente.get(autorizacion?.replace(/^Bearer /, ''))
  if (url === '/asistente') {
    const historial = cliente ? 'chat-' + cliente.id : 'chat'
    const consultas = leer(historial)
    if (method === 'get') return responder(consultas)
    const pregunta = datos.pregunta?.trim()
    if (!pregunta || pregunta.length > 800) return error(422, 'Escribe una consulta de hasta 800 caracteres.')
    const turno = { id: crypto.randomUUID(), pregunta, respuesta: respuestaDelCatalogo(pregunta, consultas, servicios), estado: 'respondida' }
    guardar(historial, [...consultas, turno].slice(-50))
    return responder(turno, 201)
  }
  const citas = leer('citas')
  if (url === '/solicitudes' && method === 'get') {
    if (!cliente) return error(401, 'Inicia sesión para ver tus citas.')
    return responder(citas.filter(cita => cita.cliente?.id === cliente.id)
      .map(({ id, servicioId, servicio, fecha, hora, estado }) => ({ id, servicioId, servicio, fecha, hora, estado }))
      .sort((a, b) => (b.fecha + b.hora).localeCompare(a.fecha + a.hora)))
  }
  const libres = ({ servicioId, fecha }) => {
    const { fechaMinima, fechaMaxima } = agenda()
    if (!servicios.some(servicio => servicio.id === servicioId) || !/^\d{4}-\d{2}-\d{2}$/.test(fecha) ||
        fecha < fechaMinima || fecha > fechaMaxima) return []
    return horas.filter(hora => new Date(fecha + 'T' + hora + ':00-04:00') > new Date() &&
      !citas.some(cita => cita.estado !== 'cancelada' &&
        cita.servicioId === servicioId && cita.fecha === fecha && cita.hora === hora))
  }
  if (url === '/disponibilidad') return responder({ horas: libres(params) })
  if (url === '/solicitudes' && method === 'post') {
    const solicitante = cliente ?? (autorizacion === 'Bearer ' + demoCliente.token ? datosClienteDePrueba : null)
    if (!solicitante) return error(401, 'Inicia sesión para solicitar una cita.')
    const previa = citas.find(cita => cita.referencia === datos.referencia &&
      (cita.cliente?.id ?? datosClienteDePrueba.id) === solicitante.id)
    if (previa) {
      const { cliente, ...cita } = previa
      return responder(cita)
    }
    if (!libres(datos).includes(datos.hora)) return error(409, 'Ese horario ya no está disponible.')
    const telefono = normalizarTelefono(datos.telefono)
    if (telefono === false) return error(422, 'Ingresa un teléfono de 7 a 15 dígitos.')
    const { servicioId, fecha, hora, referencia } = datos
    const nueva = { servicioId, fecha, hora, referencia, id: crypto.randomUUID(), estado: 'simulada',
      servicio: servicios.find(servicio => servicio.id === datos.servicioId).nombre }
    guardar('citas', [...citas, { ...nueva, cliente: { ...solicitante, telefono: telefono ?? solicitante.telefono } }])
    return responder(nueva, 201)
  }
  const folio = url.match(/^\/solicitudes\/([^/]+)$/)
  if (!folio) return error(404, 'Esta acción no está disponible en la demostración.')
  const cita = citas.find(cita => cita.id === folio[1])
  if (!cita) return error(404, 'No encontramos una cita con ese folio.')
  if (method === 'delete') {
    cita.estado = 'cancelada'
    guardar('citas', citas)
  }
  const { cliente: titular, ...citaPublica } = cita
  if (cliente && cliente.id === titular?.id) citaPublica.nombreCliente = titular.nombre
  return responder(citaPublica)
}
