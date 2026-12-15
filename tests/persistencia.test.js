import { test } from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { query } from '../database/index.js'

// Ejecutar desde la raíz con node --test tests/persistencia.test.js en Windows con LocalDB.
test('el historial se conserva tras reiniciar y solo lo puede leer su titular', async () => {
  const db = 'BienestarTest' + randomUUID().replaceAll('-', '')
  const conexion = 'Server=(localdb)\\MSSQLLocalDB;Integrated Security=true;TrustServerCertificate=true;Database='
  const env = { ...process.env, SPA_SQL_CONNECTION: conexion + db, SPA_ADMIN_KEY: randomUUID() }
  const puerto = 31984
  let proceso
  async function iniciar() {
    proceso = spawn(process.execPath, ['server.js', '--host', '127.0.0.1', '--port', String(puerto)], {
      env, stdio: ['ignore', 'pipe', 'inherit']
    })
    await Promise.race([
      once(proceso.stdout, 'data'),
      once(proceso, 'exit').then(() => { throw Error('La API de prueba no inició') })
    ])
  }
  async function detener() {
    if (!proceso || proceso.exitCode !== null || proceso.signalCode !== null) return
    const fin = once(proceso, 'exit')
    proceso.kill()
    await fin
  }
  async function api(ruta, datos, token, estado = 200) {
    const res = await fetch('http://127.0.0.1:' + puerto + ruta, {
      method: datos ? 'POST' : 'GET',
      headers: { 'Content-Type': 'application/json', ...(token && { Authorization: 'Bearer ' + token }) },
      body: datos ? JSON.stringify(datos) : undefined
    })
    assert.equal(res.status, estado, ruta)
    return res.json()
  }
  await query('CREATE DATABASE [' + db + ']', {}, conexion + 'master')
  try {
    await iniciar()
    const credenciales = { correo: 'titular@example.invalid', clave: randomUUID() }
    const titular = await api('/clientes', { ...credenciales, nombre: 'Prueba titular' }, null, 201)
    const { fechaMaxima: fecha } = await api('/agenda')
    const cita = await api('/solicitudes', {
      servicioId: 'sauna', fecha, hora: '15:00', telefono: '+59170000000'
    }, titular.token, 201)
    await detener()
    await iniciar()
    await api('/solicitudes', null, null, 401)
    const otra = await api('/clientes', {
      nombre: 'Otra cuenta', correo: 'otra@example.invalid', clave: randomUUID()
    }, null, 201)
    assert.deepEqual(await api('/solicitudes', null, otra.token), [])
    const sesion = await api('/clientes/sesion', credenciales)
    assert.deepEqual(await api('/solicitudes', null, sesion.token), [cita])
    const admin = await api('/admin/citas', null, env.SPA_ADMIN_KEY)
    assert.equal(admin.find(item => item.id === cita.id)?.cliente.telefono, '+59170000000')
  } finally {
    await detener()
    await query('DROP DATABASE [' + db + ']', {}, conexion + 'master')
  }
})
