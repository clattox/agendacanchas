import { useState, useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import {
  CalendarDays, ClipboardList, LayoutGrid, Ban, Users, BarChart3, Settings, Menu, X, LogOut
} from 'lucide-react'
import Logo from './Logo'

// Solo "Calendario" está implementado; el resto se muestra como "Pronto"
// para que el dueño vea hacia dónde va el panel sin enlaces muertos.
const NAV = [
  { id: 'calendario', label: 'Calendario', icon: CalendarDays, activo: true },
  { id: 'reservas', label: 'Reservas', icon: ClipboardList },
  { id: 'canchas', label: 'Canchas', icon: LayoutGrid },
  { id: 'bloqueos', label: 'Bloqueos', icon: Ban },
  { id: 'clientes', label: 'Clientes', icon: Users },
  { id: 'reportes', label: 'Reportes', icon: BarChart3 },
  { id: 'configuracion', label: 'Configuración', icon: Settings }
]

function Contenido ({ usuario, onLogout }) {
  return (
    <>
      <div className='px-5 pt-6 pb-6'>
        <Logo />
      </div>

      <nav className='flex-1 px-3 space-y-1 overflow-y-auto'>
        {NAV.map(({ id, label, icon: Icon, activo }) => (
          activo
            ? (
              <div key={id} aria-current='page' className='flex items-center gap-3 px-3 py-2.5 rounded-lg bg-verde-600 text-white text-sm font-semibold'>
                <Icon className='w-[18px] h-[18px]' />
                {label}
              </div>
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
      </div>
    </>
  )
}

export default function AdminLayout ({ usuario, onLogout, children }) {
  const [abierto, setAbierto] = useState(false)
  const location = useLocation()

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
      <aside className='hidden md:flex md:flex-col w-60 shrink-0 bg-verde-900 h-screen sticky top-0'>
        <Contenido usuario={usuario} onLogout={onLogout} />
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
          className={`fixed top-0 left-0 z-50 h-full w-64 bg-verde-900 flex flex-col transform transition-transform ${abierto ? 'translate-x-0' : '-translate-x-full'}`}
        >
          <button onClick={() => setAbierto(false)} aria-label='Cerrar menú' className='absolute top-4 right-4 p-1 text-verde-200'>
            <X className='w-5 h-5' />
          </button>
          <Contenido usuario={usuario} onLogout={onLogout} />
        </aside>
      </div>

      <div className='flex-1 min-w-0'>
        <main className='p-4 md:p-7'>{children}</main>
      </div>
    </div>
  )
}
