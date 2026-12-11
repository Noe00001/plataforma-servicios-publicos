import { ValidationError } from '../errors/AppError.js';

function obtenerHoyBogota() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Bogota' }).format(new Date());
}

function normalizarFechaLectura(valor, validarNoFutura = true) {
  if (!valor) {
    throw new ValidationError('fecha_lectura', 'La fecha de lectura es obligatoria');
  }
  let texto;
  if (valor instanceof Date && !Number.isNaN(valor.getTime())) {
    texto = valor.toISOString().slice(0, 10);
  } else {
    texto = String(valor).trim().slice(0, 10);
  }

  if (!/^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(texto)) {
    throw new ValidationError('fecha_lectura', 'La fecha de lectura debe tener formato AAAA-MM-DD');
  }

  const [anio, mes, dia] = texto.split('-').map(Number);
  const fechaObj = new Date(Date.UTC(anio, mes - 1, dia));
  if (
    fechaObj.getUTCFullYear() !== anio ||
    fechaObj.getUTCMonth() + 1 !== mes ||
    fechaObj.getUTCDate() !== dia
  ) {
    throw new ValidationError('fecha_lectura', 'La fecha de lectura no es una fecha calendario válida');
  }

  if (validarNoFutura && texto > obtenerHoyBogota()) {
    throw new ValidationError('fecha_lectura', 'La fecha de lectura no puede ser futura');
  }

  return texto;
}

export class Consumo {
  #id;
  #servicioId;
  #periodo;
  #fechaLectura;
  #lectura;
  #temperaturaProm;
  #precipitacionProm;
  #fuenteExternaError;
  #extras;

  constructor(
    {
      id = null,
      servicio_id,
      servicioId,
      periodo,
      fecha_lectura,
      fechaLectura,
      lectura,
      temperatura_prom = null,
      temperaturaProm = null,
      precipitacion_prom = null,
      precipitacionProm = null,
      fuente_externa_error = null,
      fuenteExternaError = null,
      ...extras
    },
    { validarFechaNoFutura = true } = {}
  ) {
    this.#id = id !== null && id !== undefined ? Number(id) : null;
    this.servicioId = servicioId ?? servicio_id;
    this.#fechaLectura = normalizarFechaLectura(fechaLectura ?? fecha_lectura, validarFechaNoFutura);
    this.periodo = periodo || this.#fechaLectura.slice(0, 7);
    this.lectura = lectura;
    this.temperaturaProm = temperaturaProm ?? temperatura_prom;
    this.precipitacionProm = precipitacionProm ?? precipitacion_prom;
    this.fuenteExternaError = fuenteExternaError ?? fuente_externa_error;
    this.#extras = extras;
  }

  get id() { return this.#id; }
  get servicioId() { return this.#servicioId; }
  get periodo() { return this.#periodo; }
  get fechaLectura() { return this.#fechaLectura; }
  get lectura() { return this.#lectura; }
  get temperaturaProm() { return this.#temperaturaProm; }
  get precipitacionProm() { return this.#precipitacionProm; }
  get fuenteExternaError() { return this.#fuenteExternaError; }

  set servicioId(valor) {
    const num = Number(valor);
    if (!Number.isInteger(num) || num <= 0) {
      throw new ValidationError('servicio_id', 'El identificador del servicio debe ser un entero positivo');
    }
    this.#servicioId = num;
  }

  set periodo(valor) {
    if (typeof valor !== 'string' || !/^\d{4}-(0[1-9]|1[0-2])$/.test(valor.trim())) {
      throw new ValidationError('periodo', 'El periodo debe tener formato AAAA-MM');
    }
    const limpio = valor.trim();
    if (limpio > obtenerHoyBogota().slice(0, 7)) {
      throw new ValidationError('periodo', 'El periodo de consumo no puede ser futuro');
    }
    this.#periodo = limpio;
  }

  set fechaLectura(valor) {
    this.#fechaLectura = normalizarFechaLectura(valor, true);
  }

  set lectura(valor) {
    const num = Number(valor);
    if (!Number.isFinite(num) || num <= 0) {
      throw new ValidationError('lectura', 'La lectura debe ser un número mayor que cero');
    }
    if (num > 9999999999.99) {
      throw new ValidationError('lectura', 'La lectura excede el valor máximo permitido');
    }
    this.#lectura = Number(num.toFixed(2));
  }

  set temperaturaProm(valor) {
    if (valor === null || valor === undefined || valor === '') {
      this.#temperaturaProm = null;
      return;
    }
    const num = Number(valor);
    this.#temperaturaProm = Number.isFinite(num) ? Number(num.toFixed(2)) : null;
  }

  set precipitacionProm(valor) {
    if (valor === null || valor === undefined || valor === '') {
      this.#precipitacionProm = null;
      return;
    }
    const num = Number(valor);
    this.#precipitacionProm = Number.isFinite(num) ? Number(num.toFixed(2)) : null;
  }

  set fuenteExternaError(valor) {
    if (!valor) {
      this.#fuenteExternaError = null;
      return;
    }
    this.#fuenteExternaError = String(valor).trim().slice(0, 200);
  }

  toJSON() {
    const json = {
      id: this.#id,
      servicio_id: this.#servicioId,
      periodo: this.#periodo,
      fecha_lectura: this.#fechaLectura,
      lectura: this.#lectura,
      temperatura_prom: this.#temperaturaProm,
      precipitacion_prom: this.#precipitacionProm,
      fuente_externa_error: this.#fuenteExternaError
    };
    if (this.#extras.tipo_servicio) json.tipo_servicio = this.#extras.tipo_servicio;
    if (this.#extras.numero_medidor) json.numero_medidor = this.#extras.numero_medidor;
    if (this.#extras.factura_id !== undefined) json.factura_id = this.#extras.factura_id;
    return json;
  }
}
