import { API_URLS, peticionJson } from './httpClient.js';

export const clientesApi = {
  listar() {
    return peticionJson(API_URLS.servicios, '/api/clientes');
  },
  obtenerDetalle(id) {
    return peticionJson(API_URLS.servicios, `/api/clientes/${id}`);
  },
  crear(datos) {
    return peticionJson(API_URLS.servicios, '/api/clientes', {
      method: 'POST',
      body: datos
    });
  },
  actualizar(id, datos) {
    return peticionJson(API_URLS.servicios, `/api/clientes/${id}`, {
      method: 'PUT',
      body: datos
    });
  },
  eliminar(id) {
    return peticionJson(API_URLS.servicios, `/api/clientes/${id}`, {
      method: 'DELETE'
    });
  }
};
