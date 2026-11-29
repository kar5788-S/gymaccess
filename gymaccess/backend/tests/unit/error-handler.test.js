// Sprint 6 (FR-013, FR-016, R-62): respuestas sin detalles y registros sin
// datos sensibles.

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import express from 'express';
import request from 'supertest';
import { errorHandler } from '../../src/middlewares/error-handler.js';

let registrado;

beforeEach(() => {
  registrado = [];
  vi.spyOn(console, 'error').mockImplementation((...partes) => {
    registrado.push(
      partes.map((p) => (typeof p === 'string' ? p : JSON.stringify(p, Object.getOwnPropertyNames(p)))).join(' ')
    );
  });
});

afterEach(() => vi.restoreAllMocks());

const appQueFalla = (error) => {
  const app = express();
  app.use(express.json());
  app.post('/prueba', (_req, _res, next) => next(error));
  app.use(errorHandler);
  return app;
};

describe('manejador central de errores', () => {
  it('responde 400 ante un JSON mal formado sin registrar el cuerpo', async () => {
    const res = await request(appQueFalla(new Error('no se usa')))
      .post('/prueba')
      .set('Content-Type', 'application/json')
      .send('{"contraseña":"MiClaveSecreta1",');

    expect(res.status).toBe(400);
    expect(res.body).toEqual({
      exito: false,
      error: {
        codigo: 'VALIDACION',
        mensaje: 'El contenido de la solicitud no es válido.',
      },
    });
    expect(registrado.join('\n')).not.toContain('MiClaveSecreta1');
  });

  it('responde 500 genérico y no registra datos de una consulta fallida', async () => {
    const error = Object.assign(
      new Error("Incorrect value 'MiClaveSecreta1' for column 'x'"),
      {
        code: 'ER_TRUNCATED_WRONG_VALUE',
        errno: 1292,
        sqlState: '22007',
        sql: "INSERT INTO rostros VALUES (X'DESCRIPTORSECRETO')",
        sqlMessage: "Incorrect value 'MiClaveSecreta1' for column 'x'",
      }
    );

    const res = await request(appQueFalla(error)).post('/prueba').send({});

    expect(res.status).toBe(500);
    expect(res.body.error.codigo).toBe('ERROR_INTERNO');
    expect(JSON.stringify(res.body)).not.toContain('Incorrect value');
    const registro = registrado.join('\n');
    expect(registro).toContain('ER_TRUNCATED_WRONG_VALUE');
    expect(registro).not.toContain('MiClaveSecreta1');
    expect(registro).not.toContain('DESCRIPTORSECRETO');
  });

  it('no registra el cuerpo ni propiedades adjuntas de un error', async () => {
    const error = Object.assign(new Error('fallo con token abc.def.ghi'), {
      body: '{"contraseña":"MiClaveSecreta1"}',
      token: 'abc.def.ghi',
    });

    await request(appQueFalla(error)).post('/prueba').send({});

    const registro = registrado.join('\n');
    expect(registro).not.toContain('MiClaveSecreta1');
    expect(registro).not.toContain('abc.def.ghi');
  });

  it('conserva el mensaje y la pila de un error de programación', async () => {
    await request(appQueFalla(new TypeError('x no es una función')))
      .post('/prueba')
      .send({});

    const registro = registrado.join('\n');
    expect(registro).toContain('TypeError');
    expect(registro).toContain('x no es una función');
    expect(registro).toContain('at ');
  });
});
