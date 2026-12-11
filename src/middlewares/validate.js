import { ValidationError } from '../errors/AppError.js';

export function parsearEnteroPositivo(valor, nombreCampo = 'id') {
  const str = String(valor ?? '').trim();
  if (!/^[1-9]\d*$/.test(str)) {
    throw new ValidationError(
      nombreCampo,
      `El identificador ${nombreCampo} debe ser un número entero positivo`
    );
  }
  const num = Number(str);
  if (!Number.isSafeInteger(num) || num <= 0) {
    throw new ValidationError(
      nombreCampo,
      `El identificador ${nombreCampo} está fuera de rango`
    );
  }
  return num;
}

export function validarParametroId(nombreParametro = 'id') {
  return (req, _res, next) => {
    try {
      req.params[nombreParametro] = parsearEnteroPositivo(
        req.params[nombreParametro],
        nombreParametro
      );
      next();
    } catch (err) {
      next(err);
    }
  };
}
