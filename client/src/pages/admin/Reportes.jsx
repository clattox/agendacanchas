import { useState, useEffect } from 'react'
import { CalendarDays, Clock, CircleCheck, CircleX, Wallet, Hourglass, TrendingUp } from 'lucide-react'
import api from '../../lib/api'
import { INPUT } from '../../lib/ui'
import { fechaLocal, parseFecha, sumarDias, DIAS_CORTO } from '../../lib/fechas'
import { clp } from '../../lib/pagos'

const ORDEN_DIAS = [1, 2, 3, 4, 5, 6, 0] // lunes a domingo

function rangoPreset (id) {
  const hoy = fechaLocal()
  const d = parseFecha(hoy)
  if (id === 'mes') return { desde: fechaLocal(new Date(d.getFullYear(), d.getMonth(), 1)), hasta: fechaLocal(new Date(d.getFullYear(), d.getMonth() + 1, 0)) }
  if (id === 'mes-ant') return { desde: fechaLocal(new Date(d.getFullYear(), d.getMonth() - 1, 1)), hasta: fechaLocal(new Date(d.getFullYear(), d.getMonth(), 0)) }
  if (id === 'prox') return { desde: hoy, hasta: sumarDias(hoy, 29) } // próximos 30 días
  return { desde: sumarDias(hoy, -29), hasta: hoy } // últimos 30 días
}

const PRESETS = [['mes', 'Este mes'], ['mes-ant', 'Mes anterior'], ['30', 'Últimos 30 días'], ['prox', 'Próximos 30 días']]

// Cada tipo de dato tiene su color (mismo sentido que en el calendario). Clases completas para que Tailwind las incluya.
const TONOS = {
  verde: { fuerte: 'bg-verde-600', suave: 'bg-verde-300', chip: 'bg-verde-100 text-verde-700', borde: 'border-verde-600', punto: 'bg-verde-600' },
  azul: { fuerte: 'bg-blue-600', suave: 'bg-blue-300', chip: 'bg-blue-100 text-blue-700', borde: 'border-blue-600', punto: 'bg-blue-600' },
  violeta: { fuerte: 'bg-violet-600', suave: 'bg-violet-300', chip: 'bg-violet-100 text-violet-700', borde: 'border-violet-600', punto: 'bg-violet-600' },
  naranja: { fuerte: 'bg-orange-500', suave: 'bg-orange-300', chip: 'bg-orange-100 text-orange-700', borde: 'border-orange-500', punto: 'bg-orange-500' },
  ambar: { fuerte: 'bg-amber-500', suave: 'bg-amber-300', chip: 'bg-amber-100 text-amber-800', borde: 'border-amber-500', punto: 'bg-amber-500' },
  rojo: { fuerte: 'bg-red-500', suave: 'bg-red-300', chip: 'bg-red-100 text-red-700', borde: 'border-red-500', punto: 'bg-red-500' },
  gris: { fuerte: 'bg-slate-600', suave: 'bg-slate-300', chip: 'bg-slate-100 text-slate-700', borde: 'border-slate-500', punto: 'bg-slate-500' }
}

function Tarjeta ({ titulo, valor, detalle, tono = 'verde', Icono }) {
  const t = TONOS[tono]
  return (
    <div className={`bg-white rounded-2xl shadow-sm p-4 border-l-4 ${t.borde}`}>
      <div className='flex items-center justify-between gap-2'>
        <p className='text-xs font-semibold text-gray-500 uppercase tracking-wide'>{titulo}</p>
        {Icono && (
          <span className={`w-7 h-7 shrink-0 rounded-lg flex items-center justify-center ${t.chip}`}>
            <Icono className='w-4 h-4' aria-hidden='true' />
          </span>
        )}
      </div>
      <p className='text-3xl font-extrabold text-gray-900 mt-1'>{valor}</p>
      {detalle && <p className='text-xs text-gray-500 mt-0.5'>{detalle}</p>}
    </div>
  )
}

// Título de sección con un punto del color de sus datos
function Titulo ({ tono, children, className = 'mb-1' }) {
  return (
    <h2 className={`text-sm font-bold text-gray-800 flex items-center gap-2 ${className}`}>
      <span className={`w-2.5 h-2.5 rounded-full ${TONOS[tono].punto}`} aria-hidden='true' />
      {children}
    </h2>
  )
}

// Barra horizontal con el valor visible (no depende solo del color). `destacar` = la barra más alta va en color fuerte.
function Barra ({ etiqueta, valor, max, texto, tono = 'verde', destacar = false }) {
  const t = TONOS[tono]
  const pct = max > 0 ? Math.max(valor > 0 ? 3 : 0, (valor / max) * 100) : 0
  return (
    <div className='flex items-center gap-3'>
      <span className='w-28 shrink-0 text-sm text-gray-700 truncate' title={etiqueta}>{etiqueta}</span>
      <div className='flex-1 h-5 bg-gray-100 rounded-md overflow-hidden'>
        <div className={`h-full rounded-md ${destacar ? t.fuerte : t.suave}`} style={{ width: `${pct}%` }} />
      </div>
      <span className='w-24 shrink-0 text-sm font-semibold text-gray-800 text-right whitespace-nowrap'>{texto ?? valor}</span>
    </div>
  )
}

export default function Reportes () {
  const [rango, setRango] = useState(() => rangoPreset('mes'))
  const [data, setData] = useState(null)
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    if (!rango.desde || !rango.hasta || rango.hasta < rango.desde) return
    let cancelado = false
    setCargando(true)
    setError(null)
    api.get('/reportes', { params: rango })
      .then(r => { if (!cancelado) setData(r.data) })
      .catch(err => { if (!cancelado) setError(err.response?.data?.error || 'No se pudo cargar el reporte') })
      .finally(() => { if (!cancelado) setCargando(false) })
    return () => { cancelado = true }
  }, [rango])

  const invalido = rango.hasta && rango.desde && rango.hasta < rango.desde
  const maxDia = data ? Math.max(0, ...data.porDiaSemana.map(d => d.reservas)) : 0
  const maxHora = data ? Math.max(0, ...data.porHora.map(h => h.reservas)) : 0
  const maxOcupacion = data ? Math.max(0, ...data.porCancha.map(c => c.ocupacion ?? 0)) : 0

  return (
    <>
      <div className='mb-5'>
        <h1 className='text-2xl font-extrabold text-gray-900'>Reportes</h1>
        <p className='text-sm text-gray-500'>Cómo se usan tus canchas en el período elegido. Se cuenta por el día de la reserva (cuándo se juega), no por cuándo se hizo.</p>
      </div>

      <div className='bg-white rounded-2xl shadow-sm p-4 mb-5 flex flex-wrap gap-3 items-end'>
        <div className='flex flex-wrap gap-2'>
          {PRESETS.map(([id, texto]) => (
            <button key={id} onClick={() => setRango(rangoPreset(id))} className='px-3 py-2 text-sm font-semibold text-verde-700 bg-verde-50 hover:bg-verde-100 rounded-lg transition-colors whitespace-nowrap'>
              {texto}
            </button>
          ))}
        </div>
        <div className='w-40'>
          <label htmlFor='r-desde' className='text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1 block'>Desde</label>
          <input id='r-desde' type='date' value={rango.desde} onChange={e => setRango(r => ({ ...r, desde: e.target.value }))} className={INPUT} />
        </div>
        <div className='w-40'>
          <label htmlFor='r-hasta' className='text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1 block'>Hasta</label>
          <input id='r-hasta' type='date' value={rango.hasta} min={rango.desde} onChange={e => setRango(r => ({ ...r, hasta: e.target.value }))} className={INPUT} />
        </div>
      </div>

      {invalido && <p role='alert' className='text-sm text-red-600 mb-3'>La fecha final no puede ser anterior a la inicial</p>}
      {error && <p role='alert' className='text-sm text-red-600 mb-3'>{error}</p>}

      {data && (
        <div className={`space-y-5 transition-opacity ${cargando ? 'opacity-60' : ''}`}>
          <div className='grid grid-cols-2 lg:grid-cols-4 gap-3'>
            <Tarjeta titulo='Reservas' valor={data.totales.reservas} detalle='sin contar canceladas' tono='verde' Icono={CalendarDays} />
            <Tarjeta titulo='Horas reservadas' valor={data.totales.horas} tono='violeta' Icono={Clock} />
            <Tarjeta titulo='Completadas' valor={data.totales.completada} detalle={`${data.totales.confirmada} confirmadas`} tono='azul' Icono={CircleCheck} />
            <Tarjeta titulo='Canceladas' valor={data.totales.cancelada} tono='rojo' Icono={CircleX} />
          </div>

          {data.ingresos && (
            <section className='bg-white rounded-2xl shadow-sm p-5'>
              <Titulo tono='verde'>Ingresos</Titulo>
              <p className='text-xs text-gray-500 mb-4'>
                Según los pagos que registras en Reservas, sobre reservas no canceladas. «Esperado» suma las tarifas; «por cobrar» es lo que aún no has registrado como pagado.
              </p>
              <div className='grid grid-cols-1 sm:grid-cols-3 gap-3'>
                <Tarjeta titulo='Cobrado' valor={clp(data.ingresos.cobrado)} tono='verde' Icono={Wallet} />
                <Tarjeta titulo='Por cobrar' valor={clp(data.ingresos.porCobrar)} tono='ambar' Icono={Hourglass} />
                <Tarjeta titulo='Esperado' valor={clp(data.ingresos.esperado)} tono='gris' Icono={TrendingUp} />
              </div>
              {data.ingresos.sinCosto > 0 && (
                <p className='text-xs text-gray-600 mt-3'>
                  {data.ingresos.sinCosto} {data.ingresos.sinCosto === 1 ? 'reserva sin costo' : 'reservas sin costo'} (cortesías o préstamos): no suman a lo esperado.
                </p>
              )}
              {data.ingresos.enCanceladas > 0 && (
                <p className='text-xs text-amber-800 bg-amber-50 rounded-lg px-3 py-2 mt-3'>
                  Hay {clp(data.ingresos.enCanceladas)} recibidos en reservas canceladas que no se cuentan arriba (decide si los devuelves o los retienes).
                </p>
              )}
              {data.porCancha.some(c => c.cobrado > 0) && (
                <div className='space-y-2.5 mt-4'>
                  {data.porCancha.filter(c => c.cobrado > 0).map(c => {
                    const maxCobrado = Math.max(...data.porCancha.map(x => x.cobrado))
                    return <Barra key={c.canchaId} etiqueta={c.nombre} valor={c.cobrado} max={maxCobrado} texto={clp(c.cobrado)} tono='verde' destacar={c.cobrado === maxCobrado} />
                  })}
                </div>
              )}
            </section>
          )}

          <section className='bg-white rounded-2xl shadow-sm p-5'>
            <Titulo tono='azul'>Ocupación por cancha</Titulo>
            <p className='text-xs text-gray-500 mb-4'>Horas reservadas sobre las horas de atención del período (no descuenta bloqueos).</p>
            {data.porCancha.length === 0 ? (
              <p className='text-sm text-gray-400'>Sin canchas</p>
            ) : (
              <div className='space-y-2.5'>
                {data.porCancha.map(c => (
                  <Barra key={c.canchaId} etiqueta={c.nombre} valor={c.ocupacion ?? 0} max={100} tono='azul'
                    destacar={(c.ocupacion ?? 0) > 0 && (c.ocupacion ?? 0) === maxOcupacion}
                    texto={c.ocupacion == null ? `${c.reservas} res.` : `${c.ocupacion}% · ${c.reservas}`} />
                ))}
              </div>
            )}
          </section>

          <div className='grid lg:grid-cols-2 gap-5'>
            <section className='bg-white rounded-2xl shadow-sm p-5'>
              <Titulo tono='violeta' className='mb-4'>Reservas por día de la semana</Titulo>
              <div className='space-y-2.5'>
                {ORDEN_DIAS.map(d => {
                  const x = data.porDiaSemana.find(y => y.diaSemana === d)
                  return <Barra key={d} etiqueta={DIAS_CORTO[d]} valor={x?.reservas || 0} max={maxDia} tono='violeta' destacar={maxDia > 0 && (x?.reservas || 0) === maxDia} />
                })}
              </div>
            </section>
            <section className='bg-white rounded-2xl shadow-sm p-5'>
              <Titulo tono='naranja' className='mb-4'>Horarios más pedidos</Titulo>
              {data.porHora.length === 0 ? (
                <p className='text-sm text-gray-400'>Sin reservas en el período</p>
              ) : (
                <div className='space-y-2.5'>
                  {data.porHora.map(h => <Barra key={h.hora} etiqueta={h.hora} valor={h.reservas} max={maxHora} tono='naranja' destacar={maxHora > 0 && h.reservas === maxHora} />)}
                </div>
              )}
            </section>
          </div>
        </div>
      )}
    </>
  )
}
