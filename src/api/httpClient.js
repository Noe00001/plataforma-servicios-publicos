const TOKEN_KEY = 'psp_jwt_token';

export const API_URLS = Object.freeze({
  auth: (import.meta.env.VITE_AUTH_API_URL || 'http://localhost:3001').replace(/\/+$/, ''),
  servicios: (import.meta.env.VITE_SERVICIOS_API_URL || 'http://localhost:3000').replace(/\/+$/, ''),
  reportes: (import.meta.env.VITE_REPORTES_API_URL || 'http://localhost:3002').replace(/\/+$/, '')
});

const ETIQUETAS_CAMPOS = Object.freeze({
  documento: 'documento',
  nombre: 'nombre',
  direccion: 'dirección',
  ciudad: 'ciudad',
  telefono: 'teléfono',
  latitud: 'latitud',
  longitud: 'longitud',
  cliente_id: 'cliente',
  servicio_id: 'servicio contratado',
  tipo: 'tipo',
  numero_medidor: 'número de medidor',
  fecha_inicio: 'fecha de inicio',
  periodo: 'periodo',
  fecha_lectura: 'fecha de lectura',
  lectura: 'lectura',
  consumoId: 'consumo',
  asunto: 'asunto',
  descripcion: 'descripción',
  respuesta: 'respuesta',
  codigo: 'código de autorización'
});

export function obtenerTokenGuardado() {
  return localStorage.getItem(TOKEN_KEY);
}

export function guardarToken(token) {
  localStorage.setItem(TOKEN_KEY, token);
}

export function limpiarToken() {
  localStorage.removeItem(TOKEN_KEY);
}

export function formatearMensajeError(payload, status) {
  if (payload && typeof payload === 'object' && payload.error) {
    if (payload.campo) {
      const etiqueta = ETIQUETAS_CAMPOS[payload.campo] || payload.campo;
      return `Error en el campo "${etiqueta}": ${payload.error}`;
    }
    return payload.error;
  }
  if (status === 401) return 'Su sesión expiró o no es válida. Inicie sesión nuevamente.';
  if (status === 404) return 'El registro solicitado no fue encontrado.';
  if (status === 409) return 'Operación rechazada por conflicto con datos existentes.';
  if (status === 502 || status === 503) {
    return 'Uno de los microservicios no está disponible temporalmente. Intente en unos segundos.';
  }
  return 'Ocurrió un error inesperado al procesar la solicitud.';
}

let peticionesLentasActivas = 0;

function iniciarMonitorDespertar() {
  let disparoEvento = false;
  const timer = setTimeout(() => {
    disparoEvento = true;
    peticionesLentasActivas += 1;
    window.dispatchEvent(new CustomEvent('api:waking', { detail: { activo: true } }));
  }, 3200);

  return () => {
    clearTimeout(timer);
    if (disparoEvento) {
      peticionesLentasActivas = Math.max(0, peticionesLentasActivas - 1);
      if (peticionesLentasActivas === 0) {
        window.dispatchEvent(new CustomEvent('api:waking', { detail: { activo: false } }));
      }
    }
  };
}

export async function peticionJson(baseUrl, ruta, { method = 'GET', body, requiereAuth = true, timeoutMs = 65000 } = {}) {
  const finalizarMonitor = iniciarMonitorDespertar();
  const headers = { Accept: 'application/json' };

  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  if (requiereAuth) {
    const token = obtenerTokenGuardado();
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
  }

  try {
    const respuesta = await fetch(`${baseUrl}${ruta}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(timeoutMs)
    });

    const texto = await respuesta.text();
    let datos = null;
    if (texto) {
      try {
        datos = JSON.parse(texto);
      } catch {
        datos = null;
      }
    }

    if (!respuesta.ok) {
      if (respuesta.status === 401 && requiereAuth) {
        limpiarToken();
        window.dispatchEvent(new CustomEvent('auth:unauthorized'));
      }
      const error = new Error(formatearMensajeError(datos, respuesta.status));
      error.status = respuesta.status;
      error.campo = datos?.campo || null;
      throw error;
    }

    return datos;
  } catch (err) {
    if (err.name === 'TimeoutError' || err.name === 'AbortError') {
      throw new Error('Tiempo de espera agotado al contactar el servidor. Es posible que el servicio en la nube esté despertando; intente de nuevo.');
    }
    if (err instanceof TypeError) {
      throw new Error('No fue posible conectar con el servidor. Verifique su conexión o que el microservicio esté encendido.');
    }
    throw err;
  } finally {
    finalizarMonitor();
  }
}

export async function descargarArchivoPdf(baseUrl, ruta, nombrePorDefecto) {
  const finalizarMonitor = iniciarMonitorDespertar();
  const token = obtenerTokenGuardado();
  const headers = {};
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  try {
    const respuesta = await fetch(`${baseUrl}${ruta}`, {
      method: 'GET',
      headers,
      signal: AbortSignal.timeout(70000)
    });

    if (!respuesta.ok) {
      if (respuesta.status === 401) {
        limpiarToken();
        window.dispatchEvent(new CustomEvent('auth:unauthorized'));
      }
      let datosError = null;
      try {
        datosError = await respuesta.json();
      } catch {
        datosError = null;
      }
      throw new Error(formatearMensajeError(datosError, respuesta.status));
    }

    const disposition = respuesta.headers.get('Content-Disposition') || '';
    const coincidencia = disposition.match(/filename="?([^";]+)"?/i);
    const nombreArchivo = coincidencia?.[1] || nombrePorDefecto;

    const blob = await respuesta.blob();
    const urlTemporal = window.URL.createObjectURL(blob);
    const enlace = document.createElement('a');
    enlace.href = urlTemporal;
    enlace.download = nombreArchivo;
    document.body.appendChild(enlace);
    enlace.click();
    enlace.remove();
    setTimeout(() => window.URL.revokeObjectURL(urlTemporal), 1500);

    return nombreArchivo;
  } catch (err) {
    if (err.name === 'TimeoutError' || err.name === 'AbortError') {
      throw new Error('Tiempo de espera agotado generando el PDF. Intente nuevamente.');
    }
    throw err;
  } finally {
    finalizarMonitor();
  }
}
