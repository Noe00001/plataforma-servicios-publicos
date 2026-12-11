export function ClimaBadge({ clima, advertencia = null, compacto = false }) {
  if (!clima) return null;

  const tieneDatos =
    clima.temperatura_prom !== null && clima.temperatura_prom !== undefined ||
    clima.precipitacion_prom !== null && clima.precipitacion_prom !== undefined;

  if (compacto) {
    if (!tieneDatos) {
      return <span className="badge badge-neutral">Clima N/D</span>;
    }
    return (
      <span className="badge badge-climate">
        {clima.temperatura_prom !== null ? `${clima.temperatura_prom} °C` : '—'} ·{' '}
        {clima.precipitacion_prom !== null ? `${clima.precipitacion_prom} mm` : '—'}
      </span>
    );
  }

  return (
    <div className={`climate-card ${tieneDatos ? 'climate-ok' : 'climate-warn'}`}>
      <div className="climate-header">
        <strong>Contexto Meteorológico Open-Meteo {clima.ciudad ? `(${clima.ciudad})` : ''}</strong>
        <span className={`badge ${tieneDatos ? 'badge-success' : 'badge-warning'}`}>
          {tieneDatos ? 'Datos sincronizados' : 'API externa sin datos'}
        </span>
      </div>
      {tieneDatos ? (
        <div className="climate-metrics">
          <div>
            <span className="metric-label">Temperatura media</span>
            <strong className="metric-value">
              {clima.temperatura_prom !== null ? `${clima.temperatura_prom} °C` : 'N/D'}
            </strong>
          </div>
          <div>
            <span className="metric-label">Precipitación acumulada</span>
            <strong className="metric-value">
              {clima.precipitacion_prom !== null ? `${clima.precipitacion_prom} mm` : 'N/D'}
            </strong>
          </div>
        </div>
      ) : (
        <p className="muted-text">
          {advertencia ||
            'El consumo quedó guardado correctamente, pero los indicadores meteorológicos del periodo llegaron vacíos (null).'}
        </p>
      )}
    </div>
  );
}
