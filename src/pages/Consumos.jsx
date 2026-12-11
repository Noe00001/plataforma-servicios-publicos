import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { serviciosApi } from '../api/serviciosApi.js';
import { consumosApi } from '../api/consumosApi.js';
import { DataTable } from '../components/DataTable.jsx';
import { FormField } from '../components/FormField.jsx';
import { ErrorAlert } from '../components/ErrorAlert.jsx';
import { Loader } from '../components/Loader.jsx';
import { ClimaBadge } from '../components/ClimaBadge.jsx';
import { ConfirmDialog } from '../components/ConfirmDialog.jsx';

function hoyISO() {
  return new Date().toLocaleDateString('en-CA');
}

export function Consumos() {
  const [searchParams] = useSearchParams();
  const servicioInicial = searchParams.get('servicioId') || '';

  const [servicios, setServicios] = useState([]);
  const [servicioSeleccionado, setServicioSeleccionado] = useState(servicioInicial);
  const [consumos, setConsumos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [exito, setExito] = useState('');
  const [ultimoClima, setUltimoClima] = useState(null);
  const [ultimaAdvertencia, setUltimaAdvertencia] = useState('');
  const [editandoId, setEditandoId] = useState(null);
  const [consumoAEliminar, setConsumoAEliminar] = useState(null);
  const [form, setForm] = useState({
    periodo: hoyISO().slice(0, 7),
    fecha_lectura: hoyISO(),
    lectura: ''
  });

  useEffect(() => {
    serviciosApi
      .listarTodos()
      .then((lista) => {
        setServicios(lista);
        if (!servicioSeleccionado && lista.length > 0) {
          setServicioSeleccionado(String(lista[0].id));
        }
      })
      .catch((err) => setError(err.message))
      .finally(() => setCargando(false));
  }, []);

  const cargarConsumos = async (srvId) => {
    if (!srvId) {
      setConsumos([]);
      return;
    }
    try {
      setCargando(true);
      const data = await consumosApi.listarPorServicio(srvId);
      setConsumos(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    if (servicioSeleccionado) {
      cargarConsumos(servicioSeleccionado);
    }
  }, [servicioSeleccionado]);

  const manejarSubmit = async (e) => {
    e.preventDefault();
    if (!servicioSeleccionado) {
      setError('Seleccione un servicio contratado antes de registrar la lectura.');
      return;
    }

    try {
      setError('');
      setExito('');
      if (editandoId) {
        await consumosApi.actualizar(editandoId, {
          periodo: form.periodo,
          fecha_lectura: form.fecha_lectura,
          lectura: Number(form.lectura)
        });
        setExito('Lectura de consumo actualizada correctamente.');
        setEditandoId(null);
      } else {
        const respuesta = await consumosApi.registrar({
          servicio_id: Number(servicioSeleccionado),
          periodo: form.periodo,
          fecha_lectura: form.fecha_lectura,
          lectura: Number(form.lectura)
        });
        setUltimoClima(
          respuesta.clima || {
            temperatura_prom: respuesta.temperatura_prom,
            precipitacion_prom: respuesta.precipitacion_prom
          }
        );
        setUltimaAdvertencia(respuesta.advertencia || '');
        setExito('Consumo registrado y enriquecido con variables climáticas.');
      }

      setForm({
        periodo: hoyISO().slice(0, 7),
        fecha_lectura: hoyISO(),
        lectura: ''
      });
      await cargarConsumos(servicioSeleccionado);
    } catch (err) {
      setError(err.message);
    }
  };

  const iniciarEdicion = (c) => {
    setEditandoId(c.id);
    setForm({
      periodo: c.periodo,
      fecha_lectura: c.fecha_lectura,
      lectura: String(c.lectura)
    });
    setError('');
    setExito('');
  };

  const confirmarEliminacion = async () => {
    if (!consumoAEliminar) return;
    try {
      setError('');
      await consumosApi.eliminar(consumoAEliminar.id);
      setExito('Consumo eliminado correctamente.');
      setConsumoAEliminar(null);
      await cargarConsumos(servicioSeleccionado);
    } catch (err) {
      setError(err.message);
      setConsumoAEliminar(null);
    }
  };

  const servicioObj = servicios.find((s) => String(s.id) === String(servicioSeleccionado));

  return (
    <div className="page-grid">
      <div className="page-header">
        <div>
          <h1>Registro de Consumos y Clima (Open-Meteo)</h1>
          <p className="muted-text">
            Cada lectura consulta automáticamente temperatura y precipitación histórica del periodo mediante Open-Meteo con Circuit Breaker.
          </p>
        </div>
      </div>

      <ErrorAlert mensaje={error} onCerrar={() => setError('')} />
      <ErrorAlert mensaje={exito} tipo="success" onCerrar={() => setExito('')} />

      {ultimoClima && (
        <ClimaBadge clima={ultimoClima} advertencia={ultimaAdvertencia} />
      )}

      <div className="two-col-layout">
        <section className="card">
          <h2>{editandoId ? `Editar Consumo #${editandoId}` : 'Registrar Nueva Lectura'}</h2>
          <form onSubmit={manejarSubmit} className="stack-form">
            <FormField etiqueta="Servicio / Medidor" id="con-srv" obligatorio>
              <select
                id="con-srv"
                value={servicioSeleccionado}
                onChange={(e) => {
                  setServicioSeleccionado(e.target.value);
                  setEditandoId(null);
                }}
                disabled={Boolean(editandoId)}
                required
              >
                <option value="">Seleccione un medidor…</option>
                {servicios.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.cliente_nombre} · {s.tipo} ({s.numero_medidor})
                  </option>
                ))}
              </select>
            </FormField>

            <FormField etiqueta="Periodo (AAAA-MM)" id="con-per" obligatorio>
              <input
                id="con-per"
                type="month"
                value={form.periodo}
                onChange={(e) => setForm({ ...form, periodo: e.target.value })}
                required
              />
            </FormField>

            <FormField etiqueta="Fecha de lectura" id="con-fec" obligatorio ayuda="No puede ser una fecha futura">
              <input
                id="con-fec"
                type="date"
                value={form.fecha_lectura}
                onChange={(e) => setForm({ ...form, fecha_lectura: e.target.value })}
                required
              />
            </FormField>

            <FormField
              etiqueta={`Lectura medida (${servicioObj?.unidad || 'unidades'})`}
              id="con-lec"
              obligatorio
            >
              <input
                id="con-lec"
                type="number"
                step="0.01"
                min="0.01"
                value={form.lectura}
                onChange={(e) => setForm({ ...form, lectura: e.target.value })}
                placeholder="Ej. 18.50"
                required
              />
            </FormField>

            <div className="form-actions">
              <button type="submit" className="btn btn-primary">
                {editandoId ? 'Guardar cambios' : 'Registrar consumo'}
              </button>
              {editandoId && (
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => {
                    setEditandoId(null);
                    setForm({ periodo: hoyISO().slice(0, 7), fecha_lectura: hoyISO(), lectura: '' });
                  }}
                >
                  Cancelar
                </button>
              )}
            </div>
          </form>
        </section>

        <section className="card">
          <div className="card-toolbar">
            <h2>
              Historial del Medidor {servicioObj ? `(${servicioObj.numero_medidor})` : ''}
            </h2>
          </div>

          {cargando ? (
            <Loader mensaje="Consultando lecturas del medidor…" />
          ) : (
            <DataTable
              columnas={[
                { clave: 'periodo', titulo: 'Periodo' },
                { clave: 'fecha_lectura', titulo: 'Fecha Lectura' },
                {
                  clave: 'lectura',
                  titulo: 'Lectura',
                  render: (c) => `${c.lectura} ${c.unidad || ''}`
                },
                {
                  clave: 'clima',
                  titulo: 'Clima Open-Meteo',
                  render: (c) => (
                    <ClimaBadge
                      compacto
                      clima={{
                        temperatura_prom: c.temperatura_prom,
                        precipitacion_prom: c.precipitacion_prom
                      }}
                    />
                  )
                },
                {
                  clave: 'facturado',
                  titulo: 'Facturación',
                  render: (c) =>
                    c.factura_id ? (
                      <span className="badge badge-ia">Factura #{c.factura_id}</span>
                    ) : (
                      <span className="badge badge-warning">Sin facturar</span>
                    )
                },
                {
                  clave: 'acciones',
                  titulo: 'Acciones',
                  render: (c) => (
                    <div className="row-actions">
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        disabled={Boolean(c.factura_id)}
                        onClick={() => iniciarEdicion(c)}
                        title={c.factura_id ? 'Ya facturado' : 'Editar lectura'}
                      >
                        Editar
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        onClick={() => setConsumoAEliminar(c)}
                      >
                        Eliminar
                      </button>
                    </div>
                  )
                }
              ]}
              filas={consumos}
              textoVacio="Este medidor aún no tiene lecturas registradas."
            />
          )}
        </section>
      </div>

      <ConfirmDialog
        abierto={Boolean(consumoAEliminar)}
        titulo="Eliminar lectura de consumo"
        mensaje={
          consumoAEliminar
            ? `¿Desea eliminar el consumo del periodo ${consumoAEliminar.periodo}? Si ya cuenta con factura emitida, el servidor bloqueará el borrado (409).`
            : ''
        }
        textoConfirmar="Eliminar"
        peligroso
        onConfirmar={confirmarEliminacion}
        onCancelar={() => setConsumoAEliminar(null)}
      />
    </div>
  );
}
