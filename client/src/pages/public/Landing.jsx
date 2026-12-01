import { Link } from 'react-router-dom'
import {
  CalendarDays, Clock, Smartphone, Users, BarChart3, Wallet, Mail, MessageCircle,
  Ban, CircleCheck, ArrowRight, Link2, Building2, LogIn
} from 'lucide-react'
import Logo, { LogoMark } from '../../components/Logo'
import { MARCA, WS_CONTACTO, MAIL_CONTACTO } from '../../lib/marca'

const FUNCIONES = [
  [CalendarDays, 'Calendario semanal', 'Ve de un vistazo qué cancha está ocupada, libre o bloqueada, día por día y con el resumen de la semana.'],
  [Link2, 'Portal de reservas propio', 'Tus clientes reservan solos desde un enlace con el nombre de tu complejo, a cualquier hora.'],
  [Smartphone, 'Pensado para el celular', 'El panel se usa cómodo desde el teléfono, que es donde se mueve el día a día de un complejo.'],
  [Clock, 'Horarios y bloqueos', 'Define cuándo abres, cuánto dura cada bloque y bloquea canchas o días por mantención o torneos.'],
  [Wallet, 'Tarifas y pagos', 'Tarifa por cancha, seña o pago completo, y opción de "sin costo" para instituciones. Los pagos los registras tú: no cobramos en línea.'],
  [Users, 'Clientes y reportes', 'Historial de quién reserva y cuánto, con reportes para saber qué canchas y horarios se llenan más.']
]

const PASOS = [
  ['1', 'Configuras tu complejo', 'Cargas tus canchas, horarios y tarifas. Queda listo tu enlace de reservas.'],
  ['2', 'Tus clientes reservan', 'Eligen fecha, cancha y horario libre. Sin llamadas ni mensajes de ida y vuelta.'],
  ['3', 'Tú gestionas desde el panel', 'Ves cada reserva en el calendario, registras el pago y avisas por WhatsApp si hace falta.']
]

const INCLUYE = [
  'Varias canchas por complejo, de fútbol, futbolito, pádel u otros deportes',
  'Confirmación por correo al cliente y aviso al complejo',
  'Botón de WhatsApp para hablar con el cliente',
  'Reservas creadas por ti desde el panel, para las que llegan por teléfono',
  'Cada complejo ve solo sus propios datos'
]

// Cancha vista desde arriba, como adorno de fondo
function CampoDecor () {
  return (
    <svg
      viewBox='0 0 800 520'
      fill='none'
      stroke='white'
      strokeWidth='2'
      className='absolute -right-24 -bottom-16 w-[48rem] max-w-none opacity-[0.07] pointer-events-none'
      aria-hidden='true'
    >
      <rect x='10' y='10' width='780' height='500' rx='14' />
      <line x1='400' y1='10' x2='400' y2='510' />
      <circle cx='400' cy='260' r='80' />
      <rect x='10' y='150' width='120' height='220' />
      <rect x='670' y='150' width='120' height='220' />
    </svg>
  )
}

// Maqueta del calendario con datos de ejemplo (no es información real)
function MaquetaCalendario () {
  const canchas = ['Cancha 1', 'Cancha 2', 'Cancha 3']
  const horas = ['18:00', '19:00', '20:00', '21:00']
  const celdas = {
    '18:00': [['ok', 'Los Cóndores'], null, ['ok', 'Mario P.']],
    '19:00': [['ok', 'Tigres FC'], ['ok', 'Ana L.'], null],
    '20:00': [['ok', 'Liga Amigos'], ['bloq', 'Mantención'], ['ok', 'Pádel Duo']],
    '21:00': [null, ['ok', 'Cecilia R.'], ['ok', 'Los Chicos']]
  }
  return (
    <div className='bg-white text-gray-800 rounded-2xl shadow-2xl p-4 sm:p-5 w-full max-w-md mx-auto lg:max-w-none'>
      <div className='flex items-center justify-between gap-2 mb-3'>
        <div className='flex items-center gap-2 min-w-0'>
          <span className='w-8 h-8 rounded-lg bg-verde-100 text-verde-700 flex items-center justify-center shrink-0'>
            <CalendarDays className='w-4 h-4' aria-hidden='true' />
          </span>
          <div className='min-w-0'>
            <p className='text-sm font-bold text-gray-900 leading-tight'>Calendario de reservas</p>
            <p className='text-xs text-gray-500 leading-tight'>Ejemplo ilustrativo</p>
          </div>
        </div>
        <span className='text-[11px] font-semibold bg-verde-600 text-white px-2.5 py-1 rounded-full whitespace-nowrap'>+ Agregar</span>
      </div>
      <div className='overflow-x-auto'>
        <div className='min-w-[19rem] grid grid-cols-[3rem_repeat(3,minmax(0,1fr))] gap-1.5 text-[11px]'>
          <span />
          {canchas.map(c => (
            <span key={c} className='text-center font-semibold text-verde-800 bg-verde-50 rounded-md py-1.5 truncate'>{c}</span>
          ))}
          {horas.map(h => (
            <div key={h} className='contents'>
              <span className='text-gray-500 font-medium pt-2'>{h}</span>
              {celdas[h].map((c, i) => c
                ? c[0] === 'ok'
                  ? <span key={i} className='border-l-4 border-verde-600 bg-verde-50 text-verde-900 rounded-md px-1.5 py-2 font-semibold truncate'>{c[1]}</span>
                  : <span key={i} className='bg-red-50 text-red-700 rounded-md px-1.5 py-2 font-semibold truncate inline-flex items-center gap-1'><Ban className='w-3 h-3 shrink-0' aria-hidden='true' />{c[1]}</span>
                : <span key={i} className='border border-dashed border-gray-200 rounded-md py-2' />
              )}
            </div>
          ))}
        </div>
      </div>
      <div className='flex flex-wrap gap-x-4 gap-y-1 mt-3 text-[11px] text-gray-500'>
        <span className='inline-flex items-center gap-1.5'><span className='w-2.5 h-2.5 rounded-sm bg-verde-600' />Reservada</span>
        <span className='inline-flex items-center gap-1.5'><span className='w-2.5 h-2.5 rounded-sm bg-red-400' />Bloqueada</span>
        <span className='inline-flex items-center gap-1.5'><span className='w-2.5 h-2.5 rounded-sm border border-dashed border-gray-400' />Libre</span>
      </div>
    </div>
  )
}

export default function Landing () {
  return (
    <div className='min-h-screen bg-verde-950 text-white'>
      {/* Encabezado */}
      <header className='sticky top-0 z-30 bg-verde-950/90 backdrop-blur border-b border-white/10'>
        <div className='max-w-6xl mx-auto px-4 md:px-7 py-3 flex flex-wrap gap-3 items-center justify-between'>
          <Link to='/' aria-label={MARCA.nombre}><Logo /></Link>
          <nav className='flex items-center gap-2 sm:gap-4'>
            <a href='#funciones' className='hidden sm:inline text-sm text-verde-100 hover:text-white whitespace-nowrap'>Qué incluye</a>
            <a href='#como-funciona' className='hidden sm:inline text-sm text-verde-100 hover:text-white whitespace-nowrap'>Cómo funciona</a>
            <Link
              to='/admin/login'
              className='inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full ring-1 ring-white/30 hover:bg-white/10 text-sm font-semibold whitespace-nowrap transition-colors'
            >
              <LogIn className='w-4 h-4' aria-hidden='true' />Ingresar
            </Link>
          </nav>
        </div>
      </header>

      {/* Hero */}
      <section className='relative overflow-hidden bg-gradient-to-br from-verde-950 via-verde-900 to-verde-800'>
        <CampoDecor />
        <div className='relative max-w-6xl mx-auto px-4 md:px-7 py-12 md:py-20 grid lg:grid-cols-2 gap-10 lg:gap-14 items-center'>
          <div className='text-center lg:text-left'>
            <span className='inline-flex items-center gap-1.5 bg-white/10 ring-1 ring-white/20 text-verde-100 text-xs font-semibold px-3 py-1 rounded-full mb-5'>
              <LogoMark className='w-5 h-4 text-verde-400' />
              Para complejos de canchas deportivas
            </span>
            <h1 className='text-4xl sm:text-5xl font-extrabold leading-tight tracking-tight'>
              Tu complejo, con las<br />
              reservas siempre <span className='text-verde-400'>listas</span>
            </h1>
            <svg viewBox='0 0 200 12' className='w-44 mt-2 mx-auto lg:mx-0' fill='none' aria-hidden='true'>
              <path d='M2 8 C 40 2, 120 2, 198 7' stroke='#4ade80' strokeWidth='4' strokeLinecap='round' />
            </svg>
            <p className='mt-6 text-lg text-verde-100/90 max-w-xl mx-auto lg:mx-0'>
              {MARCA.nombre} reemplaza la libreta y los mensajes por un calendario claro y un portal donde tus clientes reservan solos.
            </p>
            <div className='mt-8 flex flex-wrap gap-3 justify-center lg:justify-start'>
              <a
                href={WS_CONTACTO}
                target='_blank'
                rel='noopener noreferrer'
                className='inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-verde-500 hover:bg-verde-400 text-verde-950 font-bold shadow-lg transition-colors whitespace-nowrap'
              >
                <MessageCircle className='w-5 h-5' aria-hidden='true' />Quiero probarlo
              </a>
              <Link
                to={`/${MARCA.demoSlug}`}
                className='inline-flex items-center gap-2 px-6 py-3.5 rounded-full ring-1 ring-white/40 hover:bg-white/10 font-semibold transition-colors whitespace-nowrap'
              >
                Ver portal de ejemplo<ArrowRight className='w-4 h-4' aria-hidden='true' />
              </Link>
            </div>
          </div>
          <MaquetaCalendario />
        </div>
      </section>

      {/* Funciones */}
      <section id='funciones' className='bg-[#F0F4F0] text-gray-800 scroll-mt-16'>
        <div className='max-w-6xl mx-auto px-4 md:px-7 py-14 md:py-20'>
          <div className='text-center max-w-2xl mx-auto mb-10'>
            <h2 className='text-3xl md:text-4xl font-extrabold text-verde-900 tracking-tight'>Lo que necesita un complejo, y nada más</h2>
            <p className='mt-3 text-gray-600'>Simple de usar para quien atiende la cancha y simple de reservar para quien juega.</p>
          </div>
          <div className='grid sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-5'>
            {FUNCIONES.map(([Icono, titulo, texto]) => (
              <article key={titulo} className='bg-white rounded-2xl p-5 shadow-sm ring-1 ring-black/5'>
                <span className='w-11 h-11 rounded-xl bg-verde-100 text-verde-700 flex items-center justify-center mb-4'>
                  <Icono className='w-5 h-5' aria-hidden='true' />
                </span>
                <h3 className='font-bold text-gray-900'>{titulo}</h3>
                <p className='mt-1.5 text-sm text-gray-600 leading-relaxed'>{texto}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Cómo funciona */}
      <section id='como-funciona' className='bg-white text-gray-800 scroll-mt-16'>
        <div className='max-w-6xl mx-auto px-4 md:px-7 py-14 md:py-20'>
          <h2 className='text-3xl md:text-4xl font-extrabold text-verde-900 tracking-tight text-center mb-10'>Cómo funciona</h2>
          <ol className='grid md:grid-cols-3 gap-6 md:gap-8'>
            {PASOS.map(([n, titulo, texto]) => (
              <li key={n} className='text-center md:text-left'>
                <span className='inline-flex w-12 h-12 rounded-full bg-verde-600 text-white text-xl font-extrabold items-center justify-center mb-4'>{n}</span>
                <h3 className='font-bold text-lg text-gray-900'>{titulo}</h3>
                <p className='mt-1.5 text-gray-600'>{texto}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Incluye */}
      <section className='bg-[#F0F4F0] text-gray-800'>
        <div className='max-w-6xl mx-auto px-4 md:px-7 py-14 md:py-20 grid lg:grid-cols-2 gap-8 lg:gap-14 items-center'>
          <div>
            <span className='inline-flex w-11 h-11 rounded-xl bg-verde-600 text-white items-center justify-center mb-4'>
              <Building2 className='w-5 h-5' aria-hidden='true' />
            </span>
            <h2 className='text-3xl font-extrabold text-verde-900 tracking-tight'>Un panel para cada complejo</h2>
            <p className='mt-3 text-gray-600'>
              Cada complejo tiene su propio panel y su propio enlace de reservas, con su logo, su dirección y su WhatsApp. Lo que ve un complejo nunca lo ve otro.
            </p>
          </div>
          <ul className='bg-white rounded-2xl p-5 sm:p-6 shadow-sm ring-1 ring-black/5 space-y-3.5'>
            {INCLUYE.map(t => (
              <li key={t} className='flex gap-3 text-sm sm:text-base text-gray-700'>
                <CircleCheck className='w-5 h-5 text-verde-600 shrink-0 mt-0.5' aria-hidden='true' />
                <span>{t}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* CTA final */}
      <section className='relative overflow-hidden bg-gradient-to-br from-verde-900 to-verde-950'>
        <div className='relative max-w-3xl mx-auto px-4 md:px-7 py-14 md:py-20 text-center'>
          <h2 className='text-3xl md:text-4xl font-extrabold tracking-tight'>¿Quieres verlo funcionando en tu complejo?</h2>
          <p className='mt-3 text-verde-100/90'>Escríbenos y te mostramos {MARCA.nombre} con tus canchas y horarios.</p>
          <div className='mt-8 flex flex-wrap gap-3 justify-center'>
            <a
              href={WS_CONTACTO}
              target='_blank'
              rel='noopener noreferrer'
              className='inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-[#25D366] hover:bg-[#1ebe5b] text-white font-bold shadow-lg transition-colors whitespace-nowrap'
            >
              <MessageCircle className='w-5 h-5' aria-hidden='true' />Escríbenos por WhatsApp
            </a>
            <a
              href={MAIL_CONTACTO}
              className='inline-flex items-center gap-2 px-6 py-3.5 rounded-full ring-1 ring-white/40 hover:bg-white/10 font-semibold transition-colors whitespace-nowrap'
            >
              <Mail className='w-5 h-5' aria-hidden='true' />Enviar un correo
            </a>
          </div>
        </div>
      </section>

      {/* Pie */}
      <footer className='bg-verde-950 border-t border-white/10'>
        <div className='max-w-6xl mx-auto px-4 md:px-7 py-6 flex flex-wrap gap-3 items-center justify-between text-xs text-verde-200/70'>
          <span>{MARCA.nombre} © {new Date().getFullYear()}</span>
          <span className='flex flex-wrap gap-x-4 gap-y-1 items-center'>
            <Link to='/admin/login' className='hover:text-white whitespace-nowrap'>Acceso complejos</Link>
            <span>
              Desarrollado por{' '}
              <a href='https://claunet.cl' target='_blank' rel='noopener noreferrer' className='hover:text-white underline underline-offset-2'>ClauNet</a>
            </span>
          </span>
        </div>
      </footer>
    </div>
  )
}
