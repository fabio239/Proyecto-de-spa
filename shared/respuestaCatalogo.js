const normalizar = texto => texto.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '')

export function respuestaDelCatalogo(pregunta, historial, servicios) {
  const texto = normalizar(pregunta)
  if (/\b(reserv\w*|citas?|horarios?|disponib\w*|folios?)\b/.test(texto)) {
    return /\b(folio\w*|cancel\w*)\b/.test(texto)
      ? 'Si ya tienes un folio, entra en Gestionar mi cita desde Inicio para consultar o cancelar tu solicitud.'
      : 'Ve a Solicitar cita, elige el servicio y la fecha, y verás los horarios disponibles antes de confirmar.'
  }
  const buscar = consulta => {
    const palabras = consulta.match(/[a-z]+/g) ?? []
    return servicios.filter(servicio => (normalizar(servicio.nombre).match(/[a-z]{4,}/g) ?? [])
      .some(nombre => palabras.includes(nombre) || palabras.includes(nombre + 's')))
  }
  const encontrados = buscar(texto)
  const pideDetalle = /\b(cuesta\w*|precios?|dur\w*|vale|costos?|minutos?)\b/.test(texto)
  const previo = pideDetalle && historial.length ? buscar(normalizar(historial.at(-1).pregunta)) : []
  const seleccion = encontrados.length ? encontrados : previo
  const ficha = servicio => `${servicio.nombre}: Bs ${servicio.precio} · ${servicio.duracion} minutos.`
  if (seleccion.length) {
    return seleccion.map(servicio => ficha(servicio) + ' ' + servicio.descripcion).join('\n')
  }
  if (pideDetalle || /\b(servicios?|opciones|ofrecen|catalogo|compar\w*)\b/.test(texto)) {
    return servicios.length ? 'Estas son las opciones del catálogo:\n' + servicios.map(ficha).join('\n')
      : 'El catálogo no tiene servicios disponibles por ahora.'
  }
  return 'Por ahora solo puedo confirmar información del catálogo y explicar cómo reservar. Puedes preguntarme por el precio, la duración o la descripción de un servicio.'
}
