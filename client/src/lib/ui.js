import { useState, useEffect } from 'react'

// Estilo de campos de formulario del panel admin
export const INPUT = 'w-full px-3 py-2.5 text-base md:text-sm bg-white border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-verde-500 focus:border-transparent disabled:bg-gray-50 disabled:text-gray-400'

// Orden natural: "Cancha 2" antes que "Cancha 10" (la base ordena como texto)
export const ordenarCanchas = (canchas) =>
  [...canchas].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es', { numeric: true }))

// true en pantallas < md (768px)
export function useEsMovil () {
  const q = '(max-width: 767px)'
  const [m, setM] = useState(() => typeof window !== 'undefined' && window.matchMedia(q).matches)
  useEffect(() => {
    const mq = window.matchMedia(q)
    const f = () => setM(mq.matches)
    f()
    mq.addEventListener('change', f)
    return () => mq.removeEventListener('change', f)
  }, [])
  return m
}
