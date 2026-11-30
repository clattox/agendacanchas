const express = require('express')
const router = express.Router()
const auth = require('../middleware/auth')
const { getHorarios, upsertHorarios } = require('../controllers/horariosController')

router.get('/', auth, getHorarios)
router.post('/', auth, upsertHorarios)

module.exports = router
