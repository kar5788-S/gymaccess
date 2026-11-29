// Manejo centralizado de errores (contracts/api.md, FR-002).
// Nunca se expone información técnica interna al usuario.

import { AppError, codigosError } from '../utils/errors.js';
import { resumirError } from '../utils/registro-errores.js';

export function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);

  if (err instanceof AppError) {
    const error = { codigo: err.codigo, mensaje: err.mensaje };
    if (err.detalles) error.detalles = err.detalles;
    return res.status(err.status).json({ exito: false, error });
  }

  // Cuerpo JSON mal formado: error del cliente. No se registra, porque el
  // error adjunta el cuerpo recibido (puede incluir contraseñas).
  if (err && err.type === 'entity.parse.failed') {
    return res.status(400).json({
      exito: false,
      error: {
        codigo: codigosError.VALIDACION,
        mensaje: 'El contenido de la solicitud no es válido.',
      },
    });
  }

  // Violación de unicidad u otra restricción de la base de datos.
  if (err && err.code === 'ER_DUP_ENTRY') {
    return res.status(409).json({
      exito: false,
      error: {
        codigo: codigosError.DUPLICADO,
        mensaje: 'El registro ya existe.',
      },
    });
  }

  // El detalle solo va al log del servidor, nunca al cliente, y sin datos
  // sensibles (Sprint 6, R-62).
  console.error('[error]', resumirError(err));
  return res.status(500).json({
    exito: false,
    error: {
      codigo: codigosError.ERROR_INTERNO,
      mensaje: 'Ocurrió un error interno. Intente de nuevo más tarde.',
    },
  });
}
