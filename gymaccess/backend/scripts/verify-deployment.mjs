// Sprint 6 (FR-007, R-59): comprobaciones externas tras desplegar.
// Uso (desde backend/): npm run deploy:verify -- --api <url> --web <url>
// El registro de auditoría y la cámara se comprueban a mano.

import { readdir } from 'node:fs/promises';
import { parseArgs } from 'node:util';

const LIMITE_MS = 15000;
const CARPETA_MODELOS = new URL('../../frontend/public/modelos/', import.meta.url);
const ORIGENES_AJENOS = ['http://localhost:5173', 'https://origen-ajeno.example.com'];

const pedir = (url, opciones = {}) =>
  fetch(url, { signal: AbortSignal.timeout(LIMITE_MS), ...opciones });

function exigir(condicion, mensaje) {
  if (!condicion) throw new Error(mensaje);
}

const enviarLogin = (api, cuerpo) =>
  pedir(`${api}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: cuerpo,
  });

function comprobaciones(api, web) {
  return [
    [
      '1. El sitio y la API responden por HTTPS',
      async () => {
        for (const url of [web, `${api}/api/health`]) {
          exigir(url.startsWith('https://'), `${url} no usa HTTPS`);
          const res = await pedir(url);
          exigir(res.status === 200, `${url} respondió ${res.status}`);
        }
      },
    ],
    [
      '2. Las direcciones sin cifrar redirigen a HTTPS',
      async () => {
        for (const url of [web, `${api}/api/health`]) {
          const plana = url.replace(/^https:/, 'http:');
          const res = await pedir(plana, { redirect: 'manual' });
          const destino = res.headers.get('location') ?? '';
          exigir(
            [301, 302, 307, 308].includes(res.status) && destino.startsWith('https://'),
            `${plana} respondió ${res.status} sin redirigir a HTTPS`
          );
        }
      },
    ],
    [
      '3. Modo producción y base de datos disponible',
      async () => {
        const res = await pedir(`${api}/api/health`);
        const cuerpo = await res.json();
        exigir(res.status === 200, `health respondió ${res.status}`);
        exigir(cuerpo.datos?.modo === 'produccion', `modo: ${cuerpo.datos?.modo}`);
        exigir(cuerpo.datos?.baseDatos === 'ok', 'la base no está disponible');
      },
    ],
    [
      '4. Solo el origen del frontend está autorizado',
      async () => {
        const origenWeb = new URL(web).origin;
        const permitido = async (origen) => {
          const res = await pedir(`${api}/api/health`, { headers: { Origin: origen } });
          const cabecera = res.headers.get('access-control-allow-origin');
          return cabecera === origen || cabecera === '*';
        };
        exigir(await permitido(origenWeb), `${origenWeb} no está autorizado`);
        for (const origen of ORIGENES_AJENOS) {
          exigir(!(await permitido(origen)), `${origen} está autorizado`);
        }
      },
    ],
    [
      '5. Las credenciales de desarrollo son rechazadas',
      async () => {
        const res = await enviarLogin(
          api,
          JSON.stringify({ email: 'admin@gimnasio.test', contraseña: 'Admin1234' })
        );
        exigir(res.status === 401, `se esperaba 401 y respondió ${res.status}`);
      },
    ],
    [
      '6. Un JSON mal formado se rechaza sin detalles internos',
      async () => {
        const res = await enviarLogin(api, '{"email":');
        const texto = await res.text();
        exigir(res.status === 400, `se esperaba 400 y respondió ${res.status}`);
        exigir(texto.includes('"VALIDACION"'), 'respuesta inesperada');
        exigir(!/SyntaxError|\n\s+at |node_modules/.test(texto), 'expone detalles internos');
      },
    ],
    [
      '7. Una ruta interna del sitio devuelve la aplicación',
      async () => {
        const res = await pedir(`${web}/clients`);
        const texto = await res.text();
        exigir(res.status === 200, `respondió ${res.status}`);
        exigir(texto.includes('id="root"'), 'no devolvió la aplicación');
      },
    ],
    [
      '8. Los modelos faciales se descargan',
      async () => {
        const manifiestos = (await readdir(CARPETA_MODELOS)).filter((n) =>
          n.endsWith('manifest.json')
        );
        exigir(manifiestos.length > 0, 'no hay manifiestos locales que comprobar');
        for (const nombre of manifiestos) {
          const res = await pedir(`${web}/modelos/${nombre}`);
          const texto = await res.text();
          exigir(
            res.status === 200 && texto.trimStart().startsWith('['),
            `no se descarga ${nombre}`
          );
        }
      },
    ],
  ];
}

async function main() {
  const { values } = parseArgs({
    options: { api: { type: 'string' }, web: { type: 'string' } },
  });
  if (!values.api || !values.web) {
    throw new Error('Indique las direcciones con --api <url> y --web <url>.');
  }
  const sinBarra = (url) => url.replace(/\/+$/, '');
  let fallidas = 0;

  for (const [nombre, comprobar] of comprobaciones(sinBarra(values.api), sinBarra(values.web))) {
    try {
      await comprobar();
      console.log(`aprobado     ${nombre}`);
    } catch (error) {
      fallidas += 1;
      const motivo = error.cause?.code ? `${error.message} (${error.cause.code})` : error.message;
      console.log(`no aprobado  ${nombre}: ${motivo}`);
    }
  }

  console.log(
    fallidas === 0
      ? 'Todas las comprobaciones pasaron. Revise a mano la auditoría y la cámara.'
      : `${fallidas} comprobación(es) no pasaron.`
  );
  if (fallidas > 0) process.exitCode = 1;
}

main().catch((error) => {
  console.error(`No se pudo verificar: ${error.message}`);
  process.exitCode = 1;
});
