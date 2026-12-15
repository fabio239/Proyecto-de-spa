import axios from 'axios'
import { demoApi } from './demoApi'

export const esDemoWeb = import.meta.env.VITE_DEMO_WEB === 'true'
export const canalCitas = 'calacoto-citas-registradas'
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api', timeout: import.meta.env.VITE_PUBLIC_WEB === 'true' ? 30000 : 8000,
  ...(esDemoWeb && { adapter: demoApi })
})
// Una pestaña abierta puede conservar la URL anterior después de renovar el túnel.
if (import.meta.env.VITE_PUBLIC_WEB === 'true' && api.defaults.baseURL.endsWith('.app.lhr.life')) {
  let consulta
  api.interceptors.request.use(async config => {
    consulta ??= fetch('./conexion-spa.txt?v=' + Date.now(), {
      cache: 'no-store', signal: AbortSignal.timeout(5000)
    }).then(async respuesta => {
      const url = (await respuesta.text()).trim()
      if (respuesta.ok && /^https:\/\/[a-z0-9-]+\.app\.lhr\.life$/.test(url)) api.defaults.baseURL = url
    }).catch(() => {}).finally(() => { consulta = null })
    await consulta
    config.baseURL = api.defaults.baseURL
    return config
  })
}
export const consultasDePrueba = Object.freeze(['/salud', '/servicios', '/agenda', '/disponibilidad'])
export function probarConsulta(path, { signal, params } = {}) {
  if (!consultasDePrueba.includes(path)) throw new Error('La consulta no está habilitada en el explorador.')
  return api.get(path, { signal, params })
}
export const obtenerServicios = async () => (await api.get('/servicios')).data
export const obtenerAgenda = async () => (await api.get('/agenda')).data
export async function obtenerMisCitas(token) {
  const { data } = await api.get('/solicitudes', {
    headers: { Authorization: 'Bearer ' + token }, timeout: 30000
  })
  if (!Array.isArray(data)) throw new Error('Respuesta de historial no válida')
  return data
}
export const obtenerHoras = async (servicioId, fecha, signal) => (
  await api.get('/disponibilidad', { params: { servicioId, fecha }, signal })
).data.horas
export const enviarSolicitud = async (solicitud, token) => (
  await api.post('/solicitudes', solicitud, { headers: { Authorization: 'Bearer ' + token }, timeout: 30000 })
).data
export const accederCliente = async (datos, registro) => (
  await api.post(registro ? '/clientes' : '/clientes/sesion', datos)
).data
export const consultarSolicitud = async (folio, token) => (
  await api.get('/solicitudes/' + encodeURIComponent(folio), {
    headers: token ? { Authorization: 'Bearer ' + token } : {}
  })
).data
export const cancelarSolicitud = async folio => (await api.delete('/solicitudes/' + encodeURIComponent(folio))).data
const cabecerasChat = ({ cliente, invitado }) => cliente
  ? { Authorization: 'Bearer ' + cliente }
  : { 'X-Guest-Token': invitado }
export const cargarConsultas = async acceso => (await api.get('/asistente', {
  headers: cabecerasChat(acceso)
})).data
export const enviarConsulta = async (pregunta, acceso) => (await api.post('/asistente', { pregunta }, {
  headers: cabecerasChat(acceso), timeout: 60000
})).data
const esperaAdmin = 30_000
const adminHeaders = clave => ({
  headers: { Authorization: 'Bearer ' + clave },
  timeout: esperaAdmin
})
export const listarCitasAdmin = async clave => (await api.get('/admin/citas', adminHeaders(clave))).data
export const cancelarCitaAdmin = async (folio, clave) => (
  await api.post('/admin/citas/' + encodeURIComponent(folio) + '/cancelar', null, adminHeaders(clave))
).data
export const eliminarCitaAdmin = async (folio, clave) => (
  await api.delete('/admin/citas/' + encodeURIComponent(folio) + '/eliminar', adminHeaders(clave))
).data
export const editarCitaAdmin = async (folio, datos, clave) => (
  await api.patch('/admin/citas/' + encodeURIComponent(folio), datos, adminHeaders(clave))
).data
export const crearCuentaAdmin = async (datos, clave) => (
  await api.post('/admin/cuentas', datos, adminHeaders(clave))
).data
export const ingresarAdmin = async datos => (await api.post('/admin/sesion', datos, { timeout: esperaAdmin })).data
export const cerrarSesionAdmin = async clave => api.delete('/admin/sesion', adminHeaders(clave))
