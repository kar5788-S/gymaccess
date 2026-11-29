// Control del personal (R-51, FR-018): administrador, recepcionista y
// entrenador no usan ningún módulo sin la versión vigente del aviso aceptada.
// El rol cliente no se ve afectado. Si el aviso no está disponible, la
// comprobación falla cerrada con 503.

import { estadoDeUsuario, ROLES_PERSONAL } from '../services/consentimiento.service.js';
import { AppError, codigosError } from '../utils/errors.js';

export async function exigirAvisoAceptado(req, res, next) {
  if (!ROLES_PERSONAL.includes(req.usuario.rol)) return next();

  try {
    const { requiere_aceptacion: pendiente } = await estadoDeUsuario(req.usuario.id);
    if (pendiente) {
      return next(
        new AppError(
          codigosError.AVISO_NO_ACEPTADO,
          'Debe aceptar el aviso de privacidad para continuar.',
          403
        )
      );
    }
    return next();
  } catch (error) {
    return next(error);
  }
}
