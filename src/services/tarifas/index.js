import { ValidationError } from '../../errors/AppError.js';
import { AcueductoStrategy } from './AcueductoStrategy.js';
import { EnergiaStrategy } from './EnergiaStrategy.js';
import { GasStrategy } from './GasStrategy.js';

const estrategias = Object.freeze({
  Acueducto: new AcueductoStrategy(),
  Energía: new EnergiaStrategy(),
  Gas: new GasStrategy()
});

export function obtenerEstrategiaTarifa(tipoServicio) {
  const estrategia = estrategias[tipoServicio];
  if (!estrategia) {
    throw new ValidationError('tipo', `No existe estrategia tarifaria para el tipo "${tipoServicio}"`);
  }
  return estrategia;
}

export function calcularValorTotalFactura({ tipo, lectura, valorUnidad, cargoFijo }) {
  const estrategia = obtenerEstrategiaTarifa(tipo);
  const subtotalConsumo = estrategia.calcular(Number(lectura), Number(valorUnidad));
  return Number((Number(cargoFijo) + subtotalConsumo).toFixed(2));
}
