import { API_URLS, peticionJson } from './httpClient.js';

export const consumosApi = {
  listarPorServicio(servicioId) {
    return peticionJson(API_URLS.servicios, `/api/consumos/servicio/${servicioId}`);
  },
  obtenerHistorialCliente(clienteId) {
    return peticionJson(API_URLS.servicios, `/api/consumos/cliente/${clienteId}`);
  },
  registrar(datos) {
    return peticionJson(API_URLS.servicios, '/api/consumos', {
      method: 'POST',
      body: datos
    });
  },
  actualizar(id, datos) {
    return peticionJson(API_URLS.servicios, `/api/consumos/${id}`, {
      method: 'PUT',
      body: datos
    });
  },
  eliminar(id) {
    return peticionJson(API_URLS.servicios, `/api/consumos/${id}`, {
      method: 'DELETE'
    });
  }
};
