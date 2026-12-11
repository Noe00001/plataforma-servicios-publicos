import { getSql } from '../config/db.js';
import { Cuenta } from '../models/Cuenta.js';

export class CuentaRepository {
  #getSql;

  constructor(sqlProvider = getSql) {
    this.#getSql = sqlProvider;
  }

  async upsertPorCorreo(cuenta) {
    const sql = this.#getSql();
    const filas = await sql`
      INSERT INTO authentication.cuenta (correo, nombre, foto_url, google_sub, ultimo_ingreso)
      VALUES (${cuenta.correo}, ${cuenta.nombre}, ${cuenta.fotoUrl}, ${cuenta.googleSub}, now())
      ON CONFLICT (correo)
      DO UPDATE SET
        nombre         = COALESCE(EXCLUDED.nombre, authentication.cuenta.nombre),
        foto_url       = COALESCE(EXCLUDED.foto_url, authentication.cuenta.foto_url),
        google_sub     = COALESCE(EXCLUDED.google_sub, authentication.cuenta.google_sub),
        ultimo_ingreso = now()
      RETURNING id, correo, nombre, foto_url, google_sub, creado_en, ultimo_ingreso
    `;
    return new Cuenta(filas[0]);
  }

  async buscarPorId(id) {
    const sql = this.#getSql();
    const filas = await sql`
      SELECT id, correo, nombre, foto_url, google_sub, creado_en, ultimo_ingreso
      FROM authentication.cuenta
      WHERE id = ${id}
      LIMIT 1
    `;
    return filas.length > 0 ? new Cuenta(filas[0]) : null;
  }

  async buscarPorCorreo(correo) {
    const sql = this.#getSql();
    const filas = await sql`
      SELECT id, correo, nombre, foto_url, google_sub, creado_en, ultimo_ingreso
      FROM authentication.cuenta
      WHERE correo = ${correo}
      LIMIT 1
    `;
    return filas.length > 0 ? new Cuenta(filas[0]) : null;
  }
}
