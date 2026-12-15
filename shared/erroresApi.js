const codigos = {
  400: 'SOLICITUD_INVALIDA',
  401: 'NO_AUTORIZADO',
  404: 'NO_ENCONTRADO',
  405: 'METODO_NO_PERMITIDO',
  409: 'CONFLICTO',
  413: 'CUERPO_DEMASIADO_GRANDE',
  415: 'TIPO_DE_CONTENIDO_NO_ADMITIDO',
  422: 'DATOS_INVALIDOS',
  429: 'LIMITE_DE_SOLICITUDES',
  500: 'ERROR_INTERNO'
}

export function errorApi(status, mensaje, solicitudId) {
  return { mensaje, codigo: codigos[status] ?? 'ERROR_API', solicitudId }
}
