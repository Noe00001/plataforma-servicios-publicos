try {
  process.loadEnvFile?.();
} catch {
  // En producción (Render) las variables provienen del entorno
}

function parseCorsOrigins(raw) {
  if (!raw || raw.trim() === '*') return '*';
  const list = raw.split(',').map((o) => o.trim()).filter(Boolean);
  return list.length === 1 ? list[0] : list;
}

export const env = Object.freeze({
  port: Number(process.env.PORT) || 3000,
  databaseUrl: process.env.DATABASE_URL || '',
  jwtSecret: process.env.JWT_SECRET || '',
  corsOrigin: parseCorsOrigins(process.env.CORS_ORIGIN || '*'),
  weatherApiBaseUrl:
    process.env.WEATHER_API_BASE_URL || 'https://archive-api.open-meteo.com/v1/archive',
  geocodingApiBaseUrl:
    process.env.GEOCODING_API_BASE_URL || 'https://geocoding-api.open-meteo.com/v1/search',
  externalApiTimeoutMs: Number(process.env.EXTERNAL_API_TIMEOUT_MS) || 4000,
  cbFailureThreshold: Number(process.env.CB_FAILURE_THRESHOLD) || 3,
  cbResetTimeoutMs: Number(process.env.CB_RESET_TIMEOUT_MS) || 60000
});

export function validarConfiguracionCritica() {
  const faltantes = [];
  if (!env.databaseUrl) faltantes.push('DATABASE_URL');
  if (!env.jwtSecret) faltantes.push('JWT_SECRET');
  if (faltantes.length > 0) {
    console.warn(`[srv-servicios] Variables pendientes de configurar: ${faltantes.join(', ')}`);
  }
}
