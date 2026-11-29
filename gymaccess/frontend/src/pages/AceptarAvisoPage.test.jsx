// Pantalla de aceptación del personal (HU4, FR-018, FR-019).

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import AceptarAvisoPage from './AceptarAvisoPage.jsx';
import { aceptarAviso, obtenerAviso } from '../services/privacidad.api.js';

const sesion = vi.hoisted(() => ({ cerrar: null, confirmarAviso: null }));

vi.mock('../context/AuthContext.jsx', () => ({
  useAuth: () => ({
    sesion: { token: 't', usuario: { rol: 'entrenador' } },
    cerrar: sesion.cerrar,
    confirmarAviso: sesion.confirmarAviso,
  }),
}));
vi.mock('../services/privacidad.api.js', () => ({
  obtenerAviso: vi.fn(),
  aceptarAviso: vi.fn(),
}));

const aviso = (version) => ({
  version,
  fecha_publicacion: '2026-11-26',
  titulo: 'Aviso de privacidad',
  responsable: { nombre: 'R', domicilio: 'D' },
  secciones: [{ titulo: 'Datos que recabamos', parrafos: ['Texto del aviso'] }],
});

const boton = () => screen.getByRole('button', { name: 'Aceptar y continuar' });

async function marcar() {
  const casilla = screen.getByRole('checkbox');
  await waitFor(() => expect(casilla).toBeEnabled());
  fireEvent.click(casilla);
}

beforeEach(() => {
  vi.clearAllMocks();
  sesion.cerrar = vi.fn();
  sesion.confirmarAviso = vi.fn();
  obtenerAviso.mockResolvedValue(aviso(1));
});

describe('AceptarAvisoPage', () => {
  it('muestra el aviso y mantiene deshabilitado el botón sin la casilla', async () => {
    render(<AceptarAvisoPage />);

    expect(await screen.findByText('Texto del aviso')).toBeInTheDocument();
    expect(screen.getByRole('checkbox')).not.toBeChecked();
    expect(screen.queryByText(/El cliente debe marcar/)).not.toBeInTheDocument();
    expect(boton()).toBeDisabled();
  });

  it('registra la aceptación y da paso a los módulos', async () => {
    aceptarAviso.mockResolvedValue({ requiere_aceptacion: false });
    render(<AceptarAvisoPage />);

    await marcar();
    fireEvent.click(boton());

    await waitFor(() => expect(sesion.confirmarAviso).toHaveBeenCalled());
    expect(aceptarAviso).toHaveBeenCalledWith('t', 1);
  });

  it('permite cerrar sesión sin registrar nada', async () => {
    render(<AceptarAvisoPage />);

    fireEvent.click(screen.getByRole('button', { name: 'Cerrar sesión' }));

    expect(sesion.cerrar).toHaveBeenCalled();
    expect(aceptarAviso).not.toHaveBeenCalled();
  });

  it('si cambió la versión vuelve a cargar el aviso y desmarca la casilla', async () => {
    aceptarAviso.mockRejectedValue(
      Object.assign(new Error('El aviso de privacidad cambió.'), {
        codigo: 'VERSION_AVISO_DESACTUALIZADA',
      })
    );
    render(<AceptarAvisoPage />);
    await marcar();
    obtenerAviso.mockResolvedValue(aviso(2));

    fireEvent.click(boton());

    expect(await screen.findByRole('alert')).toHaveTextContent('cambió');
    expect(await screen.findByText(/Versión 2,/)).toBeInTheDocument();
    await waitFor(() => expect(screen.getByRole('checkbox')).not.toBeChecked());
    expect(boton()).toBeDisabled();
    expect(sesion.confirmarAviso).not.toHaveBeenCalled();
  });
});
