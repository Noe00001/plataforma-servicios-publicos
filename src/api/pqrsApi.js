import { API_URLS, peticionJson } from './httpClient.js';

export const pqrsApi = {
  listar(clienteId = '') {
    const query = clienteId ? `?clienteId=${encodeURIComponent(clienteId)}` : '';
    return peticionJson(API_URLS.servicios, `/api/pqrs${query}`);
  },
  obtenerPorId(id) {
    return peticionJson(API_URLS.servicios, `/api/pqrs/${id}`);
  },
  crear(datos) {
    return peticionJson(API_URLS.servicios, '/api/pqrs', {
      method: 'POST',
      body: datos
    });
  },
  responder(id, respuesta) {
    return peticionJson(API_URLS.servicios, `/api/pqrs/${id}/responder`, {
      method: 'PUT',
      body: { respuesta }
    });
  }
};
