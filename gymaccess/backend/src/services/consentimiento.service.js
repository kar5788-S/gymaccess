// Reglas de consentimiento (R-49, R-50, R-52): estado derivado del último
// evento, validación en el servidor y registro auditado dentro de una
// transacción.

import * as clienteModelo from '../models/cliente.model.js';
import * as consentimientoModelo from '../models/consentimiento.model.js';
import * as rostroModelo from '../models/rostro.model.js';
import * as usuarioModelo from '../models/usuario.model.js';
import { versionVigente } from './aviso.service.js';
import { registrarEnTransaccion } from './auditoria.service.js';
import { AppError, codigosError } from '../utils/errors.js';
import { conTransaccion } from '../utils/transaccion.js';

export const MODULO_CONSENTIMIENTOS = 'consentimientos';
export const TIPOS_CONSENTIMIENTO = ['datos_personales', 'datos_biometricos'];
// Roles que deben aceptar el aviso antes de usar los módulos (FR-018).
export const ROLES_PERSONAL = ['administrador', 'recepcionista', 'entrenador'];

export function derivarEstado(evento, vigente) {
  if (!evento) return 'pendiente';
  if (evento.evento === 'revocacion') return 'revocado';
  return Number(evento.version_aviso) === vigente ? 'vigente' : 'desactualizado';
}

// Devuelve la versión aceptada o rechaza la operación (FR-008).
export function validarAceptacion(consentimiento) {
  if (consentimiento?.acepta !== true) {
    throw new AppError(
      codigosError.CONSENTIMIENTO_REQUERIDO,
      'Se requiere la aceptación del aviso de privacidad.',
      400
    );
  }
  const vigente = versionVigente();
  if (consentimiento.version_aviso !== vigente) {
    throw new AppError(
      codigosError.VERSION_AVISO_DESACTUALIZADA,
      'El aviso de privacidad cambió. Revise la versión vigente y acéptela.',
      400
    );
  }
  return vigente;
}

// Debe ejecutarse dentro de una transacción: la primera sentencia bloquea al
// titular para serializar envíos simultáneos (R-50).
export async function registrarAceptacion(
  { clienteId = null, usuarioId = null, tipo, version, registradoPor },
  conexion
) {
  if (clienteId !== null) await clienteModelo.bloquear(clienteId, conexion);
  else await usuarioModelo.bloquear(usuarioId, conexion);

  const ultimo = await consentimientoModelo.ultimoEvento({ clienteId, usuarioId, tipo }, conexion);
  if (derivarEstado(ultimo, version) === 'vigente') return { creado: false };

  await consentimientoModelo.crear(
    {
      cliente_id: clienteId,
      usuario_id: usuarioId,
      tipo,
      evento: 'aceptacion',
      version_aviso: version,
      registrado_por: registradoPor,
    },
    conexion
  );

  const titular = clienteId !== null ? `cliente #${clienteId}` : `usuario #${usuarioId}`;
  await registrarEnTransaccion(
    {
      usuarioId: registradoPor,
      accion: 'aceptar_consentimiento',
      modulo: MODULO_CONSENTIMIENTOS,
      descripcion: `Titular: ${titular}; tipo: ${tipo}; versión: ${version}.`,
    },
    conexion
  );
  return { creado: true };
}

async function exigirCliente(clienteId) {
  const cliente = await clienteModelo.findById(clienteId);
  if (!cliente) {
    throw new AppError(codigosError.NO_ENCONTRADO, 'El cliente no existe.', 404);
  }
  return cliente;
}

// Estado actual de los dos tipos, sin historial ni datos biométricos (FR-024).
export async function estadosDeCliente(clienteId) {
  const cliente = await exigirCliente(clienteId);
  const vigente = versionVigente();

  const consentimientos = [];
  for (const tipo of TIPOS_CONSENTIMIENTO) {
    const ultimo = await consentimientoModelo.ultimoEvento({ clienteId: cliente.id, tipo });
    consentimientos.push({
      tipo,
      estado: derivarEstado(ultimo, vigente),
      version: ultimo?.version_aviso ?? null,
      fecha: ultimo?.creado_en ?? null,
    });
  }

  const rostro = await rostroModelo.findByClienteId(cliente.id);
  return {
    cliente_id: cliente.id,
    version_vigente: vigente,
    rostro_registrado: Boolean(rostro),
    consentimientos,
  };
}

// Historial completo, exclusivo del administrador (US6, FR-023).
export async function historialDeCliente(clienteId) {
  const cliente = await exigirCliente(clienteId);
  const eventos = await consentimientoModelo.listarPorCliente(cliente.id);
  return eventos.map((e) => ({
    id: e.id,
    tipo: e.tipo,
    evento: e.evento,
    version: e.version_aviso,
    fecha: e.creado_en,
    registrado_por: { id: e.registrado_por, nombre: e.registrado_por_nombre },
  }));
}

export function errorClienteInactivo() {
  return new AppError(
    codigosError.CLIENTE_NO_ACTIVO,
    'El cliente está dado de baja. Reactívelo antes de registrar su información facial.',
    409
  );
}

// Regulariza a un cliente existente (FR-013). El consentimiento biométrico por
// sí solo exige que ya exista un rostro; si no, se acepta junto con la captura.
export async function registrarParaCliente(clienteId, datos, usuario) {
  const cliente = await exigirCliente(clienteId);
  const biometrico = datos.tipo === 'datos_biometricos';
  if (biometrico && cliente.estado === 'inactivo') throw errorClienteInactivo();
  if (biometrico && !(await rostroModelo.findByClienteId(cliente.id))) {
    throw new AppError(
      codigosError.ROSTRO_NO_ENCONTRADO,
      'El cliente no tiene un rostro registrado. Capture su rostro junto con el consentimiento.',
      409
    );
  }
  const version = validarAceptacion(datos);

  const { creado } = await conTransaccion(async (conexion) => {
    // El estado se vuelve a comprobar con la fila ya bloqueada (R-50).
    const bloqueado = await clienteModelo.bloquear(cliente.id, conexion);
    if (biometrico && bloqueado?.estado === 'inactivo') throw errorClienteInactivo();
    return registrarAceptacion(
      { clienteId: cliente.id, tipo: datos.tipo, version, registradoPor: usuario.id },
      conexion
    );
  });

  return { creado, datos: await estadosDeCliente(cliente.id) };
}

// ---- Consentimiento propio del personal (US4) ----

export async function estadoDeUsuario(usuarioId) {
  const vigente = versionVigente();
  const ultimo = await consentimientoModelo.ultimoEvento({
    usuarioId,
    tipo: 'datos_personales',
  });
  const estado = derivarEstado(ultimo, vigente);
  return {
    requiere_aceptacion: estado !== 'vigente',
    version_vigente: vigente,
    estado,
    version_aceptada: ultimo?.version_aviso ?? null,
    fecha: ultimo?.creado_en ?? null,
  };
}

// El titular es SIEMPRE el usuario de la sesión: del cuerpo solo se toman la
// aceptación y la versión (FR-019).
export async function aceptarPropio(datos, usuario) {
  const version = validarAceptacion(datos);
  const { creado } = await conTransaccion((conexion) =>
    registrarAceptacion(
      {
        usuarioId: usuario.id,
        tipo: 'datos_personales',
        version,
        registradoPor: usuario.id,
      },
      conexion
    )
  );
  return { creado, datos: await estadoDeUsuario(usuario.id) };
}

// ---- Revocación biométrica (US5, FR-020 a FR-022) ----

// Toda eliminación de un rostro queda auditada, sin datos biométricos (FR-025).
export async function auditarEliminacionBiometrica(clienteId, motivo, usuarioId, conexion) {
  return registrarEnTransaccion(
    {
      usuarioId,
      accion: 'eliminar_biometrico',
      modulo: MODULO_CONSENTIMIENTOS,
      descripcion: `Titular: cliente #${clienteId}; motivo: ${motivo}.`,
    },
    conexion
  );
}

// Registra la revocación y elimina el rostro en una sola transacción. No toca
// la ficha, los pagos, las membresías ni los accesos del cliente (RN-S5-05).
export async function revocarBiometrico(clienteId, usuario) {
  const cliente = await exigirCliente(clienteId);

  const rostroEliminado = await conTransaccion(async (conexion) => {
    await clienteModelo.bloquear(cliente.id, conexion);
    const ultimo = await consentimientoModelo.ultimoEvento(
      { clienteId: cliente.id, tipo: 'datos_biometricos' },
      conexion
    );
    const rostro = await rostroModelo.findByClienteId(cliente.id, false, conexion);
    // También puede eliminarse un rostro que nunca tuvo consentimiento.
    if (ultimo?.evento !== 'aceptacion' && !rostro) {
      throw new AppError(
        codigosError.SIN_CONSENTIMIENTO_REVOCABLE,
        'El cliente no tiene consentimiento biométrico ni rostro registrado que revocar.',
        409
      );
    }

    const version = ultimo?.version_aviso ?? null;
    await consentimientoModelo.crear(
      {
        cliente_id: cliente.id,
        usuario_id: null,
        tipo: 'datos_biometricos',
        evento: 'revocacion',
        version_aviso: version,
        registrado_por: usuario.id,
      },
      conexion
    );
    const eliminado = await rostroModelo.eliminarPorCliente(cliente.id, conexion);

    await registrarEnTransaccion(
      {
        usuarioId: usuario.id,
        accion: 'revocar_consentimiento',
        modulo: MODULO_CONSENTIMIENTOS,
        descripcion: `Titular: cliente #${cliente.id}; tipo: datos_biometricos; versión: ${version ?? 'ninguna'}.`,
      },
      conexion
    );
    if (eliminado) {
      await auditarEliminacionBiometrica(cliente.id, 'revocación', usuario.id, conexion);
    }
    return eliminado;
  });

  return { rostroEliminado, datos: await estadosDeCliente(cliente.id) };
}
