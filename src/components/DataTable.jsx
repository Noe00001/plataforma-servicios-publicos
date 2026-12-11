export function DataTable({ columnas, filas, claveFila = 'id', textoVacio = 'No hay registros disponibles.' }) {
  if (!Array.isArray(filas) || filas.length === 0) {
    return <div className="empty-state">{textoVacio}</div>;
  }

  return (
    <div className="table-wrapper">
      <table className="data-table">
        <thead>
          <tr>
            {columnas.map((col) => (
              <th key={col.clave} style={col.alineacion ? { textAlign: col.alineacion } : undefined}>
                {col.titulo}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {filas.map((fila) => (
            <tr key={fila[claveFila]}>
              {columnas.map((col) => (
                <td key={col.clave} style={col.alineacion ? { textAlign: col.alineacion } : undefined}>
                  {col.render ? col.render(fila) : (fila[col.clave] ?? '—')}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
