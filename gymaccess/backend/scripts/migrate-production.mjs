// Sprint 6 (FR-005, R-61): crea la base de producción desde cero.
// Uso (desde backend/): npm run db:migrate-production
// Aplica las migraciones 001 a 005 y el seed de tipos de membresía. Nunca el
// seed 001, que crea una cuenta con contraseña conocida.

import 'dotenv/config';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import {
  conectar,
  datosDeConexion,
  describirDestino,
  listarTablas,
} from './lib/mysql-cli.js';

const BASE_DE_DATOS = new URL('../../database/', import.meta.url);

const ARCHIVOS = [
  'migrations/001_initial.sql',
  'migrations/002_sprint2.sql',
  'migrations/003_sprint3.sql',
  'migrations/004_sprint4.sql',
  'migrations/005_sprint5.sql',
  'seeds/002_tipos_membresia.sql',
];

async function main() {
  const datos = datosDeConexion();
  console.log(`Destino: ${describirDestino(datos)}`);
  const conexion = await conectar(datos, { multipleStatements: true });

  try {
    const [[{ version }]] = await conexion.query('SELECT VERSION() AS version');
    console.log(`Versión de MySQL: ${version}`);

    const existentes = [
      ...(await listarTablas(conexion)),
      ...(await listarTablas(conexion, 'VIEW')),
    ];
    if (existentes.length > 0) {
      throw new Error(
        `La base ya tiene ${existentes.length} tabla(s) o vista(s). Las migraciones solo se aplican sobre una base vacía.`
      );
    }

    for (const archivo of ARCHIVOS) {
      const ruta = fileURLToPath(new URL(archivo, BASE_DE_DATOS));
      try {
        await conexion.query(await readFile(ruta, 'utf8'));
      } catch (error) {
        throw new Error(
          `Falló el archivo ${archivo} (${error.code}): ${error.message}\n` +
            'Vacíe la base y vuelva a ejecutar el comando desde el principio.'
        );
      }
      console.log(`Aplicado: ${archivo}`);
    }

    console.log(`Tablas: ${(await listarTablas(conexion)).join(', ')}`);
    console.log(`Vistas: ${(await listarTablas(conexion, 'VIEW')).join(', ')}`);
    console.log('Base de producción lista. Cree la cuenta con: npm run db:seed-admin');
  } finally {
    await conexion.end();
  }
}

main().catch((error) => {
  console.error(`No se pudo preparar la base: ${error.message}`);
  process.exitCode = 1;
});
