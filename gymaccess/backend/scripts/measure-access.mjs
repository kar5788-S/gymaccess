// Sprint 6 (SC-006, R-66): tiempo del servidor para validar un acceso facial.
// Uso (desde backend/): npm run perf:access
// Solo contra una base LOCAL cuyo nombre termine en _perf, ya migrada. Crea
// clientes ficticios con descriptores aleatorios.

import 'dotenv/config';
import { createServer } from 'node:http';
import os from 'node:os';
import { performance } from 'node:perf_hooks';
import { datosDeConexion, esDestinoLocal } from './lib/mysql-cli.js';

const ROSTROS = 500;
const INTENTOS = 200;
const CALENTAMIENTO = 10;
const META_MS = 200;

const descriptorAleatorio = () =>
  Array.from({ length: 128 }, () => Math.random() * 0.4 - 0.2);

function percentil(ordenados, p) {
  return ordenados[Math.ceil((p / 100) * ordenados.length) - 1];
}

async function main() {
  const datos = datosDeConexion();
  if (!esDestinoLocal(datos) || !datos.database.endsWith('_perf')) {
    throw new Error(
      'La medición solo se ejecuta contra una base local cuyo nombre termine en _perf.'
    );
  }

  // Se importan después de validar el destino: abren el pool de conexiones.
  const { pool } = await import('../src/config/db.js');
  const { default: app } = await import('../src/app.js');
  const { firmarToken } = await import('../src/config/jwt.js');
  const { serializarDescriptor } = await import('../src/utils/descriptor.js');
  const { versionVigente } = await import('../src/services/aviso.service.js');

  const insertar = async (sql, params) => (await pool.execute(sql, params))[0].insertId;
  let servidor;

  try {
    const version = versionVigente();
    const marca = Date.now();
    const usuarioId = await insertar(
      `INSERT INTO usuarios (nombre, email, contrasena_hash, rol, estado)
       VALUES ('Medición', ?, 'sin-acceso', 'administrador', 'activo')`,
      [`perf-${marca}@example.com`]
    );
    await insertar(
      `INSERT INTO consentimientos (usuario_id, tipo, evento, version_aviso, registrado_por)
       VALUES (?, 'datos_personales', 'aceptacion', ?, ?)`,
      [usuarioId, version, usuarioId]
    );
    const tipoId = await insertar(
      `INSERT INTO tipos_membresia (nombre, duracion_dias, precio)
       VALUES (?, 365, 1)`,
      [`Medición ${marca}`]
    );

    const [[{ total }]] = await pool.query('SELECT COUNT(*) AS total FROM rostros');
    if (total > 0) {
      throw new Error('La base ya tiene rostros. Use una base _perf recién migrada.');
    }

    console.log(`Creando ${ROSTROS} clientes ficticios...`);
    const descriptores = [];
    for (let i = 0; i < ROSTROS; i += 1) {
      const clienteId = await insertar(
        'INSERT INTO clientes (nombre_completo) VALUES (?)',
        [`Cliente de medición ${i + 1}`]
      );
      for (const tipo of ['datos_personales', 'datos_biometricos']) {
        await insertar(
          `INSERT INTO consentimientos (cliente_id, tipo, evento, version_aviso, registrado_por)
           VALUES (?, ?, 'aceptacion', ?, ?)`,
          [clienteId, tipo, version, usuarioId]
        );
      }
      await insertar(
        `INSERT INTO membresias
           (cliente_id, tipo_membresia_id, fecha_inicio, fecha_vencimiento, estado, precio)
         VALUES (?, ?, CURRENT_DATE, DATE_ADD(CURRENT_DATE, INTERVAL 1 YEAR), 'activa', 1)`,
        [clienteId, tipoId]
      );
      const descriptor = descriptorAleatorio();
      await insertar('INSERT INTO rostros (cliente_id, descriptor_facial) VALUES (?, ?)', [
        clienteId,
        serializarDescriptor(descriptor),
      ]);
      descriptores.push(descriptor);
    }

    // El tiempo se mide en el servidor: desde que llega la solicitud hasta que
    // se termina de enviar la respuesta.
    const tiempos = [];
    servidor = createServer((req, res) => {
      const inicio = performance.now();
      res.on('finish', () => tiempos.push(performance.now() - inicio));
      app(req, res);
    });
    await new Promise((listo) => servidor.listen(0, '127.0.0.1', listo));
    const url = `http://127.0.0.1:${servidor.address().port}/api/accesos/intento`;
    const token = firmarToken({
      sub: usuarioId,
      nombre: 'Medición',
      email: `perf-${marca}@example.com`,
      rol: 'administrador',
    });

    const resultados = {};
    for (let i = 0; i < CALENTAMIENTO + INTENTOS; i += 1) {
      // Mitad rostros conocidos (autorizados) y mitad desconocidos.
      const descriptor =
        i % 2 === 0
          ? descriptores[(i * 7) % descriptores.length]
          : descriptorAleatorio().map((v) => v + 1);
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ descriptor }),
      });
      const cuerpo = await res.json();
      if (!cuerpo.exito) {
        throw new Error(`El intento falló con ${res.status} ${cuerpo.error?.codigo}.`);
      }
      if (i >= CALENTAMIENTO) {
        const clave = cuerpo.datos.resultado;
        resultados[clave] = (resultados[clave] ?? 0) + 1;
      }
    }

    const ordenados = tiempos.slice(CALENTAMIENTO).sort((a, b) => a - b);
    const p95 = percentil(ordenados, 95);
    const [[{ version: versionBase }]] = await pool.query('SELECT VERSION() AS version');
    console.log(`Equipo: ${os.cpus()[0].model.trim()}, ${os.cpus().length} hilos, ${Math.round(os.totalmem() / 2 ** 30)} GB`);
    console.log(`Node ${process.version}, MySQL ${versionBase}`);
    console.log(`Rostros: ${ROSTROS}. Intentos medidos: ${ordenados.length} ${JSON.stringify(resultados)}`);
    console.log(
      `p50 ${percentil(ordenados, 50).toFixed(1)} ms · p95 ${p95.toFixed(1)} ms · máximo ${ordenados.at(-1).toFixed(1)} ms`
    );
    console.log(
      p95 < META_MS
        ? `Meta cumplida (p95 < ${META_MS} ms).`
        : `Meta NO cumplida (p95 ≥ ${META_MS} ms).`
    );
    if (p95 >= META_MS) process.exitCode = 1;
  } finally {
    servidor?.close();
    await pool.end();
  }
}

main().catch((error) => {
  console.error(`No se pudo medir: ${error.message}`);
  process.exitCode = 1;
});
