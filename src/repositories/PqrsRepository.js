import { getSql } from '../config/db.js';
import { Pqrs } from '../models/Pqrs.js';

export class PqrsRepository {
  #getSql;

  constructor(sqlProvider = getSql) {
    this.#getSql = sqlProvider;
  }

  async listarTodas(clienteId = null) {
    const sql = this.#getSql();
    const filas = clienteId
      ? await sql`
          SELECT p.id, p.cliente_id, p.servicio_id, p.tipo, p.asunto, p.descripcion,
                 p.estado, p.respuesta, p.fecha_radicado, p.fecha_respuesta,
                 c.nombre AS cliente_nombre, c.ciudad AS cliente_ciudad,
                 s.tipo AS tipo_servicio, s.numero_medidor
          FROM servicios_publicos.pqrs p
          INNER JOIN servicios_publicos.cliente c ON c.id = p.cliente_id
          LEFT JOIN servicios_publicos.servicio_contratado s ON s.id = p.servicio_id
          WHERE p.cliente_id = ${clienteId} AND c.estado = 1
          ORDER BY p.fecha_radicado DESC, p.id DESC
        `
      : await sql`
          SELECT p.id, p.cliente_id, p.servicio_id, p.tipo, p.asunto, p.descripcion,
                 p.estado, p.respuesta, p.fecha_radicado, p.fecha_respuesta,
                 c.nombre AS cliente_nombre, c.ciudad AS cliente_ciudad,
                 s.tipo AS tipo_servicio, s.numero_medidor
          FROM servicios_publicos.pqrs p
          INNER JOIN servicios_publicos.cliente c ON c.id = p.cliente_id
          LEFT JOIN servicios_publicos.servicio_contratado s ON s.id = p.servicio_id
          WHERE c.estado = 1
          ORDER BY p.fecha_radicado DESC, p.id DESC
        `;
    return filas.map((f) => new Pqrs(f));
  }

  async buscarPorId(id) {
    const sql = this.#getSql();
    const filas = await sql`
      SELECT p.id, p.cliente_id, p.servicio_id, p.tipo, p.asunto, p.descripcion,
             p.estado, p.respuesta, p.fecha_radicado, p.fecha_respuesta,
             c.nombre AS cliente_nombre, c.ciudad AS cliente_ciudad,
             s.tipo AS tipo_servicio, s.numero_medidor
      FROM servicios_publicos.pqrs p
      INNER JOIN servicios_publicos.cliente c ON c.id = p.cliente_id
      LEFT JOIN servicios_publicos.servicio_contratado s ON s.id = p.servicio_id
      WHERE p.id = ${id} AND c.estado = 1
      LIMIT 1
    `;
    return filas.length > 0 ? new Pqrs(filas[0]) : null;
  }

  async crear(pqrs) {
    const sql = this.#getSql();
    const filas = await sql`
      INSERT INTO servicios_publicos.pqrs
        (cliente_id, servicio_id, tipo, asunto, descripcion, estado)
      VALUES
        (${pqrs.clienteId}, ${pqrs.servicioId}, ${pqrs.tipo}, ${pqrs.asunto}, ${pqrs.descripcion}, 'abierta')
      RETURNING id, cliente_id, servicio_id, tipo, asunto, descripcion, estado, respuesta, fecha_radicado, fecha_respuesta
    `;
    return new Pqrs(filas[0]);
  }

  async responder(id, respuesta) {
    const sql = this.#getSql();
    const filas = await sql`
      UPDATE servicios_publicos.pqrs
      SET estado          = 'respondida',
          respuesta       = ${respuesta},
          fecha_respuesta = now()
      WHERE id = ${id} AND estado = 'abierta'
      RETURNING id, cliente_id, servicio_id, tipo, asunto, descripcion, estado, respuesta, fecha_radicado, fecha_respuesta
    `;
    return filas.length > 0 ? new Pqrs(filas[0]) : null;
  }
}
