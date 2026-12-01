import { useState } from 'react'
import { KeyRound } from 'lucide-react'
import api from '../lib/api'
import { INPUT } from '../lib/ui'

// Cambio de contraseña del usuario que ha iniciado sesión (exige la actual)
export default function CambiarPassword () {
  const [actual, setActual] = useState('')
  const [nueva, setNueva] = useState('')
  const [repetir, setRepetir] = useState('')
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState(null)
  const [ok, setOk] = useState(false)

  const limpiarMensajes = () => { setError(null); setOk(false) }

  const enviar = async (e) => {
    e.preventDefault()
    if (guardando) return
    limpiarMensajes()
    if (nueva.length < 8) return setError('La nueva contraseña debe tener al menos 8 caracteres')
    if (nueva !== repetir) return setError('Las contraseñas nuevas no coinciden')
    if (nueva === actual) return setError('La nueva contraseña debe ser distinta de la actual')
    setGuardando(true)
    try {
      await api.post('/auth/cambiar-password', { actual, nueva })
      setActual(''); setNueva(''); setRepetir('')
      setOk(true)
    } catch (err) {
      setError(err.response?.data?.error || 'No se pudo cambiar la contraseña')
    } finally {
      setGuardando(false)
    }
  }

  const campo = (id, etiqueta, valor, set, auto) => (
    <div>
      <label htmlFor={id} className='text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1 block'>{etiqueta}</label>
      <input
        id={id}
        type='password'
        value={valor}
        autoComplete={auto}
        maxLength={72}
        onChange={e => { set(e.target.value); limpiarMensajes() }}
        className={INPUT}
      />
    </div>
  )

  return (
    <form onSubmit={enviar} className='bg-white rounded-2xl shadow-sm p-5 space-y-4' aria-labelledby='cp-titulo'>
      <div className='flex items-center gap-3'>
        <span className='w-9 h-9 rounded-lg bg-verde-100 text-verde-700 flex items-center justify-center shrink-0'>
          <KeyRound className='w-4 h-4' aria-hidden='true' />
        </span>
        <div>
          <h2 id='cp-titulo' className='font-bold text-gray-900 leading-tight'>Contraseña de acceso</h2>
          <p className='text-xs text-gray-500'>Cámbiala si te la entregó otra persona o si sospechas que alguien más la conoce.</p>
        </div>
      </div>
      <div className='grid sm:grid-cols-3 gap-3'>
        {campo('cp-actual', 'Contraseña actual', actual, setActual, 'current-password')}
        {campo('cp-nueva', 'Nueva contraseña', nueva, setNueva, 'new-password')}
        {campo('cp-repetir', 'Repite la nueva', repetir, setRepetir, 'new-password')}
      </div>
      <p className='text-xs text-gray-500'>Mínimo 8 caracteres. Las sesiones ya abiertas en otros dispositivos siguen activas hasta que se cierren o venzan.</p>
      {error && <p role='alert' className='text-sm text-red-600'>{error}</p>}
      {ok && <p role='status' className='text-sm text-verde-700 font-semibold'>Contraseña actualizada.</p>}
      <button
        type='submit'
        disabled={!actual || !nueva || !repetir || guardando}
        className='px-5 py-2.5 text-sm font-bold text-white bg-verde-700 hover:bg-verde-800 disabled:bg-gray-200 disabled:text-gray-400 rounded-xl transition-colors whitespace-nowrap'
      >
        {guardando ? 'Guardando…' : 'Cambiar contraseña'}
      </button>
    </form>
  )
}
