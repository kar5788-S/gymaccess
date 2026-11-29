// Sprint 6 (R-59): estado del servicio, sin versiones ni datos del servidor.

import { consultar } from '../config/db.js';
import { codigosError } from '../utils/errors.js';
import { responderError, responderExito } from '../utils/responses.js';
import { resumirError } from '../utils/registro-errores.js';

export async function estado(_req, res) {
  const modo = process.env.NODE_ENV === 'production' ? 'produccion' : 'desarrollo';
  try {
    await consultar('SELECT 1');
  } catch (error) {
    console.error('[health] La base de datos no responde:', resumirError(error).code);
    return responderError(
      res,
      503,
      codigosError.SERVICIO_NO_DISPONIBLE,
      'El servicio no está disponible. Intente de nuevo más tarde.'
    );
  }
  return responderExito(res, { modo, baseDatos: 'ok' }, 'Servicio disponible.');
}
