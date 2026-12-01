// T057 [US5] Registro de información facial (HU5): elegir cliente,
// capturar desde la cámara y guardar. Muestra si ya cuenta con información
// facial sin exponer ningún dato biométrico (FR-017).
// Sprint 5: la cámara solo se monta con consentimiento biométrico vigente o
// con la casilla marcada (FR-014, FR-015).

import { useEffect, useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import CapturaFacial from '../components/camara/CapturaFacial.jsx';
import { formatearSiEsIso } from '../utils/fechas.js';
import CasillaConsentimiento from '../components/CasillaConsentimiento.jsx';
import { listarClientes } from '../services/clientes.api.js';
import { estadoRostro, registrarRostro } from '../services/rostros.api.js';
import {
  obtenerConsentimientos,
  registrarConsentimiento,
} from '../services/privacidad.api.js';

const SIN_ACEPTAR = { acepta: false, version: null };

const biometricoDe = (datos) =>
  datos.consentimientos.find((c) => c.tipo === 'datos_biometricos');

export default function RegistrarRostroPage() {
  const { sesion } = useAuth();
  const token = sesion.token;

  const [clientes, setClientes] = useState([]);
  const [clienteId, setClienteId] = useState('');
  const [infoRostro, setInfoRostro] = useState(null);
  const [biometrico, setBiometrico] = useState(null);
  const [aceptacion, setAceptacion] = useState(SIN_ACEPTAR);
  const [recargarAviso, setRecargarAviso] = useState(0);
  const [descriptor, setDescriptor] = useState(null);
  const [mensaje, setMensaje] = useState('');
  const [error, setError] = useState('');
  const [guardando, setGuardando] = useState(false);
  // Descarta respuestas de un cliente que ya no está seleccionado.
  const seleccionado = useRef('');

  useEffect(() => {
    listarClientes(token)
      .then(setClientes)
      .catch((e) => setError(e.message));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  async function consultarCliente(id) {
    seleccionado.current = id;
    setInfoRostro(null);
    setBiometrico(null);
    setAceptacion(SIN_ACEPTAR);
    setDescriptor(null);
    setMensaje('');
    setError('');
    if (!id) return;
    try {
      const [rostro, consentimientos] = await Promise.all([
        estadoRostro(token, id),
        obtenerConsentimientos(token, id),
      ]);
      if (seleccionado.current !== id) return;
      setInfoRostro(rostro);
      setBiometrico(biometricoDe(consentimientos));
    } catch (e) {
      if (seleccionado.current === id) setError(e.message);
    }
  }

  function cambiarCliente(id) {
    setClienteId(id);
    consultarCliente(id);
  }

  function cambiarAceptacion(valor) {
    setAceptacion(valor);
    // Sin consentimiento no se conserva ninguna captura.
    if (!valor.acepta) setDescriptor(null);
  }

  function alCapturar(descriptorPromedio) {
    setDescriptor(descriptorPromedio);
    setMensaje('Rostro identificado. Revise los datos y guarde el registro.');
    setError('');
  }

  function tratarError(e) {
    setError(e.message);
    if (e.codigo === 'VERSION_AVISO_DESACTUALIZADA') {
      setDescriptor(null);
      setBiometrico((previo) => previo && { ...previo, estado: 'desactualizado' });
      setRecargarAviso((n) => n + 1);
    }
  }

  const vigente = biometrico?.estado === 'vigente';
  const consentimiento = { acepta: true, version_aviso: aceptacion.version };

  async function guardar() {
    if (!clienteId || !descriptor) return;
    setGuardando(true);
    setMensaje('');
    setError('');
    try {
      const datos = await registrarRostro(
        token,
        clienteId,
        descriptor,
        vigente ? undefined : consentimiento
      );
      setDescriptor(null);
      setInfoRostro({
        cliente_id: datos.cliente_id,
        registrado: true,
        fecha_registro: datos.fecha_registro,
        estado: datos.estado,
      });
      if (!vigente) {
        setBiometrico({
          tipo: 'datos_biometricos',
          estado: 'vigente',
          version: aceptacion.version,
          fecha: datos.fecha_registro,
        });
      }
      setMensaje('Información facial registrada correctamente.');
    } catch (e) {
      tratarError(e);
    } finally {
      setGuardando(false);
    }
  }

  async function registrarSinCapturar() {
    setGuardando(true);
    setMensaje('');
    setError('');
    try {
      const datos = await registrarConsentimiento(token, clienteId, {
        tipo: 'datos_biometricos',
        ...consentimiento,
      });
      setBiometrico(biometricoDe(datos));
      setMensaje('Consentimiento biométrico registrado correctamente.');
    } catch (e) {
      tratarError(e);
    } finally {
      setGuardando(false);
    }
  }

  const clienteSeleccionado = clientes.find((c) => String(c.id) === String(clienteId));
  const camaraPermitida = biometrico !== null && (vigente || aceptacion.acepta);

  return (
    <section>
      <h2>Registro de rostro</h2>

      <form className="formulario tarjeta" onSubmit={(e) => e.preventDefault()}>
        <label htmlFor="r-cliente">Cliente *</label>
        <select
          id="r-cliente"
          value={clienteId}
          onChange={(e) => cambiarCliente(e.target.value)}
        >
          <option value="">Seleccione un cliente</option>
          {clientes
            .filter((c) => c.estado !== 'inactivo')
            .map((c) => (
              <option key={c.id} value={c.id}>
                {c.nombre_completo}
              </option>
            ))}
        </select>
        <small>
          Solo se registra información facial de clientes activos; nunca se
          guardan imágenes, únicamente el descriptor numérico.
        </small>
        <a className="enlace-aviso" href="/privacidad" target="_blank" rel="noopener noreferrer">
          Aviso de privacidad del registro facial
        </a>
      </form>

      {infoRostro && (
        <p className={infoRostro.registrado ? 'aviso' : 'ayuda'}>
          {infoRostro.registrado
            ? `Este cliente ya cuenta con información facial (registrada el ${formatearSiEsIso(infoRostro.fecha_registro)}). Una nueva captura la reemplazará.`
            : 'Este cliente todavía no tiene información facial registrada.'}
        </p>
      )}

      {biometrico && vigente && (
        <p className="ayuda">
          Consentimiento biométrico vigente: versión {biometrico.version ?? '—'}, registrado el{' '}
          {formatearSiEsIso(biometrico.fecha)}.
        </p>
      )}

      {biometrico && !vigente && (
        <div className="tarjeta">
          <CasillaConsentimiento
            key={clienteId}
            tipo="datos_biometricos"
            onCambio={cambiarAceptacion}
            recargar={recargarAviso}
          />
          {infoRostro?.registrado && aceptacion.acepta && (
            <button
              type="button"
              className="principal"
              onClick={registrarSinCapturar}
              disabled={guardando}
            >
              Registrar consentimiento sin capturar
            </button>
          )}
        </div>
      )}

      {camaraPermitida && (
        <CapturaFacial key={clienteId} onDescriptor={alCapturar} textoBoton="Capturar rostro" />
      )}

      {camaraPermitida && descriptor && (
        <div className="tarjeta">
          <p>
            Descriptor capturado: <strong>128 valores</strong> — listo para
            guardar.
          </p>
          <button type="button" className="principal" onClick={guardar} disabled={guardando}>
            {guardando ? 'Guardando…' : 'Guardar información facial'}
          </button>
        </div>
      )}

      {mensaje && <p className="exito">{mensaje}</p>}
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {clienteSeleccionado && (
        <p>Cliente seleccionado: {clienteSeleccionado.nombre_completo}</p>
      )}
    </section>
  );
}
