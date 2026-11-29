import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import RegistrarRostroPage from './RegistrarRostroPage.jsx';
import { listarClientes } from '../services/clientes.api.js';
import { estadoRostro, registrarRostro } from '../services/rostros.api.js';
import {
  obtenerAviso,
  obtenerConsentimientos,
  registrarConsentimiento,
} from '../services/privacidad.api.js';

vi.mock('../context/AuthContext.jsx', () => {
  const sesion = { token: 't', usuario: { rol: 'recepcionista' } };
  return { useAuth: () => ({ sesion }) };
});
// La cámara se simula: solo interesa cuándo se monta y qué entrega.
vi.mock('../components/camara/CapturaFacial.jsx', () => ({
  default: ({ onDescriptor }) => (
    <button type="button" onClick={() => onDescriptor([0.1])}>
      Cámara simulada
    </button>
  ),
}));
vi.mock('../services/clientes.api.js', () => ({ listarClientes: vi.fn() }));
vi.mock('../services/rostros.api.js', () => ({
  estadoRostro: vi.fn(),
  registrarRostro: vi.fn(),
}));
vi.mock('../services/privacidad.api.js', () => ({
  obtenerAviso: vi.fn(),
  obtenerConsentimientos: vi.fn(),
  registrarConsentimiento: vi.fn(),
}));

const biometrico = (estado, extra = {}) => ({
  consentimientos: [
    { tipo: 'datos_personales', estado: 'vigente', version: 1, fecha: null },
    { tipo: 'datos_biometricos', estado, version: null, fecha: null, ...extra },
  ],
});

beforeEach(() => {
  vi.clearAllMocks();
  listarClientes.mockResolvedValue([
    { id: 1, nombre_completo: 'Lucía' },
    { id: 2, nombre_completo: 'Pedro' },
  ]);
  estadoRostro.mockResolvedValue({ registrado: false });
  obtenerAviso.mockResolvedValue({ version: 1 });
});

async function elegir(id) {
  await screen.findByRole('option', { name: 'Lucía' });
  fireEvent.change(screen.getByLabelText('Cliente *'), { target: { value: id } });
}

async function marcar() {
  const casilla = await screen.findByRole('checkbox');
  await waitFor(() => expect(casilla).toBeEnabled());
  fireEvent.click(casilla);
  return casilla;
}

describe('RegistrarRostroPage con consentimiento biométrico', () => {
  it('muestra siempre un enlace al aviso', () => {
    render(<RegistrarRostroPage />);

    expect(screen.getByRole('link', { name: 'Aviso de privacidad del registro facial' })).toHaveAttribute(
      'href',
      '/privacidad'
    );
  });

  it('no monta la cámara hasta marcar la casilla y envía el consentimiento', async () => {
    obtenerConsentimientos.mockResolvedValue(biometrico('pendiente'));
    registrarRostro.mockResolvedValue({ cliente_id: 1, fecha_registro: 'hoy', estado: 'activo' });
    render(<RegistrarRostroPage />);
    await elegir('1');
    expect(await screen.findByRole('checkbox')).not.toBeChecked();
    expect(screen.queryByText('Cámara simulada')).not.toBeInTheDocument();

    await marcar();
    fireEvent.click(screen.getByText('Cámara simulada'));
    fireEvent.click(screen.getByRole('button', { name: 'Guardar información facial' }));

    await waitFor(() =>
      expect(registrarRostro).toHaveBeenCalledWith('t', '1', [0.1], {
        acepta: true,
        version_aviso: 1,
      })
    );
  });

  it('con consentimiento vigente muestra versión y fecha sin casilla', async () => {
    obtenerConsentimientos.mockResolvedValue(
      biometrico('vigente', { version: 1, fecha: '2026-11-26' })
    );
    render(<RegistrarRostroPage />);
    await elegir('1');

    expect(await screen.findByText(/versión 1, registrado el 2026-11-26/)).toBeInTheDocument();
    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument();
    expect(screen.getByText('Cámara simulada')).toBeInTheDocument();
  });

  it('descarta la captura al desmarcar', async () => {
    obtenerConsentimientos.mockResolvedValue(biometrico('pendiente'));
    render(<RegistrarRostroPage />);
    await elegir('1');
    const casilla = await marcar();
    fireEvent.click(screen.getByText('Cámara simulada'));

    fireEvent.click(casilla);
    fireEvent.click(casilla);

    expect(
      screen.queryByRole('button', { name: 'Guardar información facial' })
    ).not.toBeInTheDocument();
  });

  it('descarta la captura al cambiar de cliente', async () => {
    obtenerConsentimientos.mockResolvedValue(biometrico('vigente'));
    render(<RegistrarRostroPage />);
    await elegir('1');
    fireEvent.click(await screen.findByText('Cámara simulada'));

    await elegir('2');

    expect(
      screen.queryByRole('button', { name: 'Guardar información facial' })
    ).not.toBeInTheDocument();
  });

  it('ofrece registrar el consentimiento sin capturar solo si hay rostro', async () => {
    obtenerConsentimientos.mockResolvedValue(biometrico('pendiente'));
    estadoRostro.mockResolvedValue({ registrado: true, fecha_registro: 'ayer' });
    registrarConsentimiento.mockResolvedValue(biometrico('vigente', { version: 1 }));
    render(<RegistrarRostroPage />);
    await elegir('1');
    await marcar();

    fireEvent.click(
      screen.getByRole('button', { name: 'Registrar consentimiento sin capturar' })
    );

    await waitFor(() =>
      expect(registrarConsentimiento).toHaveBeenCalledWith('t', '1', {
        tipo: 'datos_biometricos',
        acepta: true,
        version_aviso: 1,
      })
    );
  });

  it('sin rostro almacenado no ofrece registrar sin capturar', async () => {
    obtenerConsentimientos.mockResolvedValue(biometrico('pendiente'));
    render(<RegistrarRostroPage />);
    await elegir('1');
    await marcar();

    expect(
      screen.queryByRole('button', { name: 'Registrar consentimiento sin capturar' })
    ).not.toBeInTheDocument();
  });
});
