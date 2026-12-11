import { env, validarConfiguracionCritica } from './config/env.js';
import { crearApp } from './app.js';

process.on('unhandledRejection', (razon) => {
  console.error('[srv-reportes] Promesa rechazada no manejada:', razon);
});

process.on('uncaughtException', (error) => {
  console.error('[srv-reportes] Excepción no capturada:', error);
});

validarConfiguracionCritica();

const app = crearApp();

app.listen(env.port, () => {
  console.log(`[srv-reportes] Escuchando en el puerto ${env.port}`);
});
