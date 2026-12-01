// Aceptación del aviso por el personal (HU4, FR-018, FR-019). Sustituye a
// los módulos mientras la aceptación de la versión vigente esté pendiente.

import { useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import CasillaConsentimiento from '../components/CasillaConsentimiento.jsx';
import AvisoPrivacidadPage from './AvisoPrivacidadPage.jsx';
import { aceptarAviso } from '../services/privacidad.api.js';

export default function AceptarAvisoPage() {
  const { sesion, cerrar, confirmarAviso } = useAuth();
  const [aceptacion, setAceptacion] = useState({ acepta: false, version: null });
  const [recargar, setRecargar] = useState(0);
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);

  async function aceptar() {
    setError('');
    setEnviando(true);
    try {
      await aceptarAviso(sesion.token, aceptacion.version);
      confirmarAviso();
    } catch (e) {
      setError(e.message);
      // El aviso cambió mientras se leía: se vuelve a cargar y a pedir.
      if (e.codigo === 'VERSION_AVISO_DESACTUALIZADA') setRecargar((n) => n + 1);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <section>
      <p className="aviso">
        Para usar el sistema debe aceptar el aviso de privacidad vigente.
      </p>

      <AvisoPrivacidadPage key={recargar} />

      <div className="tarjeta">
        <CasillaConsentimiento
          variante="personal"
          onCambio={setAceptacion}
          recargar={recargar}
        />
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        <div className="acciones">
          <button
            type="button"
            className="principal"
            onClick={aceptar}
            disabled={!aceptacion.acepta || enviando}
          >
            {enviando ? 'Guardando…' : 'Aceptar y continuar'}
          </button>
          <button type="button" className="accion" onClick={cerrar}>
            Cerrar sesión
          </button>
        </div>
      </div>
    </section>
  );
}
