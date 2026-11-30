import { useState, useEffect } from 'react'
import { Ban, Trash2 } from 'lucide-react'
import api from '../../lib/api'
import { INPUT, ordenarCanchas } from '../../lib/ui'
import { fechaLocal, parseFecha, aHHMM, DIAS_CORTO, MESES_CORTO } from '../../lib/fechas'

const OPCIONES_INI = Array.from({ length: 48 }, (_, i) => aHHMM(i * 30)) // 00:00 … 23:30
const OPCIONES_FIN = [...OPCIONES_INI.slice(1), '24:00']

const fechaCorta = (iso) => {
  const d = parseFecha(String(iso).slice(0, 10))
  return `${DIAS_CORTO[d.getDay()]} ${d.getDate()} ${MESES_CORTO[d.getMonth()]} ${d.getFullYear()}`
}

export default function Bloqueos () {
  const hoy = fechaLocal()
  const [canchas, setCanchas] = useState([])
  const [bloqueos, setBloqueos] = useState([])
  const [cargando, setCargando] = useState(true)
  const [errorCarga, setErrorCarga] = useState(null)

  const [form, setForm] = useState({ fecha: hoy, fechaHasta: '', canchaId: '', diaCompleto: true, horaInicio: '08:00', horaFin: '12:00', motivo: '' })
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState(null)
  const [aviso, setAviso] = useState(null)
  const [borrando, setBorrando] = useState(null)

  const cargar = () =>
    api.get('/bloqueos', { params: { desde: hoy } })
      .then(r => setBloqueos(r.data))
      .catch(() => setErrorCarga('No se pudieron cargar los bloqueos'))
      .finally(() => setCargando(false))

  useEffect(() => {
    api.get('/canchas').then(r => setCanchas(ordenarCanchas(r.data.filter(c => c.activa)))).catch(() => {})
    cargar()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const set = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }))
  const horasMalas = !form.diaCompleto && form.horaFin <= form.horaInicio
  const fechasMalas = form.fechaHasta && form.fechaHasta < form.fecha
  const puedeEnviar = form.fecha && !horasMalas && !fechasMalas && !guardando

  const crear = async (e) => {
    e.preventDefault()
    if (!puedeEnviar) return
    setGuardando(true)
    setError(null)
    setAviso(null)
    try {
      const payload = { fecha: form.fecha, motivo: form.motivo.trim() || undefined }
      if (form.fechaHasta) payload.fechaHasta = form.fechaHasta
      if (form.canchaId) payload.canchaId = Number(form.canchaId)
      if (!form.diaCompleto) { payload.horaInicio = form.horaInicio; payload.horaFin = form.horaFin }
      const r = await api.post('/bloqueos', payload)
      const n = r.data.reservasAfectadas
      if (n > 0) {
        setAviso(`Bloqueo creado. Ojo: hay ${n} ${n === 1 ? 'reserva' : 'reservas'} dentro de ese período que no se canceló automáticamente. Revísalas en Reservas.`)
      } else {
        setAviso('Bloqueo creado.')
      }
      setForm(f => ({ ...f, fechaHasta: '', motivo: '' }))
      await cargar()
    } catch (err) {
      setError(err.response?.data?.error || 'No se pudo crear el bloqueo')
    } finally {
      setGuardando(false)
    }
  }

  const borrar = async (id) => {
    setBorrando(id)
    setError(null)
    try {
      await api.delete(`/bloqueos/${id}`)
      setBloqueos(bs => bs.filter(b => b.id !== id))
    } catch (err) {
      setError(err.response?.data?.error || 'No se pudo eliminar el bloqueo')
    } finally {
      setBorrando(null)
    }
  }

  return (
    <>
      <div className='mb-5'>
        <h1 className='text-2xl font-extrabold text-gray-900'>Bloqueos</h1>
        <p className='text-sm text-gray-500'>Cierra canchas o días completos (mantención, torneos, feriados). El portal no ofrecerá esos horarios.</p>
      </div>

      <form onSubmit={crear} className='bg-white rounded-2xl shadow-sm p-4 mb-5'>
        <p className='text-sm font-bold text-gray-800 mb-3'>Nuevo bloqueo</p>
        <div className='flex flex-wrap gap-3 items-end'>
          <div className='w-40'>
            <label htmlFor='b-fecha' className='text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1 block'>Desde el día</label>
            <input id='b-fecha' type='date' value={form.fecha} min={hoy} onChange={set('fecha')} className={INPUT} />
          </div>
          <div className='w-40'>
            <label htmlFor='b-hasta' className='text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1 block'>Hasta (opcional)</label>
            <input id='b-hasta' type='date' value={form.fechaHasta} min={form.fecha} onChange={set('fechaHasta')} className={INPUT} />
          </div>
          <div className='w-48'>
            <label htmlFor='b-cancha' className='text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1 block'>Cancha</label>
            <select id='b-cancha' value={form.canchaId} onChange={set('canchaId')} className={INPUT}>
              <option value=''>Todo el complejo</option>
              {canchas.map(c => <option key={c.id} value={c.id}>{c.nombre}</option>)}
            </select>
          </div>
          <div className='flex-1 min-w-[160px]'>
            <label htmlFor='b-motivo' className='text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1 block'>Motivo (opcional)</label>
            <input id='b-motivo' value={form.motivo} onChange={set('motivo')} placeholder='Ej: Mantención de pasto' className={INPUT} />
          </div>
        </div>

        <div className='flex flex-wrap gap-x-5 gap-y-3 items-center mt-4'>
          <label className='inline-flex items-center gap-2 text-sm text-gray-700 cursor-pointer'>
            <input type='checkbox' checked={form.diaCompleto} onChange={e => setForm(f => ({ ...f, diaCompleto: e.target.checked }))} className='w-4 h-4 accent-green-600' />
            Todo el día
          </label>
          {!form.diaCompleto && (
            <div className='flex flex-wrap items-center gap-2'>
              <label className='sr-only' htmlFor='b-ini'>Hora de inicio</label>
              <select id='b-ini' value={form.horaInicio} onChange={set('horaInicio')} className={`${INPUT} !w-28`}>
                {OPCIONES_INI.map(h => <option key={h} value={h}>{h}</option>)}
              </select>
              <span className='text-sm text-gray-500'>a</span>
              <label className='sr-only' htmlFor='b-fin'>Hora de término</label>
              <select id='b-fin' value={form.horaFin} onChange={set('horaFin')} className={`${INPUT} !w-28`}>
                {OPCIONES_FIN.map(h => <option key={h} value={h}>{h}</option>)}
              </select>
              {horasMalas && <span role='alert' className='text-sm text-red-600'>El término debe ser posterior al inicio</span>}
            </div>
          )}
          <button
            type='submit'
            disabled={!puedeEnviar}
            className='ml-auto inline-flex items-center gap-2 px-5 py-2.5 text-sm font-bold text-white bg-verde-700 hover:bg-verde-800 disabled:bg-gray-200 disabled:text-gray-400 rounded-xl transition-colors whitespace-nowrap'
          >
            <Ban className='w-4 h-4' />
            {guardando ? 'Guardando…' : 'Crear bloqueo'}
          </button>
        </div>
        {fechasMalas && <p role='alert' className='text-sm text-red-600 mt-2'>La fecha final no puede ser anterior a la inicial</p>}
        {error && <p role='alert' className='text-sm text-red-600 mt-2'>{error}</p>}
        {aviso && <p role='status' className={`text-sm mt-2 ${aviso.includes('Ojo') ? 'text-amber-700' : 'text-verde-700 font-semibold'}`}>{aviso}</p>}
      </form>

      {errorCarga && <p role='alert' className='text-sm text-red-600 mb-3'>{errorCarga}</p>}

      <div className='bg-white rounded-2xl shadow-sm overflow-x-auto'>
        {!cargando && bloqueos.length === 0 ? (
          <p className='text-center py-10 text-gray-400 text-sm'>No hay bloqueos próximos</p>
        ) : (
          <table className='w-full min-w-[640px]'>
            <thead>
              <tr className='border-b border-gray-100 text-left text-xs font-semibold text-gray-400 uppercase tracking-wide'>
                <th className='py-3 px-4'>Fecha</th>
                <th className='py-3 px-2'>Horario</th>
                <th className='py-3 px-2'>Cancha</th>
                <th className='py-3 px-2'>Motivo</th>
                <th className='py-3 px-4' />
              </tr>
            </thead>
            <tbody>
              {bloqueos.map(b => (
                <tr key={b.id} className='border-b border-gray-100 last:border-0'>
                  <td className='py-3 px-4 text-sm font-semibold text-gray-800 whitespace-nowrap'>{fechaCorta(b.fecha)}</td>
                  <td className='py-3 px-2 text-sm text-gray-700 whitespace-nowrap'>{b.horaInicio ? `${b.horaInicio} – ${b.horaFin}` : 'Todo el día'}</td>
                  <td className='py-3 px-2 text-sm text-gray-700 whitespace-nowrap'>{b.cancha?.nombre || 'Todo el complejo'}</td>
                  <td className='py-3 px-2 text-sm text-gray-500'>{b.motivo || '—'}</td>
                  <td className='py-3 px-4 text-right'>
                    <button
                      onClick={() => borrar(b.id)}
                      disabled={borrando === b.id}
                      aria-label='Eliminar bloqueo'
                      className='p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors'
                    >
                      <Trash2 className='w-4 h-4' />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      <p className='text-xs text-gray-500 mt-4'>Un bloqueo no cancela reservas ya hechas; solo impide nuevas. Eliminarlo vuelve a abrir esos horarios.</p>
    </>
  )
}
