import { MapPin } from 'lucide-react'
import FondoImagen from './FondoImagen'

// Cabecera con la foto del complejo, su logo, nombre y ubicación.
// Se usa en "Mi complejo" (con vista previa en vivo) y está pensada para reutilizarse en el portal público.
export default function PortadaComplejo ({ complejo, nombre, logo, direccion, className = '' }) {
  const titulo = (nombre || '').trim() || 'Tu complejo'
  return (
    <div className={`relative overflow-hidden rounded-2xl shadow-sm min-h-[11rem] md:min-h-[13rem] flex items-end text-white bg-verde-950 ${className}`}>
      <FondoImagen complejo={complejo} className='absolute inset-0' />
      <div className='absolute inset-0 bg-gradient-to-br from-verde-950/80 via-verde-900/55 to-verde-900/30' />
      <div className='absolute inset-0 bg-gradient-to-t from-verde-950/75 to-transparent' />

      <div className='relative z-10 w-full p-5 md:p-6 flex flex-wrap items-end gap-4'>
        {logo
          ? <img src={logo} alt={`Logo de ${titulo}`} className='w-20 h-20 shrink-0 object-contain bg-white rounded-2xl p-2 shadow-lg' />
          : <div className='w-20 h-20 shrink-0 rounded-2xl bg-white/15 ring-1 ring-white/30 text-3xl font-extrabold flex items-center justify-center'>{titulo.charAt(0).toUpperCase()}</div>}
        <div className='min-w-0'>
          <h2 className='text-2xl md:text-3xl font-extrabold leading-tight tracking-tight break-words'>{titulo}</h2>
          {direccion && direccion.trim() && (
            <p className='mt-1 inline-flex items-start gap-1.5 text-sm text-verde-100'>
              <MapPin className='w-4 h-4 mt-0.5 shrink-0' aria-hidden='true' />
              <span className='break-words'>{direccion.trim()}</span>
            </p>
          )}
        </div>
      </div>
    </div>
  )
}
