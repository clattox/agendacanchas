import { Fragment, useState, useEffect, useMemo } from 'react'
import { Search, CheckCircle2, XCircle, Wallet, Trash2 } from 'lucide-react'
import api from '../../lib/api'
import { INPUT } from '../../lib/ui'
import { METODOS, ESTADOS_PAGO, estadoPago, metodoTexto, aMonto, clp } from '../../lib/pagos'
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

// Editor de pago de una reserva: el monto es el TOTAL recibido hasta ahora (no un abono nuevo)
function EditorPago ({ reserva, onGuardado, onCerrar }) {
  const [pagado, setPagado] = useState(String(reserva.montoPagado || 0))
  const [precio, setPrecio] = useState(String(reserva.precio || reserva.cancha?.precio || 0)) // sin tarifa propia (p. ej. venía de «sin costo»): propone la de la cancha
  const [metodo, setMetodo] = useState(reserva.metodoPago || 'efectivo')
  const [sinCosto, setSinCosto] = useState(!!reserva.sinCosto)
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState(null)

  const pNum = aMonto(precio)
  const mNum = aMonto(pagado)
  const valido = sinCosto || (pNum !== null && mNum !== null && mNum <= pNum)

  const guardar = async (monto) => {
    setGuardando(true)
    setError(null)
    try {
      const r = await api.put(`/reservas/${reserva.id}/pago`, sinCosto
        ? { sinCosto: true }
        : { sinCosto: false, precio: pNum, montoPagado: monto, metodoPago: monto > 0 ? metodo : null })
      onGuardado(r.data)
    } catch (err) {
      setError(err.response?.data?.error || 'No se pudo guardar el pago')
    } finally {
      setGuardando(false)
    }
  }

  return (
    <div className='bg-gray-50 rounded-xl p-4 flex flex-wrap gap-3 items-end'>
      <label className='w-full flex items-center gap-2 text-sm font-semibold text-gray-700 cursor-pointer'>
        <input type='checkbox' checked={sinCosto} onChange={e => setSinCosto(e.target.checked)} className='w-4 h-4 accent-verde-700' />
        Sin costo (cortesía, préstamo a una institución…)
      </label>
      <div className={`w-36 ${sinCosto ? 'hidden' : ''}`}>
        <label htmlFor={`pr-${reserva.id}`} className='text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1 block'>Tarifa</label>
        <input id={`pr-${reserva.id}`} inputMode='numeric' value={precio} onChange={e => setPrecio(e.target.value)} className={INPUT} />
      </div>
      <div className={`w-36 ${sinCosto ? 'hidden' : ''}`}>
        <label htmlFor={`pg-${reserva.id}`} className='text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1 block'>Total pagado</label>
        <input id={`pg-${reserva.id}`} inputMode='numeric' value={pagado} onChange={e => setPagado(e.target.value)} className={INPUT} />
      </div>
      <div className={`w-40 ${sinCosto ? 'hidden' : ''}`}>
        <label htmlFor={`mt-${reserva.id}`} className='text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1 block'>Método</label>
        <select id={`mt-${reserva.id}`} value={metodo} onChange={e => setMetodo(e.target.value)} className={INPUT}>
          {METODOS.map(([k, t]) => <option key={k} value={k}>{t}</option>)}
        </select>
      </div>
      <button onClick={() => guardar(mNum)} disabled={!valido || guardando} className='px-4 py-2.5 text-sm font-bold text-white bg-verde-700 hover:bg-verde-800 disabled:bg-gray-200 disabled:text-gray-400 rounded-xl whitespace-nowrap'>
        {guardando ? 'Guardando…' : (sinCosto ? 'Guardar' : 'Guardar pago')}
      </button>
      <button onClick={() => { setPagado(String(pNum ?? 0)); guardar(pNum ?? 0) }} disabled={pNum === null || pNum <= 0 || guardando} hidden={sinCosto} className='px-4 py-2.5 text-sm font-bold text-verde-800 bg-verde-50 hover:bg-verde-100 disabled:opacity-50 rounded-xl whitespace-nowrap'>
        Marcar pagada
      </button>
      <button onClick={onCerrar} className='px-3 py-2.5 text-sm font-semibold text-gray-600 hover:bg-gray-100 rounded-xl whitespace-nowrap'>Cerrar</button>
      {mNum !== null && pNum !== null && mNum > pNum && <p className='w-full text-sm text-red-600'>El total pagado no puede superar la tarifa</p>}
      {error && <p role='alert' className='w-full text-sm text-red-600'>{error}</p>}
    </div>
  )
}

// true en pantallas < md (768px). Se renderiza UNA sola versión (tarjetas o tabla) para no duplicar ids del editor.
function useEsMovil () {
  const q = '(max-width: 767px)'
  const [m, setM] = useState(() => typeof window !== 'undefined' && window.matchMedia(q).matches)
  useEffect(() => {
    const mq = window.matchMedia(q)
    const f = () => setM(mq.matches)
    f()
    mq.addEventListener('change', f)
    return () => mq.removeEventListener('change', f)
  }, [])
  return m
}

export default function Reservas () {
  const esMovil = useEsMovil()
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
  const [eliminando, setEliminando] = useState(null) // id de la reserva a eliminar definitivamente
  const [editandoPago, setEditandoPago] = useState(null) // id de la reserva cuyo pago se edita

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

  const eliminar = async (r) => {
    setTrabajando(r.id)
    setErrorAccion(null)
    try {
      await api.delete(`/reservas/${r.id}`)
      setReservas(rs => rs.filter(x => x.id !== r.id))
      setEliminando(null)
      if (editandoPago === r.id) setEditandoPago(null)
    } catch (err) {
      setErrorAccion(err.response?.data?.error || 'No se pudo eliminar la reserva')
    } finally {
      setTrabajando(null)
    }
  }

  const pagoDe = (r) => {
    const ep = ESTADOS_PAGO[estadoPago(r)]
    return (
      <>
      <span className={`inline-block text-xs font-semibold rounded-full px-2.5 py-1 whitespace-nowrap ${ep.clase}`}>{ep.texto}</span>
      {r.precio > 0 && (
        <div className='text-xs text-gray-500 mt-1 whitespace-nowrap'>
          {clp(r.montoPagado)} de {clp(r.precio)}{r.montoPagado > 0 && r.metodoPago ? ` · ${metodoTexto(r.metodoPago)}` : ''}
        </div>
      )}
      <button onClick={() => setEditandoPago(editandoPago === r.id ? null : r.id)} className='mt-1 inline-flex items-center gap-1 text-xs font-semibold text-verde-700 hover:underline whitespace-nowrap py-1.5 -my-0.5'>
        <Wallet className='w-3.5 h-3.5' /> {r.sinCosto ? 'Editar' : (r.precio > 0 ? 'Registrar pago' : 'Definir tarifa')}
      </button>
      </>
    )
  }

  const accionesDe = (r, movil) => {
    const bt = movil ? 'px-3.5 py-2.5' : 'px-3 py-1.5'
    return (
      <div className={`flex flex-wrap gap-2 ${movil ? '' : 'justify-end'}`}>
        {eliminando === r.id ? (
          <>
            <span className='text-sm text-gray-600 self-center'>
              ¿Eliminar para siempre?{r.montoPagado > 0 ? ` Se perderá el pago de ${clp(r.montoPagado)}.` : ''}
            </span>
            <button onClick={() => eliminar(r)} disabled={trabajando === r.id} className={`${bt} text-xs font-bold text-white bg-red-600 hover:bg-red-700 rounded-lg whitespace-nowrap`}>Sí, eliminar</button>
            <button onClick={() => setEliminando(null)} className={`${bt} text-xs font-semibold text-gray-600 hover:bg-gray-100 rounded-lg whitespace-nowrap`}>No</button>
          </>
        ) : confirmando === r.id ? (
          <>
            <span className='text-sm text-gray-600 self-center whitespace-nowrap'>¿Cancelar?</span>
            <button onClick={() => cambiarEstado(r, 'cancelada')} disabled={trabajando === r.id} className={`${bt} text-xs font-bold text-white bg-red-600 hover:bg-red-700 rounded-lg whitespace-nowrap`}>Sí, cancelar</button>
            <button onClick={() => setConfirmando(null)} className={`${bt} text-xs font-semibold text-gray-600 hover:bg-gray-100 rounded-lg whitespace-nowrap`}>No</button>
          </>
        ) : (
          <>
            {r.estado === 'confirmada' && (
              <>
                <button onClick={() => cambiarEstado(r, 'completada')} disabled={trabajando === r.id} className={`inline-flex items-center gap-1.5 ${bt} text-xs font-bold text-verde-800 bg-verde-50 hover:bg-verde-100 rounded-lg whitespace-nowrap`}>
                  <CheckCircle2 className='w-3.5 h-3.5' /> Completar
                </button>
                <button onClick={() => setConfirmando(r.id)} className={`inline-flex items-center gap-1.5 ${bt} text-xs font-bold text-red-700 bg-red-50 hover:bg-red-100 rounded-lg whitespace-nowrap`}>
                  <XCircle className='w-3.5 h-3.5' /> Cancelar
                </button>
              </>
            )}
            <button onClick={() => { setEliminando(r.id); setConfirmando(null) }} aria-label={`Eliminar reserva de ${r.nombre}`} className={`inline-flex items-center gap-1.5 ${bt} text-xs font-semibold text-gray-500 hover:text-red-700 hover:bg-red-50 rounded-lg whitespace-nowrap`}>
              <Trash2 className='w-3.5 h-3.5' /> Eliminar
            </button>
          </>
        )}
      </div>
    )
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
      <div className='bg-white rounded-2xl shadow-sm p-4 mb-5 grid grid-cols-2 gap-3 md:flex md:flex-wrap md:items-end'>
        <div className='md:w-40'>
          <label htmlFor='f-desde' className='text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1 block'>Desde</label>
          <input id='f-desde' type='date' value={desde} onChange={e => setDesde(e.target.value)} className={INPUT} />
        </div>
        <div className='md:w-40'>
          <label htmlFor='f-hasta' className='text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1 block'>Hasta</label>
          <input id='f-hasta' type='date' value={hasta} min={desde || undefined} onChange={e => setHasta(e.target.value)} className={INPUT} />
        </div>
        <div className='col-span-2 md:col-span-1 md:w-40'>
          <label htmlFor='f-estado' className='text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1 block'>Estado</label>
          <select id='f-estado' value={estado} onChange={e => setEstado(e.target.value)} className={INPUT}>
            <option value=''>Todos</option>
            {Object.entries(ESTADOS).map(([k, v]) => <option key={k} value={k}>{v.texto}</option>)}
          </select>
        </div>
        <div className='col-span-2 md:flex-1 md:min-w-[180px]'>
          <label htmlFor='f-q' className='text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1 block'>Buscar</label>
          <div className='relative'>
            <Search className='w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2' />
            <input id='f-q' value={busqueda} onChange={e => setBusqueda(e.target.value)} placeholder='Nombre o teléfono' className={`${INPUT} pl-9`} />
          </div>
        </div>
        <button onClick={limpiar} className='col-span-2 md:col-auto px-4 py-2.5 text-sm font-semibold text-gray-600 hover:bg-gray-100 rounded-xl whitespace-nowrap'>
          Limpiar
        </button>
      </div>

      {error && <p role='alert' className='text-sm text-red-600 mb-3'>{error}</p>}
      {errorAccion && <p role='alert' className='text-sm text-red-600 mb-3'>{errorAccion}</p>}

      {!cargando && ordenadas.length === 0 && (
        <p className='bg-white rounded-2xl shadow-sm text-center py-10 text-gray-400 text-sm'>No hay reservas con estos filtros</p>
      )}

      {/* Móvil: una tarjeta por reserva */}
      {esMovil && <ul className={`space-y-3 transition-opacity ${cargando ? 'opacity-60' : ''}`}>
        {ordenadas.map(r => {
          const est = ESTADOS[r.estado] || ESTADOS.confirmada
          return (
            <li key={r.id} className='bg-white rounded-2xl shadow-sm p-4'>
              <div className='flex items-start justify-between gap-2'>
                <div className='min-w-0'>
                  <div className='text-base font-bold text-gray-900'>{fechaCorta(r.fecha)}</div>
                  <div className='text-sm text-gray-600'>{r.horaInicio} – {r.horaFin} · {r.cancha?.nombre || '—'}</div>
                </div>
                <span className={`shrink-0 text-xs font-semibold rounded-full px-2.5 py-1 ${est.clase}`}>{est.texto}</span>
              </div>
              <div className='mt-3 pt-3 border-t border-gray-100'>
                <div className='text-sm font-semibold text-gray-800'>{r.nombre}</div>
                <WhatsAppLink tel={r.telefono} texto={`Hola ${r.nombre}, te escribimos por tu reserva del ${fechaCorta(r.fecha)} a las ${r.horaInicio}.`} className='text-sm text-gray-600' />
                {r.notas && <div className='text-xs text-gray-400 italic mt-0.5'>{r.notas}</div>}
              </div>
              <div className='mt-3 pt-3 border-t border-gray-100'>{pagoDe(r)}</div>
              {editandoPago === r.id && (
                <div className='mt-3'>
                  <EditorPago
                    reserva={r}
                    onCerrar={() => setEditandoPago(null)}
                    onGuardado={(u) => { setReservas(rs => rs.map(x => (x.id === u.id ? { ...x, precio: u.precio, montoPagado: u.montoPagado, metodoPago: u.metodoPago, sinCosto: u.sinCosto } : x))); setEditandoPago(null) }}
                  />
                </div>
              )}
              <div className='mt-3 pt-3 border-t border-gray-100'>{accionesDe(r, true)}</div>
            </li>
          )
        })}
      </ul>}

      {!esMovil && <div className={`bg-white rounded-2xl shadow-sm overflow-x-auto transition-opacity ${cargando ? 'opacity-60' : ''}`}>
        {ordenadas.length > 0 && (
          <table className='w-full min-w-[900px]'>
            <thead>
              <tr className='border-b border-gray-100 text-left text-xs font-semibold text-gray-400 uppercase tracking-wide'>
                <th className='py-3 px-4'>Fecha</th>
                <th className='py-3 px-2'>Horario</th>
                <th className='py-3 px-2'>Cancha</th>
                <th className='py-3 px-2'>Cliente</th>
                <th className='py-3 px-2'>Estado</th>
                <th className='py-3 px-2'>Pago</th>
                <th className='py-3 px-4 text-right'>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {ordenadas.map(r => {
                const est = ESTADOS[r.estado] || ESTADOS.confirmada
                const ep = ESTADOS_PAGO[estadoPago(r)]
                return (
                  <Fragment key={r.id}>
                  <tr className='border-b border-gray-100 last:border-0 align-top'>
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
                    <td className='py-3 px-2'>
                      {pagoDe(r)}
                    </td>
                    <td className='py-3 px-4'>
                      {accionesDe(r, false)}
                    </td>
                  </tr>
                  {editandoPago === r.id && (
                    <tr className='border-b border-gray-100'>
                      <td colSpan={7} className='px-4 pb-4'>
                        <EditorPago
                          reserva={r}
                          onCerrar={() => setEditandoPago(null)}
                          onGuardado={(u) => { setReservas(rs => rs.map(x => (x.id === u.id ? { ...x, precio: u.precio, montoPagado: u.montoPagado, metodoPago: u.metodoPago, sinCosto: u.sinCosto } : x))); setEditandoPago(null) }}
                        />
                      </td>
                    </tr>
                  )}
                  </Fragment>
                )
              })}
            </tbody>
          </table>
        )}
      </div>}

      <p className='text-xs text-gray-500 mt-4'>
        Cancelar una reserva libera el horario en el portal y conserva el historial; «Eliminar» la borra para siempre (úsalo para errores o pruebas). Para crear una reserva nueva usa el Calendario. Los pagos se registran a mano: anota aquí lo que el cliente te pagó (efectivo o transferencia). Si cancelas una reserva que ya tenía pago, el dinero recibido queda anotado y aparece aparte en Reportes para que decidas si lo devuelves.
      </p>
    </>
  )
}
