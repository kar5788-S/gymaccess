import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../src/config/db.js', () => ({
  consultar: vi.fn(),
  ejecutar: vi.fn(),
}));

import { ejecutar } from '../../src/config/db.js';
import { marcarVencidas } from '../../src/models/membresia.model.js';

beforeEach(() => {
  ejecutar.mockReset();
});

describe('marcado de membresías vencidas', () => {
  it('solo pasa a vencida las activas cuya fecha de vencimiento ya pasó (R-20)', async () => {
    ejecutar.mockResolvedValue({ affectedRows: 2 });

    await expect(marcarVencidas()).resolves.toBe(2);

    const [sql] = ejecutar.mock.calls[0];
    expect(sql).toContain("SET estado = 'vencida'");
    expect(sql).toContain("estado = 'activa'");
    // Vigencia inclusiva: el mismo día del vencimiento sigue activa.
    expect(sql).toContain('fecha_vencimiento < CURDATE()');
  });
});
