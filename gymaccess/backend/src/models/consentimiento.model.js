// Modelo de consentimientos (R-49): registro de eventos de SOLO INSERCIÓN.
// El historial nunca se modifica ni se borra (FR-007).

import { consultar, consultarCon, ejecutarCon } from '../config/db.js';

// Historial de un cliente en orden cronológico, con quién registró cada evento.
export async function listarPorCliente(clienteId) {
  return consultar(
    `SELECT c.id, c.tipo, c.evento, c.version_aviso, c.creado_en,
            c.registrado_por, u.nombre AS registrado_por_nombre
       FROM consentimientos c
       JOIN usuarios u ON u.id = c.registrado_por
      WHERE c.cliente_id = ?
      ORDER BY c.id ASC`,
    [clienteId]
  );
}

// El titular es un cliente o un usuario del personal, nunca ambos.
export async function ultimoEvento({ clienteId, usuarioId, tipo }, conexion) {
  const esCliente = clienteId !== undefined && clienteId !== null;
  const columna = esCliente ? 'cliente_id' : 'usuario_id';
  const filas = await consultarCon(
    conexion,
    `SELECT id, evento, version_aviso, creado_en
       FROM consentimientos
      WHERE ${columna} = ? AND tipo = ?
      ORDER BY id DESC
      LIMIT 1`,
    [esCliente ? clienteId : usuarioId, tipo]
  );
  return filas[0] ?? null;
}

export async function crear(
  { cliente_id, usuario_id, tipo, evento, version_aviso, registrado_por },
  conexion
) {
  const resultado = await ejecutarCon(
    conexion,
    `INSERT INTO consentimientos
       (cliente_id, usuario_id, tipo, evento, version_aviso, registrado_por)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [cliente_id ?? null, usuario_id ?? null, tipo, evento, version_aviso ?? null, registrado_por]
  );
  return resultado.insertId;
}
