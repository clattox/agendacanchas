// Portada del complejo.
//
// Hoy todos los complejos usan la foto local por defecto (src/assets/fondo-portal*.webp, ver index.css).
// Cuando exista una portada propia por complejo, solo hay que enviar `portada` (URL https o data URL de imagen)
// en los datos del complejo (GET /complejo y GET /public/:slug): todos los lugares que usan <FondoImagen />
// la mostrarán sin más cambios. Mientras `portada` no exista, se usa la foto por defecto.
export function portadaDe (complejo) {
  const p = complejo?.portada
  return typeof p === 'string' && /^(https:\/\/|data:image\/(png|jpeg|webp);base64,)/.test(p) ? p : null
}
