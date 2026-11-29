// Autenticación: valida el encabezado Authorization: Bearer <token> (R-06).
// `autenticar` exige además al personal el aviso de privacidad aceptado
// (R-51), de modo que toda ruta protegida queda cerrada por defecto.

import { verificarToken } from '../config/jwt.js';
import { AppError, codigosError } from '../utils/errors.js';
import { exigirAvisoAceptado } from './consentimiento.js';

export function autenticarToken(req, res, next) {
  const cabecera = req.headers.authorization || '';
  const [tipo, token] = cabecera.split(' ');

  if (tipo !== 'Bearer' || !token) {
    return next(
      new AppError(
        codigosError.NO_AUTENTICADO,
        'Debe iniciar sesión para acceder.',
        401
      )
    );
  }

  try {
    const payload = verificarToken(token);
    req.usuario = {
      id: payload.sub,
      nombre: payload.nombre,
      email: payload.email,
      rol: payload.rol,
    };
    return next();
  } catch {
    return next(
      new AppError(
        codigosError.NO_AUTENTICADO,
        'La sesión es inválida o ha expirado. Inicie sesión de nuevo.',
        401
      )
    );
  }
}

// Solo las rutas del consentimiento propio usan `autenticarToken` a secas.
export const autenticar = [autenticarToken, exigirAvisoAceptado];
