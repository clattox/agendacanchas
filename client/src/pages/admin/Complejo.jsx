import { useState, useEffect, useRef } from 'react'
import { Upload, Trash2, ExternalLink, Copy, Check } from 'lucide-react'
import api from '../../lib/api'
import { INPUT } from '../../lib/ui'
import { waLink, formatoTel } from '../../lib/contacto'
import PortadaComplejo from '../../components/PortadaComplejo'
import { MARCA } from '../../lib/marca'
import CambiarPassword from '../../components/CambiarPassword'

const TIPOS = ['image/png', 'image/jpeg', 'image/webp']
const MAX_ARCHIVO = 5 * 1024 * 1024
const MAX_LADO = 256
const MAX_CHARS = 250000 // el backend rechaza sobre 300.000

// Reduce la imagen a ≤ 256 px en el navegador para guardarla liviana en la base de datos
async function reducirImagen (file) {
  const url = URL.createObjectURL(file)
  try {
    const img = await new Promise((resolve, reject) => {
      const i = new Image()
      i.onload = () => resolve(i)
      i.onerror = () => reject(new Error('No se pudo leer la imagen'))
      i.src = url
    })
    const esc = Math.min(1, MAX_LADO / Math.max(img.width, img.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(img.width * esc))
    canvas.height = Math.max(1, Math.round(img.height * esc))
    canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height)

    // PNG conserva transparencia; JPG se queda en JPG
    let data = canvas.toDataURL(file.type === 'image/jpeg' ? 'image/jpeg' : 'image/png', 0.9)
    if (data.length > MAX_CHARS) {
      const webp = canvas.toDataURL('image/webp', 0.85) // Safari no codifica WebP: devuelve PNG
      if (webp.startsWith('data:image/webp') && webp.length < data.length) data = webp
    }
    if (data.length > MAX_CHARS) throw new Error('La imagen sigue siendo muy pesada; prueba con una más simple')
    return data
  } finally {
    URL.revokeObjectURL(url)
  }
}

export default function Complejo () {
  const [orig, setOrig] = useState(null)
  const [nombre, setNombre] = useState('')
  const [whatsapp, setWhatsapp] = useState('')
  const [logo, setLogo] = useState(null)
  const [direccion, setDireccion] = useState('')
  const [datosPago, setDatosPago] = useState('')
  const [emailAvisos, setEmailAvisos] = useState('')
  const [cargando, setCargando] = useState(true)
  const [errorCarga, setErrorCarga] = useState(null)
  const [procesando, setProcesando] = useState(false)
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState(null)
  const [ok, setOk] = useState(false)
  const inputArchivo = useRef(null)
  const [copiado, setCopiado] = useState(false)

  const aplicar = (c) => {
    setOrig(c)
    setNombre(c.nombre)
    setDireccion(c.direccion || '')
    setDatosPago(c.datosPago || '')
    setEmailAvisos(c.emailAvisos || '')
    setWhatsapp(c.whatsapp ? formatoTel(c.whatsapp) : '')
    setLogo(c.logo || null)
  }

  useEffect(() => {
    api.get('/complejo')
      .then(r => aplicar(r.data))
      .catch(() => setErrorCarga('No se pudo cargar el perfil del complejo'))
      .finally(() => setCargando(false))
  }, [])

  const elegirArchivo = async (e) => {
    const f = e.target.files?.[0]
    e.target.value = ''
    if (!f) return
    setError(null)
    setOk(false)
    if (!TIPOS.includes(f.type)) return setError('Formato no válido: usa PNG, JPG o WebP')
    if (f.size > MAX_ARCHIVO) return setError('El archivo pesa más de 5 MB')
    setProcesando(true)
    try {
      setLogo(await reducirImagen(f))
    } catch (err) {
      setError(err.message || 'No se pudo procesar la imagen')
    } finally {
      setProcesando(false)
    }
  }

  const sucio = orig && (
    nombre.trim() !== orig.nombre ||
    direccion.trim() !== (orig.direccion || '') ||
    datosPago.trim() !== (orig.datosPago || '') ||
    emailAvisos.trim().toLowerCase() !== (orig.emailAvisos || '') ||
    (logo || null) !== (orig.logo || null) ||
    whatsapp.replace(/\D/g, '') !== (orig.whatsapp || '')
  )

  const guardar = async (e) => {
    e.preventDefault()
    if (!nombre.trim()) return
    setGuardando(true)
    setError(null)
    setOk(false)
    try {
      const r = await api.put('/complejo', { nombre: nombre.trim(), direccion: direccion.trim() || null, datosPago: datosPago.trim() || null, emailAvisos: emailAvisos.trim() || null, whatsapp: whatsapp.trim() || null, logo })
      aplicar(r.data)
      setOk(true)
      window.dispatchEvent(new Event('complejo-actualizado')) // refresca el menú lateral
    } catch (err) {
      setError(err.response?.data?.error || 'No se pudo guardar')
    } finally {
      setGuardando(false)
    }
  }

  // Copia el enlace del portal (con respaldo para navegadores sin Clipboard API)
  const copiarEnlace = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(urlPortal)
      } else {
        const ta = document.createElement('textarea')
        ta.value = urlPortal
        ta.setAttribute('readonly', '')
        ta.style.position = 'fixed'
        ta.style.opacity = '0'
        document.body.appendChild(ta)
        ta.select()
        const ok = document.execCommand('copy')
        document.body.removeChild(ta)
        if (!ok) throw new Error('copy')
      }
      setCopiado(true)
      setTimeout(() => setCopiado(false), 2000)
    } catch {
      setError('No se pudo copiar automáticamente: selecciona el enlace y cópialo a mano')
    }
  }

  const prueba = waLink(whatsapp, `Hola, prueba de contacto desde ${MARCA.nombre}`)
  const urlPortal = orig ? `${window.location.origin}/${orig.slug}` : ''

  return (
    <>
      <div className='mb-5'>
        <h1 className='text-2xl font-extrabold text-gray-900'>Mi complejo</h1>
        <p className='text-sm text-gray-500'>Portada, nombre, logo, ubicación y WhatsApp que ven tus clientes en el portal de reservas.</p>
      </div>

      {cargando && <p className='text-sm text-gray-400'>Cargando…</p>}
      {errorCarga && <p role='alert' className='text-sm text-red-600'>{errorCarga}</p>}

      {orig && (
        <div className='max-w-3xl space-y-5'>
        <PortadaComplejo complejo={orig} nombre={nombre} logo={logo} direccion={direccion} />
        <form onSubmit={guardar} className='bg-white rounded-2xl shadow-sm p-5 space-y-6'>
          {/* Logo */}
          <div>
            <p className='text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2'>Logo</p>
            <div className='flex flex-wrap items-center gap-4'>
              <div className='w-24 h-24 rounded-2xl bg-gray-50 ring-1 ring-gray-200 flex items-center justify-center overflow-hidden'>
                {logo
                  ? <img src={logo} alt={`Logo de ${orig.nombre}`} className='max-w-full max-h-full object-contain' />
                  : <span className='text-3xl font-extrabold text-gray-300'>{nombre.trim().charAt(0).toUpperCase() || '?'}</span>}
              </div>
              <div className='flex flex-wrap gap-2'>
                <input ref={inputArchivo} type='file' accept={TIPOS.join(',')} onChange={elegirArchivo} className='sr-only' aria-label='Subir logo' />
                <button
                  type='button'
                  onClick={() => inputArchivo.current?.click()}
                  disabled={procesando}
                  className='inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-gray-700 bg-white hover:bg-gray-50 border border-gray-200 rounded-xl whitespace-nowrap disabled:opacity-50'
                >
                  <Upload className='w-4 h-4' />
                  {procesando ? 'Procesando…' : logo ? 'Cambiar logo' : 'Subir logo'}
                </button>
                {logo && (
                  <button
                    type='button'
                    onClick={() => { setLogo(null); setOk(false) }}
                    className='inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-red-700 hover:bg-red-50 rounded-xl whitespace-nowrap'
                  >
                    <Trash2 className='w-4 h-4' /> Quitar
                  </button>
                )}
              </div>
            </div>
            <p className='text-xs text-gray-500 mt-2'>PNG, JPG o WebP. Se reduce automáticamente a 256 px. Funciona mejor un logo cuadrado o con fondo transparente.</p>
          </div>

          {/* Nombre */}
          <div>
            <label htmlFor='cx-nombre' className='text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1 block'>Nombre del complejo</label>
            <input id='cx-nombre' value={nombre} maxLength={80} onChange={e => { setNombre(e.target.value); setOk(false) }} className={INPUT} />
          </div>

          {/* Ubicación */}
          <div>
            <label htmlFor='cx-dir' className='text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1 block'>Ubicación</label>
            <input id='cx-dir' value={direccion} maxLength={120} onChange={e => { setDireccion(e.target.value); setOk(false) }} placeholder='Ej: Av. Pedro de Valdivia 123, Cañete' className={INPUT} />
            <p className='text-xs text-gray-500 mt-1'>Se muestra en tu portada y en el portal de reservas. Opcional.</p>
          </div>

          {/* WhatsApp */}
          <div>
            <label htmlFor='cx-wa' className='text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1 block'>WhatsApp de contacto</label>
            <div className='flex flex-wrap gap-2'>
              <input id='cx-wa' type='tel' value={whatsapp} onChange={e => { setWhatsapp(e.target.value); setOk(false) }} placeholder='+56 9 1234 5678' className={`${INPUT} flex-1 min-w-[200px]`} />
              {prueba && (
                <a href={prueba} target='_blank' rel='noopener noreferrer' className='inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-gray-700 bg-white hover:bg-gray-50 border border-gray-200 rounded-xl whitespace-nowrap'>
                  Probar enlace <ExternalLink className='w-3.5 h-3.5' />
                </a>
              )}
            </div>
            <p className='text-xs text-gray-500 mt-1'>Tus clientes verán un botón para escribirte desde el portal. Déjalo vacío para no mostrarlo.</p>
          </div>

          {/* Correo para avisos */}
          <div>
            <label htmlFor='cx-avisos' className='text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1 block'>Correo para avisos de reservas</label>
            <input
              id='cx-avisos'
              type='email'
              inputMode='email'
              autoComplete='off'
              value={emailAvisos}
              maxLength={120}
              onChange={e => { setEmailAvisos(e.target.value); setOk(false) }}
              placeholder='avisos@tucomplejo.cl'
              className={INPUT}
            />
            <p className='text-xs text-gray-500 mt-1'>
              Aquí te llega un aviso cada vez que un cliente reserva desde el portal. Si lo dejas vacío, se envía a los correos con que entran al panel. Opcional.
            </p>
          </div>

          {/* Datos de pago */}
          <div>
            <label htmlFor='cx-pago' className='text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1 block'>Datos para pagar (transferencia)</label>
            <textarea
              id='cx-pago'
              rows={4}
              value={datosPago}
              maxLength={500}
              onChange={e => { setDatosPago(e.target.value); setOk(false) }}
              placeholder={'Banco, tipo de cuenta, número, RUT y nombre del titular, correo para el comprobante…'}
              className={INPUT}
            />
            <p className='text-xs text-gray-500 mt-1'>
              Se muestra al cliente cuando termina su reserva en el portal, junto con la tarifa. Los pagos los registras tú en Reservas: {MARCA.nombre} todavía no cobra en línea.
              Escribe solo datos que quieras hacer públicos. Opcional.
            </p>
          </div>

          {/* Enlace del portal */}
          <div>
            <p className='text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1'>Enlace de tu portal</p>
            <div className='flex flex-wrap items-center gap-3'>
              <a href={urlPortal} target='_blank' rel='noopener noreferrer' className='text-sm text-verde-700 font-semibold hover:underline break-all'>{urlPortal}</a>
              <button
                type='button'
                onClick={copiarEnlace}
                className='inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-semibold text-gray-700 bg-white hover:bg-gray-50 border border-gray-200 rounded-lg whitespace-nowrap'
              >
                {copiado ? <Check className='w-4 h-4 text-verde-600' /> : <Copy className='w-4 h-4' />}
                <span aria-live='polite'>{copiado ? 'Copiado' : 'Copiar enlace'}</span>
              </button>
            </div>
          </div>

          {error && <p role='alert' className='text-sm text-red-600'>{error}</p>}
          {ok && <p role='status' className='text-sm text-verde-700 font-semibold'>Cambios guardados.</p>}

          <button
            type='submit'
            disabled={!sucio || !nombre.trim() || guardando || procesando}
            className='px-5 py-2.5 text-sm font-bold text-white bg-verde-700 hover:bg-verde-800 disabled:bg-gray-200 disabled:text-gray-400 rounded-xl transition-colors whitespace-nowrap'
          >
            {guardando ? 'Guardando…' : 'Guardar cambios'}
          </button>
        </form>
        <CambiarPassword />
        </div>
      )}
    </>
  )
}
