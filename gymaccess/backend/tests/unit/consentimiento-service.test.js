import { beforeEach, describe, expect, it, vi } from 'vitest';

const orden = vi.hoisted(() => []);

vi.mock('../../src/models/consentimiento.model.js', () => ({
  ultimoEvento: vi.fn(async () => {
    orden.push('leer');
    return null;
  }),
  crear: vi.fn(async () => 1),
}));
vi.mock('../../src/models/cliente.model.js', () => ({
  bloquear: vi.fn(async (id) => {
    orden.push('bloquear');
    return { id, estado: 'activo' };
  }),
  findById: vi.fn(),
}));
vi.mock('../../src/models/usuario.model.js', () => ({
  bloquear: vi.fn(async (id) => ({ id })),
}));
vi.mock('../../src/models/rostro.model.js', () => ({ findByClienteId: vi.fn() }));
vi.mock('../../src/models/auditoria.model.js', () => ({ crear: vi.fn(async () => 1) }));

import * as consentimientoModelo from '../../src/models/consentimiento.model.js';
import * as auditoriaModelo from '../../src/models/auditoria.model.js';
import {
  derivarEstado,
  registrarAceptacion,
  validarAceptacion,
} from '../../src/services/consentimiento.service.js';

beforeEach(() => {
  orden.length = 0;
  vi.clearAllMocks();
});

describe('estado derivado del consentimiento', () => {
  it.each([
    ['pendiente', null],
    ['revocado', { evento: 'revocacion', version_aviso: 1 }],
    ['vigente', { evento: 'aceptacion', version_aviso: 2 }],
    ['desactualizado', { evento: 'aceptacion', version_aviso: 1 }],
    ['desactualizado', { evento: 'aceptacion', version_aviso: 3 }],
  ])('es %s según el último evento', (esperado, evento) => {
    expect(derivarEstado(evento, 2)).toBe(esperado);
  });
});

describe('validación de la aceptación', () => {
  it.each([undefined, null, {}, { acepta: false }, { acepta: 'true', version_aviso: 1 }])(
    'exige aceptación explícita (%o)',
    (consentimiento) => {
      expect(() => validarAceptacion(consentimiento)).toThrow(
        expect.objectContaining({ codigo: 'CONSENTIMIENTO_REQUERIDO', status: 400 })
      );
    }
  );

  it.each([{ acepta: true }, { acepta: true, version_aviso: 99 }])(
    'exige la versión vigente (%o)',
    (consentimiento) => {
      expect(() => validarAceptacion(consentimiento)).toThrow(
        expect.objectContaining({ codigo: 'VERSION_AVISO_DESACTUALIZADA', status: 400 })
      );
    }
  );

  it('devuelve la versión aceptada', () => {
    expect(validarAceptacion({ acepta: true, version_aviso: 1 })).toBe(1);
  });
});

describe('registro de la aceptación', () => {
  const datos = { clienteId: 12, tipo: 'datos_biometricos', version: 1, registradoPor: 2 };

  it('bloquea al titular antes de leer, inserta y audita en la misma conexión', async () => {
    const resultado = await registrarAceptacion(datos, 'conexion');

    expect(orden).toEqual(['bloquear', 'leer']);
    expect(resultado).toEqual({ creado: true });
    expect(consentimientoModelo.crear).toHaveBeenCalledWith(
      {
        cliente_id: 12,
        usuario_id: null,
        tipo: 'datos_biometricos',
        evento: 'aceptacion',
        version_aviso: 1,
        registrado_por: 2,
      },
      'conexion'
    );
    expect(auditoriaModelo.crear).toHaveBeenCalledWith(
      expect.objectContaining({
        usuario_id: 2,
        accion: 'aceptar_consentimiento',
        modulo: 'consentimientos',
        resultado: 'exitoso',
        descripcion: 'Titular: cliente #12; tipo: datos_biometricos; versión: 1.',
      }),
      'conexion'
    );
  });

  it('no duplica una aceptación vigente', async () => {
    consentimientoModelo.ultimoEvento.mockResolvedValueOnce({
      evento: 'aceptacion',
      version_aviso: 1,
    });

    const resultado = await registrarAceptacion(datos, 'conexion');

    expect(resultado).toEqual({ creado: false });
    expect(consentimientoModelo.crear).not.toHaveBeenCalled();
    expect(auditoriaModelo.crear).not.toHaveBeenCalled();
  });

  it('propaga el fallo de la auditoría para revertir la transacción', async () => {
    auditoriaModelo.crear.mockRejectedValueOnce(new Error('sin auditoría'));

    await expect(registrarAceptacion(datos, 'conexion')).rejects.toThrow('sin auditoría');
  });
});
