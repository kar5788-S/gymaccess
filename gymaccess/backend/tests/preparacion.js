// Doble por defecto del modelo de consentimientos (R-51): las pruebas que no
// tratan sobre consentimientos parten de "versión vigente aceptada". Las del
// Sprint 5 lo reemplazan con su propio doble.

import { vi } from 'vitest';

vi.mock('../src/models/consentimiento.model.js', () => ({
  ultimoEvento: vi.fn(async () => ({
    id: 1,
    evento: 'aceptacion',
    version_aviso: 1,
    creado_en: '2026-11-26 09:00:00',
  })),
  crear: vi.fn(async () => 1),
  listarPorCliente: vi.fn(async () => []),
}));
