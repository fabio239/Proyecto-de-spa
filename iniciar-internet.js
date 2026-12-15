import { execFileSync, spawn } from 'node:child_process'
import { mkdirSync, readFileSync, writeFileSync, openSync, closeSync, existsSync, watchFile } from 'node:fs'
import { setTimeout as esperar } from 'node:timers/promises'

const ejecutar = (cmd, ...args) => execFileSync(cmd, args, { encoding: 'utf8' }).trim()
const git = (...args) => ejecutar('git', ...args)
const archivo = 'conexion-spa.txt'
const logTunel = 'tmp/conexion.log'
const origen = 'https://fabio239.github.io'
const leer = ruta => readFileSync(ruta, 'utf8').trim()
mkdirSync('tmp', { recursive: true })

function iniciar(cmd, args, log) {
  const fd = openSync('tmp/' + log, 'w')
  const proceso = spawn(cmd, args, { windowsHide: true, detached: true, stdio: ['ignore', fd, fd] })
  closeSync(fd)
  proceso.unref()
  return proceso
}

async function disponible(url) {
  try {
    const r = await fetch(url, { headers: { Origin: origen }, signal: AbortSignal.timeout(15000), redirect: 'error' })
    return r.ok && (url.endsWith('/agenda') ? !!(await r.json()).fechaMinima : (await r.text()).includes('admin.js'))
  } catch { return false }
}

async function preparar(url, args, log) {
  if (await disponible(url)) return
  iniciar(process.execPath, args, log)
  for (let i = 0; i < 30; i++) {
    await esperar(1000)
    if (await disponible(url)) return
  }
  throw Error('No se pudo iniciar el servicio. Revisa tmp/' + log)
}

function ultimaUrl() {
  if (!existsSync(logTunel)) return
  return leer(logTunel).match(/https:\/\/[a-z0-9-]+\.app\.lhr\.life\b/g)?.at(-1)
}

function publicar(url) {
  if (url === leer(archivo)) return
  git('fetch', 'origin', 'main')
  if (git('branch', '--show-current') !== 'main' || git('rev-parse', 'HEAD') !== git('rev-parse', 'origin/main') ||
      git('status', '--porcelain', '--', archivo)) throw Error('Sincroniza main antes de renovar la URL.')
  writeFileSync(archivo, url + '\n')
  git('commit', '-m', 'chore: renueva la conexión temporal de reservas', '--', archivo)
  git('push', 'origin', 'main')
  console.log('URL renovada. Espera a que GitHub Pages termine de publicar y recarga la web.')
}

async function conectar() {
  console.log('Iniciando Docker y el sistema de reservas...')
  await preparar('http://127.0.0.1:3001/agenda', ['server.js'], 'api.log')
  await preparar('http://127.0.0.1:5173/admin.html', ['node_modules/vite/bin/vite.js', '--host', '127.0.0.1', '--strictPort'], 'web.log')
  console.log('Citas locales: http://127.0.0.1:5173/#/cuenta')
  ejecutar('docker', 'desktop', 'start')
  ejecutar('docker', 'compose', '-p', 'bienestar', 'up', '-d', '--wait', '--wait-timeout', '60')
  const actual = ultimaUrl()
  if (actual && await disponible(actual + '/agenda')) return publicar(actual)
  const ssh = iniciar('ssh.exe', ['-F', 'NUL', '-o', 'BatchMode=yes', '-o', 'IdentityFile=none',
    '-o', 'IdentitiesOnly=yes', '-o', 'StrictHostKeyChecking=accept-new', '-o', 'UserKnownHostsFile=tmp/spa_hosts',
    '-o', 'ServerAliveInterval=30', '-o', 'ExitOnForwardFailure=yes', '-T', '-R', '80:127.0.0.1:31880', 'nokey@localhost.run'], 'conexion.log')
  for (let i = 0; i < 20; i++) {
    await esperar(1500)
    const url = ultimaUrl()
    if (!url || !await disponible(url + '/agenda')) continue
    return publicar(url)
  }
  ssh.kill()
  throw Error('No se pudo verificar el túnel. Revisa tmp/conexion.log.')
}

// El proveedor puede renovar el dominio sin terminar la conexión SSH.
// Solo se sigue el registro de esta sesión mientras el iniciador está abierto.
function seguirTunel() {
  console.log('Mantén abierta esta ventana. Los cambios de dirección se publicarán en GitHub. Ctrl+C para dejar de seguir el túnel.')
  let verificando = false
  async function revisar() {
    if (verificando) return
    verificando = true
    try {
      for (let intento = 0; intento < 4; intento++) {
        const url = ultimaUrl()
        if (!url || url === leer(archivo)) return
        if (await disponible(url + '/agenda') && url === ultimaUrl()) return publicar(url)
        await esperar(3000)
      }
      console.warn('No se pudo comprobar la nueva dirección. Las citas locales siguen en SQL Server.')
    } catch (error) {
      console.error(error.message)
    } finally {
      verificando = false
    }
  }
  watchFile(logTunel, { interval: 3000 }, revisar)
  revisar()
}

conectar().then(() => {
  console.log('Clientes: ' + origen + '/Proyecto-de-spa/\nAdministración: http://127.0.0.1:5173/admin.html')
  if (process.argv.includes('--seguir')) seguirTunel()
})
  .catch(error => { console.error(error.message); process.exitCode = 1 })
