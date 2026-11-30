const express = require('express')
const router = express.Router()
const auth = require('../middleware/auth')
const { getCanchas, createCancha, updateCancha, deleteCancha } = require('../controllers/canchasController')

router.get('/', auth, getCanchas)
router.post('/', auth, createCancha)
router.put('/:id', auth, updateCancha)
router.delete('/:id', auth, deleteCancha)

module.exports = router
