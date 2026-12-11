import { Router } from 'express';
import { AuthController } from '../controllers/AuthController.js';
import { crearMiddlewareVerificarToken } from '../middlewares/auth.js';
import { env } from '../config/env.js';

export function crearRutasAuth({
  authService,
  jwtSecretProvider = () => env.jwtSecret
} = {}) {
  const router = Router();
  const controller = new AuthController(authService);
  const verificarToken = crearMiddlewareVerificarToken(jwtSecretProvider);

  router.get('/google', controller.iniciarGoogle);
  router.get('/google/callback', controller.callbackGoogle);
  router.post('/oauth/token', controller.canjearToken);
  router.get('/oauth/resultado', controller.mostrarResultadoOAuth);
  router.get('/perfil', verificarToken, controller.obtenerPerfil);

  return router;
}
