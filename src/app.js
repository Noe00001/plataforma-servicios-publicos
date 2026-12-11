import express from 'express';
import cors from 'cors';
import { env } from './config/env.js';
import { crearRutasReportes } from './routes/reportesRoutes.js';
import {
  asignarContextoPeticion,
  rutaNoEncontrada,
  manejadorErrores
} from './middlewares/errorHandler.js';

export function crearApp({ reporteFacade, jwtSecretProvider } = {}) {
  const app = express();

  app.disable('x-powered-by');
  app.use(asignarContextoPeticion);
  app.use(
    cors({
      origin: env.corsOrigin,
      methods: ['GET', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
      exposedHeaders: ['Content-Disposition']
    })
  );
  app.use(express.json({ limit: '50kb' }));

  app.get('/', (_req, res) => {
    res.status(200).json({
      servicio: 'srv-reportes',
      estado: 'activo'
    });
  });

  app.use('/api/reportes', crearRutasReportes({ reporteFacade, jwtSecretProvider }));

  app.use(rutaNoEncontrada);
  app.use(manejadorErrores);

  return app;
}
