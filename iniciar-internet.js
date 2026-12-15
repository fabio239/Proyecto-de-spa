import { execFileSync, spawn } from 'node:child_process'
import { mkdirSync, readFileSync, writeFileSync, openSync, closeSync, existsSync } from 'node:fs'
import { setTimeout as esperar } from 'node:timers/promises'

const ejecutar = (cmd, ...args) => execFileSync(cmd, args, { encoding: 'utf8' }).trim()
const git = (...args) => ejecutar('git', ...args)
const archivo = 'conexion-spa.txt'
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

async function conectar() {
  console.log('Iniciando Docker y el sistema de reservas...')
  ejecutar('docker', 'desktop', 'start')
  await preparar('http://127.0.0.1:3001/agenda', ['server.js'], 'api.log')
  await preparar('http://127.0.0.1:5173/admin.html', ['node_modules/vite/bin/vite.js', '--host', '127.0.0.1', '--strictPort'], 'web.log')
  ejecutar('docker', 'compose', '-p', 'bienestar', 'up', '-d')
  const anterior = leer(archivo)
  if (anterior && await disponible(anterior + '/agenda')) return
  git('fetch', 'origin', 'main')
  if (git('branch', '--show-current') !== 'main' || git('rev-parse', 'HEAD') !== git('rev-parse', 'origin/main') ||
      git('status', '--porcelain', '--', archivo)) throw Error('Sincroniza main antes de renovar la URL.')
  function publicar(url) {
    writeFileSync(archivo, url + '\n')
    git('commit', '-m', 'chore: renueva la conexión temporal de reservas', '--', archivo)
    git('push', 'origin', 'main')
    console.log('URL renovada. Espera a que GitHub Pages termine de publicar y recarga la web.')
  }
  const ultimaUrl = () => leer('tmp/conexion.log').match(/https:\/\/[a-z0-9-]+\.app\.lhr\.life\b/g)?.at(-1)
  const actual = existsSync('tmp/conexion.log') && ultimaUrl()
  if (actual && actual !== anterior && await disponible(actual + '/agenda')) return publicar(actual)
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

conectar().then(() => console.log('Clientes: ' + origen + '/Proyecto-de-spa/\nAdministración: http://127.0.0.1:5173/admin.html'))
  .catch(error => { console.error(error.message); process.exitCode = 1 })
