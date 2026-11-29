// Sprint 6 (FR-024, R-64): respaldo completo, fechado y restaurable.
// Uso (desde backend/): npm run db:backup -- --out <carpeta-fuera-del-repositorio>
// El respaldo solo es válido si existen el archivo .sql y su manifiesto .json.

import 'dotenv/config';
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import {
  conectar,
  contarFilas,
  datosDeConexion,
  describirDestino,
  ejecutarHerramienta,
} from './lib/mysql-cli.js';
import {
  compararConteos,
  esRutaDentroDe,
  nombreDeRespaldo,
  quitarDefinidor,
} from './lib/respaldo.js';

const REPOSITORIO = fileURLToPath(new URL('../../../', import.meta.url));
const MARCA_FINAL = '-- Dump completed';

async function consultarBase(datos) {
  const conexion = await conectar(datos);
  try {
    const [[{ version }]] = await conexion.query('SELECT VERSION() AS version');
    return { version, conteos: await contarFilas(conexion) };
  } finally {
    await conexion.end();
  }
}

async function main() {
  const { values } = parseArgs({ options: { out: { type: 'string' } } });
  if (!values.out) {
    throw new Error('Indique la carpeta de destino con --out <carpeta>.');
  }
  const carpeta = path.resolve(values.out);
  if (esRutaDentroDe(REPOSITORIO, carpeta)) {
    throw new Error('La carpeta de destino debe estar fuera del repositorio.');
  }

  const datos = datosDeConexion();
  console.log(`Origen: ${describirDestino(datos)}`);
  const inicio = await consultarBase(datos);

  await mkdir(carpeta, { recursive: true });
  const fecha = new Date();
  const archivo = path.join(carpeta, nombreDeRespaldo(fecha));
  const manifiesto = archivo.replace(/\.sql$/, '.json');
  const temporal = `${archivo}.parcial`;

  try {
    await ejecutarHerramienta('mysqldump', datos, [
      '--single-transaction',
      '--hex-blob',
      '--no-tablespaces',
      '--set-gtid-purged=OFF',
      '--routines',
      '--triggers',
      `--result-file=${temporal}`,
      datos.database,
    ]);

    const volcado = await readFile(temporal, 'utf8');
    if (!volcado.includes(MARCA_FINAL)) {
      throw new Error('El volcado quedó incompleto.');
    }

    const fin = await consultarBase(datos);
    if (compararConteos(inicio.conteos, fin.conteos).length > 0) {
      throw new Error(
        'Los datos cambiaron durante el respaldo. Repítalo sin actividad en el sistema.'
      );
    }

    await writeFile(temporal, quitarDefinidor(volcado), 'utf8');
    await rename(temporal, archivo);
    await writeFile(
      manifiesto,
      `${JSON.stringify(
        {
          fecha: fecha.toISOString(),
          base: datos.database,
          version: fin.version,
          tablas: fin.conteos,
        },
        null,
        2
      )}\n`,
      'utf8'
    );
  } catch (error) {
    // Nunca queda una copia que parezca válida (FR-024).
    await Promise.all(
      [temporal, archivo, manifiesto].map((ruta) => rm(ruta, { force: true }))
    );
    throw error;
  }

  console.log(`Respaldo creado: ${archivo}`);
  console.log(`Manifiesto: ${manifiesto}`);
  console.log('Contiene datos personales y biométricos: guárdelo con acceso restringido.');
}

main().catch((error) => {
  console.error(`No se generó el respaldo: ${error.message}`);
  process.exitCode = 1;
});
