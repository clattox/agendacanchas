import { portadaDe } from '../lib/portada'

// Capa de fondo con la foto del complejo (o la foto por defecto). Va dentro de un contenedor `relative`.
// Acepta `complejo` para tomar su portada propia cuando exista.
export default function FondoImagen ({ complejo, className = '' }) {
  const portada = portadaDe(complejo)
  return (
    <div
      aria-hidden='true'
      className={`${portada ? '' : 'fondo-portal-img'} ${className}`}
      style={portada ? { backgroundImage: `url("${portada}")`, backgroundSize: 'cover', backgroundPosition: 'center' } : undefined}
    />
  )
}
