import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { clientesApi } from '../api/clientesApi.js';
import { reportesApi } from '../api/reportesApi.js';
import { DataTable } from '../components/DataTable.jsx';
import { Loader } from '../components/Loader.jsx';
import { ErrorAlert } from '../components/ErrorAlert.jsx';

export function ClienteDetalle() {
  const { id } = useParams();
  const [cliente, setCliente] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [descargando, setDescargando] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setCargando(true);
    clientesApi
      .obtenerDetalle(id)
      .then((data) => setCliente(data))
      .catch((err) => setError(err.message))
      .finally(() => setCargando(false));
  }, [id]);

  const manejarDescargarHistorial = async () => {
    try {
      setDescargando(true);
      setError('');
      await reportesApi.descargarConsumosCliente(id);
    } catch (err) {
      setError(err.message);
    } finally {
      setDescargando(false);
    }
  };

  if (cargando) return <Loader mensaje="Cargando ficha del cliente…" />;

  if (!cliente) {
    return (
      <div className="card">
        <ErrorAlert mensaje={error || 'Cliente no encontrado'} />
        <Link to="/clientes" className="btn btn-outline">
          Volver a clientes
        </Link>
      </div>
    );
  }

  return (
    <div className="page-grid">
      <div className="page-header">
        <div>
          <Link to="/clientes" className="muted-link">← Volver a clientes</Link>
          <h1>{cliente.nombre}</h1>
          <p className="muted-text">
            Documento: <strong>{cliente.documento}</strong> · Ciudad: <strong>{cliente.ciudad}</strong> · Dirección: {cliente.direccion}
          </p>
        </div>
        <div className="row-actions">
          <button
            type="button"
            className="btn btn-primary"
            onClick={manejarDescargarHistorial}
            disabled={descargando}
          >
            {descargando ? 'Generando PDF con IA…' : 'Descargar Historial PDF + IA'}
          </button>
        </div>
      </div>

      <ErrorAlert mensaje={error} onCerrar={() => setError('')} />

      <div className="stats-grid">
        <div className="stat-card">
          <span>Teléfono</span>
          <strong>{cliente.telefono || 'No registrado'}</strong>
        </div>
        <div className="stat-card">
          <span>Coordenadas (Open-Meteo)</span>
          <strong>
            {cliente.latitud !== null && cliente.longitud !== null
              ? `${cliente.latitud}, ${cliente.longitud}`
              : 'Sin coordenadas'}
          </strong>
        </div>
        <div className="stat-card">
          <span>Servicios Contratados</span>
          <strong>{cliente.servicios?.length || 0}</strong>
        </div>
      </div>

      <section className="card">
        <div className="card-toolbar">
          <h2>Servicios Contratados por el Suscriptor</h2>
          <div className="row-actions">
            <Link to={`/servicios?clienteId=${cliente.id}`} className="btn btn-outline btn-sm">
              Gestionar servicios
            </Link>
            <Link to={`/facturas?clienteId=${cliente.id}`} className="btn btn-outline btn-sm">
              Ver facturas
            </Link>
          </div>
        </div>

        <DataTable
          columnas={[
            { clave: 'id', titulo: 'ID' },
            { clave: 'tipo', titulo: 'Tipo de Servicio' },
            { clave: 'numero_medidor', titulo: 'Número de Medidor' },
            { clave: 'unidad', titulo: 'Unidad' },
            { clave: 'fecha_inicio', titulo: 'Fecha Inicio' },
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
              clave: 'ir',
              titulo: 'Consumos',
              render: (s) => (
                <Link to={`/consumos?servicioId=${s.id}`} className="btn btn-outline btn-sm">
                  Registrar / Ver lecturas
                </Link>
              )
            }
          ]}
          filas={cliente.servicios || []}
          textoVacio="Este cliente aún no tiene servicios contratados."
        />
      </section>
    </div>
  );
}
