import { TarifaStrategy } from './TarifaStrategy.js';

const LIMITE_SUBSISTENCIA_KWH = 173;
const FACTOR_RECARGO = 1.20;

export class EnergiaStrategy extends TarifaStrategy {
  calcular(lectura, valorUnidad) {
    if (lectura <= LIMITE_SUBSISTENCIA_KWH) {
      return lectura * valorUnidad;
    }
    const basico = LIMITE_SUBSISTENCIA_KWH * valorUnidad;
    const excedente = (lectura - LIMITE_SUBSISTENCIA_KWH) * valorUnidad * FACTOR_RECARGO;
    return basico + excedente;
  }
}
