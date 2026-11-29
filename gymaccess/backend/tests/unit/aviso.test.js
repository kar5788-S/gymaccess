import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { obtenerResponsable } from '../../src/config/privacidad.js';
import { obtenerAviso, reiniciarCache, versionVigente } from '../../src/services/aviso.service.js';

// Huella de cada versión publicada: una versión publicada NUNCA se edita.
const HUELLAS = {
  1: '94d33d83fd5242594426d210ef711fb7ff709c37cce1eaecc643d29b19c9007f',
};

const DIRECTORIO_REAL = fileURLToPath(new URL('../../src/privacidad/avisos/', import.meta.url));
let temporal;

const avisoValido = (version) => ({
  version,
  fecha_publicacion: '2026-11-26',
  titulo: 'Aviso de privacidad',
  secciones: [{ titulo: 'Datos', parrafos: ['Texto.'] }],
});

const escribir = (nombre, contenido) =>
  writeFileSync(join(temporal, nombre), JSON.stringify(contenido), 'utf8');

beforeEach(() => {
  temporal = mkdtempSync(join(tmpdir(), 'aviso-'));
  reiniciarCache();
});

afterEach(() => {
  rmSync(temporal, { recursive: true, force: true });
  reiniciarCache();
});

describe('aviso de privacidad versionado', () => {
  it('toma como vigente la versión con el número mayor', () => {
    escribir('aviso-v2.json', avisoValido(2));
    escribir('aviso-v10.json', avisoValido(10));

    expect(versionVigente(temporal)).toBe(10);
  });

  it.each([
    ['sin título', { ...avisoValido(1), titulo: '' }],
    ['sin fecha válida', { ...avisoValido(1), fecha_publicacion: '26/11/2026' }],
    ['sin secciones', { ...avisoValido(1), secciones: [] }],
    ['sin párrafos', { ...avisoValido(1), secciones: [{ titulo: 'Datos', parrafos: [] }] }],
    ['con versión distinta del nombre', avisoValido(3)],
  ])('rechaza un archivo %s', (_caso, contenido) => {
    escribir('aviso-v1.json', contenido);

    expect(() => versionVigente(temporal)).toThrow(
      expect.objectContaining({ codigo: 'AVISO_NO_DISPONIBLE', status: 503 })
    );
  });

  it('sin ningún archivo lanza AVISO_NO_DISPONIBLE sin revelar rutas', () => {
    expect(() => obtenerAviso(temporal)).toThrow(
      'El aviso de privacidad no está disponible. Intente más tarde.'
    );
  });

  it('entrega el contenido junto con el responsable', () => {
    escribir('aviso-v1.json', avisoValido(1));

    const aviso = obtenerAviso(temporal);

    expect(aviso).toMatchObject(avisoValido(1));
    expect(aviso.responsable).toHaveProperty('nombre');
    expect(aviso.responsable).toHaveProperty('domicilio');
  });

  it('usa marcadores ficticios cuando faltan las variables del responsable', () => {
    expect(obtenerResponsable({})).toEqual({
      nombre: 'Responsable ficticio de ejemplo (configure PRIVACIDAD_RESPONSABLE_NOMBRE)',
      domicilio: 'Domicilio ficticio de ejemplo (configure PRIVACIDAD_RESPONSABLE_DOMICILIO)',
    });
    expect(obtenerResponsable({ PRIVACIDAD_RESPONSABLE_NOMBRE: 'Gimnasio' })).toEqual({
      nombre: 'Gimnasio',
      domicilio: 'Domicilio ficticio de ejemplo (configure PRIVACIDAD_RESPONSABLE_DOMICILIO)',
    });
  });

  it('ninguna versión publicada ha sido editada', () => {
    const archivos = readdirSync(DIRECTORIO_REAL).filter((n) => /^aviso-v\d+\.json$/.test(n));

    expect(archivos).toHaveLength(Object.keys(HUELLAS).length);
    for (const archivo of archivos) {
      const contenido = JSON.parse(readFileSync(join(DIRECTORIO_REAL, archivo), 'utf8'));
      const huella = createHash('sha256').update(JSON.stringify(contenido)).digest('hex');
      expect(huella, `La versión ${contenido.version} cambió`).toBe(HUELLAS[contenido.version]);
    }
  });
});
