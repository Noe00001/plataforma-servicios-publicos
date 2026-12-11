import { ServicioContratadoService } from '../services/ServicioContratadoService.js';

export class ServicioController {
  #service;

  constructor(service = new ServicioContratadoService()) {
    this.#service = service;
  }

  listarTodos = async (_req, res, next) => {
    try {
      const servicios = await this.#service.listarTodos();
      res.status(200).json(servicios);
    } catch (err) {
      next(err);
    }
  };

  listarPorCliente = async (req, res, next) => {
    try {
      const servicios = await this.#service.listarPorCliente(req.params.clienteId);
      res.status(200).json(servicios);
    } catch (err) {
      next(err);
    }
  };

  crear = async (req, res, next) => {
    try {
      const creado = await this.#service.crear(req.body);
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
