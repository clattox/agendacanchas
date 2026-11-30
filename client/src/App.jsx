import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Reservar from './pages/public/Reservar'
import Login from './pages/admin/Login'
import Dashboard from './pages/admin/Dashboard'
import ProtectedRoute from './components/ProtectedRoute'

export default function App () {
  return (
    <BrowserRouter>
      <Routes>
        {/* Portal público — se accede como /:slug */}
        <Route path='/:slug' element={<Reservar />} />

        {/* Admin */}
        <Route path='/admin/login' element={<Login />} />
        <Route path='/admin' element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />

        {/* Raíz → redirige a login si no hay slug */}
        <Route path='/' element={<Navigate to='/admin/login' replace />} />
      </Routes>
    </BrowserRouter>
  )
}
