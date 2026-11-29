// Controlador de consentimientos de un cliente (FR-013, FR-024).

import {
  estadosDeCliente,
  historialDeCliente,
  registrarParaCliente,
  revocarBiometrico,
} from '../services/consentimiento.service.js';
import { responderExito } from '../utils/responses.js';

export async function consultar(req, res, next) {
  try {
    const datos = await estadosDeCliente(req.params.id);
    return responderExito(res, datos);
  } catch (error) {
    return next(error);
  }
}

export async function consultarHistorial(req, res, next) {
  try {
    const datos = await historialDeCliente(req.params.id);
    return responderExito(res, datos);
  } catch (error) {
    return next(error);
  }
}

export async function registrar(req, res, next) {
  try {
    const { creado, datos } = await registrarParaCliente(req.params.id, req.body, req.usuario);
    return responderExito(
      res,
      datos,
      creado ? 'Consentimiento registrado.' : 'El consentimiento ya estaba vigente.',
      creado ? 201 : 200
    );
  } catch (error) {
    return next(error);
  }
}

export async function revocar(req, res, next) {
  try {
    const { rostroEliminado, datos } = await revocarBiometrico(req.params.id, req.usuario);
    return responderExito(
      res,
      datos,
      rostroEliminado
        ? 'Consentimiento biométrico revocado y rostro eliminado.'
        : 'Consentimiento biométrico revocado.'
    );
  } catch (error) {
    return next(error);
  }
}
