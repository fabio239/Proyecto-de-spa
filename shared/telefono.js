export function normalizarTelefono(valor) {
  if (valor == null || valor === '') return null
  if (typeof valor !== 'string' || valor.length > 25) return false
  const numero = valor.trim().replace(/[ ()-]/g, '')
  return /^\+?\d{7,15}$/.test(numero) ? numero : false
}
