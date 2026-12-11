import { AuthService } from '../services/AuthService.js';

export class AuthController {
  #authService;

  constructor(authService = new AuthService()) {
    this.#authService = authService;
  }

  iniciarGoogle = async (_req, res, next) => {
    try {
      const urlAutorizacion = await this.#authService.iniciarLoginGoogle();
      res.redirect(302, urlAutorizacion);
    } catch (err) {
      next(err);
    }
  };

  callbackGoogle = async (req, res, next) => {
    try {
      const { code, state, error } = req.query;
      const { redirectUrl } = await this.#authService.procesarCallbackGoogle({
        code,
        state,
        error
      });
      res.redirect(302, redirectUrl);
    } catch (err) {
      next(err);
    }
  };

  canjearToken = async (req, res, next) => {
    try {
      const { codigo } = req.body || {};
      const resultado = await this.#authService.canjearCodigoPorToken(codigo);
      res.status(200).json(resultado);
    } catch (err) {
      next(err);
    }
  };

  mostrarResultadoOAuth = (req, res) => {
    const codigo = typeof req.query.codigo === 'string' ? req.query.codigo : null;
    const error = typeof req.query.error === 'string' ? req.query.error : null;

    if (error) {
      return res.status(200).json({
        estado: 'cancelado',
        error,
        mensaje: 'El proceso de inicio de sesión con Google fue cancelado o denegado.'
      });
    }

    return res.status(200).json({
      estado: codigo ? 'codigo_recibido' : 'sin_codigo',
      codigo,
      instruccion: 'Envíe POST /api/auth/oauth/token con el cuerpo JSON { "codigo": "..." } en máximo 5 minutos.'
    });
  };

  obtenerPerfil = async (req, res, next) => {
    try {
      const perfil = await this.#authService.obtenerPerfil(req.usuario.id);
      res.status(200).json(perfil);
    } catch (err) {
      next(err);
    }
  };
}
