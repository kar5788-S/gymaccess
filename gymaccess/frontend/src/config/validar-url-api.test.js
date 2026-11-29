// Sprint 6 (FR-002): la versión publicada nunca apunta a un entorno local.

import { describe, expect, it } from 'vitest';
import { validarUrlApi } from './validar-url-api.js';

const enVercel = (url) => () => validarUrlApi({ url, enVercel: true });

describe('validación de la dirección de la API al compilar', () => {
  it('acepta en Vercel una dirección https sin barra final', () => {
    expect(enVercel('https://api.example.com')).not.toThrow();
  });

  it.each([
    ['ausente', undefined],
    ['vacía', '   '],
    ['sin https', 'http://api.example.com'],
    ['con barra final', 'https://api.example.com/'],
    ['con localhost', 'https://localhost:4000'],
    ['con 127.0.0.1', 'https://127.0.0.1:4000'],
    ['mal formada', 'api.example.com'],
  ])('rechaza en Vercel una dirección %s', (_caso, url) => {
    expect(enVercel(url)).toThrow('VITE_API_URL');
  });

  it('no restringe la compilación fuera de Vercel', () => {
    expect(() => validarUrlApi({ url: undefined, enVercel: false })).not.toThrow();
  });
});
