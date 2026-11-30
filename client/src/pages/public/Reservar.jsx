import { useState, useEffect } from 'react'
import { useParams } from 'react-router-dom'
import axios from 'axios'
import { MapPin, Clock, CheckCircle, ChevronLeft, ChevronRight, Phone, User, FileText } from 'lucide-react'

const API = import.meta.env.VITE_API_URL || '/api/ac'

const DIAS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb']
const MESES = ['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre']

function formatFecha (date) {
  return date.toISOString().split('T')[0]
}

function buildCalendar (year, month) {
  const firstDay = new Date(year, month, 1).getDay()
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const cells = []
  for (let i = 0; i < firstDay; i++) cells.push(null)
  for (let d = 1; d <= daysInMonth; d++) cells.push(d)
  return cells
}

export default function Reservar () {
  const { slug } = useParams()
  const [tenant, setTenant] = useState(null)
  const [canchas, setCanchas] = useState([])
  const [canchaId, setCanchaId] = useState(null)

  const hoy = new Date()
  const [calYear, setCalYear] = useState(hoy.getFullYear())
  const [calMonth, setCalMonth] = useState(hoy.getMonth())
  const [fechaSeleccionada, setFechaSeleccionada] = useState(null)

  const [slots, setSlots] = useState([])
  const [slotSel, setSlotSel] = useState(null)
  const [loadingSlots, setLoadingSlots] = useState(false)

  const [form, setForm] = useState({ nombre: '', telefono: '', notas: '' })
  const [enviando, setEnviando] = useState(false)
  const [confirmacion, setConfirmacion] = useState(null)
  const [error, setError] = useState(null)

  // Cargar tenant y canchas
  useEffect(() => {
    axios.get(`${API}/public/${slug}`)
      .then(r => setTenant(r.data))
      .catch(() => setError('Complejo no encontrado'))

    axios.get(`${API}/public/${slug}/canchas`)
      .then(r => {
        setCanchas(r.data)
        if (r.data.length > 0) setCanchaId(r.data[0].id)
      })
      .catch(() => {})
  }, [slug])

  // Cargar slots al cambiar fecha o cancha
  useEffect(() => {
    if (!fechaSeleccionada || !canchaId) { setSlots([]); return }
    setLoadingSlots(true)
    setSlotSel(null)
    axios.get(`${API}/public/${slug}/disponibilidad`, {
      params: { fecha: fechaSeleccionada, canchaId }
    })
      .then(r => setSlots(r.data))
      .catch(() => setSlots([]))
      .finally(() => setLoadingSlots(false))
  }, [fechaSeleccionada, canchaId, slug])

  const prevMes = () => {
    if (calMonth === 0) { setCalMonth(11); setCalYear(y => y - 1) }
    else setCalMonth(m => m - 1)
  }
  const nextMes = () => {
    if (calMonth === 11) { setCalMonth(0); setCalYear(y => y + 1) }
    else setCalMonth(m => m + 1)
  }

  const selDia = (d) => {
    if (!d) return
    const fecha = new Date(calYear, calMonth, d)
    if (fecha < new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate())) return
    setFechaSeleccionada(formatFecha(fecha))
    setSlotSel(null)
  }

  const handleReservar = async (e) => {
    e.preventDefault()
    if (!canchaId || !fechaSeleccionada || !slotSel) return
    if (!form.nombre.trim() || !form.telefono.trim()) return

    setEnviando(true)
    setError(null)
    try {
      const res = await axios.post(`${API}/public/${slug}/reservar`, {
        nombre: form.nombre.trim(),
        telefono: form.telefono.trim(),
        notas: form.notas.trim() || undefined,
        fecha: fechaSeleccionada,
        horaInicio: slotSel.horaInicio,
        canchaId
      })
      setConfirmacion(res.data)
    } catch (err) {
      setError(err.response?.data?.error || 'Error al reservar')
    } finally {
      setEnviando(false)
    }
  }

  // ── Pantalla de confirmación ───────────────────────────────────────────────
  if (confirmacion) {
    const cancha = canchas.find(c => c.id === confirmacion.canchaId)
    const [y, m, d] = confirmacion.fecha.split('T')[0].split('-')
    const fechaStr = `${d}/${m}/${y}`
    return (
      <div className='min-h-screen bg-verde-50 flex items-center justify-center p-4'>
        <div className='bg-white rounded-2xl shadow-lg p-8 max-w-md w-full text-center'>
          <div className='flex justify-center mb-4'>
            <CheckCircle className='w-16 h-16 text-verde-600' />
          </div>
          <h2 className='text-2xl font-bold text-verde-900 mb-2'>¡Reserva confirmada!</h2>
          <p className='text-gray-500 mb-6'>Te esperamos en {tenant?.nombre}</p>
          <div className='bg-verde-50 rounded-xl p-5 text-left space-y-3 mb-6'>
            <div className='flex justify-between'>
              <span className='text-gray-500 text-sm'>Cancha</span>
              <span className='font-semibold text-verde-800'>{cancha?.nombre}</span>
            </div>
            <div className='flex justify-between'>
              <span className='text-gray-500 text-sm'>Fecha</span>
              <span className='font-semibold'>{fechaStr}</span>
            </div>
            <div className='flex justify-between'>
              <span className='text-gray-500 text-sm'>Horario</span>
              <span className='font-semibold'>{confirmacion.horaInicio} – {confirmacion.horaFin}</span>
            </div>
            <div className='flex justify-between'>
              <span className='text-gray-500 text-sm'>Nombre</span>
              <span className='font-semibold'>{confirmacion.nombre}</span>
            </div>
            <div className='flex justify-between'>
              <span className='text-gray-500 text-sm'>Teléfono</span>
              <span className='font-semibold'>{confirmacion.telefono}</span>
            </div>
          </div>
          <button
            onClick={() => { setConfirmacion(null); setSlotSel(null); setForm({ nombre: '', telefono: '', notas: '' }) }}
            className='w-full py-3 bg-verde-600 hover:bg-verde-700 text-white font-semibold rounded-xl transition-colors'
          >
            Hacer otra reserva
          </button>
        </div>
      </div>
    )
  }

  if (error && !tenant) {
    return (
      <div className='min-h-screen bg-verde-50 flex items-center justify-center p-4'>
        <div className='text-center'>
          <MapPin className='w-12 h-12 text-gray-300 mx-auto mb-3' />
          <p className='text-gray-500'>{error}</p>
        </div>
      </div>
    )
  }

  const cells = buildCalendar(calYear, calMonth)
  const hoyStr = formatFecha(hoy)

  // ── Layout principal ────────────────────────────────────────────────────────
  return (
    <div className='min-h-screen flex flex-col' style={{ background: '#F0F4F0' }}>

      {/* Header */}
      <header className='bg-verde-600 shadow-sm'>
        <div className='max-w-5xl mx-auto px-4 py-4 flex items-center gap-3'>
          <div className='bg-white rounded-lg p-1.5'>
            <svg viewBox='0 0 24 24' className='w-6 h-6 fill-verde-600'>
              <circle cx='12' cy='12' r='10' stroke='none'/>
              <path d='M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 14H9V8h2v8zm4 0h-2V8h2v8z' fill='white'/>
            </svg>
          </div>
          <div>
            <h1 className='text-white font-bold text-lg leading-tight'>
              {tenant?.nombre || 'AgendaCancha'}
            </h1>
            <p className='text-verde-100 text-xs'>Reserva tu cancha en segundos</p>
          </div>
        </div>
      </header>

      {/* Contenido */}
      <main className='flex-1 max-w-5xl mx-auto w-full px-4 py-6'>

        {/* Desktop: 2 columnas | Mobile: 1 columna */}
        <div className='flex flex-col lg:flex-row gap-6'>

          {/* ── Columna izquierda: Cancha + Calendario + Slots ── */}
          <div className='flex-1 space-y-5'>

            {/* Selector de cancha */}
            {canchas.length > 1 && (
              <div className='bg-white rounded-2xl shadow-sm p-4'>
                <p className='text-sm font-semibold text-gray-500 mb-3 uppercase tracking-wide'>Cancha</p>
                <div className='flex flex-wrap gap-2'>
                  {canchas.map(c => (
                    <button
                      key={c.id}
                      onClick={() => { setCanchaId(c.id); setSlotSel(null) }}
                      className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all whitespace-nowrap ${
                        canchaId === c.id
                          ? 'bg-verde-600 text-white shadow-sm'
                          : 'bg-verde-50 text-verde-700 hover:bg-verde-100'
                      }`}
                    >
                      {c.nombre}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Calendario */}
            <div className='bg-white rounded-2xl shadow-sm p-4'>
              {/* Encabezado mes */}
              <div className='flex items-center justify-between mb-4'>
                <button onClick={prevMes} className='p-1.5 hover:bg-gray-100 rounded-lg transition-colors'>
                  <ChevronLeft className='w-5 h-5 text-gray-500' />
                </button>
                <span className='font-semibold text-gray-800 capitalize'>
                  {MESES[calMonth]} {calYear}
                </span>
                <button onClick={nextMes} className='p-1.5 hover:bg-gray-100 rounded-lg transition-colors'>
                  <ChevronRight className='w-5 h-5 text-gray-500' />
                </button>
              </div>

              {/* Días de semana */}
              <div className='grid grid-cols-7 mb-1'>
                {DIAS.map(d => (
                  <div key={d} className='text-center text-xs font-semibold text-gray-400 py-1'>{d}</div>
                ))}
              </div>

              {/* Celdas */}
              <div className='grid grid-cols-7 gap-1'>
                {cells.map((d, i) => {
                  if (!d) return <div key={i} />
                  const fStr = formatFecha(new Date(calYear, calMonth, d))
                  const esPasado = fStr < hoyStr
                  const esHoy = fStr === hoyStr
                  const esSel = fStr === fechaSeleccionada
                  return (
                    <button
                      key={i}
                      disabled={esPasado}
                      onClick={() => selDia(d)}
                      className={`
                        aspect-square rounded-xl text-sm font-medium transition-all
                        ${esPasado ? 'text-gray-300 cursor-not-allowed' : ''}
                        ${!esPasado && !esSel ? 'hover:bg-verde-50 text-gray-700' : ''}
                        ${esHoy && !esSel ? 'ring-2 ring-verde-400 text-verde-700' : ''}
                        ${esSel ? 'bg-verde-600 text-white shadow-md' : ''}
                      `}
                    >
                      {d}
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Slots horarios */}
            {fechaSeleccionada && (
              <div className='bg-white rounded-2xl shadow-sm p-4'>
                <div className='flex items-center gap-2 mb-4'>
                  <Clock className='w-4 h-4 text-verde-600' />
                  <p className='text-sm font-semibold text-gray-700'>
                    Horarios disponibles
                  </p>
                </div>

                {loadingSlots ? (
                  <div className='flex justify-center py-6'>
                    <div className='w-6 h-6 border-2 border-verde-600 border-t-transparent rounded-full animate-spin' />
                  </div>
                ) : slots.length === 0 ? (
                  <p className='text-center text-gray-400 py-4 text-sm'>Sin horarios disponibles para este día</p>
                ) : (
                  <div className='grid grid-cols-3 sm:grid-cols-4 gap-2'>
                    {slots.map(s => (
                      <button
                        key={s.horaInicio}
                        disabled={!s.disponible}
                        onClick={() => setSlotSel(s)}
                        className={`
                          py-2.5 rounded-xl text-sm font-semibold transition-all whitespace-nowrap
                          ${!s.disponible
                            ? 'bg-gray-100 text-gray-300 cursor-not-allowed line-through'
                            : slotSel?.horaInicio === s.horaInicio
                              ? 'bg-verde-600 text-white shadow-md scale-105'
                              : 'bg-verde-50 text-verde-700 hover:bg-verde-100 hover:scale-105'
                          }
                        `}
                      >
                        {s.horaInicio}
                      </button>
                    ))}
                  </div>
                )}

                {/* Leyenda */}
                <div className='flex gap-4 mt-4 pt-3 border-t border-gray-100'>
                  <div className='flex items-center gap-1.5'>
                    <div className='w-3 h-3 rounded bg-verde-100' />
                    <span className='text-xs text-gray-400'>Disponible</span>
                  </div>
                  <div className='flex items-center gap-1.5'>
                    <div className='w-3 h-3 rounded bg-gray-100' />
                    <span className='text-xs text-gray-400'>Reservado</span>
                  </div>
                  <div className='flex items-center gap-1.5'>
                    <div className='w-3 h-3 rounded bg-verde-600' />
                    <span className='text-xs text-gray-400'>Seleccionado</span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* ── Columna derecha: Resumen + Formulario ── */}
          <div className='lg:w-80'>
            <div className='bg-white rounded-2xl shadow-sm p-5 sticky top-6'>
              <h2 className='font-bold text-gray-800 text-base mb-4'>Tu reserva</h2>

              {/* Resumen selección */}
              <div className='space-y-2 mb-5'>
                {/* Cancha */}
                <div className='flex justify-between items-center py-2 border-b border-gray-100'>
                  <span className='text-sm text-gray-500'>Cancha</span>
                  <span className='text-sm font-semibold text-gray-800'>
                    {canchas.find(c => c.id === canchaId)?.nombre || '—'}
                  </span>
                </div>
                {/* Fecha */}
                <div className='flex justify-between items-center py-2 border-b border-gray-100'>
                  <span className='text-sm text-gray-500'>Fecha</span>
                  <span className='text-sm font-semibold text-gray-800'>
                    {fechaSeleccionada
                      ? (() => { const [y,m,d] = fechaSeleccionada.split('-'); return `${d}/${m}/${y}` })()
                      : <span className='text-gray-300'>Elige una fecha</span>}
                  </span>
                </div>
                {/* Hora */}
                <div className='flex justify-between items-center py-2 border-b border-gray-100'>
                  <span className='text-sm text-gray-500'>Horario</span>
                  <span className='text-sm font-semibold text-gray-800'>
                    {slotSel
                      ? `${slotSel.horaInicio} – ${slotSel.horaFin}`
                      : <span className='text-gray-300'>Elige un horario</span>}
                  </span>
                </div>
              </div>

              {/* Formulario */}
              <form onSubmit={handleReservar} className='space-y-3'>
                <div>
                  <label className='text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1 block'>
                    Nombre
                  </label>
                  <div className='relative'>
                    <User className='absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400' />
                    <input
                      type='text'
                      placeholder='Tu nombre completo'
                      value={form.nombre}
                      onChange={e => setForm(f => ({ ...f, nombre: e.target.value }))}
                      required
                      className='w-full pl-9 pr-3 py-2.5 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-verde-500 focus:border-transparent'
                    />
                  </div>
                </div>

                <div>
                  <label className='text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1 block'>
                    Teléfono
                  </label>
                  <div className='relative'>
                    <Phone className='absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400' />
                    <input
                      type='tel'
                      placeholder='+56 9 1234 5678'
                      value={form.telefono}
                      onChange={e => setForm(f => ({ ...f, telefono: e.target.value }))}
                      required
                      className='w-full pl-9 pr-3 py-2.5 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-verde-500 focus:border-transparent'
                    />
                  </div>
                </div>

                <div>
                  <label className='text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1 block'>
                    Notas <span className='font-normal normal-case'>(opcional)</span>
                  </label>
                  <div className='relative'>
                    <FileText className='absolute left-3 top-3 w-4 h-4 text-gray-400' />
                    <textarea
                      placeholder='Cantidad de jugadores, deporte, etc.'
                      value={form.notas}
                      onChange={e => setForm(f => ({ ...f, notas: e.target.value }))}
                      rows={2}
                      className='w-full pl-9 pr-3 py-2.5 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-verde-500 focus:border-transparent resize-none'
                    />
                  </div>
                </div>

                {error && (
                  <div className='bg-red-50 border border-red-200 text-red-600 text-sm rounded-xl px-3 py-2'>
                    {error}
                  </div>
                )}

                <button
                  type='submit'
                  disabled={!canchaId || !fechaSeleccionada || !slotSel || !form.nombre || !form.telefono || enviando}
                  className='w-full py-3 bg-verde-600 hover:bg-verde-700 disabled:bg-gray-200 disabled:text-gray-400 text-white font-bold rounded-xl transition-all text-sm mt-1'
                >
                  {enviando ? (
                    <span className='flex items-center justify-center gap-2'>
                      <span className='w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin' />
                      Reservando...
                    </span>
                  ) : 'Confirmar reserva'}
                </button>
              </form>
            </div>
          </div>

        </div>
      </main>

      {/* Footer */}
      <footer className='text-center py-4 text-xs text-gray-400'>
        AgendaCancha · {tenant?.nombre}
      </footer>
    </div>
  )
}
