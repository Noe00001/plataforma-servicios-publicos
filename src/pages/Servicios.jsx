import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { serviciosApi } from '../api/serviciosApi.js';
import { clientesApi } from '../api/clientesApi.js';
import { DataTable } from '../components/DataTable.jsx';
import { FormField } from '../components/FormField.jsx';
import { ErrorAlert } from '../components/ErrorAlert.jsx';
import { Loader } from '../components/Loader.jsx';
import { ConfirmDialog } from '../components/ConfirmDialog.jsx';

const TIPOS_SERVICIO = ['Acueducto', 'Energía', 'Gas'];

export function Servicios() {
  const [searchParams] = useSearchParams();
  const clienteInicial = searchParams.get('clienteId') || '';

  const [clientes, setClientes] = useState([]);
  const [servicios, setServicios] = useState([]);
  const [filtroCliente, setFiltroCliente] = useState(clienteInicial);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [exito, setExito] = useState('');
  const [editandoId, setEditandoId] = useState(null);
  const [servicioAEliminar, setServicioAEliminar] = useState(null);
  const [form, setForm] = useState({
    cliente_id: clienteInicial,
    tipo: 'Acueducto',
    numero_medidor: '',
    activo: true
  });

  const cargarDatos = async (clienteIdFiltro = filtroCliente) => {
    try {
      setCargando(true);
      setError('');
      const [listaClientes, listaServicios] = await Promise.all([
        clientesApi.listar(),
        clienteIdFiltro
          ? serviciosApi.listarPorCliente(clienteIdFiltro)
          : serviciosApi.listarTodos()
      ]);
      setClientes(listaClientes);
      setServicios(listaServicios);
    } catch (err) {
      setError(err.message);
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    cargarDatos(filtroCliente);
  }, [filtroCliente]);

  const iniciarEdicion = (srv) => {
    setEditandoId(srv.id);
    setForm({
      cliente_id: String(srv.cliente_id),
      tipo: srv.tipo,
      numero_medidor: srv.numero_medidor,
      activo: srv.activo
    });
    setError('');
    setExito('');
  };

  const limpiarForm = () => {
    setEditandoId(null);
    setForm({
      cliente_id: filtroCliente || '',
      tipo: 'Acueducto',
      numero_medidor: '',
      activo: true
    });
  };

  const manejarSubmit = async (e) => {
    e.preventDefault();
    try {
      setError('');
      setExito('');
      if (editandoId) {
        await serviciosApi.actualizar(editandoId, {
          tipo: form.tipo,
          numero_medidor: form.numero_medidor,
          activo: Boolean(form.activo)
        });
        setExito('Servicio contratado actualizado correctamente.');
      } else {
        await serviciosApi.crear({
          cliente_id: Number(form.cliente_id),
          tipo: form.tipo,
          numero_medidor: form.numero_medidor,
          activo: Boolean(form.activo)
        });
        setExito('Servicio contratado registrado exitosamente.');
      }
      limpiarForm();
      await cargarDatos(filtroCliente);
    } catch (err) {
      setError(err.message);
    }
  };

  const confirmarEliminacion = async () => {
    if (!servicioAEliminar) return;
    try {
      setError('');
      await serviciosApi.eliminar(servicioAEliminar.id);
      setExito('Servicio eliminado correctamente.');
      setServicioAEliminar(null);
      await cargarDatos(filtroCliente);
    } catch (err) {
      setError(err.message);
      setServicioAEliminar(null);
    }
  };

  const mapaClientes = Object.fromEntries(clientes.map((c) => [c.id, c.nombre]));

  return (
    <div className="page-grid">
      <div className="page-header">
        <div>
          <h1>Servicios Contratados y Medidores</h1>
          <p className="muted-text">
            Regla de negocio: un cliente solo puede mantener un servicio activo por cada tipo (Acueducto, Energía, Gas).
          </p>
        </div>
      </div>

      <ErrorAlert mensaje={error} onCerrar={() => setError('')} />
      <ErrorAlert mensaje={exito} tipo="success" onCerrar={() => setExito('')} />

      <div className="two-col-layout">
        <section className="card">
          <h2>{editandoId ? `Editar Servicio #${editandoId}` : 'Contratar Servicio'}</h2>
          <form onSubmit={manejarSubmit} className="stack-form">
            <FormField etiqueta="Cliente" id="srv-cli" obligatorio>
              <select
                id="srv-cli"
                value={form.cliente_id}
                onChange={(e) => setForm({ ...form, cliente_id: e.target.value })}
                disabled={Boolean(editandoId)}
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

            <FormField etiqueta="Tipo de servicio" id="srv-tipo" obligatorio>
              <select
                id="srv-tipo"
                value={form.tipo}
                onChange={(e) => setForm({ ...form, tipo: e.target.value })}
              >
                {TIPOS_SERVICIO.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </FormField>

            <FormField etiqueta="Número de medidor" id="srv-med" obligatorio>
              <input
                id="srv-med"
                value={form.numero_medidor}
                onChange={(e) => setForm({ ...form, numero_medidor: e.target.value })}
                placeholder="Ej. MED-ACU-1099"
                maxLength={30}
                required
              />
            </FormField>

            <label className="checkbox-row">
              <input
                type="checkbox"
                checked={form.activo}
                onChange={(e) => setForm({ ...form, activo: e.target.checked })}
              />
              <span>Servicio activo para toma de lecturas</span>
            </label>

            <div className="form-actions">
              <button type="submit" className="btn btn-primary">
                {editandoId ? 'Actualizar servicio' : 'Crear servicio'}
              </button>
              {editandoId && (
                <button type="button" className="btn btn-outline" onClick={limpiarForm}>
                  Cancelar
                </button>
              )}
            </div>
          </form>
        </section>

        <section className="card">
          <div className="card-toolbar">
            <h2>Listado de Medidores ({servicios.length})</h2>
            <select
              className="filter-select"
              value={filtroCliente}
              onChange={(e) => setFiltroCliente(e.target.value)}
            >
              <option value="">Todos los clientes</option>
              {clientes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nombre}
                </option>
              ))}
            </select>
          </div>

          {cargando ? (
            <Loader mensaje="Cargando servicios contratados…" />
          ) : (
            <DataTable
              columnas={[
                { clave: 'id', titulo: 'ID' },
                {
                  clave: 'cliente_nombre',
                  titulo: 'Cliente',
                  render: (s) => s.cliente_nombre || mapaClientes[s.cliente_id] || `#${s.cliente_id}`
                },
                { clave: 'tipo', titulo: 'Tipo' },
                { clave: 'numero_medidor', titulo: 'Medidor' },
                {
                  clave: 'activo',
                  titulo: 'Estado',
                  render: (s) => (
                    <span className={`badge ${s.activo ? 'badge-success' : 'badge-neutral'}`}>
                      {s.activo ? 'Activo' : 'Inactivo'}
                    </span>
                  )
                },
                {
                  clave: 'acciones',
                  titulo: 'Acciones',
                  render: (s) => (
                    <div className="row-actions">
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => iniciarEdicion(s)}
                      >
                        Editar
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        onClick={() => setServicioAEliminar(s)}
                      >
                        Eliminar
                      </button>
                    </div>
                  )
                }
              ]}
              filas={servicios}
              textoVacio="No hay servicios registrados para el filtro seleccionado."
            />
          )}
        </section>
      </div>

      <ConfirmDialog
        abierto={Boolean(servicioAEliminar)}
        titulo="Eliminar servicio contratado"
        mensaje={
          servicioAEliminar
            ? `¿Desea eliminar el servicio ${servicioAEliminar.tipo} (${servicioAEliminar.numero_medidor})? Si ya tiene consumos registrados, el servidor rechazará la operación (409).`
            : ''
        }
        textoConfirmar="Eliminar"
        peligroso
        onConfirmar={confirmarEliminacion}
        onCancelar={() => setServicioAEliminar(null)}
      />
    </div>
  );
}
