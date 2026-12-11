import { API_URLS, peticionJson } from './httpClient.js';

export const serviciosApi = {
  listarTodos() {
    return peticionJson(API_URLS.servicios, '/api/servicios');
  },
  listarPorCliente(clienteId) {
    return peticionJson(API_URLS.servicios, `/api/servicios/cliente/${clienteId}`);
  },
  crear(datos) {
    return peticionJson(API_URLS.servicios, '/api/servicios', {
      method: 'POST',
      body: datos
    });
  },
  actualizar(id, datos) {
    return peticionJson(API_URLS.servicios, `/api/servicios/${id}`, {
      method: 'PUT',
      body: datos
    });
  },
  eliminar(id) {
    return peticionJson(API_URLS.servicios, `/api/servicios/${id}`, {
      method: 'DELETE'
    });
  }
};
