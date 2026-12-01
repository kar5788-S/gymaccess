// Barra de avance: una parte respecto de su total.

export default function Medidor({ titulo, valor, total }) {
  const porcentaje = total ? Math.min(100, Math.round((valor / total) * 100)) : 0;

  return (
    <figure className="tarjeta grafica medidor">
      <figcaption>{titulo}</figcaption>
      <p className="medidor-cifra">{`${porcentaje} %`}</p>
      <div
        className="medidor-pista"
        role="meter"
        aria-label={titulo}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={porcentaje}
      >
        <span style={{ width: `${porcentaje}%` }} />
      </div>
      <p className="grafica-nota">{`${valor} de ${total}`}</p>
    </figure>
  );
}
