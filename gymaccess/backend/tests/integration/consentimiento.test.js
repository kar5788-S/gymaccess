// Flujo demostrable del Sprint 5 (SC-002, SC-009): aviso público, alta y
// rostro con consentimiento, consulta, revocación con rechazo de acceso e
// historial intacto, y alta sin consentimiento. Se usan las rutas, los
// servicios y los middlewares reales; los modelos son dobles en memoria, por
// lo que el SQL y las restricciones de MySQL se validan con el quickstart.

import { beforeAll, describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import { firmarToken } from '../../src/config/jwt.js';

const estado = vi.hoisted(() => ({
  clientes: [],
  rostros: [],
  consentimientos: [],
  accesos: [],
  auditoria: [],
  pagos: [],
}));

vi.mock('../../src/utils/transaccion.js', () => ({
  conTransaccion: vi.fn(async (operacion) => operacion('conexion-prueba')),
}));

vi.mock('../../src/models/usuario.model.js', () => ({
  bloquear: vi.fn(async (id) => ({ id })),
}));

vi.mock('../../src/models/cliente.model.js', () => {
  const buscar = (id) => estado.clientes.find((c) => c.id === Number(id)) ?? null;
  return {
    crear: vi.fn(async (datos) => {
      const id = estado.clientes.length + 1;
      estado.clientes.push({ ...datos, id, estado: 'activo' });
      return id;
    }),
    findById: vi.fn(async (id) => buscar(id)),
    bloquear: vi.fn(async (id) => buscar(id)),
    findDuplicate: vi.fn(async () => null),
  };
});

vi.mock('../../src/models/consentimiento.model.js', () => ({
  ultimoEvento: vi.fn(
    async ({ clienteId, usuarioId, tipo }) =>
      estado.consentimientos
        .filter(
          (c) =>
            c.tipo === tipo &&
            (clienteId ? c.cliente_id === clienteId : c.usuario_id === usuarioId)
        )
        .at(-1) ?? null
  ),
  crear: vi.fn(async (datos) =>
    estado.consentimientos.push({
      ...datos,
      id: estado.consentimientos.length + 1,
      creado_en: '2026-11-27 10:00:00',
    })
  ),
  listarPorCliente: vi.fn(async (clienteId) =>
    estado.consentimientos
      .filter((c) => c.cliente_id === clienteId)
      .map((c) => ({ ...c, registrado_por_nombre: 'Personal' }))
  ),
}));

vi.mock('../../src/models/rostro.model.js', () => {
  const buscar = (id) => estado.rostros.find((r) => r.cliente_id === Number(id)) ?? null;
  // Mismo criterio que la consulta real: el último evento es una aceptación.
  const consentido = (clienteId) =>
    estado.consentimientos
      .filter((c) => c.cliente_id === clienteId && c.tipo === 'datos_biometricos')
      .at(-1)?.evento === 'aceptacion';
  return {
    guardar: vi.fn(async (datos) => {
      estado.rostros.push({
        ...datos,
        id: estado.rostros.length + 1,
        estado: 'activo',
        fecha_registro: '2026-11-27 10:00:00',
      });
      return { id: estado.rostros.length, reemplazado: false };
    }),
    findByClienteId: vi.fn(async (id) => {
      const rostro = buscar(id);
      if (!rostro) return null;
      const { descriptor_facial: _oculto, ...metadatos } = rostro;
      return metadatos;
    }),
    listarConDescriptor: vi.fn(async () =>
      estado.rostros.filter((r) => consentido(r.cliente_id))
    ),
    eliminarPorCliente: vi.fn(async (id) => {
      const antes = estado.rostros.length;
      estado.rostros = estado.rostros.filter((r) => r.cliente_id !== Number(id));
      return estado.rostros.length < antes;
    }),
  };
});

vi.mock('../../src/models/membresia.model.js', () => ({
  findVigentePorCliente: vi.fn(async (clienteId) => ({
    id: 1,
    cliente_id: clienteId,
    estado: 'activa',
    fecha_vencimiento: '2099-12-31',
  })),
}));

vi.mock('../../src/models/acceso.model.js', () => ({
  MOTIVOS_PERMITIDOS: ['rostro_no_identificado'],
  crear: vi.fn(async (datos) => {
    const id = estado.accesos.length + 1;
    estado.accesos.push({ ...datos, id, fecha: '2026-11-27', hora: '10:00:00' });
    return id;
  }),
  listar: vi.fn(async () => estado.accesos),
}));

vi.mock('../../src/models/pago.model.js', () => ({
  listar: vi.fn(async () => estado.pagos),
}));

vi.mock('../../src/models/auditoria.model.js', () => ({
  crear: vi.fn(async (fila) => estado.auditoria.push(fila)),
  listar: vi.fn(async ({ modulo } = {}) =>
    estado.auditoria.filter((a) => !modulo || a.modulo === modulo)
  ),
}));

import app from '../../src/app.js';

const DESCRIPTOR = Array.from({ length: 128 }, (_, i) => 0.01 + i / 10000);
const ACEPTA = { acepta: true, version_aviso: 1 };

const token = (sub, rol) =>
  firmarToken({ sub, nombre: rol, email: `${rol}@g.test`, rol });

const respuestas = [];

async function pedir(metodo, ruta, { como, cuerpo } = {}) {
  let peticion = request(app)[metodo](ruta);
  if (como) peticion = peticion.set('Authorization', `Bearer ${como}`);
  const res = await (cuerpo ? peticion.send(cuerpo) : peticion);
  respuestas.push(res.body);
  return res;
}

const intentarAcceso = (como) =>
  pedir('post', '/api/accesos/intento', { como, cuerpo: { descriptor: DESCRIPTOR } });

describe('flujo demostrable del consentimiento', () => {
  const administrador = token(1, 'administrador');
  const recepcion = token(2, 'recepcionista');

  beforeAll(() => {
    estado.pagos = [
      {
        id: 1,
        cliente_id: 1,
        membresia_id: 1,
        monto: '500.00',
        fecha_pago: '2026-11-27 09:00:00',
        metodo: 'efectivo',
        estado: 'confirmado',
      },
    ];
  });

  it('1. muestra el aviso a un visitante', async () => {
    const res = await pedir('get', '/api/privacidad/aviso');

    expect(res.status).toBe(200);
    expect(res.body.datos.version).toBe(1);
  });

  it('2. el personal acepta el aviso y registra un cliente con consentimiento', async () => {
    const antes = await pedir('get', '/api/accesos', { como: recepcion });
    expect(antes.body.error.codigo).toBe('AVISO_NO_ACEPTADO');
    for (const como of [recepcion, administrador]) {
      const res = await pedir('post', '/api/privacidad/mi-consentimiento', { como, cuerpo: ACEPTA });
      expect(res.status).toBe(201);
    }

    const alta = await pedir('post', '/api/clientes', {
      como: recepcion,
      cuerpo: { nombre_completo: 'Lucía Torres', telefono: '555', consentimiento: ACEPTA },
    });

    expect(alta.status).toBe(201);
    expect(alta.body.datos.id).toBe(1);
  });

  it('3. exige el consentimiento biométrico antes de guardar el rostro', async () => {
    const sin = await pedir('post', '/api/rostros', {
      como: recepcion,
      cuerpo: { cliente_id: 1, descriptor: DESCRIPTOR },
    });
    expect(sin.body.error.codigo).toBe('CONSENTIMIENTO_REQUERIDO');
    expect(estado.rostros).toHaveLength(0);

    const con = await pedir('post', '/api/rostros', {
      como: recepcion,
      cuerpo: { cliente_id: 1, descriptor: DESCRIPTOR, consentimiento: ACEPTA },
    });
    expect(con.status).toBe(201);

    const acceso = await intentarAcceso(recepcion);
    expect(acceso.body.datos.resultado).toBe('autorizado');
  });

  it('4. el administrador consulta estado, versión, fecha e historial', async () => {
    const estados = await pedir('get', '/api/clientes/1/consentimientos', { como: administrador });
    const historial = await pedir('get', '/api/clientes/1/consentimientos/historial', {
      como: administrador,
    });

    expect(estados.body.datos.consentimientos).toEqual([
      { tipo: 'datos_personales', estado: 'vigente', version: 1, fecha: '2026-11-27 10:00:00' },
      { tipo: 'datos_biometricos', estado: 'vigente', version: 1, fecha: '2026-11-27 10:00:00' },
    ]);
    expect(historial.body.datos).toHaveLength(2);
  });

  it('5. al revocar elimina el rostro, rechaza el acceso y conserva el historial', async () => {
    const pagosAntes = (await pedir('get', '/api/pagos', { como: administrador })).body.datos;
    const accesosAntes = structuredClone(estado.accesos);

    const revocacion = await pedir(
      'post',
      '/api/clientes/1/consentimientos/biometricos/revocacion',
      { como: administrador, cuerpo: { confirmar: true } }
    );
    expect(revocacion.status).toBe(200);
    expect(estado.rostros).toHaveLength(0);

    const acceso = await intentarAcceso(recepcion);
    expect(acceso.body.datos).toMatchObject({
      resultado: 'rechazado',
      motivo: 'rostro_no_identificado',
      cliente: null,
    });

    const pagosDespues = (await pedir('get', '/api/pagos', { como: administrador })).body.datos;
    expect(pagosDespues).toEqual(pagosAntes);
    expect(pagosDespues).toHaveLength(1);
    // El acceso anterior sigue igual y el rechazado se añade al historial.
    expect(estado.accesos.slice(0, accesosAntes.length)).toEqual(accesosAntes);
    expect(estado.accesos).toHaveLength(accesosAntes.length + 1);
    expect(estado.clientes).toHaveLength(1);
  });

  it('6. rechaza un alta sin consentimiento aunque se omita la interfaz', async () => {
    const res = await pedir('post', '/api/clientes', {
      como: recepcion,
      cuerpo: { nombre_completo: 'Sin Aviso', telefono: '556' },
    });

    expect(res.status).toBe(400);
    expect(res.body.error.codigo).toBe('CONSENTIMIENTO_REQUERIDO');
    expect(estado.clientes).toHaveLength(1);
  });

  it('deja en auditoría cada aceptación, revocación y eliminación', async () => {
    const res = await pedir('get', '/api/auditoria?modulo=consentimientos', { como: administrador });

    expect(res.body.datos.map((a) => a.accion)).toEqual([
      'aceptar_consentimiento', // recepción
      'aceptar_consentimiento', // administrador
      'aceptar_consentimiento', // datos personales del cliente
      'aceptar_consentimiento', // datos biométricos
      'revocar_consentimiento',
      'eliminar_biometrico',
    ]);
  });

  it('ninguna respuesta del flujo expone el descriptor facial', () => {
    // El texto del aviso menciona el descriptor; lo que no puede viajar es el
    // dato: ni la propiedad, ni sus valores, ni los bytes almacenados.
    const todas = JSON.stringify(respuestas);
    expect(respuestas.length).toBeGreaterThan(10);
    expect(todas).not.toMatch(/"descriptor(_facial)?"\s*:/);
    expect(todas).not.toContain(String(DESCRIPTOR[1]));
    expect(todas).not.toContain('"Buffer"');
  });
});
