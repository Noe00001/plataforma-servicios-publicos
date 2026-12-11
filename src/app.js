import express from 'express';
import cors from 'cors';
import { env } from './config/env.js';
import { crearRutasAuth } from './routes/authRoutes.js';
import {
  asignarContextoPeticion,
  rutaNoEncontrada,
  manejadorErrores
} from './middlewares/errorHandler.js';

export function crearApp({ authService, jwtSecretProvider } = {}) {
  const app = express();

  app.disable('x-powered-by');
  app.use(asignarContextoPeticion);
  app.use(
    cors({
      origin: env.corsOrigin,
      methods: ['GET', 'POST', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization']
    })
  );
  app.use(express.json({ limit: '100kb' }));

  app.get('/', (_req, res) => {
    res.status(200).json({
      servicio: 'srv-autenticacion',
      estado: 'activo'
    });
  });

  app.use('/api/auth', crearRutasAuth({ authService, jwtSecretProvider }));

  app.use(rutaNoEncontrada);
  app.use(manejadorErrores);

  return app;
}
