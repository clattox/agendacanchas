import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../../lib/api'
import { clearToken } from '../../lib/auth'
import { CalendarDays, LogOut, ChevronLeft, ChevronRight, CheckCircle, XCircle, Clock } from 'lucide-react'

const DIAS_CORTO = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb']
const MESES = ['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre']

function formatFecha (date) {
  return date.toISOString().split('T')[0]
}

function getSemana (base) {
  const lunes = new Date(base)
  const dow = lunes.getDay()
  const diff = dow === 0 ? -6 : 1 - dow
  lunes.setDate(lunes.getDate() + diff)
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(lunes)
    d.setDate(lunes.getDate() + i)
    return d
  })
}

const ESTADO_COLORS = {
  confirmada: 'bg-verde-100 text-verde-800 border-verde-200',
  completada: 'bg-blue-100 text-blue-800 border-blue-200',
  cancelada:  'bg-red-100 text-red-500 border-red-200'
}

export default function Dashboard () {
  const navigate = useNavigate()
  const [usuario, setUsuario] = useState(null)
  const [canchas, setCanchas] = useState([])
  const [reservas, setReservas] = useState([])
  const [semana, setSemana] = useState(getSemana(new Date()))
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get('/auth/me').then(r => setUsuario(r.data)).catch(() => {})
    api.get('/canchas').then(r => setCanchas(r.data)).catch(() => {})
  }, [])

  useEffect(() => {
    setLoading(true)
    // Cargar reservas para cada día de la semana
    const promesas = semana.map(d =>
      api.get('/reservas', { params: { fecha: formatFecha(d) } })
        .then(r => r.data).catch(() => [])
    )
    Promise.all(promesas).then(resultados => {
      setReservas(resultados.flat())
      setLoading(false)
    })
  }, [semana])

  const prevSemana = () => {
    const nueva = new Date(semana[0])
    nueva.setDate(nueva.getDate() - 7)
    setSemana(getSemana(nueva))
  }
  const nextSemana = () => {
    const nueva = new Date(semana[0])
    nueva.setDate(nueva.getDate() + 7)
    setSemana(getSemana(nueva))
  }
  const irHoy = () => setSemana(getSemana(new Date()))

  const getReservasSlot = (canchaId, fecha, hora) => {
    const fStr = formatFecha(fecha)
    return reservas.filter(r =>
      r.canchaId === canchaId &&
      r.fecha.startsWith(fStr) &&
      r.horaInicio === hora &&
      r.estado !== 'cancelada'
    )
  }

  const handleLogout = () => {
    clearToken()
    navigate('/admin/login')
  }

  const hoyStr = formatFecha(new Date())

  return (
    <div className='min-h-screen flex flex-col' style={{ background: '#F0F4F0' }}>

      {/* Topbar */}
      <header className='bg-verde-900 shadow'>
        <div className='max-w-7xl mx-auto px-4 py-3 flex flex-wrap gap-3 items-center justify-between'>
          <div className='flex items-center gap-3'>
            <CalendarDays className='w-5 h-5 text-verde-400' />
            <span className='text-white font-bold text-base'>AgendaCancha</span>
            {usuario && (
              <span className='text-verde-300 text-sm hidden sm:inline'>— {usuario.nombre}</span>
            )}
          </div>
          <button
            onClick={handleLogout}
            className='flex items-center gap-1.5 text-verde-300 hover:text-white text-sm transition-colors'
          >
            <LogOut className='w-4 h-4' />
            <span className='whitespace-nowrap'>Cerrar sesión</span>
          </button>
        </div>
      </header>

      {/* Navegación semana */}
      <div className='bg-white border-b border-gray-200 shadow-sm'>
        <div className='max-w-7xl mx-auto px-4 py-3 flex flex-wrap gap-3 items-center justify-between'>
          <div className='flex items-center gap-2'>
            <button onClick={prevSemana} className='p-1.5 hover:bg-gray-100 rounded-lg transition-colors'>
              <ChevronLeft className='w-5 h-5 text-gray-500' />
            </button>
            <span className='font-semibold text-gray-800 text-sm min-w-[200px] text-center'>
              {MESES[semana[0].getMonth()]} {semana[0].getFullYear()}
              {semana[0].getMonth() !== semana[6].getMonth() &&
                ` – ${MESES[semana[6].getMonth()]}`}
            </span>
            <button onClick={nextSemana} className='p-1.5 hover:bg-gray-100 rounded-lg transition-colors'>
              <ChevronRight className='w-5 h-5 text-gray-500' />
            </button>
          </div>
          <button
            onClick={irHoy}
            className='px-3 py-1.5 text-sm font-semibold text-verde-700 bg-verde-50 hover:bg-verde-100 rounded-lg transition-colors whitespace-nowrap'
          >
            Hoy
          </button>
        </div>
      </div>

      {/* Tabla semanal */}
      <main className='flex-1 max-w-7xl mx-auto w-full px-4 py-5'>
        <div className='bg-white rounded-2xl shadow-sm overflow-x-auto'>
          <table className='min-w-[700px] w-full'>
            <thead>
              <tr className='border-b border-gray-100'>
                <th className='w-24 py-3 px-4 text-left text-xs font-semibold text-gray-400 uppercase tracking-wide'>
                  Cancha
                </th>
                {semana.map(d => {
                  const dStr = formatFecha(d)
                  const esHoy = dStr === hoyStr
                  return (
                    <th key={dStr} className={`py-3 px-2 text-center min-w-[90px] ${esHoy ? 'bg-verde-50' : ''}`}>
                      <div className={`text-xs font-semibold uppercase tracking-wide ${esHoy ? 'text-verde-600' : 'text-gray-400'}`}>
                        {DIAS_CORTO[d.getDay()]}
                      </div>
                      <div className={`text-lg font-bold leading-tight ${esHoy ? 'text-verde-700' : 'text-gray-700'}`}>
                        {d.getDate()}
                      </div>
                    </th>
                  )
                })}
              </tr>
            </thead>
            <tbody>
              {canchas.map((cancha, ci) => (
                <tr key={cancha.id} className={ci % 2 === 0 ? '' : 'bg-gray-50'}>
                  <td className='py-3 px-4 border-r border-gray-100'>
                    <span className='text-sm font-semibold text-gray-700 whitespace-nowrap'>{cancha.nombre}</span>
                    <div className='text-xs text-gray-400'>{cancha.deporte}</div>
                  </td>
                  {semana.map(d => {
                    const dStr = formatFecha(d)
                    const esHoy = dStr === hoyStr
                    // Buscar todas las reservas de esta cancha en este día
                    const rsDia = reservas.filter(r =>
                      r.canchaId === cancha.id &&
                      r.fecha.startsWith(dStr) &&
                      r.estado !== 'cancelada'
                    )
                    return (
                      <td key={dStr} className={`py-2 px-2 align-top ${esHoy ? 'bg-verde-50' : ''}`}>
                        <div className='space-y-1 min-h-[40px]'>
                          {rsDia.length === 0 ? (
                            <div className='text-xs text-gray-300 text-center pt-2'>—</div>
                          ) : (
                            rsDia.map(r => (
                              <div
                                key={r.id}
                                className={`text-xs px-2 py-1 rounded-lg border font-medium ${ESTADO_COLORS[r.estado] || ''}`}
                              >
                                <div className='font-semibold truncate'>{r.horaInicio} {r.nombre}</div>
                                <div className='text-gray-400 truncate'>{r.telefono}</div>
                              </div>
                            ))
                          )}
                        </div>
                      </td>
                    )
                  })}
                </tr>
              ))}
              {canchas.length === 0 && (
                <tr>
                  <td colSpan={8} className='text-center py-10 text-gray-400 text-sm'>
                    No hay canchas configuradas aún
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Resumen del día */}
        <div className='mt-5'>
          <h3 className='text-sm font-semibold text-gray-500 uppercase tracking-wide mb-3'>Reservas de hoy</h3>
          {loading ? (
            <div className='flex justify-center py-6'>
              <div className='w-6 h-6 border-2 border-verde-600 border-t-transparent rounded-full animate-spin' />
            </div>
          ) : (
            <div className='grid gap-3 sm:grid-cols-2 lg:grid-cols-3'>
              {reservas
                .filter(r => r.fecha.startsWith(hoyStr) && r.estado !== 'cancelada')
                .sort((a, b) => a.horaInicio.localeCompare(b.horaInicio))
                .map(r => {
                  const cancha = canchas.find(c => c.id === r.canchaId)
                  return (
                    <div key={r.id} className='bg-white rounded-xl shadow-sm p-4 flex gap-3 items-start'>
                      <div className='bg-verde-100 text-verde-700 font-bold text-sm rounded-lg px-2 py-1 whitespace-nowrap'>
                        {r.horaInicio}
                      </div>
                      <div className='min-w-0'>
                        <div className='font-semibold text-gray-800 text-sm truncate'>{r.nombre}</div>
                        <div className='text-xs text-gray-400'>{cancha?.nombre} · {r.telefono}</div>
                        {r.notas && <div className='text-xs text-gray-400 mt-0.5 truncate'>{r.notas}</div>}
                      </div>
                    </div>
                  )
                })}
              {reservas.filter(r => r.fecha.startsWith(hoyStr) && r.estado !== 'cancelada').length === 0 && (
                <div className='col-span-3 text-center py-6 text-gray-400 text-sm'>
                  Sin reservas para hoy
                </div>
              )}
            </div>
          )}
        </div>
      </main>
    </div>
  )
}
