// Sprint 6 (FR-024 a FR-027, R-64): reglas del respaldo y la restauración.

import { describe, expect, it } from 'vitest';
import path from 'node:path';
import {
  compararConteos,
  esRutaDentroDe,
  nombreDeRespaldo,
  planificarDepuracion,
  quitarDefinidor,
} from '../../scripts/lib/respaldo.js';

describe('carpeta de salida', () => {
  const repositorio = path.resolve('/trabajo/repositorio');

  it.each([
    repositorio,
    path.join(repositorio, 'respaldos'),
    path.join(repositorio, 'gymaccess', '..', 'copias'),
  ])('detecta que %s está dentro del repositorio', (carpeta) => {
    expect(esRutaDentroDe(repositorio, carpeta)).toBe(true);
  });

  it.each([
    path.resolve('/trabajo/respaldos'),
    path.resolve('/trabajo/repositorio-copias'),
    path.resolve('/trabajo'),
  ])('detecta que %s está fuera del repositorio', (carpeta) => {
    expect(esRutaDentroDe(repositorio, carpeta)).toBe(false);
  });
});

describe('nombre del archivo', () => {
  it('incluye la fecha y hora locales', () => {
    expect(nombreDeRespaldo(new Date(2026, 10, 30, 7, 5, 9))).toBe(
      'gymaccess-20261130-070509.sql'
    );
  });
});

describe('cláusula DEFINER', () => {
  it('se elimina de las líneas de definición de la vista', () => {
    const volcado = [
      '/*!50013 DEFINER=`root`@`%` SQL SECURITY DEFINER */',
      'CREATE DEFINER=`root`@`localhost` TRIGGER t BEFORE INSERT ON x',
    ].join('\n');

    expect(quitarDefinidor(volcado)).toBe(
      [
        '/*!50013  SQL SECURITY DEFINER */',
        'CREATE  TRIGGER t BEFORE INSERT ON x',
      ].join('\n')
    );
  });

  it('no altera los datos aunque contengan el mismo texto', () => {
    const datos =
      "INSERT INTO `auditoria` VALUES (1,'DEFINER=`root`@`%` SQL SECURITY DEFINER');";

    expect(quitarDefinidor(datos)).toBe(datos);
  });
});

describe('comparación de conteos', () => {
  it('no informa diferencias cuando coinciden', () => {
    expect(compararConteos({ clientes: 2, pagos: 0 }, { clientes: 2, pagos: 0 })).toEqual([]);
  });

  it('indica las tablas que difieren, faltan o sobran', () => {
    const diferencias = compararConteos(
      { clientes: 2, pagos: 3 },
      { clientes: 1, accesos: 4 }
    );

    expect(diferencias).toEqual([
      { tabla: 'accesos', esperado: null, obtenido: 4 },
      { tabla: 'clientes', esperado: 2, obtenido: 1 },
      { tabla: 'pagos', esperado: 3, obtenido: null },
    ]);
  });
});

describe('depuración tras restaurar', () => {
  const revocacion = {
    cliente_id: 2,
    tipo: 'datos_biometricos',
    evento: 'revocacion',
    version_aviso: 1,
    registrado_por: 1,
    creado_en: '2026-11-30 10:00:00',
  };

  it('elimina los rostros de clientes que ya no tenían rostro antes de restaurar', () => {
    const plan = planificarDepuracion({
      antes: { clientes: [1, 2, 3], conRostro: [1], revocaciones: [] },
      despues: { conRostro: [1, 2, 3], revocaciones: [] },
    });

    expect(plan.rostrosAEliminar).toEqual([2, 3]);
  });

  it('conserva los rostros de clientes que no existían en la base anterior', () => {
    const plan = planificarDepuracion({
      antes: { clientes: [1], conRostro: [1], revocaciones: [] },
      despues: { conRostro: [1, 9], revocaciones: [] },
    });

    expect(plan.rostrosAEliminar).toEqual([]);
  });

  it('vuelve a insertar las revocaciones que el respaldo no tiene', () => {
    const plan = planificarDepuracion({
      antes: { clientes: [2], conRostro: [], revocaciones: [revocacion] },
      despues: { conRostro: [2], revocaciones: [] },
    });

    expect(plan.revocacionesAInsertar).toEqual([revocacion]);
    expect(plan.rostrosAEliminar).toEqual([2]);
  });

  it('elimina el rostro antiguo aunque la persona lo registrara de nuevo tras revocar', () => {
    const plan = planificarDepuracion({
      antes: { clientes: [2], conRostro: [2], revocaciones: [revocacion] },
      despues: { conRostro: [2], revocaciones: [] },
    });

    expect(plan.rostrosAEliminar).toEqual([2]);
  });

  it('no duplica las revocaciones que ya están restauradas', () => {
    const plan = planificarDepuracion({
      antes: { clientes: [2], conRostro: [], revocaciones: [revocacion] },
      despues: { conRostro: [], revocaciones: [{ ...revocacion }] },
    });

    expect(plan.revocacionesAInsertar).toEqual([]);
  });
});
