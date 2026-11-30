import { useState, useEffect, useMemo } from 'react'
import { Search, CheckCircle2, XCircle } from 'lucide-react'
import api from '../../lib/api'
import { INPUT } from '../../lib/ui'
import WhatsAppLink from '../../components/WhatsAppLink'
import { fechaLocal, parseFecha, DIAS_CORTO, MESES_CORTO } from '../../lib/fechas'

const ESTADOS = {
  confirmada: { texto: 'Confirmada', clase: 'bg-verde-100 text-verde-900' },
  completada: { texto: 'Completada', clase: 'bg-blue-100 text-blue-900' },
  cancelada: { texto: 'Cancelada', clase: 'bg-gray-200 text-gray-600' }
}

const fechaCorta = (iso) => {
  const d = parseFecha(String(iso).slice(0, 10))
  return `${DIAS_CORTO[d.getDay()]} ${d.getDate()} ${MESES_CORTO[d.getMonth()]} ${d.getFullYear()}`
}

export default function Reservas () {
  const hoy = fechaLocal()
  const [desde, setDesde] = useState(hoy)
  const [hasta, setHasta] = useState('')
  const [estado, setEstado] = useState('')
  const [busqueda, setBusqueda] = useState('')
  const [q, setQ] = useState('')
  const [reservas, setReservas] = useState([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState(null)
  const [errorAccion, setErrorAccion] = useState(null)
  const [confirmando, setConfirmando] = useState(null) // id de la reserva a cancelar
  const [trabajando, setTrabajando] = useState(null)

  // Retrasa la búsqueda por texto para no consultar en cada tecla
  useEffect(() => {
    const t = setTimeout(() => setQ(busqueda.trim()), 300)
    return () => clearTimeout(t)
  }, [busqueda])

  useEffect(() => {
    let cancelado = false
    setCargando(true)
    setError(null)
    const params = {}
    if (desde) params.desde = desde
    if (hasta) params.hasta = hasta
    if (estado) params.estado = estado
    if (q) params.q = q
    api.get('/reservas', { params })
      .then(r => { if (!cancelado) setReservas(r.data) })
      .catch(() => { if (!cancelado) setError('No se pudieron cargar las reservas') })
      .finally(() => { if (!cancelado) setCargando(false) })
    return () => { cancelado = true }
  }, [desde, hasta, estado, q])

  // Hacia el futuro: de la más próxima a la más lejana; si se mira el pasado, la más reciente primero
  const ordenadas = useMemo(() => {
    const asc = !!desde && desde >= hoy
    return [...reservas].sort((a, b) => {
      const k = `${String(a.fecha).slice(0, 10)} ${a.horaInicio}`.localeCompare(`${String(b.fecha).slice(0, 10)} ${b.horaInicio}`)
      return asc ? k : -k
    })
  }, [reservas, desde, hoy])

  const cambiarEstado = async (r, nuevo) => {
    setTrabajando(r.id)
    setErrorAccion(null)
    try {
      const res = await api.patch(`/reservas/${r.id}/estado`, { estado: nuevo })
      setReservas(rs => rs.map(x => (x.id === r.id ? { ...x, estado: res.data.estado } : x)))
      setConfirmando(null)
    } catch (err) {
      setErrorAccion(err.response?.data?.error || 'No se pudo actualizar la reserva')
    } finally {
      setTrabajando(null)
    }
  }

  const limpiar = () => { setDesde(hoy); setHasta(''); setEstado(''); setBusqueda('') }

  return (
    <>
      <div className='mb-5'>
        <h1 className='text-2xl font-extrabold text-gray-900'>Reservas</h1>
        <p className='text-sm text-gray-500'>
          {cargando ? 'Cargando…' : `${reservas.length} ${reservas.length === 1 ? 'reserva' : 'reservas'}`}
        </p>
      </div>

      {/* Filtros */}
      <div className='bg-white rounded-2xl shadow-sm p-4 mb-5 flex flex-wrap gap-3 items-end'>
        <div className='w-40'>
          <label htmlFor='f-desde' className='text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1 block'>Desde</label>
          <input id='f-desde' type='date' value={desde} onChange={e => setDesde(e.target.value)} className={INPUT} />
        </div>
        <div className='w-40'>
          <label htmlFor='f-hasta' className='text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1 block'>Hasta</label>
          <input id='f-hasta' type='date' value={hasta} min={desde || undefined} onChange={e => setHasta(e.target.value)} className={INPUT} />
        </div>
        <div className='w-40'>
          <label htmlFor='f-estado' className='text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1 block'>Estado</label>
          <select id='f-estado' value={estado} onChange={e => setEstado(e.target.value)} className={INPUT}>
            <option value=''>Todos</option>
            {Object.entries(ESTADOS).map(([k, v]) => <option key={k} value={k}>{v.texto}</option>)}
          </select>
        </div>
        <div className='flex-1 min-w-[180px]'>
          <label htmlFor='f-q' className='text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1 block'>Buscar</label>
          <div className='relative'>
            <Search className='w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2' />
            <input id='f-q' value={busqueda} onChange={e => setBusqueda(e.target.value)} placeholder='Nombre o teléfono' className={`${INPUT} pl-9`} />
          </div>
        </div>
        <button onClick={limpiar} className='px-4 py-2.5 text-sm font-semibold text-gray-600 hover:bg-gray-100 rounded-xl whitespace-nowrap'>
          Limpiar
        </button>
      </div>

      {error && <p role='alert' className='text-sm text-red-600 mb-3'>{error}</p>}
      {errorAccion && <p role='alert' className='text-sm text-red-600 mb-3'>{errorAccion}</p>}

      <div className={`bg-white rounded-2xl shadow-sm overflow-x-auto transition-opacity ${cargando ? 'opacity-60' : ''}`}>
        {!cargando && ordenadas.length === 0 ? (
          <p className='text-center py-10 text-gray-400 text-sm'>No hay reservas con estos filtros</p>
        ) : (
          <table className='w-full min-w-[760px]'>
            <thead>
              <tr className='border-b border-gray-100 text-left text-xs font-semibold text-gray-400 uppercase tracking-wide'>
                <th className='py-3 px-4'>Fecha</th>
                <th className='py-3 px-2'>Horario</th>
                <th className='py-3 px-2'>Cancha</th>
                <th className='py-3 px-2'>Cliente</th>
                <th className='py-3 px-2'>Estado</th>
                <th className='py-3 px-4 text-right'>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {ordenadas.map(r => {
                const est = ESTADOS[r.estado] || ESTADOS.confirmada
                return (
                  <tr key={r.id} className='border-b border-gray-100 last:border-0 align-top'>
                    <td className='py-3 px-4 text-sm font-semibold text-gray-800 whitespace-nowrap'>{fechaCorta(r.fecha)}</td>
                    <td className='py-3 px-2 text-sm text-gray-700 whitespace-nowrap'>{r.horaInicio} – {r.horaFin}</td>
                    <td className='py-3 px-2 text-sm text-gray-700 whitespace-nowrap'>{r.cancha?.nombre || '—'}</td>
                    <td className='py-3 px-2'>
                      <div className='text-sm font-semibold text-gray-800'>{r.nombre}</div>
                      <WhatsAppLink tel={r.telefono} texto={`Hola ${r.nombre}, te escribimos por tu reserva del ${fechaCorta(r.fecha)} a las ${r.horaInicio}.`} className='text-xs text-gray-500' />
                      {r.notas && <div className='text-xs text-gray-400 italic max-w-[220px] truncate' title={r.notas}>{r.notas}</div>}
                    </td>
                    <td className='py-3 px-2'>
                      <span className={`inline-block text-xs font-semibold rounded-full px-2.5 py-1 whitespace-nowrap ${est.clase}`}>{est.texto}</span>
                    </td>
                    <td className='py-3 px-4'>
                      {r.estado === 'confirmada' && (
                        <div className='flex flex-wrap gap-2 justify-end'>
                          {confirmando === r.id ? (
                            <>
                              <span className='text-sm text-gray-600 self-center whitespace-nowrap'>¿Cancelar?</span>
                              <button onClick={() => cambiarEstado(r, 'cancelada')} disabled={trabajando === r.id} className='px-3 py-1.5 text-xs font-bold text-white bg-red-600 hover:bg-red-700 rounded-lg whitespace-nowrap'>Sí, cancelar</button>
                              <button onClick={() => setConfirmando(null)} className='px-3 py-1.5 text-xs font-semibold text-gray-600 hover:bg-gray-100 rounded-lg whitespace-nowrap'>No</button>
                            </>
                          ) : (
                            <>
                              <button onClick={() => cambiarEstado(r, 'completada')} disabled={trabajando === r.id} className='inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-verde-800 bg-verde-50 hover:bg-verde-100 rounded-lg whitespace-nowrap'>
                                <CheckCircle2 className='w-3.5 h-3.5' /> Completar
                              </button>
                              <button onClick={() => setConfirmando(r.id)} className='inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-red-700 bg-red-50 hover:bg-red-100 rounded-lg whitespace-nowrap'>
                                <XCircle className='w-3.5 h-3.5' /> Cancelar
                              </button>
                            </>
                          )}
                        </div>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}
      </div>

      <p className='text-xs text-gray-500 mt-4'>
        Cancelar una reserva libera el horario en el portal. Para crear una reserva nueva usa el Calendario.
      </p>
    </>
  )
}
