try {
  process.loadEnvFile?.();
} catch {
  // En producción (Render) las variables provienen del entorno del contenedor
}

function parseCorsOrigins(raw) {
  if (!raw || raw.trim() === '*') return '*';
  const list = raw.split(',').map((o) => o.trim()).filter(Boolean);
  return list.length === 1 ? list[0] : list;
}

export const env = Object.freeze({
  port: Number(process.env.PORT) || 3001,
  databaseUrl: process.env.DATABASE_URL || '',
  googleClientId: process.env.GOOGLE_CLIENT_ID || '',
  googleClientSecret: process.env.GOOGLE_CLIENT_SECRET || '',
  googleRedirectUri: process.env.GOOGLE_REDIRECT_URI || '',
  appRedirectUrl: process.env.APP_REDIRECT_URL || '',
  jwtSecret: process.env.JWT_SECRET || '',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '2h',
  corsOrigin: parseCorsOrigins(process.env.CORS_ORIGIN || '*')
});

export function validarConfiguracionCritica() {
  const faltantes = [];
  if (!env.databaseUrl) faltantes.push('DATABASE_URL');
  if (!env.jwtSecret) faltantes.push('JWT_SECRET');
  if (faltantes.length > 0) {
    console.warn(`[srv-autenticacion] Variables pendientes de configurar: ${faltantes.join(', ')}`);
  }
}
