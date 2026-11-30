const { PrismaClient } = require('@prisma/client')
const prisma = new PrismaClient()

const getCanchas = async (req, res) => {
  const tenantId = req.usuario.tenantId
  try {
    const canchas = await prisma.cancha.findMany({
      where: { tenantId },
      orderBy: { id: 'asc' }
    })
    res.json(canchas)
  } catch {
    res.status(500).json({ error: 'Error al obtener canchas' })
  }
}

const createCancha = async (req, res) => {
  const tenantId = req.usuario.tenantId
  const { nombre, deporte } = req.body
  if (!nombre) return res.status(400).json({ error: 'Nombre requerido' })
  try {
    const cancha = await prisma.cancha.create({
      data: { nombre, deporte: deporte || 'fútbol', tenantId }
    })
    res.json(cancha)
  } catch {
    res.status(500).json({ error: 'Error al crear cancha' })
  }
}

const updateCancha = async (req, res) => {
  const tenantId = req.usuario.tenantId
  const id = parseInt(req.params.id)
  const { nombre, deporte, activa } = req.body
  try {
    const cancha = await prisma.cancha.updateMany({
      where: { id, tenantId },
      data: { nombre, deporte, activa }
    })
    res.json({ ok: true })
  } catch {
    res.status(500).json({ error: 'Error al actualizar cancha' })
  }
}

const deleteCancha = async (req, res) => {
  const tenantId = req.usuario.tenantId
  const id = parseInt(req.params.id)
  try {
    await prisma.cancha.updateMany({
      where: { id, tenantId },
      data: { activa: false }
    })
    res.json({ ok: true })
  } catch {
    res.status(500).json({ error: 'Error al eliminar cancha' })
  }
}

module.exports = { getCanchas, createCancha, updateCancha, deleteCancha }
