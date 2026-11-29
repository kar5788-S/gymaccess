// Llamadas de privacidad y consentimiento (Sprint 5).

import { apiFetch } from './http.js';

export async function obtenerAviso() {
  const cuerpo = await apiFetch('/api/privacidad/aviso');
  return cuerpo.datos;
}

// Consentimiento propio del personal (administrador, recepcionista y
// entrenador).
export async function miConsentimiento(token) {
  const cuerpo = await apiFetch('/api/privacidad/mi-consentimiento', { token });
  return cuerpo.datos;
}

export async function aceptarAviso(token, version) {
  const cuerpo = await apiFetch('/api/privacidad/mi-consentimiento', {
    metodo: 'POST',
    datos: { acepta: true, version_aviso: version },
    token,
  });
  return cuerpo.datos;
}

// Estados de consentimiento de un cliente (administrador y recepcionista).
export async function obtenerConsentimientos(token, clienteId) {
  const cuerpo = await apiFetch(`/api/clientes/${clienteId}/consentimientos`, { token });
  return cuerpo.datos;
}

// Historial completo de consentimientos (solo administrador).
export async function obtenerHistorial(token, clienteId) {
  const cuerpo = await apiFetch(`/api/clientes/${clienteId}/consentimientos/historial`, {
    token,
  });
  return cuerpo.datos;
}

// Solo administrador. Devuelve también el mensaje del servidor, que indica si
// además se eliminó un rostro.
export async function revocarBiometrico(token, clienteId) {
  return apiFetch(`/api/clientes/${clienteId}/consentimientos/biometricos/revocacion`, {
    metodo: 'POST',
    datos: { confirmar: true },
    token,
  });
}

export async function registrarConsentimiento(token, clienteId, { tipo, acepta, version_aviso }) {
  const cuerpo = await apiFetch(`/api/clientes/${clienteId}/consentimientos`, {
    metodo: 'POST',
    datos: { tipo, acepta, version_aviso },
    token,
  });
  return cuerpo.datos;
}
