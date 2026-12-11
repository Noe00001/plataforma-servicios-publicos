import { getSql } from '../config/db.js';
import { Factura } from '../models/Factura.js';
import { obtenerUnidadServicio } from '../models/ServicioContratado.js';

export class FacturaRepository {
  #getSql;

  constructor(sqlProvider = getSql) {
    this.#getSql = sqlProvider;
  }

  async listarTodas() {
    const sql = this.#getSql();
    const filas = await sql`
      SELECT f.id, f.consumo_id, f.tarifa, f.cargo_fijo, f.valor_total,
             f.fecha_emision, f.fecha_vencimiento, f.estado, f.fecha_pago,
             co.periodo, co.lectura,
             s.tipo AS tipo_servicio, s.numero_medidor, s.cliente_id,
             c.nombre AS cliente_nombre
      FROM servicios_publicos.factura f
      INNER JOIN servicios_publicos.consumo co ON co.id = f.consumo_id
      INNER JOIN servicios_publicos.servicio_contratado s ON s.id = co.servicio_id
      INNER JOIN servicios_publicos.cliente c ON c.id = s.cliente_id
      WHERE c.estado = 1
      ORDER BY f.id DESC
    `;
    return filas.map((f) => new Factura(f));
  }

  async listarPorCliente(clienteId) {
    const sql = this.#getSql();
    const filas = await sql`
      SELECT f.id, f.consumo_id, f.tarifa, f.cargo_fijo, f.valor_total,
             f.fecha_emision, f.fecha_vencimiento, f.estado, f.fecha_pago,
             co.periodo, co.lectura,
             s.tipo AS tipo_servicio, s.numero_medidor, s.cliente_id
      FROM servicios_publicos.factura f
      INNER JOIN servicios_publicos.consumo co ON co.id = f.consumo_id
      INNER JOIN servicios_publicos.servicio_contratado s ON s.id = co.servicio_id
      WHERE s.cliente_id = ${clienteId}
      ORDER BY co.periodo DESC, f.id DESC
    `;
    return filas.map((f) => new Factura(f));
  }

  async buscarPorId(id) {
    const sql = this.#getSql();
    const filas = await sql`
      SELECT id, consumo_id, tarifa, cargo_fijo, valor_total,
             fecha_emision, fecha_vencimiento, estado, fecha_pago
      FROM servicios_publicos.factura
      WHERE id = ${id}
      LIMIT 1
    `;
    return filas.length > 0 ? new Factura(filas[0]) : null;
  }

  async buscarPorConsumoId(consumoId) {
    const sql = this.#getSql();
    const filas = await sql`
      SELECT id, consumo_id, tarifa, cargo_fijo, valor_total,
             fecha_emision, fecha_vencimiento, estado, fecha_pago
      FROM servicios_publicos.factura
      WHERE consumo_id = ${consumoId}
      LIMIT 1
    `;
    return filas.length > 0 ? new Factura(filas[0]) : null;
  }

  async obtenerDetalleCompleto(facturaId) {
    const sql = this.#getSql();
    const filas = await sql`
      SELECT
        f.id AS factura_id, f.consumo_id, f.tarifa, f.cargo_fijo, f.valor_total,
        f.fecha_emision, f.fecha_vencimiento, f.estado AS factura_estado, f.fecha_pago,
        co.periodo, co.fecha_lectura, co.lectura, co.temperatura_prom, co.precipitacion_prom,
        s.id AS servicio_id, s.tipo AS servicio_tipo, s.numero_medidor,
        c.id AS cliente_id, c.documento, c.nombre AS cliente_nombre,
        c.direccion, c.ciudad, c.telefono
      FROM servicios_publicos.factura f
      INNER JOIN servicios_publicos.consumo co ON co.id = f.consumo_id
      INNER JOIN servicios_publicos.servicio_contratado s ON s.id = co.servicio_id
      INNER JOIN servicios_publicos.cliente c ON c.id = s.cliente_id
      WHERE f.id = ${facturaId}
      LIMIT 1
    `;
    if (filas.length === 0) return null;

    const r = filas[0];
    const factura = new Factura({
      id: r.factura_id,
      consumo_id: r.consumo_id,
      tarifa: r.tarifa,
      cargo_fijo: r.cargo_fijo,
      valor_total: r.valor_total,
      fecha_emision: r.fecha_emision,
      fecha_vencimiento: r.fecha_vencimiento,
      estado: r.factura_estado,
      fecha_pago: r.fecha_pago
    });

    return {
      factura: factura.toJSON(),
      consumo: {
        id: Number(r.consumo_id),
        periodo: r.periodo,
        fecha_lectura: r.fecha_lectura instanceof Date
          ? r.fecha_lectura.toISOString().slice(0, 10)
          : String(r.fecha_lectura).slice(0, 10),
        lectura: Number(r.lectura),
        unidad: obtenerUnidadServicio(r.servicio_tipo),
        temperatura_prom: r.temperatura_prom !== null ? Number(r.temperatura_prom) : null,
        precipitacion_prom: r.precipitacion_prom !== null ? Number(r.precipitacion_prom) : null
      },
      servicio: {
        id: Number(r.servicio_id),
        tipo: r.servicio_tipo,
        numero_medidor: r.numero_medidor,
        unidad: obtenerUnidadServicio(r.servicio_tipo)
      },
      cliente: {
        id: Number(r.cliente_id),
        documento: r.documento,
        nombre: r.cliente_nombre,
        direccion: r.direccion,
        ciudad: r.ciudad,
        telefono: r.telefono
      }
    };
  }

  async crearEnTransaccion(factura) {
    const sql = this.#getSql();
    return sql.begin(async (tx) => {
      const filas = await tx`
        INSERT INTO servicios_publicos.factura
          (consumo_id, tarifa, cargo_fijo, valor_total, fecha_emision, fecha_vencimiento, estado)
        VALUES
          (${factura.consumoId}, ${factura.tarifa}, ${factura.cargoFijo}, ${factura.valorTotal},
           ${factura.fechaEmision}, ${factura.fechaVencimiento}, 'pendiente')
        RETURNING id, consumo_id, tarifa, cargo_fijo, valor_total, fecha_emision, fecha_vencimiento, estado, fecha_pago
      `;
      return new Factura(filas[0]);
    });
  }

  async marcarComoPagada(id) {
    const sql = this.#getSql();
    const filas = await sql`
      UPDATE servicios_publicos.factura
      SET estado     = 'pagada',
          fecha_pago = now()
      WHERE id = ${id} AND estado = 'pendiente'
      RETURNING id, consumo_id, tarifa, cargo_fijo, valor_total, fecha_emision, fecha_vencimiento, estado, fecha_pago
    `;
    return filas.length > 0 ? new Factura(filas[0]) : null;
  }
}
