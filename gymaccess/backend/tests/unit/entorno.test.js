import { describe, expect, it, vi } from 'vitest';
import { validarEntorno } from '../../src/config/entorno.js';

const SECRETO_VALIDO = 's'.repeat(32);

// Entorno de producción que cumple todas las reglas (valores ficticios).
const produccion = (cambios = {}) => ({
  NODE_ENV: 'production',
  DB_NOMBRE: 'gimnasio',
  DB_USUARIO: 'app',
  DB_CONTRASENA: 'clave',
  JWT_SECRET: SECRETO_VALIDO,
  CORS_ORIGEN: 'https://gimnasio.example.app',
  TZ: 'America/Mexico_City',
  ...cambios,
});

const mensajeDe = (entorno) => {
  try {
    validarEntorno(entorno);
  } catch (error) {
    return error.message;
  }
  return null;
};

describe('validación del entorno', () => {
  it('rechaza producción e informa solo los nombres de variables faltantes', () => {
    expect(() =>
      validarEntorno({ NODE_ENV: 'production', DB_NOMBRE: 'gimnasio' })
    ).toThrow('DB_USUARIO, DB_CONTRASENA, JWT_SECRET, CORS_ORIGEN, TZ');
  });

  it('permite desarrollo con valores predeterminados y emite una advertencia', () => {
    const advertir = vi.fn();
    const resultado = validarEntorno({ NODE_ENV: 'development' }, advertir);

    expect(resultado.modo).toBe('desarrollo');
    expect(advertir).toHaveBeenCalledOnce();
    expect(advertir.mock.calls[0][0]).toContain('DB_NOMBRE');
    expect(advertir.mock.calls[0][0]).not.toContain('secreto-real');
  });

  it('acepta producción con las variables obligatorias', () => {
    expect(validarEntorno(produccion())).toEqual({
      modo: 'produccion',
      faltantes: [],
    });
  });

  it('rechaza un secreto de menos de 32 caracteres sin mostrarlo', () => {
    const mensaje = mensajeDe(produccion({ JWT_SECRET: 'corto-secreto' }));

    expect(mensaje).toContain('JWT_SECRET');
    expect(mensaje).toContain('32');
    expect(mensaje).not.toContain('corto-secreto');
  });

  it('rechaza el secreto de desarrollo aunque sea largo', () => {
    const mensaje = mensajeDe(
      produccion({ JWT_SECRET: 'dev-secret-no-usar-en-produccion' })
    );

    expect(mensaje).toContain('JWT_SECRET');
    expect(mensaje).not.toContain('dev-secret-no-usar-en-produccion');
  });

  it.each([
    ['sin https', 'http://gimnasio.example.app'],
    ['con barra final', 'https://gimnasio.example.app/'],
    ['con ruta', 'https://gimnasio.example.app/inicio'],
    ['con comodín', 'https://*.example.app'],
    ['con dos orígenes', 'https://a.example.app,https://b.example.app'],
    ['con localhost', 'https://localhost:5173'],
  ])('rechaza un origen permitido %s sin mostrarlo', (_caso, origen) => {
    const mensaje = mensajeDe(produccion({ CORS_ORIGEN: origen }));

    expect(mensaje).toContain('CORS_ORIGEN');
    expect(mensaje).not.toContain(origen);
  });

  it('rechaza una zona horaria distinta del centro de México', () => {
    const mensaje = mensajeDe(produccion({ TZ: 'UTC' }));

    expect(mensaje).toContain('TZ');
    expect(mensaje).toContain('America/Mexico_City');
  });
});
