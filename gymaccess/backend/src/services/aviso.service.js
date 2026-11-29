// Aviso de privacidad versionado (R-47): un archivo JSON por versión; la
// vigente es la del número mayor. Se lee y valida una vez y queda en memoria.

import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { obtenerResponsable } from '../config/privacidad.js';
import { AppError, codigosError } from '../utils/errors.js';

const DIRECTORIO = fileURLToPath(new URL('../privacidad/avisos/', import.meta.url));
const NOMBRE_ARCHIVO = /^aviso-v(\d+)\.json$/;

const cache = new Map();

const esTexto = (valor) => typeof valor === 'string' && valor.trim() !== '';
const esListaNoVacia = (valor) => Array.isArray(valor) && valor.length > 0;

function esAvisoValido(aviso, numero) {
  return (
    aviso?.version === numero &&
    numero >= 1 &&
    /^\d{4}-\d{2}-\d{2}$/.test(aviso.fecha_publicacion ?? '') &&
    esTexto(aviso.titulo) &&
    esListaNoVacia(aviso.secciones) &&
    aviso.secciones.every(
      (s) => esTexto(s?.titulo) && esListaNoVacia(s.parrafos) && s.parrafos.every(esTexto)
    )
  );
}

function cargar(directorio) {
  if (cache.has(directorio)) return cache.get(directorio);

  try {
    const [mayor] = readdirSync(directorio)
      .map((nombre) => ({ nombre, numero: Number(NOMBRE_ARCHIVO.exec(nombre)?.[1]) }))
      .filter((a) => Number.isInteger(a.numero))
      .sort((a, b) => b.numero - a.numero);
    if (!mayor) throw new Error('No hay versiones publicadas del aviso.');

    const aviso = JSON.parse(readFileSync(join(directorio, mayor.nombre), 'utf8'));
    if (!esAvisoValido(aviso, mayor.numero)) {
      throw new Error(`El archivo ${mayor.nombre} no es un aviso válido.`);
    }

    cache.set(directorio, aviso);
    return aviso;
  } catch (error) {
    // El detalle solo va al log del servidor, nunca al usuario.
    console.error('[privacidad]', error.message);
    throw new AppError(
      codigosError.AVISO_NO_DISPONIBLE,
      'El aviso de privacidad no está disponible. Intente más tarde.',
      503
    );
  }
}

export function versionVigente(directorio = DIRECTORIO) {
  return cargar(directorio).version;
}

export function obtenerAviso(directorio = DIRECTORIO) {
  const { version, fecha_publicacion, titulo, secciones } = cargar(directorio);
  return { version, fecha_publicacion, titulo, secciones, responsable: obtenerResponsable() };
}

export function reiniciarCache() {
  cache.clear();
}
