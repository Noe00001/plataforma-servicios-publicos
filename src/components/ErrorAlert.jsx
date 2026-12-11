export function ErrorAlert({ mensaje, tipo = 'error', onCerrar }) {
  if (!mensaje) return null;

  return (
    <div className={`alert alert-${tipo}`} role="alert">
      <span>{mensaje}</span>
      {onCerrar && (
        <button type="button" className="alert-close" onClick={onCerrar} aria-label="Cerrar alerta">
          ×
        </button>
      )}
    </div>
  );
}
