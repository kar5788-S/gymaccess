// T048 [US5] Modelo de rostros: una fila por cliente (UNIQUE en
// `cliente_id`), `descriptor_facial VARBINARY(512)` (R-15).
// Única excepción a la prohibición de DELETE (FR-022 / R-27): la baja del
// cliente elimina esta fila; el descriptor JAMÁS se expone en respuestas.

import { consultar, consultarCon, ejecutarCon } from '../config/db.js';

const METADATOS = 'id, cliente_id, fecha_registro, estado';

// Registro o reemplazo en la misma fila (FR-011: re-registro = UPDATE).
export async function guardar({ cliente_id, descriptor_facial }, conexion) {
  const existente = await findByClienteId(cliente_id, true, conexion);
  if (existente) {
    await ejecutarCon(
      conexion,
      `UPDATE rostros
          SET descriptor_facial = ?, fecha_registro = CURRENT_TIMESTAMP, estado = 'activo'
        WHERE cliente_id = ?`,
      [descriptor_facial, cliente_id]
    );
    return { id: existente.id, reemplazado: true };
  }
  const resultado = await ejecutarCon(
    conexion,
    `INSERT INTO rostros (cliente_id, descriptor_facial) VALUES (?, ?)`,
    [cliente_id, descriptor_facial]
  );
  return { id: resultado.insertId, reemplazado: false };
}

// `conDescriptor` solo se usa en el servidor para cotejo (US6); las
// respuestas de la API jamás lo solicitan (FR-017).
export async function findByClienteId(clienteId, conDescriptor = false, conexion) {
  const columnas = conDescriptor ? `${METADATOS}, descriptor_facial` : METADATOS;
  const filas = await consultarCon(
    conexion,
    `SELECT ${columnas} FROM rostros WHERE cliente_id = ? LIMIT 1`,
    [clienteId]
  );
  return filas[0] ?? null;
}

// Descriptores activos para el cotejo en el servidor (US6, R-14). Sin
// aceptación biométrica vigente o desactualizada, el descriptor ni siquiera se
// carga en memoria (R-53, FR-016).
export async function listarConDescriptor() {
  return consultar(
    `SELECT r.cliente_id, r.descriptor_facial
       FROM rostros r
      WHERE r.estado = 'activo'
        AND (SELECT c.evento
               FROM consentimientos c
              WHERE c.cliente_id = r.cliente_id
                AND c.tipo = 'datos_biometricos'
              ORDER BY c.id DESC
              LIMIT 1) = 'aceptacion'`
  );
}

// Excepción FR-022: eliminación física al dar de baja al cliente o al revocar
// el consentimiento biométrico (RN-S5-05).
export async function eliminarPorCliente(clienteId, conexion) {
  const resultado = await ejecutarCon(
    conexion,
    'DELETE FROM rostros WHERE cliente_id = ?',
    [clienteId]
  );
  return resultado.affectedRows > 0;
}
