const { PrismaClient } = require('@prisma/client')
const prisma = new PrismaClient()

// Obtener info del tenant por slug (para el portal público)
const getTenant = async (req, res) => {
  const { slug } = req.params
  try {
    const tenant = await prisma.tenant.findUnique({
      where: { slug },
      select: { id: true, nombre: true, slug: true }
    })
    if (!tenant) return res.status(404).json({ error: 'Complejo no encontrado' })
    res.json(tenant)
  } catch {
    res.status(500).json({ error: 'Error interno' })
  }
}

// Obtener canchas activas del tenant (para el portal público)
const getCanchasPublic = async (req, res) => {
  const { slug } = req.params
  try {
    const tenant = await prisma.tenant.findUnique({ where: { slug } })
    if (!tenant) return res.status(404).json({ error: 'Complejo no encontrado' })

    const canchas = await prisma.cancha.findMany({
      where: { tenantId: tenant.id, activa: true },
      orderBy: { id: 'asc' }
    })
    res.json(canchas)
  } catch {
    res.status(500).json({ error: 'Error interno' })
  }
}

// Obtener slots disponibles para una fecha y cancha
const getDisponibilidad = async (req, res) => {
  const { slug } = req.params
  const { fecha, canchaId } = req.query
  if (!fecha || !canchaId) return res.status(400).json({ error: 'fecha y canchaId requeridos' })

  try {
    const tenant = await prisma.tenant.findUnique({ where: { slug } })
    if (!tenant) return res.status(404).json({ error: 'Complejo no encontrado' })

    const fechaObj = new Date(fecha)
    const diaSemana = fechaObj.getDay()

    // Horario del día
    const horario = await prisma.horario.findFirst({
      where: { tenantId: tenant.id, diaSemana, activo: true }
    })
    if (!horario) return res.json({ slots: [] })

    // Reservas existentes ese día en esa cancha
    const fechaInicio = new Date(fecha)
    const fechaFin = new Date(fecha)
    fechaFin.setDate(fechaFin.getDate() + 1)

    const reservas = await prisma.reserva.findMany({
      where: {
        tenantId: tenant.id,
        canchaId: parseInt(canchaId),
        fecha: { gte: fechaInicio, lt: fechaFin },
        estado: { not: 'cancelada' }
      }
    })

    // Generar slots de 1 hora
    const slots = []
    const [hIni] = horario.horaInicio.split(':').map(Number)
    const [hFin] = horario.horaFin.split(':').map(Number)

    for (let h = hIni; h < hFin; h++) {
      const horaInicio = `${String(h).padStart(2, '0')}:00`
      const horaFin = `${String(h + 1).padStart(2, '0')}:00`
      const ocupado = reservas.some(r => r.horaInicio === horaInicio)
      slots.push({ horaInicio, horaFin, disponible: !ocupado })
    }

    res.json({ slots })
  } catch {
    res.status(500).json({ error: 'Error interno' })
  }
}

// Crear reserva pública
const createReservaPublic = async (req, res) => {
  const { slug } = req.params
  const { nombre, telefono, email, fecha, horaInicio, horaFin, canchaId } = req.body
  if (!nombre || !telefono || !fecha || !horaInicio || !horaFin || !canchaId) {
    return res.status(400).json({ error: 'Faltan datos obligatorios' })
  }
  try {
    const tenant = await prisma.tenant.findUnique({ where: { slug } })
    if (!tenant) return res.status(404).json({ error: 'Complejo no encontrado' })

    // Verificar disponibilidad
    const fechaInicio = new Date(fecha)
    const fechaFin = new Date(fecha)
    fechaFin.setDate(fechaFin.getDate() + 1)

    const conflicto = await prisma.reserva.findFirst({
      where: {
        tenantId: tenant.id,
        canchaId: parseInt(canchaId),
        fecha: { gte: fechaInicio, lt: fechaFin },
        horaInicio,
        estado: { not: 'cancelada' }
      }
    })
    if (conflicto) return res.status(409).json({ error: 'Ese horario ya no está disponible' })

    const reserva = await prisma.reserva.create({
      data: {
        nombre, telefono, email,
        fecha: new Date(fecha),
        horaInicio, horaFin,
        canchaId: parseInt(canchaId),
        tenantId: tenant.id,
        estado: 'confirmada'
      },
      include: { cancha: true }
    })
    res.json({ ok: true, reserva })
  } catch {
    res.status(500).json({ error: 'Error al crear reserva' })
  }
}

module.exports = { getTenant, getCanchasPublic, getDisponibilidad, createReservaPublic }
