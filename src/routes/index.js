import { Router } from 'express';
import { crearMiddlewareVerificarToken } from '../middlewares/auth.js';
import { validarParametroId } from '../middlewares/validate.js';
import { env } from '../config/env.js';
import { ClienteController } from '../controllers/ClienteController.js';
import { ServicioController } from '../controllers/ServicioController.js';
import { ConsumoController } from '../controllers/ConsumoController.js';
import { FacturaController } from '../controllers/FacturaController.js';
import { PqrsController } from '../controllers/PqrsController.js';

export function crearRutasApi({
  servicios = {},
  jwtSecretProvider = () => env.jwtSecret
} = {}) {
  const api = Router();
  const verificarToken = crearMiddlewareVerificarToken(jwtSecretProvider);

  const clienteCtrl = new ClienteController(servicios.clienteService);
  const servicioCtrl = new ServicioController(servicios.servicioService);
  const consumoCtrl = new ConsumoController(servicios.consumoService);
  const facturaCtrl = new FacturaController(servicios.facturaService);
  const pqrsCtrl = new PqrsController(servicios.pqrsService);

  api.use(verificarToken);

  // Clientes
  api.get('/clientes', clienteCtrl.listar);
  api.get('/clientes/:id', validarParametroId('id'), clienteCtrl.obtenerDetalle);
  api.post('/clientes', clienteCtrl.crear);
  api.put('/clientes/:id', validarParametroId('id'), clienteCtrl.actualizar);
  api.delete('/clientes/:id', validarParametroId('id'), clienteCtrl.eliminar);

  // Servicios contratados
  api.get('/servicios', servicioCtrl.listarTodos);
  api.get(
    '/servicios/cliente/:clienteId',
    validarParametroId('clienteId'),
    servicioCtrl.listarPorCliente
  );
  api.post('/servicios', servicioCtrl.crear);
  api.put('/servicios/:id', validarParametroId('id'), servicioCtrl.actualizar);
  api.delete('/servicios/:id', validarParametroId('id'), servicioCtrl.eliminar);

  // Consumos
  api.get(
    '/consumos/servicio/:servicioId',
    validarParametroId('servicioId'),
    consumoCtrl.listarPorServicio
  );
  api.get(
    '/consumos/cliente/:clienteId',
    validarParametroId('clienteId'),
    consumoCtrl.obtenerHistorialCliente
  );
  api.post('/consumos', consumoCtrl.registrar);
  api.put('/consumos/:id', validarParametroId('id'), consumoCtrl.actualizar);
  api.delete('/consumos/:id', validarParametroId('id'), consumoCtrl.eliminar);

  // Facturas
  api.get('/facturas', facturaCtrl.listarTodas);
  api.get(
    '/facturas/cliente/:clienteId',
    validarParametroId('clienteId'),
    facturaCtrl.listarPorCliente
  );
  api.get(
    '/facturas/:id/detalle',
    validarParametroId('id'),
    facturaCtrl.obtenerDetalle
  );
  api.post('/facturas', facturaCtrl.generar);
  api.put('/facturas/:id/pagar', validarParametroId('id'), facturaCtrl.pagar);

  // PQRS
  api.get('/pqrs', pqrsCtrl.listar);
  api.get('/pqrs/:id', validarParametroId('id'), pqrsCtrl.obtenerPorId);
  api.post('/pqrs', pqrsCtrl.crear);
  api.put('/pqrs/:id/responder', validarParametroId('id'), pqrsCtrl.responder);

  return api;
}
