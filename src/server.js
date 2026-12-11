import { env, validarConfiguracionCritica } from './config/env.js';
import { crearApp } from './app.js';

process.on('unhandledRejection', (razon) => {
  console.error('[srv-autenticacion] Promesa rechazada no manejada:', razon);
});

process.on('uncaughtException', (error) => {
  console.error('[srv-autenticacion] Excepción no capturada:', error);
});

validarConfiguracionCritica();

const app = crearApp();

app.listen(env.port, () => {
  console.log(`[srv-autenticacion] Escuchando en el puerto ${env.port}`);
});
