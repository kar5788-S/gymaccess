import { describe, expect, it } from 'vitest';
import { formatearFechaHora } from './fechas.js';

describe('formatearFechaHora', () => {
  it('convierte un instante UTC a la hora del centro de México', () => {
    expect(formatearFechaHora('2026-11-30T02:33:20.000Z')).toBe('2026-11-29 20:33');
  });

  it('deja igual una fecha sin hora', () => {
    expect(formatearFechaHora('2026-11-05')).toBe('2026-11-05');
  });

  it.each([null, undefined, ''])('muestra una raya si no hay fecha (%s)', (valor) => {
    expect(formatearFechaHora(valor)).toBe('—');
  });

  it('devuelve el texto original si no es una fecha', () => {
    expect(formatearFechaHora('ayer')).toBe('ayer');
  });
});
