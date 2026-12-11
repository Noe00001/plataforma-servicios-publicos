import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext.jsx';
import { ProtectedRoute } from './components/ProtectedRoute.jsx';
import { Login } from './pages/Login.jsx';
import { AuthCallback } from './pages/AuthCallback.jsx';
import { Clientes } from './pages/Clientes.jsx';
import { ClienteDetalle } from './pages/ClienteDetalle.jsx';
import { Servicios } from './pages/Servicios.jsx';
import { Consumos } from './pages/Consumos.jsx';
import { Facturas } from './pages/Facturas.jsx';
import { Pqrs } from './pages/Pqrs.jsx';
import { Reportes } from './pages/Reportes.jsx';
import { Perfil } from './pages/Perfil.jsx';

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/auth/callback" element={<AuthCallback />} />

          <Route element={<ProtectedRoute />}>
            <Route path="/" element={<Navigate to="/clientes" replace />} />
            <Route path="/clientes" element={<Clientes />} />
            <Route path="/clientes/:id" element={<ClienteDetalle />} />
            <Route path="/servicios" element={<Servicios />} />
            <Route path="/consumos" element={<Consumos />} />
            <Route path="/facturas" element={<Facturas />} />
            <Route path="/pqrs" element={<Pqrs />} />
            <Route path="/reportes" element={<Reportes />} />
            <Route path="/perfil" element={<Perfil />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
