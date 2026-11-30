import { MessageCircle } from 'lucide-react'
import { waLink } from '../lib/contacto'

// Muestra el teléfono como enlace a WhatsApp (abre chat con el cliente).
// Si el número no sirve para WhatsApp, lo deja como enlace de llamada normal.
export default function WhatsAppLink ({ tel, texto, className = '' }) {
  const href = waLink(tel, texto)
  if (!href) {
    return <a href={`tel:${tel}`} className={`hover:underline whitespace-nowrap py-1.5 -my-1.5 ${className}`}>{tel}</a>
  }
  return (
    <a
      href={href}
      target='_blank'
      rel='noopener noreferrer'
      title='Abrir chat de WhatsApp'
      aria-label={`WhatsApp a ${tel}`}
      className={`inline-flex items-center gap-1 py-1.5 -my-1.5 hover:underline whitespace-nowrap ${className}`}
    >
      <MessageCircle className='w-3.5 h-3.5 text-[#25D366] shrink-0' aria-hidden='true' />
      {tel}
    </a>
  )
}
