// Atributos para dibujar un avatar con iniciales junto a un nombre. Se pintan
// con CSS, así el texto de la celda sigue siendo solo el nombre.

const TONOS = 5;

export function datosPersona(nombre) {
  const palabras = (nombre ?? '').trim().split(/\s+/).filter(Boolean);
  if (palabras.length === 0) return {};

  const iniciales = palabras
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');
  const suma = [...palabras.join(' ')].reduce((total, letra) => total + letra.charCodeAt(0), 0);

  return { 'data-iniciales': iniciales, 'data-tono': suma % TONOS };
}
