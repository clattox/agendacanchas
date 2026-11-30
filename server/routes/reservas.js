const express = require('express')
const router = express.Router()
const auth = require('../middleware/auth')
const { getReservas, createReserva, updateEstado } = require('../controllers/reservasController')

router.get('/', auth, getReservas)
router.post('/', auth, createReserva)
router.patch('/:id/estado', auth, updateEstado)

module.exports = router
