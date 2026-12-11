import { TarifaStrategy } from './TarifaStrategy.js';

const LIMITE_BASICO_M3 = 20;
const FACTOR_COMPLEMENTARIO = 1.25;

export class AcueductoStrategy extends TarifaStrategy {
  calcular(lectura, valorUnidad) {
    if (lectura <= LIMITE_BASICO_M3) {
      return lectura * valorUnidad;
    }
    const basico = LIMITE_BASICO_M3 * valorUnidad;
    const excedente = (lectura - LIMITE_BASICO_M3) * valorUnidad * FACTOR_COMPLEMENTARIO;
    return basico + excedente;
  }
}
