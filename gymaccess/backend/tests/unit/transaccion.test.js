import { beforeEach, describe, expect, it, vi } from 'vitest';

const conexion = vi.hoisted(() => ({
  beginTransaction: vi.fn(),
  commit: vi.fn(),
  rollback: vi.fn(),
  release: vi.fn(),
}));

vi.mock('../../src/config/db.js', () => ({
  pool: { getConnection: vi.fn(async () => conexion) },
}));

import { conTransaccion } from '../../src/utils/transaccion.js';

beforeEach(() => vi.clearAllMocks());

describe('transacciones', () => {
  it('confirma y libera la conexión al terminar bien', async () => {
    await expect(conTransaccion(async () => 'listo')).resolves.toBe('listo');

    expect(conexion.commit).toHaveBeenCalledOnce();
    expect(conexion.rollback).not.toHaveBeenCalled();
    expect(conexion.release).toHaveBeenCalledOnce();
  });

  it('revierte, libera y propaga el error original', async () => {
    await expect(
      conTransaccion(async () => {
        throw new Error('fallo');
      })
    ).rejects.toThrow('fallo');

    expect(conexion.commit).not.toHaveBeenCalled();
    expect(conexion.rollback).toHaveBeenCalledOnce();
    expect(conexion.release).toHaveBeenCalledOnce();
  });
});
