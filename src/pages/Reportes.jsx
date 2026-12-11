import { useEffect, useState } from 'react';
import { clientesApi } from '../api/clientesApi.js';
import { facturasApi } from '../api/facturasApi.js';
import { reportesApi } from '../api/reportesApi.js';
import { FormField } from '../components/FormField.jsx';
import { ErrorAlert } from '../components/ErrorAlert.jsx';
import { Loader } from '../components/Loader.jsx';
import { IaBadge } from '../components/IaBadge.jsx';

export function Reportes() {
  const [clientes, setClientes] = useState([]);
  const [facturas, setFacturas] = useState([]);
  const [clienteId, setClienteId] = useState('');
  const [facturaId, setFacturaId] = useState('');
  const [cargando, setCargando] = useState(true);
  const [descargandoTipo, setDescargandoTipo] = useState('');
  const [error, setError] = useState('');
  const [exito, setExito] = useState('');

  useEffect(() => {
    Promise.all([clientesApi.listar(), facturasApi.listarTodas()])
      .then(([clis, facs]) => {
        setClientes(clis);
        setFacturas(facs);
        if (clis[0]) setClienteId(String(clis[0].id));
        if (facs[0]) setFacturaId(String(facs[0].id));
      })
      .catch((err) => setError(err.message))
      .finally(() => setCargando(false));
  }, []);

  const ejecutarDescarga = async (tipo, accion) => {
    try {
      setDescargandoTipo(tipo);
      setError('');
      setExito('');
      const archivo = await accion();
      setExito(`Reporte descargado correctamente: ${archivo}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setDescargandoTipo('');
    }
  };

  if (cargando) return <Loader mensaje="Preparando catálogo de reportes PDF…" />;

  return (
    <div className="page-grid">
      <div className="page-header">
        <div>
          <h1>Centro de Reportes PDF e Inteligencia Artificial</h1>
          <p className="muted-text">
            Generación en tiempo real mediante <code>srv-reportes</code> (pdfkit en stream + Google Gemini) sin acceso directo a la base de datos.
          </p>
        </div>
      </div>

      <ErrorAlert mensaje={error} onCerrar={() => setError('')} />
      <ErrorAlert mensaje={exito} tipo="success" onCerrar={() => setExito('')} />

      <IaBadge descripcion="Los reportes de Historial de Consumos y PQRS consultan Google Gemini con datos reales y etiquetan sus textos como 'Sugerido por IA – requiere revisión humana'." />

      <div className="three-col-cards">
        <article className="card report-card">
          <span className="badge badge-neutral">Reporte 1 · pdfkit</span>
          <h2>Factura Individual</h2>
          <p className="muted-text">
            Incluye datos del suscriptor, medidor, periodo, liquidación tarifaria, estado de pago y variables climáticas del mes.
          </p>
          <FormField etiqueta="Seleccione factura" id="rep-fac">
            <select
              id="rep-fac"
              value={facturaId}
              onChange={(e) => setFacturaId(e.target.value)}
              disabled={facturas.length === 0}
            >
              {facturas.length === 0 ? (
                <option value="">Sin facturas disponibles</option>
              ) : (
                facturas.map((f) => (
                  <option key={f.id} value={f.id}>
                    Factura #{f.id} · {f.cliente_nombre} ({f.periodo} - {f.tipo_servicio})
                  </option>
                ))
              )}
            </select>
          </FormField>
          <button
            type="button"
            className="btn btn-primary"
            disabled={!facturaId || Boolean(descargandoTipo)}
            onClick={() =>
              ejecutarDescarga('factura', () => reportesApi.descargarFactura(facturaId))
            }
          >
            {descargandoTipo === 'factura' ? 'Generando PDF…' : 'Descargar Factura PDF'}
          </button>
        </article>

        <article className="card report-card">
          <span className="badge badge-ia">Reporte 2 · Open-Meteo + Gemini IA</span>
          <h2>Historial de Consumos por Cliente</h2>
          <p className="muted-text">
            Tabla histórica de lecturas cruzada con temperatura y precipitación + explicación de tendencia y recomendación de ahorro generada por IA.
          </p>
          <FormField etiqueta="Seleccione cliente" id="rep-cli">
            <select
              id="rep-cli"
              value={clienteId}
              onChange={(e) => setClienteId(e.target.value)}
              disabled={clientes.length === 0}
            >
              {clientes.length === 0 ? (
                <option value="">Sin clientes activos</option>
              ) : (
                clientes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nombre} ({c.ciudad})
                  </option>
                ))
              )}
            </select>
          </FormField>
          <button
            type="button"
            className="btn btn-primary"
            disabled={!clienteId || Boolean(descargandoTipo)}
            onClick={() =>
              ejecutarDescarga('consumos', () => reportesApi.descargarConsumosCliente(clienteId))
            }
          >
            {descargandoTipo === 'consumos'
              ? 'Analizando con IA y creando PDF…'
              : 'Descargar Historial + IA PDF'}
          </button>
        </article>

        <article className="card report-card">
          <span className="badge badge-ia">Reporte 3 · Atención + Gemini IA</span>
          <h2>Consolidado General de PQRS</h2>
          <p className="muted-text">
            Listado completo de solicitudes radicadas y borradores formales de respuesta sugeridos por IA para todas las PQRS abiertas (sin modificar su estado).
          </p>
          <div className="spacer-grow" />
          <button
            type="button"
            className="btn btn-primary"
            disabled={Boolean(descargandoTipo)}
            onClick={() => ejecutarDescarga('pqrs', () => reportesApi.descargarPqrs())}
          >
            {descargandoTipo === 'pqrs'
              ? 'Redactando borradores IA y PDF…'
              : 'Descargar Consolidado PQRS PDF'}
          </button>
        </article>
      </div>
    </div>
  );
}
