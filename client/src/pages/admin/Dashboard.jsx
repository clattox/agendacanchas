import { useState, useEffect } from 'react'
import api from '../../lib/api'
import {
  ChevronLeft, ChevronRight, CalendarDays, CheckCircle2, Plus, X, Ban, Clock, Hourglass,
  Wallet, BarChart3, TriangleAlert
} from 'lucide-react'
import { LogoMark } from '../../components/Logo'
import WhatsAppLink from '../../components/WhatsAppLink'
import { INPUT, ordenarCanchas, useEsMovil } from '../../lib/ui'
import { METODOS, aMonto, clp, estadoPago } from '../../lib/pagos'
import {
  DIAS_CORTO, MESES_CORTO, fechaLocal, parseFecha, sumarDias, semanaDe, aMin, aHHMM, duracionTexto
} from '../../lib/fechas'

// Estilos por estado de reserva. 'pendiente' no existe hoy en el backend: queda definido por si se agrega.
const ESTADO = {
  confirmada: { card: 'bg-verde-50 border-verde-600 text-verde-900', icono: 'text-verde-600', Icono: CheckCircle2 },
  completada: { card: 'bg-blue-50 border-blue-500 text-blue-900', icono: 'text-blue-600', Icono: CheckCircle2 },
  pendiente: { card: 'bg-amber-50 border-amber-500 text-amber-900', icono: 'text-amber-600', Icono: Hourglass }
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
    email: '',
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
      if (form.email.trim()) payload.email = form.email.trim()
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
          <div>
            <label htmlFor='r-email' className='text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1 block'>Correo (opcional)</label>
            <input id='r-email' type='email' inputMode='email' value={form.email} onChange={set('email')} className={INPUT} autoComplete='off' placeholder='Para enviarle la confirmación' />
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
  const esMovil = useEsMovil()
  // Móvil: 'todas' o el id de una cancha (se recuerda en este dispositivo)
  const [vista, setVista] = useState(() => { try { return localStorage.getItem('ac_vista_cancha') || 'todas' } catch { return 'todas' } })
  const elegirVista = (v) => { setVista(String(v)); try { localStorage.setItem('ac_vista_cancha', String(v)) } catch {} }
  const [resumen, setResumen] = useState(null) // conteos de la semana visible (solo lectura)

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
  const lunesSemana = fechaLocal(semana[0])
  const domingoSemana = fechaLocal(semana[6])

  // Resumen de la semana: mismas rutas de lectura existentes, con rango desde/hasta
  useEffect(() => {
    let cancelado = false
    Promise.all([
      api.get('/reservas', { params: { desde: lunesSemana, hasta: domingoSemana } }).then(r => r.data).catch(() => null),
      api.get('/bloqueos', { params: { desde: lunesSemana, hasta: domingoSemana } }).then(r => r.data).catch(() => null)
    ]).then(([rs, bs]) => {
      if (cancelado) return
      if (!rs || !bs) { setResumen(null); return }
      const vivas = rs.filter(r => r.estado !== 'cancelada')
      setResumen({
        total: vivas.length,
        confirmadas: vivas.filter(r => r.estado === 'confirmada').length,
        completadas: vivas.filter(r => r.estado === 'completada').length,
        bloqueadas: bs.length
      })
    })
    return () => { cancelado = true }
  }, [lunesSemana, domingoSemana, reservas, bloqueos])

  const reservasDia = reservas.filter(r => r.fecha.startsWith(diaSel) && r.estado !== 'cancelada')

  // Bloqueos que aplican a una cancha en un tramo [ini, fin)
  const bloqueadoEn = (cancha, ini, fin) => bloqueos.some(b =>
    (b.canchaId == null || b.canchaId === cancha.id) &&
    (!b.horaInicio || solapa(ini, fin, aMin(b.horaInicio), aMin(b.horaFin || '24:00')))
  )
  const reservadoEn = (cancha, ini, fin) => reservasDia.some(r =>
    r.canchaId === cancha.id && solapa(ini, fin, aMin(r.horaInicio), aMin(r.horaFin))
  )

  const unaCancha = esMovil && canchas.length > 1 ? canchas.find(c => String(c.id) === vista) : null
  const canchasVis = unaCancha ? [unaCancha] : canchas

  const slotsPorCancha = new Map(canchas.map(c => [c.id, slotsDeCancha(horarios, c, diaSel)]))

  // Filas: inicio de cada bloque de cualquier cancha + inicio de cada reserva existente
  const filasSet = new Set()
  canchasVis.forEach(c => (slotsPorCancha.get(c.id) || []).forEach(x => filasSet.add(x.ini)))
  reservasDia.filter(r => canchasVis.some(c => c.id === r.canchaId)).forEach(r => filasSet.add(aMin(r.horaInicio)))
  const filas = [...filasSet].sort((a, b) => a - b)

  const reservasCelda = (canchaId, t) =>
    reservasDia.filter(r => r.canchaId === canchaId && aMin(r.horaInicio) === t)

  // Bloques libres (sin reserva ni bloqueo) de una cancha en el día
  const slotsLibres = (cancha) =>
    (slotsPorCancha.get(cancha.id) || slotsDeCancha(horarios, cancha, diaSel))
      .filter(sl => !reservadoEn(cancha, sl.ini, sl.fin) && !bloqueadoEn(cancha, sl.ini, sl.fin))

  const puedeCrear = canchas.some(c => (slotsPorCancha.get(c.id) || []).length > 0)

  // Resumen del día (solo lectura, sobre todas las canchas aunque en móvil se vea una)
  const kpi = (() => {
    let total = 0; let ocupados = 0; let bloqueados = 0
    canchas.forEach(c => {
      (slotsPorCancha.get(c.id) || []).forEach(sl => {
        total++
        if (reservadoEn(c, sl.ini, sl.fin)) ocupados++
        else if (bloqueadoEn(c, sl.ini, sl.fin)) bloqueados++
      })
    })
    const disponibles = total - bloqueados
    let cobrado = 0; let tarifas = 0; let porCobrar = 0; let sinPagar = 0
    reservasDia.forEach(r => {
      const e = estadoPago(r)
      cobrado += r.montoPagado || 0
      if (e === 'sin-costo' || e === 'sin-tarifa') return
      tarifas += r.precio || 0
      if (e === 'pendiente' || e === 'sena') { porCobrar += (r.precio || 0) - (r.montoPagado || 0); sinPagar++ }
    })
    return {
      cobrado,
      tarifas,
      porCobrar,
      sinPagar,
      reservas: reservasDia.length,
      libres: disponibles - ocupados,
      ocupacion: disponibles > 0 ? Math.round((ocupados / disponibles) * 100) : null,
      ocupados,
      disponibles
    }
  })()

  const alCrear = (nueva) => {
    setModal(null)
    if (nueva && nueva.fecha && nueva.fecha.startsWith(diaSel)) {
      setReservas(rs => [...rs.filter(r => r.id !== nueva.id), nueva])
    } else {
      api.get('/reservas', { params: { fecha: diaSel } }).then(r => setReservas(r.data)).catch(() => {})
    }
  }

  const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`

  return (
    <>
      {/* Encabezado compacto: título + controles en una sola fila (envuelve en pantallas chicas) */}
      <div className='flex flex-wrap gap-x-4 gap-y-3 items-center justify-between mb-4'>
        <div className='flex items-center gap-3 min-w-0'>
          <div className='hidden sm:flex w-11 h-11 shrink-0 items-center justify-center rounded-xl bg-white border border-verde-100 text-verde-600'>
            <CalendarDays className='w-6 h-6' />
          </div>
          <div className='min-w-0'>
            <h1 className='text-xl md:text-2xl font-extrabold text-gray-900 leading-tight'>Calendario de reservas</h1>
            <p className='text-sm text-gray-500'>Gestión semanal de canchas</p>
          </div>
        </div>
        <div className='flex flex-wrap items-center gap-2'>
          <button
            onClick={() => setDiaSel(hoy)}
            className='px-3.5 py-2 text-sm font-semibold text-gray-700 bg-white hover:bg-verde-50 border border-gray-200 rounded-lg shadow-sm transition-colors whitespace-nowrap'
          >
            Hoy
          </button>
          <div className='flex items-center gap-1'>
            <button onClick={() => setDiaSel(sumarDias(diaSel, -7))} aria-label='Semana anterior' className='p-2 bg-white hover:bg-gray-50 border border-gray-200 rounded-lg shadow-sm'>
              <ChevronLeft className='w-4 h-4 text-gray-600' />
            </button>
            <div className='flex items-center gap-2 px-3 py-2 bg-white border border-gray-200 rounded-lg shadow-sm text-sm font-semibold text-gray-800 whitespace-nowrap'>
              <CalendarDays className='w-4 h-4 text-gray-500' />
              {etiquetaSemana(semana)}
            </div>
            <button onClick={() => setDiaSel(sumarDias(diaSel, 7))} aria-label='Semana siguiente' className='p-2 bg-white hover:bg-gray-50 border border-gray-200 rounded-lg shadow-sm'>
              <ChevronRight className='w-4 h-4 text-gray-600' />
            </button>
          </div>
          <button
            onClick={() => setModal({})}
            disabled={!puedeCrear}
            title={puedeCrear ? undefined : 'Necesitas al menos una cancha activa y un día con horario de atención'}
            className='inline-flex items-center gap-2 px-4 py-2 text-sm font-bold text-white bg-verde-600 hover:bg-verde-700 disabled:bg-gray-200 disabled:text-gray-400 rounded-lg shadow-sm transition-colors whitespace-nowrap'
          >
            <Plus className='w-4 h-4' />
            Agregar reserva
          </button>
        </div>
      </div>

      {/* Días de la semana */}
      <div className='flex gap-2 overflow-x-auto pb-1 mb-3'>
        {semana.map(d => {
          const s = fechaLocal(d)
          const sel = s === diaSel
          return (
            <button
              key={s}
              onClick={() => setDiaSel(s)}
              aria-pressed={sel}
              className={`flex-1 min-w-[64px] px-2 py-1.5 rounded-xl text-center border transition-colors ${
                sel
                  ? 'bg-verde-600 border-verde-600 text-white shadow-sm'
                  : 'bg-white border-gray-200 text-gray-600 hover:bg-verde-50'
              } ${s === hoy && !sel ? 'ring-2 ring-verde-400' : ''}`}
            >
              <div className='text-[11px] font-bold uppercase tracking-wide'>{DIAS_CORTO[d.getDay()]}</div>
              <div className='text-base font-bold leading-tight whitespace-nowrap'>
                {d.getDate()} <span className={`text-xs font-semibold ${sel ? 'text-verde-100' : 'text-gray-400'}`}>{MESES_CORTO[d.getMonth()]}</span>
              </div>
            </button>
          )
        })}
      </div>

      {/* Resumen del día seleccionado */}
      {canchas.length > 0 && (
        <section aria-label={`Resumen del ${diaSel === hoy ? 'día de hoy' : fechaLarga(diaSel)}`} className='mb-3'>
          <p className='text-xs font-semibold uppercase tracking-wide text-gray-500 mb-2'>
            {diaSel === hoy ? 'Resumen de hoy' : `Resumen del ${fechaLarga(diaSel)}`}
          </p>
          <div className={`grid grid-cols-2 lg:grid-cols-4 gap-2.5 md:gap-3 transition-opacity ${loading ? 'opacity-60' : ''}`}>
            {[
              [Wallet, 'bg-verde-100 text-verde-700', 'Cobrado', clp(kpi.cobrado), kpi.tarifas > 0 ? `de ${clp(kpi.tarifas)} en tarifas` : 'sin tarifas por cobrar'],
              [BarChart3, 'bg-blue-100 text-blue-700', 'Ocupación', kpi.ocupacion == null ? '—' : `${kpi.ocupacion}%`, kpi.disponibles > 0 ? `${kpi.ocupados} de ${kpi.disponibles} bloques` : 'sin horario este día'],
              [CalendarDays, 'bg-verde-100 text-verde-700', 'Reservas', String(kpi.reservas), `${plural(Math.max(kpi.libres, 0), 'bloque libre', 'bloques libres')}`],
              [TriangleAlert, 'bg-amber-100 text-amber-700', 'Por cobrar', clp(kpi.porCobrar), `${plural(kpi.sinPagar, 'reserva', 'reservas')} con saldo`]
            ].map(([Icono, tono, titulo, valor, detalle]) => (
              <div key={titulo} className='bg-white rounded-xl border border-gray-100 shadow-sm px-3.5 py-3 min-w-0'>
                <div className='flex items-center justify-between gap-2'>
                  <span className='text-[11px] font-bold uppercase tracking-wide text-gray-500 truncate'>{titulo}</span>
                  <span className={`w-7 h-7 shrink-0 rounded-lg flex items-center justify-center ${tono}`}>
                    <Icono className='w-4 h-4' aria-hidden='true' />
                  </span>
                </div>
                <p className='text-xl md:text-2xl font-extrabold text-gray-900 leading-tight mt-1 whitespace-nowrap'>{valor}</p>
                <p className='text-xs text-gray-500 mt-0.5 truncate'>{detalle}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Móvil: elegir cancha para ver una sola columna ancha */}
      {esMovil && canchas.length > 1 && (
        <div role='group' aria-label='Cancha a mostrar' className='flex gap-2 overflow-x-auto pb-2 mb-1'>
          {[['todas', 'Todas'], ...canchas.map(c => [String(c.id), c.nombre])].map(([v, t]) => (
            <button
              key={v}
              onClick={() => elegirVista(v)}
              aria-pressed={(unaCancha ? vista : 'todas') === v}
              className={`px-4 py-2 rounded-full text-sm font-semibold whitespace-nowrap border transition-colors ${
                (unaCancha ? vista : 'todas') === v ? 'bg-verde-600 border-verde-600 text-white' : 'bg-white border-gray-200 text-gray-600'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      )}

      {/* Grilla hora × cancha */}
      <div className={`bg-white rounded-2xl border border-gray-100 shadow-sm overflow-x-auto transition-opacity ${loading ? 'opacity-60' : ''}`}>
        {canchas.length === 0 ? (
          <p className='text-center py-10 text-gray-400 text-sm'>No hay canchas activas. Agrégalas en la sección Canchas.</p>
        ) : filas.length === 0 ? (
          <p className='text-center py-10 text-gray-400 text-sm'>Sin horario de atención este día</p>
        ) : (
          <table className='w-full' style={{ minWidth: 80 + canchasVis.length * (unaCancha ? 240 : 190) }}>
            <thead>
              <tr className='bg-gray-50 border-b border-gray-200'>
                <th className='sticky left-0 z-[1] bg-gray-50 w-[80px] py-2.5 px-4 text-left text-xs font-semibold text-gray-400 uppercase tracking-wide border-r border-gray-100'>
                  Hora
                </th>
                {canchasVis.map(c => (
                  <th key={c.id} className='py-2.5 px-3 text-left min-w-[190px] border-r border-gray-100 last:border-r-0'>
                    <div className='flex items-center gap-2.5'>
                      <LogoMark className='w-7 h-5 shrink-0 text-verde-600' />
                      <div className='min-w-0'>
                        <div className='text-sm font-bold text-gray-900 truncate'>{c.nombre}</div>
                        {c.deporte && <div className='text-xs font-normal text-gray-500 capitalize truncate'>{c.deporte}</div>}
                      </div>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filas.map(t => (
                <tr key={t} className='border-b border-gray-100 last:border-0'>
                  <td className='sticky left-0 z-[1] bg-white py-2 px-4 text-sm font-bold text-gray-700 whitespace-nowrap border-r border-gray-100'>
                    {aHHMM(t)}
                  </td>
                  {canchasVis.map(c => {
                    const rs = reservasCelda(c.id, t)
                    const slot = (slotsPorCancha.get(c.id) || []).find(x => x.ini === t)
                    return (
                      <td key={c.id} className='p-1.5 align-top border-r border-gray-50 last:border-r-0'>
                        {rs.length === 0 ? (
                          slot && bloqueadoEn(c, slot.ini, slot.fin) ? (
                            <div className='h-[68px] rounded-lg border-l-4 border-red-400 bg-red-50 text-red-800 px-3 flex items-center gap-2'>
                              <Ban className='w-4 h-4 shrink-0 text-red-500' />
                              <div className='min-w-0'>
                                <div className='text-sm font-bold'>Bloqueado</div>
                                <div className='text-xs opacity-80 whitespace-nowrap'>{aHHMM(slot.ini)} – {aHHMM(slot.fin)}</div>
                              </div>
                            </div>
                          ) : slot && !reservadoEn(c, slot.ini, slot.fin) ? (
                            <button
                              onClick={() => setModal({ canchaId: c.id, hora: slot.ini })}
                              aria-label={`Reservar ${c.nombre} a las ${aHHMM(t)}`}
                              className='group w-full h-[68px] rounded-lg border border-dashed border-transparent hover:border-verde-400 hover:bg-verde-50 flex items-center justify-center transition-colors'
                            >
                              <Plus className='w-4 h-4 text-verde-600 opacity-30 md:opacity-0 md:group-hover:opacity-100 group-focus-visible:opacity-100' />
                            </button>
                          ) : (
                            <div className='h-[68px]' />
                          )
                        ) : (
                          <div className='space-y-1'>
                            {rs.map(r => {
                              const est = ESTADO[r.estado] || ESTADO.confirmada
                              const IconoEstado = est.Icono
                              return (
                                <div key={r.id} title={`${r.nombre} · ${r.telefono}${r.notas ? ' · ' + r.notas : ''}`} className={`rounded-lg border-l-4 px-3 py-2 flex items-start justify-between gap-2 min-h-[68px] ${est.card}`}>
                                  <div className='min-w-0'>
                                    <div className='text-sm font-bold truncate'>{r.nombre}</div>
                                    <div className='text-xs opacity-80 whitespace-nowrap flex items-center gap-1'>
                                      <Clock className='w-3 h-3 shrink-0' />
                                      {r.horaInicio} – {r.horaFin}
                                    </div>
                                    <div className='text-[11px] opacity-70 truncate'><WhatsAppLink tel={r.telefono} texto={`Hola ${r.nombre}, te escribimos por tu reserva de hoy a las ${r.horaInicio}.`} /></div>
                                    {r.notas && <div className='text-[11px] opacity-60 italic truncate'>{r.notas}</div>}
                                  </div>
                                  <IconoEstado className={`w-5 h-5 shrink-0 ${est.icono}`} />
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

      {/* Leyenda y resumen de la semana */}
      <div className='flex flex-wrap items-center justify-between gap-x-6 gap-y-2 mt-3 px-4 py-3 bg-white rounded-xl border border-gray-100 shadow-sm text-sm text-gray-600'>
        <div className='flex flex-wrap items-center gap-x-4 gap-y-1.5'>
          <span className='font-semibold text-gray-500'>Estados:</span>
          <span className='inline-flex items-center gap-1.5 whitespace-nowrap'><CheckCircle2 className='w-4 h-4 text-verde-600' /> Confirmada</span>
          <span className='inline-flex items-center gap-1.5 whitespace-nowrap'><CheckCircle2 className='w-4 h-4 text-blue-600' /> Completada</span>
          <span className='inline-flex items-center gap-1.5 whitespace-nowrap'><Ban className='w-4 h-4 text-red-500' /> Bloqueado</span>
        </div>
        {resumen && (
          <div className='flex flex-wrap items-center gap-x-4 gap-y-1.5' aria-label='Resumen de la semana'>
            <span className='font-semibold text-gray-500'>Semana:</span>
            <span className='inline-flex items-center gap-1.5 whitespace-nowrap font-semibold text-gray-800'><CalendarDays className='w-4 h-4 text-verde-600' /> {plural(resumen.total, 'reserva', 'reservas')}</span>
            <span className='inline-flex items-center gap-1.5 whitespace-nowrap'><CheckCircle2 className='w-4 h-4 text-verde-600' /> {plural(resumen.confirmadas, 'confirmada', 'confirmadas')}</span>
            <span className='inline-flex items-center gap-1.5 whitespace-nowrap'><CheckCircle2 className='w-4 h-4 text-blue-600' /> {plural(resumen.completadas, 'completada', 'completadas')}</span>
            <span className='inline-flex items-center gap-1.5 whitespace-nowrap'><Ban className='w-4 h-4 text-red-500' /> {plural(resumen.bloqueadas, 'bloqueo', 'bloqueos')}</span>
          </div>
        )}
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
