import { env } from '../config/env.js';

export const TEXTO_IA_RESPALDO =
  'El texto sugerido por IA no está disponible en este momento.';

/**
 * Patrón Adapter: encapsula el formato de petición y respuesta de Google Gemini
 * entregando al dominio un objeto uniforme { texto, proveedor, disponible }.
 */
export class GeminiAdapter {
  #config;
  #fetchFn;

  constructor({ config = env, fetchFn = globalThis.fetch } = {}) {
    this.#config = config;
    this.#fetchFn = fetchFn;
  }

  async generarTexto(prompt, { temperatura = 0.3, maxTokens = 400 } = {}) {
    if (!this.#config.aiApiKey || !this.#config.aiApiUrl) {
      console.warn('[GeminiAdapter] AI_API_KEY no configurada; se utiliza texto de respaldo.');
      return {
        texto: TEXTO_IA_RESPALDO,
        proveedor: 'Respaldo',
        disponible: false
      };
    }

    try {
      const respuesta = await this.#fetchFn(this.#config.aiApiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': this.#config.aiApiKey
        },
        body: JSON.stringify({
          contents: [
            {
              parts: [{ text: prompt }]
            }
          ],
          generationConfig: {
            temperature: temperatura,
            maxOutputTokens: maxTokens
          }
        }),
        signal: AbortSignal.timeout(this.#config.aiTimeoutMs)
      });

      if (!respuesta.ok) {
        console.warn(`[GeminiAdapter] Proveedor IA respondió HTTP ${respuesta.status}`);
        return {
          texto: TEXTO_IA_RESPALDO,
          proveedor: 'Respaldo',
          disponible: false
        };
      }

      const data = await respuesta.json();
      const textoExtraido = data?.candidates?.[0]?.content?.parts
        ?.map((p) => p?.text || '')
        .join('')
        .trim();

      if (!textoExtraido) {
        console.warn('[GeminiAdapter] Respuesta de Gemini sin contenido textual');
        return {
          texto: TEXTO_IA_RESPALDO,
          proveedor: 'Respaldo',
          disponible: false
        };
      }

      return {
        texto: textoExtraido,
        proveedor: 'Google Gemini',
        disponible: true
      };
    } catch (err) {
      console.warn(`[GeminiAdapter] Falla controlada al invocar IA: ${err.message}`);
      return {
        texto: TEXTO_IA_RESPALDO,
        proveedor: 'Respaldo',
        disponible: false
      };
    }
  }
}
