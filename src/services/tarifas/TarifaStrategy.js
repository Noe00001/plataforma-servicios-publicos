/**
 * Patrón Strategy: contrato común para el cálculo del costo variable por consumo
 * según las reglas tarifarias de cada servicio público.
 */
export class TarifaStrategy {
  calcular(_lectura, _valorUnidad) {
    throw new Error('El método calcular() debe ser implementado por cada estrategia concreta');
  }
}
