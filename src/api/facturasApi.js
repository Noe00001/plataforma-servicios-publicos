import { API_URLS, peticionJson } from './httpClient.js';

export const facturasApi = {
  listarTodas() {
    return peticionJson(API_URLS.servicios, '/api/facturas');
  },
  listarPorCliente(clienteId) {
    return peticionJson(API_URLS.servicios, `/api/facturas/cliente/${clienteId}`);
  },
  obtenerDetalle(id) {
    return peticionJson(API_URLS.servicios, `/api/facturas/${id}/detalle`);
  },
  generar(consumoId) {
    return peticionJson(API_URLS.servicios, '/api/facturas', {
      method: 'POST',
      body: { consumoId: Number(consumoId) }
    });
  },
  pagar(id) {
    return peticionJson(API_URLS.servicios, `/api/facturas/${id}/pagar`, {
      method: 'PUT'
    });
  }
};
