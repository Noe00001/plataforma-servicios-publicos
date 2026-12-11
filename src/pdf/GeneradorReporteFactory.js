import { AppError } from '../errors/AppError.js';
import { GeneradorFacturaPdf } from './GeneradorFacturaPdf.js';
import { GeneradorConsumosPdf } from './GeneradorConsumosPdf.js';
import { GeneradorPqrsPdf } from './GeneradorPqrsPdf.js';

/**
 * Patrón Factory Method: instancia el generador PDF específico según el tipo
 * de reporte solicitado sin acoplar la fachada a clases concretas.
 */
export class GeneradorReporteFactory {
  static crear(tipoReporte) {
    switch (tipoReporte) {
      case 'factura':
        return new GeneradorFacturaPdf();
      case 'consumos':
        return new GeneradorConsumosPdf();
      case 'pqrs':
        return new GeneradorPqrsPdf();
      default:
        throw new AppError(`Tipo de reporte no soportado: ${tipoReporte}`, 400);
    }
  }
}
