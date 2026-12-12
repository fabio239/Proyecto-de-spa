import { createHash, randomUUID, scrypt, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'
import { query, cita, origenCita } from './index.js'

const derivar = promisify(scrypt)
export const digest = value => createHash('sha256').update(value).digest()

export async function accesoAdmin(req) {
  const token = req.headers.authorization?.match(/^Bearer (.+)$/)?.[1]
  if (!token) return false
  const hash = digest(token)
  const accesos = await query(`SELECT hash FROM dbo.Administracion WHERE id = 1
    UNION ALL SELECT hash FROM dbo.SesionesAdmin WHERE hash = @hash AND vence > SYSUTCDATETIME()`,
    { hash: hash.toString('hex') })
  return accesos.some(acceso => timingSafeEqual(hash, Buffer.from(acceso.hash, 'hex')))
}

export async function cuentaAdmin(datos, crear) {
  const correo = typeof datos?.correo === 'string' ? datos.correo.trim().toLowerCase() : ''
  const clave = datos?.clave
  if (correo.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo) ||
      typeof clave !== 'string' || clave.length < 12 || clave.length > 128) {
    return [422, { mensaje: 'Ingresa un correo válido y una contraseña de 12 a 128 caracteres.' }]
  }
  if (crear) {
    const sal = randomUUID()
    const hash = (await derivar(clave, sal, 64)).toString('hex')
    const [cuenta] = await query(`BEGIN TRY
      INSERT dbo.Administradores (id, correo, sal, hash) VALUES (@id, @correo, @sal, @hash);
    END TRY BEGIN CATCH
      IF ERROR_NUMBER() NOT IN (2601, 2627) THROW;
    END CATCH;
    SELECT id FROM dbo.Administradores WHERE id = @id;`, { id: randomUUID(), correo, sal, hash })
    return cuenta ? [201, { correo }] : [409, { mensaje: 'Ese correo ya tiene una cuenta de administrador.' }]
  }
  const [cuenta] = await query('SELECT id, sal, hash FROM dbo.Administradores WHERE correo = @correo', { correo })
  const hash = await derivar(clave, cuenta?.sal ?? 'sin-cuenta-admin', 64)
  if (!cuenta || !timingSafeEqual(hash, Buffer.from(cuenta.hash, 'hex'))) {
    return [401, { mensaje: 'Correo o contraseña incorrectos.' }]
  }
  const token = randomUUID()
  await query(`DELETE dbo.SesionesAdmin WHERE vence <= SYSUTCDATETIME();
    INSERT dbo.SesionesAdmin VALUES (@hash, @id, DATEADD(hour, 8, SYSUTCDATETIME()));`,
    { id: cuenta.id, hash: digest(token).toString('hex') })
  return [200, { token }]
}

export async function eliminarCita(folio) {
  const [eliminada] = await query('DELETE dbo.Solicitudes OUTPUT deleted.id WHERE id = @folio', { folio })
  return eliminada ? [200, eliminada] : [404, { mensaje: 'No encontramos una cita con ese folio.' }]
}

export async function editarCita(folio, { servicioId, fecha, hora }) {
  const [resultado] = await query(`BEGIN TRY
    BEGIN TRANSACTION;
    UPDATE dbo.Solicitudes SET servicioId = @servicioId, fecha = @fecha, hora = @hora
      WHERE id = @folio AND estado <> N'cancelada';
    IF @@ROWCOUNT = 0 SELECT CASE WHEN EXISTS (SELECT 1 FROM dbo.Solicitudes WHERE id = @folio)
      THEN 'cancelada' ELSE 'ausente' END AS problema;
    ELSE SELECT ${cita} ${origenCita} WHERE s.id = @folio;
    COMMIT;
  END TRY BEGIN CATCH
    IF @@TRANCOUNT > 0 ROLLBACK;
    IF ERROR_NUMBER() NOT IN (2601, 2627) THROW;
    SELECT 'ocupada' AS problema;
  END CATCH;`, { folio, servicioId, fecha, hora })
  if (resultado.problema === 'ausente') return [404, { mensaje: 'No encontramos una cita con ese folio.' }]
  if (resultado.problema === 'cancelada') return [409, { mensaje: 'No se puede editar una cita cancelada.' }]
  if (resultado.problema === 'ocupada') return [409, { mensaje: 'Ese horario ya está ocupado para el servicio elegido.' }]
  return [200, resultado]
}
