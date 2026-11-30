const express = require('express')
const cors = require('cors')
require('dotenv').config()

const authRoutes = require('./routes/auth')
const canchasRoutes = require('./routes/canchas')
const horariosRoutes = require('./routes/horarios')
const reservasRoutes = require('./routes/reservas')
const publicRoutes = require('./routes/public')

const app = express()

app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:5173',
  credentials: true
}))
app.use(express.json())

// Rutas
app.use('/api/auth', authRoutes)
app.use('/api/canchas', canchasRoutes)
app.use('/api/horarios', horariosRoutes)
app.use('/api/reservas', reservasRoutes)
app.use('/api/public', publicRoutes)

app.get('/api/health', (req, res) => res.json({ ok: true }))

const PORT = process.env.PORT || 3001
app.listen(PORT, () => console.log(`AgendaCancha API corriendo en puerto ${PORT}`))
