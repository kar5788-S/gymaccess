// Aceptación del aviso por el personal (HU4): la sesión decide si se muestran
// los módulos o la pantalla de aceptación (FR-009, FR-018).

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import App from '../App.jsx';
import { miConsentimiento, obtenerAviso } from '../services/privacidad.api.js';

vi.mock('../services/privacidad.api.js', () => ({
  obtenerAviso: vi.fn(),
  miConsentimiento: vi.fn(),
  aceptarAviso: vi.fn(),
}));
// La cámara y sus modelos no intervienen en estas pruebas.
vi.mock('../services/descriptor-facial.js', () => ({
  calcularDescriptor: vi.fn(),
  cargarModelos: vi.fn(),
  modelosCargados: vi.fn(),
}));

const iniciarComo = (rol) =>
  localStorage.setItem(
    'gym_sesion',
    JSON.stringify({ token: 't', usuario: { id: 1, nombre: 'Ana', rol } })
  );

const navegacion = () => screen.queryByRole('banner', { name: 'Navegación principal' });

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
  window.history.pushState({}, '', '/');
  obtenerAviso.mockResolvedValue({
    version: 1,
    fecha_publicacion: '2026-11-26',
    titulo: 'Aviso de privacidad',
    responsable: { nombre: 'R', domicilio: 'D' },
    secciones: [{ titulo: 'Datos', parrafos: ['Texto'] }],
  });
});

describe('estado de aceptación en la sesión', () => {
  it('muestra la pantalla de aceptación y oculta los módulos al personal pendiente', async () => {
    iniciarComo('recepcionista');
    miConsentimiento.mockResolvedValue({ requiere_aceptacion: true });

    render(<App />);

    expect(await screen.findByRole('button', { name: 'Aceptar y continuar' })).toBeInTheDocument();
    expect(navegacion()).not.toBeInTheDocument();
    expect(miConsentimiento).toHaveBeenCalledWith('t');
  });

  it('muestra los módulos al personal que ya aceptó', async () => {
    iniciarComo('recepcionista');
    miConsentimiento.mockResolvedValue({ requiere_aceptacion: false });

    render(<App />);

    expect(await screen.findByText('Bienvenido, Ana')).toBeInTheDocument();
    expect(navegacion()).toBeInTheDocument();
  });

  it('no consulta el consentimiento del rol cliente', async () => {
    iniciarComo('cliente');

    render(<App />);

    expect(await screen.findByText('Bienvenido, Ana')).toBeInTheDocument();
    expect(miConsentimiento).not.toHaveBeenCalled();
  });

  it('activa la pantalla a media sesión ante el aviso del servidor', async () => {
    iniciarComo('administrador');
    miConsentimiento.mockResolvedValue({ requiere_aceptacion: false });
    render(<App />);
    await screen.findByText('Bienvenido, Ana');

    act(() => {
      window.dispatchEvent(new CustomEvent('aviso-pendiente'));
    });

    expect(await screen.findByRole('button', { name: 'Aceptar y continuar' })).toBeInTheDocument();
    expect(navegacion()).not.toBeInTheDocument();
  });

  it('si la consulta falla muestra el error con reintento, sin módulos', async () => {
    iniciarComo('administrador');
    miConsentimiento.mockRejectedValueOnce(new Error('No se pudo comunicar con el servidor.'));
    miConsentimiento.mockResolvedValue({ requiere_aceptacion: false });

    render(<App />);

    expect(await screen.findByRole('alert')).toHaveTextContent('No se pudo comunicar');
    expect(navegacion()).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Cerrar sesión' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }));

    expect(await screen.findByText('Bienvenido, Ana')).toBeInTheDocument();
  });

  it('deja consultar el aviso público mientras la aceptación está pendiente', async () => {
    iniciarComo('entrenador');
    miConsentimiento.mockResolvedValue({ requiere_aceptacion: true });
    window.history.pushState({}, '', '/privacidad');

    render(<App />);

    expect(await screen.findByRole('heading', { name: 'Aviso de privacidad' })).toBeInTheDocument();
    await waitFor(() => expect(miConsentimiento).toHaveBeenCalled());
    expect(screen.queryByRole('button', { name: 'Aceptar y continuar' })).not.toBeInTheDocument();
    expect(navegacion()).not.toBeInTheDocument();
  });
});
