// Rutas y cuerpos de las llamadas de privacidad (contracts/api.md). Las
// páginas sustituyen este módulo en sus pruebas, así que aquí se comprueba.

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiFetch } from './http.js';
import {
  aceptarAviso,
  miConsentimiento,
  obtenerHistorial,
  revocarBiometrico,
} from './privacidad.api.js';

vi.mock('./http.js', () => ({ apiFetch: vi.fn() }));

beforeEach(() => {
  apiFetch.mockReset();
  apiFetch.mockResolvedValue({ exito: true, datos: { ok: true }, mensaje: 'Hecho.' });
});

describe('historial de consentimientos', () => {
  it('consulta el historial del cliente', async () => {
    await expect(obtenerHistorial('t', '7')).resolves.toEqual({ ok: true });

    expect(apiFetch).toHaveBeenCalledWith('/api/clientes/7/consentimientos/historial', {
      token: 't',
    });
  });
});

describe('revocación biométrica', () => {
  it('envía la confirmación y devuelve datos y mensaje', async () => {
    await expect(revocarBiometrico('t', '7')).resolves.toMatchObject({
      datos: { ok: true },
      mensaje: 'Hecho.',
    });

    expect(apiFetch).toHaveBeenCalledWith(
      '/api/clientes/7/consentimientos/biometricos/revocacion',
      { metodo: 'POST', datos: { confirmar: true }, token: 't' }
    );
  });
});

describe('consentimiento propio del personal', () => {
  it('consulta el estado con el token', async () => {
    await expect(miConsentimiento('t')).resolves.toEqual({ ok: true });

    expect(apiFetch).toHaveBeenCalledWith('/api/privacidad/mi-consentimiento', { token: 't' });
  });

  it('acepta indicando la versión', async () => {
    await aceptarAviso('t', 2);

    expect(apiFetch).toHaveBeenCalledWith('/api/privacidad/mi-consentimiento', {
      metodo: 'POST',
      datos: { acepta: true, version_aviso: 2 },
      token: 't',
    });
  });
});
