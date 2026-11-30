// Pagos (etapa 1: registro manual). Montos en CLP, enteros.

export const METODOS = [
  ['efectivo', 'Efectivo'],
  ['transferencia', 'Transferencia'],
  ['otro', 'Otro']
]

export const metodoTexto = (m) => METODOS.find(([k]) => k === m)?.[1] || ''

const FMT = new Intl.NumberFormat('es-CL')

// 25000 → '$25.000'
export const clp = (n) => `$${FMT.format(Math.round(Number(n) || 0))}`

// Estado de pago de una reserva a partir de sus montos
export function estadoPago (r) {
  if (r.sinCosto) return 'sin-costo'
  const precio = r.precio || 0
  const pagado = r.montoPagado || 0
  if (precio <= 0) return 'sin-tarifa'
  if (pagado >= precio) return 'pagada'
  if (pagado > 0) return 'sena'
  return 'pendiente'
}

export const ESTADOS_PAGO = {
  'sin-costo': { texto: 'Sin costo', clase: 'bg-violet-100 text-violet-900' },
  'sin-tarifa': { texto: 'Sin tarifa', clase: 'bg-gray-100 text-gray-600' },
  pendiente: { texto: 'Pendiente', clase: 'bg-amber-100 text-amber-900' },
  sena: { texto: 'Con seña', clase: 'bg-blue-100 text-blue-900' },
  pagada: { texto: 'Pagada', clase: 'bg-verde-100 text-verde-900' }
}

// Texto de un input numérico → entero ≥ 0, o null si está vacío / no es válido
export function aMonto (txt) {
  const s = String(txt ?? '').replace(/[^\d]/g, '')
  return s === '' ? null : parseInt(s, 10)
}
