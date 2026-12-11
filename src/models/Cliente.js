import { ValidationError } from '../errors/AppError.js';

export class Cliente {
  #id;
  #documento;
  #nombre;
  #direccion;
  #ciudad;
  #latitud;
  #longitud;
  #telefono;
  #estado;
  #creadoPor;
  #creadoEn;
  #servicios;

  constructor({
    id = null,
    documento,
    nombre,
    direccion,
    ciudad,
    latitud = null,
    longitud = null,
    telefono = null,
    estado = 1,
    creado_por = null,
    creadoPor = null,
    creado_en = null,
    servicios = undefined
  }) {
    this.#id = id !== null && id !== undefined ? Number(id) : null;
    this.documento = documento;
    this.nombre = nombre;
    this.direccion = direccion;
    this.ciudad = ciudad;
    this.latitud = latitud;
    this.longitud = longitud;
    this.telefono = telefono;
    this.#estado = Number(estado) === 0 ? 0 : 1;
    this.#creadoPor = creadoPor ?? creado_por ?? null;
    this.#creadoEn = creado_en;
    this.#servicios = Array.isArray(servicios) ? servicios : undefined;
  }

  get id() { return this.#id; }
  get documento() { return this.#documento; }
  get nombre() { return this.#nombre; }
  get direccion() { return this.#direccion; }
  get ciudad() { return this.#ciudad; }
  get latitud() { return this.#latitud; }
  get longitud() { return this.#longitud; }
  get telefono() { return this.#telefono; }
  get estado() { return this.#estado; }
  get creadoPor() { return this.#creadoPor; }
  get creadoEn() { return this.#creadoEn; }

  set documento(valor) {
    if (typeof valor !== 'string' || !valor.trim()) {
      throw new ValidationError('documento', 'El documento del cliente es obligatorio');
    }
    const limpio = valor.trim();
    if (limpio.length > 20) {
      throw new ValidationError('documento', 'El documento no puede exceder 20 caracteres');
    }
    this.#documento = limpio;
  }

  set nombre(valor) {
    if (typeof valor !== 'string' || !valor.trim()) {
      throw new ValidationError('nombre', 'El nombre del cliente es obligatorio');
    }
    const limpio = valor.trim();
    if (limpio.length > 120) {
      throw new ValidationError('nombre', 'El nombre no puede exceder 120 caracteres');
    }
    this.#nombre = limpio;
  }

  set direccion(valor) {
    if (typeof valor !== 'string' || !valor.trim()) {
      throw new ValidationError('direccion', 'La dirección es obligatoria');
    }
    const limpio = valor.trim();
    if (limpio.length > 200) {
      throw new ValidationError('direccion', 'La dirección no puede exceder 200 caracteres');
    }
    this.#direccion = limpio;
  }

  set ciudad(valor) {
    if (typeof valor !== 'string' || !valor.trim()) {
      throw new ValidationError('ciudad', 'La ciudad es obligatoria');
    }
    const limpio = valor.trim();
    if (limpio.length > 80) {
      throw new ValidationError('ciudad', 'La ciudad no puede exceder 80 caracteres');
    }
    this.#ciudad = limpio;
  }

  set latitud(valor) {
    if (valor === null || valor === undefined || valor === '') {
      this.#latitud = null;
      return;
    }
    const num = Number(valor);
    if (!Number.isFinite(num) || num < -90 || num > 90) {
      throw new ValidationError('latitud', 'La latitud debe estar entre -90 y 90 grados');
    }
    this.#latitud = Number(num.toFixed(6));
  }

  set longitud(valor) {
    if (valor === null || valor === undefined || valor === '') {
      this.#longitud = null;
      return;
    }
    const num = Number(valor);
    if (!Number.isFinite(num) || num < -180 || num > 180) {
      throw new ValidationError('longitud', 'La longitud debe estar entre -180 y 180 grados');
    }
    this.#longitud = Number(num.toFixed(6));
  }

  set telefono(valor) {
    if (valor === null || valor === undefined || valor === '') {
      this.#telefono = null;
      return;
    }
    const limpio = String(valor).trim();
    if (limpio.length > 20) {
      throw new ValidationError('telefono', 'El teléfono no puede exceder 20 caracteres');
    }
    this.#telefono = limpio;
  }

  toJSON() {
    const base = {
      id: this.#id,
      documento: this.#documento,
      nombre: this.#nombre,
      direccion: this.#direccion,
      ciudad: this.#ciudad,
      latitud: this.#latitud,
      longitud: this.#longitud,
      telefono: this.#telefono,
      creado_en: this.#creadoEn
    };
    if (this.#servicios !== undefined) {
      base.servicios = this.#servicios;
    }
    return base;
  }
}
