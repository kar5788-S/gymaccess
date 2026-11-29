// Sprint 6 (R-61): credenciales de la cuenta administradora. Fuera de un
// entorno de desarrollo local no se admiten valores predeterminados.

import { POLITICA_CONTRASENA } from '../../src/validators/usuario.validators.js';

const CONTRASENA_DESARROLLO = 'Admin1234';
const LONGITUD_MINIMA = 12;
const SERVIDORES_LOCALES = ['localhost', '127.0.0.1', '::1'];

export function esServidorLocal(host) {
  return !host || SERVIDORES_LOCALES.includes(host);
}

export function resolverCredencialesAdmin(entorno = process.env) {
  const exigir =
    entorno.NODE_ENV === 'production' || !esServidorLocal(entorno.DB_HOST);
  const nombre = entorno.ADMIN_NOMBRE || 'Administrador';

  if (!exigir) {
    return {
      nombre,
      email: entorno.ADMIN_EMAIL || 'admin@gimnasio.test',
      contrasena: entorno.ADMIN_CONTRASENA || CONTRASENA_DESARROLLO,
    };
  }

  const email = entorno.ADMIN_EMAIL?.trim();
  const contrasena = entorno.ADMIN_CONTRASENA;
  const problemas = [];

  if (!email) problemas.push('defina ADMIN_EMAIL');
  if (!contrasena) {
    problemas.push('defina ADMIN_CONTRASENA');
  } else if (contrasena === CONTRASENA_DESARROLLO) {
    problemas.push('ADMIN_CONTRASENA no puede ser la contraseña predeterminada');
  } else if (
    contrasena.length < LONGITUD_MINIMA ||
    !POLITICA_CONTRASENA.test(contrasena)
  ) {
    problemas.push(
      `ADMIN_CONTRASENA debe tener al menos ${LONGITUD_MINIMA} caracteres, una mayúscula, un número y no llevar espacios`
    );
  }

  if (problemas.length > 0) {
    throw new Error(
      `No se creará la cuenta administradora en producción: ${problemas.join('; ')}.`
    );
  }

  return { nombre, email, contrasena };
}
