// Sprint 6 (FR-011, FR-012, R-61): la cuenta administradora de producción no
// puede crearse con credenciales de desarrollo.

import { describe, expect, it } from 'vitest';
import { resolverCredencialesAdmin } from '../../scripts/lib/credenciales-admin.js';

const CLAVE_VALIDA = 'ClaveSegura2026';

const produccion = (cambios = {}) => ({
  NODE_ENV: 'production',
  DB_HOST: 'localhost',
  ADMIN_EMAIL: 'direccion@example.com',
  ADMIN_CONTRASENA: CLAVE_VALIDA,
  ...cambios,
});

describe('credenciales de la cuenta administradora', () => {
  it('en desarrollo local conserva los valores predeterminados', () => {
    expect(resolverCredencialesAdmin({ DB_HOST: 'localhost' })).toEqual({
      nombre: 'Administrador',
      email: 'admin@gimnasio.test',
      contrasena: 'Admin1234',
    });
  });

  it('acepta en producción un correo y una contraseña propios', () => {
    expect(resolverCredencialesAdmin(produccion())).toMatchObject({
      email: 'direccion@example.com',
      contrasena: CLAVE_VALIDA,
    });
  });

  it.each([
    ['sin correo', { ADMIN_EMAIL: '' }, 'ADMIN_EMAIL'],
    ['sin contraseña', { ADMIN_CONTRASENA: '' }, 'ADMIN_CONTRASENA'],
    ['con la contraseña predeterminada', { ADMIN_CONTRASENA: 'Admin1234' }, 'ADMIN_CONTRASENA'],
    ['con menos de 12 caracteres', { ADMIN_CONTRASENA: 'Corta2026' }, '12'],
    ['sin mayúscula', { ADMIN_CONTRASENA: 'clavesegura2026' }, 'mayúscula'],
    ['sin número', { ADMIN_CONTRASENA: 'ClaveSeguraLarga' }, 'número'],
    ['con espacios', { ADMIN_CONTRASENA: 'Clave Segura 2026' }, 'espacios'],
  ])('rechaza en producción una cuenta %s', (_caso, cambios, pista) => {
    expect(() => resolverCredencialesAdmin(produccion(cambios))).toThrow(pista);
  });

  it('exige credenciales propias cuando la base no es local', () => {
    expect(() =>
      resolverCredencialesAdmin({ DB_HOST: 'proxy.example.net' })
    ).toThrow('ADMIN_EMAIL');
  });

  it.each(['127.0.0.1', '::1', undefined])(
    'trata como local el servidor %s',
    (host) => {
      expect(resolverCredencialesAdmin({ DB_HOST: host }).contrasena).toBe('Admin1234');
    }
  );

  it('nunca incluye la contraseña rechazada en el mensaje', () => {
    const intento = () =>
      resolverCredencialesAdmin(produccion({ ADMIN_CONTRASENA: 'secretisimo' }));

    expect(intento).toThrow();
    try {
      intento();
    } catch (error) {
      expect(error.message).not.toContain('secretisimo');
    }
  });
});
