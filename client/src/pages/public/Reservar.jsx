import { useState, useEffect } from 'react'
import { useParams } from 'react-router-dom'
import axios from 'axios'
import {
  CalendarDays, CalendarCheck, Clock, CheckCircle2, MapPin,
  User, Phone, ChevronDown, CircleDot, FileText, MessageCircle, Mail
} from 'lucide-react'
import Logo from '../../components/Logo'
import { fechaLocal, fechaLarga, duracionTexto } from '../../lib/fechas'
import { clp } from '../../lib/pagos'
import { ordenarCanchas } from '../../lib/ui'
import { waLink } from '../../lib/contacto'
import FondoImagen from '../../components/FondoImagen'
import { MARCA } from '../../lib/marca'

const API = import.meta.env.VITE_API_URL || '/api/ac'

const INPUT = 'w-full pl-10 pr-3 py-3 text-base md:text-sm bg-white border border-gray-200 rounded-xl text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-verde-500 focus:border-transparent'

// Fondo: degradé verde con líneas de cancha (CSS/SVG, sin imágenes externas)
function FondoCancha ({ complejo }) {
  return (
    <div className='absolute inset-0 overflow-hidden bg-verde-950' aria-hidden='true'>
      <FondoImagen complejo={complejo} className='absolute inset-0' />
      {/* Velo verde oscuro: mantiene el texto blanco legible sobre la foto */}
      <div className='absolute inset-0 bg-gradient-to-br from-verde-950/75 via-verde-900/55 to-verde-900/35' />
      <div className='absolute inset-0 bg-gradient-to-t from-verde-950/60 to-transparent' />
    </div>
  )
}

function Pantalla ({ children }) {
  return (
    <div className='relative min-h-screen flex items-center justify-center p-4 text-white'>
      <FondoCancha />
      <div className='relative z-10 text-center'>{children}</div>
    </div>
  )
}

export default function Reservar () {
  const { slug } = useParams()
  const hoy = fechaLocal()

  const [tenant, setTenant] = useState(null)
  const [canchas, setCanchas] = useState([])
  const [canchaId, setCanchaId] = useState(null)
  const [cargando, setCargando] = useState(true)
  const [errorTenant, setErrorTenant] = useState(null)

  const [fecha, setFecha] = useState(hoy)
  const [slots, setSlots] = useState([])
  const [slotSel, setSlotSel] = useState(null)
  const [loadingSlots, setLoadingSlots] = useState(false)
  const [recarga, setRecarga] = useState(0)

  const [form, setForm] = useState({ nombre: '', telefono: '', email: '', notas: '' })
  const [enviando, setEnviando] = useState(false)
  const [confirmacion, setConfirmacion] = useState(null)
  const [error, setError] = useState(null)

  // Complejo + canchas
  useEffect(() => {
    let cancelado = false
    setCargando(true)
    setErrorTenant(null)
    Promise.all([
      axios.get(`${API}/public/${slug}`),
      axios.get(`${API}/public/${slug}/canchas`)
    ])
      .then(([t, c]) => {
        if (cancelado) return
        setTenant(t.data)
        const ord = ordenarCanchas(c.data)
        setCanchas(ord)
        setCanchaId(ord[0]?.id ?? null)
      })
      .catch(() => { if (!cancelado) setErrorTenant('Complejo no encontrado') })
      .finally(() => { if (!cancelado) setCargando(false) })
    return () => { cancelado = true }
  }, [slug])

  // Horarios al cambiar fecha o cancha.
  // El backend en producción (agendacar/server/controllers/ac/publicAcController.js)
  // responde un array [{ horaInicio, horaFin, disponible }].
  useEffect(() => {
    if (!fecha || !canchaId) { setSlots([]); return }
    let cancelado = false
    setLoadingSlots(true)
    setSlotSel(null)
    axios.get(`${API}/public/${slug}/disponibilidad`, { params: { fecha, canchaId } })
      .then(r => { if (!cancelado) setSlots(Array.isArray(r.data) ? r.data : r.data?.slots || []) })
      .catch(() => { if (!cancelado) setSlots([]) })
      .finally(() => { if (!cancelado) setLoadingSlots(false) })
    return () => { cancelado = true }
  }, [slug, fecha, canchaId, recarga])

  const canchaSel = canchas.find(c => c.id === canchaId)
  const puedeEnviar = canchaId && fecha && slotSel && form.nombre.trim() && form.telefono.trim() && !enviando

  const handleReservar = async (e) => {
    e.preventDefault()
    if (!puedeEnviar) return
    setEnviando(true)
    setError(null)
    try {
      const res = await axios.post(`${API}/public/${slug}/reservar`, {
        nombre: form.nombre.trim(),
        telefono: form.telefono.trim(),
        email: form.email.trim() || undefined,
        notas: form.notas.trim() || undefined,
        fecha,
        horaInicio: slotSel.horaInicio,
        canchaId
      })
      // El backend responde 201 con la reserva directamente (incluye cancha.nombre)
      setConfirmacion(res.data.reserva || res.data)
    } catch (err) {
      setError(err.response?.data?.error || 'No pudimos crear la reserva. Intenta nuevamente.')
      // Si el horario se ocupó mientras tanto, refrescar disponibilidad
      if (err.response?.status === 409) setRecarga(n => n + 1)
    } finally {
      setEnviando(false)
    }
  }

  const otraReserva = () => {
    setConfirmacion(null)
    setForm({ nombre: '', telefono: '', email: '', notas: '' })
    setError(null)
    setRecarga(n => n + 1)
  }

  // ── Estados de carga / error ──────────────────────────────────────────────
  if (cargando) {
    return (
      <Pantalla>
        <Logo className='mb-6' />
        <div className='w-8 h-8 border-2 border-verde-400 border-t-transparent rounded-full animate-spin mx-auto' />
        <p className='text-verde-200 text-sm mt-4'>Cargando…</p>
      </Pantalla>
    )
  }

  if (errorTenant || !tenant) {
    return (
      <Pantalla>
        <Logo className='mb-6' />
        <MapPin className='w-12 h-12 text-verde-300 mx-auto mb-3' />
        <p className='text-verde-100'>{errorTenant || 'Complejo no encontrado'}</p>
      </Pantalla>
    )
  }

  // ── Página principal ──────────────────────────────────────────────────────
  return (
    <div className='relative min-h-screen flex flex-col text-white'>
      <FondoCancha complejo={tenant} />

      <header className='relative z-10'>
        <div className='max-w-6xl mx-auto w-full px-4 md:px-7 py-4 flex flex-wrap gap-3 items-center justify-between'>
          <Logo />
          <nav>
            <a href='#reservar' className='text-sm font-semibold text-white border-b-2 border-verde-400 pb-1 whitespace-nowrap'>
              Reservar
            </a>
          </nav>
        </div>
      </header>

      <main className='relative z-10 flex-1 max-w-6xl mx-auto w-full px-4 md:px-7 py-6 md:py-12 grid lg:grid-cols-2 gap-8 lg:gap-14 items-center'>

        {/* Hero */}
        <section className='text-center lg:text-left'>
          {tenant.logo && (
            <img
              src={tenant.logo}
              alt={`Logo de ${tenant.nombre}`}
              className='w-28 h-28 lg:w-32 lg:h-32 object-contain bg-white rounded-3xl p-3 shadow-2xl ring-1 ring-white/40 mb-5 mx-auto lg:mx-0'
            />
          )}
          <span className='inline-flex items-center gap-1.5 bg-white/10 ring-1 ring-white/20 text-verde-100 text-xs font-semibold px-3 py-1 rounded-full mb-5'>
            <MapPin className='w-3.5 h-3.5' />
            {tenant.nombre}
          </span>
          {tenant.direccion && (
            <p className='text-sm text-verde-100/90 mt-2 mb-1 inline-flex lg:flex items-start gap-1.5 justify-center lg:justify-start'>
              <MapPin className='w-4 h-4 mt-0.5 shrink-0' aria-hidden='true' />
              <span>{tenant.direccion}</span>
            </p>
          )}
          <h1 className='text-4xl sm:text-5xl font-extrabold leading-tight tracking-tight'>
            Reserva tu cancha<br />fácil y rápido
          </h1>
          <svg viewBox='0 0 200 12' className='w-44 mt-2 mx-auto lg:mx-0' fill='none' aria-hidden='true'>
            <path d='M2 8 C 40 2, 120 2, 198 7' stroke='#4ade80' strokeWidth='4' strokeLinecap='round' />
          </svg>

          <ul className='hidden lg:block mt-8 space-y-4'>
            {[
              [CalendarDays, 'Elige fecha y cancha'],
              [Clock, 'Selecciona tu horario'],
              [CheckCircle2, 'Confirma tu reserva']
            ].map(([Icon, texto]) => (
              <li key={texto} className='flex items-center gap-3 text-verde-50 font-medium'>
                <span className='w-9 h-9 rounded-full ring-1 ring-white/30 flex items-center justify-center'>
                  <Icon className='w-4 h-4' />
                </span>
                {texto}
              </li>
            ))}
          </ul>

          {waLink(tenant.whatsapp, `Hola, quería consultar por una reserva en ${tenant.nombre}`) && (
            <a
              href={waLink(tenant.whatsapp, `Hola, quería consultar por una reserva en ${tenant.nombre}`)}
              target='_blank'
              rel='noopener noreferrer'
              className='inline-flex items-center gap-2 mt-7 px-5 py-2.5 rounded-full bg-[#25D366] hover:bg-[#1ebe5b] text-white text-sm font-bold shadow-lg transition-colors whitespace-nowrap'
            >
              <MessageCircle className='w-4 h-4' />
              ¿Dudas? Escríbenos por WhatsApp
            </a>
          )}
        </section>

        {/* Tarjeta */}
        <section id='reservar' className='w-full max-w-md mx-auto lg:max-w-none lg:ml-auto lg:w-[28rem]'>
          <div className='bg-white text-gray-800 rounded-2xl shadow-2xl p-5 sm:p-6'>

            {confirmacion ? (
              <div className='text-center'>
                <CheckCircle2 className='w-14 h-14 text-verde-600 mx-auto mb-3' />
                <h2 className='text-2xl font-extrabold text-verde-900'>¡Reserva confirmada!</h2>
                <p className='text-gray-500 text-sm mt-1 mb-5'>Te esperamos en {tenant.nombre}{confirmacion.email ? <><br />Te enviaremos la confirmación a <span className='font-semibold text-gray-700 break-all'>{confirmacion.email}</span></> : null}</p>
                <dl className='bg-verde-50 rounded-xl p-4 text-left text-sm space-y-2.5 mb-5'>
                  {[
                    ['Cancha', confirmacion.cancha?.nombre || canchaSel?.nombre],
                    ['Fecha', fechaLarga(confirmacion.fecha.split('T')[0])],
                    ['Horario', `${confirmacion.horaInicio} – ${confirmacion.horaFin}`],
                    ['Nombre', confirmacion.nombre],
                    ['Teléfono', confirmacion.telefono],
                    ...(confirmacion.precio > 0 ? [['Tarifa', clp(confirmacion.precio)]] : [])
                  ].map(([k, v]) => (
                    <div key={k} className='flex justify-between gap-4'>
                      <dt className='text-gray-500'>{k}</dt>
                      <dd className='font-semibold text-gray-800 text-right'>{v}</dd>
                    </div>
                  ))}
                </dl>
                {confirmacion.precio > 0 && tenant.datosPago && (
                  <div className='bg-amber-50 border border-amber-200 rounded-xl p-4 text-left text-sm mb-5'>
                    <p className='font-bold text-amber-900 mb-1.5'>Para pagar tu reserva ({clp(confirmacion.precio)})</p>
                    <p className='text-gray-700 whitespace-pre-line break-words'>{tenant.datosPago}</p>
                  </div>
                )}
                <button
                  onClick={otraReserva}
                  className='w-full py-3 bg-verde-700 hover:bg-verde-800 text-white font-bold rounded-xl transition-colors whitespace-nowrap'
                >
                  Hacer otra reserva
                </button>
                {waLink(tenant.whatsapp, `Hola, hice una reserva a nombre de ${confirmacion.nombre} el ${fechaLarga(confirmacion.fecha.split('T')[0])} a las ${confirmacion.horaInicio}.`) && (
                  <a
                    href={waLink(tenant.whatsapp, `Hola, hice una reserva a nombre de ${confirmacion.nombre} el ${fechaLarga(confirmacion.fecha.split('T')[0])} a las ${confirmacion.horaInicio}.`)}
                    target='_blank'
                    rel='noopener noreferrer'
                    className='mt-3 w-full inline-flex items-center justify-center gap-2 py-3 text-verde-800 font-semibold rounded-xl hover:bg-verde-50 transition-colors whitespace-nowrap'
                  >
                    <MessageCircle className='w-4 h-4' /> Contactar al complejo por WhatsApp
                  </a>
                )}
              </div>
            ) : canchas.length === 0 ? (
              <p className='text-center text-gray-500 text-sm py-8'>
                Este complejo aún no tiene canchas disponibles para reservar.
              </p>
            ) : (
              <form onSubmit={handleReservar} className='space-y-4'>
                <h2 className='text-xl font-extrabold text-gray-900'>Reserva tu cancha</h2>

                <div className='grid sm:grid-cols-2 gap-3'>
                  <div>
                    <label htmlFor='fecha' className='text-sm font-semibold text-gray-700 mb-1.5 block'>Fecha</label>
                    <div className='relative'>
                      <CalendarDays className='absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500 pointer-events-none' />
                      <input
                        id='fecha'
                        type='date'
                        value={fecha}
                        min={hoy}
                        onChange={e => { if (e.target.value && e.target.value >= hoy) setFecha(e.target.value) }}
                        className={INPUT}
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor='cancha' className='text-sm font-semibold text-gray-700 mb-1.5 block'>Cancha</label>
                    <div className='relative'>
                      <CircleDot className='absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500 pointer-events-none' />
                      <select
                        id='cancha'
                        value={canchaId ?? ''}
                        onChange={e => setCanchaId(Number(e.target.value))}
                        className={`${INPUT} appearance-none pr-9`}
                      >
                        {canchas.map(c => <option key={c.id} value={c.id}>{c.nombre}</option>)}
                      </select>
                      <ChevronDown className='absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500 pointer-events-none' />
                    </div>
                  </div>
                </div>

                <div>
                  <p className='text-sm font-semibold text-gray-700 mb-1.5'>
                    Elige tu horario <span className='font-normal text-gray-500'>(bloques de {duracionTexto(canchaSel?.duracionMin || 60)}{canchaSel?.precio > 0 ? ` · ${clp(canchaSel.precio)} c/u` : ''})</span>
                  </p>
                  {loadingSlots ? (
                    <div className='flex justify-center py-6'>
                      <div className='w-6 h-6 border-2 border-verde-600 border-t-transparent rounded-full animate-spin' />
                    </div>
                  ) : slots.length === 0 ? (
                    <p className='text-center text-gray-500 text-sm bg-gray-50 rounded-xl py-5'>
                      Sin horarios disponibles para este día
                    </p>
                  ) : (
                    <div className='grid grid-cols-3 sm:grid-cols-4 gap-2'>
                      {slots.map(s => {
                        const sel = slotSel?.horaInicio === s.horaInicio
                        return (
                          <button
                            type='button'
                            key={s.horaInicio}
                            disabled={!s.disponible}
                            aria-pressed={sel}
                            onClick={() => setSlotSel(s)}
                            className={`py-2.5 rounded-lg text-sm font-semibold border transition-colors whitespace-nowrap ${
                              !s.disponible
                                ? 'bg-gray-100 border-gray-100 text-gray-400 line-through cursor-not-allowed'
                                : sel
                                  ? 'bg-verde-600 border-verde-600 text-white shadow'
                                  : 'bg-white border-gray-200 text-gray-700 hover:border-verde-500 hover:text-verde-700'
                            }`}
                          >
                            {s.horaInicio}
                          </button>
                        )
                      })}
                    </div>
                  )}
                </div>

                <div>
                  <p className='text-sm font-semibold text-gray-700 mb-1.5'>Tus datos</p>
                  <div className='space-y-2.5'>
                    <div className='relative'>
                      <User className='absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500 pointer-events-none' />
                      <input
                        type='text'
                        aria-label='Nombre completo'
                        placeholder='Nombre completo'
                        autoComplete='name'
                        value={form.nombre}
                        onChange={e => setForm(f => ({ ...f, nombre: e.target.value }))}
                        required
                        className={INPUT}
                      />
                    </div>
                    <div className='relative'>
                      <Phone className='absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500 pointer-events-none' />
                      <input
                        type='tel'
                        aria-label='Teléfono'
                        placeholder='+56 9 1234 5678'
                        autoComplete='tel'
                        value={form.telefono}
                        onChange={e => setForm(f => ({ ...f, telefono: e.target.value }))}
                        required
                        className={INPUT}
                      />
                    </div>
                    <div className='relative'>
                      <Mail className='absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500 pointer-events-none' />
                      <input
                        type='email'
                        aria-label='Correo (opcional)'
                        placeholder='Correo (opcional)'
                        autoComplete='email'
                        inputMode='email'
                        value={form.email}
                        onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
                        className={INPUT}
                      />
                    </div>
                    <div className='relative'>
                      <FileText className='absolute left-3 top-3.5 w-4 h-4 text-gray-500 pointer-events-none' />
                      <textarea
                        aria-label='Notas (opcional)'
                        placeholder='Notas (opcional): cantidad de jugadores, etc.'
                        rows={2}
                        value={form.notas}
                        onChange={e => setForm(f => ({ ...f, notas: e.target.value }))}
                        className={`${INPUT} resize-none`}
                      />
                    </div>
                  </div>
                </div>

                {slotSel && (
                  <p className='text-sm text-verde-800 bg-verde-50 rounded-lg px-3 py-2'>
                    {canchaSel?.nombre} · {fechaLarga(fecha)} · {slotSel.horaInicio} – {slotSel.horaFin}
                  </p>
                )}

                {error && (
                  <div role='alert' className='bg-red-50 border border-red-200 text-red-700 text-sm rounded-xl px-3 py-2'>
                    {error}
                  </div>
                )}

                <button
                  type='submit'
                  disabled={!puedeEnviar}
                  className='w-full flex items-center justify-center gap-2 py-3.5 bg-verde-700 hover:bg-verde-800 disabled:bg-gray-200 disabled:text-gray-400 text-white font-bold rounded-xl transition-colors whitespace-nowrap'
                >
                  {enviando ? (
                    <>
                      <span className='w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin' />
                      Reservando…
                    </>
                  ) : (
                    <>
                      <CalendarCheck className='w-5 h-5' />
                      Confirmar reserva
                    </>
                  )}
                </button>
              </form>
            )}
          </div>
        </section>
      </main>

      <footer className='relative z-10 text-center text-xs text-verde-200/80 py-4 px-4'>
        {MARCA.nombre} · {tenant.nombre} ·{' '}
        <a href='https://claunet.cl' target='_blank' rel='noreferrer' className='hover:text-white transition-colors whitespace-nowrap'>
          Desarrollado por ClauNet
        </a>
      </footer>
    </div>
  )
}
