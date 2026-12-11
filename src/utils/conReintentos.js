/**
 * Patrón Decorator: envuelve una función asíncrona añadiendo capacidad
 * transparente de reintentos con retroceso lineal ante fallas transitorias.
 */
export function conReintentos(fn, { reintentos = 1, esperaMs = 150 } = {}) {
  return async function funcionDecorada(...args) {
    let ultimoError;
    for (let intento = 0; intento <= reintentos; intento += 1) {
      try {
        return await fn(...args);
      } catch (err) {
        ultimoError = err;
        if (err?.noReintentar || intento === reintentos) {
          throw err;
        }
        if (esperaMs > 0) {
          await new Promise((resolve) => setTimeout(resolve, esperaMs * (intento + 1)));
        }
      }
    }
    throw ultimoError;
  };
}
