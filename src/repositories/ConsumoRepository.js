import { getSql } from '../config/db.js';
import { Consumo } from '../models/Consumo.js';

export class ConsumoRepository {
  #getSql;

  constructor(sqlProvider = getSql) {
    this.#getSql = sqlProvider;
  }

  async listarPorServicio(servicioId) {
    const sql = this.#getSql();
    const filas = await sql`
      SELECT co.id, co.servicio_id, co.periodo, co.fecha_lectura, co.lectura,
             co.temperatura_prom, co.precipitacion_prom, co.fuente_externa_error,
             s.tipo AS tipo_servicio, s.numero_medidor,
             f.id AS factura_id
      FROM servicios_publicos.consumo co
      INNER JOIN servicios_publicos.servicio_contratado s ON s.id = co.servicio_id
      LEFT JOIN servicios_publicos.factura f ON f.consumo_id = co.id
      WHERE co.servicio_id = ${servicioId}
      ORDER BY co.periodo DESC, co.id DESC
    `;
    return filas.map((f) => new Consumo(f, { validarFechaNoFutura: false }));
  }

  async listarPorCliente(clienteId) {
    const sql = this.#getSql();
    const filas = await sql`
      SELECT co.id, co.servicio_id, co.periodo, co.fecha_lectura, co.lectura,
             co.temperatura_prom, co.precipitacion_prom, co.fuente_externa_error,
             s.tipo AS tipo_servicio, s.numero_medidor,
             f.id AS factura_id
      FROM servicios_publicos.consumo co
      INNER JOIN servicios_publicos.servicio_contratado s ON s.id = co.servicio_id
      LEFT JOIN servicios_publicos.factura f ON f.consumo_id = co.id
      WHERE s.cliente_id = ${clienteId}
      ORDER BY co.periodo DESC, s.tipo ASC
    `;
    return filas.map((f) => new Consumo(f, { validarFechaNoFutura: false }));
  }

  async buscarPorId(id) {
    const sql = this.#getSql();
    const filas = await sql`
      SELECT co.id, co.servicio_id, co.periodo, co.fecha_lectura, co.lectura,
             co.temperatura_prom, co.precipitacion_prom, co.fuente_externa_error,
             s.tipo AS tipo_servicio, s.numero_medidor,
             f.id AS factura_id
      FROM servicios_publicos.consumo co
      INNER JOIN servicios_publicos.servicio_contratado s ON s.id = co.servicio_id
      LEFT JOIN servicios_publicos.factura f ON f.consumo_id = co.id
      WHERE co.id = ${id}
      LIMIT 1
    `;
    return filas.length > 0 ? new Consumo(filas[0], { validarFechaNoFutura: false }) : null;
  }

  async buscarConServicioPorId(id) {
    const sql = this.#getSql();
    const filas = await sql`
      SELECT co.id, co.servicio_id, co.periodo, co.fecha_lectura, co.lectura,
             co.temperatura_prom, co.precipitacion_prom, co.fuente_externa_error,
             s.tipo AS tipo_servicio, s.numero_medidor, s.cliente_id,
             c.estado AS cliente_estado
      FROM servicios_publicos.consumo co
      INNER JOIN servicios_publicos.servicio_contratado s ON s.id = co.servicio_id
      INNER JOIN servicios_publicos.cliente c ON c.id = s.cliente_id
      WHERE co.id = ${id}
      LIMIT 1
    `;
    return filas[0] || null;
  }

  async existeEnPeriodo(servicioId, periodo, excluirId = null) {
    const sql = this.#getSql();
    const filas = excluirId
      ? await sql`
          SELECT id
          FROM servicios_publicos.consumo
          WHERE servicio_id = ${servicioId}
            AND periodo = ${periodo}
            AND id <> ${excluirId}
          LIMIT 1
        `
      : await sql`
          SELECT id
          FROM servicios_publicos.consumo
          WHERE servicio_id = ${servicioId}
            AND periodo = ${periodo}
          LIMIT 1
        `;
    return filas.length > 0;
  }

  async tieneFactura(consumoId) {
    const sql = this.#getSql();
    const filas = await sql`
      SELECT id
      FROM servicios_publicos.factura
      WHERE consumo_id = ${consumoId}
      LIMIT 1
    `;
    return filas.length > 0;
  }

  async crear(consumo) {
    const sql = this.#getSql();
    const filas = await sql`
      INSERT INTO servicios_publicos.consumo
        (servicio_id, periodo, fecha_lectura, lectura, temperatura_prom, precipitacion_prom, fuente_externa_error)
      VALUES
        (${consumo.servicioId}, ${consumo.periodo}, ${consumo.fechaLectura}, ${consumo.lectura},
         ${consumo.temperaturaProm}, ${consumo.precipitacionProm}, ${consumo.fuenteExternaError})
      RETURNING id, servicio_id, periodo, fecha_lectura, lectura, temperatura_prom, precipitacion_prom, fuente_externa_error
    `;
    return new Consumo(filas[0], { validarFechaNoFutura: false });
  }

  async actualizar(id, consumo) {
    const sql = this.#getSql();
    const filas = await sql`
      UPDATE servicios_publicos.consumo
      SET periodo            = ${consumo.periodo},
          fecha_lectura      = ${consumo.fechaLectura},
          lectura            = ${consumo.lectura},
          temperatura_prom   = COALESCE(${consumo.temperaturaProm}, temperatura_prom),
          precipitacion_prom = COALESCE(${consumo.precipitacionProm}, precipitacion_prom)
      WHERE id = ${id}
      RETURNING id, servicio_id, periodo, fecha_lectura, lectura, temperatura_prom, precipitacion_prom, fuente_externa_error
    `;
    return filas.length > 0 ? new Consumo(filas[0], { validarFechaNoFutura: false }) : null;
  }

  async eliminar(id) {
    const sql = this.#getSql();
    const filas = await sql`
      DELETE FROM servicios_publicos.consumo
      WHERE id = ${id}
      RETURNING id
    `;
    return filas.length > 0;
  }
}
