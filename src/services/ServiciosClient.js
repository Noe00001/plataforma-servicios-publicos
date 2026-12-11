import { env } from '../config/env.js';
import {
  NotFoundError,
  UnauthorizedError,
  UpstreamError,
  ValidationError
} from '../errors/AppError.js';

export class ServiciosClient {
  #config;
  #fetchFn;

  constructor({ config = env, fetchFn = globalThis.fetch } = {}) {
    this.#config = config;
    this.#fetchFn = fetchFn;
  }

  async #consultar(ruta, token) {
    const url = `${this.#config.serviciosApiUrl}${ruta}`;
    let respuesta;
    try {
      respuesta = await this.#fetchFn(url, {
        method: 'GET',
        headers: {
          Accept: 'application/json',
          Authorization: `Bearer ${token}`
        },
        signal: AbortSignal.timeout(this.#config.serviciosTimeoutMs)
      });
    } catch (err) {
      const esTimeout = err?.name === 'TimeoutError' || err?.name === 'AbortError';
      throw new UpstreamError(
        esTimeout
          ? 'Tiempo de espera agotado al consultar el microservicio de servicios públicos'
          : 'No fue posible establecer conexión con el microservicio de servicios públicos',
        esTimeout ? 503 : 502
      );
    }

    if (respuesta.status === 401) {
      throw new UnauthorizedError('El microservicio de servicios rechazó el token JWT');
    }
    if (respuesta.status === 404) {
      let msg = 'El recurso solicitado no existe';
      try {
        const body = await respuesta.json();
        if (body?.error) msg = body.error;
      } catch {
        // Ignorar error de parseo en 404
      }
      throw new NotFoundError(msg);
    }
    if (respuesta.status === 400) {
      let msg = 'Parámetros inválidos al consultar datos del reporte';
      try {
        const body = await respuesta.json();
        if (body?.error) msg = body.error;
      } catch {
        // Ignorar
      }
      throw new ValidationError('parametro', msg);
    }
    if (!respuesta.ok) {
      throw new UpstreamError(
        `El microservicio de servicios públicos respondió con estado ${respuesta.status}`,
        respuesta.status === 503 ? 503 : 502
      );
    }

    try {
      return await respuesta.json();
    } catch {
      throw new UpstreamError(
        'El microservicio de servicios públicos devolvió una respuesta inválida',
        502
      );
    }
  }

  obtenerDetalleFactura(facturaId, token) {
    return this.#consultar(`/api/facturas/${facturaId}/detalle`, token);
  }

  obtenerHistorialConsumos(clienteId, token) {
    return this.#consultar(`/api/consumos/cliente/${clienteId}`, token);
  }

  obtenerPqrs(token) {
    return this.#consultar('/api/pqrs', token);
  }
}
