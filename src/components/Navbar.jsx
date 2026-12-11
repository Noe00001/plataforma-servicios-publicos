import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export function Navbar() {
  const { perfil, cerrarSesion, despertandoServidor } = useAuth();
  const navigate = useNavigate();

  const manejarSalir = () => {
    cerrarSesion();
    navigate('/login', { replace: true });
  };

  return (
    <>
      {despertandoServidor && (
        <div className="waking-banner" role="status">
          Despertando microservicio en la nube (Render)… la primera petición tras inactividad puede tardar cerca de 1 minuto.
        </div>
      )}
      <header className="navbar">
        <div className="navbar-inner">
          <div className="navbar-brand">
            <span className="brand-dot" />
            <div>
              <strong>Servicios Públicos</strong>
              <small>Plataforma Distribuida</small>
            </div>
          </div>

          <nav className="navbar-links">
            <NavLink to="/clientes">Clientes</NavLink>
            <NavLink to="/servicios">Servicios</NavLink>
            <NavLink to="/consumos">Consumos</NavLink>
            <NavLink to="/facturas">Facturas</NavLink>
            <NavLink to="/pqrs">PQRS</NavLink>
            <NavLink to="/reportes">Reportes PDF</NavLink>
            <NavLink to="/perfil">Perfil</NavLink>
          </nav>

          <div className="navbar-user">
            {perfil && (
              <span className="user-email" title={perfil.correo}>
                {perfil.nombre || perfil.correo}
              </span>
            )}
            <button type="button" className="btn btn-outline btn-sm" onClick={manejarSalir}>
              Cerrar sesión
            </button>
          </div>
        </div>
      </header>
    </>
  );
}
