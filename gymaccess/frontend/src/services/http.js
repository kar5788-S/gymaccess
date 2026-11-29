// Cliente HTTP compartido: envolvente JSON {exito, datos, error} (R-09).

// El valor local solo existe en desarrollo (Sprint 6, R-65).
const BASE =
  import.meta.env?.VITE_API_URL ||
  (import.meta.env?.DEV ? 'http://localhost:4000' : '');

const MENSAJE_SIN_CONEXION =
  'No se pudo comunicar con el servidor. Intente de nuevo.';

export async function apiFetch(ruta, { metodo = 'GET', datos, token } = {}) {
  const cabeceras = { 'Content-Type': 'application/json' };
  if (token) cabeceras.Authorization = `Bearer ${token}`;

  let respuesta;
  try {
    respuesta = await fetch(`${BASE}${ruta}`, {
      method: metodo,
      headers: cabeceras,
      body: datos !== undefined ? JSON.stringify(datos) : undefined,
    });
  } catch {
    const error = new Error(MENSAJE_SIN_CONEXION);
    error.codigo = 'SIN_CONEXION';
    throw error;
  }

  let cuerpo = null;
  try {
    cuerpo = await respuesta.json();
  } catch {
    cuerpo = null;
  }

  if (!respuesta.ok || !cuerpo?.exito) {
    const error = new Error(cuerpo?.error?.mensaje || MENSAJE_SIN_CONEXION);
    error.codigo = cuerpo?.error?.codigo || 'ERROR_INTERNO';
    error.status = respuesta.status;
    error.detalles = cuerpo?.error?.detalles;
    // Sprint 5: la sesión muestra la pantalla de aceptación, también si la
    // versión del aviso cambia a media sesión (FR-009).
    if (error.codigo === 'AVISO_NO_ACEPTADO') {
      window.dispatchEvent(new CustomEvent('aviso-pendiente'));
    }
    throw error;
  }

  return cuerpo;
}
