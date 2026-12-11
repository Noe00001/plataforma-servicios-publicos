import { ValidationError } from '../errors/AppError.js';

export const TIPOS_PQRS_PERMITIDOS = Object.freeze([
  'Petición',
  'Queja',
  'Reclamo',
  'Sugerencia'
]);

export class Pqrs {
  #id;
  #clienteId;
  #servicioId;
  #tipo;
  #asunto;
  #descripcion;
  #estado;
  #respuesta;
  #fechaRadicado;
  #fechaRespuesta;
  #extras;

  constructor({
    id = null,
    cliente_id,
    clienteId,
    servicio_id = null,
    servicioId = null,
    tipo,
    asunto,
    descripcion,
    estado = 'abierta',
    respuesta = null,
    fecha_radicado = null,
    fecha_respuesta = null,
    ...extras
  }) {
    this.#id = id !== null && id !== undefined ? Number(id) : null;
    this.clienteId = clienteId ?? cliente_id;
    this.servicioId = servicioId ?? servicio_id;
    this.tipo = tipo;
    this.asunto = asunto;
    this.descripcion = descripcion;
    this.#estado = estado === 'respondida' ? 'respondida' : 'abierta';
    this.#respuesta = respuesta ?? null;
    this.#fechaRadicado = fecha_radicado;
    this.#fechaRespuesta = fecha_respuesta;
    this.#extras = extras;
  }

  get id() { return this.#id; }
  get clienteId() { return this.#clienteId; }
  get servicioId() { return this.#servicioId; }
  get tipo() { return this.#tipo; }
  get asunto() { return this.#asunto; }
  get descripcion() { return this.#descripcion; }
  get estado() { return this.#estado; }
  get respuesta() { return this.#respuesta; }
  get fechaRadicado() { return this.#fechaRadicado; }
  get fechaRespuesta() { return this.#fechaRespuesta; }

  set clienteId(valor) {
    const num = Number(valor);
    if (!Number.isInteger(num) || num <= 0) {
      throw new ValidationError('cliente_id', 'El identificador del cliente debe ser un entero positivo');
    }
    this.#clienteId = num;
  }

  set servicioId(valor) {
    if (valor === null || valor === undefined || valor === '') {
      this.#servicioId = null;
      return;
    }
    const num = Number(valor);
    if (!Number.isInteger(num) || num <= 0) {
      throw new ValidationError('servicio_id', 'El identificador del servicio debe ser un entero positivo');
    }
    this.#servicioId = num;
  }

  set tipo(valor) {
    if (typeof valor !== 'string' || !TIPOS_PQRS_PERMITIDOS.includes(valor.trim())) {
      throw new ValidationError(
        'tipo',
        `El tipo de PQRS debe ser uno de: ${TIPOS_PQRS_PERMITIDOS.join(', ')}`
      );
    }
    this.#tipo = valor.trim();
  }

  set asunto(valor) {
    if (typeof valor !== 'string' || !valor.trim()) {
      throw new ValidationError('asunto', 'El asunto de la PQRS es obligatorio');
    }
    const limpio = valor.trim();
    if (limpio.length > 150) {
      throw new ValidationError('asunto', 'El asunto no puede exceder 150 caracteres');
    }
    this.#asunto = limpio;
  }

  set descripcion(valor) {
    if (typeof valor !== 'string' || !valor.trim()) {
      throw new ValidationError('descripcion', 'La descripción de la PQRS es obligatoria');
    }
    const limpio = valor.trim();
    if (limpio.length > 2000) {
      throw new ValidationError('descripcion', 'La descripción no puede exceder 2000 caracteres');
    }
    this.#descripcion = limpio;
  }

  registrarRespuesta(textoRespuesta) {
    if (typeof textoRespuesta !== 'string' || !textoRespuesta.trim()) {
      throw new ValidationError('respuesta', 'El texto de respuesta es obligatorio y no puede estar vacío');
    }
    const limpio = textoRespuesta.trim();
    if (limpio.length > 2000) {
      throw new ValidationError('respuesta', 'La respuesta no puede exceder 2000 caracteres');
    }
    this.#respuesta = limpio;
    this.#estado = 'respondida';
  }

  toJSON() {
    const res = {
      id: this.#id,
      cliente_id: this.#clienteId,
      servicio_id: this.#servicioId,
      tipo: this.#tipo,
      asunto: this.#asunto,
      descripcion: this.#descripcion,
      estado: this.#estado,
      respuesta: this.#respuesta,
      fecha_radicado: this.#fechaRadicado,
      fecha_respuesta: this.#fechaRespuesta
    };
    for (const clave of ['cliente_nombre', 'cliente_ciudad', 'tipo_servicio', 'numero_medidor']) {
      if (this.#extras[clave] !== undefined) {
        res[clave] = this.#extras[clave];
      }
    }
    return res;
  }
}
