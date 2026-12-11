import { useAuth } from '../context/AuthContext.jsx';

export function Loader({ mensaje = 'Cargando información…' }) {
  const { despertandoServidor } = useAuth();

  return (
    <div className="loader-box" role="status">
      <div className="spinner" />
      <div>
        <p className="loader-title">{mensaje}</p>
        {despertandoServidor && (
          <p className="loader-subtitle">
            Despertando servidor en Render… por favor espere unos segundos mientras inicia la instancia.
          </p>
        )}
      </div>
    </div>
  );
}
