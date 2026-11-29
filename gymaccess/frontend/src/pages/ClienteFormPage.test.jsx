import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import ClienteFormPage from './ClienteFormPage.jsx';
import { crearCliente } from '../services/clientes.api.js';
import { obtenerAviso } from '../services/privacidad.api.js';

vi.mock('../context/AuthContext.jsx', () => ({
  useAuth: () => ({ sesion: { token: 't', usuario: { rol: 'recepcionista' } } }),
}));
vi.mock('../services/clientes.api.js', () => ({
  crearCliente: vi.fn(),
  modificarCliente: vi.fn(),
}));
vi.mock('../services/privacidad.api.js', () => ({ obtenerAviso: vi.fn() }));

beforeEach(() => {
  crearCliente.mockReset();
  obtenerAviso.mockReset();
  obtenerAviso.mockResolvedValue({ version: 1 });
});

async function llenarYMarcar() {
  fireEvent.change(screen.getByLabelText('Nombre completo *'), { target: { value: 'Lucía' } });
  fireEvent.change(screen.getByLabelText('Teléfono'), { target: { value: '555' } });
  const casilla = screen.getByRole('checkbox');
  await waitFor(() => expect(casilla).toBeEnabled());
  fireEvent.click(casilla);
}

describe('ClienteFormPage con consentimiento', () => {
  it('mantiene deshabilitado el registro hasta marcar la casilla', async () => {
    render(<ClienteFormPage />);
    const boton = screen.getByRole('button', { name: 'Registrar cliente' });
    expect(boton).toBeDisabled();

    await llenarYMarcar();

    expect(boton).toBeEnabled();
  });

  it('envía el consentimiento y desmarca la casilla tras guardar', async () => {
    crearCliente.mockResolvedValue({});
    render(<ClienteFormPage />);
    await llenarYMarcar();

    fireEvent.click(screen.getByRole('button', { name: 'Registrar cliente' }));

    expect(await screen.findByText('Cliente registrado correctamente.')).toBeInTheDocument();
    expect(crearCliente.mock.calls[0][1].consentimiento).toEqual({
      acepta: true,
      version_aviso: 1,
    });
    // La casilla se desmarca en el render posterior al mensaje.
    await waitFor(() => expect(screen.getByRole('checkbox')).not.toBeChecked());
  });

  it('no muestra la casilla al editar por ID', () => {
    render(<ClienteFormPage />);

    fireEvent.change(screen.getByLabelText(/ID a editar/), { target: { value: '3' } });

    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Guardar cambios' })).toBeEnabled();
  });

  it('recarga el aviso y desmarca ante una versión desactualizada', async () => {
    const error = new Error('El aviso de privacidad cambió.');
    error.codigo = 'VERSION_AVISO_DESACTUALIZADA';
    crearCliente.mockRejectedValue(error);
    render(<ClienteFormPage />);
    await llenarYMarcar();

    fireEvent.click(screen.getByRole('button', { name: 'Registrar cliente' }));

    await waitFor(() => expect(obtenerAviso).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(screen.getByRole('checkbox')).not.toBeChecked());
    expect(screen.getByText('El aviso de privacidad cambió.')).toBeInTheDocument();
  });
});
