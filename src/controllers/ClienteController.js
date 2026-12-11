import { ClienteService } from '../services/ClienteService.js';

export class ClienteController {
  #service;

  constructor(service = new ClienteService()) {
    this.#service = service;
  }

  listar = async (_req, res, next) => {
    try {
      const clientes = await this.#service.listar();
      res.status(200).json(clientes);
    } catch (err) {
      next(err);
    }
  };

  obtenerDetalle = async (req, res, next) => {
    try {
      const detalle = await this.#service.obtenerDetalle(req.params.id);
      res.status(200).json(detalle);
    } catch (err) {
      next(err);
    }
  };

  crear = async (req, res, next) => {
    try {
      const creado = await this.#service.crear(req.body, req.usuario.id);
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
