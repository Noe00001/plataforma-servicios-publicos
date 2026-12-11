import { TarifaStrategy } from './TarifaStrategy.js';

export class GasStrategy extends TarifaStrategy {
  calcular(lectura, valorUnidad) {
    return lectura * valorUnidad;
  }
}
