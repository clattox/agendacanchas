import { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../../lib/api'
import { setToken } from '../../lib/auth'
import FondoImagen from '../../components/FondoImagen'
import TurnstileWidget from '../../components/TurnstileWidget'
import { MARCA } from '../../lib/marca'

// Clave pública del widget de Cloudflare Turnstile (la validación real la hace el backend)
const TURNSTILE_SITE_KEY = import.meta.env.VITE_TURNSTILE_SITE_KEY

export default function Login () {
  const [form, setForm] = useState({ email: '', password: '' })
  const [error, setError] = useState(null)
  const [loading, setLoading] = useState(false)
  const [turnstileToken, setTurnstileToken] = useState(null)
  const turnstileRef = useRef(null)
  const navigate = useNavigate()

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError(null)
    if (TURNSTILE_SITE_KEY && !turnstileToken) {
      setError('Espera la verificación de seguridad e intenta de nuevo.')
      return
    }
    setLoading(true)
    try {
      const res = await api.post('/auth/login', { ...form, 'cf-turnstile-response': turnstileToken })
      setToken(res.data.token)
      navigate('/admin')
    } catch (err) {
      setError(err.response?.data?.error || 'Error al iniciar sesión')
      // El token es de un solo uso: se pide uno nuevo para el siguiente intento
      turnstileRef.current?.reset()
      setTurnstileToken(null)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className='relative min-h-screen flex items-center justify-center p-4 bg-verde-950'>
      <FondoImagen className='absolute inset-0' />
      {/* Velo verde oscuro: la foto queda de ambiente y el formulario destaca */}
      <div className='absolute inset-0 bg-gradient-to-br from-verde-950/90 via-verde-900/75 to-verde-900/60' />
      <div className='relative z-10 w-full max-w-sm'>
        {/* Logo */}
        <div className='text-center mb-8'>
          <div className='inline-flex items-center justify-center w-14 h-14 bg-verde-600 rounded-2xl mb-4 shadow-lg'>
            <svg viewBox='0 0 24 24' className='w-8 h-8'>
              <path d='M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2z' fill='white' opacity='.3'/>
              <path d='M12 4C7.58 4 4 7.58 4 12s3.58 8 8 8 8-3.58 8-8-3.58-8-8-8zm0 2c3.31 0 6 2.69 6 6s-2.69 6-6 6-6-2.69-6-6 2.69-6 6-6zm-1 3v5l4 2.5-.75-1.3L14 14v-5h-3z' fill='white'/>
            </svg>
          </div>
          <h1 className='text-2xl font-bold text-white'>{MARCA.nombre}</h1>
          <p className='text-verde-100 text-sm mt-1'>Panel de administración</p>
        </div>

        {/* Card */}
        <div className='bg-white rounded-2xl shadow-2xl p-6'>
          <form onSubmit={handleSubmit} className='space-y-4'>
            <div>
              <label className='text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5 block'>
                Email
              </label>
              <input
                type='email'
                value={form.email}
                onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
                placeholder='admin@tucancha.cl'
                required
                className='w-full px-4 py-2.5 text-base md:text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-verde-500 focus:border-transparent'
              />
            </div>

            <div>
              <label className='text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5 block'>
                Contraseña
              </label>
              <input
                type='password'
                value={form.password}
                onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
                placeholder='••••••••'
                required
                className='w-full px-4 py-2.5 text-base md:text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-verde-500 focus:border-transparent'
              />
            </div>

            {TURNSTILE_SITE_KEY && (
              <TurnstileWidget
                ref={turnstileRef}
                siteKey={TURNSTILE_SITE_KEY}
                onToken={setTurnstileToken}
                onError={() => setError('No se pudo cargar la verificación de seguridad. Revisa tu conexión, desactiva bloqueadores de contenido y recarga la página.')}
              />
            )}

            {error && (
              <div className='bg-red-50 border border-red-200 text-red-600 text-sm rounded-xl px-3 py-2'>
                {error}
              </div>
            )}

            <button
              type='submit'
              disabled={loading || (TURNSTILE_SITE_KEY && !turnstileToken)}
              className='w-full py-3 bg-verde-600 hover:bg-verde-700 disabled:bg-verde-300 text-white font-bold rounded-xl transition-colors text-sm'
            >
              {loading ? 'Iniciando...' : 'Iniciar sesión'}
            </button>
          </form>
        </div>

        <p className='text-center text-xs text-verde-200/80 mt-6'>{MARCA.nombre} © {new Date().getFullYear()}</p>
      </div>
    </div>
  )
}
