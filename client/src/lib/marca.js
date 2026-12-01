// Identidad del producto en un solo lugar: si el nombre cambia, se cambia aquí.
export const MARCA = {
  nombre: 'Cancha Lista',
  // Wordmark en dos partes (la segunda va con el color de acento)
  partes: ['Cancha', 'Lista'],
  lema: 'Reservas de canchas, sin llamadas ni planillas.',
  dominio: 'canchas.agendacar.cl',
  // Mismo contacto que la landing de AgendaCar
  whatsapp: '56982540503',
  email: 'claudio@claunet.cl',
  // Complejo de demostración que existe en el sistema
  demoSlug: 'nahuelbuta'
}

export const WS_CONTACTO = `https://wa.me/${MARCA.whatsapp}?text=${encodeURIComponent(`Hola, quiero saber más sobre ${MARCA.nombre}`)}`
export const MAIL_CONTACTO = `mailto:${MARCA.email}?subject=${encodeURIComponent(`Quiero probar ${MARCA.nombre}`)}`
