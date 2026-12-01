// T020 [US1] Página de inicio de sesión (US1-1, US1-2).
// Muestra un mensaje de error claro sin detalles internos (FR-002).
// Dos columnas: presentación animada a la izquierda y formulario a la derecha.

import { useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { iniciarSesion } from '../services/auth.api.js';
import Marca from '../components/Marca.jsx';
import Icono from '../components/Icono.jsx';
import EscenaFacial from '../components/EscenaFacial.jsx';

const VENTAJAS = [
  ['acceso', 'Reconocimiento facial'],
  ['membresias', 'Membresías y pagos'],
  ['entrenamiento', 'Rutinas y seguimiento'],
];

export default function LoginPage() {
  const { iniciar } = useAuth();
  const [email, setEmail] = useState('');
  const [contrasena, setContrasena] = useState('');
  const [visible, setVisible] = useState(false);
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);

  async function enviar(evento) {
    evento.preventDefault();
    setError('');
    setEnviando(true);
    try {
      const datos = await iniciarSesion(email, contrasena);
      iniciar(datos.token, datos.usuario);
    } catch (e) {
      setError(e.message);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="pagina-login">
      {/* Lado izquierdo: presentación del producto. */}
      <aside className="login-hero" aria-hidden="true">
        <div className="login-hero-contenido">
          <Marca animada className="marca-grande" />
          <h2 className="login-hero-titulo">
            Controla quién entra, <em>sin filas</em>
          </h2>
          <p className="login-hero-texto">
            Acceso por reconocimiento facial, membresías al día y control
            operativo del gimnasio en un solo lugar.
          </p>
          <EscenaFacial />
          <ul className="login-hero-lista">
            {VENTAJAS.map(([icono, texto]) => (
              <li key={icono}>
                <Icono nombre={icono} />
                {texto}
              </li>
            ))}
          </ul>
        </div>
      </aside>

      {/* Lado derecho: formulario. */}
      <main className="login-panel">
        <form className="tarjeta login-formulario" onSubmit={enviar}>
          <img className="login-icono" src="/marca/icono.svg" alt="GymAccess" />
          <h1>Sistema de Gestión para Gimnasio</h1>
          <p className="subtitulo">Inicie sesión para continuar</p>

          <label htmlFor="email">Correo</label>
          <input
            id="email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="nombre@correo.com"
            required
            autoComplete="username"
          />

          <label htmlFor="contrasena">Contraseña</label>
          <div className="campo-contrasena">
            <input
              id="contrasena"
              type={visible ? 'text' : 'password'}
              value={contrasena}
              onChange={(e) => setContrasena(e.target.value)}
              required
              autoComplete="current-password"
            />
            <button
              type="button"
              className="ver-contrasena"
              onClick={() => setVisible((v) => !v)}
              aria-label={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
            >
              <Icono nombre={visible ? 'ojoCerrado' : 'ojo'} />
            </button>
          </div>

          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}

          <button type="submit" disabled={enviando}>
            {enviando ? 'Ingresando…' : 'Ingresar'}
          </button>
        </form>
      </main>
    </div>
  );
}
