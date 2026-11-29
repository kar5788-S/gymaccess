// Sprint 6 (R-64): reglas puras del respaldo y la restauración.

import path from 'node:path';

// `true` si la carpeta es el repositorio o está dentro de él.
export function esRutaDentroDe(base, carpeta) {
  const relativa = path.relative(path.resolve(base), path.resolve(carpeta));
  return (
    relativa === '' ||
    (relativa !== '..' &&
      !relativa.startsWith(`..${path.sep}`) &&
      !path.isAbsolute(relativa))
  );
}

export function nombreDeRespaldo(fecha) {
  const dos = (n) => String(n).padStart(2, '0');
  const dia = `${fecha.getFullYear()}${dos(fecha.getMonth() + 1)}${dos(fecha.getDate())}`;
  const hora = `${dos(fecha.getHours())}${dos(fecha.getMinutes())}${dos(fecha.getSeconds())}`;
  return `gymaccess-${dia}-${hora}.sql`;
}

// Quita `DEFINER=...` de las líneas de definición para que la vista funcione al
// restaurar en otro servidor. Las líneas de datos no se tocan.
export function quitarDefinidor(volcado) {
  return volcado
    .split('\n')
    .map((linea) =>
      linea.startsWith('/*!') || linea.startsWith('CREATE')
        ? linea.replace(/DEFINER=`[^`]*`@`[^`]*`/g, '')
        : linea
    )
    .join('\n');
}

export function compararConteos(esperados, obtenidos) {
  const tablas = new Set([...Object.keys(esperados), ...Object.keys(obtenidos)]);
  return [...tablas]
    .sort()
    .filter((tabla) => esperados[tabla] !== obtenidos[tabla])
    .map((tabla) => ({
      tabla,
      esperado: esperados[tabla] ?? null,
      obtenido: obtenidos[tabla] ?? null,
    }));
}

const claveDeEvento = (evento) =>
  [evento.cliente_id, evento.tipo, evento.evento, String(evento.creado_en)].join('|');

// Decide qué hacer para que una restauración no «resucite» rostros (FR-027).
//   antes:   { clientes, conRostro, revocaciones } de la base previa
//   despues: { conRostro, revocaciones } de la base recién restaurada
export function planificarDepuracion({ antes, despues }) {
  const existian = new Set(antes.clientes);
  const teniaRostro = new Set(antes.conRostro);
  const restauradas = new Set(despues.revocaciones.map(claveDeEvento));

  // Revocaciones posteriores al respaldo: el rostro restaurado es anterior a
  // ellas y debe eliminarse aunque la persona registrara otro después.
  const revocacionesAInsertar = antes.revocaciones.filter(
    (evento) => !restauradas.has(claveDeEvento(evento))
  );
  const revocados = new Set(revocacionesAInsertar.map((e) => e.cliente_id));

  return {
    rostrosAEliminar: despues.conRostro.filter(
      (id) => revocados.has(id) || (existian.has(id) && !teniaRostro.has(id))
    ),
    revocacionesAInsertar,
  };
}
