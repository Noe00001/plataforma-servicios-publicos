import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { clientesApi } from '../api/clientesApi.js';
import { DataTable } from '../components/DataTable.jsx';
import { FormField } from '../components/FormField.jsx';
import { ErrorAlert } from '../components/ErrorAlert.jsx';
import { Loader } from '../components/Loader.jsx';
import { ConfirmDialog } from '../components/ConfirmDialog.jsx';

const FORM_INICIAL = {
  documento: '',
  nombre: '',
  direccion: '',
  ciudad: '',
  telefono: ''
};

export function Clientes() {
  const [clientes, setClientes] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [exito, setExito] = useState('');
  const [busqueda, setBusqueda] = useState('');
  const [form, setForm] = useState(FORM_INICIAL);
  const [editandoId, setEditandoId] = useState(null);
  const [guardando, setGuardando] = useState(false);
  const [clienteAEliminar, setClienteAEliminar] = useState(null);

  const cargarClientes = async () => {
    try {
      setCargando(true);
      setError('');
      const data = await clientesApi.listar();
      setClientes(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    cargarClientes();
  }, []);

  const iniciarEdicion = (cliente) => {
    setEditandoId(cliente.id);
    setForm({
      documento: cliente.documento,
      nombre: cliente.nombre,
      direccion: cliente.direccion,
      ciudad: cliente.ciudad,
      telefono: cliente.telefono || ''
    });
    setError('');
    setExito('');
  };

  const cancelarEdicion = () => {
    setEditandoId(null);
    setForm(FORM_INICIAL);
  };

  const manejarSubmit = async (e) => {
    e.preventDefault();
    try {
      setGuardando(true);
      setError('');
      setExito('');
      const payload = {
        documento: form.documento,
        nombre: form.nombre,
        direccion: form.direccion,
        ciudad: form.ciudad,
        telefono: form.telefono || null
      };

      if (editandoId) {
        await clientesApi.actualizar(editandoId, payload);
        setExito('Cliente actualizado correctamente.');
      } else {
        await clientesApi.crear(payload);
        setExito('Cliente registrado y geocodificado automáticamente.');
      }
      cancelarEdicion();
      await cargarClientes();
    } catch (err) {
      setError(err.message);
    } finally {
      setGuardando(false);
    }
  };

  const confirmarEliminacion = async () => {
    if (!clienteAEliminar) return;
    try {
      setError('');
      await clientesApi.eliminar(clienteAEliminar.id);
      setExito(`El cliente ${clienteAEliminar.nombre} fue dado de baja (borrado lógico).`);
      setClienteAEliminar(null);
      await cargarClientes();
    } catch (err) {
      setError(err.message);
      setClienteAEliminar(null);
    }
  };

  const filtrados = clientes.filter((c) => {
    const q = busqueda.trim().toLowerCase();
    if (!q) return true;
    return (
      c.nombre.toLowerCase().includes(q) ||
      c.documento.toLowerCase().includes(q) ||
      c.ciudad.toLowerCase().includes(q)
    );
  });

  return (
    <div className="page-grid">
      <div className="page-header">
        <div>
          <h1>Gestión de Suscriptores (Clientes)</h1>
          <p className="muted-text">
            Al registrar una ciudad colombiana, el backend geocodifica automáticamente sus coordenadas con Open-Meteo.
          </p>
        </div>
      </div>

      <ErrorAlert mensaje={error} onCerrar={() => setError('')} />
      <ErrorAlert mensaje={exito} tipo="success" onCerrar={() => setExito('')} />

      <div className="two-col-layout">
        <section className="card">
          <h2>{editandoId ? `Editar Cliente #${editandoId}` : 'Nuevo Cliente'}</h2>
          <form onSubmit={manejarSubmit} className="stack-form">
            <FormField etiqueta="Documento" id="cli-doc" obligatorio>
              <input
                id="cli-doc"
                value={form.documento}
                onChange={(e) => setForm({ ...form, documento: e.target.value })}
                placeholder="Ej. 1017245890"
                maxLength={20}
                required
              />
            </FormField>

            <FormField etiqueta="Nombre completo" id="cli-nom" obligatorio>
              <input
                id="cli-nom"
                value={form.nombre}
                onChange={(e) => setForm({ ...form, nombre: e.target.value })}
                placeholder="Ej. Camila Restrepo Mejía"
                maxLength={120}
                required
              />
            </FormField>

            <FormField etiqueta="Dirección" id="cli-dir" obligatorio>
              <input
                id="cli-dir"
                value={form.direccion}
                onChange={(e) => setForm({ ...form, direccion: e.target.value })}
                placeholder="Cra. 43A # 14-57"
                maxLength={200}
                required
              />
            </FormField>

            <FormField etiqueta="Ciudad" id="cli-ciu" obligatorio ayuda="Usada para obtener clima histórico en Open-Meteo">
              <input
                id="cli-ciu"
                value={form.ciudad}
                onChange={(e) => setForm({ ...form, ciudad: e.target.value })}
                placeholder="Medellín, Bogotá, Cali…"
                maxLength={80}
                required
              />
            </FormField>

            <FormField etiqueta="Teléfono" id="cli-tel">
              <input
                id="cli-tel"
                value={form.telefono}
                onChange={(e) => setForm({ ...form, telefono: e.target.value })}
                placeholder="3004128890"
                maxLength={20}
              />
            </FormField>

            <div className="form-actions">
              <button type="submit" className="btn btn-primary" disabled={guardando}>
                {guardando ? 'Guardando…' : editandoId ? 'Guardar cambios' : 'Registrar cliente'}
              </button>
              {editandoId && (
                <button type="button" className="btn btn-outline" onClick={cancelarEdicion}>
                  Cancelar
                </button>
              )}
            </div>
          </form>
        </section>

        <section className="card">
          <div className="card-toolbar">
            <h2>Clientes Activos ({filtrados.length})</h2>
            <input
              className="search-input"
              placeholder="Buscar por nombre, documento o ciudad…"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
            />
          </div>

          {cargando ? (
            <Loader mensaje="Consultando clientes activos…" />
          ) : (
            <DataTable
              columnas={[
                { clave: 'documento', titulo: 'Documento' },
                {
                  clave: 'nombre',
                  titulo: 'Nombre',
                  render: (c) => (
                    <Link to={`/clientes/${c.id}`} className="table-link">
                      {c.nombre}
                    </Link>
                  )
                },
                { clave: 'ciudad', titulo: 'Ciudad' },
                {
                  clave: 'coordenadas',
                  titulo: 'Coordenadas',
                  render: (c) =>
                    c.latitud !== null && c.longitud !== null
                      ? `${c.latitud}, ${c.longitud}`
                      : 'Sin geocodificar'
                },
                {
                  clave: 'acciones',
                  titulo: 'Acciones',
                  render: (c) => (
                    <div className="row-actions">
                      <Link to={`/clientes/${c.id}`} className="btn btn-outline btn-sm">
                        Detalle
                      </Link>
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => iniciarEdicion(c)}
                      >
                        Editar
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        onClick={() => setClienteAEliminar(c)}
                      >
                        Dar de baja
                      </button>
                    </div>
                  )
                }
              ]}
              filas={filtrados}
              textoVacio="No se encontraron clientes activos."
            />
          )}
        </section>
      </div>

      <ConfirmDialog
        abierto={Boolean(clienteAEliminar)}
        titulo="Confirmar baja lógica del cliente"
        mensaje={
          clienteAEliminar
            ? `¿Desea dar de baja al cliente "${clienteAEliminar.nombre}"? Su estado pasará a inactivo (0) conservando trazabilidad histórica.`
            : ''
        }
        textoConfirmar="Dar de baja"
        peligroso
        onConfirmar={confirmarEliminacion}
        onCancelar={() => setClienteAEliminar(null)}
      />
    </div>
  );
}
