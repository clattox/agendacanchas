// Marca (nombre en lib/marca.js): icono de cancha (vista cenital) + wordmark.
// tone='light' → para fondos oscuros | tone='dark' → para fondos claros

import { MARCA } from '../lib/marca'

export function LogoMark ({ className = 'w-8 h-6' }) {
  return (
    <svg
      viewBox='0 0 32 22'
      fill='none'
      stroke='currentColor'
      strokeWidth='2'
      strokeLinecap='round'
      strokeLinejoin='round'
      className={className}
      aria-hidden='true'
    >
      <rect x='1.5' y='1.5' width='29' height='19' rx='3' />
      <line x1='16' y1='1.5' x2='16' y2='20.5' />
      <circle cx='16' cy='11' r='4' />
      <path d='M1.5 7h4v8h-4M30.5 7h-4v8h4' />
    </svg>
  )
}

export default function Logo ({ tone = 'light', className = '' }) {
  const light = tone === 'light'
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <LogoMark className={`w-8 h-6 ${light ? 'text-verde-400' : 'text-verde-600'}`} />
      <span className={`font-extrabold text-xl tracking-tight ${light ? 'text-white' : 'text-verde-900'}`}>
        {MARCA.partes[0]}<span className={light ? 'text-verde-400' : 'text-verde-600'}>{MARCA.partes[1]}</span>
      </span>
    </span>
  )
}
