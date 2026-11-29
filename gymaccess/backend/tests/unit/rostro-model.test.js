import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../src/config/db.js', () => ({
  consultar: vi.fn(),
  consultarCon: vi.fn(),
  ejecutar: vi.fn(),
  ejecutarCon: vi.fn(),
}));

import { consultar, ejecutarCon } from '../../src/config/db.js';
import { eliminarPorCliente, listarConDescriptor } from '../../src/models/rostro.model.js';

beforeEach(() => {
  consultar.mockReset();
});

describe('descriptores para el cotejo facial', () => {
  it('solo carga rostros activos cuyo último evento biométrico sea una aceptación', async () => {
    consultar.mockResolvedValue([]);

    await listarConDescriptor();

    const [sql] = consultar.mock.calls[0];
    expect(sql).toContain("r.estado = 'activo'");
    expect(sql).toContain('c.cliente_id = r.cliente_id');
    expect(sql).toContain("c.tipo = 'datos_biometricos'");
    expect(sql).toMatch(/ORDER BY c\.id DESC\s+LIMIT 1\s*\) = 'aceptacion'/);
  });
});

describe('eliminación del descriptor', () => {
  it('borra por cliente con la conexión de la transacción', async () => {
    ejecutarCon.mockResolvedValue({ affectedRows: 1 });

    await expect(eliminarPorCliente(7, 'conexion-prueba')).resolves.toBe(true);

    expect(ejecutarCon).toHaveBeenCalledWith(
      'conexion-prueba',
      'DELETE FROM rostros WHERE cliente_id = ?',
      [7]
    );
  });
});
