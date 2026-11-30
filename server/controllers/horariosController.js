const { PrismaClient } = require('@prisma/client')
const prisma = new PrismaClient()

const getHorarios = async (req, res) => {
  const tenantId = req.usuario.tenantId
  try {
    const horarios = await prisma.horario.findMany({
      where: { tenantId },
      orderBy: { diaSemana: 'asc' }
    })
    res.json(horarios)
  } catch {
    res.status(500).json({ error: 'Error al obtener horarios' })
  }
}

const upsertHorarios = async (req, res) => {
  const tenantId = req.usuario.tenantId
  const { horarios } = req.body // array de { diaSemana, horaInicio, horaFin, activo }
  if (!Array.isArray(horarios)) return res.status(400).json({ error: 'Se esperan horarios[]' })
  try {
    // Reemplazar todos los horarios del tenant
    await prisma.horario.deleteMany({ where: { tenantId } })
    const creados = await prisma.horario.createMany({
      data: horarios.map(h => ({ ...h, tenantId }))
    })
    res.json({ ok: true, count: creados.count })
  } catch {
    res.status(500).json({ error: 'Error al guardar horarios' })
  }
}

module.exports = { getHorarios, upsertHorarios }
