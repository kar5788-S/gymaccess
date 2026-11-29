// Sprint 6 (FR-036, R-60): la sesión de MySQL usa el desfase del proceso.

import { describe, expect, it, vi } from 'vitest';

const pool = vi.hoisted(() => ({ on: vi.fn(), query: vi.fn(), execute: vi.fn() }));

vi.mock('mysql2/promise', () => ({ default: { createPool: () => pool } }));

import { formatearDesfase } from '../../src/config/db.js';

describe('zona horaria de la base de datos', () => {
  it.each([
    [360, '-06:00'],
    [0, '+00:00'],
    [-330, '+05:30'],
  ])('convierte getTimezoneOffset() = %i en %s', (minutos, esperado) => {
    expect(formatearDesfase(minutos)).toBe(esperado);
  });

  it('fija el desfase del proceso en cada conexión nueva del pool', () => {
    const registro = pool.on.mock.calls.find(([evento]) => evento === 'connection');
    expect(registro).toBeDefined();

    const conexion = { query: vi.fn() };
    registro[1](conexion);

    expect(conexion.query).toHaveBeenCalledWith(
      'SET time_zone = ?',
      [formatearDesfase(new Date().getTimezoneOffset())],
      expect.any(Function)
    );
  });
});
