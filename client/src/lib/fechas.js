// Utilidades de fecha en HORA LOCAL.
// Se evita toISOString() porque convierte a UTC: en Chile, después de las 21:00
// "hoy" pasaba a ser "mañana".

export const DIAS_CORTO = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb']
export const MESES_CORTO = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']

const pad = (n) => String(n).padStart(2, '0')

// Date → 'YYYY-MM-DD' (local)
export function fechaLocal (date = new Date()) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

// 'YYYY-MM-DD' → Date a medianoche local
export function parseFecha (str) {
  const [y, m, d] = str.split('-').map(Number)
  return new Date(y, m - 1, d)
}

// 'YYYY-MM-DD' → 'Vie, 28 de nov 2026'
export function fechaLarga (str) {
  const d = parseFecha(str)
  return `${DIAS_CORTO[d.getDay()]}, ${d.getDate()} de ${MESES_CORTO[d.getMonth()]} ${d.getFullYear()}`
}

// 'YYYY-MM-DD' ± n días → 'YYYY-MM-DD'
export function sumarDias (str, n) {
  const d = parseFecha(str)
  d.setDate(d.getDate() + n)
  return fechaLocal(d)
}

// Los 7 días (lunes a domingo) de la semana que contiene a 'str'
export function semanaDe (str) {
  const base = parseFecha(str)
  const dow = base.getDay()
  const lunes = new Date(base)
  lunes.setDate(base.getDate() + (dow === 0 ? -6 : 1 - dow))
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(lunes)
    d.setDate(lunes.getDate() + i)
    return d
  })
}

// '19:00' → 19
export const horaNum = (hhmm) => parseInt(hhmm.split(':')[0], 10)

// 19 → '19:00'
export const horaStr = (h) => `${pad(h)}:00`

// '19:30' → 1170 (minutos desde medianoche)
export const aMin = (hhmm) => {
  const [h, m] = String(hhmm).split(':').map(Number)
  return h * 60 + (m || 0)
}

// 1170 → '19:30'
export const aHHMM = (min) => `${pad(Math.floor(min / 60))}:${pad(min % 60)}`

// 90 → '1 h 30 min'; 60 → '1 h'; 45 → '45 min'
export function duracionTexto (min) {
  const h = Math.floor(min / 60)
  const m = min % 60
  if (h && m) return `${h} h ${m} min`
  return h ? `${h} h` : `${m} min`
}

// Duraciones de bloque que se pueden elegir (el backend acepta 30–240 en pasos de 15)
export const DURACIONES = [30, 45, 60, 75, 90, 105, 120, 150, 180, 240]
