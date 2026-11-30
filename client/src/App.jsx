import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Reservar from './pages/public/Reservar'
import Login from './pages/admin/Login'
import Dashboard from './pages/admin/Dashboard'
import Canchas from './pages/admin/Canchas'
import Horarios from './pages/admin/Horarios'
import Reservas from './pages/admin/Reservas'
import Bloqueos from './pages/admin/Bloqueos'
import Clientes from './pages/admin/Clientes'
import Reportes from './pages/admin/Reportes'
import Complejo from './pages/admin/Complejo'
import AdminLayout from './components/AdminLayout'
import ProtectedRoute from './components/ProtectedRoute'

export default function App () {
  return (
    <BrowserRouter>
      <Routes>
        {/* Portal público — se accede como /:slug */}
        <Route path='/:slug' element={<Reservar />} />

        {/* Admin */}
        <Route path='/admin/login' element={<Login />} />
        <Route element={<ProtectedRoute><AdminLayout /></ProtectedRoute>}>
          <Route path='/admin' element={<Dashboard />} />
          <Route path='/admin/canchas' element={<Canchas />} />
          <Route path='/admin/horarios' element={<Horarios />} />
          <Route path='/admin/reservas' element={<Reservas />} />
          <Route path='/admin/bloqueos' element={<Bloqueos />} />
          <Route path='/admin/clientes' element={<Clientes />} />
          <Route path='/admin/reportes' element={<Reportes />} />
          <Route path='/admin/complejo' element={<Complejo />} />
        </Route>

        {/* Raíz → redirige a login si no hay slug */}
        <Route path='/' element={<Navigate to='/admin/login' replace />} />
      </Routes>
    </BrowserRouter>
  )
}
