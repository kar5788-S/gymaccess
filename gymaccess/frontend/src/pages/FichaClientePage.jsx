// Ficha del cliente con sus consentimientos (FR-013, FR-023, FR-024).

import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { datosPersona } from '../utils/personas.js';
import Insignia from '../components/Insignia.jsx';
import CasillaConsentimiento from '../components/CasillaConsentimiento.jsx';
import { obtenerCliente } from '../services/clientes.api.js';
import {
  obtenerConsentimientos,
  obtenerHistorial,
  registrarConsentimiento,
  revocarBiometrico,
} from '../services/privacidad.api.js';
import { formatearSiEsIso } from '../utils/fechas.js';

const TIPOS = {
  datos_personales: 'Datos personales',
  datos_biometricos: 'Datos biométricos',
};
const ESTADOS = {
  pendiente: 'Pendiente',
  vigente: 'Vigente',
  desactualizado: 'Desactualizado',
  revocado: 'Revocado',
};
const EVENTOS = { aceptacion: 'Aceptación', revocacion: 'Revocación' };

// Historial en orden cronológico, tal como lo entrega el servidor (FR-023).
function HistorialConsentimientos({ eventos, error }) {
  return (
    <div className="tarjeta">
      <h3 id="titulo-historial">Historial de consentimientos</h3>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {!error && eventos?.length === 0 && <p>Todavía no hay eventos registrados.</p>}
      {eventos?.length > 0 && (
        <table className="tabla" aria-labelledby="titulo-historial">
          <thead>
            <tr>
              <th>Fecha</th>
              <th>Consentimiento</th>
              <th>Evento</th>
              <th>Versión</th>
              <th>Registrado por</th>
            </tr>
          </thead>
          <tbody>
            {eventos.map((e) => (
              <tr key={e.id}>
                <td className="fecha">{formatearSiEsIso(e.fecha)}</td>
                <td>{TIPOS[e.tipo]}</td>
                <td>{EVENTOS[e.evento]}</td>
                <td>{e.version ?? '—'}</td>
                <td>{e.registrado_por.nombre}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

export default function FichaClientePage() {
  const { id } = useParams();
  const { sesion } = useAuth();
  const token = sesion.token;

  const [cliente, setCliente] = useState(null);
  const [estados, setEstados] = useState(null);
  const [aceptacion, setAceptacion] = useState({ acepta: false, version: null });
  const [recargarAviso, setRecargarAviso] = useState(0);
  const [mensaje, setMensaje] = useState('');
  const [error, setError] = useState('');
  const [confirmando, setConfirmando] = useState(false);
  const [revocando, setRevocando] = useState(false);
  const [historial, setHistorial] = useState(null);
  const [errorHistorial, setErrorHistorial] = useState('');
  // Cada registro o revocación vuelve a consultar el historial.
  const [cambios, setCambios] = useState(0);
  const esAdministrador = sesion.usuario.rol === 'administrador';

  useEffect(() => {
    if (!esAdministrador) return;
    setErrorHistorial('');
    obtenerHistorial(token, id)
      .then(setHistorial)
      .catch((e) => setErrorHistorial(e.message));
  }, [token, id, esAdministrador, cambios]);

  useEffect(() => {
    setError('');
    Promise.all([obtenerCliente(token, id), obtenerConsentimientos(token, id)])
      .then(([datosCliente, datosEstados]) => {
        setCliente(datosCliente);
        setEstados(datosEstados);
      })
      .catch((e) => setError(e.message));
  }, [token, id]);

  async function aceptarDatosPersonales() {
    setMensaje('');
    setError('');
    try {
      const datos = await registrarConsentimiento(token, id, {
        tipo: 'datos_personales',
        acepta: true,
        version_aviso: aceptacion.version,
      });
      setEstados(datos);
      setMensaje('Consentimiento registrado correctamente.');
      setCambios((n) => n + 1);
    } catch (e) {
      setError(e.message);
      if (e.codigo === 'VERSION_AVISO_DESACTUALIZADA') setRecargarAviso((n) => n + 1);
    }
  }

  async function revocar() {
    setMensaje('');
    setError('');
    setRevocando(true);
    try {
      const respuesta = await revocarBiometrico(token, id);
      setEstados(respuesta.datos);
      setMensaje(respuesta.mensaje);
      setCambios((n) => n + 1);
    } catch (e) {
      setError(e.message);
    } finally {
      setConfirmando(false);
      setRevocando(false);
    }
  }

  if (!cliente || !estados) {
    return error ? (
      <p className="error" role="alert">
        {error}
      </p>
    ) : (
      <p role="status">Cargando la ficha…</p>
    );
  }

  const buscar = (tipo) => estados.consentimientos.find((c) => c.tipo === tipo);
  const personales = buscar('datos_personales').estado;
  const biometricos = buscar('datos_biometricos').estado;

  const faltaPersonales = personales === 'pendiente' || personales === 'desactualizado';
  const faltaBiometricos =
    biometricos === 'desactualizado' ||
    (estados.rostro_registrado && biometricos !== 'vigente');
  // Solo el administrador revoca (FR-020), y solo si hay un consentimiento
  // biométrico o un rostro que eliminar.
  const puedeRevocar =
    esAdministrador &&
    (['vigente', 'desactualizado'].includes(biometricos) || estados.rostro_registrado);

  return (
    <section>
      <h2>Ficha del cliente</h2>

      <div className="tarjeta">
        <h3 className="persona persona-grande" {...datosPersona(cliente.nombre_completo)}>
          {cliente.nombre_completo}
        </h3>
        <p>Teléfono: {cliente.telefono || '—'}</p>
        <p>Correo: {cliente.correo || '—'}</p>
        <p>Información facial: {estados.rostro_registrado ? 'registrada' : 'sin registrar'}</p>
      </div>

      <table className="tabla">
        <thead>
          <tr>
            <th>Consentimiento</th>
            <th>Estado</th>
            <th>Versión</th>
            <th>Fecha</th>
          </tr>
        </thead>
        <tbody>
          {estados.consentimientos.map((c) => (
            <tr key={c.tipo}>
              <td>{TIPOS[c.tipo]}</td>
              <td>
                <Insignia valor={c.estado}>{ESTADOS[c.estado]}</Insignia>
              </td>
              <td>{c.version ?? '—'}</td>
              <td className="fecha">{formatearSiEsIso(c.fecha)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      {faltaPersonales && (
        <div className="tarjeta">
          <p className="aviso">
            El consentimiento de datos personales está {ESTADOS[personales].toLowerCase()}.
            Registre la aceptación sobre la versión vigente.
          </p>
          <CasillaConsentimiento onCambio={setAceptacion} recargar={recargarAviso} />
          <button
            type="button"
            className="principal"
            onClick={aceptarDatosPersonales}
            disabled={!aceptacion.acepta}
          >
            Registrar aceptación
          </button>
        </div>
      )}

      {faltaBiometricos && (
        <p className="aviso">
          El consentimiento biométrico está {ESTADOS[biometricos].toLowerCase()}.{' '}
          <Link className="enlace-aviso" to="/access/rostro">
            Ir al registro facial
          </Link>
        </p>
      )}

      {puedeRevocar && !confirmando && (
        <button type="button" className="peligro" onClick={() => setConfirmando(true)}>
          Revocar consentimiento biométrico
        </button>
      )}

      {puedeRevocar && confirmando && (
        <div className="tarjeta" role="alertdialog" aria-label="Confirmar la revocación">
          <p className="aviso">
            Se revocará el consentimiento biométrico y el rostro de{' '}
            {cliente.nombre_completo} se eliminará de forma definitiva. El
            cliente dejará de ser identificado en el acceso. Sus pagos,
            membresías y accesos se conservan.
          </p>
          <div className="acciones">
            <button type="button" className="peligro" onClick={revocar} disabled={revocando}>
              {revocando ? 'Revocando…' : 'Confirmar revocación'}
            </button>
            <button
              type="button"
              className="accion"
              onClick={() => setConfirmando(false)}
              disabled={revocando}
            >
              Cancelar
            </button>
          </div>
        </div>
      )}

      {mensaje && <p className="exito">{mensaje}</p>}
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}

      {esAdministrador && (
        <HistorialConsentimientos eventos={historial} error={errorHistorial} />
      )}
    </section>
  );
}
