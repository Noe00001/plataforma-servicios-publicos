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

  if (res.headersSent) {
    console.error(`[${reqId}] Error posterior al envío de encabezados:`, err.message);
    return res.end();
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

  console.error(`[${reqId}] Error interno no controlado:`, err);
  return res.status(500).json({
    error: 'Error interno'
  });
}
