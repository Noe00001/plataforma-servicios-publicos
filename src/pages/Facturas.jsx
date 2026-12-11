import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { clientesApi } from '../api/clientesApi.js';
import { consumosApi } from '../api/consumosApi.js';
import { facturasApi } from '../api/facturasApi.js';
import { reportesApi } from '../api/reportesApi.js';
import { DataTable } from '../components/DataTable.jsx';
import { FormField } from '../components/FormField.jsx';
import { ErrorAlert } from '../components/ErrorAlert.jsx';
import { Loader } from '../components/Loader.jsx';

function monedaCOP(valor) {
  return new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP'
  }).format(Number(valor || 0));
}

export function Facturas() {
  const [searchParams] = useSearchParams();
  const clienteInicial = searchParams.get('clienteId') || '';

  const [clientes, setClientes] = useState([]);
  const [clienteId, setClienteId] = useState(clienteInicial);
  const [facturas, setFacturas] = useState([]);
  const [consumosSinFactura, setConsumosSinFactura] = useState([]);
  const [consumoSeleccionado, setConsumoSeleccionado] = useState('');
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [exito, setExito] = useState('');

  useEffect(() => {
    clientesApi
      .listar()
      .then((lista) => {
        setClientes(lista);
        if (!clienteId && lista.length > 0) {
          setClienteId(String(lista[0].id));
        }
      })
      .catch((err) => setError(err.message))
      .finally(() => setCargando(false));
  }, []);

  const cargarDatosCliente = async (idCliente) => {
    if (!idCliente) return;
    try {
      setCargando(true);
      setError('');
      const [listaFacturas, historial] = await Promise.all([
        facturasApi.listarPorCliente(idCliente),
        consumosApi.obtenerHistorialCliente(idCliente)
      ]);
      setFacturas(listaFacturas);
      const pendientesFacturar = (historial.consumos || []).filter((c) => !c.factura_id);
      setConsumosSinFactura(pendientesFacturar);
      setConsumoSeleccionado(pendientesFacturar[0] ? String(pendientesFacturar[0].id) : '');
    } catch (err) {
      setError(err.message);
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    if (clienteId) {
      cargarDatosCliente(clienteId);
    }
  }, [clienteId]);

  const manejarGenerar = async (e) => {
    e.preventDefault();
    if (!consumoSeleccionado) {
      setError('Seleccione un consumo pendiente de facturar.');
      return;
    }
    try {
      setError('');
      setExito('');
      const nueva = await facturasApi.generar(consumoSeleccionado);
      setExito(
        `Factura #${nueva.id} liquidada en servidor por ${monedaCOP(nueva.valor_total)} (Patrón Strategy).`
      );
      await cargarDatosCliente(clienteId);
    } catch (err) {
      setError(err.message);
    }
  };

  const manejarPagar = async (idFactura) => {
    try {
      setError('');
      setExito('');
      await facturasApi.pagar(idFactura);
      setExito(`Factura #${idFactura} registrada como pagada.`);
      await cargarDatosCliente(clienteId);
    } catch (err) {
      setError(err.message);
    }
  };

  const manejarDescargarPdf = async (idFactura) => {
    try {
      setError('');
      await reportesApi.descargarFactura(idFactura);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="page-grid">
      <div className="page-header">
        <div>
          <h1>Facturación Regulatoria</h1>
          <p className="muted-text">
            Las facturas son documentos contables inmutables: el valor total siempre es calculado en el backend mediante Strategy según el tipo de servicio.
          </p>
        </div>
      </div>

      <ErrorAlert mensaje={error} onCerrar={() => setError('')} />
      <ErrorAlert mensaje={exito} tipo="success" onCerrar={() => setExito('')} />

      <div className="two-col-layout">
        <section className="card">
          <h2>Liquidar Nueva Factura</h2>
          <form onSubmit={manejarGenerar} className="stack-form">
            <FormField etiqueta="Cliente" id="fac-cli" obligatorio>
              <select
                id="fac-cli"
                value={clienteId}
                onChange={(e) => setClienteId(e.target.value)}
              >
                {clientes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nombre} ({c.ciudad})
                  </option>
                ))}
              </select>
            </FormField>

            <FormField
              etiqueta="Consumo pendiente por facturar"
              id="fac-con"
              obligatorio
              ayuda="Solo se envía consumoId; el servidor calcula tarifa, cargo fijo y recargos."
            >
              <select
                id="fac-con"
                value={consumoSeleccionado}
                onChange={(e) => setConsumoSeleccionado(e.target.value)}
                disabled={consumosSinFactura.length === 0}
              >
                {consumosSinFactura.length === 0 ? (
                  <option value="">No hay consumos pendientes por facturar</option>
                ) : (
                  consumosSinFactura.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.periodo} · {c.tipo_servicio} ({c.lectura} {c.unidad})
                    </option>
                  ))
                )}
              </select>
            </FormField>

            <button
              type="submit"
              className="btn btn-primary"
              disabled={consumosSinFactura.length === 0}
            >
              Generar factura oficial
            </button>
          </form>
        </section>

        <section className="card">
          <div className="card-toolbar">
            <h2>Facturas del Suscriptor ({facturas.length})</h2>
          </div>

          {cargando ? (
            <Loader mensaje="Consultando estado de cuenta…" />
          ) : (
            <DataTable
              columnas={[
                { clave: 'id', titulo: 'N.°', render: (f) => `#${f.id}` },
                { clave: 'periodo', titulo: 'Periodo' },
                { clave: 'tipo_servicio', titulo: 'Servicio' },
                {
                  clave: 'valor_total',
                  titulo: 'Valor Total',
                  alineacion: 'right',
                  render: (f) => <strong>{monedaCOP(f.valor_total)}</strong>
                },
                { clave: 'fecha_vencimiento', titulo: 'Vencimiento' },
                {
                  clave: 'estado',
                  titulo: 'Estado',
                  render: (f) => (
                    <span
                      className={`badge ${f.estado === 'pagada' ? 'badge-success' : 'badge-warning'}`}
                    >
                      {f.estado === 'pagada' ? 'Pagada' : 'Pendiente'}
                    </span>
                  )
                },
                {
                  clave: 'acciones',
                  titulo: 'Operaciones',
                  render: (f) => (
                    <div className="row-actions">
                      {f.estado === 'pendiente' && (
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={() => manejarPagar(f.id)}
                        >
                          Registrar pago
                        </button>
                      )}
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => manejarDescargarPdf(f.id)}
                      >
                        PDF
                      </button>
                    </div>
                  )
                }
              ]}
              filas={facturas}
              textoVacio="Este cliente no registra facturas emitidas."
            />
          )}
        </section>
      </div>
    </div>
  );
}
