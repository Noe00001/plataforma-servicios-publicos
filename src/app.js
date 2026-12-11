import express from 'express';
import cors from 'cors';
import { env } from './config/env.js';
import { crearRutasApi } from './routes/index.js';
import {
  asignarContextoPeticion,
  rutaNoEncontrada,
  manejadorErrores
} from './middlewares/errorHandler.js';

export function crearApp({ servicios, jwtSecretProvider } = {}) {
  const app = express();

  app.disable('x-powered-by');
  app.use(asignarContextoPeticion);
  app.use(
    cors({
      origin: env.corsOrigin,
      methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization']
    })
  );
  app.use(express.json({ limit: '250kb' }));

  app.get('/', (_req, res) => {
    res.status(200).json({
      servicio: 'srv-servicios',
      estado: 'activo'
    });
  });

  app.use('/api', crearRutasApi({ servicios, jwtSecretProvider }));

  app.use(rutaNoEncontrada);
  app.use(manejadorErrores);

  return app;
}
