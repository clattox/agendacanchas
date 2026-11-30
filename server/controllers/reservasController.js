const { PrismaClient } = require('@prisma/client')
const prisma = new PrismaClient()

// Admin: listar reservas por fecha
const getReservas = async (req, res) => {
  const tenantId = req.usuario.tenantId
  const { fecha } = req.query // YYYY-MM-DD
  try {
    const where = { tenantId }
    if (fecha) {
      const inicio = new Date(fecha)
      const fin = new Date(fecha)
      fin.setDate(fin.getDate() + 1)
      where.fecha = { gte: inicio, lt: fin }
    }
    const reservas = await prisma.reserva.findMany({
      where,
      include: { cancha: true },
      orderBy: [{ fecha: 'asc' }, { horaInicio: 'asc' }]
    })
    res.json(reservas)
  } catch {
    res.status(500).json({ error: 'Error al obtener reservas' })
  }
}

// Admin: crear reserva manual
const createReserva = async (req, res) => {
  const tenantId = req.usuario.tenantId
  const { nombre, telefono, email, fecha, horaInicio, horaFin, canchaId, notas } = req.body
  if (!nombre || !telefono || !fecha || !horaInicio || !horaFin || !canchaId) {
    return res.status(400).json({ error: 'Faltan datos obligatorios' })
  }
  try {
    const conflicto = await prisma.reserva.findFirst({
      where: {
        tenantId,
        canchaId: parseInt(canchaId),
        fecha: new Date(fecha),
        estado: { not: 'cancelada' },
        OR: [
          { horaInicio: { lt: horaFin }, horaFin: { gt: horaInicio } }
        ]
      }
    })
    if (conflicto) return res.status(409).json({ error: 'Horario no disponible' })

    const reserva = await prisma.reserva.create({
      data: {
        nombre, telefono, email, notas,
        fecha: new Date(fecha),
        horaInicio, horaFin,
        canchaId: parseInt(canchaId),
        tenantId
      },
      include: { cancha: true }
    })
    res.json(reserva)
  } catch {
    res.status(500).json({ error: 'Error al crear reserva' })
  }
}

// Admin: cambiar estado
const updateEstado = async (req, res) => {
  const tenantId = req.usuario.tenantId
  const id = parseInt(req.params.id)
  const { estado } = req.body
  const estados = ['confirmada', 'completada', 'cancelada']
  if (!estados.includes(estado)) return res.status(400).json({ error: 'Estado inválido' })
  try {
    await prisma.reserva.updateMany({ where: { id, tenantId }, data: { estado } })
    res.json({ ok: true })
  } catch {
    res.status(500).json({ error: 'Error al actualizar estado' })
  }
}

module.exports = { getReservas, createReserva, updateEstado }
