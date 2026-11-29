// Sprint 6 (R-65): al compilar en Vercel, la dirección de la API es obligatoria
// y nunca puede apuntar a un entorno local.

const SERVIDORES_LOCALES = ['localhost', '127.0.0.1', '[::1]'];

export function validarUrlApi({ url, enVercel }) {
  if (!enVercel) return;

  const valor = url?.trim();
  let valida = false;
  if (valor) {
    try {
      const destino = new URL(valor);
      valida =
        destino.protocol === 'https:' &&
        !SERVIDORES_LOCALES.includes(destino.hostname) &&
        !valor.endsWith('/');
    } catch {
      valida = false;
    }
  }

  if (!valida) {
    throw new Error(
      'VITE_API_URL es obligatoria al compilar en Vercel: debe ser la dirección https del backend, sin barra final y sin apuntar a un entorno local.'
    );
  }
}
