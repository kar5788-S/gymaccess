import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import PagosPage from './PagosPage.jsx';

const sesion = vi.hoisted(() => ({
  token: 'token-de-prueba',
  usuario: { rol: 'recepcionista' },
}));

vi.mock('../context/AuthContext.jsx', () => ({ useAuth: () => ({ sesion }) }));

vi.mock('../services/pagos.api.js', () => ({
  listarPagos: vi.fn(async () => [
    {
      id: 1, cliente: { nombre: 'Ana' }, membresia: { id: 1, tipo: 'Mensual' },
      monto: 150, fecha_pago: '2026-11-30T02:32:21.000Z', metodo: 'efectivo',
    },
  ]),
  listarAdeudos: vi.fn(async () => []),
  registrarPago: vi.fn(),
}));
vi.mock('../services/clientes.api.js', () => ({ listarClientes: vi.fn(async () => []) }));
vi.mock('../services/membresias.api.js', () => ({ listarMembresias: vi.fn(async () => []) }));

describe('PagosPage', () => {
  it('muestra la fecha del pago en la hora del centro de México', async () => {
    render(<PagosPage />);

    expect(await screen.findByText('2026-11-29 20:32')).toBeInTheDocument();
  });
});
