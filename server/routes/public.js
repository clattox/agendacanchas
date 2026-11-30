const express = require('express')
const router = express.Router()
const { getTenant, getCanchasPublic, getDisponibilidad, createReservaPublic } = require('../controllers/publicController')

// Rutas públicas (sin auth)
router.get('/:slug', getTenant)
router.get('/:slug/canchas', getCanchasPublic)
router.get('/:slug/disponibilidad', getDisponibilidad)
router.post('/:slug/reservar', createReservaPublic)

module.exports = router
