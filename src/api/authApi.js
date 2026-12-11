import { API_URLS, peticionJson } from './httpClient.js';

export const authApi = {
  obtenerUrlLoginGoogle() {
    return `${API_URLS.auth}/api/auth/google`;
  },
  canjearCodigo(codigo) {
    return peticionJson(API_URLS.auth, '/api/auth/oauth/token', {
      method: 'POST',
      body: { codigo },
      requiereAuth: false
    });
  },
  obtenerPerfil() {
    return peticionJson(API_URLS.auth, '/api/auth/perfil');
  }
};
