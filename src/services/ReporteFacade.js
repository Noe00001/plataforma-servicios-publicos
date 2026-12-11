import { ServiciosClient } from './ServiciosClient.js';
import { IaService } from './IaService.js';
import { GeneradorReporteFactory } from '../pdf/GeneradorReporteFactory.js';

/**
 * Patrón Facade: simplifica la generación de reportes orquestando la consulta
 * HTTP hacia srv-servicios, la generación de textos con IA y el renderizado PDF
 * en stream sin almacenar archivos temporales en disco.
 */
export class ReporteFacade {
  #serviciosClient;
  #iaService;

  constructor({
    serviciosClient = new ServiciosClient(),
    iaService = new IaService()
  } = {}) {
    this.#serviciosClient = serviciosClient;
    this.#iaService = iaService;
  }

  async prepararReporteFactura(facturaId, token, correoCuenta) {
    // 1. Obtener datos completos antes de emitir encabezados PDF
    const datos = await this.#serviciosClient.obtenerDetalleFactura(facturaId, token);
    const generador = GeneradorReporteFactory.crear('factura');
    const periodo = datos?.consumo?.periodo || 'periodo';
    const nombreArchivo = `factura_${facturaId}_${periodo}.pdf`;

    return {
      nombreArchivo,
      escribirPdf: (writableStream) =>
        generador.generarEnStream(writableStream, { datos, correoCuenta })
    };
  }

  async prepararReporteConsumos(clienteId, token, correoCuenta) {
    // 1. Obtener datos e invocar IA antes de emitir encabezados PDF
    const datos = await this.#serviciosClient.obtenerHistorialConsumos(clienteId, token);
    const resultadoIa = await this.#iaService.explicarConsumo(datos);
    const generador = GeneradorReporteFactory.crear('consumos');
    const nombreArchivo = `historial_consumos_cliente_${clienteId}.pdf`;

    return {
      nombreArchivo,
      escribirPdf: (writableStream) =>
        generador.generarEnStream(writableStream, {
          datos,
          textoIa: resultadoIa.texto,
          correoCuenta
        })
    };
  }

  async prepararReportePqrs(token, correoCuenta) {
    // 1. Obtener PQRS y borradores IA antes de emitir encabezados PDF
    const pqrs = await this.#serviciosClient.obtenerPqrs(token);
    const borradoresIa = await this.#iaService.generarBorradoresPqrs(pqrs);
    const generador = GeneradorReporteFactory.crear('pqrs');
    const fecha = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Bogota' }).format(
      new Date()
    );
    const nombreArchivo = `reporte_pqrs_${fecha}.pdf`;

    return {
      nombreArchivo,
      escribirPdf: (writableStream) =>
        generador.generarEnStream(writableStream, {
          pqrs,
          borradoresIa,
          correoCuenta
        })
    };
  }
}
