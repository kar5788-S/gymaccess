// El cliente HTTP avisa a la sesión cuando el servidor exige aceptar el
// aviso de privacidad, también a media sesión (FR-009, FR-018).

import { afterEach, describe, expect, it, vi } from 'vitest';
import { apiFetch } from './http.js';

const responder = (status, codigo) =>
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => ({
      ok: false,
      status,
      json: async () => ({ exito: false, error: { codigo, mensaje: 'Mensaje' } }),
    }))
  );

async function llamarEscuchando() {
  const escucha = vi.fn();
  window.addEventListener('aviso-pendiente', escucha);
  const error = await apiFetch('/api/clientes').catch((e) => e);
  window.removeEventListener('aviso-pendiente', escucha);
  return { escucha, error };
}

afterEach(() => vi.unstubAllGlobals());

describe('apiFetch sin conexión con el servidor', () => {
  it('lanza un error en español cuando falla la red', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        throw new TypeError('Failed to fetch');
      })
    );

    const error = await apiFetch('/api/clientes').catch((e) => e);

    expect(error.message).toBe(
      'No se pudo comunicar con el servidor. Intente de nuevo.'
    );
    expect(error.codigo).toBe('SIN_CONEXION');
  });
});

describe('apiFetch y el aviso de privacidad', () => {
  it('emite el evento aviso-pendiente ante AVISO_NO_ACEPTADO', async () => {
    responder(403, 'AVISO_NO_ACEPTADO');

    const { escucha, error } = await llamarEscuchando();

    expect(error.codigo).toBe('AVISO_NO_ACEPTADO');
    expect(escucha).toHaveBeenCalledTimes(1);
  });

  it('no lo emite ante otros errores', async () => {
    responder(403, 'SIN_PERMISO');

    const { escucha, error } = await llamarEscuchando();

    expect(error.codigo).toBe('SIN_PERMISO');
    expect(escucha).not.toHaveBeenCalled();
  });
});
