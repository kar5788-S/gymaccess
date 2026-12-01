// Estado como insignia de color. El texto siempre se muestra: el color solo
// ayuda a distinguirlo, no es la única señal.

const TONOS = {
  activa: 'bien',
  activo: 'bien',
  autorizado: 'bien',
  vigente: 'bien',
  cumplido: 'bien',
  'en curso': 'atencion',
  suspendida: 'atencion',
  pendiente: 'atencion',
  desactualizado: 'atencion',
  vencida: 'mal',
  rechazado: 'mal',
  revocado: 'mal',
  deshabilitado: 'mal',
};

export default function Insignia({ valor, children }) {
  return <span className={`insignia ${TONOS[valor] ?? 'neutro'}`}>{children ?? valor}</span>;
}
