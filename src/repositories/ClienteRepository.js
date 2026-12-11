import { getSql } from '../config/db.js';
import { Cliente } from '../models/Cliente.js';

export class ClienteRepository {
  #getSql;

  constructor(sqlProvider = getSql) {
    this.#getSql = sqlProvider;
  }

  async listarActivos() {
    const sql = this.#getSql();
    const filas = await sql`
      SELECT id, documento, nombre, direccion, ciudad, latitud, longitud, telefono, estado, creado_por, creado_en
      FROM servicios_publicos.cliente
      WHERE estado = 1
      ORDER BY id ASC
    `;
    return filas.map((f) => new Cliente(f));
  }

  async buscarActivoPorId(id) {
    const sql = this.#getSql();
    const filas = await sql`
      SELECT id, documento, nombre, direccion, ciudad, latitud, longitud, telefono, estado, creado_por, creado_en
      FROM servicios_publicos.cliente
      WHERE id = ${id} AND estado = 1
      LIMIT 1
    `;
    return filas.length > 0 ? new Cliente(filas[0]) : null;
  }

  async buscarPorDocumento(documento, excluirId = null) {
    const sql = this.#getSql();
    const filas = excluirId
      ? await sql`
          SELECT id, estado
          FROM servicios_publicos.cliente
          WHERE documento = ${documento} AND id <> ${excluirId}
          LIMIT 1
        `
      : await sql`
          SELECT id, estado
          FROM servicios_publicos.cliente
          WHERE documento = ${documento}
          LIMIT 1
        `;
    return filas[0] || null;
  }

  async crear(cliente) {
    const sql = this.#getSql();
    const filas = await sql`
      INSERT INTO servicios_publicos.cliente
        (documento, nombre, direccion, ciudad, latitud, longitud, telefono, estado, creado_por)
      VALUES
        (${cliente.documento}, ${cliente.nombre}, ${cliente.direccion}, ${cliente.ciudad},
         ${cliente.latitud}, ${cliente.longitud}, ${cliente.telefono}, 1, ${cliente.creadoPor})
      RETURNING id, documento, nombre, direccion, ciudad, latitud, longitud, telefono, estado, creado_por, creado_en
    `;
    return new Cliente(filas[0]);
  }

  async actualizar(id, cliente) {
    const sql = this.#getSql();
    const filas = await sql`
      UPDATE servicios_publicos.cliente
      SET documento = ${cliente.documento},
          nombre    = ${cliente.nombre},
          direccion = ${cliente.direccion},
          ciudad    = ${cliente.ciudad},
          latitud   = ${cliente.latitud},
          longitud  = ${cliente.longitud},
          telefono  = ${cliente.telefono}
      WHERE id = ${id} AND estado = 1
      RETURNING id, documento, nombre, direccion, ciudad, latitud, longitud, telefono, estado, creado_por, creado_en
    `;
    return filas.length > 0 ? new Cliente(filas[0]) : null;
  }

  async borradoLogico(id) {
    const sql = this.#getSql();
    const filas = await sql`
      UPDATE servicios_publicos.cliente
      SET estado = 0
      WHERE id = ${id} AND estado = 1
      RETURNING id
    `;
    return filas.length > 0;
  }
}
