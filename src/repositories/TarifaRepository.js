import { getSql } from '../config/db.js';

const TARIFAS_RESPALDO = Object.freeze({
  Acueducto: { valor_unidad: 3450.0, cargo_fijo: 14200.0 },
  Energía: { valor_unidad: 860.0, cargo_fijo: 9800.0 },
  Gas: { valor_unidad: 2350.0, cargo_fijo: 6500.0 }
});

export class TarifaRepository {
  #getSql;

  constructor(sqlProvider = getSql) {
    this.#getSql = sqlProvider;
  }

  async obtenerPorTipo(tipo) {
    const sql = this.#getSql();
    const filas = await sql`
      SELECT tipo, valor_unidad, cargo_fijo
      FROM servicios_publicos.tarifa
      WHERE tipo = ${tipo}
      LIMIT 1
    `;
    if (filas.length > 0) {
      return {
        tipo: filas[0].tipo,
        valorUnidad: Number(filas[0].valor_unidad),
        cargoFijo: Number(filas[0].cargo_fijo)
      };
    }
    const respaldo = TARIFAS_RESPALDO[tipo];
    return {
      tipo,
      valorUnidad: respaldo.valor_unidad,
      cargoFijo: respaldo.cargo_fijo
    };
  }
}
