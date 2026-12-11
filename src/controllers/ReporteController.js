import { ReporteFacade } from '../services/ReporteFacade.js';

export class ReporteController {
  #facade;

  constructor(facade = new ReporteFacade()) {
    this.#facade = facade;
  }

  #enviarPdf(res, { nombreArchivo, escribirPdf }) {
    res.status(200);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${nombreArchivo}"`);
    escribirPdf(res);
  }

  descargarFactura = async (req, res, next) => {
    try {
      const resultado = await this.#facade.prepararReporteFactura(
        req.params.facturaId,
        req.tokenRaw,
        req.usuario.correo
      );
      this.#enviarPdf(res, resultado);
    } catch (err) {
      next(err);
    }
  };

  descargarConsumos = async (req, res, next) => {
    try {
      const resultado = await this.#facade.prepararReporteConsumos(
        req.params.clienteId,
        req.tokenRaw,
        req.usuario.correo
      );
      this.#enviarPdf(res, resultado);
    } catch (err) {
      next(err);
    }
  };

  descargarPqrs = async (req, res, next) => {
    try {
      const resultado = await this.#facade.prepararReportePqrs(
        req.tokenRaw,
        req.usuario.correo
      );
      this.#enviarPdf(res, resultado);
    } catch (err) {
      next(err);
    }
  };
}
