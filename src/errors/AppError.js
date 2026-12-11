export class AppError extends Error {
  constructor(mensaje, statusCode = 500, campo = null) {
    super(mensaje);
    this.name = this.constructor.name;
    this.statusCode = statusCode;
    this.campo = campo;
    this.esOperacional = true;
  }
}

export class ValidationError extends AppError {
  constructor(campo, mensaje) {
    super(mensaje, 400, campo);
  }
}

export class UnauthorizedError extends AppError {
  constructor(mensaje = 'No autorizado: token requerido o inválido') {
    super(mensaje, 401);
  }
}

export class NotFoundError extends AppError {
  constructor(mensaje = 'Recurso no encontrado') {
    super(mensaje, 404);
  }
}

export class UpstreamError extends AppError {
  constructor(mensaje = 'El servicio de datos no está disponible en este momento', statusCode = 502) {
    super(mensaje, statusCode);
  }
}
