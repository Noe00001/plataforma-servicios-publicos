import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { Navbar } from './Navbar.jsx';
import { Loader } from './Loader.jsx';

export function ProtectedRoute() {
  const { autenticado, cargandoSesion } = useAuth();

  if (cargandoSesion) {
    return (
      <div className="centered-screen">
        <Loader mensaje="Verificando sesión autenticada…" />
      </div>
    );
  }

  if (!autenticado) {
    return <Navigate to="/login" replace />;
  }

  return (
    <div className="app-shell">
      <Navbar />
      <main className="main-container">
        <Outlet />
      </main>
    </div>
  );
}
