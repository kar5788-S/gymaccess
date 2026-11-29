// Sprint 6 (FR-010, R-57): el origen permitido viene de la configuración.

import { afterEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';

const ORIGEN = 'https://gimnasio.example.app';

// `app.js` lee el entorno al importarse: cada caso lo carga de nuevo.
async function cabeceraPara(entorno, origenSolicitud) {
  vi.resetModules();
  vi.stubEnv('NODE_ENV', entorno.NODE_ENV ?? 'test');
  vi.stubEnv('CORS_ORIGEN', entorno.CORS_ORIGEN ?? '');
  const { default: app } = await import('../../src/app.js');
  const res = await request(app).get('/api/ruta-inexistente').set('Origin', origenSolicitud);
  return res.headers['access-control-allow-origin'];
}

afterEach(() => vi.unstubAllEnvs());

// La primera importación de la aplicación puede tardar más que el límite por
// defecto cuando corre toda la suite.
describe('CORS', { timeout: 30000 }, () => {
  it('autoriza el origen configurado', async () => {
    const cabecera = await cabeceraPara({ CORS_ORIGEN: ORIGEN }, ORIGEN);

    expect(cabecera).toBe(ORIGEN);
  });

  it.each(['http://localhost:5173', 'https://ajeno.example.com'])(
    'no autoriza el origen %s cuando hay otro configurado',
    async (origenAjeno) => {
      const cabecera = await cabeceraPara({ CORS_ORIGEN: ORIGEN }, origenAjeno);

      expect(cabecera).toBe(ORIGEN);
      expect(cabecera).not.toBe(origenAjeno);
    }
  );

  it('en desarrollo sin variable autoriza el frontend local', async () => {
    const cabecera = await cabeceraPara(
      { NODE_ENV: 'development' },
      'http://localhost:5173'
    );

    expect(cabecera).toBe('http://localhost:5173');
  });

  it('en producción sin variable no autoriza ningún origen', async () => {
    const cabecera = await cabeceraPara(
      { NODE_ENV: 'production' },
      'http://localhost:5173'
    );

    expect(cabecera).toBeUndefined();
  });
});
