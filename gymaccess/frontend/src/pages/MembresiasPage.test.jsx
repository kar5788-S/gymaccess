// Cambiar el estado de una membresía es exclusivo del administrador (matriz de
// permisos): recepción no debe ver botones que el servidor rechaza.

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import MembresiasPage from './MembresiasPage.jsx';

const sesion = vi.hoisted(() => ({ valor: null }));

vi.mock('../context/AuthContext.jsx', () => ({
  useAuth: () => ({ sesion: sesion.valor }),
}));

vi.mock('../services/membresias.api.js', () => ({
  listarMembresias: vi.fn(async () => [
    fila(1, 'activa'),
    fila(2, 'suspendida'),
  ]),
  asignarMembresia: vi.fn(),
  cambiarEstadoMembresia: vi.fn(),
  renovarMembresia: vi.fn(),
}));
vi.mock('../services/clientes.api.js', () => ({ listarClientes: vi.fn(async () => []) }));
vi.mock('../services/tipos-membresia.api.js', () => ({
  listarTiposMembresia: vi.fn(async () => []),
}));
vi.mock('../services/reportes.api.js', () => ({
  obtenerAlertasVencimiento: vi.fn(async () => ({ alertas: [] })),
}));

function fila(id, estado) {
  return {
    id,
    estado,
    cliente_id: id,
    cliente: { nombre: `Cliente ${id}` },
    tipo: { nombre: 'Mensual' },
    fecha_inicio: '2026-11-01',
    fecha_vencimiento: '2026-12-01',
    saldo_pendiente: 0,
  };
}

function montar(rol) {
  sesion.valor = { token: 't', usuario: { id: 1, nombre: 'P', rol } };
  return render(<MembresiasPage />);
}

const boton = (nombre) => screen.queryByRole('button', { name: nombre });

describe('MembresiasPage', () => {
  beforeEach(() => vi.clearAllMocks());

  it('muestra al administrador todas las acciones de estado', async () => {
    montar('administrador');
    await screen.findByText('Cliente 1');
    expect(boton('Suspender')).toBeInTheDocument();
    expect(boton('Cancelar')).toBeInTheDocument();
    expect(boton('Reactivar')).toBeInTheDocument();
  });

  it('deja a recepción renovar, sin botones que el servidor rechaza', async () => {
    montar('recepcionista');
    await screen.findByText('Cliente 1');
    expect(boton('Renovar')).toBeInTheDocument();
    expect(boton('Suspender')).not.toBeInTheDocument();
    expect(boton('Cancelar')).not.toBeInTheDocument();
    expect(boton('Reactivar')).not.toBeInTheDocument();
  });
});
