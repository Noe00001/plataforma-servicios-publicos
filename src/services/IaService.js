import { GeminiAdapter, TEXTO_IA_RESPALDO } from '../adapters/GeminiAdapter.js';

const MAX_PQRS_ABIERTAS_IA = 10;

function extraerJsonSeguro(texto) {
  if (!texto) return null;
  const limpio = texto
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/, '')
    .trim();
  try {
    return JSON.parse(limpio);
  } catch {
    const inicio = limpio.indexOf('{');
    const fin = limpio.lastIndexOf('}');
    if (inicio !== -1 && fin > inicio) {
      try {
        return JSON.parse(limpio.slice(inicio, fin + 1));
      } catch {
        return null;
      }
    }
    return null;
  }
}

export class IaService {
  #adapter;

  constructor(adapter = new GeminiAdapter()) {
    this.#adapter = adapter;
  }

  async explicarConsumo({ cliente, consumos }) {
    if (!Array.isArray(consumos) || consumos.length === 0) {
      return {
        texto: 'El cliente aún no cuenta con registros históricos de consumo para generar análisis con IA.',
        disponible: false
      };
    }

    const tablaTexto = consumos
      .slice(0, 24)
      .map((c) => {
        const temp = c.temperatura_prom !== null && c.temperatura_prom !== undefined
          ? `${c.temperatura_prom} °C`
          : 'N/D';
        const prec = c.precipitacion_prom !== null && c.precipitacion_prom !== undefined
          ? `${c.precipitacion_prom} mm`
          : 'N/D';
        return `${c.periodo} | ${c.tipo_servicio} | ${c.lectura} ${c.unidad || ''} | Temp: ${temp} | Precip: ${prec}`;
      })
      .join('\n');

    const prompt = [
      'Eres un asesor técnico de una empresa de servicios públicos en Colombia.',
      `Con estos datos reales del cliente ${cliente.nombre} en la ciudad de ${cliente.ciudad}:`,
      'Periodo | Servicio | Lectura | Temperatura promedio | Precipitación',
      tablaTexto,
      'Redacta en español claro, en un máximo de 120 palabras y sin viñetas con asteriscos:',
      '1) Una explicación breve de la tendencia de consumo relacionándola con las variables climáticas registradas.',
      '2) Una recomendación concreta y práctica de ahorro en el hogar u oficina.',
      'No inventes cifras ni fechas que no aparezcan en la tabla.'
    ].join('\n');

    const resultado = await this.#adapter.generarTexto(prompt, {
      temperatura: 0.25,
      maxTokens: 320
    });

    return {
      texto: resultado.texto.replace(/\*\*/g, '').trim(),
      disponible: resultado.disponible
    };
  }

  async generarBorradoresPqrs(listaPqrs) {
    if (!Array.isArray(listaPqrs) || listaPqrs.length === 0) {
      return {};
    }

    const abiertas = listaPqrs
      .filter((p) => p.estado === 'abierta')
      .slice(0, MAX_PQRS_ABIERTAS_IA);

    if (abiertas.length === 0) {
      return {};
    }

    const listadoCasos = abiertas
      .map(
        (p) =>
          `ID=${p.id} | Tipo=${p.tipo} | Servicio=${p.tipo_servicio || 'General'} | Cliente=${p.cliente_nombre || 'Titular'} | Asunto="${p.asunto}" | Descripción="${String(p.descripcion).slice(0, 260)}"`
      )
      .join('\n');

    const prompt = [
      'Eres un analista de atención al usuario de una empresa de servicios públicos en Colombia.',
      'Para cada una de las siguientes PQRS abiertas, redacta un borrador de respuesta cordial, formal y empático en español (máximo 65 palabras por caso) para que un funcionario humano lo revise antes de enviarlo.',
      'Reglas estrictas: no prometas compensaciones económicas ni ajustes automáticos de tarifa, y no inventes datos técnicos no mencionados.',
      'Responde ÚNICAMENTE con un objeto JSON válido donde cada clave sea el ID numérico en texto y el valor sea el borrador correspondiente. Ejemplo: {"1": "Estimado usuario..."}',
      'Casos abiertos:',
      listadoCasos
    ].join('\n');

    const resultado = await this.#adapter.generarTexto(prompt, {
      temperatura: 0.25,
      maxTokens: 900
    });

    const borradores = {};
    const parseado = resultado.disponible ? extraerJsonSeguro(resultado.texto) : null;

    for (const p of listaPqrs.filter((item) => item.estado === 'abierta')) {
      const textoCaso = parseado && typeof parseado[String(p.id)] === 'string'
        ? parseado[String(p.id)].replace(/\*\*/g, '').trim()
        : null;
      borradores[p.id] = textoCaso || TEXTO_IA_RESPALDO;
    }

    return borradores;
  }
}
