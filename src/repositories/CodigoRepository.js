import { getSql } from '../config/db.js';

export class CodigoRepository {
  #getSql;

  constructor(sqlProvider = getSql) {
    this.#getSql = sqlProvider;
  }

  async limpiarVencidos() {
    const sql = this.#getSql();
    await sql`
      DELETE FROM authentication.codigo_un_uso
      WHERE expira_en < now()
    `;
  }

  async crear({ codigo, cuentaId, expiraEn }) {
    const sql = this.#getSql();
    await this.limpiarVencidos();
    await sql`
      INSERT INTO authentication.codigo_un_uso (codigo, cuenta_id, expira_en, usado)
      VALUES (${codigo}, ${cuentaId}, ${expiraEn}, false)
    `;
  }

  async consumir(codigo) {
    const sql = this.#getSql();
    return sql.begin(async (tx) => {
      const filas = await tx`
        UPDATE authentication.codigo_un_uso
        SET usado = true
        WHERE codigo = ${codigo}
          AND usado = false
          AND expira_en > now()
        RETURNING cuenta_id
      `;
      return filas.length > 0 ? Number(filas[0].cuenta_id) : null;
    });
  }
}
