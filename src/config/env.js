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
  port: Number(process.env.PORT) || 3002,
  jwtSecret: process.env.JWT_SECRET || '',
  corsOrigin: parseCorsOrigins(process.env.CORS_ORIGIN || '*'),
  serviciosApiUrl: (process.env.SERVICIOS_API_URL || 'http://localhost:3000').replace(/\/+$/, ''),
  serviciosTimeoutMs: Number(process.env.SERVICIOS_TIMEOUT_MS) || 60000,
  aiApiUrl:
    process.env.AI_API_URL ||
    'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent',
  aiApiKey: process.env.AI_API_KEY || '',
  aiTimeoutMs: Number(process.env.AI_TIMEOUT_MS) || 20000
});

export function validarConfiguracionCritica() {
  const faltantes = [];
  if (!env.jwtSecret) faltantes.push('JWT_SECRET');
  if (!env.serviciosApiUrl) faltantes.push('SERVICIOS_API_URL');
  if (faltantes.length > 0) {
    console.warn(`[srv-reportes] Variables pendientes de configurar: ${faltantes.join(', ')}`);
  }
}
