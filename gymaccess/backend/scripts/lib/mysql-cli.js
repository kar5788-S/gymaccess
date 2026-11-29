// Sprint 6: utilidades compartidas por los scripts de base de datos. La
// contraseña viaja por la variable MYSQL_PWD, nunca como argumento.

import { spawn } from 'node:child_process';
import { createReadStream } from 'node:fs';
import path from 'node:path';
import mysql from 'mysql2/promise';
import { esServidorLocal } from './credenciales-admin.js';

export function datosDeConexion(entorno = process.env) {
  const faltan = ['DB_NOMBRE', 'DB_USUARIO'].filter((n) => !entorno[n]?.trim());
  if (faltan.length > 0) {
    throw new Error(`Defina estas variables antes de continuar: ${faltan.join(', ')}.`);
  }
  return {
    host: entorno.DB_HOST || 'localhost',
    port: Number(entorno.DB_PORT || 3306),
    user: entorno.DB_USUARIO,
    password: entorno.DB_CONTRASENA || '',
    database: entorno.DB_NOMBRE,
  };
}

export const describirDestino = ({ host, port, database }) =>
  `${host}:${port}/${database}`;

export const esDestinoLocal = ({ host }) => esServidorLocal(host);

export function conectar(datos, opciones = {}) {
  return mysql.createConnection({ ...datos, dateStrings: true, ...opciones });
}

export async function listarTablas(conexion, tipo = 'BASE TABLE') {
  const [filas] = await conexion.query(
    `SELECT TABLE_NAME AS nombre FROM information_schema.TABLES
      WHERE TABLE_SCHEMA = DATABASE() AND TABLE_TYPE = ?
      ORDER BY TABLE_NAME`,
    [tipo]
  );
  return filas.map((f) => f.nombre);
}

export async function contarFilas(conexion) {
  const conteos = {};
  for (const tabla of await listarTablas(conexion)) {
    const [[fila]] = await conexion.query('SELECT COUNT(*) AS total FROM ??', [tabla]);
    conteos[tabla] = Number(fila.total);
  }
  return conteos;
}

// Ejecuta `mysql` o `mysqldump`. `MYSQL_BIN_DIR` indica su carpeta si no están
// en el PATH. `entrada` es un archivo que se envía por la entrada estándar.
export function ejecutarHerramienta(nombre, datos, argumentos, { entrada } = {}) {
  const ejecutable = process.platform === 'win32' ? `${nombre}.exe` : nombre;
  const carpeta = process.env.MYSQL_BIN_DIR;
  const comando = carpeta ? path.join(carpeta, ejecutable) : ejecutable;
  const completos = [
    `--host=${datos.host}`,
    `--port=${datos.port}`,
    `--user=${datos.user}`,
    '--protocol=TCP',
    '--default-character-set=utf8mb4',
    ...argumentos,
  ];

  return new Promise((resolver, rechazar) => {
    const proceso = spawn(comando, completos, {
      env: { ...process.env, MYSQL_PWD: datos.password },
      stdio: [entrada ? 'pipe' : 'ignore', 'ignore', 'pipe'],
    });
    let errores = '';
    proceso.stderr.on('data', (parte) => {
      errores += parte;
    });
    proceso.on('error', (error) => {
      rechazar(
        new Error(
          error.code === 'ENOENT'
            ? `No se encontró ${nombre}. Defina MYSQL_BIN_DIR con la carpeta de MySQL.`
            : `No se pudo ejecutar ${nombre} (${error.code}).`
        )
      );
    });
    proceso.on('close', (codigo) => {
      if (codigo === 0) return resolver();
      return rechazar(new Error(`${nombre} terminó con errores: ${errores.trim()}`));
    });
    if (entrada) {
      proceso.stdin.on('error', () => {}); // el cierre informa el fallo real
      createReadStream(entrada).pipe(proceso.stdin);
    }
  });
}
