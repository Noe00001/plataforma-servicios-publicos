import { Router } from 'express';
import { ReporteController } from '../controllers/ReporteController.js';
import { crearMiddlewareVerificarToken } from '../middlewares/auth.js';
import { validarParametroId } from '../middlewares/validate.js';
import { env } from '../config/env.js';

export function crearRutasReportes({
  reporteFacade,
  jwtSecretProvider = () => env.jwtSecret
} = {}) {
  const router = Router();
  const verificarToken = crearMiddlewareVerificarToken(jwtSecretProvider);
  const controller = new ReporteController(reporteFacade);

  router.use(verificarToken);

  router.get('/factura/:facturaId', validarParametroId('facturaId'), controller.descargarFactura);
  router.get('/consumos/:clienteId', validarParametroId('clienteId'), controller.descargarConsumos);
  router.get('/pqrs', controller.descargarPqrs);

  return router;
}
