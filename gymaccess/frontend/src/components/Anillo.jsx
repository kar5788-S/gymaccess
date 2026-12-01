// Anillo de proporción entre partes de un total. Cada parte lleva etiqueta,
// cifra y porcentaje en la leyenda: el color nunca es la única señal.

const RADIO = 46;
const LARGO = 2 * Math.PI * RADIO;
const SEPARACION = 3;

export default function Anillo({ titulo, partes }) {
  const total = partes.reduce((suma, p) => suma + p.valor, 0);
  const porcentaje = (v) => (total ? Math.round((v / total) * 100) : 0);
  const visibles = partes.filter((p) => p.valor > 0);
  let recorrido = 0;

  return (
    <figure className="tarjeta grafica">
      <figcaption>{titulo}</figcaption>
      <div className="anillo">
        <svg
          viewBox="0 0 120 120"
          role="img"
          aria-label={`${titulo}: ${partes.map((p) => `${p.etiqueta} ${p.valor}`).join(', ')}`}
        >
          <circle className="anillo-pista" cx="60" cy="60" r={RADIO} />
          {visibles.map((p) => {
            const tramo = (p.valor / total) * LARGO;
            const hueco = visibles.length > 1 ? SEPARACION : 0;
            const inicio = recorrido;
            recorrido += tramo;
            return (
              <circle
                key={p.etiqueta}
                className={`anillo-parte ${p.tono}`}
                cx="60"
                cy="60"
                r={RADIO}
                strokeDasharray={`${Math.max(tramo - hueco, 0.5)} ${LARGO}`}
                strokeDashoffset={-inicio}
                transform="rotate(-90 60 60)"
              >
                <title>{`${p.etiqueta}: ${p.valor} (${porcentaje(p.valor)} %)`}</title>
              </circle>
            );
          })}
        </svg>
        <span className="anillo-total" aria-hidden="true">
          {total}
        </span>
      </div>
      {total === 0 ? (
        <p className="grafica-nota">Sin datos en este periodo</p>
      ) : (
        <ul className="leyenda">
          {partes.map((p) => (
            <li key={p.etiqueta}>
              <span className={`leyenda-marca ${p.tono}`} aria-hidden="true" />
              <span>{p.etiqueta}</span>
              <strong>{`${p.valor} · ${porcentaje(p.valor)} %`}</strong>
            </li>
          ))}
        </ul>
      )}
    </figure>
  );
}
