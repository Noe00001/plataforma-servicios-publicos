import { ValidationError } from '../errors/AppError.js';

const ESTADOS_FACTURA = Object.freeze(['pendiente', 'pagada']);

function normalizarFecha(valor) {
  if (!valor) return null;
  if (valor instanceof Date && !Number.isNaN(valor.getTime())) {
    return valor.toISOString().slice(0, 10);
  }
  return String(valor).trim().slice(0, 10);
}

export class Factura {
  #id;
  #consumoId;
  #tarifa;
  #cargoFijo;
  #valorTotal;
  #fechaEmision;
  #fechaVencimiento;
  #estado;
  #fechaPago;
  #extras;

  constructor({
    id = null,
    consumo_id,
    consumoId,
    tarifa,
    cargo_fijo = 0,
    cargoFijo = 0,
    valor_total,
    valorTotal,
    fecha_emision = null,
    fechaEmision = null,
    fecha_vencimiento,
    fechaVencimiento,
    estado = 'pendiente',
    fecha_pago = null,
    fechaPago = null,
    ...extras
  }) {
    this.#id = id !== null && id !== undefined ? Number(id) : null;
    this.consumoId = consumoId ?? consumo_id;
    this.tarifa = tarifa;
    this.cargoFijo = cargoFijo ?? cargo_fijo;
    this.valorTotal = valorTotal ?? valor_total;
    this.#fechaEmision = normalizarFecha(fechaEmision ?? fecha_emision);
    this.#fechaVencimiento = normalizarFecha(fechaVencimiento ?? fecha_vencimiento);
    this.estado = estado;
    this.#fechaPago = fechaPago ?? fecha_pago ?? null;
    this.#extras = extras;
  }

  get id() { return this.#id; }
  get consumoId() { return this.#consumoId; }
  get tarifa() { return this.#tarifa; }
  get cargoFijo() { return this.#cargoFijo; }
  get valorTotal() { return this.#valorTotal; }
  get fechaEmision() { return this.#fechaEmision; }
  get fechaVencimiento() { return this.#fechaVencimiento; }
  get estado() { return this.#estado; }
  get fechaPago() { return this.#fechaPago; }

  set consumoId(valor) {
    const num = Number(valor);
    if (!Number.isInteger(num) || num <= 0) {
      throw new ValidationError('consumoId', 'El identificador del consumo debe ser un entero positivo');
    }
    this.#consumoId = num;
  }

  set tarifa(valor) {
    const num = Number(valor);
    if (!Number.isFinite(num) || num <= 0) {
      throw new ValidationError('tarifa', 'La tarifa debe ser un número positivo');
    }
    this.#tarifa = Number(num.toFixed(2));
  }

  set cargoFijo(valor) {
    const num = Number(valor);
    if (!Number.isFinite(num) || num < 0) {
      throw new ValidationError('cargo_fijo', 'El cargo fijo no puede ser negativo');
    }
    this.#cargoFijo = Number(num.toFixed(2));
  }

  set valorTotal(valor) {
    const num = Number(valor);
    if (!Number.isFinite(num) || num < 0) {
      throw new ValidationError('valor_total', 'El valor total calculado es inválido');
    }
    this.#valorTotal = Number(num.toFixed(2));
  }

  set estado(valor) {
    if (!ESTADOS_FACTURA.includes(valor)) {
      throw new ValidationError('estado', 'Estado de factura inválido');
    }
    this.#estado = valor;
  }

  toJSON() {
    const res = {
      id: this.#id,
      consumo_id: this.#consumoId,
      tarifa: this.#tarifa,
      cargo_fijo: this.#cargoFijo,
      valor_total: this.#valorTotal,
      fecha_emision: this.#fechaEmision,
      fecha_vencimiento: this.#fechaVencimiento,
      estado: this.#estado,
      fecha_pago: this.#fechaPago
    };
    for (const clave of ['periodo', 'lectura', 'tipo_servicio', 'numero_medidor', 'cliente_id', 'cliente_nombre']) {
      if (this.#extras[clave] !== undefined) {
        res[clave] = this.#extras[clave];
      }
    }
    return res;
  }
}
