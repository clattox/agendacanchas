import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../../lib/api'
import { clearToken } from '../../lib/auth'
import {
  ChevronLeft, ChevronRight, CalendarDays, CheckCircle2, Plus, X
} from 'lucide-react'
import AdminLayout from '../../components/AdminLayout'
import { LogoMark } from '../../components/Logo'
import {
  DIAS_CORTO, MESES_CORTO, fechaLocal, parseFecha, sumarDias, semanaDe, horaNum, horaStr
} from '../../lib/fechas'

const ESTADO = {
  confirmada: { card: 'bg-verde-100 text-verde-900', icono: 'text-verde-600' },
  completada: { card: 'bg-blue-100 text-blue-900', icono: 'text-blue-600' }
}

const INPUT = 'w-full px-3 py-2.5 text-sm bg-white border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-verde-500 focus:border-transparent'

// "24 – 30 nov 2026"
function etiquetaSemana (semana) {
  const a = semana[0]
  const b = semana[6]
  const mesA = MESES_CORTO[a.getMonth()]
  const mesB = MESES_CORTO[b.getMonth()]
  if (a.getFullYear() !== b.getFullYear()) return `${a.getDate()} ${mesA} ${a.getFullYear()} – ${b.getDate()} ${mesB} ${b.getFullYear()}`
  if (a.getMonth() !== b.getMonth()) return `${a.getDate()} ${mesA} – ${b.getDate()} ${mesB} ${b.getFullYear()}`
  return `${a.getDate()} – ${b.getDate()} ${mesB} ${b.getFullYear()}`
}

// Horas de atención (enteras) de un día según los horarios del complejo
function horasDeAtencion (horarios, fechaStr) {
  const h = horarios.find(x => x.diaSemana === parseFecha(fechaStr).getDay() && x.activo)
  if (!h) return []
  const horas = []
  for (let i = horaNum(h.horaInicio); i < horaNum(h.horaFin); i++) horas.push(i)
  return horas
}

// ── Modal: agregar reserva manual (usa POST /reservas, ya filtrado por tenant) ──
function ModalReserva ({ inicial, canchas, horarios, diaSel, onClose, onCreada }) {
  const [form, setForm] = useState({
    canchaId: inicial.canchaId ?? canchas[0]?.id ?? '',
    fecha: diaSel,
    hora: inicial.hora ?? null,
    nombre: '',
    telefono: ''
  })
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const delDia = horasDeAtencion(horarios, form.fecha)
  const opciones = delDia.length > 0 ? delDia : Array.from({ length: 15 }, (_, i) => i + 8)
  const hora = opciones.includes(form.hora) ? form.hora : opciones[0]

  const submit = async (e) => {
    e.preventDefault()
    setEnviando(true)
    setError(null)
    try {
      await api.post('/reservas', {
        nombre: form.nombre.trim(),
        telefono: form.telefono.trim(),
        fecha: form.fecha,
        horaInicio: horaStr(hora),
        horaFin: horaStr(hora + 1),
        canchaId: Number(form.canchaId)
      })
      onCreada(form.fecha)
    } catch (err) {
      setError(err.response?.data?.error || 'No se pudo crear la reserva')
    } finally {
      setEnviando(false)
    }
  }

  return (
    <div className='fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4'>
      <div className='absolute inset-0 bg-black/50' onClick={onClose} />
      <form
        onSubmit={submit}
        role='dialog'
        aria-modal='true'
        aria-label='Agregar reserva'
        className='relative bg-white w-full sm:max-w-md rounded-t-2xl sm:rounded-2xl shadow-2xl p-5 space-y-4 max-h-[90vh] overflow-y-auto'
      >
        <div className='flex items-center justify-between'>
          <h2 className='text-lg font-extrabold text-gray-900'>Agregar reserva</h2>
          <button type='button' onClick={onClose} aria-label='Cerrar' className='p-1 text-gray-400 hover:text-gray-700'>
            <X className='w-5 h-5' />
          </button>
        </div>

        <div className='grid grid-cols-2 gap-3'>
          <div className='col-span-2 sm:col-span-1'>
            <label htmlFor='m-cancha' className='text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1 block'>Cancha</label>
            <select id='m-cancha' value={form.canchaId} onChange={e => setForm(f => ({ ...f, canchaId: e.target.value }))} className={INPUT}>
              {canchas.map(c => <option key={c.id} value={c.id}>{c.nombre}</option>)}
            </select>
          </div>
          <div className='col-span-2 sm:col-span-1'>
            <label htmlFor='m-fecha' className='text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1 block'>Fecha</label>
            <input id='m-fecha' type='date' required value={form.fecha} onChange={e => e.target.value && setForm(f => ({ ...f, fecha: e.target.value }))} className={INPUT} />
          </div>
          <div className='col-span-2'>
            <label htmlFor='m-hora' className='text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1 block'>Horario (1 hora)</label>
            <select id='m-hora' value={hora} onChange={e => setForm(f => ({ ...f, hora: Number(e.target.value) }))} className={INPUT}>
              {opciones.map(h => <option key={h} value={h}>{horaStr(h)} – {horaStr(h + 1)}</option>)}
            </select>
          </div>
          <div className='col-span-2'>
            <label htmlFor='m-nombre' className='text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1 block'>Nombre del cliente</label>
            <input id='m-nombre' type='text' required value={form.nombre} onChange={e => setForm(f => ({ ...f, nombre: e.target.value }))} placeholder='Nombre o equipo' className={INPUT} />
          </div>
          <div className='col-span-2'>
            <label htmlFor='m-tel' className='text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1 block'>Teléfono</label>
            <input id='m-tel' type='tel' required value={form.telefono} onChange={e => setForm(f => ({ ...f, telefono: e.target.value }))} placeholder='+56 9 1234 5678' className={INPUT} />
          </div>
        </div>

        {error && (
          <div role='alert' className='bg-red-50 border border-red-200 text-red-700 text-sm rounded-xl px-3 py-2'>{error}</div>
        )}

        <div className='flex flex-wrap gap-3 justify-end'>
          <button type='button' onClick={onClose} className='px-4 py-2.5 text-sm font-semibold text-gray-600 hover:bg-gray-100 rounded-xl whitespace-nowrap'>
            Cancelar
          </button>
          <button
            type='submit'
            disabled={enviando || !form.canchaId || !form.nombre.trim() || !form.telefono.trim()}
            className='px-5 py-2.5 text-sm font-bold text-white bg-verde-700 hover:bg-verde-800 disabled:bg-gray-200 disabled:text-gray-400 rounded-xl whitespace-nowrap'
          >
            {enviando ? 'Guardando…' : 'Guardar reserva'}
          </button>
        </div>
      </form>
    </div>
  )
}

export default function Dashboard () {
  const navigate = useNavigate()
  const hoy = fechaLocal()

  const [usuario, setUsuario] = useState(null)
  const [canchas, setCanchas] = useState([])
  const [horarios, setHorarios] = useState([])
  const [diaSel, setDiaSel] = useState(hoy)
  const [reservas, setReservas] = useState([])
  const [loading, setLoading] = useState(true)
  const [recarga, setRecarga] = useState(0)
  const [modal, setModal] = useState(null) // null | { canchaId?, hora? }

  useEffect(() => {
    api.get('/auth/me').then(r => setUsuario(r.data)).catch(() => {})
    api.get('/canchas').then(r => setCanchas(r.data.filter(c => c.activa !== false))).catch(() => {})
    api.get('/horarios').then(r => setHorarios(r.data)).catch(() => {})
  }, [])

  // Reservas del día seleccionado
  useEffect(() => {
    let cancelado = false
    setLoading(true)
    api.get('/reservas', { params: { fecha: diaSel } })
      .then(r => { if (!cancelado) setReservas(r.data) })
      .catch(() => { if (!cancelado) setReservas([]) })
      .finally(() => { if (!cancelado) setLoading(false) })
    return () => { cancelado = true }
  }, [diaSel, recarga])

  const handleLogout = () => {
    clearToken()
    navigate('/admin/login')
  }

  const onCreada = (fecha) => {
    setModal(null)
    if (fecha === diaSel) setRecarga(n => n + 1)
    else setDiaSel(fecha)
  }

  const semana = semanaDe(diaSel)
  const reservasDia = reservas.filter(r => r.fecha.startsWith(diaSel) && r.estado !== 'cancelada')

  // Filas: horas de atención del día + cualquier hora que ya tenga una reserva
  const horasSet = new Set(horasDeAtencion(horarios, diaSel))
  reservasDia.forEach(r => horasSet.add(horaNum(r.horaInicio)))
  const horas = [...horasSet].sort((a, b) => a - b)

  const reservasCelda = (canchaId, h) =>
    reservasDia.filter(r => r.canchaId === canchaId && horaNum(r.horaInicio) === h)

  return (
    <AdminLayout usuario={usuario} onLogout={handleLogout}>

      {/* Encabezado */}
      <div className='flex flex-wrap gap-3 items-center justify-between mb-5'>
        <div>
          <h1 className='text-2xl font-extrabold text-gray-900'>Calendario de reservas</h1>
          <p className='text-sm text-gray-500'>Gestión semanal de canchas</p>
        </div>
        <button
          onClick={() => setModal({})}
          disabled={canchas.length === 0}
          className='inline-flex items-center gap-2 px-4 py-2.5 bg-verde-700 hover:bg-verde-800 disabled:bg-gray-200 disabled:text-gray-400 text-white text-sm font-bold rounded-xl transition-colors whitespace-nowrap'
        >
          <Plus className='w-4 h-4' />
          Agregar reserva
        </button>
      </div>

      {/* Navegación de semana */}
      <div className='flex flex-wrap gap-3 items-center justify-between mb-3'>
        <div className='flex items-center gap-1'>
          <button onClick={() => setDiaSel(sumarDias(diaSel, -7))} aria-label='Semana anterior' className='p-2 bg-white hover:bg-gray-50 border border-gray-200 rounded-lg'>
            <ChevronLeft className='w-4 h-4 text-gray-600' />
          </button>
          <div className='flex items-center gap-2 px-4 py-2 bg-white border border-gray-200 rounded-lg text-sm font-semibold text-gray-800 whitespace-nowrap'>
            <CalendarDays className='w-4 h-4 text-gray-500' />
            {etiquetaSemana(semana)}
          </div>
          <button onClick={() => setDiaSel(sumarDias(diaSel, 7))} aria-label='Semana siguiente' className='p-2 bg-white hover:bg-gray-50 border border-gray-200 rounded-lg'>
            <ChevronRight className='w-4 h-4 text-gray-600' />
          </button>
        </div>
        <button
          onClick={() => setDiaSel(hoy)}
          className='px-3 py-2 text-sm font-semibold text-verde-700 bg-verde-50 hover:bg-verde-100 rounded-lg transition-colors whitespace-nowrap'
        >
          Hoy
        </button>
      </div>

      {/* Días de la semana */}
      <div className='flex gap-2 overflow-x-auto pb-1 mb-4'>
        {semana.map(d => {
          const s = fechaLocal(d)
          const sel = s === diaSel
          return (
            <button
              key={s}
              onClick={() => setDiaSel(s)}
              aria-pressed={sel}
              className={`flex-1 min-w-[56px] px-3 py-2 rounded-xl text-center transition-colors ${
                sel ? 'bg-verde-600 text-white shadow-sm' : 'bg-white text-gray-600 hover:bg-verde-50'
              } ${s === hoy && !sel ? 'ring-2 ring-verde-400' : ''}`}
            >
              <div className='text-[11px] font-semibold uppercase tracking-wide'>{DIAS_CORTO[d.getDay()]}</div>
              <div className='text-lg font-bold leading-tight'>{d.getDate()}</div>
            </button>
          )
        })}
      </div>

      {/* Grilla hora × cancha */}
      <div className={`bg-white rounded-2xl shadow-sm overflow-x-auto transition-opacity ${loading ? 'opacity-60' : ''}`}>
        {canchas.length === 0 ? (
          <p className='text-center py-10 text-gray-400 text-sm'>No hay canchas configuradas aún</p>
        ) : horas.length === 0 ? (
          <p className='text-center py-10 text-gray-400 text-sm'>Sin horario de atención este día</p>
        ) : (
          <table className='w-full' style={{ minWidth: 88 + canchas.length * 180 }}>
            <thead>
              <tr className='border-b border-gray-100'>
                <th className='sticky left-0 z-[1] bg-white w-[88px] py-3 px-4 text-left text-xs font-semibold text-gray-400 uppercase tracking-wide'>
                  Hora
                </th>
                {canchas.map(c => (
                  <th key={c.id} className='py-3 px-2 text-left min-w-[180px]'>
                    <div className='flex items-center gap-2 text-sm font-bold text-gray-800 whitespace-nowrap'>
                      <LogoMark className='w-5 h-4 text-verde-600' />
                      {c.nombre}
                    </div>
                    <div className='text-xs font-normal text-gray-400 capitalize pl-7'>{c.deporte}</div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {horas.map(h => (
                <tr key={h} className='border-b border-gray-100 last:border-0'>
                  <td className='sticky left-0 z-[1] bg-white py-3 px-4 text-sm font-bold text-gray-700 whitespace-nowrap border-r border-gray-100'>
                    {horaStr(h)}
                  </td>
                  {canchas.map(c => {
                    const rs = reservasCelda(c.id, h)
                    return (
                      <td key={c.id} className='p-1.5 align-top'>
                        {rs.length === 0 ? (
                          <button
                            onClick={() => setModal({ canchaId: c.id, hora: h })}
                            aria-label={`Agregar reserva en ${c.nombre} a las ${horaStr(h)}`}
                            className='group w-full h-[68px] rounded-lg flex items-center justify-center text-verde-600 hover:bg-verde-50 focus-visible:bg-verde-50 transition-colors'
                          >
                            <Plus className='w-4 h-4 opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100' />
                          </button>
                        ) : (
                          <div className='space-y-1'>
                            {rs.map(r => {
                              const est = ESTADO[r.estado] || ESTADO.confirmada
                              return (
                                <div key={r.id} title={`${r.nombre} · ${r.telefono}`} className={`rounded-lg px-3 py-2 flex items-start justify-between gap-2 ${est.card}`}>
                                  <div className='min-w-0'>
                                    <div className='text-sm font-semibold truncate'>{r.nombre}</div>
                                    <div className='text-xs opacity-80 whitespace-nowrap'>{r.horaInicio} – {r.horaFin}</div>
                                    <div className='text-[11px] opacity-60 truncate'>{r.telefono}</div>
                                  </div>
                                  <CheckCircle2 className={`w-5 h-5 shrink-0 ${est.icono}`} />
                                </div>
                              )
                            })}
                          </div>
                        )}
                      </td>
                    )
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Leyenda */}
      <div className='flex flex-wrap gap-x-5 gap-y-2 mt-4 text-sm text-gray-600'>
        <span className='inline-flex items-center gap-1.5'>
          <CheckCircle2 className='w-4 h-4 text-verde-600' /> Confirmada
        </span>
        <span className='inline-flex items-center gap-1.5'>
          <CheckCircle2 className='w-4 h-4 text-blue-600' /> Completada
        </span>
      </div>

      {modal && (
        <ModalReserva
          inicial={modal}
          canchas={canchas}
          horarios={horarios}
          diaSel={diaSel}
          onClose={() => setModal(null)}
          onCreada={onCreada}
        />
      )}
    </AdminLayout>
  )
}
