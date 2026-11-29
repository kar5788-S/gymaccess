// T019 [US1] Contexto de sesión: guarda token y usuario (R-06).
// Sprint 5: para el personal también indica si ya aceptó la versión vigente
// del aviso de privacidad (FR-009, FR-018). La autoridad es el servidor.

import { createContext, useContext, useEffect, useState } from 'react';
import { miConsentimiento } from '../services/privacidad.api.js';

const ContextoSesion = createContext(null);
const CLAVE_SESION = 'gym_sesion';
const ROLES_PERSONAL = ['administrador', 'recepcionista', 'entrenador'];

export function AuthProvider({ children }) {
  const [sesion, setSesion] = useState(null);
  const [cargando, setCargando] = useState(true);
  // El resultado se guarda junto al token consultado: así una sesión nueva
  // nunca hereda el estado de la anterior, ni por un instante.
  const [consulta, setConsulta] = useState(null);
  const [intento, setIntento] = useState(0);

  const token = sesion?.token ?? null;
  const esPersonal = ROLES_PERSONAL.includes(sesion?.usuario.rol);

  useEffect(() => {
    try {
      const guardada = localStorage.getItem(CLAVE_SESION);
      if (guardada) setSesion(JSON.parse(guardada));
    } catch {
      localStorage.removeItem(CLAVE_SESION);
    }
    setCargando(false);
  }, []);

  useEffect(() => {
    if (!token || !esPersonal) return undefined;
    let activo = true;
    miConsentimiento(token)
      .then((datos) => {
        if (!activo) return;
        setConsulta({ token, estado: datos.requiere_aceptacion ? 'pendiente' : 'aceptado' });
      })
      .catch((e) => {
        if (activo) setConsulta({ token, estado: 'error', mensaje: e.message });
      });
    return () => {
      activo = false;
    };
  }, [token, esPersonal, intento]);

  useEffect(() => {
    if (!token || !esPersonal) return undefined;
    const alQuedarPendiente = () => setConsulta({ token, estado: 'pendiente' });
    window.addEventListener('aviso-pendiente', alQuedarPendiente);
    return () => window.removeEventListener('aviso-pendiente', alQuedarPendiente);
  }, [token, esPersonal]);

  const iniciar = (nuevoToken, usuario) => {
    const nueva = { token: nuevoToken, usuario };
    setConsulta(null);
    setSesion(nueva);
    localStorage.setItem(CLAVE_SESION, JSON.stringify(nueva));
  };

  const cerrar = () => {
    setSesion(null);
    setConsulta(null);
    localStorage.removeItem(CLAVE_SESION);
  };

  const confirmarAviso = () => setConsulta({ token, estado: 'aceptado' });

  const reintentarAviso = () => {
    setConsulta(null);
    setIntento((n) => n + 1);
  };

  // 'comprobando' | 'pendiente' | 'aceptado' | 'error'. El rol cliente no
  // requiere aceptación al iniciar sesión.
  const vigente = consulta?.token === token ? consulta : null;
  const estadoAviso = esPersonal ? (vigente?.estado ?? 'comprobando') : 'aceptado';

  return (
    <ContextoSesion.Provider
      value={{
        sesion,
        cargando,
        iniciar,
        cerrar,
        estadoAviso,
        errorAviso: vigente?.mensaje ?? '',
        confirmarAviso,
        reintentarAviso,
      }}
    >
      {children}
    </ContextoSesion.Provider>
  );
}

export function useAuth() {
  return useContext(ContextoSesion);
}
