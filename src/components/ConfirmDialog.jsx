export function ConfirmDialog({
  abierto,
  titulo,
  mensaje,
  textoConfirmar = 'Confirmar',
  peligroso = false,
  onConfirmar,
  onCancelar
}) {
  if (!abierto) return null;

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true">
      <div className="modal-card">
        <h3>{titulo}</h3>
        <p className="muted-text">{mensaje}</p>
        <div className="modal-actions">
          <button type="button" className="btn btn-outline" onClick={onCancelar}>
            Cancelar
          </button>
          <button
            type="button"
            className={`btn ${peligroso ? 'btn-danger' : 'btn-primary'}`}
            onClick={onConfirmar}
          >
            {textoConfirmar}
          </button>
        </div>
      </div>
    </div>
  );
}
