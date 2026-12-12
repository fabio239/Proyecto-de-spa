import { spawn } from 'node:child_process'
import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

const connection = process.env.SPA_SQL_CONNECTION ||
  'Server=(localdb)\\MSSQLLocalDB;Database=proyecto final;Integrated Security=true;TrustServerCertificate=true;Connect Timeout=10'
const script = fileURLToPath(new URL('./query.ps1', import.meta.url))

export function query(sql, parameters = {}, target = connection) {
  return new Promise((resolve, reject) => {
    const process = spawn('powershell.exe', ['-NoProfile', '-NonInteractive', '-File', script], { windowsHide: true })
    let output = ''
    let error = ''
    process.stdout.setEncoding('utf8').on('data', chunk => { output += chunk })
    process.stderr.setEncoding('utf8').on('data', chunk => { error += chunk })
    process.on('error', reject)
    process.stdin.on('error', reject)
    process.on('close', code => {
      if (code !== 0) return reject(new Error(error.trim() || 'Error al consultar SQL Server.'))
      try { resolve(JSON.parse(output)) } catch (error) { reject(error) }
    })
    process.stdin.end(JSON.stringify({ connection: target, sql: 'SET NOCOUNT ON;\n' + sql, parameters }))
  })
}

export async function initialize(seedPath, adminHash) {
  if (!process.env.SPA_SQL_CONNECTION) {
    await query(`BEGIN TRY
      IF DB_ID(N'proyecto final') IS NULL CREATE DATABASE [proyecto final];
    END TRY BEGIN CATCH
      IF ERROR_NUMBER() <> 1801 THROW;
    END CATCH;`, {},
      connection.replace('Database=proyecto final', 'Database=master'))
  }
  const [sql, seed] = await Promise.all([
    readFile(new URL('./schema.sql', import.meta.url), 'utf8'),
    readFile(seedPath, 'utf8')
  ])
  await query(sql, { seed, adminHash })
}

export const cita = `s.id, s.servicioId, CONVERT(char(10), s.fecha, 23) AS fecha,
  CONVERT(char(5), s.hora, 108) AS hora, s.estado, v.nombre AS servicio`
export const origenCita = 'FROM dbo.Solicitudes s JOIN dbo.Servicios v ON s.servicioId = v.id'
