import { API_URLS, descargarArchivoPdf } from './httpClient.js';

export const reportesApi = {
  descargarFactura(facturaId) {
    return descargarArchivoPdf(
      API_URLS.reportes,
      `/api/reportes/factura/${facturaId}`,
      `factura_${facturaId}.pdf`
    );
  },
  descargarConsumosCliente(clienteId) {
    return descargarArchivoPdf(
      API_URLS.reportes,
      `/api/reportes/consumos/${clienteId}`,
      `historial_consumos_cliente_${clienteId}.pdf`
    );
  },
  descargarPqrs() {
    return descargarArchivoPdf(
      API_URLS.reportes,
      '/api/reportes/pqrs',
      'reporte_pqrs.pdf'
    );
  }
};
