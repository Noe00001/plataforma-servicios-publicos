import { ValidationError } from '../errors/AppError.js';

export const TIPOS_SERVICIO_PERMITIDOS = Object.freeze(['Acueducto', 'Energía', 'Gas']);

export function obtenerUnidadServicio(tipo) {
  if (tipo === 'Energía') return 'kWh';
  return 'm³';
}

function normalizarFechaISO(valor, campo) {
  if (!valor) {
    return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Bogota' }).format(new Date());
  }
  if (valor instanceof Date && !Number.isNaN(valor.getTime())) {
    return valor.toISOString().slice(0, 10);
  }
  const texto = String(valor).trim().slice(0, 10);
  if (!/^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(texto)) {
    throw new ValidationError(campo, `El campo ${campo} debe tener formato AAAA-MM-DD`);
  }
  return texto;
}

export class ServicioContratado {
  #id;
  #clienteId;
  #tipo;
  #numeroMedidor;
  #fechaInicio;
  #activo;
  #clienteNombre;

  constructor({
    id = null,
    cliente_id,
    clienteId,
    tipo,
    numero_medidor,
    numeroMedidor,
    fecha_inicio = null,
    fechaInicio = null,
    activo = true,
    cliente_nombre = undefined
  }) {
    this.#id = id !== null && id !== undefined ? Number(id) : null;
    this.clienteId = clienteId ?? cliente_id;
    this.tipo = tipo;
    this.numeroMedidor = numeroMedidor ?? numero_medidor;
    this.fechaInicio = fechaInicio ?? fecha_inicio;
    this.activo = activo;
    this.#clienteNombre = cliente_nombre;
  }

  get id() { return this.#id; }
  get clienteId() { return this.#clienteId; }
  get tipo() { return this.#tipo; }
  get numeroMedidor() { return this.#numeroMedidor; }
  get fechaInicio() { return this.#fechaInicio; }
  get activo() { return this.#activo; }

  set clienteId(valor) {
    const num = Number(valor);
    if (!Number.isInteger(num) || num <= 0) {
      throw new ValidationError('cliente_id', 'El identificador del cliente debe ser un entero positivo');
    }
    this.#clienteId = num;
  }

  set tipo(valor) {
    if (typeof valor !== 'string' || !TIPOS_SERVICIO_PERMITIDOS.includes(valor.trim())) {
      throw new ValidationError(
        'tipo',
        `El tipo de servicio debe ser uno de: ${TIPOS_SERVICIO_PERMITIDOS.join(', ')}`
      );
    }
    this.#tipo = valor.trim();
  }

  set numeroMedidor(valor) {
    if (typeof valor !== 'string' || !valor.trim()) {
      throw new ValidationError('numero_medidor', 'El número de medidor es obligatorio');
    }
    const limpio = valor.trim();
    if (limpio.length > 30) {
      throw new ValidationError('numero_medidor', 'El número de medidor no puede superar 30 caracteres');
    }
    this.#numeroMedidor = limpio;
  }

  set fechaInicio(valor) {
    this.#fechaInicio = normalizarFechaISO(valor, 'fecha_inicio');
  }

  set activo(valor) {
    if (typeof valor !== 'boolean') {
      throw new ValidationError('activo', 'El campo activo debe ser booleano');
    }
    this.#activo = valor;
  }

  toJSON() {
    const res = {
      id: this.#id,
      cliente_id: this.#clienteId,
      tipo: this.#tipo,
      unidad: obtenerUnidadServicio(this.#tipo),
      numero_medidor: this.#numeroMedidor,
      fecha_inicio: this.#fechaInicio,
      activo: this.#activo
    };
    if (this.#clienteNombre !== undefined) {
      res.cliente_nombre = this.#clienteNombre;
    }
    return res;
  }
}
