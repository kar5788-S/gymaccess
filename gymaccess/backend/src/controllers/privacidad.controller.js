// Controlador de privacidad: aviso público (FR-001) y consentimiento propio
// del personal (FR-019).

import { obtenerAviso } from '../services/aviso.service.js';
import { aceptarPropio, estadoDeUsuario } from '../services/consentimiento.service.js';
import { responderExito } from '../utils/responses.js';

export function obtenerAvisoVigente(req, res, next) {
  try {
    return responderExito(res, obtenerAviso());
  } catch (error) {
    return next(error);
  }
}

export async function obtenerMiConsentimiento(req, res, next) {
  try {
    const datos = await estadoDeUsuario(req.usuario.id);
    return responderExito(res, datos);
  } catch (error) {
    return next(error);
  }
}

export async function aceptarMiConsentimiento(req, res, next) {
  try {
    const { creado, datos } = await aceptarPropio(req.body, req.usuario);
    return responderExito(
      res,
      datos,
      creado ? 'Aviso de privacidad aceptado.' : 'El consentimiento ya estaba vigente.',
      creado ? 201 : 200
    );
  } catch (error) {
    return next(error);
  }
}
