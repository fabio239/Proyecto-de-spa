import { query } from './index.js'

import { respuestaDelCatalogo } from '../shared/respuestaCatalogo.js'

function origen({ clienteId, invitadoHash }) {
  return clienteId
    ? { tabla: 'dbo.ConsultasAsistente', columna: 'clienteId', titular: clienteId }
    : { tabla: 'dbo.ConsultasInvitado', columna: 'invitadoHash', titular: invitadoHash }
}

export async function historialAsistente(acceso) {
  const { tabla, columna, titular } = origen(acceso)
  const filas = await query(`SELECT TOP (50) id, pregunta, respuesta, estado
    FROM ${tabla} WHERE ${columna} = @titular ORDER BY id DESC`, { titular })
  return filas.reverse()
}

async function generarRespuesta(pregunta, historial, servicios) {
  if (!process.env.OPENAI_API_KEY) return null
  const input = historial.filter(turno => turno.estado === 'respondida').slice(-5).flatMap(turno => [
    { role: 'user', content: turno.pregunta },
    { role: 'assistant', content: turno.respuesta }
  ])
  input.push({ role: 'user', content: pregunta })
  const response = await fetch('https://api.openai.com/v1/responses', {
    method: 'POST',
    signal: AbortSignal.timeout(25000),
    headers: { Authorization: 'Bearer ' + process.env.OPENAI_API_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: process.env.OPENAI_MODEL || 'gpt-5-mini',
      store: false,
      max_output_tokens: 1000,
      instructions: 'Eres Lucía, la recepcionista virtual de Bienestar en Calacoto, un prototipo académico. '
        + 'Saluda solo cuando encaje y responde con cercanía y naturalidad en el idioma del cliente. '
        + 'Ayuda a comparar servicios, aclara dudas y recomienda según las preferencias expresadas, sin hacer promesas médicas. '
        + 'Para precios en bolivianos y duración en minutos usa este catálogo: ' + JSON.stringify(servicios)
        + '. Para disponibilidad y reservas dirige a Solicitar cita; para el estado de una cita, a la consulta por folio. '
        + 'No afirmes poder leer citas, modificar datos o contactar al hotel. No inventes información ni solicites datos sensibles.',
      input
    })
  })
  if (!response.ok) throw new Error('El proveedor de IA respondió con código ' + response.status)
  const resultado = await response.json()
  return resultado.output?.flatMap(item => item.content ?? [])
    .map(item => item.type === 'output_text' ? item.text : item.refusal)
    .filter(Boolean).join('\n').trim() || null
}

export async function consultarAsistente(acceso, datos, catalogo) {
  const pregunta = typeof datos?.pregunta === 'string' ? datos.pregunta.trim() : ''
  if (!pregunta || pregunta.length > 800) return [422, { mensaje: 'Escribe una consulta de hasta 800 caracteres.' }]
  const historial = await historialAsistente(acceso)
  const { tabla, columna, titular } = origen(acceso)
  const recurso = acceso.clienteId ? 'asistente-cliente-' + titular : 'asistente-invitados'
  const limiteInvitados = acceso.clienteId ? '' : `AND (SELECT COUNT(*) FROM dbo.ConsultasInvitado
    WHERE creada >= DATEADD(minute, -1, SYSUTCDATETIME())) < 30`
  const [consulta] = await query(`SET XACT_ABORT ON;
    BEGIN TRANSACTION;
    DECLARE @lock int;
    EXEC @lock = sys.sp_getapplock @Resource = @recurso, @LockMode = 'Exclusive';
    IF @lock < 0 THROW 50000, 'No se pudo guardar la consulta.', 1;
    IF (SELECT COUNT(*) FROM ${tabla}
        WHERE ${columna} = @titular AND creada >= DATEADD(minute, -1, SYSUTCDATETIME())) < 5 ${limiteInvitados}
      INSERT ${tabla} (${columna}, pregunta, estado)
        OUTPUT inserted.id VALUES (@titular, @pregunta, 'pendiente');
    COMMIT;`, { recurso, titular, pregunta })
  if (!consulta) return [429, { mensaje: 'Enviaste varias consultas. Espera un minuto e inténtalo de nuevo.' }]

  let respuesta = null
  const servicios = await catalogo()
  try {
    respuesta = await generarRespuesta(pregunta, historial, servicios)
  } catch (error) {
    console.error('Asistente:', error.message)
  }
  respuesta ??= respuestaDelCatalogo(pregunta, historial, servicios)
  const estado = respuesta ? 'respondida' : 'noDisponible'
  await query(`UPDATE ${tabla} SET respuesta = @respuesta, estado = @estado
    WHERE id = @id AND ${columna} = @titular`, { ...consulta, titular, respuesta, estado })
  return [201, { ...consulta, pregunta, respuesta, estado }]
}
