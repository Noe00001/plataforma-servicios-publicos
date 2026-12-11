export function IaBadge({ descripcion }) {
  return (
    <div className="ia-badge-card">
      <span className="badge badge-ia">Sugerido por IA – requiere revisión humana</span>
      <p className="muted-text">
        {descripcion ||
          'Este reporte incluye análisis o borradores redactados por Google Gemini a partir de datos reales del sistema.'}
      </p>
    </div>
  );
}
