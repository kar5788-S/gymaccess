// Sprint 6 (R-62, FR-016): resumen de un error apto para los registros. Nunca
// incluye el cuerpo de la solicitud, consultas SQL ni propiedades adjuntas.

// Propiedades que delatan que el mensaje puede contener datos de la persona.
const PROPIEDADES_SENSIBLES = ['sql', 'sqlMessage', 'body', 'token'];

export function resumirError(error) {
  if (!error || typeof error !== 'object') return { name: typeof error };

  const resumen = { name: error.name };
  for (const clave of ['code', 'errno', 'sqlState']) {
    if (error[clave] !== undefined) resumen[clave] = error[clave];
  }

  const sensible = PROPIEDADES_SENSIBLES.some((clave) => clave in error);
  if (!sensible) resumen.message = error.message;

  // Solo las líneas de ubicación: la primera línea de la pila repite el mensaje.
  const ubicaciones = String(error.stack ?? '')
    .split('\n')
    .filter((linea) => /^\s+at /.test(linea));
  if (ubicaciones.length > 0) resumen.pila = ubicaciones.join('\n');

  return resumen;
}
