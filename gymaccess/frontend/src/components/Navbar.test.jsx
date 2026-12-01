// Cada rol solo ve opciones que puede usar y cada enlace lleva a una pantalla
// permitida para ese rol.

import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Navbar from './Navbar.jsx';

const sesion = vi.hoisted(() => ({ valor: null }));

vi.mock('../context/AuthContext.jsx', () => ({
  useAuth: () => ({ sesion: sesion.valor, cerrar: vi.fn() }),
}));

function montar(rol, ruta = '/') {
  sesion.valor = { token: 't', usuario: { id: 1, nombre: 'Persona de Prueba', rol } };
  return render(
    <MemoryRouter initialEntries={[ruta]}>
      <Navbar />
    </MemoryRouter>
  );
}

const enlace = (nombre) => screen.getByRole('link', { name: nombre });

describe('Navbar', () => {
  it('lleva al entrenador directamente al registro de accesos', () => {
    montar('entrenador');
    expect(enlace('Acceso')).toHaveAttribute('href', '/access/registro');
  });

  it('lleva al entrenador directamente a su carga en entrenamiento', () => {
    montar('entrenador');
    expect(enlace('Entrenamiento')).toHaveAttribute('href', '/training/mi-carga');
  });

  it('lleva al administrador al control de acceso', () => {
    montar('administrador');
    expect(enlace('Acceso')).toHaveAttribute('href', '/access');
  });

  it('marca el módulo activo aunque la persona esté en otra de sus pestañas', () => {
    montar('administrador', '/access/rostro');
    expect(enlace('Acceso')).toHaveAttribute('aria-current', 'page');
    expect(enlace('Clientes')).not.toHaveAttribute('aria-current');
  });

  it('muestra con qué cuenta y rol se inició la sesión', () => {
    montar('recepcionista');
    expect(screen.getByText('Persona de Prueba')).toBeInTheDocument();
    expect(screen.getByText('recepcionista')).toBeInTheDocument();
  });
});
