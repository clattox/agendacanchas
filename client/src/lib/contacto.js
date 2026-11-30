// WhatsApp: acepta "+56 9 1234 5678", "912345678", "56912345678"…
// Devuelve solo dígitos con código de país, o '' si no se puede armar un enlace confiable.
// Chile: 9 dígitos que empiezan en 9 → se antepone 56. Otros números deben traer su código de país.
export function waDigits (tel) {
  const d = String(tel || '').replace(/\D/g, '')
  if (d.length === 9 && d.startsWith('9')) return `56${d}`
  return d.length >= 10 && d.length <= 15 ? d : ''
}

export function waLink (tel, texto) {
  const d = waDigits(tel)
  if (!d) return null
  return `https://wa.me/${d}${texto ? `?text=${encodeURIComponent(texto)}` : ''}`
}

// 56912345678 → "+56 9 1234 5678"; otros → "+dígitos"
export function formatoTel (digitos) {
  const d = String(digitos || '').replace(/\D/g, '')
  if (!d) return ''
  if (d.length === 11 && d.startsWith('56')) return `+56 ${d[2]} ${d.slice(3, 7)} ${d.slice(7)}`
  return `+${d}`
}
