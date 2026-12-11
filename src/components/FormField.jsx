export function FormField({ etiqueta, id, obligatorio = false, ayuda = null, children }) {
  return (
    <div className="form-field">
      <label htmlFor={id}>
        {etiqueta}
        {obligatorio && <span className="required-mark"> *</span>}
      </label>
      {children}
      {ayuda && <small className="field-help">{ayuda}</small>}
    </div>
  );
}
