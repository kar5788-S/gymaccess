// Sprint 6 (FR-026, FR-027, R-64): restaura un respaldo y evita que reaparezcan
// rostros revocados o eliminados después de generarlo.
// Uso (desde backend/):
//   npm run db:restore -- --file <respaldo.sql> [--overwrite] [--confirm-review]

import 'dotenv/config';
import { access, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { parseArgs } from 'node:util';
import {
  conectar,
  contarFilas,
  datosDeConexion,
  describirDestino,
  ejecutarHerramienta,
  esDestinoLocal,
  listarTablas,
} from './lib/mysql-cli.js';
import { compararConteos, planificarDepuracion } from './lib/respaldo.js';

const existe = (ruta) =>
  access(ruta).then(
    () => true,
    () => false
  );

async function leerRostros(conexion) {
  const [filas] = await conexion.query('SELECT cliente_id FROM rostros');
  return filas.map((f) => f.cliente_id);
}

async function leerRevocaciones(conexion) {
  const [filas] = await conexion.query(
    `SELECT cliente_id, tipo, evento, version_aviso, registrado_por, creado_en
       FROM consentimientos
      WHERE tipo = 'datos_biometricos' AND evento = 'revocacion'
      ORDER BY id`
  );
  return filas;
}

// Estado biométrico de la base antes de sobrescribirla.
async function leerEstadoPrevio(conexion) {
  const tablas = await listarTablas(conexion);
  const necesarias = ['clientes', 'rostros', 'consentimientos'];
  if (!necesarias.every((t) => tablas.includes(t))) return null;
  const [clientes] = await conexion.query('SELECT id FROM clientes');
  return {
    clientes: clientes.map((c) => c.id),
    conRostro: await leerRostros(conexion),
    revocaciones: await leerRevocaciones(conexion),
  };
}

async function depurar(conexion, antes) {
  const plan = planificarDepuracion({
    antes,
    despues: {
      conRostro: await leerRostros(conexion),
      revocaciones: await leerRevocaciones(conexion),
    },
  });
  const sinInsertar = [];

  await conexion.beginTransaction();
  try {
    if (plan.rostrosAEliminar.length > 0) {
      await conexion.query('DELETE FROM rostros WHERE cliente_id IN (?)', [
        plan.rostrosAEliminar,
      ]);
    }
    for (const e of plan.revocacionesAInsertar) {
      try {
        await conexion.query(
          `INSERT INTO consentimientos
             (cliente_id, tipo, evento, version_aviso, registrado_por, creado_en)
           VALUES (?, ?, ?, ?, ?, ?)`,
          [e.cliente_id, e.tipo, e.evento, e.version_aviso, e.registrado_por, e.creado_en]
        );
      } catch (error) {
        // El cliente o quien la registró no existe en el respaldo.
        if (error.code !== 'ER_NO_REFERENCED_ROW_2') throw error;
        sinInsertar.push(e.cliente_id);
      }
    }
    await conexion.commit();
  } catch (error) {
    await conexion.rollback();
    throw error;
  }

  console.log(`Rostros eliminados tras restaurar: ${plan.rostrosAEliminar.length}`);
  console.log(
    `Revocaciones vueltas a registrar: ${plan.revocacionesAInsertar.length - sinInsertar.length}`
  );
  if (sinInsertar.length > 0) {
    console.warn(
      `Revise a mano las revocaciones de estos clientes (id): ${sinInsertar.join(', ')}.`
    );
  }
}

async function main() {
  const { values } = parseArgs({
    options: {
      file: { type: 'string' },
      overwrite: { type: 'boolean', default: false },
      'confirm-review': { type: 'boolean', default: false },
    },
  });
  if (!values.file) {
    throw new Error('Indique el respaldo con --file <archivo.sql>.');
  }
  const archivo = path.resolve(values.file);
  const manifiesto = archivo.replace(/\.sql$/, '.json');
  if (!(await existe(archivo)) || !(await existe(manifiesto))) {
    throw new Error('El respaldo no es válido: faltan el archivo .sql o su manifiesto .json.');
  }
  const { tablas: esperados } = JSON.parse(await readFile(manifiesto, 'utf8'));

  const datos = datosDeConexion();
  console.log(`Destino: ${describirDestino(datos)}`);
  if (!esDestinoLocal(datos) && !values['confirm-review']) {
    throw new Error(
      'El destino no es local. Revise las revocaciones posteriores al respaldo y confirme con --confirm-review.'
    );
  }

  // Si una restauración anterior falló, el estado previo quedó guardado aquí.
  const pendiente = `${archivo}.pendiente.json`;
  let antes = null;
  let conexion = await conectar(datos);
  try {
    const conteosPrevios = await contarFilas(conexion);
    const conDatos = Object.values(conteosPrevios).some((total) => total > 0);
    const hayPendiente = await existe(pendiente);

    if ((conDatos || hayPendiente) && !values.overwrite) {
      throw new Error('La base destino tiene datos. Use --overwrite si quiere reemplazarlos.');
    }
    if (hayPendiente) {
      antes = JSON.parse(await readFile(pendiente, 'utf8'));
      console.log('Se usa el estado guardado por una restauración anterior incompleta.');
    } else if (conDatos) {
      antes = await leerEstadoPrevio(conexion);
      if (antes) await writeFile(pendiente, JSON.stringify(antes), 'utf8');
    }
  } finally {
    await conexion.end();
  }

  const inicio = Date.now();
  await ejecutarHerramienta('mysql', datos, [datos.database], { entrada: archivo });

  conexion = await conectar(datos);
  try {
    const diferencias = compararConteos(esperados, await contarFilas(conexion));
    if (diferencias.length > 0) {
      const detalle = diferencias
        .map((d) => `${d.tabla}: esperado ${d.esperado}, obtenido ${d.obtenido}`)
        .join('; ');
      // Se depura igualmente para no dejar rostros revocados en la base.
      if (antes) await depurar(conexion, antes);
      throw new Error(`Los conteos no coinciden: ${detalle}.`);
    }
    console.log('Conteos por tabla iguales a los del manifiesto.');

    if (antes) {
      await depurar(conexion, antes);
    } else {
      console.warn(
        'La base estaba vacía: si este entorno va a usarse, revise a mano las revocaciones posteriores al respaldo.'
      );
    }
    // La vista debe poder consultarse en el servidor de destino.
    for (const vista of await listarTablas(conexion, 'VIEW')) {
      await conexion.query('SELECT * FROM ?? LIMIT 1', [vista]);
    }
  } finally {
    await conexion.end();
  }

  await rm(pendiente, { force: true });
  console.log(`Restauración completa en ${Math.round((Date.now() - inicio) / 1000)} s.`);
}

main().catch((error) => {
  console.error(`No se pudo restaurar: ${error.message}`);
  process.exitCode = 1;
});
