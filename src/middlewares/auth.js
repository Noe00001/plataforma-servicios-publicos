import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { UnauthorizedError, AppError } from '../errors/AppError.js';

export function crearMiddlewareVerificarToken(jwtSecretProvider = () => env.jwtSecret) {
  return function verificarToken(req, _res, next) {
    try {
      const authHeader = req.headers.authorization;
      if (!authHeader || typeof authHeader !== 'string' || !authHeader.startsWith('Bearer ')) {
        throw new UnauthorizedError('Token de autenticación requerido (formato Bearer)');
      }

      const token = authHeader.slice(7).trim();
      if (!token) {
        throw new UnauthorizedError('Token de autenticación vacío');
      }

      const secret = jwtSecretProvider();
      if (!secret) {
        throw new AppError('Configuración JWT ausente en el servidor', 500);
      }

      const payload = jwt.verify(token, secret, { algorithms: ['HS256'] });
      const cuentaId = Number(payload.sub);
      if (!Number.isInteger(cuentaId) || cuentaId <= 0 || !payload.correo) {
        throw new UnauthorizedError('Contenido del token JWT inválido');
      }

      req.usuario = {
        id: cuentaId,
        correo: payload.correo,
        nombre: payload.nombre || null
      };
      req.tokenRaw = token;
      next();
    } catch (err) {
      if (err instanceof AppError) {
        return next(err);
      }
      if (err.name === 'TokenExpiredError') {
        return next(new UnauthorizedError('La sesión ha expirado; inicie sesión nuevamente'));
      }
      return next(new UnauthorizedError('Token de autenticación inválido o alterado'));
    }
  };
}

export const verificarToken = crearMiddlewareVerificarToken();
