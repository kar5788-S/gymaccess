// Página pública del aviso de privacidad vigente (HU1, FR-001, FR-002).

import { useEffect, useState } from 'react';
import { obtenerAviso } from '../services/privacidad.api.js';

export default function AvisoPrivacidadPage() {
  const [aviso, setAviso] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    obtenerAviso()
      .then(setAviso)
      .catch((e) => setError(e.message));
  }, []);

  if (error) {
    return (
      <section>
        <h2>Aviso de privacidad</h2>
        <p className="error" role="alert">
          {error}
        </p>
      </section>
    );
  }

  if (!aviso) return <p role="status">Cargando el aviso de privacidad…</p>;

  return (
    <section>
      <h2>{aviso.titulo}</h2>
      <p>
        Versión {aviso.version}, publicada el {aviso.fecha_publicacion}.
      </p>

      <div className="tarjeta">
        <h3>Responsable del tratamiento</h3>
        <p>{aviso.responsable.nombre}</p>
        <p>{aviso.responsable.domicilio}</p>
      </div>

      {aviso.secciones.map((seccion) => (
        <div className="tarjeta" key={seccion.titulo}>
          <h3>{seccion.titulo}</h3>
          {seccion.parrafos.map((parrafo) => (
            <p key={parrafo}>{parrafo}</p>
          ))}
        </div>
      ))}
    </section>
  );
}
