import { describe, expect, it } from 'vitest';
import { datosPersona } from './personas.js';

describe('datosPersona', () => {
  it('toma las iniciales del nombre y del primer apellido', () => {
    expect(datosPersona('Ana Torres Vega')['data-iniciales']).toBe('AT');
    expect(datosPersona('  marco  ')['data-iniciales']).toBe('M');
  });

  it('da siempre el mismo color a la misma persona', () => {
    expect(datosPersona('Ana Torres Vega')['data-tono']).toBe(
      datosPersona('Ana Torres Vega')['data-tono']
    );
  });

  it('no agrega avatar cuando no hay nombre', () => {
    expect(datosPersona('')).toEqual({});
    expect(datosPersona(undefined)).toEqual({});
  });
});
