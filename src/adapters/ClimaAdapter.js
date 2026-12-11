import { env } from '../config/env.js';
import { CircuitBreaker } from '../utils/CircuitBreaker.js';
import { conReintentos } from '../utils/conReintentos.js';

function calcularRangoFechasArchivo(periodo, fechaLectura) {
  const [anio, mes] = periodo.split('-').map(Number);
  const ultimoDiaMes = new Date(Date.UTC(anio, mes, 0)).getUTCDate();
  const inicioMes = `${periodo}-01`;
  const finMes = `${periodo}-${String(ultimoDiaMes).padStart(2, '0')}`;

  // El archivo histórico de Open-Meteo consolida datos hasta ~2 días atrás
  const haceDosDias = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000);
  const limiteArchivo = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Bogota'
  }).format(haceDosDias);

  let fechaFin = finMes;
  if (fechaLectura && fechaLectura < fechaFin) {
    fechaFin = fechaLectura;
  }
  if (limiteArchivo < fechaFin) {
    fechaFin = limiteArchivo;
  }

  const fechaInicio = inicioMes <= fechaFin ? inicioMes : fechaFin;
  return { fechaInicio, fechaFin };
}

function promedioNumerosValidos(lista) {
  if (!Array.isArray(lista)) return null;
  const validos = lista.map(Number).filter((n) => Number.isFinite(n));
  if (validos.length === 0) return null;
  const suma = validos.reduce((acc, n) => acc + n, 0);
  return Number((suma / validos.length).toFixed(2));
}

function sumaNumerosValidos(lista) {
  if (!Array.isArray(lista)) return null;
  const validos = lista.map(Number).filter((n) => Number.isFinite(n));
  if (validos.length === 0) return null;
  const suma = validos.reduce((acc, n) => acc + n, 0);
  return Number(suma.toFixed(2));
}

/**
 * Patrón Adapter: desacopla el modelo de dominio del formato crudo de Open-Meteo
 * (tanto geocodificación como archivo meteorológico histórico), protegido con
 * Circuit Breaker y el Decorator conReintentos.
 */
export class ClimaAdapter {
  #config;
  #fetchFn;
  #circuitBreaker;

  constructor({
    config = env,
    fetchFn = globalThis.fetch,
    circuitBreaker = new CircuitBreaker({
      umbralFallos: config.cbFailureThreshold,
      tiempoReinicioMs: config.cbResetTimeoutMs
    })
  } = {}) {
    this.#config = config;
    this.#fetchFn = fetchFn;
    this.#circuitBreaker = circuitBreaker;
  }

  get estadoCircuito() {
    return this.#circuitBreaker.estado;
  }

  async geocodificarCiudad(ciudad) {
    if (!ciudad || typeof ciudad !== 'string') return null;

    const consultaConReintento = conReintentos(
      async () => {
        const url = new URL(this.#config.geocodingApiBaseUrl);
        url.searchParams.set('name', ciudad.trim());
        url.searchParams.set('country', 'CO');
        url.searchParams.set('count', '1');
        url.searchParams.set('language', 'es');

        const respuesta = await this.#fetchFn(url.toString(), {
          signal: AbortSignal.timeout(this.#config.externalApiTimeoutMs)
        });

        if (!respuesta.ok) {
          throw new Error(`Geocodificación Open-Meteo respondió HTTP ${respuesta.status}`);
        }

        const datos = await respuesta.json();
        const primerResultado = datos?.results?.[0];
        if (
          !primerResultado ||
          typeof primerResultado.latitude !== 'number' ||
          typeof primerResultado.longitude !== 'number'
        ) {
          return null;
        }

        return {
          latitud: Number(primerResultado.latitude.toFixed(6)),
          longitud: Number(primerResultado.longitude.toFixed(6))
        };
      },
      { reintentos: 1, esperaMs: 120 }
    );

    try {
      return await this.#circuitBreaker.ejecutar(consultaConReintento);
    } catch (err) {
      console.warn(`[ClimaAdapter] Falló geocodificación para "${ciudad}": ${err.message}`);
      return null;
    }
  }

  async consultarClimaPeriodo({ latitud, longitud, periodo, fechaLectura }) {
    if (latitud === null || latitud === undefined || longitud === null || longitud === undefined) {
      return {
        temperaturaPromedio: null,
        precipitacionPromedio: null,
        errorResumen: 'Cliente sin coordenadas geográficas disponibles'
      };
    }

    const { fechaInicio, fechaFin } = calcularRangoFechasArchivo(periodo, fechaLectura);

    const consultaConReintento = conReintentos(
      async () => {
        const url = new URL(this.#config.weatherApiBaseUrl);
        url.searchParams.set('latitude', String(latitud));
        url.searchParams.set('longitude', String(longitud));
        url.searchParams.set('start_date', fechaInicio);
        url.searchParams.set('end_date', fechaFin);
        url.searchParams.set('daily', 'temperature_2m_mean,precipitation_sum');
        url.searchParams.set('timezone', 'America/Bogota');

        const respuesta = await this.#fetchFn(url.toString(), {
          signal: AbortSignal.timeout(this.#config.externalApiTimeoutMs)
        });

        if (!respuesta.ok) {
          throw new Error(`Open-Meteo respondió HTTP ${respuesta.status}`);
        }

        const crudo = await respuesta.json();
        const temperaturas = crudo?.daily?.temperature_2m_mean;
        const precipitaciones = crudo?.daily?.precipitation_sum;

        return {
          temperaturaPromedio: promedioNumerosValidos(temperaturas),
          precipitacionPromedio: sumaNumerosValidos(precipitaciones),
          errorResumen: null
        };
      },
      { reintentos: 1, esperaMs: 150 }
    );

    try {
      return await this.#circuitBreaker.ejecutar(consultaConReintento);
    } catch (err) {
      const resumen = `Open-Meteo no disponible: ${err.message}`.slice(0, 200);
      console.warn(`[ClimaAdapter] ${resumen}`);
      return {
        temperaturaPromedio: null,
        precipitacionPromedio: null,
        errorResumen: resumen
      };
    }
  }
}
