import { ValidationError } from '../errors/AppError.js';

export function validarParametroId(nombreParametro = 'id') {
  return (req, _res, next) => {
    const raw = String(req.params[nombreParametro] ?? '').trim();
    if (!/^[1-9]\d*$/.test(raw)) {
      return next(
        new ValidationError(
          nombreParametro,
          `El parámetro ${nombreParametro} debe ser un entero positivo`
        )
      );
    }
    req.params[nombreParametro] = Number(raw);
    next();
  };
}
