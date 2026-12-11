import { FacturaService } from '../services/FacturaService.js';

export class FacturaController {
  #service;

  constructor(service = new FacturaService()) {
    this.#service = service;
  }

  listarTodas = async (_req, res, next) => {
    try {
      const facturas = await this.#service.listarTodas();
      res.status(200).json(facturas);
    } catch (err) {
      next(err);
    }
  };

  listarPorCliente = async (req, res, next) => {
    try {
      const facturas = await this.#service.listarPorCliente(req.params.clienteId);
      res.status(200).json(facturas);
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

  generar = async (req, res, next) => {
    try {
      const creada = await this.#service.generar(req.body);
      res.status(201).json(creada);
    } catch (err) {
      next(err);
    }
  };

  pagar = async (req, res, next) => {
    try {
      const pagada = await this.#service.pagar(req.params.id);
      res.status(200).json(pagada);
    } catch (err) {
      next(err);
    }
  };
}
