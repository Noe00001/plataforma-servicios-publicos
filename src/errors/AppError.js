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
  constructor(mensaje = 'No autorizado: token o credenciales inválidas') {
    super(mensaje, 401);
  }
}

export class NotFoundError extends AppError {
  constructor(mensaje = 'Recurso no encontrado') {
    super(mensaje, 404);
  }
}

export class ConflictError extends AppError {
  constructor(mensaje = 'Conflicto con el estado actual del recurso', campo = null) {
    super(mensaje, 409, campo);
  }
}

export class UpstreamError extends AppError {
  constructor(mensaje = 'Error al comunicarse con el proveedor externo', statusCode = 502) {
    super(mensaje, statusCode);
  }
}
