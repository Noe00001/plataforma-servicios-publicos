import { useEffect, useState } from 'react';
import { clientesApi } from '../api/clientesApi.js';
import { serviciosApi } from '../api/serviciosApi.js';
import { pqrsApi } from '../api/pqrsApi.js';
import { DataTable } from '../components/DataTable.jsx';
import { FormField } from '../components/FormField.jsx';
import { ErrorAlert } from '../components/ErrorAlert.jsx';
import { Loader } from '../components/Loader.jsx';

const TIPOS_PQRS = ['Petición', 'Queja', 'Reclamo', 'Sugerencia'];

export function Pqrs() {
  const [clientes, setClientes] = useState([]);
  const [serviciosCliente, setServiciosCliente] = useState([]);
  const [listaPqrs, setListaPqrs] = useState([]);
  const [filtroEstado, setFiltroEstado] = useState('todas');
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [exito, setExito] = useState('');
  const [pqrsEnRespuesta, setPqrsEnRespuesta] = useState(null);
  const [textoRespuesta, setTextoRespuesta] = useState('');
  const [form, setForm] = useState({
    cliente_id: '',
    servicio_id: '',
    tipo: 'Petición',
    asunto: '',
    descripcion: ''
  });

  const cargarTodo = async () => {
    try {
      setCargando(true);
      setError('');
      const [clis, pqrs] = await Promise.all([clientesApi.listar(), pqrsApi.listar()]);
      setClientes(clis);
      setListaPqrs(pqrs);
    } catch (err) {
      setError(err.message);
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    cargarTodo();
  }, []);

  const manejarCambioCliente = async (idCli) => {
    setForm({ ...form, cliente_id: idCli, servicio_id: '' });
    if (!idCli) {
      setServiciosCliente([]);
      return;
    }
    try {
      const srvs = await serviciosApi.listarPorCliente(idCli);
      setServiciosCliente(srvs);
    } catch {
      setServiciosCliente([]);
    }
  };

  const manejarCrear = async (e) => {
    e.preventDefault();
    try {
      setError('');
      setExito('');
      await pqrsApi.crear({
        cliente_id: Number(form.cliente_id),
        servicio_id: form.servicio_id ? Number(form.servicio_id) : null,
        tipo: form.tipo,
        asunto: form.asunto,
        descripcion: form.descripcion
      });
      setExito('PQRS radicada exitosamente en estado "abierta".');
      setForm({
        cliente_id: '',
        servicio_id: '',
        tipo: 'Petición',
        asunto: '',
        descripcion: ''
      });
      setServiciosCliente([]);
      await cargarTodo();
    } catch (err) {
      setError(err.message);
    }
  };

  const manejarResponder = async (e) => {
    e.preventDefault();
    if (!pqrsEnRespuesta) return;
    try {
      setError('');
      setExito('');
      await pqrsApi.responder(pqrsEnRespuesta.id, textoRespuesta);
      setExito(`PQRS #${pqrsEnRespuesta.id} respondida formalmente.`);
      setPqrsEnRespuesta(null);
      setTextoRespuesta('');
      await cargarTodo();
    } catch (err) {
      setError(err.message);
    }
  };

  const filtradas = listaPqrs.filter((p) =>
    filtroEstado === 'todas' ? true : p.estado === filtroEstado
  );

  return (
    <div className="page-grid">
      <div className="page-header">
        <div>
          <h1>Atención al Usuario (PQRS)</h1>
          <p className="muted-text">
            Toda solicitud nace en estado abierta y solo pasa a respondida al registrar una respuesta oficial revisada por un funcionario.
          </p>
        </div>
      </div>

      <ErrorAlert mensaje={error} onCerrar={() => setError('')} />
      <ErrorAlert mensaje={exito} tipo="success" onCerrar={() => setExito('')} />

      <div className="two-col-layout">
        <section className="card">
          <h2>Radicar Nueva PQRS</h2>
          <form onSubmit={manejarCrear} className="stack-form">
            <FormField etiqueta="Cliente solicitante" id="pq-cli" obligatorio>
              <select
                id="pq-cli"
                value={form.cliente_id}
                onChange={(e) => manejarCambioCliente(e.target.value)}
                required
              >
                <option value="">Seleccione un cliente…</option>
                {clientes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nombre} ({c.ciudad})
                  </option>
                ))}
              </select>
            </FormField>

            <FormField etiqueta="Servicio asociado (opcional)" id="pq-srv">
              <select
                id="pq-srv"
                value={form.servicio_id}
                onChange={(e) => setForm({ ...form, servicio_id: e.target.value })}
                disabled={!form.cliente_id}
              >
                <option value="">Trámite general sin medidor específico</option>
                {serviciosCliente.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.tipo} · {s.numero_medidor}
                  </option>
                ))}
              </select>
            </FormField>

            <FormField etiqueta="Tipo de solicitud" id="pq-tipo" obligatorio>
              <select
                id="pq-tipo"
                value={form.tipo}
                onChange={(e) => setForm({ ...form, tipo: e.target.value })}
              >
                {TIPOS_PQRS.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </FormField>

            <FormField etiqueta="Asunto" id="pq-asu" obligatorio>
              <input
                id="pq-asu"
                value={form.asunto}
                onChange={(e) => setForm({ ...form, asunto: e.target.value })}
                placeholder="Resumen breve de la solicitud"
                maxLength={150}
                required
              />
            </FormField>

            <FormField etiqueta="Descripción detallada" id="pq-des" obligatorio>
              <textarea
                id="pq-des"
                rows={4}
                value={form.descripcion}
                onChange={(e) => setForm({ ...form, descripcion: e.target.value })}
                placeholder="Detalle los hechos o requerimiento del usuario…"
                maxLength={2000}
                required
              />
            </FormField>

            <button type="submit" className="btn btn-primary">
              Radicar PQRS
            </button>
          </form>
        </section>

        <section className="card">
          <div className="card-toolbar">
            <h2>Solicitudes Radicadas ({filtradas.length})</h2>
            <select
              className="filter-select"
              value={filtroEstado}
              onChange={(e) => setFiltroEstado(e.target.value)}
            >
              <option value="todas">Todas</option>
              <option value="abierta">Solo abiertas</option>
              <option value="respondida">Solo respondidas</option>
            </select>
          </div>

          {cargando ? (
            <Loader mensaje="Cargando solicitudes PQRS…" />
          ) : (
            <DataTable
              columnas={[
                { clave: 'id', titulo: 'ID', render: (p) => `#${p.id}` },
                { clave: 'tipo', titulo: 'Tipo' },
                {
                  clave: 'cliente_nombre',
                  titulo: 'Cliente',
                  render: (p) => (
                    <div>
                      <strong>{p.cliente_nombre || `Cliente #${p.cliente_id}`}</strong>
                      {p.tipo_servicio && <div className="sub-cell">{p.tipo_servicio}</div>}
                    </div>
                  )
                },
                {
                  clave: 'asunto',
                  titulo: 'Asunto y Detalle',
                  render: (p) => (
                    <div>
                      <div>{p.asunto}</div>
                      <small className="muted-text">{p.descripcion}</small>
                      {p.respuesta && (
                        <div className="reply-preview">
                          <strong>Respuesta oficial:</strong> {p.respuesta}
                        </div>
                      )}
                    </div>
                  )
                },
                {
                  clave: 'estado',
                  titulo: 'Estado',
                  render: (p) => (
                    <span
                      className={`badge ${p.estado === 'respondida' ? 'badge-success' : 'badge-warning'}`}
                    >
                      {p.estado === 'respondida' ? 'Respondida' : 'Abierta'}
                    </span>
                  )
                },
                {
                  clave: 'acciones',
                  titulo: 'Acción',
                  render: (p) =>
                    p.estado === 'abierta' ? (
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() => {
                          setPqrsEnRespuesta(p);
                          setTextoRespuesta('');
                        }}
                      >
                        Responder
                      </button>
                    ) : (
                      <span className="muted-text">Cerrada</span>
                    )
                }
              ]}
              filas={filtradas}
              textoVacio="No hay solicitudes PQRS con el filtro seleccionado."
            />
          )}
        </section>
      </div>

      {pqrsEnRespuesta && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal-card">
            <h3>Responder PQRS #{pqrsEnRespuesta.id}</h3>
            <p className="muted-text">
              <strong>{pqrsEnRespuesta.tipo}:</strong> {pqrsEnRespuesta.asunto}
            </p>
            <p className="quote-box">{pqrsEnRespuesta.descripcion}</p>
            <form onSubmit={manejarResponder} className="stack-form">
              <FormField etiqueta="Respuesta formal del funcionario" id="resp-txt" obligatorio>
                <textarea
                  id="resp-txt"
                  rows={4}
                  value={textoRespuesta}
                  onChange={(e) => setTextoRespuesta(e.target.value)}
                  placeholder="Escriba la respuesta definitiva que pasará la PQRS a estado respondida…"
                  maxLength={2000}
                  required
                />
              </FormField>
              <div className="modal-actions">
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => setPqrsEnRespuesta(null)}
                >
                  Cancelar
                </button>
                <button type="submit" className="btn btn-primary">
                  Enviar respuesta oficial
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
