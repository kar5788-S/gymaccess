import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import AvisoPrivacidadPage from './AvisoPrivacidadPage.jsx';
import { obtenerAviso } from '../services/privacidad.api.js';

vi.mock('../services/privacidad.api.js', () => ({ obtenerAviso: vi.fn() }));

// Con llaves: si el hook devolviera el mock, Vitest lo ejecutaría al terminar.
beforeEach(() => {
  obtenerAviso.mockReset();
});

describe('AvisoPrivacidadPage', () => {
  it('muestra las secciones, la versión, la fecha y el responsable', async () => {
    obtenerAviso.mockResolvedValue({
      version: 1,
      fecha_publicacion: '2026-11-26',
      titulo: 'Aviso de privacidad',
      secciones: [{ titulo: 'Datos que recabamos', parrafos: ['Nombre completo.'] }],
      responsable: { nombre: 'Gimnasio Ejemplo', domicilio: 'Calle 1' },
    });

    render(<AvisoPrivacidadPage />);

    expect(await screen.findByText('Datos que recabamos')).toBeInTheDocument();
    expect(screen.getByText('Versión 1, publicada el 2026-11-26.')).toBeInTheDocument();
    expect(screen.getByText('Gimnasio Ejemplo')).toBeInTheDocument();
    expect(screen.getByText('Calle 1')).toBeInTheDocument();
  });

  it('muestra un mensaje en español si la carga falla', async () => {
    obtenerAviso.mockRejectedValue(new Error('El aviso de privacidad no está disponible.'));

    render(<AvisoPrivacidadPage />);

    expect(await screen.findByRole('alert')).toHaveTextContent('no está disponible');
  });
});
