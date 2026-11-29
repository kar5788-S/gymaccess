import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import FichaClientePage from './FichaClientePage.jsx';
import { obtenerCliente } from '../services/clientes.api.js';
import {
  obtenerAviso,
  obtenerConsentimientos,
  obtenerHistorial,
  registrarConsentimiento,
  revocarBiometrico,
} from '../services/privacidad.api.js';

const sesion = vi.hoisted(() => ({ rol: 'recepcionista' }));

vi.mock('../context/AuthContext.jsx', () => ({
  useAuth: () => ({ sesion: { token: 't', usuario: { rol: sesion.rol } } }),
}));
vi.mock('../services/clientes.api.js', () => ({ obtenerCliente: vi.fn() }));
vi.mock('../services/privacidad.api.js', () => ({
  obtenerAviso: vi.fn(),
  obtenerConsentimientos: vi.fn(),
  obtenerHistorial: vi.fn(),
  registrarConsentimiento: vi.fn(),
  revocarBiometrico: vi.fn(),
}));

const estados = (personales, biometricos, rostro = false) => ({
  cliente_id: 1,
  version_vigente: 2,
  rostro_registrado: rostro,
  consentimientos: [
    { tipo: 'datos_personales', version: null, fecha: null, ...personales },
    { tipo: 'datos_biometricos', version: null, fecha: null, ...biometricos },
  ],
});

const mostrar = () =>
  render(
    <MemoryRouter initialEntries={['/clients/1']}>
      <Routes>
        <Route path="/clients/:id" element={<FichaClientePage />} />
      </Routes>
    </MemoryRouter>
  );

beforeEach(() => {
  vi.clearAllMocks();
  sesion.rol = 'recepcionista';
  obtenerHistorial.mockResolvedValue([]);
  obtenerCliente.mockResolvedValue({ id: 1, nombre_completo: 'Lucía Torres' });
  obtenerAviso.mockResolvedValue({ version: 2 });
});

describe('FichaClientePage', () => {
  it('muestra estado, versión y fecha de cada consentimiento', async () => {
    obtenerConsentimientos.mockResolvedValue(
      estados(
        { estado: 'vigente', version: 2, fecha: '2026-11-26 10:00:00' },
        { estado: 'revocado', version: 1, fecha: '2026-11-25 09:00:00' }
      )
    );

    mostrar();

    expect(await screen.findByText('Vigente')).toBeInTheDocument();
    expect(screen.getByText('Revocado')).toBeInTheDocument();
    expect(screen.getByText('2026-11-26 10:00:00')).toBeInTheDocument();
    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument();
  });

  it('regulariza datos personales solo tras marcar la casilla', async () => {
    obtenerConsentimientos.mockResolvedValue(
      estados({ estado: 'pendiente' }, { estado: 'pendiente' })
    );
    registrarConsentimiento.mockResolvedValue(
      estados({ estado: 'vigente', version: 2 }, { estado: 'pendiente' })
    );

    mostrar();

    const boton = await screen.findByRole('button', { name: 'Registrar aceptación' });
    expect(boton).toBeDisabled();
    const casilla = screen.getByRole('checkbox');
    await waitFor(() => expect(casilla).toBeEnabled());
    fireEvent.click(casilla);
    fireEvent.click(boton);

    expect(await screen.findByText('Vigente')).toBeInTheDocument();
    expect(registrarConsentimiento).toHaveBeenCalledWith('t', '1', {
      tipo: 'datos_personales',
      acepta: true,
      version_aviso: 2,
    });
  });

  it.each([
    ['desactualizado', false],
    ['pendiente', true],
  ])('advierte el biométrico %s y enlaza al registro facial', async (estado, rostro) => {
    obtenerConsentimientos.mockResolvedValue(
      estados({ estado: 'vigente', version: 2 }, { estado }, rostro)
    );

    mostrar();

    expect(await screen.findByRole('link', { name: 'Ir al registro facial' })).toHaveAttribute(
      'href',
      '/access/rostro'
    );
  });
});

describe('FichaClientePage: revocación biométrica', () => {
  const BOTON = 'Revocar consentimiento biométrico';
  const consentido = () =>
    estados(
      { estado: 'vigente', version: 2 },
      { estado: 'vigente', version: 2 },
      true
    );
  const revocado = () =>
    estados({ estado: 'vigente', version: 2 }, { estado: 'revocado', version: 2 });

  async function mostrarComoAdministrador(datos = consentido()) {
    sesion.rol = 'administrador';
    obtenerConsentimientos.mockResolvedValue(datos);
    mostrar();
    await screen.findByRole('heading', { name: 'Lucía Torres' });
  }

  it('no ofrece revocar a recepción', async () => {
    obtenerConsentimientos.mockResolvedValue(consentido());

    mostrar();
    await screen.findByRole('heading', { name: 'Lucía Torres' });

    expect(screen.queryByRole('button', { name: BOTON })).not.toBeInTheDocument();
  });

  it.each([
    ['vigente sin rostro', { estado: 'vigente', version: 2 }, false],
    ['desactualizado', { estado: 'desactualizado', version: 1 }, false],
    ['pendiente con rostro', { estado: 'pendiente' }, true],
  ])('ofrece revocar al administrador con consentimiento %s', async (_caso, bio, rostro) => {
    await mostrarComoAdministrador(estados({ estado: 'vigente', version: 2 }, bio, rostro));

    expect(screen.getByRole('button', { name: BOTON })).toBeInTheDocument();
  });

  it.each([
    ['pendiente', { estado: 'pendiente' }],
    ['revocado', { estado: 'revocado', version: 2 }],
  ])('no lo ofrece sin nada que revocar (%s)', async (_caso, bio) => {
    await mostrarComoAdministrador(estados({ estado: 'vigente', version: 2 }, bio, false));

    expect(screen.queryByRole('button', { name: BOTON })).not.toBeInTheDocument();
  });

  it('pide confirmación advirtiendo la eliminación definitiva y permite cancelar', async () => {
    await mostrarComoAdministrador();

    fireEvent.click(screen.getByRole('button', { name: BOTON }));

    expect(screen.getByRole('alertdialog')).toHaveTextContent('de forma definitiva');
    expect(screen.getByRole('alertdialog')).toHaveTextContent('pagos, membresías y accesos');
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }));
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
    expect(revocarBiometrico).not.toHaveBeenCalled();
  });

  it('tras confirmar actualiza los estados y muestra el mensaje del servidor', async () => {
    revocarBiometrico.mockResolvedValue({
      datos: revocado(),
      mensaje: 'Consentimiento biométrico revocado y rostro eliminado.',
    });
    await mostrarComoAdministrador();

    fireEvent.click(screen.getByRole('button', { name: BOTON }));
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar revocación' }));

    expect(
      await screen.findByText('Consentimiento biométrico revocado y rostro eliminado.')
    ).toBeInTheDocument();
    expect(revocarBiometrico).toHaveBeenCalledWith('t', '1');
    expect(screen.getByText('Revocado')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: BOTON })).not.toBeInTheDocument();
  });

  it('informa el error si la revocación falla', async () => {
    revocarBiometrico.mockRejectedValue(new Error('Ocurrió un error interno.'));
    await mostrarComoAdministrador();

    fireEvent.click(screen.getByRole('button', { name: BOTON }));
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar revocación' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Ocurrió un error interno.');
    expect(screen.getByRole('button', { name: BOTON })).toBeInTheDocument();
  });
});

describe('FichaClientePage: historial de consentimientos', () => {
  const evento = (id, tipo, accion, version = 2) => ({
    id,
    tipo,
    evento: accion,
    version,
    fecha: `2026-11-2${id} 10:00:00`,
    registrado_por: { id: 5, nombre: 'Marta' },
  });

  const filas = () =>
    screen
      .getByRole('table', { name: 'Historial de consentimientos' })
      .querySelectorAll('tbody tr');

  const comoAdministrador = () => {
    sesion.rol = 'administrador';
    obtenerConsentimientos.mockResolvedValue(
      estados({ estado: 'vigente', version: 2 }, { estado: 'vigente', version: 2 }, true)
    );
  };

  it('muestra al administrador cada evento en el orden recibido', async () => {
    comoAdministrador();
    obtenerHistorial.mockResolvedValue([
      evento(1, 'datos_personales', 'aceptacion', 1),
      evento(2, 'datos_biometricos', 'revocacion', null),
    ]);

    mostrar();

    await screen.findByText('2026-11-21 10:00:00');
    expect(obtenerHistorial).toHaveBeenCalledWith('t', '1');
    expect(filas()).toHaveLength(2);
    expect(filas()[0]).toHaveTextContent('Datos personales');
    expect(filas()[0]).toHaveTextContent('Aceptación');
    expect(filas()[0]).toHaveTextContent('Marta');
    expect(filas()[1]).toHaveTextContent('Datos biométricos');
    expect(filas()[1]).toHaveTextContent('Revocación');
    expect(filas()[1]).toHaveTextContent('—');
  });

  it('indica cuando todavía no hay eventos', async () => {
    comoAdministrador();

    mostrar();

    expect(await screen.findByText('Todavía no hay eventos registrados.')).toBeInTheDocument();
  });

  it('recepción ve los estados y no pide el historial', async () => {
    obtenerConsentimientos.mockResolvedValue(
      estados({ estado: 'vigente', version: 2 }, { estado: 'vigente', version: 2 }, true)
    );

    mostrar();
    await screen.findByRole('heading', { name: 'Lucía Torres' });

    expect(obtenerHistorial).not.toHaveBeenCalled();
    expect(screen.queryByText('Historial de consentimientos')).not.toBeInTheDocument();
  });

  it('se actualiza tras revocar', async () => {
    comoAdministrador();
    obtenerHistorial.mockResolvedValueOnce([]);
    obtenerHistorial.mockResolvedValue([evento(3, 'datos_biometricos', 'revocacion')]);
    revocarBiometrico.mockResolvedValue({
      datos: estados({ estado: 'vigente', version: 2 }, { estado: 'revocado', version: 2 }),
      mensaje: 'Consentimiento biométrico revocado y rostro eliminado.',
    });
    mostrar();
    await screen.findByText('Todavía no hay eventos registrados.');

    fireEvent.click(screen.getByRole('button', { name: 'Revocar consentimiento biométrico' }));
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar revocación' }));

    expect(await screen.findByText('2026-11-23 10:00:00')).toBeInTheDocument();
    expect(obtenerHistorial).toHaveBeenCalledTimes(2);
  });

  it('se actualiza tras registrar una aceptación', async () => {
    sesion.rol = 'administrador';
    obtenerConsentimientos.mockResolvedValue(
      estados({ estado: 'pendiente' }, { estado: 'pendiente' })
    );
    registrarConsentimiento.mockResolvedValue(
      estados({ estado: 'vigente', version: 2 }, { estado: 'pendiente' })
    );
    mostrar();
    const casilla = await screen.findByRole('checkbox');
    await waitFor(() => expect(casilla).toBeEnabled());

    fireEvent.click(casilla);
    fireEvent.click(screen.getByRole('button', { name: 'Registrar aceptación' }));

    await waitFor(() => expect(obtenerHistorial).toHaveBeenCalledTimes(2));
  });

  it('si el historial falla avisa sin ocultar la ficha', async () => {
    comoAdministrador();
    obtenerHistorial.mockRejectedValue(new Error('No se pudo consultar el historial.'));

    mostrar();

    expect(await screen.findByRole('alert')).toHaveTextContent('No se pudo consultar el historial.');
    expect(screen.getByRole('heading', { name: 'Lucía Torres' })).toBeInTheDocument();
  });
});
