import { useState, useEffect, useMemo } from 'react'
import { Search } from 'lucide-react'
import api from '../../lib/api'
import { INPUT } from '../../lib/ui'
import WhatsAppLink from '../../components/WhatsAppLink'
import { parseFecha, DIAS_CORTO, MESES_CORTO } from '../../lib/fechas'

const fechaCorta = (iso) => {
  const d = parseFecha(String(iso).slice(0, 10))
  return `${DIAS_CORTO[d.getDay()]} ${d.getDate()} ${MESES_CORTO[d.getMonth()]} ${d.getFullYear()}`
}

export default function Clientes () {
  const [clientes, setClientes] = useState([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState(null)
  const [q, setQ] = useState('')

  useEffect(() => {
    api.get('/clientes')
      .then(r => setClientes(r.data))
      .catch(() => setError('No se pudieron cargar los clientes'))
      .finally(() => setCargando(false))
  }, [])

  const filtrados = useMemo(() => {
    const t = q.trim().toLowerCase()
    if (!t) return clientes
    const digitos = t.replace(/\D/g, '')
    return clientes.filter(c =>
      c.nombre.toLowerCase().includes(t) || (digitos && c.telefono.replace(/\D/g, '').includes(digitos))
    )
  }, [clientes, q])

  return (
    <>
      <div className='mb-5'>
        <h1 className='text-2xl font-extrabold text-gray-900'>Clientes</h1>
        <p className='text-sm text-gray-500'>
          {cargando ? 'Cargando…' : `${clientes.length} ${clientes.length === 1 ? 'cliente' : 'clientes'}`} · se arman a partir de las reservas, agrupadas por teléfono
        </p>
      </div>

      <div className='bg-white rounded-2xl shadow-sm p-4 mb-5'>
        <label htmlFor='c-q' className='text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1 block'>Buscar</label>
        <div className='relative max-w-md'>
          <Search className='w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2' />
          <input id='c-q' value={q} onChange={e => setQ(e.target.value)} placeholder='Nombre o teléfono' className={`${INPUT} pl-9`} />
        </div>
      </div>

      {error && <p role='alert' className='text-sm text-red-600 mb-3'>{error}</p>}

      {!cargando && filtrados.length === 0 && (
        <p className='bg-white rounded-2xl shadow-sm text-center py-10 text-gray-400 text-sm'>{clientes.length === 0 ? 'Aún no hay clientes' : 'Sin resultados'}</p>
      )}

      {/* Móvil: una tarjeta por cliente */}
      <ul className='md:hidden space-y-3'>
        {filtrados.map(c => (
          <li key={c.telefono} className='bg-white rounded-2xl shadow-sm p-4'>
            <div className='text-base font-bold text-gray-900'>{c.nombre}</div>
            {c.email && <div className='text-xs text-gray-400 break-all'>{c.email}</div>}
            <div className='mt-2 text-sm'>
              <WhatsAppLink tel={c.telefono} texto={`Hola ${c.nombre}, `} className='text-gray-700' />
            </div>
            <div className='mt-3 grid grid-cols-3 gap-2 text-center'>
              <div className='bg-gray-50 rounded-lg py-2'><div className='text-base font-bold text-gray-800'>{c.reservas}</div><div className='text-[11px] text-gray-500'>Reservas</div></div>
              <div className='bg-gray-50 rounded-lg py-2'><div className='text-base font-bold text-gray-800'>{c.canceladas}</div><div className='text-[11px] text-gray-500'>Canceladas</div></div>
              <div className='bg-gray-50 rounded-lg py-2'><div className='text-xs font-bold text-gray-800 pt-1'>{fechaCorta(c.ultimaReserva).replace(/ \d{4}$/, '')}</div><div className='text-[11px] text-gray-500'>Última</div></div>
            </div>
          </li>
        ))}
      </ul>

      <div className='hidden md:block bg-white rounded-2xl shadow-sm overflow-x-auto'>
        {filtrados.length > 0 && (
          <table className='w-full min-w-[640px]'>
            <thead>
              <tr className='border-b border-gray-100 text-left text-xs font-semibold text-gray-400 uppercase tracking-wide'>
                <th className='py-3 px-4'>Cliente</th>
                <th className='py-3 px-2'>Teléfono</th>
                <th className='py-3 px-2 text-right'>Reservas</th>
                <th className='py-3 px-2 text-right'>Canceladas</th>
                <th className='py-3 px-4'>Última reserva</th>
              </tr>
            </thead>
            <tbody>
              {filtrados.map(c => (
                <tr key={c.telefono} className='border-b border-gray-100 last:border-0'>
                  <td className='py-3 px-4'>
                    <div className='text-sm font-semibold text-gray-800'>{c.nombre}</div>
                    {c.email && <div className='text-xs text-gray-400'>{c.email}</div>}
                  </td>
                  <td className='py-3 px-2 text-sm whitespace-nowrap'>
                    <WhatsAppLink tel={c.telefono} texto={`Hola ${c.nombre}, `} className='text-gray-700' />
                  </td>
                  <td className='py-3 px-2 text-sm font-bold text-gray-800 text-right'>{c.reservas}</td>
                  <td className='py-3 px-2 text-sm text-gray-500 text-right'>{c.canceladas}</td>
                  <td className='py-3 px-4 text-sm text-gray-700 whitespace-nowrap'>{fechaCorta(c.ultimaReserva)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  )
}
