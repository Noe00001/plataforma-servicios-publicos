import { ValidationError } from '../errors/AppError.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export class Cuenta {
  #id;
  #correo;
  #nombre;
  #fotoUrl;
  #googleSub;
  #creadoEn;
  #ultimoIngreso;

  constructor({
    id = null,
    correo,
    nombre = null,
    foto_url = null,
    fotoUrl = null,
    google_sub = null,
    googleSub = null,
    creado_en = null,
    ultimo_ingreso = null
  }) {
    this.#id = id !== null && id !== undefined ? Number(id) : null;
    this.correo = correo;
    this.nombre = nombre;
    this.fotoUrl = fotoUrl ?? foto_url;
    this.googleSub = googleSub ?? google_sub;
    this.#creadoEn = creado_en;
    this.#ultimoIngreso = ultimo_ingreso;
  }

  get id() {
    return this.#id;
  }

  get correo() {
    return this.#correo;
  }

  set correo(valor) {
    if (typeof valor !== 'string' || !valor.trim()) {
      throw new ValidationError('correo', 'El correo electrónico es obligatorio');
    }
    const limpio = valor.trim().toLowerCase();
    if (limpio.length > 150 || !EMAIL_REGEX.test(limpio)) {
      throw new ValidationError('correo', 'El correo electrónico no tiene un formato válido (máx. 150 caracteres)');
    }
    this.#correo = limpio;
  }

  get nombre() {
    return this.#nombre;
  }

  set nombre(valor) {
    if (valor === null || valor === undefined || valor === '') {
      this.#nombre = null;
      return;
    }
    const limpio = String(valor).trim();
    if (limpio.length > 120) {
      throw new ValidationError('nombre', 'El nombre no puede superar 120 caracteres');
    }
    this.#nombre = limpio;
  }

  get fotoUrl() {
    return this.#fotoUrl;
  }

  set fotoUrl(valor) {
    if (valor === null || valor === undefined || valor === '') {
      this.#fotoUrl = null;
      return;
    }
    const limpio = String(valor).trim();
    if (limpio.length > 500) {
      throw new ValidationError('foto_url', 'La URL de la foto no puede superar 500 caracteres');
    }
    this.#fotoUrl = limpio;
  }

  get googleSub() {
    return this.#googleSub;
  }

  set googleSub(valor) {
    if (valor === null || valor === undefined || valor === '') {
      this.#googleSub = null;
      return;
    }
    const limpio = String(valor).trim();
    if (limpio.length > 64) {
      throw new ValidationError('google_sub', 'El identificador de Google excede 64 caracteres');
    }
    this.#googleSub = limpio;
  }

  get creadoEn() {
    return this.#creadoEn;
  }

  get ultimoIngreso() {
    return this.#ultimoIngreso;
  }

  /**
   * Expone únicamente los datos públicos del perfil (oculta google_sub y metadatos internos).
   */
  toJSON() {
    return {
      id: this.#id,
      correo: this.#correo,
      nombre: this.#nombre,
      foto_url: this.#fotoUrl
    };
  }
}
