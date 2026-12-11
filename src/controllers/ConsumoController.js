import { ConsumoService } from '../services/ConsumoService.js';

export class ConsumoController {
  #service;

  constructor(service = new ConsumoService()) {
    this.#service = service;
  }

  listarPorServicio = async (req, res, next) => {
    try {
      const consumos = await this.#service.listarPorServicio(req.params.servicioId);
      res.status(200).json(consumos);
    } catch (err) {
      next(err);
    }
  };

  obtenerHistorialCliente = async (req, res, next) => {
    try {
      const historial = await this.#service.obtenerHistorialPorCliente(req.params.clienteId);
      res.status(200).json(historial);
    } catch (err) {
      next(err);
    }
  };

  registrar = async (req, res, next) => {
    try {
      const creado = await this.#service.registrar(req.body);
      res.status(201).json(creado);
    } catch (err) {
      next(err);
    }
  };

  actualizar = async (req, res, next) => {
    try {
      const actualizado = await this.#service.actualizar(req.params.id, req.body);
      res.status(200).json(actualizado);
    } catch (err) {
      next(err);
    }
  };

  eliminar = async (req, res, next) => {
    try {
      const resultado = await this.#service.eliminar(req.params.id);
      res.status(200).json(resultado);
    } catch (err) {
      next(err);
    }
  };
}
