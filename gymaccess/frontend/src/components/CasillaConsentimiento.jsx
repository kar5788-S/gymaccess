// Casilla de consentimiento reutilizable (FR-006, FR-012). Nunca aparece
// marcada de antemano y queda deshabilitada si el aviso no puede cargarse.

import { useEffect, useRef, useState } from 'react';
import { obtenerAviso } from '../services/privacidad.api.js';

const TEXTOS = {
  datos_personales: (v) =>
    `Leí el aviso de privacidad (versión ${v}) y acepto el tratamiento de mis datos personales.`,
  datos_biometricos: (v) =>
    `Leí el aviso de privacidad (versión ${v}) y autorizo expresamente el tratamiento de mi rostro (dato biométrico sensible) para el control de acceso.`,
  personal: (v) =>
    `Leí el aviso de privacidad (versión ${v}) y acepto el tratamiento de mis datos de cuenta.`,
};

export default function CasillaConsentimiento({
  tipo = 'datos_personales',
  variante = 'cliente',
  onCambio,
  recargar = 0,
}) {
  const [version, setVersion] = useState(null);
  const [marcada, setMarcada] = useState(false);
  const [error, setError] = useState('');

  // Referencia estable: evita recargar el aviso en cada render del padre.
  const avisar = useRef(onCambio);
  avisar.current = onCambio;

  useEffect(() => {
    let activo = true;
    setVersion(null);
    setMarcada(false);
    setError('');
    avisar.current?.({ acepta: false, version: null });
    obtenerAviso()
      .then((aviso) => {
        if (activo) setVersion(aviso.version);
      })
      .catch((e) => {
        if (activo) setError(e.message);
      });
    return () => {
      activo = false;
    };
  }, [recargar]);

  function cambiar(valor) {
    setMarcada(valor);
    avisar.current?.({ acepta: valor, version });
  }

  const texto = TEXTOS[variante === 'personal' ? 'personal' : tipo];

  return (
    <div className="consentimiento">
      {variante === 'cliente' && (
        <p>
          <strong>El cliente debe marcar esta casilla personalmente.</strong>
        </p>
      )}
      <label>
        <input
          type="checkbox"
          checked={marcada}
          disabled={version === null}
          onChange={(e) => cambiar(e.target.checked)}
        />
        <span>{texto(version ?? '…')}</span>
      </label>
      <a href="/privacidad" target="_blank" rel="noopener noreferrer">
        Consultar el aviso de privacidad
      </a>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
