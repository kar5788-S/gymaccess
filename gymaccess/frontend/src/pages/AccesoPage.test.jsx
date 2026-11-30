// El rechazo debe explicar el motivo real, no el estado almacenado.

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import AccesoPage from './AccesoPage.jsx';

vi.mock('../context/AuthContext.jsx', () => ({
  useAuth: () => ({ sesion: { token: 'token-de-prueba' } }),
}));

vi.mock('../components/camara/CapturaFacial.jsx', () => ({
  default: ({ onDescriptor }) => (
    <button type="button" onClick={() => onDescriptor([0])}>capturar</button>
  ),
}));

vi.mock('../services/accesos.api.js', () => ({ enviarIntento: vi.fn() }));

import { enviarIntento } from '../services/accesos.api.js';

beforeEach(() => {
  enviarIntento.mockReset();
});

describe('AccesoPage', () => {
  it.each([
    ['membresia_vencida', 'activa', 'la membresía está vencida.'],
    ['membresia_suspendida', 'suspendida', 'la membresía está suspendida.'],
    ['membresia_cancelada', 'cancelada', 'la membresía está cancelada.'],
    ['sin_membresia', null, 'el cliente no tiene una membresía vigente.'],
  ])('explica el rechazo %s', async (motivo, estado, texto) => {
    enviarIntento.mockResolvedValue({
      resultado: 'rechazado',
      motivo,
      cliente: { id: 4, nombre: 'Carla' },
      membresia: { estado },
    });

    render(<AccesoPage />);
    fireEvent.click(screen.getByText('capturar'));

    expect(await screen.findByText(`Motivo: ${texto}`)).toBeInTheDocument();
  });
});
