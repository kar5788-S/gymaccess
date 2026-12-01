import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import ProtectedRoute from './ProtectedRoute.jsx';

vi.mock('../context/AuthContext.jsx', () => ({
  useAuth: () => ({ sesion: { token: 't', usuario: { rol: 'entrenador' } } }),
}));

describe('ProtectedRoute', () => {
  it('ofrece volver al inicio cuando el rol no tiene permiso', () => {
    render(
      <MemoryRouter>
        <ProtectedRoute roles={['administrador']}>
          <p>Contenido privado</p>
        </ProtectedRoute>
      </MemoryRouter>
    );

    expect(screen.queryByText('Contenido privado')).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Volver al inicio' })).toHaveAttribute('href', '/');
  });
});
