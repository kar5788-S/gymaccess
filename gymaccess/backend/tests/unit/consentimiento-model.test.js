import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it, vi } from 'vitest';

// Esta prueba revisa el modelo real, no el doble de la preparación.
vi.unmock('../../src/models/consentimiento.model.js');
vi.mock('../../src/config/db.js', () => ({
  consultar: vi.fn(),
  consultarCon: vi.fn(),
  ejecutarCon: vi.fn(),
}));

import { consultar, consultarCon, ejecutarCon } from '../../src/config/db.js';
import { crear, listarPorCliente, ultimoEvento } from '../../src/models/consentimiento.model.js';

beforeEach(() => {
  consultar.mockReset();
  consultarCon.mockReset();
  ejecutarCon.mockReset();
});

describe('modelo de consentimientos', () => {
  it('lista el historial de un cliente en orden cronológico con su responsable', async () => {
    consultar.mockResolvedValue([]);

    await listarPorCliente(12);

    const [sql, parametros] = consultar.mock.calls[0];
    expect(sql).toMatch(/JOIN usuarios u ON u\.id = c\.registrado_por/);
    expect(sql).toContain('c.cliente_id = ?');
    expect(sql).toContain('ORDER BY c.id ASC');
    expect(parametros).toEqual([12]);
  });

  it('busca el último evento por cliente y tipo con parámetros', async () => {
    consultarCon.mockResolvedValue([]);

    const resultado = await ultimoEvento({ clienteId: 12, tipo: 'datos_biometricos' }, 'conexion');

    const [conexion, sql, parametros] = consultarCon.mock.calls[0];
    expect(conexion).toBe('conexion');
    expect(sql).toContain('cliente_id = ?');
    expect(sql).toContain('tipo = ?');
    expect(sql).toMatch(/ORDER BY id DESC\s+LIMIT 1/);
    expect(parametros).toEqual([12, 'datos_biometricos']);
    expect(resultado).toBeNull();
  });

  it('filtra por usuario cuando el titular es personal', async () => {
    consultarCon.mockResolvedValue([{ id: 1 }]);

    await ultimoEvento({ usuarioId: 3, tipo: 'datos_personales' });

    const [, sql, parametros] = consultarCon.mock.calls[0];
    expect(sql).toContain('usuario_id = ?');
    expect(parametros).toEqual([3, 'datos_personales']);
  });

  it('inserta las seis columnas del evento', async () => {
    ejecutarCon.mockResolvedValue({ insertId: 7 });

    const id = await crear({
      cliente_id: 12,
      usuario_id: null,
      tipo: 'datos_personales',
      evento: 'aceptacion',
      version_aviso: 1,
      registrado_por: 2,
    });

    const [, sql, parametros] = ejecutarCon.mock.calls[0];
    expect(sql).toContain('INSERT INTO consentimientos');
    expect(parametros).toEqual([12, null, 'datos_personales', 'aceptacion', 1, 2]);
    expect(id).toBe(7);
  });

  it('es de solo inserción: no contiene UPDATE ni DELETE', () => {
    const codigo = readFileSync(
      new URL('../../src/models/consentimiento.model.js', import.meta.url),
      'utf8'
    );

    expect(codigo).not.toMatch(/\bUPDATE\s+consentimientos\b/i);
    expect(codigo).not.toMatch(/\bDELETE\s+FROM\b/i);
  });
});
