import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { Cuenta } from '../models/Cuenta.js';
import { CuentaRepository } from '../repositories/CuentaRepository.js';
import { OAuthStateRepository } from '../repositories/OAuthStateRepository.js';
import { CodigoRepository } from '../repositories/CodigoRepository.js';
import {
  AppError,
  ValidationError,
  UnauthorizedError,
  UpstreamError
} from '../errors/AppError.js';

const GOOGLE_AUTH_URL = 'https://accounts.google.com/o/oauth2/v2/auth';
const GOOGLE_TOKEN_URL = 'https://oauth2.googleapis.com/token';
const GOOGLE_USERINFO_URL = 'https://openidconnect.googleapis.com/v1/userinfo';

const STATE_TTL_MS = 10 * 60 * 1000; // 10 minutos
const CODIGO_TTL_MS = 5 * 60 * 1000; // 5 minutos máximo (requisito de seguridad)

export class AuthService {
  #cuentaRepo;
  #stateRepo;
  #codigoRepo;
  #config;
  #fetchFn;

  constructor({
    cuentaRepo = new CuentaRepository(),
    stateRepo = new OAuthStateRepository(),
    codigoRepo = new CodigoRepository(),
    config = env,
    fetchFn = globalThis.fetch
  } = {}) {
    this.#cuentaRepo = cuentaRepo;
    this.#stateRepo = stateRepo;
    this.#codigoRepo = codigoRepo;
    this.#config = config;
    this.#fetchFn = fetchFn;
  }

  #construirUrlRetorno(parametros) {
    const base = this.#config.appRedirectUrl || '/api/auth/oauth/resultado';
    if (base.startsWith('http://') || base.startsWith('https://')) {
      const url = new URL(base);
      for (const [clave, valor] of Object.entries(parametros)) {
        url.searchParams.set(clave, valor);
      }
      return url.toString();
    }
    const qs = new URLSearchParams(parametros).toString();
    const separador = base.includes('?') ? '&' : '?';
    return `${base}${separador}${qs}`;
  }

  async iniciarLoginGoogle() {
    if (!this.#config.googleClientId || !this.#config.googleRedirectUri) {
      throw new AppError('Credenciales de Google OAuth 2.0 no configuradas en el servidor', 500);
    }

    const state = crypto.randomBytes(32).toString('hex');
    const expiraEn = new Date(Date.now() + STATE_TTL_MS);
    await this.#stateRepo.guardar(state, expiraEn);

    const url = new URL(GOOGLE_AUTH_URL);
    url.searchParams.set('client_id', this.#config.googleClientId);
    url.searchParams.set('redirect_uri', this.#config.googleRedirectUri);
    url.searchParams.set('response_type', 'code');
    url.searchParams.set('scope', 'openid email profile');
    url.searchParams.set('state', state);
    url.searchParams.set('prompt', 'select_account');

    return url.toString();
  }

  async procesarCallbackGoogle({ code, state, error }) {
    if (error) {
      const motivo = error === 'access_denied' ? 'cancelado' : 'autenticacion_denegada';
      return { redirectUrl: this.#construirUrlRetorno({ error: motivo }) };
    }

    if (!state || typeof state !== 'string' || !state.trim()) {
      throw new ValidationError('state', 'El parámetro state de seguridad es obligatorio');
    }
    if (!code || typeof code !== 'string' || !code.trim()) {
      throw new ValidationError('code', 'El código de autorización es obligatorio');
    }

    const stateValido = await this.#stateRepo.consumir(state.trim());
    if (!stateValido) {
      throw new UnauthorizedError('El estado OAuth es inválido, expiró o ya fue utilizado');
    }

    if (!this.#config.googleClientId || !this.#config.googleClientSecret || !this.#config.googleRedirectUri) {
      throw new AppError('Configuración de Google OAuth incompleta en el servidor', 500);
    }

    let tokenResponse;
    try {
      tokenResponse = await this.#fetchFn(GOOGLE_TOKEN_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          code: code.trim(),
          client_id: this.#config.googleClientId,
          client_secret: this.#config.googleClientSecret,
          redirect_uri: this.#config.googleRedirectUri,
          grant_type: 'authorization_code'
        }),
        signal: AbortSignal.timeout(10000)
      });
    } catch {
      throw new UpstreamError('No fue posible contactar al servidor de autenticación de Google', 502);
    }

    if (!tokenResponse.ok) {
      throw new UnauthorizedError('Google rechazó el intercambio del código de autorización');
    }

    const tokenData = await tokenResponse.json();
    if (!tokenData.access_token) {
      throw new UnauthorizedError('Google no devolvió un token de acceso válido');
    }

    let userInfoResponse;
    try {
      userInfoResponse = await this.#fetchFn(GOOGLE_USERINFO_URL, {
        headers: { Authorization: `Bearer ${tokenData.access_token}` },
        signal: AbortSignal.timeout(10000)
      });
    } catch {
      throw new UpstreamError('No fue posible consultar los datos del usuario en Google', 502);
    }

    if (!userInfoResponse.ok) {
      throw new UpstreamError('Respuesta inválida al consultar perfil de Google', 502);
    }

    const userInfo = await userInfoResponse.json();
    if (!userInfo.email || userInfo.email_verified !== true) {
      throw new UnauthorizedError('La cuenta de Google no posee un correo electrónico verificado');
    }

    const nuevaCuenta = new Cuenta({
      correo: userInfo.email,
      nombre: userInfo.name || userInfo.email.split('@')[0],
      fotoUrl: userInfo.picture || null,
      googleSub: userInfo.sub || null
    });

    const cuentaPersistida = await this.#cuentaRepo.upsertPorCorreo(nuevaCuenta);

    const codigo = crypto.randomBytes(32).toString('hex');
    const expiraEn = new Date(Date.now() + CODIGO_TTL_MS);
    await this.#codigoRepo.crear({
      codigo,
      cuentaId: cuentaPersistida.id,
      expiraEn
    });

    return { redirectUrl: this.#construirUrlRetorno({ codigo }) };
  }

  async canjearCodigoPorToken(codigo) {
    if (typeof codigo !== 'string' || !codigo.trim()) {
      throw new ValidationError('codigo', 'El código de un solo uso es obligatorio');
    }
    if (codigo.trim().length > 128) {
      throw new ValidationError('codigo', 'El código supera la longitud permitida');
    }
    if (!this.#config.jwtSecret) {
      throw new AppError('Secreto JWT no configurado en el servidor', 500);
    }

    const cuentaId = await this.#codigoRepo.consumir(codigo.trim());
    if (!cuentaId) {
      throw new UnauthorizedError('El código es inválido, expiró o ya fue utilizado');
    }

    const cuenta = await this.#cuentaRepo.buscarPorId(cuentaId);
    if (!cuenta) {
      throw new UnauthorizedError('La cuenta asociada al código no existe');
    }

    const token = jwt.sign(
      {
        sub: String(cuenta.id),
        correo: cuenta.correo,
        nombre: cuenta.nombre
      },
      this.#config.jwtSecret,
      {
        algorithm: 'HS256',
        expiresIn: this.#config.jwtExpiresIn || '2h'
      }
    );

    return { token };
  }

  async obtenerPerfil(cuentaId) {
    const idNumerico = Number(cuentaId);
    if (!Number.isInteger(idNumerico) || idNumerico <= 0) {
      throw new UnauthorizedError('Identificador de cuenta inválido en el token');
    }

    const cuenta = await this.#cuentaRepo.buscarPorId(idNumerico);
    if (!cuenta) {
      throw new UnauthorizedError('La cuenta autenticada ya no existe');
    }

    return cuenta.toJSON();
  }
}
