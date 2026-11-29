// Datos del responsable del tratamiento (R-48). Son opcionales: si faltan se
// muestra un marcador que dice expresamente que es ficticio.

const NOMBRE_FICTICIO =
  'Responsable ficticio de ejemplo (configure PRIVACIDAD_RESPONSABLE_NOMBRE)';
const DOMICILIO_FICTICIO =
  'Domicilio ficticio de ejemplo (configure PRIVACIDAD_RESPONSABLE_DOMICILIO)';

export function obtenerResponsable(entorno = process.env) {
  return {
    nombre: entorno.PRIVACIDAD_RESPONSABLE_NOMBRE?.trim() || NOMBRE_FICTICIO,
    domicilio: entorno.PRIVACIDAD_RESPONSABLE_DOMICILIO?.trim() || DOMICILIO_FICTICIO,
  };
}
