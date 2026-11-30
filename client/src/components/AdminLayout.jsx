import { useState, useEffect } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  CalendarDays, ClipboardList, LayoutGrid, Clock, Ban, Users, BarChart3, Building2, Menu, X, LogOut, CheckCircle2, AlertTriangle, XCircle
} from 'lucide-react'
import api from '../lib/api'
import { clearToken } from '../lib/auth'
import Logo from './Logo'

// Ítems con "to" = sección disponible; sin "to" se mostraría como "Pronto".
const NAV = [
  { id: 'calendario', label: 'Calendario', icon: CalendarDays, to: '/admin', end: true },
  { id: 'reservas', label: 'Reservas', icon: ClipboardList, to: '/admin/reservas' },
  { id: 'canchas', label: 'Canchas', icon: LayoutGrid, to: '/admin/canchas' },
  { id: 'horarios', label: 'Horarios', icon: Clock, to: '/admin/horarios' },
  { id: 'bloqueos', label: 'Bloqueos', icon: Ban, to: '/admin/bloqueos' },
  { id: 'clientes', label: 'Clientes', icon: Users, to: '/admin/clientes' },
  { id: 'reportes', label: 'Reportes', icon: BarChart3, to: '/admin/reportes' },
  { id: 'complejo', label: 'Mi complejo', icon: Building2, to: '/admin/complejo' }
]

// Aviso de suscripción (informativo): la fecha la define el superadmin. Sin fecha = activa sin restricción.
function BannerSuscripcion ({ vencimiento }) {
  if (vencimiento === undefined) return null
  let Icono = CheckCircle2
  let clase = 'bg-white/10 text-verde-100'
  let texto = 'Suscripción activa'
  if (vencimiento) {
    const hoy = new Date()
    hoy.setHours(0, 0, 0, 0)
    const fecha = new Date(vencimiento)
    const diff = Math.ceil((fecha - hoy) / (1000 * 60 * 60 * 24))
    const f = fecha.toLocaleDateString('es-CL', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
    if (diff < 0) { Icono = XCircle; clase = 'bg-red-500/25 text-red-100'; texto = 'Suscripción vencida — contacta a soporte' }
    else if (diff <= 7) { Icono = AlertTriangle; clase = 'bg-orange-500/25 text-orange-100'; texto = `Tu suscripción vence en ${diff} ${diff === 1 ? 'día' : 'días'} (${f})` }
    else texto = `Suscripción activa hasta el ${f}`
  }
  return (
    <div role='status' className={`mx-3 mb-4 flex items-start gap-2 rounded-lg px-3 py-2 text-xs font-medium ${clase}`}>
      <Icono className='w-3.5 h-3.5 mt-px shrink-0' aria-hidden='true' />
      <span>{texto}</span>
    </div>
  )
}

// Líneas de cancha muy sutiles al pie del sidebar (decorativo, no interactivo)
function CampoDecor () {
  return (
    <svg
      viewBox='0 0 240 200'
      fill='none'
      stroke='#ffffff'
      strokeOpacity='0.07'
      strokeWidth='2'
      className='absolute inset-x-0 bottom-0 -z-10 w-full pointer-events-none'
      aria-hidden='true'
    >
      <circle cx='120' cy='230' r='70' />
      <line x1='0' y1='160' x2='240' y2='160' />
      <rect x='60' y='160' width='120' height='60' />
    </svg>
  )
}

function Contenido ({ usuario, complejo, onLogout }) {
  return (
    <>
      <div className='px-5 pt-6 pb-4'>
        <Logo />
      </div>

      {complejo && (
        <div className='mx-3 mb-4 flex items-center gap-3 rounded-xl bg-black/20 px-3 py-2.5'>
          {complejo.logo
            ? <img src={complejo.logo} alt='' className='w-9 h-9 shrink-0 rounded-lg bg-white object-contain p-0.5' />
            : <div className='w-9 h-9 shrink-0 rounded-lg bg-white/10 text-verde-100 font-bold flex items-center justify-center'>{complejo.nombre.charAt(0).toUpperCase()}</div>}
          <p className='text-white text-sm font-semibold leading-tight line-clamp-2'>{complejo.nombre}</p>
        </div>
      )}
      {complejo && <BannerSuscripcion vencimiento={complejo.vencimiento ?? null} />}

      <nav className='flex-1 px-3 space-y-1 overflow-y-auto'>
        {NAV.map(({ id, label, icon: Icon, to, end }) => (
          to
            ? (
              <NavLink
                key={id}
                to={to}
                end={end}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-semibold transition-colors ${
                    isActive ? 'bg-verde-600 text-white' : 'text-verde-100 hover:bg-white/10'
                  }`}
              >
                <Icon className='w-[18px] h-[18px]' />
                {label}
              </NavLink>
              )
            : (
              <div key={id} aria-disabled='true' className='flex items-center gap-3 px-3 py-2.5 rounded-lg text-verde-200/60 text-sm font-medium cursor-default'>
                <Icon className='w-[18px] h-[18px]' />
                {label}
                <span className='ml-auto text-[10px] font-semibold uppercase tracking-wide bg-white/10 text-verde-200 rounded px-1.5 py-0.5'>
                  Pronto
                </span>
              </div>
              )
        ))}
      </nav>

      <div className='p-3'>
        <div className='bg-black/20 rounded-xl p-3'>
          <div className='flex items-center gap-3 min-w-0'>
            <div className='w-9 h-9 shrink-0 rounded-lg bg-verde-600 text-white font-bold flex items-center justify-center'>
              {(usuario?.nombre || 'A').charAt(0).toUpperCase()}
            </div>
            <div className='min-w-0'>
              <p className='text-white text-sm font-semibold truncate'>{usuario?.nombre || 'Administrador'}</p>
              <p className='text-verde-200/70 text-xs truncate'>{usuario?.email}</p>
            </div>
          </div>
          <button
            onClick={onLogout}
            className='mt-3 w-full flex items-center justify-center gap-2 py-2 rounded-lg text-verde-100 hover:bg-white/10 text-sm font-medium transition-colors whitespace-nowrap'
          >
            <LogOut className='w-4 h-4' />
            Cerrar sesión
          </button>
        </div>
        <p className='mt-2 text-center text-[10px] text-verde-200/60'>
          <a href='https://claunet.cl' target='_blank' rel='noreferrer' className='hover:text-verde-100 transition-colors'>
            Desarrollado por ClauNet
          </a>
        </p>
      </div>
    </>
  )
}

// Layout compartido de todas las páginas del admin (se usa como ruta con <Outlet />)
export default function AdminLayout () {
  const navigate = useNavigate()
  const location = useLocation()
  const [usuario, setUsuario] = useState(null)
  const [complejo, setComplejo] = useState(null)
  const [abierto, setAbierto] = useState(false)

  useEffect(() => {
    api.get('/auth/me').then(r => setUsuario(r.data)).catch(() => {})
    const cargar = () => api.get('/complejo').then(r => setComplejo(r.data)).catch(() => {})
    cargar()
    window.addEventListener('complejo-actualizado', cargar)
    return () => window.removeEventListener('complejo-actualizado', cargar)
  }, [])

  const handleLogout = () => {
    clearToken()
    navigate('/admin/login')
  }

  // Cerrar el drawer al cambiar de ruta
  useEffect(() => { setAbierto(false) }, [location.pathname])

  // Bloquear el scroll del body mientras el drawer está abierto
  useEffect(() => {
    document.body.style.overflow = abierto ? 'hidden' : ''
    return () => { document.body.style.overflow = '' }
  }, [abierto])

  return (
    <div className='min-h-screen md:flex' style={{ background: '#F0F4F0' }}>

      {/* Sidebar escritorio */}
      <aside className='hidden md:flex md:flex-col w-60 shrink-0 bg-verde-900 h-screen sticky top-0 overflow-hidden'>
        <CampoDecor />
        <Contenido usuario={usuario} complejo={complejo} onLogout={handleLogout} />
      </aside>

      {/* Móvil: topbar + drawer */}
      <div className='md:hidden'>
        <header className='bg-verde-900 flex items-center justify-between px-4 py-3'>
          <Logo />
          <button onClick={() => setAbierto(true)} aria-label='Abrir menú' className='p-1.5 text-white'>
            <Menu className='w-6 h-6' />
          </button>
        </header>

        <div
          onClick={() => setAbierto(false)}
          className={`fixed inset-0 z-40 bg-black/50 transition-opacity ${abierto ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
        />
        <aside
          className={`fixed top-0 left-0 z-50 h-full w-64 bg-verde-900 flex flex-col overflow-hidden transform transition-transform ${abierto ? 'translate-x-0' : '-translate-x-full'}`}
        >
          <CampoDecor />
          <button onClick={() => setAbierto(false)} aria-label='Cerrar menú' className='absolute top-3 right-3 p-2.5 text-verde-200'>
            <X className='w-5 h-5' />
          </button>
          <Contenido usuario={usuario} complejo={complejo} onLogout={handleLogout} />
        </aside>
      </div>

      <div className='flex-1 min-w-0'>
        <main className='p-4 md:p-7'>
          <Outlet />
        </main>
      </div>
    </div>
  )
}
