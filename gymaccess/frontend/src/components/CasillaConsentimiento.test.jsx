import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import CasillaConsentimiento from './CasillaConsentimiento.jsx';
import { obtenerAviso } from '../services/privacidad.api.js';

vi.mock('../services/privacidad.api.js', () => ({ obtenerAviso: vi.fn() }));

beforeEach(() => {
  obtenerAviso.mockReset();
  obtenerAviso.mockResolvedValue({ version: 1 });
});

describe('CasillaConsentimiento', () => {
  it('inicia sin marcar, se dirige al cliente y avisa al marcarla', async () => {
    const onCambio = vi.fn();
    render(<CasillaConsentimiento onCambio={onCambio} />);
    const casilla = screen.getByRole('checkbox');

    await waitFor(() => expect(casilla).toBeEnabled());
    expect(casilla).not.toBeChecked();
    expect(screen.getByText('El cliente debe marcar esta casilla personalmente.')).toBeInTheDocument();
    expect(screen.getByRole('link')).toHaveAttribute('href', '/privacidad');

    fireEvent.click(casilla);

    expect(onCambio).toHaveBeenLastCalledWith({ acepta: true, version: 1 });
  });

  it('queda deshabilitada si el aviso no carga', async () => {
    obtenerAviso.mockRejectedValue(new Error('El aviso no está disponible.'));
    render(<CasillaConsentimiento />);

    expect(await screen.findByRole('alert')).toHaveTextContent('no está disponible');
    expect(screen.getByRole('checkbox')).toBeDisabled();
  });

  it('la variante del personal habla en primera persona', async () => {
    render(<CasillaConsentimiento variante="personal" />);

    expect(await screen.findByText(/versión 1\) y acepto el tratamiento de mis datos de cuenta/)).toBeInTheDocument();
    expect(screen.queryByText(/El cliente debe marcar/)).not.toBeInTheDocument();
  });

  it('el texto biométrico pide autorización expresa', async () => {
    render(<CasillaConsentimiento tipo="datos_biometricos" />);

    expect(await screen.findByText(/autorizo expresamente/)).toBeInTheDocument();
  });
});
