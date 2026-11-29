// Contrato de privacidad (contracts/api.md): aviso público (FR-001),
// consentimiento propio del personal (FR-019) y control de acceso a los
// módulos mientras no se acepte la versión vigente (FR-018).

import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import bcrypt from 'bcrypt';
import { firmarToken } from '../../src/config/jwt.js';

const estado = vi.hoisted(() => ({ consentimientos: [], usuarios: [] }));

vi.mock('../../src/services/aviso.service.js', async (importarOriginal) => {
  const original = await importarOriginal();
  return {
    ...original,
    obtenerAviso: vi.fn(original.obtenerAviso),
    versionVigente: vi.fn(original.versionVigente),
  };
});

vi.mock('../../src/utils/transaccion.js', () => ({
  conTransaccion: vi.fn(async (operacion) => operacion('conexion-prueba')),
}));

vi.mock('../../src/models/consentimiento.model.js', () => ({
  ultimoEvento: vi.fn(
    async ({ usuarioId, tipo }) =>
      estado.consentimientos
        .filter((c) => c.usuario_id === usuarioId && c.tipo === tipo)
        .at(-1) ?? null
  ),
  crear: vi.fn(async (datos) =>
    estado.consentimientos.push({ ...datos, creado_en: '2026-11-27 10:00:00' })
  ),
}));

vi.mock('../../src/models/usuario.model.js', () => ({
  findByEmail: vi.fn(async (email) => estado.usuarios.find((u) => u.email === email) ?? null),
  bloquear: vi.fn(async (id) => ({ id })),
  actualizarIntentos: vi.fn(),
  limpiarBloqueo: vi.fn(),
  listar: vi.fn(async () => []),
}));

vi.mock('../../src/models/cliente.model.js', () => ({
  findByUsuarioId: vi.fn(async () => ({ id: 1, nombre_completo: 'Carlos Cliente' })),
  listar: vi.fn(async () => []),
}));

vi.mock('../../src/models/auditoria.model.js', () => ({
  crear: vi.fn(async () => 1),
  listar: vi.fn(async () => []),
}));

import app from '../../src/app.js';
import * as avisoServicio from '../../src/services/aviso.service.js';
import * as consentimientoModelo from '../../src/models/consentimiento.model.js';
import * as usuarioModelo from '../../src/models/usuario.model.js';
import * as auditoriaModelo from '../../src/models/auditoria.model.js';
import { AppError, codigosError } from '../../src/utils/errors.js';

const PERSONAL = ['administrador', 'recepcionista', 'entrenador'];
const IDS = { administrador: 1, recepcionista: 2, entrenador: 3, cliente: 4 };

const token = (rol) =>
  firmarToken({ sub: IDS[rol], nombre: rol, email: `${rol}@g.test`, rol });

const conToken = (peticion, rol) => peticion.set('Authorization', `Bearer ${token(rol)}`);

const consultarPropio = (rol) =>
  conToken(request(app).get('/api/privacidad/mi-consentimiento'), rol);

const aceptar = (rol, cuerpo = { acepta: true, version_aviso: 1 }) =>
  conToken(request(app).post('/api/privacidad/mi-consentimiento'), rol).send(cuerpo);

const aceptacion = (rol, version = 1) => ({
  usuario_id: IDS[rol],
  tipo: 'datos_personales',
  evento: 'aceptacion',
  version_aviso: version,
  creado_en: '2026-11-26 09:00:00',
});

const avisoNoDisponible = () => {
  throw new AppError(
    codigosError.AVISO_NO_DISPONIBLE,
    'El aviso de privacidad no está disponible. Intente más tarde.',
    503
  );
};

let hashValido;

beforeAll(async () => {
  hashValido = await bcrypt.hash('Admin1234', 4);
});

beforeEach(() => {
  estado.consentimientos = [];
  estado.usuarios = [
    {
      id: 1,
      nombre: 'Admin',
      email: 'admin@g.test',
      contrasena_hash: hashValido,
      rol: 'administrador',
      estado: 'activo',
      intentos_fallidos: 0,
      bloqueado_hasta: null,
    },
  ];
});

afterEach(() => vi.clearAllMocks());

describe('GET /api/privacidad/aviso', () => {
  it('entrega el aviso vigente sin autenticación', async () => {
    const res = await request(app).get('/api/privacidad/aviso');

    expect(res.status).toBe(200);
    expect(res.body.exito).toBe(true);
    expect(res.body.datos).toMatchObject({
      version: 1,
      fecha_publicacion: '2026-11-26',
      titulo: 'Aviso de privacidad',
    });
    expect(res.body.datos.secciones.length).toBeGreaterThan(0);
    expect(res.body.datos.responsable).toHaveProperty('nombre');
    expect(res.body.datos.responsable).toHaveProperty('domicilio');
  });

  it('responde 503 AVISO_NO_DISPONIBLE cuando no puede cargarse', async () => {
    avisoServicio.obtenerAviso.mockImplementationOnce(avisoNoDisponible);

    const res = await request(app).get('/api/privacidad/aviso');

    expect(res.status).toBe(503);
    expect(res.body.error.codigo).toBe('AVISO_NO_DISPONIBLE');
  });
});

describe('GET /api/privacidad/mi-consentimiento', () => {
  it.each(PERSONAL)('indica al rol %s que debe aceptar', async (rol) => {
    const res = await consultarPropio(rol);

    expect(res.status).toBe(200);
    expect(res.body.datos).toEqual({
      requiere_aceptacion: true,
      version_vigente: 1,
      estado: 'pendiente',
      version_aceptada: null,
      fecha: null,
    });
  });

  it('informa la versión anterior cuando está desactualizado', async () => {
    estado.consentimientos = [aceptacion('recepcionista', 0)];

    const res = await consultarPropio('recepcionista');

    expect(res.body.datos).toEqual({
      requiere_aceptacion: true,
      version_vigente: 1,
      estado: 'desactualizado',
      version_aceptada: 0,
      fecha: '2026-11-26 09:00:00',
    });
  });

  it('responde 401 sin token y 403 al rol cliente', async () => {
    const sinToken = await request(app).get('/api/privacidad/mi-consentimiento');
    const cliente = await consultarPropio('cliente');

    expect(sinToken.status).toBe(401);
    expect(cliente.status).toBe(403);
    expect(cliente.body.error.codigo).toBe('SIN_PERMISO');
  });
});

describe('POST /api/privacidad/mi-consentimiento', () => {
  it('registra con 201, audita y repite con 200 sin duplicar la fila', async () => {
    const primero = await aceptar('entrenador');
    const segundo = await aceptar('entrenador');

    expect(primero.status).toBe(201);
    expect(primero.body.datos).toMatchObject({
      requiere_aceptacion: false,
      estado: 'vigente',
      version_aceptada: 1,
    });
    expect(segundo.status).toBe(200);
    expect(estado.consentimientos).toHaveLength(1);
    expect(auditoriaModelo.crear).toHaveBeenCalledTimes(1);
    expect(auditoriaModelo.crear.mock.calls[0][0]).toMatchObject({
      usuario_id: 3,
      accion: 'aceptar_consentimiento',
      modulo: 'consentimientos',
      descripcion: 'Titular: usuario #3; tipo: datos_personales; versión: 1.',
    });
  });

  it('bloquea al titular y escribe todo con la misma conexión', async () => {
    await aceptar('recepcionista');

    expect(usuarioModelo.bloquear).toHaveBeenCalledWith(2, 'conexion-prueba');
    expect(consentimientoModelo.crear.mock.calls[0][1]).toBe('conexion-prueba');
    expect(auditoriaModelo.crear.mock.calls[0][1]).toBe('conexion-prueba');
  });

  it('toma el titular del token e ignora identificadores del cuerpo (FR-019)', async () => {
    await aceptar('recepcionista', {
      acepta: true,
      version_aviso: 1,
      usuario_id: 999,
      cliente_id: 999,
      tipo: 'datos_biometricos',
    });

    expect(estado.consentimientos).toEqual([
      expect.objectContaining({
        usuario_id: 2,
        cliente_id: null,
        tipo: 'datos_personales',
        registrado_por: 2,
      }),
    ]);
  });

  it.each([
    [{ acepta: false, version_aviso: 1 }, 'CONSENTIMIENTO_REQUERIDO'],
    [{ version_aviso: 1 }, 'CONSENTIMIENTO_REQUERIDO'],
    [{ acepta: true, version_aviso: 99 }, 'VERSION_AVISO_DESACTUALIZADA'],
  ])('responde 400 ante %o sin registrar nada', async (cuerpo, codigo) => {
    const res = await aceptar('administrador', cuerpo);

    expect(res.status).toBe(400);
    expect(res.body.error.codigo).toBe(codigo);
    expect(estado.consentimientos).toHaveLength(0);
  });

  it('responde 401 sin token y 403 al rol cliente', async () => {
    const sinToken = await request(app)
      .post('/api/privacidad/mi-consentimiento')
      .send({ acepta: true, version_aviso: 1 });
    const cliente = await aceptar('cliente');

    expect(sinToken.status).toBe(401);
    expect(cliente.status).toBe(403);
    expect(estado.consentimientos).toHaveLength(0);
  });
});

describe('Control del personal sin aviso aceptado (FR-018)', () => {
  const RUTAS = [
    ['get', '/api/clientes'],
    ['get', '/api/usuarios'],
    ['post', '/api/accesos/intento'],
  ];

  it.each(RUTAS)('bloquea al personal pendiente en %s %s', async (metodo, ruta) => {
    for (const rol of PERSONAL) {
      const res = await conToken(request(app)[metodo](ruta), rol);

      expect(res.status).toBe(403);
      // Se comprueba antes que el permiso del rol.
      expect(res.body.error).toEqual({
        codigo: 'AVISO_NO_ACEPTADO',
        mensaje: 'Debe aceptar el aviso de privacidad para continuar.',
      });
    }
  });

  it('bloquea también al personal con una versión anterior', async () => {
    estado.consentimientos = [aceptacion('administrador', 0)];

    const res = await conToken(request(app).get('/api/usuarios'), 'administrador');

    expect(res.body.error.codigo).toBe('AVISO_NO_ACEPTADO');
  });

  it('deja pasar tras aceptar la versión vigente', async () => {
    await aceptar('recepcionista');

    const res = await conToken(request(app).get('/api/clientes'), 'recepcionista');

    expect(res.status).toBe(200);
  });

  it('no exige aceptación al rol cliente', async () => {
    const res = await conToken(request(app).get('/api/clientes/mio'), 'cliente');

    expect(res.status).toBe(200);
    expect(consentimientoModelo.ultimoEvento).not.toHaveBeenCalled();
  });

  it('mantiene abiertos el inicio de sesión y el aviso', async () => {
    const login = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin@g.test', contraseña: 'Admin1234' });
    const aviso = await conToken(request(app).get('/api/privacidad/aviso'), 'administrador');

    expect(login.status).toBe(200);
    expect(aviso.status).toBe(200);
  });

  it('sin aviso disponible tampoco opera el control de acceso', async () => {
    avisoServicio.versionVigente.mockImplementationOnce(avisoNoDisponible);

    const res = await conToken(request(app).post('/api/accesos/intento'), 'recepcionista');

    expect(res.status).toBe(503);
    expect(res.body.error.codigo).toBe('AVISO_NO_DISPONIBLE');
  });
});
