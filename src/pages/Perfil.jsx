import { useAuth } from '../context/AuthContext.jsx';
import { API_URLS } from '../api/httpClient.js';

export function Perfil() {
  const { perfil, recargarPerfil } = useAuth();

  return (
    <div className="page-grid">
      <div className="page-header">
        <div>
          <h1>Perfil del Funcionario Autenticado</h1>
          <p className="muted-text">
            Sesión validada mediante Google OAuth 2.0 y token JWT compartido entre los 3 microservicios.
          </p>
        </div>
        <button type="button" className="btn btn-outline" onClick={recargarPerfil}>
          Actualizar perfil
        </button>
      </div>

      <div className="two-col-layout">
        <section className="card profile-card">
          {perfil?.foto_url ? (
            <img
              src={perfil.foto_url}
              alt={perfil.nombre || perfil.correo}
              className="profile-avatar"
              referrerPolicy="no-referrer"
            />
          ) : (
            <div className="profile-avatar-fallback">
              {(perfil?.nombre || perfil?.correo || 'U').slice(0, 1).toUpperCase()}
            </div>
          )}
          <div>
            <h2>{perfil?.nombre || 'Funcionario'}</h2>
            <p className="muted-text">{perfil?.correo}</p>
            <span className="badge badge-success">ID de cuenta #{perfil?.id}</span>
          </div>
        </section>

        <section className="card">
          <h2>Endpoints Conectados</h2>
          <ul className="endpoint-list">
            <li>
              <strong>Autenticación (OAuth + JWT):</strong> <code>{API_URLS.auth}</code>
            </li>
            <li>
              <strong>Servicios Públicos + Open-Meteo:</strong> <code>{API_URLS.servicios}</code>
            </li>
            <li>
              <strong>Reportes PDF + Gemini IA:</strong> <code>{API_URLS.reportes}</code>
            </li>
          </ul>
          <p className="muted-text" style={{ marginTop: '0.75rem' }}>
            Modelo de acceso: toda cuenta autenticada actúa como funcionario autorizado y puede gestionar los múltiples clientes de la plataforma, registrando su identificador para auditoría.
          </p>
        </section>
      </div>
    </div>
  );
}
