// Iconos SVG de trazo, decorativos: el texto de al lado siempre los nombra.

const ICONOS = {
  resumen: (
    <>
      <path d="M4 20V10" />
      <path d="M10 20V4" />
      <path d="M16 20v-7" />
    </>
  ),
  clientes: (
    <>
      <circle cx="10" cy="7" r="3.2" />
      <path d="M4 20c0-3.3 2.7-6 6-6s6 2.7 6 6" />
    </>
  ),
  membresias: (
    <>
      <rect x="3" y="5" width="18" height="14" rx="3" />
      <path d="M3 10h18" />
      <path d="M7 15h4" />
    </>
  ),
  pagos: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5v9M14.5 9.8c-.5-.8-1.4-1.2-2.5-1.2-1.4 0-2.5.8-2.5 1.9 0 2.6 5 1.3 5 3.9 0 1.1-1.1 1.9-2.5 1.9-1.1 0-2-.4-2.5-1.2" />
    </>
  ),
  acceso: (
    <>
      <path d="M12 3l7 3v5.5c0 4.4-3 8-7 9.5-4-1.5-7-5.1-7-9.5V6l7-3z" />
      <path d="M9.2 11.8l2 2 3.6-3.8" />
    </>
  ),
  bloqueo: (
    <>
      <path d="M12 3l7 3v5.5c0 4.4-3 8-7 9.5-4-1.5-7-5.1-7-9.5V6l7-3z" />
      <path d="M9.5 9.5l5 5M14.5 9.5l-5 5" />
    </>
  ),
  entrenamiento: <path d="M7 8v8M4 9.5v5M17 8v8M20 9.5v5M7 12h10" />,
  reportes: (
    <>
      <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8l-5-5z" />
      <path d="M14 3v5h5" />
      <path d="M9 16v-3M12 16v-5M15 16v-2" />
    </>
  ),
  usuarios: (
    <>
      <circle cx="8.5" cy="7.5" r="2.8" />
      <circle cx="16" cy="8.5" r="2.2" />
      <path d="M3.5 19c0-2.8 2.2-5 5-5s5 2.2 5 5" />
      <path d="M14.5 14.2c2.6.2 4.5 2.2 4.5 4.8" />
    </>
  ),
  objetivo: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <circle cx="12" cy="12" r="4.5" />
      <circle cx="12" cy="12" r="1" />
    </>
  ),
  trofeo: (
    <>
      <path d="M8 4h8v5a4 4 0 0 1-8 0V4z" />
      <path d="M8 6H5v1.5A3 3 0 0 0 8 10.5M16 6h3v1.5a3 3 0 0 1-3 3M12 13v3.5M8.5 20h7M10 16.5h4V20h-4z" />
    </>
  ),
  progreso: (
    <>
      <path d="M4 17l5-5 4 3 7-8" />
      <path d="M15 7h5v5" />
    </>
  ),
  alerta: (
    <>
      <path d="M12 4l9 15.5H3L12 4z" />
      <path d="M12 10v4M12 17v.01" />
    </>
  ),
  salir: (
    <>
      <path d="M14 4H6a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h8" />
      <path d="M10 12h10M17 8.5l3.5 3.5-3.5 3.5" />
    </>
  ),
  ojo: (
    <>
      <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" />
      <circle cx="12" cy="12" r="3" />
    </>
  ),
  ojoCerrado: (
    <>
      <path d="M4 4l16 16" />
      <path d="M9.6 5.8A9.6 9.6 0 0 1 12 5.5c6 0 9.5 6.5 9.5 6.5a16 16 0 0 1-2.7 3.4M6.2 7.4A16.5 16.5 0 0 0 2.5 12S6 18.5 12 18.5a9 9 0 0 0 4-.9" />
    </>
  ),
  flecha: <path d="M5 12h14M13 6l6 6-6 6" />,
};

export default function Icono({ nombre, className = 'icono' }) {
  const trazos = ICONOS[nombre];
  if (!trazos) return null;
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {trazos}
    </svg>
  );
}
