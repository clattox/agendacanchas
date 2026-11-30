import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../../lib/api'
import { clearToken } from '../../lib/auth'
import {
  ChevronLeft, ChevronRight, CalendarDays, CheckCircle2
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

export default function Dashboard () {
  const navigate = useNavigate()
  const hoy = fechaLocal()

  const [usuario, setUsuario] = useState(null)
  const [canchas, setCanchas] = useState([])
  const [horarios, setHorarios] = useState([])
  const [diaSel, setDiaSel] = useState(hoy)
  const [reservas, setReservas] = useState([])
  const [loading, setLoading] = useState(true)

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
  }, [diaSel])

  const handleLogout = () => {
    clearToken()
    navigate('/admin/login')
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
                          <div className='h-[68px]' />
                        ) : (
                          <div className='space-y-1'>
                            {rs.map(r => {
                              const est = ESTADO[r.estado] || ESTADO.confirmada
                              return (
                                <div key={r.id} title={`${r.nombre} · ${r.telefono}${r.notas ? ' · ' + r.notas : ''}`} className={`rounded-lg px-3 py-2 flex items-start justify-between gap-2 ${est.card}`}>
                                  <div className='min-w-0'>
                                    <div className='text-sm font-semibold truncate'>{r.nombre}</div>
                                    <div className='text-xs opacity-80 whitespace-nowrap'>{r.horaInicio} – {r.horaFin}</div>
                                    <div className='text-[11px] opacity-60 truncate'>{r.telefono}</div>
                                    {r.notas && <div className='text-[11px] opacity-60 italic truncate'>{r.notas}</div>}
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

    </AdminLayout>
  )
}
