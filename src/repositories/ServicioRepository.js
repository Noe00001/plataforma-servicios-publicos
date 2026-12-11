import { getSql } from '../config/db.js';
import { ServicioContratado } from '../models/ServicioContratado.js';

export class ServicioRepository {
  #getSql;

  constructor(sqlProvider = getSql) {
    this.#getSql = sqlProvider;
  }

  async listarTodos() {
    const sql = this.#getSql();
    const filas = await sql`
      SELECT s.id, s.cliente_id, s.tipo, s.numero_medidor, s.fecha_inicio, s.activo,
             c.nombre AS cliente_nombre
      FROM servicios_publicos.servicio_contratado s
      INNER JOIN servicios_publicos.cliente c ON c.id = s.cliente_id
      WHERE c.estado = 1
      ORDER BY s.id ASC
    `;
    return filas.map((f) => new ServicioContratado(f));
  }

  async listarPorCliente(clienteId) {
    const sql = this.#getSql();
    const filas = await sql`
      SELECT id, cliente_id, tipo, numero_medidor, fecha_inicio, activo
      FROM servicios_publicos.servicio_contratado
      WHERE cliente_id = ${clienteId}
      ORDER BY id ASC
    `;
    return filas.map((f) => new ServicioContratado(f));
  }

  async buscarPorId(id) {
    const sql = this.#getSql();
    const filas = await sql`
      SELECT s.id, s.cliente_id, s.tipo, s.numero_medidor, s.fecha_inicio, s.activo,
             c.nombre AS cliente_nombre, c.estado AS cliente_estado
      FROM servicios_publicos.servicio_contratado s
      INNER JOIN servicios_publicos.cliente c ON c.id = s.cliente_id
      WHERE s.id = ${id} AND c.estado = 1
      LIMIT 1
    `;
    return filas.length > 0 ? new ServicioContratado(filas[0]) : null;
  }

  async buscarActivoPorClienteYTipo(clienteId, tipo, excluirId = null) {
    const sql = this.#getSql();
    const filas = excluirId
      ? await sql`
          SELECT id
          FROM servicios_publicos.servicio_contratado
          WHERE cliente_id = ${clienteId}
            AND tipo = ${tipo}
            AND activo = true
            AND id <> ${excluirId}
          LIMIT 1
        `
      : await sql`
          SELECT id
          FROM servicios_publicos.servicio_contratado
          WHERE cliente_id = ${clienteId}
            AND tipo = ${tipo}
            AND activo = true
          LIMIT 1
        `;
    return filas[0] || null;
  }

  async tieneConsumosOFacturas(servicioId) {
    const sql = this.#getSql();
    const filas = await sql`
      SELECT EXISTS (
        SELECT 1
        FROM servicios_publicos.consumo
        WHERE servicio_id = ${servicioId}
      ) AS tiene_registros
    `;
    return Boolean(filas[0]?.tiene_registros);
  }

  async crear(servicio) {
    const sql = this.#getSql();
    const filas = await sql`
      INSERT INTO servicios_publicos.servicio_contratado
        (cliente_id, tipo, numero_medidor, fecha_inicio, activo)
      VALUES
        (${servicio.clienteId}, ${servicio.tipo}, ${servicio.numeroMedidor}, ${servicio.fechaInicio}, ${servicio.activo})
      RETURNING id, cliente_id, tipo, numero_medidor, fecha_inicio, activo
    `;
    return new ServicioContratado(filas[0]);
  }

  async actualizar(id, servicio) {
    const sql = this.#getSql();
    const filas = await sql`
      UPDATE servicios_publicos.servicio_contratado
      SET tipo           = ${servicio.tipo},
          numero_medidor = ${servicio.numeroMedidor},
          fecha_inicio   = ${servicio.fechaInicio},
          activo         = ${servicio.activo}
      WHERE id = ${id}
      RETURNING id, cliente_id, tipo, numero_medidor, fecha_inicio, activo
    `;
    return filas.length > 0 ? new ServicioContratado(filas[0]) : null;
  }

  async eliminar(id) {
    const sql = this.#getSql();
    const filas = await sql`
      DELETE FROM servicios_publicos.servicio_contratado
      WHERE id = ${id}
      RETURNING id
    `;
    return filas.length > 0;
  }
}
