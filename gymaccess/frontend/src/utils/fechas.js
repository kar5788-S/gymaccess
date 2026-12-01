// Fechas legibles en la hora del centro de México (FR-036).

const FORMATO = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/Mexico_City',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

const SOLO_FECHA = /^\d{4}-\d{2}-\d{2}$/;

// Formatea solo las fechas técnicas (ISO, con «T»); el resto ya llega legible.
export function formatearSiEsIso(valor) {
  if (!valor) return '—';
  return /^\d{4}-\d{2}-\d{2}T/.test(valor) ? formatearFechaHora(valor) : valor;
}

// Devuelve 'AAAA-MM-DD HH:mm'. Una fecha sin hora se deja igual, porque
// interpretarla como UTC la movería al día anterior.
export function formatearFechaHora(valor) {
  if (!valor) return '—';
  if (SOLO_FECHA.test(valor)) return valor;

  const fecha = new Date(valor);
  if (Number.isNaN(fecha.getTime())) return String(valor);

  const partes = Object.fromEntries(
    FORMATO.formatToParts(fecha).map((p) => [p.type, p.value])
  );
  return `${partes.year}-${partes.month}-${partes.day} ${partes.hour}:${partes.minute}`;
}
