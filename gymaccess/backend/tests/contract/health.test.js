// Sprint 6 (FR-007, R-59): verificación pública del servicio.

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';

const consultar = vi.hoisted(() => vi.fn());

vi.mock('../../src/config/db.js', () => ({
  pool: {},
  consultar,
  ejecutar: vi.fn(),
  consultarCon: vi.fn(),
  ejecutarCon: vi.fn(),
}));

import app from '../../src/app.js';

beforeEach(() => {
  consultar.mockReset();
  consultar.mockResolvedValue([{ 1: 1 }]);
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe('GET /api/health', () => {
  it('responde 200 sin autenticación cuando la base contesta', async () => {
    const res = await request(app).get('/api/health');

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      exito: true,
      datos: { modo: 'desarrollo', baseDatos: 'ok' },
      mensaje: 'Servicio disponible.',
    });
    expect(consultar).toHaveBeenCalledWith('SELECT 1');
  });

  it('informa el modo de producción', async () => {
    vi.stubEnv('NODE_ENV', 'production');

    const res = await request(app).get('/api/health');

    expect(res.body.datos.modo).toBe('produccion');
  });

  it('responde 503 sin detalles cuando la base no contesta', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    consultar.mockRejectedValue(
      Object.assign(new Error('connect ECONNREFUSED 10.0.0.1:3306'), {
        code: 'ECONNREFUSED',
      })
    );

    const res = await request(app).get('/api/health');

    expect(res.status).toBe(503);
    expect(res.body).toEqual({
      exito: false,
      error: {
        codigo: 'SERVICIO_NO_DISPONIBLE',
        mensaje: 'El servicio no está disponible. Intente de nuevo más tarde.',
      },
    });
    expect(JSON.stringify(res.body)).not.toContain('10.0.0.1');
  });
});
