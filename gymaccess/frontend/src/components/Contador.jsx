// Cifra que sube hasta su valor. Sin animación si la persona pidió reducir el
// movimiento o el navegador no lo informa.

import { useEffect, useState } from 'react';

const DURACION_MS = 900;

const animable = () =>
  Boolean(window.matchMedia?.('(prefers-reduced-motion: no-preference)').matches);

export default function Contador({ valor, formato = (v) => String(Math.round(v)) }) {
  const [actual, setActual] = useState(() => (animable() ? 0 : valor));

  useEffect(() => {
    if (!animable()) {
      setActual(valor);
      return undefined;
    }
    let cuadro;
    const inicio = performance.now();
    const avanzar = (instante) => {
      const avance = Math.min(1, Math.max(0, (instante - inicio) / DURACION_MS));
      setActual(valor * (1 - (1 - avance) ** 3));
      if (avance < 1) cuadro = requestAnimationFrame(avanzar);
    };
    cuadro = requestAnimationFrame(avanzar);
    // En una pestaña oculta no hay cuadros: la cifra final llega igual.
    const respaldo = setTimeout(() => setActual(valor), DURACION_MS + 200);
    return () => {
      cancelAnimationFrame(cuadro);
      clearTimeout(respaldo);
    };
  }, [valor]);

  return <>{formato(actual)}</>;
}
