import postgres from 'postgres';
import { env } from './env.js';
import { AppError } from '../errors/AppError.js';

/**
 * Patrón Singleton: administra una única instancia compartida del pool de conexiones
 * hacia Supabase para evitar agotar conexiones en modo session pooler.
 */
class DatabasePool {
  static #instancia = null;

  static obtenerInstancia() {
    if (!env.databaseUrl) {
      throw new AppError('Configuración de base de datos no disponible', 500);
    }

    if (!DatabasePool.#instancia) {
      const esLocalSinSsl =
        (env.databaseUrl.includes('localhost') || env.databaseUrl.includes('127.0.0.1')) &&
        !env.databaseUrl.includes('sslmode=require');

      DatabasePool.#instancia = postgres(env.databaseUrl, {
        ssl: esLocalSinSsl ? false : 'require',
        max: 10,
        idle_timeout: 20,
        connect_timeout: 15,
        prepare: false
      });
    }

    return DatabasePool.#instancia;
  }
}

export function getSql() {
  return DatabasePool.obtenerInstancia();
}
