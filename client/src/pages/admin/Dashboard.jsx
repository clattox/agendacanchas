import { useState, useEffect } from 'react'
import api from '../../lib/api'
import {
  ChevronLeft, ChevronRight, CalendarDays, CheckCircle2, Plus, X, Ban
} from 'lucide-react'
import { LogoMark } from '../../components/Logo'
import WhatsAppLink from '../../components/WhatsAppLink'
import { INPUT, ordenarCanchas } from '../../lib/ui'
import { METODOS, aMonto, clp } from '../../lib/pagos'
import {
  DIAS_CORTO, MESES_CORTO, fechaLocal, parseFecha, sumarDias, semanaDe, aMin, aHHMM, duracionTexto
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

// Bloques [ini, fin) en minutos de una cancha para un día, según el horario del complejo
// y la duración propia de la cancha (60, 90, 120 min…)
function slotsDeCancha (horarios, cancha, fechaStr) {
  const h = horarios.find(x => x.diaSemana === parseFecha(fechaStr).getDay() && x.activo)
  if (!h) return []
  const dur = cancha.duracionMin || 60
  const out = []
  for (let t = aMin(h.horaInicio); t + dur <= aMin(h.horaFin); t += dur) out.push({ ini: t, fin: t + dur })
  return out
}

const solapa = (aI, aF, bI, bF) => aI < bF && aF > bI

function fechaLarga (fechaStr) {
  const d = parseFecha(fechaStr)
  return `${DIAS_CORTO[d.getDay()]} ${d.getDate()} ${MESES_CORTO[d.getMonth()]} ${d.getFullYear()}`
}

function ModalReserva ({ fecha, canchas, slotsLibres, inicial, onCerrar, onCreada }) {
  const [form, setForm] = useState({
    nombre: '',
    telefono: '',
    notas: '',
    canchaId: inicial.canchaId ?? canchas[0]?.id ?? '',
    hora: inicial.hora ?? '',
    pagado: '',
    metodo: 'efectivo',
    sinCosto: false
  })
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState(null)

  const set = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }))
  const canchaForm = canchas.find(c => String(c.id) === String(form.canchaId))
  const libres = canchaForm ? slotsLibres(canchaForm) : []
  const slotSel = libres.find(sl => String(sl.ini) === String(form.hora))
  const horaValida = !!slotSel
  const tarifa = canchaForm?.precio || 0
  const pagadoNum = aMonto(form.pagado) // null = vacío
  const pagadoOk = form.sinCosto || form.pagado.trim() === '' || (pagadoNum !== null && pagadoNum <= tarifa)
  const completo = form.nombre.trim() && form.telefono.trim() && form.canchaId !== '' && horaValida && pagadoOk

  const enviar = async (e) => {
    e.preventDefault()
    if (!completo) return
    setEnviando(true)
    setError(null)
    try {
      const payload = {
        nombre: form.nombre.trim(),
        telefono: form.telefono.trim(),
        fecha,
        horaInicio: aHHMM(slotSel.ini),
        canchaId: Number(form.canchaId) || form.canchaId
      }
      if (form.notas.trim()) payload.notas = form.notas.trim()
      if (form.sinCosto) payload.sinCosto = true
      else if (pagadoNum > 0) { payload.montoPagado = pagadoNum; payload.metodoPago = form.metodo }
      const r = await api.post('/reservas', payload)
      onCreada(r.data)
    } catch (err) {
      setError(err.response?.data?.error || 'No se pudo crear la reserva')
    } finally {
      setEnviando(false)
    }
  }

  return (
    <div className='fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 p-0 sm:p-4' onClick={onCerrar}>
      <form
        onSubmit={enviar}
        onClick={e => e.stopPropagation()}
        role='dialog'
        aria-modal='true'
        aria-labelledby='titulo-reserva'
        className='bg-white w-full sm:max-w-md rounded-t-2xl sm:rounded-2xl shadow-xl p-5 max-h-[92vh] overflow-y-auto'
      >
        <div className='flex items-start justify-between gap-3 mb-4'>
          <div>
            <h2 id='titulo-reserva' className='text-lg font-extrabold text-gray-900'>Nueva reserva</h2>
            <p className='text-sm text-gray-500 capitalize'>{fechaLarga(fecha)}</p>
          </div>
          <button type='button' onClick={onCerrar} aria-label='Cerrar' className='p-1.5 text-gray-400 hover:text-gray-600 rounded-lg'>
            <X className='w-5 h-5' />
          </button>
        </div>

        <div className='space-y-3'>
          <div className='flex gap-3'>
            <div className='flex-1'>
              <label htmlFor='r-cancha' className='text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1 block'>Cancha</label>
              <select id='r-cancha' value={form.canchaId} onChange={set('canchaId')} className={INPUT}>
                {canchas.map(c => <option key={c.id} value={c.id}>{c.nombre}</option>)}
              </select>
            </div>
            <div className='w-28'>
              <label htmlFor='r-hora' className='text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1 block'>Hora</label>
              <select id='r-hora' value={form.hora} onChange={set('hora')} className={INPUT}>
                <option value='' disabled>—</option>
                {libres.map(sl => <option key={sl.ini} value={sl.ini}>{aHHMM(sl.ini)}</option>)}
              </select>
            </div>
          </div>
          {slotSel && (
            <p className='text-sm text-gray-500'>
              Bloque de {duracionTexto(slotSel.fin - slotSel.ini)}: {aHHMM(slotSel.ini)} – {aHHMM(slotSel.fin)}
            </p>
          )}
          {libres.length === 0 && (
            <p className='text-sm text-amber-700'>No hay horas libres en esta cancha para este día.</p>
          )}

          <div>
            <label htmlFor='r-nombre' className='text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1 block'>Nombre</label>
            <input id='r-nombre' value={form.nombre} onChange={set('nombre')} className={INPUT} autoComplete='off' />
          </div>
          <div>
            <label htmlFor='r-tel' className='text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1 block'>Teléfono</label>
            <input id='r-tel' type='tel' value={form.telefono} onChange={set('telefono')} className={INPUT} autoComplete='off' />
          </div>
          {tarifa > 0 && (
            <div>
              <p className='text-sm text-gray-500 mb-1.5'>Tarifa: <span className='font-semibold text-gray-800'>{clp(tarifa)}</span></p>
              <label className='flex items-center gap-2 text-sm text-gray-700 mb-2 cursor-pointer'>
                <input type='checkbox' checked={form.sinCosto} onChange={e => setForm(f => ({ ...f, sinCosto: e.target.checked }))} className='w-4 h-4 accent-verde-700' />
                Sin costo (cortesía, institución…)
              </label>
              <div className={`flex gap-3 ${form.sinCosto ? 'hidden' : ''}`}>
                <div className='flex-1'>
                  <label htmlFor='r-pagado' className='text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1 block'>Pago recibido (opcional)</label>
                  <div className='relative'>
                    <span className='absolute left-3 top-1/2 -translate-y-1/2 text-sm text-gray-400 pointer-events-none'>$</span>
                    <input id='r-pagado' inputMode='numeric' value={form.pagado} onChange={set('pagado')} placeholder='0' className={`${INPUT} pl-7`} autoComplete='off' />
                  </div>
                </div>
                <div className='w-36'>
                  <label htmlFor='r-metodo' className='text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1 block'>Método</label>
                  <select id='r-metodo' value={form.metodo} onChange={set('metodo')} className={INPUT}>
                    {METODOS.map(([k, t]) => <option key={k} value={k}>{t}</option>)}
                  </select>
                </div>
              </div>
              {!pagadoOk && <p className='text-sm text-red-600 mt-1.5'>El pago no puede superar la tarifa ({clp(tarifa)})</p>}
            </div>
          )}
          <div>
            <label htmlFor='r-notas' className='text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1 block'>Notas (opcional)</label>
            <textarea id='r-notas' rows={2} value={form.notas} onChange={set('notas')} className={INPUT} />
          </div>
        </div>

        {error && <p role='alert' className='text-sm text-red-600 mt-3'>{error}</p>}

        <div className='flex flex-wrap gap-3 justify-end mt-5'>
          <button type='button' onClick={onCerrar} className='px-4 py-2.5 text-sm font-semibold text-gray-600 hover:bg-gray-100 rounded-xl whitespace-nowrap'>
            Cancelar
          </button>
          <button
            type='submit'
            disabled={!completo || enviando}
            className='px-5 py-2.5 text-sm font-bold text-white bg-verde-700 hover:bg-verde-800 disabled:bg-gray-200 disabled:text-gray-400 rounded-xl transition-colors whitespace-nowrap'
          >
            {enviando ? 'Guardando…' : 'Crear reserva'}
          </button>
        </div>
      </form>
    </div>
  )
}

export default function Dashboard () {
  const hoy = fechaLocal()

  const [canchas, setCanchas] = useState([])
  const [horarios, setHorarios] = useState([])
  const [diaSel, setDiaSel] = useState(hoy)
  const [reservas, setReservas] = useState([])
  const [loading, setLoading] = useState(true)
  const [bloqueos, setBloqueos] = useState([])
  const [modal, setModal] = useState(null) // { canchaId?, hora? } (hora en minutos)

  useEffect(() => {
    api.get('/canchas').then(r => setCanchas(ordenarCanchas(r.data.filter(c => c.activa !== false)))).catch(() => {})
    api.get('/horarios').then(r => setHorarios(r.data)).catch(() => {})
  }, [])

  // Reservas y bloqueos del día seleccionado
  useEffect(() => {
    let cancelado = false
    setLoading(true)
    api.get('/reservas', { params: { fecha: diaSel } })
      .then(r => { if (!cancelado) setReservas(r.data) })
      .catch(() => { if (!cancelado) setReservas([]) })
      .finally(() => { if (!cancelado) setLoading(false) })
    api.get('/bloqueos', { params: { desde: diaSel, hasta: diaSel } })
      .then(r => { if (!cancelado) setBloqueos(r.data) })
      .catch(() => { if (!cancelado) setBloqueos([]) })
    return () => { cancelado = true }
  }, [diaSel])

  const semana = semanaDe(diaSel)
  const reservasDia = reservas.filter(r => r.fecha.startsWith(diaSel) && r.estado !== 'cancelada')

  // Bloqueos que aplican a una cancha en un tramo [ini, fin)
  const bloqueadoEn = (cancha, ini, fin) => bloqueos.some(b =>
    (b.canchaId == null || b.canchaId === cancha.id) &&
    (!b.horaInicio || solapa(ini, fin, aMin(b.horaInicio), aMin(b.horaFin || '24:00')))
  )
  const reservadoEn = (cancha, ini, fin) => reservasDia.some(r =>
    r.canchaId === cancha.id && solapa(ini, fin, aMin(r.horaInicio), aMin(r.horaFin))
  )

  const slotsPorCancha = new Map(canchas.map(c => [c.id, slotsDeCancha(horarios, c, diaSel)]))

  // Filas: inicio de cada bloque de cualquier cancha + inicio de cada reserva existente
  const filasSet = new Set()
  slotsPorCancha.forEach(sl => sl.forEach(x => filasSet.add(x.ini)))
  reservasDia.forEach(r => filasSet.add(aMin(r.horaInicio)))
  const filas = [...filasSet].sort((a, b) => a - b)

  const reservasCelda = (canchaId, t) =>
    reservasDia.filter(r => r.canchaId === canchaId && aMin(r.horaInicio) === t)

  // Bloques libres (sin reserva ni bloqueo) de una cancha en el día
  const slotsLibres = (cancha) =>
    (slotsPorCancha.get(cancha.id) || slotsDeCancha(horarios, cancha, diaSel))
      .filter(sl => !reservadoEn(cancha, sl.ini, sl.fin) && !bloqueadoEn(cancha, sl.ini, sl.fin))

  const puedeCrear = canchas.some(c => (slotsPorCancha.get(c.id) || []).length > 0)

  const alCrear = (nueva) => {
    setModal(null)
    if (nueva && nueva.fecha && nueva.fecha.startsWith(diaSel)) {
      setReservas(rs => [...rs.filter(r => r.id !== nueva.id), nueva])
    } else {
      api.get('/reservas', { params: { fecha: diaSel } }).then(r => setReservas(r.data)).catch(() => {})
    }
  }

  return (
    <>
      {/* Encabezado */}
      <div className='flex flex-wrap gap-3 items-center justify-between mb-5'>
        <div>
          <h1 className='text-2xl font-extrabold text-gray-900'>Calendario de reservas</h1>
          <p className='text-sm text-gray-500'>Gestión semanal de canchas</p>
        </div>
        <button
          onClick={() => setModal({})}
          disabled={!puedeCrear}
          title={puedeCrear ? undefined : 'Necesitas al menos una cancha activa y un día con horario de atención'}
          className='inline-flex items-center gap-2 px-4 py-2.5 text-sm font-bold text-white bg-verde-700 hover:bg-verde-800 disabled:bg-gray-200 disabled:text-gray-400 rounded-xl transition-colors whitespace-nowrap'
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
          <p className='text-center py-10 text-gray-400 text-sm'>No hay canchas activas. Agrégalas en la sección Canchas.</p>
        ) : filas.length === 0 ? (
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
              {filas.map(t => (
                <tr key={t} className='border-b border-gray-100 last:border-0'>
                  <td className='sticky left-0 z-[1] bg-white py-3 px-4 text-sm font-bold text-gray-700 whitespace-nowrap border-r border-gray-100'>
                    {aHHMM(t)}
                  </td>
                  {canchas.map(c => {
                    const rs = reservasCelda(c.id, t)
                    const slot = (slotsPorCancha.get(c.id) || []).find(x => x.ini === t)
                    return (
                      <td key={c.id} className='p-1.5 align-top'>
                        {rs.length === 0 ? (
                          slot && bloqueadoEn(c, slot.ini, slot.fin) ? (
                            <div className='h-[68px] rounded-lg bg-gray-100 text-gray-500 text-xs font-semibold flex items-center justify-center gap-1.5' style={{ backgroundImage: 'repeating-linear-gradient(45deg, transparent 0 6px, rgba(0,0,0,0.04) 6px 12px)' }}>
                              <Ban className='w-3.5 h-3.5' /> Bloqueado
                            </div>
                          ) : slot && !reservadoEn(c, slot.ini, slot.fin) ? (
                            <button
                              onClick={() => setModal({ canchaId: c.id, hora: slot.ini })}
                              aria-label={`Reservar ${c.nombre} a las ${aHHMM(t)}`}
                              className='group w-full h-[68px] rounded-lg border border-dashed border-transparent hover:border-verde-400 hover:bg-verde-50 flex items-center justify-center transition-colors'
                            >
                              <Plus className='w-4 h-4 text-verde-600 opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100' />
                            </button>
                          ) : (
                            <div className='h-[68px]' />
                          )
                        ) : (
                          <div className='space-y-1'>
                            {rs.map(r => {
                              const est = ESTADO[r.estado] || ESTADO.confirmada
                              return (
                                <div key={r.id} title={`${r.nombre} · ${r.telefono}${r.notas ? ' · ' + r.notas : ''}`} className={`rounded-lg px-3 py-2 flex items-start justify-between gap-2 ${est.card}`}>
                                  <div className='min-w-0'>
                                    <div className='text-sm font-semibold truncate'>{r.nombre}</div>
                                    <div className='text-xs opacity-80 whitespace-nowrap'>{r.horaInicio} – {r.horaFin}</div>
                                    <div className='text-[11px] opacity-70 truncate'><WhatsAppLink tel={r.telefono} texto={`Hola ${r.nombre}, te escribimos por tu reserva de hoy a las ${r.horaInicio}.`} /></div>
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

      {modal && (
        <ModalReserva
          fecha={diaSel}
          canchas={canchas}
          slotsLibres={slotsLibres}
          inicial={modal}
          onCerrar={() => setModal(null)}
          onCreada={alCrear}
        />
      )}
    </>
  )
}
