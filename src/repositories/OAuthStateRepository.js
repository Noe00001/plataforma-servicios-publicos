import { getSql } from '../config/db.js';

export class OAuthStateRepository {
  #getSql;

  constructor(sqlProvider = getSql) {
    this.#getSql = sqlProvider;
  }

  async limpiarVencidos() {
    const sql = this.#getSql();
    await sql`
      DELETE FROM authentication.oauth_state
      WHERE expira_en < now()
    `;
  }

  async guardar(state, expiraEn) {
    const sql = this.#getSql();
    await this.limpiarVencidos();
    await sql`
      INSERT INTO authentication.oauth_state (state, expira_en)
      VALUES (${state}, ${expiraEn})
    `;
  }

  async consumir(state) {
    const sql = this.#getSql();
    const filas = await sql`
      DELETE FROM authentication.oauth_state
      WHERE state = ${state}
        AND expira_en > now()
      RETURNING state
    `;
    return filas.length > 0;
  }
}
