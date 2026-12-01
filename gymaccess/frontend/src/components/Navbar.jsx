// Menú principal: lateral en escritorio y barra superior en pantallas
// angostas. Solo se muestra con sesión iniciada; los enlaces se derivan del
// registro de módulos según el rol (FR-003: el servidor vuelve a validar cada
// operación).

import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { MODULOS, destinoModulo } from '../navigation/rutas.js';
import { datosPersona } from '../utils/personas.js';
import Icono from './Icono.jsx';
import Marca from './Marca.jsx';

export default function Navbar() {
  const { sesion, cerrar } = useAuth();
  const navegar = useNavigate();
  const { pathname } = useLocation();

  // Fijo únicamente para usuarios autenticados.
  if (!sesion) return null;

  const { rol, nombre } = sesion.usuario;
  const enlaces = MODULOS.filter((m) => m.roles.includes(rol));

  function alCerrarSesion() {
    cerrar();
    navegar('/login', { replace: true });
  }

  return (
    <header className="menu-principal" aria-label="Navegación principal">
      <Link to="/" className="marca-nav" aria-label="GymAccess, ir al inicio">
        <Marca />
      </Link>

      <nav className="nav-enlaces" aria-label="Módulos">
        {enlaces.map((m) => {
          // El módulo sigue marcado en cualquiera de sus pestañas.
          const activo = pathname === m.ruta || pathname.startsWith(`${m.ruta}/`);
          return (
            <Link
              key={m.clave}
              to={destinoModulo(m, rol)}
              className={activo ? 'enlace-nav activo' : 'enlace-nav'}
              aria-current={activo ? 'page' : undefined}
            >
              <span className="enlace-icono">
                <Icono nombre={m.icono} />
              </span>
              <span>{m.etiqueta}</span>
            </Link>
          );
        })}
      </nav>

      <div className="cuenta">
        <p className="cuenta-datos persona" {...datosPersona(nombre)}>
          <span className="cuenta-texto">
            <strong>{nombre}</strong>
            <span>{rol}</span>
          </span>
        </p>
        <button type="button" className="boton-salir" onClick={alCerrarSesion}>
          <Icono nombre="salir" />
          Cerrar sesión
        </button>
      </div>
    </header>
  );
}
