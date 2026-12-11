import crypto from 'node:crypto';
import { AppError } from '../errors/AppError.js';

export function asignarContextoPeticion(req, res, next) {
  req.requestId = crypto.randomUUID();
  res.setHeader('X-Request-Id', req.requestId);
  next();
}

export function rutaNoEncontrada(req, res) {
  res.status(404).json({
    error: `Ruta no encontrada: ${req.method} ${req.originalUrl}`
  });
}

export function manejadorErrores(err, req, res, _next) {
  const reqId = req.requestId || 'sin-id';

  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({
      error: 'El cuerpo JSON enviado tiene un formato inválido',
      campo: 'body'
    });
  }

  if (err instanceof AppError) {
    const cuerpo = { error: err.message };
    if (err.campo) {
      cuerpo.campo = err.campo;
    }
    if (err.statusCode >= 500) {
      console.error(`[${reqId}] Error operacional ${err.statusCode}:`, err.message);
    }
    return res.status(err.statusCode).json(cuerpo);
  }

  // Traducción de códigos de error SQLSTATE de PostgreSQL
  if (err && typeof err.code === 'string') {
    console.error(`[${reqId}] Error PostgreSQL (${err.code}):`, err.message);
    if (err.code === '23505') {
      return res.status(409).json({
        error: 'Conflicto: ya existe un registro activo con esos mismos valores únicos'
      });
    }
    if (err.code === '23503') {
      const esEliminacion = req.method === 'DELETE';
      return res.status(esEliminacion ? 409 : 400).json({
        error: esEliminacion
          ? 'No se puede eliminar el registro porque tiene información asociada'
          : 'El registro relacionado indicado no existe'
      });
    }
    if (err.code === '23514' || err.code === '22P02') {
      return res.status(400).json({
        error: 'Uno o más valores enviados no cumplen las reglas de validación'
      });
    }
  }

  console.error(`[${reqId}] Error interno no controlado:`, err);
  return res.status(500).json({
    error: 'Error interno'
  });
}
