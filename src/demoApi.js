import { servicios } from '../db.json'
import { respuestaDelCatalogo } from '../shared/respuestaCatalogo.js'

export const demoCliente = { nombre: 'Cliente de prueba', token: 'demo-cliente' }
export const demoAdmin = 'demo-admin'
const horas = ['10:00', '12:00', '15:00', '17:00']
const zonaHoraria = 'America/La_Paz'
const agenda = () => {
  const fechaMinima = new Intl.DateTimeFormat('sv-SE', { timeZone: zonaHoraria }).format(new Date())
  const fin = new Date(fechaMinima + 'T00:00:00Z')
  fin.setUTCDate(fin.getUTCDate() + 30)
  return { fechaMinima, fechaMaxima: fin.toISOString().slice(0, 10), zonaHoraria }
}

export async function demoApi(config) {
  const { url, method, params } = config
  const datos = config.data ? JSON.parse(config.data) : {}
  const responder = (data, status = 200) => ({ data, status, config, headers: {} })
  const error = (status, mensaje) => {
    throw Object.assign(new Error(mensaje), { response: responder({ mensaje }, status) })
  }
  const leer = clave => JSON.parse(localStorage.getItem('bienestar-demo-' + clave) || '[]')
  const guardar = (clave, datos) => localStorage.setItem('bienestar-demo-' + clave, JSON.stringify(datos))
  if (url === '/servicios') return responder(servicios)
  if (url === '/agenda') return responder(agenda())
  if (url === '/asistente') {
    const consultas = leer('chat')
    if (method === 'get') return responder(consultas)
    const pregunta = datos.pregunta?.trim()
    if (!pregunta || pregunta.length > 800) return error(422, 'Escribe una consulta de hasta 800 caracteres.')
    const turno = { id: crypto.randomUUID(), pregunta, respuesta: respuestaDelCatalogo(pregunta, consultas, servicios), estado: 'respondida' }
    guardar('chat', [...consultas, turno].slice(-50))
    return responder(turno, 201)
  }
  const citas = leer('citas')
  const libres = ({ servicioId, fecha }, excluir) => {
    const { fechaMinima, fechaMaxima } = agenda()
    if (!servicios.some(servicio => servicio.id === servicioId) || !/^\d{4}-\d{2}-\d{2}$/.test(fecha) ||
        fecha < fechaMinima || fecha > fechaMaxima) return []
    return horas.filter(hora => new Date(fecha + 'T' + hora + ':00-04:00') > new Date() &&
      !citas.some(cita => cita.id !== excluir && cita.estado !== 'cancelada' &&
        cita.servicioId === servicioId && cita.fecha === fecha && cita.hora === hora))
  }
  if (url === '/disponibilidad') return responder({ horas: libres(params) })
  if (url === '/solicitudes' && method === 'post') {
    const previa = citas.find(cita => cita.referencia === datos.referencia)
    if (previa) return responder(previa)
    if (!libres(datos).includes(datos.hora)) return error(409, 'Ese horario ya no está disponible.')
    const nueva = { ...datos, id: crypto.randomUUID(), estado: 'simulada',
      servicio: servicios.find(servicio => servicio.id === datos.servicioId).nombre }
    guardar('citas', [...citas, nueva])
    return responder(nueva, 201)
  }
  const sesionAdmin = config.headers.get('Authorization') === 'Bearer ' + demoAdmin
  if (url === '/admin/citas' && sesionAdmin) return responder(citas.map(cita => ({
    ...cita, cliente: { nombre: demoCliente.nombre, correo: 'cliente@example.test' }
  })))
  if (url === '/admin/sesion' && method === 'delete') return responder({ cerrado: true })
  const admin = url.match(/^\/admin\/citas\/([^/]+)(?:\/(cancelar|eliminar))?$/)
  const folio = url.match(/^\/solicitudes\/([^/]+)$/)
  if (!admin && !folio) return error(404, 'Esta acción no está disponible en la demostración.')
  if (admin && !sesionAdmin) return error(401, 'Abre primero la administración de prueba.')
  const cita = citas.find(cita => cita.id === (admin ?? folio)[1])
  if (!cita) return error(404, 'No encontramos una cita con ese folio.')
  if (admin?.[2] === 'eliminar' && method === 'delete') {
    guardar('citas', citas.filter(item => item.id !== cita.id))
  } else if (method === 'patch' && admin) {
    if (cita.estado === 'cancelada' || !libres(datos, cita.id).includes(datos.hora)) {
      return error(409, 'No se puede mover la cita a ese horario.')
    }
    Object.assign(cita, { ...datos, servicio: servicios.find(servicio => servicio.id === datos.servicioId).nombre })
    guardar('citas', citas)
  } else if (method === 'delete' || admin?.[2] === 'cancelar') {
    cita.estado = 'cancelada'
    guardar('citas', citas)
  }
  return responder(cita)
}
