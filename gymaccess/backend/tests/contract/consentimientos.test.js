// Contrato de consentimientos por cliente (contracts/api.md, FR-013, FR-024).

import { beforeEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import { firmarToken } from '../../src/config/jwt.js';

const estado = vi.hoisted(() => ({ clientes: [], rostros: [], consentimientos: [] }));

vi.mock('../../src/utils/transaccion.js', () => ({
  conTransaccion: vi.fn(async (operacion) => operacion('conexion-prueba')),
}));

vi.mock('../../src/models/cliente.model.js', () => ({
  findById: vi.fn(async (id) => estado.clientes.find((c) => c.id === Number(id)) ?? null),
  bloquear: vi.fn(async (id) => estado.clientes.find((c) => c.id === Number(id)) ?? null),
}));

vi.mock('../../src/models/rostro.model.js', () => ({
  findByClienteId: vi.fn(
    async (id) => estado.rostros.find((r) => r.cliente_id === Number(id)) ?? null
  ),
  eliminarPorCliente: vi.fn(async (id) => {
    const antes = estado.rostros.length;
    estado.rostros = estado.rostros.filter((r) => r.cliente_id !== Number(id));
    return estado.rostros.length < antes;
  }),
}));

vi.mock('../../src/models/consentimiento.model.js', () => ({
  ultimoEvento: vi.fn(async ({ clienteId, usuarioId, tipo }) => {
    if (usuarioId) return { evento: 'aceptacion', version_aviso: 1 };
    return (
      estado.consentimientos
        .filter((c) => c.cliente_id === Number(clienteId) && c.tipo === tipo)
        .at(-1) ?? null
    );
  }),
  crear: vi.fn(async (datos) =>
    estado.consentimientos.push({ ...datos, creado_en: '2026-11-26 10:00:00' })
  ),
  listarPorCliente: vi.fn(async (clienteId) =>
    estado.consentimientos
      .map((c, i) => ({ id: i + 1, ...c, registrado_por_nombre: 'Ana' }))
      .filter((c) => c.cliente_id === Number(clienteId))
  ),
}));

vi.mock('../../src/models/auditoria.model.js', () => ({
  crear: vi.fn(async () => 1),
  listar: vi.fn(async () => []),
}));

import app from '../../src/app.js';
import * as clienteModelo from '../../src/models/cliente.model.js';
import * as consentimientoModelo from '../../src/models/consentimiento.model.js';
import * as rostroModelo from '../../src/models/rostro.model.js';
import * as auditoriaModelo from '../../src/models/auditoria.model.js';

const token = (rol) =>
  firmarToken({ sub: 2, nombre: 'Ana', email: 'a@g.test', rol });

const consultar = (rol = 'recepcionista', id = 1) =>
  request(app)
    .get(`/api/clientes/${id}/consentimientos`)
    .set('Authorization', `Bearer ${token(rol)}`);

const registrar = (cuerpo, rol = 'recepcionista', id = 1) =>
  request(app)
    .post(`/api/clientes/${id}/consentimientos`)
    .set('Authorization', `Bearer ${token(rol)}`)
    .send(cuerpo);

const PERSONALES = { tipo: 'datos_personales', acepta: true, version_aviso: 1 };
const BIOMETRICOS = { tipo: 'datos_biometricos', acepta: true, version_aviso: 1 };

beforeEach(() => {
  estado.clientes = [
    { id: 1, nombre_completo: 'Lucía Torres', estado: 'activo' },
    { id: 2, nombre_completo: 'Baja Cliente', estado: 'inactivo' },
  ];
  estado.rostros = [];
  estado.consentimientos = [];
  vi.clearAllMocks();
});

describe('GET /api/clientes/:id/consentimientos', () => {
  it.each(['administrador', 'recepcionista'])(
    'entrega al rol %s los dos tipos sin historial ni descriptor',
    async (rol) => {
      estado.rostros = [{ cliente_id: 1, descriptor_facial: 'secreto' }];

      const res = await consultar(rol);

      expect(res.status).toBe(200);
      expect(res.body.datos).toEqual({
        cliente_id: 1,
        version_vigente: 1,
        rostro_registrado: true,
        consentimientos: [
          { tipo: 'datos_personales', estado: 'pendiente', version: null, fecha: null },
          { tipo: 'datos_biometricos', estado: 'pendiente', version: null, fecha: null },
        ],
      });
      expect(JSON.stringify(res.body)).not.toContain('descriptor');
    }
  );

  it.each(['entrenador', 'cliente'])('deniega el rol %s con 403', async (rol) => {
    expect((await consultar(rol)).status).toBe(403);
  });

  it('responde 404 si el cliente no existe', async () => {
    expect((await consultar('administrador', 999)).status).toBe(404);
  });
});

describe('POST /api/clientes/:id/consentimientos (datos personales)', () => {
  it('registra con 201 y repite con 200 sin duplicar la fila', async () => {
    const primero = await registrar(PERSONALES);
    const segundo = await registrar(PERSONALES);

    expect(primero.status).toBe(201);
    expect(primero.body.datos.consentimientos[0]).toMatchObject({
      estado: 'vigente',
      version: 1,
    });
    expect(segundo.status).toBe(200);
    expect(estado.consentimientos).toHaveLength(1);
  });

  it.each([
    [{ ...PERSONALES, tipo: 'otro' }, 'VALIDACION'],
    [{ ...PERSONALES, acepta: false }, 'CONSENTIMIENTO_REQUERIDO'],
    [{ ...PERSONALES, version_aviso: 99 }, 'VERSION_AVISO_DESACTUALIZADA'],
  ])('responde 400 ante %o', async (cuerpo, codigo) => {
    const res = await registrar(cuerpo);

    expect(res.status).toBe(400);
    expect(res.body.error.codigo).toBe(codigo);
    expect(estado.consentimientos).toHaveLength(0);
  });

  it('deniega al entrenador y responde 404 si no existe el cliente', async () => {
    expect((await registrar(PERSONALES, 'entrenador')).status).toBe(403);
    expect((await registrar(PERSONALES, 'administrador', 999)).status).toBe(404);
  });
});

describe('POST /api/clientes/:id/consentimientos (datos biométricos)', () => {
  it('registra con 201 cuando ya hay un rostro almacenado', async () => {
    estado.rostros = [{ cliente_id: 1 }];

    const res = await registrar(BIOMETRICOS);

    expect(res.status).toBe(201);
    expect(res.body.datos.consentimientos[1]).toMatchObject({ estado: 'vigente' });
  });

  it('responde 409 ROSTRO_NO_ENCONTRADO sin rostro', async () => {
    const res = await registrar(BIOMETRICOS);

    expect(res.status).toBe(409);
    expect(res.body.error.codigo).toBe('ROSTRO_NO_ENCONTRADO');
    expect(estado.consentimientos).toHaveLength(0);
  });

  it('responde 409 CLIENTE_NO_ACTIVO si está de baja', async () => {
    estado.rostros = [{ cliente_id: 2 }];

    const res = await registrar(BIOMETRICOS, 'recepcionista', 2);

    expect(res.status).toBe(409);
    expect(res.body.error.codigo).toBe('CLIENTE_NO_ACTIVO');
  });

  it('vuelve a comprobar el estado después del bloqueo', async () => {
    estado.rostros = [{ cliente_id: 1 }];
    clienteModelo.bloquear.mockResolvedValueOnce({ id: 1, estado: 'inactivo' });

    const res = await registrar(BIOMETRICOS);

    expect(res.status).toBe(409);
    expect(res.body.error.codigo).toBe('CLIENTE_NO_ACTIVO');
    expect(estado.consentimientos).toHaveLength(0);
  });
});

describe('POST /api/clientes/:id/consentimientos/biometricos/revocacion', () => {
  const revocar = (rol = 'administrador', cuerpo = { confirmar: true }, id = 1) =>
    request(app)
      .post(`/api/clientes/${id}/consentimientos/biometricos/revocacion`)
      .set('Authorization', `Bearer ${token(rol)}`)
      .send(cuerpo);

  const aceptado = (version = 1) => ({
    cliente_id: 1,
    tipo: 'datos_biometricos',
    evento: 'aceptacion',
    version_aviso: version,
  });

  const acciones = () => auditoriaModelo.crear.mock.calls.map(([fila]) => fila.accion);

  it.each([{}, { confirmar: false }, { confirmar: 'true' }])(
    'exige la confirmación expresa ante %o',
    async (cuerpo) => {
      estado.rostros = [{ cliente_id: 1 }];

      const res = await revocar('administrador', cuerpo);

      expect(res.status).toBe(400);
      expect(res.body.error.codigo).toBe('VALIDACION');
      expect(estado.rostros).toHaveLength(1);
      expect(estado.consentimientos).toHaveLength(0);
    }
  );

  it('revoca una aceptación, elimina el rostro y audita ambas acciones', async () => {
    estado.rostros = [{ cliente_id: 1, descriptor_facial: 'secreto' }];
    estado.consentimientos = [aceptado()];

    const res = await revocar();

    expect(res.status).toBe(200);
    expect(res.body.mensaje).toBe('Consentimiento biométrico revocado y rostro eliminado.');
    expect(res.body.datos.rostro_registrado).toBe(false);
    expect(res.body.datos.consentimientos[1]).toMatchObject({ estado: 'revocado', version: 1 });
    expect(estado.rostros).toHaveLength(0);
    // El historial se conserva: se añade un evento, no se sobrescribe.
    expect(estado.consentimientos.map((c) => c.evento)).toEqual(['aceptacion', 'revocacion']);
    expect(estado.consentimientos[1]).toMatchObject({ version_aviso: 1, registrado_por: 2 });
    expect(auditoriaModelo.crear.mock.calls.map(([fila]) => fila)).toEqual([
      expect.objectContaining({
        accion: 'revocar_consentimiento',
        modulo: 'consentimientos',
        descripcion: 'Titular: cliente #1; tipo: datos_biometricos; versión: 1.',
      }),
      expect.objectContaining({
        accion: 'eliminar_biometrico',
        modulo: 'consentimientos',
        descripcion: 'Titular: cliente #1; motivo: revocación.',
      }),
    ]);
    expect(JSON.stringify(res.body)).not.toContain('descriptor');
  });

  it('elimina un rostro anterior que nunca tuvo consentimiento', async () => {
    estado.rostros = [{ cliente_id: 1 }];

    const res = await revocar();

    expect(res.status).toBe(200);
    expect(res.body.datos.consentimientos[1]).toMatchObject({ estado: 'revocado', version: null });
    expect(estado.consentimientos[0].version_aviso).toBeNull();
    expect(estado.rostros).toHaveLength(0);
  });

  it('revoca una aceptación sin rostro y solo audita la revocación', async () => {
    estado.consentimientos = [aceptado(0)];

    const res = await revocar();

    expect(res.status).toBe(200);
    expect(res.body.mensaje).toBe('Consentimiento biométrico revocado.');
    expect(acciones()).toEqual(['revocar_consentimiento']);
  });

  it('puede revocarse a un cliente dado de baja', async () => {
    estado.consentimientos = [{ ...aceptado(), cliente_id: 2 }];

    const res = await revocar('administrador', { confirmar: true }, 2);

    expect(res.status).toBe(200);
  });

  it.each([
    ['ya revocado', [{ ...aceptado(), evento: 'revocacion' }]],
    ['sin nada que revocar', []],
  ])('responde 409 SIN_CONSENTIMIENTO_REVOCABLE si está %s', async (_caso, previos) => {
    estado.consentimientos = [...previos];

    const res = await revocar();

    expect(res.status).toBe(409);
    expect(res.body.error.codigo).toBe('SIN_CONSENTIMIENTO_REVOCABLE');
    expect(estado.consentimientos).toHaveLength(previos.length);
    expect(auditoriaModelo.crear).not.toHaveBeenCalled();
  });

  it.each(['recepcionista', 'entrenador', 'cliente'])(
    'deniega el rol %s sin cambiar nada',
    async (rol) => {
      estado.rostros = [{ cliente_id: 1 }];
      estado.consentimientos = [aceptado()];

      const res = await revocar(rol);

      expect(res.status).toBe(403);
      expect(estado.rostros).toHaveLength(1);
      expect(estado.consentimientos).toHaveLength(1);
    }
  );

  it('responde 404 si el cliente no existe', async () => {
    expect((await revocar('administrador', { confirmar: true }, 999)).status).toBe(404);
  });

  it('bloquea al cliente y escribe todo con la misma conexión', async () => {
    estado.rostros = [{ cliente_id: 1 }];
    estado.consentimientos = [aceptado()];

    await revocar();

    expect(clienteModelo.bloquear).toHaveBeenCalledWith(1, 'conexion-prueba');
    // El control del personal consulta antes su propio consentimiento: se
    // compara con la primera consulta sobre el cliente.
    const { calls, invocationCallOrder } = consentimientoModelo.ultimoEvento.mock;
    const lectura = calls.findIndex(([filtro]) => filtro.clienteId === 1);
    expect(clienteModelo.bloquear.mock.invocationCallOrder[0]).toBeLessThan(
      invocationCallOrder[lectura]
    );
    expect(calls[lectura][1]).toBe('conexion-prueba');
    expect(consentimientoModelo.crear.mock.calls[0][1]).toBe('conexion-prueba');
    expect(rostroModelo.eliminarPorCliente).toHaveBeenCalledWith(1, 'conexion-prueba');
    for (const llamada of auditoriaModelo.crear.mock.calls) {
      expect(llamada[1]).toBe('conexion-prueba');
    }
  });

  it('responde 500 si falla el borrado del rostro', async () => {
    const silencio = vi.spyOn(console, 'error').mockImplementation(() => {});
    estado.rostros = [{ cliente_id: 1 }];
    rostroModelo.eliminarPorCliente.mockRejectedValueOnce(new Error('fallo'));

    const res = await revocar();

    expect(res.status).toBe(500);
    expect(res.body.error.codigo).toBe('ERROR_INTERNO');
    expect(auditoriaModelo.crear).not.toHaveBeenCalled();
    silencio.mockRestore();
  });
});

describe('GET /api/clientes/:id/consentimientos/historial', () => {
  const historial = (rol = 'administrador', id = 1) =>
    request(app)
      .get(`/api/clientes/${id}/consentimientos/historial`)
      .set('Authorization', `Bearer ${token(rol)}`);

  const revocar = () =>
    request(app)
      .post('/api/clientes/1/consentimientos/biometricos/revocacion')
      .set('Authorization', `Bearer ${token('administrador')}`)
      .send({ confirmar: true });

  it('entrega al administrador cada evento en orden cronológico', async () => {
    await registrar(PERSONALES);
    estado.rostros = [{ cliente_id: 1, descriptor_facial: 'secreto' }];
    await registrar(BIOMETRICOS);
    await revocar();

    const res = await historial();

    expect(res.status).toBe(200);
    expect(res.body.datos).toEqual(
      [
        ['datos_personales', 'aceptacion'],
        ['datos_biometricos', 'aceptacion'],
        ['datos_biometricos', 'revocacion'],
      ].map(([tipo, evento], i) => ({
        id: i + 1,
        tipo,
        evento,
        version: 1,
        fecha: '2026-11-26 10:00:00',
        registrado_por: { id: 2, nombre: 'Ana' },
      }))
    );
    expect(JSON.stringify(res.body)).not.toContain('descriptor');
  });

  it('responde una lista vacía sin eventos', async () => {
    const res = await historial();

    expect(res.status).toBe(200);
    expect(res.body.datos).toEqual([]);
  });

  it.each(['recepcionista', 'entrenador', 'cliente'])('deniega el rol %s con 403', async (rol) => {
    expect((await historial(rol)).status).toBe(403);
  });

  it('responde 404 si el cliente no existe', async () => {
    expect((await historial('administrador', 999)).status).toBe(404);
  });

  it('la auditoría muestra las tres acciones sin datos biométricos', async () => {
    estado.rostros = [{ cliente_id: 1 }];
    await registrar(BIOMETRICOS);
    await revocar();
    // La auditoría devuelve lo que se escribió durante la operación.
    auditoriaModelo.listar.mockImplementationOnce(async () =>
      auditoriaModelo.crear.mock.calls.map(([fila]) => fila)
    );

    const res = await request(app)
      .get('/api/auditoria?modulo=consentimientos')
      .set('Authorization', `Bearer ${token('administrador')}`);

    expect(res.status).toBe(200);
    expect(auditoriaModelo.listar.mock.calls[0][0]).toMatchObject({ modulo: 'consentimientos' });
    expect(res.body.datos.map((fila) => fila.accion)).toEqual([
      'aceptar_consentimiento',
      'revocar_consentimiento',
      'eliminar_biometrico',
    ]);
    expect(JSON.stringify(res.body)).not.toContain('descriptor');
  });
});
