// Ilustración animada del inicio de sesión: escaneo facial y acceso
// autorizado. Es decorativa; no usa la cámara ni datos reales.

// Puntos de la malla del rostro y las uniones entre ellos.
const PUNTOS = [
  [180, 70], [148, 86], [212, 86], [134, 118], [160, 116], [200, 116], [226, 118],
  [180, 132], [140, 152], [180, 154], [220, 152], [158, 178], [180, 172], [202, 178], [180, 206],
];
const UNIONES = [
  [0, 1], [0, 2], [1, 3], [2, 6], [1, 4], [2, 5], [4, 7], [5, 7], [3, 4], [5, 6],
  [3, 8], [6, 10], [4, 8], [5, 10], [7, 9], [8, 9], [9, 10], [8, 11], [10, 13],
  [9, 12], [11, 12], [12, 13], [11, 14], [13, 14], [12, 14],
];

export default function EscenaFacial() {
  return (
    <div className="escena">
      <svg viewBox="0 0 360 290" className="escena-dibujo" aria-hidden="true" focusable="false">
        <defs>
          <linearGradient id="barrido" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#ff4b55" stopOpacity="0" />
            <stop offset="1" stopColor="#ff4b55" stopOpacity=".55" />
          </linearGradient>
        </defs>

        <g className="escena-esquinas">
          <path d="M92 70V44a10 10 0 0 1 10-10h26" />
          <path d="M268 70V44a10 10 0 0 0-10-10h-26" />
          <path d="M92 222v26a10 10 0 0 0 10 10h26" />
          <path d="M268 222v26a10 10 0 0 1-10 10h-26" />
        </g>

        <path
          className="escena-silueta"
          d="M180 52c-34 0-56 26-56 66 0 24 8 46 20 62 10 15 22 38 36 38s26-23 36-38c12-16 20-38 20-62 0-40-22-66-56-66z"
        />
        <path className="escena-silueta" d="M112 258c4-24 24-34 46-40M248 258c-4-24-24-34-46-40" />

        <g className="escena-malla">
          {UNIONES.map(([a, b]) => (
            <line
              key={`${a}-${b}`}
              x1={PUNTOS[a][0]}
              y1={PUNTOS[a][1]}
              x2={PUNTOS[b][0]}
              y2={PUNTOS[b][1]}
            />
          ))}
          {PUNTOS.map(([x, y], i) => (
            <circle key={`${x}-${y}`} cx={x} cy={y} r="3" style={{ animationDelay: `${i * 90}ms` }} />
          ))}
        </g>

        <g className="escena-barrido">
          <rect x="98" y="-4" width="164" height="42" fill="url(#barrido)" />
          <line x1="98" y1="38" x2="262" y2="38" />
        </g>
      </svg>

      <p className="escena-chip chip-acceso">
        <span className="chip-punto bien" />
        Acceso autorizado
      </p>
      <p className="escena-chip chip-membresia">
        <span className="chip-punto" />
        Membresía activa
      </p>
      <p className="escena-chip chip-pago">
        <span className="chip-punto" />
        Pago registrado
      </p>
    </div>
  );
}
