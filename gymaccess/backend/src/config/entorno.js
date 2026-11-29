const VARIABLES_OBLIGATORIAS = [
  'DB_NOMBRE',
  'DB_USUARIO',
  'DB_CONTRASENA',
  'JWT_SECRET',
  'CORS_ORIGEN',
  'TZ',
];

export const SECRETO_DESARROLLO = 'dev-secret-no-usar-en-produccion';
export const ZONA_HORARIA = 'America/Mexico_City';
const LONGITUD_MINIMA_SECRETO = 32;

// Un único origen exacto: https, sin ruta, barra final, comodines ni listas.
function esOrigenValido(valor) {
  if (valor.includes('*') || valor.includes(',')) return false;
  try {
    const url = new URL(valor);
    const esLocal = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
    return url.protocol === 'https:' && !esLocal && url.origin === valor;
  } catch {
    return false;
  }
}

// Reglas de producción (R-58). Los mensajes nombran la variable, nunca su valor.
function problemasDeProduccion(entorno) {
  const problemas = [];
  if (
    entorno.JWT_SECRET === SECRETO_DESARROLLO ||
    entorno.JWT_SECRET.length < LONGITUD_MINIMA_SECRETO
  ) {
    problemas.push(
      `JWT_SECRET debe tener al menos ${LONGITUD_MINIMA_SECRETO} caracteres y ser distinto del valor de desarrollo`
    );
  }
  if (!esOrigenValido(entorno.CORS_ORIGEN)) {
    problemas.push(
      'CORS_ORIGEN debe ser una sola dirección https del frontend, sin ruta ni barra final'
    );
  }
  if (entorno.TZ !== ZONA_HORARIA) {
    problemas.push(`TZ debe ser ${ZONA_HORARIA}`);
  }
  return problemas;
}

export function validarEntorno(entorno = process.env, advertir = console.warn) {
  const faltantes = VARIABLES_OBLIGATORIAS.filter(
    (nombre) => !entorno[nombre]?.trim()
  );
  const produccion = entorno.NODE_ENV === 'production';

  if (produccion && faltantes.length > 0) {
    throw new Error(
      `Configuración de producción incompleta. Faltan estas variables: ${faltantes.join(', ')}.`
    );
  }

  if (produccion) {
    const problemas = problemasDeProduccion(entorno);
    if (problemas.length > 0) {
      throw new Error(
        `Configuración de producción no válida: ${problemas.join('; ')}.`
      );
    }
  }

  if (!produccion && faltantes.length > 0) {
    advertir(
      `Configuración de desarrollo: se usarán valores predeterminados donde falte: ${faltantes.join(', ')}.`
    );
  }

  return {
    modo: produccion ? 'produccion' : 'desarrollo',
    faltantes,
  };
}
