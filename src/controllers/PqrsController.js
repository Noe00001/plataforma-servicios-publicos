import { PqrsService } from '../services/PqrsService.js';
import { parsearEnteroPositivo } from '../middlewares/validate.js';

export class PqrsController {
  #service;

  constructor(service = new PqrsService()) {
    this.#service = service;
  }

  listar = async (req, res, next) => {
    try {
      const clienteId = req.query.clienteId
        ? parsearEnteroPositivo(req.query.clienteId, 'clienteId')
        : null;
      const lista = await this.#service.listar(clienteId);
      res.status(200).json(lista);
    } catch (err) {
      next(err);
    }
  };

  obtenerPorId = async (req, res, next) => {
    try {
      const pqrs = await this.#service.obtenerPorId(req.params.id);
      res.status(200).json(pqrs);
    } catch (err) {
      next(err);
    }
  };

  crear = async (req, res, next) => {
    try {
      const creada = await this.#service.crear(req.body);
      res.status(201).json(creada);
    } catch (err) {
      next(err);
    }
  };

  responder = async (req, res, next) => {
    try {
      const respondida = await this.#service.responder(req.params.id, req.body);
      res.status(200).json(respondida);
    } catch (err) {
      next(err);
    }
  };
}
