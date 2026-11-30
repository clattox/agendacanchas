import { useState, useEffect } from 'react'
import api from '../../lib/api'
import { INPUT } from '../../lib/ui'

// Lunes..Domingo → diaSemana del backend (0 = domingo)
const DIAS = [
  { n: 1, nombre: 'Lunes' }, { n: 2, nombre: 'Martes' }, { n: 3, nombre: 'Miércoles' },
  { n: 4, nombre: 'Jueves' }, { n: 5, nombre: 'Viernes' }, { n: 6, nombre: 'Sábado' }, { n: 0, nombre: 'Domingo' }
]
const POR_DEFECTO = { abierto: false, ini: 9, fin: 22 }

const aNum = (hhmm) => parseInt(String(hhmm).slice(0, 2), 10)
const aHora = (n) => `${String(n).padStart(2, '0')}:00`
const rango = (desde, hasta) => Array.from({ length: hasta - desde + 1 }, (_, i) => desde + i)

function desdeServidor (lista) {
  const out = {}
  let multiples = false
  DIAS.forEach(({ n }) => {
    const filas = (lista || []).filter(h => h.diaSemana === n)
    if (filas.length === 0) { out[n] = { ...POR_DEFECTO }; return }
    if (filas.length > 1) multiples = true
    const activas = filas.filter(h => h.activo)
    const base = activas.length ? activas : filas
    out[n] = {
      abierto: activas.length > 0,
      ini: Math.min(...base.map(h => aNum(h.horaInicio))),
      fin: Math.max(...base.map(h => aNum(h.horaFin)))
    }
  })
  return { estado: out, multiples }
}

export default function Horarios () {
  const [orig, setOrig] = useState(null)
  const [estado, setEstado] = useState(null)
  const [multiples, setMultiples] = useState(false)
  const [cargando, setCargando] = useState(true)
  const [errorCarga, setErrorCarga] = useState(null)
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState(null)
  const [ok, setOk] = useState(false)

  const aplicar = (lista) => {
    const { estado: e, multiples: m } = desdeServidor(lista)
    setOrig(e)
    setEstado(JSON.parse(JSON.stringify(e)))
    setMultiples(m)
  }

  useEffect(() => {
    api.get('/horarios')
      .then(r => aplicar(r.data))
      .catch(() => setErrorCarga('No se pudieron cargar los horarios'))
      .finally(() => setCargando(false))
  }, [])

  const cambiar = (n, campo, valor) => {
    setOk(false)
    setEstado(s => ({ ...s, [n]: { ...s[n], [campo]: valor } }))
  }

  const copiarLunes = () => {
    setOk(false)
    setEstado(s => {
      const lun = s[1]
      const nuevo = { ...s }
      DIAS.forEach(({ n }) => { if (n !== 1) nuevo[n] = { ...lun } })
      return nuevo
    })
  }

  const invalido = (d) => d.abierto && d.fin <= d.ini
  const hayInvalidos = estado && DIAS.some(({ n }) => invalido(estado[n]))
  const sucio = estado && orig && JSON.stringify(estado) !== JSON.stringify(orig)

  const guardar = async () => {
    setGuardando(true)
    setError(null)
    setOk(false)
    try {
      const horarios = DIAS.map(({ n }) => ({
        diaSemana: n,
        horaInicio: aHora(estado[n].ini),
        horaFin: aHora(estado[n].fin),
        activo: estado[n].abierto
      }))
      const r = await api.post('/horarios', { horarios })
      aplicar(Array.isArray(r.data) ? r.data : horarios)
      setOk(true)
    } catch (err) {
      setError(err.response?.data?.error || 'No se pudieron guardar los horarios')
    } finally {
      setGuardando(false)
    }
  }

  return (
    <>
      <div className='flex flex-wrap gap-3 items-center justify-between mb-5'>
        <div>
          <h1 className='text-2xl font-extrabold text-gray-900'>Horarios de atención</h1>
          <p className='text-sm text-gray-500'>Define qué días abre el complejo y entre qué horas se pueden reservar bloques de 1 hora.</p>
        </div>
        <div className='flex flex-wrap gap-2'>
          <button
            onClick={copiarLunes}
            disabled={!estado}
            className='px-4 py-2.5 text-sm font-semibold text-gray-700 bg-white hover:bg-gray-50 border border-gray-200 rounded-xl transition-colors whitespace-nowrap disabled:opacity-50'
          >
            Copiar lunes a todos
          </button>
          <button
            onClick={guardar}
            disabled={!sucio || hayInvalidos || guardando}
            className='px-5 py-2.5 text-sm font-bold text-white bg-verde-700 hover:bg-verde-800 disabled:bg-gray-200 disabled:text-gray-400 rounded-xl transition-colors whitespace-nowrap'
          >
            {guardando ? 'Guardando…' : 'Guardar cambios'}
          </button>
        </div>
      </div>

      {cargando && <p className='text-sm text-gray-400'>Cargando…</p>}
      {errorCarga && <p role='alert' className='text-sm text-red-600'>{errorCarga}</p>}

      {multiples && (
        <p role='status' className='text-sm bg-amber-50 text-amber-800 border border-amber-200 rounded-xl px-4 py-3 mb-4'>
          Algunos días tenían más de un tramo horario. Aquí se muestran como un solo rango (de la primera a la última hora);
          al guardar se reemplazarán por ese rango.
        </p>
      )}

      {estado && (
        <ul className='bg-white rounded-2xl shadow-sm divide-y divide-gray-100'>
          {DIAS.map(({ n, nombre }) => {
            const d = estado[n]
            const malo = invalido(d)
            const bloques = d.fin - d.ini
            return (
              <li key={n} className='flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3.5'>
                <div className='flex items-center gap-3 w-40'>
                  <button
                    role='switch'
                    aria-checked={d.abierto}
                    aria-label={`${nombre}: ${d.abierto ? 'abierto' : 'cerrado'}`}
                    onClick={() => cambiar(n, 'abierto', !d.abierto)}
                    className={`relative w-11 h-6 rounded-full before:absolute before:-inset-2 before:content-[''] transition-colors shrink-0 ${d.abierto ? 'bg-verde-600' : 'bg-gray-300'}`}
                  >
                    <span className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${d.abierto ? 'translate-x-5' : ''}`} />
                  </button>
                  <span className={`text-sm font-bold ${d.abierto ? 'text-gray-900' : 'text-gray-400'}`}>{nombre}</span>
                </div>

                {d.abierto ? (
                  <div className='flex flex-wrap items-center gap-2'>
                    <label className='sr-only' htmlFor={`ini-${n}`}>{nombre}: desde</label>
                    <select id={`ini-${n}`} value={d.ini} onChange={e => cambiar(n, 'ini', Number(e.target.value))} className={`${INPUT} !w-24`}>
                      {rango(0, 23).map(h => <option key={h} value={h}>{aHora(h)}</option>)}
                    </select>
                    <span className='text-sm text-gray-500'>a</span>
                    <label className='sr-only' htmlFor={`fin-${n}`}>{nombre}: hasta</label>
                    <select id={`fin-${n}`} value={d.fin} onChange={e => cambiar(n, 'fin', Number(e.target.value))} className={`${INPUT} !w-24`}>
                      {rango(1, 24).map(h => <option key={h} value={h}>{aHora(h)}</option>)}
                    </select>
                    {malo
                      ? <span role='alert' className='text-sm text-red-600'>La hora de cierre debe ser posterior a la de apertura</span>
                      : <span className='text-sm text-gray-500 whitespace-nowrap'>{bloques} {bloques === 1 ? 'bloque' : 'bloques'} de 1 hora</span>}
                  </div>
                ) : (
                  <span className='text-sm text-gray-400'>Cerrado</span>
                )}
              </li>
            )
          })}
        </ul>
      )}

      {error && <p role='alert' className='text-sm text-red-600 mt-3'>{error}</p>}
      {ok && <p role='status' className='text-sm text-verde-700 font-semibold mt-3'>Horarios guardados.</p>}

      <p className='text-xs text-gray-500 mt-5'>
        Los cambios se aplican de inmediato en el portal de reservas. Las reservas ya existentes no se modifican.
      </p>
    </>
  )
}
