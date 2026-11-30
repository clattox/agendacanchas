import { useState, useEffect } from 'react'
import { Plus } from 'lucide-react'
import api from '../../lib/api'
import { INPUT, ordenarCanchas } from '../../lib/ui'
import { LogoMark } from '../../components/Logo'
import { DURACIONES, duracionTexto } from '../../lib/fechas'
import { aMonto, clp } from '../../lib/pagos'

const DEPORTES = ['fútbol', 'futbolito', 'pádel', 'tenis', 'multicancha']
const conActual = (actual) => (!actual || DEPORTES.includes(actual) ? DEPORTES : [...DEPORTES, actual])
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1)
const conDuracion = (actual) => (DURACIONES.includes(actual) ? DURACIONES : [...DURACIONES, actual].sort((a, b) => a - b))

function Fila ({ cancha, onActualizada }) {
  const [nombre, setNombre] = useState(cancha.nombre)
  const [deporte, setDeporte] = useState(cancha.deporte)
  const [duracion, setDuracion] = useState(cancha.duracionMin || 60)
  const [precio, setPrecio] = useState(String(cancha.precio || 0))
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState(null)

  const sucio = nombre.trim() !== cancha.nombre || deporte !== cancha.deporte || duracion !== (cancha.duracionMin || 60) || (aMonto(precio) ?? 0) !== (cancha.precio || 0)
  const valida = nombre.trim().length > 0 && aMonto(precio) !== null

  const guardar = async (cambios) => {
    setGuardando(true)
    setError(null)
    try {
      const r = await api.put(`/canchas/${cancha.id}`, {
        nombre: nombre.trim(),
        deporte,
        duracionMin: duracion,
        precio: aMonto(precio) ?? 0,
        activa: cancha.activa,
        ...cambios
      })
      onActualizada(r.data)
    } catch (err) {
      setError(err.response?.data?.error || 'No se pudo guardar')
    } finally {
      setGuardando(false)
    }
  }

  return (
    <li className={`bg-white rounded-2xl shadow-sm p-4 ${cancha.activa ? '' : 'opacity-70'}`}>
      <div className='flex flex-wrap gap-3 items-end'>
        <LogoMark className={`w-7 h-5 mb-3 shrink-0 ${cancha.activa ? 'text-verde-600' : 'text-gray-400'}`} />

        <div className='flex-1 min-w-[160px]'>
          <label htmlFor={`n-${cancha.id}`} className='text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1 block'>Nombre</label>
          <input id={`n-${cancha.id}`} value={nombre} onChange={e => setNombre(e.target.value)} className={INPUT} />
        </div>

        <div className='w-40'>
          <label htmlFor={`d-${cancha.id}`} className='text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1 block'>Deporte</label>
          <select id={`d-${cancha.id}`} value={deporte} onChange={e => setDeporte(e.target.value)} className={INPUT}>
            {conActual(deporte).map(d => <option key={d} value={d}>{cap(d)}</option>)}
          </select>
        </div>

        <div className='w-36'>
          <label htmlFor={`b-${cancha.id}`} className='text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1 block'>Bloque</label>
          <select id={`b-${cancha.id}`} value={duracion} onChange={e => setDuracion(Number(e.target.value))} className={INPUT}>
            {conDuracion(duracion).map(d => <option key={d} value={d}>{duracionTexto(d)}</option>)}
          </select>
        </div>

        <div className='w-36'>
          <label htmlFor={`p-${cancha.id}`} className='text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1 block'>Tarifa por bloque</label>
          <div className='relative'>
            <span className='absolute left-3 top-1/2 -translate-y-1/2 text-sm text-gray-400 pointer-events-none'>$</span>
            <input id={`p-${cancha.id}`} inputMode='numeric' value={precio} onChange={e => setPrecio(e.target.value)} className={`${INPUT} pl-7`} />
          </div>
        </div>

        <button
          onClick={() => guardar({})}
          disabled={!sucio || !valida || guardando}
          className='px-4 py-2.5 text-sm font-bold text-white bg-verde-700 hover:bg-verde-800 disabled:bg-gray-200 disabled:text-gray-400 rounded-xl transition-colors whitespace-nowrap'
        >
          {guardando ? 'Guardando…' : 'Guardar'}
        </button>

        <div className='flex items-center gap-2 pb-2.5'>
          <button
            role='switch'
            aria-checked={cancha.activa}
            aria-label={cancha.activa ? 'Desactivar cancha' : 'Activar cancha'}
            disabled={guardando}
            onClick={() => guardar({ activa: !cancha.activa })}
            className={`relative w-11 h-6 rounded-full before:absolute before:-inset-2 before:content-[''] transition-colors shrink-0 ${cancha.activa ? 'bg-verde-600' : 'bg-gray-300'}`}
          >
            <span className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${cancha.activa ? 'translate-x-5' : ''}`} />
          </button>
          <span className='text-sm text-gray-600 whitespace-nowrap'>{cancha.activa ? 'Activa' : 'Desactivada'}</span>
        </div>
      </div>

      {error && <p role='alert' className='text-sm text-red-600 mt-2'>{error}</p>}
    </li>
  )
}

export default function Canchas () {
  const [canchas, setCanchas] = useState([])
  const [cargando, setCargando] = useState(true)
  const [errorCarga, setErrorCarga] = useState(null)

  const [nuevo, setNuevo] = useState({ nombre: '', deporte: 'fútbol', duracionMin: 60, precio: '' })
  const [agregando, setAgregando] = useState(false)
  const [errorNuevo, setErrorNuevo] = useState(null)

  useEffect(() => {
    api.get('/canchas')
      .then(r => setCanchas(ordenarCanchas(r.data)))
      .catch(() => setErrorCarga('No se pudieron cargar las canchas'))
      .finally(() => setCargando(false))
  }, [])

  const agregar = async (e) => {
    e.preventDefault()
    if (!nuevo.nombre.trim()) return
    setAgregando(true)
    setErrorNuevo(null)
    try {
      const r = await api.post('/canchas', { nombre: nuevo.nombre.trim(), deporte: nuevo.deporte, duracionMin: nuevo.duracionMin, precio: aMonto(nuevo.precio) ?? 0 })
      setCanchas(cs => ordenarCanchas([...cs, r.data]))
      setNuevo(n => ({ ...n, nombre: '', precio: '' }))
    } catch (err) {
      setErrorNuevo(err.response?.data?.error || 'No se pudo agregar la cancha')
    } finally {
      setAgregando(false)
    }
  }

  const reemplazar = (c) => setCanchas(cs => ordenarCanchas(cs.map(x => (x.id === c.id ? c : x))))
  const activas = canchas.filter(c => c.activa).length

  return (
    <>
      <div className='mb-5'>
        <h1 className='text-2xl font-extrabold text-gray-900'>Canchas</h1>
        <p className='text-sm text-gray-500'>
          {cargando ? 'Cargando…' : `${activas} ${activas === 1 ? 'cancha activa' : 'canchas activas'} de ${canchas.length}`}
        </p>
      </div>

      {/* Agregar */}
      <form onSubmit={agregar} className='bg-white rounded-2xl shadow-sm p-4 mb-5'>
        <p className='text-sm font-bold text-gray-800 mb-3'>Agregar cancha</p>
        <div className='flex flex-wrap gap-3 items-end'>
          <div className='flex-1 min-w-[160px]'>
            <label htmlFor='nueva-nombre' className='text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1 block'>Nombre</label>
            <input
              id='nueva-nombre'
              value={nuevo.nombre}
              onChange={e => setNuevo(n => ({ ...n, nombre: e.target.value }))}
              placeholder='Ej: Cancha 4, Cancha Baby'
              className={INPUT}
            />
          </div>
          <div className='w-40'>
            <label htmlFor='nueva-deporte' className='text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1 block'>Deporte</label>
            <select id='nueva-deporte' value={nuevo.deporte} onChange={e => setNuevo(n => ({ ...n, deporte: e.target.value }))} className={INPUT}>
              {DEPORTES.map(d => <option key={d} value={d}>{cap(d)}</option>)}
            </select>
          </div>
          <div className='w-36'>
            <label htmlFor='nueva-bloque' className='text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1 block'>Bloque</label>
            <select id='nueva-bloque' value={nuevo.duracionMin} onChange={e => setNuevo(n => ({ ...n, duracionMin: Number(e.target.value) }))} className={INPUT}>
              {DURACIONES.map(d => <option key={d} value={d}>{duracionTexto(d)}</option>)}
            </select>
          </div>
          <div className='w-36'>
            <label htmlFor='nueva-precio' className='text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1 block'>Tarifa por bloque</label>
            <div className='relative'>
              <span className='absolute left-3 top-1/2 -translate-y-1/2 text-sm text-gray-400 pointer-events-none'>$</span>
              <input id='nueva-precio' inputMode='numeric' value={nuevo.precio} onChange={e => setNuevo(n => ({ ...n, precio: e.target.value }))} placeholder='25000' className={`${INPUT} pl-7`} />
            </div>
          </div>
          <button
            type='submit'
            disabled={!nuevo.nombre.trim() || agregando}
            className='inline-flex items-center gap-2 px-4 py-2.5 text-sm font-bold text-white bg-verde-700 hover:bg-verde-800 disabled:bg-gray-200 disabled:text-gray-400 rounded-xl transition-colors whitespace-nowrap'
          >
            <Plus className='w-4 h-4' />
            {agregando ? 'Agregando…' : 'Agregar cancha'}
          </button>
        </div>
        {errorNuevo && <p role='alert' className='text-sm text-red-600 mt-2'>{errorNuevo}</p>}
      </form>

      {errorCarga && <p role='alert' className='text-sm text-red-600 mb-3'>{errorCarga}</p>}

      {/* Lista */}
      {!cargando && canchas.length === 0 && !errorCarga ? (
        <p className='text-center text-gray-400 text-sm bg-white rounded-2xl shadow-sm py-10'>
          Aún no hay canchas. Agrega la primera arriba.
        </p>
      ) : (
        <ul className='space-y-3'>
          {canchas.map(c => <Fila key={c.id} cancha={c} onActualizada={reemplazar} />)}
        </ul>
      )}

      <p className='text-xs text-gray-500 mt-5'>
        Una cancha desactivada deja de aparecer en el portal de reservas y en el calendario, pero sus reservas se conservan.
        Puedes volver a activarla cuando quieras.
        El tamaño del bloque (1 h, 1 h 30 min, 2 h…) y la tarifa se aplican a las nuevas reservas de esa cancha; las reservas ya hechas conservan su duración y su tarifa. La tarifa es el precio de cada bloque en pesos (ej. 25000 = $25.000); con 0 la cancha queda sin tarifa y no se registran cobros.
      </p>
    </>
  )
}
