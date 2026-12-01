// Componente raíz (refactor "Dark Fitness Luxury"): rutas independientes
// por módulo con react-router, navbar flotante solo con sesión activa y
// guarda de rol en el cliente como complemento — la autoridad real de
// autorización sigue siendo el servidor (FR-003).

import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  NavLink,
  useLocation,
} from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import Navbar from './components/Navbar.jsx';
import BarraModulo from './components/BarraModulo.jsx';
import LoginPage from './pages/LoginPage.jsx';
import UsuariosPage from './pages/UsuariosPage.jsx';
import ClienteFormPage from './pages/ClienteFormPage.jsx';
import ClientesPage from './pages/ClientesPage.jsx';
import MiInformacionPage from './pages/MiInformacionPage.jsx';
import TiposMembresiaPage from './pages/TiposMembresiaPage.jsx';
import MembresiasPage from './pages/MembresiasPage.jsx';
import PagosPage from './pages/PagosPage.jsx';
import RegistrarRostroPage from './pages/RegistrarRostroPage.jsx';
import AccesoPage from './pages/AccesoPage.jsx';
import AccesosPage from './pages/AccesosPage.jsx';
import MiMembresiaPage from './pages/MiMembresiaPage.jsx';
import EntrenadoresPage from './pages/EntrenadoresPage.jsx';
import AsignacionesPage from './pages/AsignacionesPage.jsx';
import RutinasPage from './pages/RutinasPage.jsx';
import SeguimientoPage from './pages/SeguimientoPage.jsx';
import MiRutinaPage from './pages/MiRutinaPage.jsx';
import DashboardPage from './pages/DashboardPage.jsx';
import ReportesPage from './pages/ReportesPage.jsx';
import AvisoPrivacidadPage from './pages/AvisoPrivacidadPage.jsx';
import PiePagina from './components/PiePagina.jsx';
import Icono from './components/Icono.jsx';
import Marca from './components/Marca.jsx';
import FichaClientePage from './pages/FichaClientePage.jsx';
import AceptarAvisoPage from './pages/AceptarAvisoPage.jsx';
import { MODULOS, destinoModulo } from './navigation/rutas.js';

// Acceso rápido a los módulos permitidos tras iniciar sesión.
function Bienvenida() {
  const { sesion } = useAuth();
  const accesos = MODULOS.filter((m) => m.roles.includes(sesion.usuario.rol));

  return (
    <section className="bienvenida">
      <div className="bienvenida-cabecera">
        <img src="/marca/marca-animada.svg" alt="" />
        <div>
          <h2>Bienvenido, {sesion.usuario.nombre}</h2>
          <p>¿Qué desea hacer?</p>
        </div>
      </div>
      <div className="acceso-rapido">
        {accesos.map((m) => (
          <NavLink
            key={m.clave}
            to={destinoModulo(m, sesion.usuario.rol)}
            className="enlace-rapido"
          >
            <span className="enlace-icono">
              <Icono nombre={m.icono} />
            </span>
            <strong>{m.etiqueta}</strong>
            <span className="enlace-texto">{m.descripcion}</span>
            <Icono nombre="flecha" className="icono flecha" />
          </NavLink>
        ))}
      </div>
    </section>
  );
}

// /training: el entrenador entra a SU carga; el resto ve la gestión.
function VistaTraining() {
  const { sesion } = useAuth();
  if (sesion.usuario.rol === 'entrenador') {
    return <Navigate to="/training/mi-carga" replace />;
  }
  return <EntrenadoresPage />;
}

// /login solo se muestra sin sesión; con sesión se vuelve al inicio.
function RutaLogin() {
  const { sesion } = useAuth();
  if (sesion) return <Navigate to="/" replace />;
  return <LoginPage />;
}

// Sprint 5: lo que ve el personal en lugar de los módulos mientras no conste
// su aceptación del aviso vigente (FR-018).
function PuertaAviso() {
  const { estadoAviso, errorAviso, reintentarAviso, cerrar } = useAuth();

  if (estadoAviso === 'pendiente') return <AceptarAvisoPage />;

  if (estadoAviso === 'error') {
    return (
      <section className="tarjeta">
        <h2>No se pudo comprobar el aviso de privacidad</h2>
        <p className="error" role="alert">
          {errorAviso}
        </p>
        <div className="acciones">
          <button type="button" onClick={reintentarAviso}>
            Reintentar
          </button>
          <button type="button" className="accion" onClick={cerrar}>
            Cerrar sesión
          </button>
        </div>
      </section>
    );
  }

  return <p role="status">Comprobando el aviso de privacidad…</p>;
}

function Aplicacion() {
  const { sesion, cargando, estadoAviso } = useAuth();
  const { pathname } = useLocation();

  if (cargando) {
    return (
      <div className="cargando-sesion">
        <Marca animada className="marca-grande" />
        <p>Cargando sesión…</p>
      </div>
    );
  }

  const conModulos = Boolean(sesion) && estadoAviso === 'aceptado';

  // El aviso público sigue accesible aunque la aceptación esté pendiente.
  if (sesion && !conModulos && pathname !== '/privacidad') {
    return (
      <div className="aplicacion">
        <main className="contenido">
          <PuertaAviso />
        </main>
        <PiePagina />
      </div>
    );
  }

  return (
    <div className={conModulos ? 'aplicacion con-menu' : 'aplicacion'}>
      {conModulos && <Navbar />}
      <main
        className="contenido"
        data-modulo={conModulos ? pathname.split('/')[1] || 'inicio' : undefined}
      >
        {conModulos && <BarraModulo />}
        <Routes>
          <Route path="/login" element={<RutaLogin />} />
          {/* Sprint 5: aviso público, con y sin sesión */}
          <Route path="/privacidad" element={<AvisoPrivacidadPage />} />

          <Route
            path="/"
            element={
              <ProtectedRoute>
                <Bienvenida />
              </ProtectedRoute>
            }
          />

          {/* Módulo: resumen operativo, estadísticas y KPIs */}
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute roles={['administrador', 'entrenador']}>
                <DashboardPage />
              </ProtectedRoute>
            }
          />

          {/* Módulo: registro y consulta de clientes */}
          <Route
            path="/clients"
            element={
              <ProtectedRoute roles={['administrador', 'recepcionista', 'entrenador']}>
                <ClientesPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/clients/registro"
            element={
              <ProtectedRoute roles={['administrador', 'recepcionista']}>
                <ClienteFormPage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/clients/:id"
            element={
              <ProtectedRoute roles={['administrador', 'recepcionista']}>
                <FichaClientePage />
              </ProtectedRoute>
            }
          />

          {/* Módulo: tipos de membresías, asignación y renovación */}
          <Route
            path="/memberships"
            element={
              <ProtectedRoute roles={['administrador', 'recepcionista']}>
                <MembresiasPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/memberships/tipos"
            element={
              <ProtectedRoute roles={['administrador']}>
                <TiposMembresiaPage />
              </ProtectedRoute>
            }
          />

          {/* Módulo: registro e historial de pagos */}
          <Route
            path="/payments"
            element={
              <ProtectedRoute roles={['administrador', 'recepcionista']}>
                <PagosPage />
              </ProtectedRoute>
            }
          />

          {/* Módulo: reconocimiento facial y control de acceso */}
          <Route
            path="/access"
            element={
              <ProtectedRoute roles={['administrador', 'recepcionista']}>
                <AccesoPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/access/registro"
            element={
              <ProtectedRoute roles={['administrador', 'recepcionista', 'entrenador']}>
                <AccesosPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/access/rostro"
            element={
              <ProtectedRoute roles={['administrador', 'recepcionista']}>
                <RegistrarRostroPage />
              </ProtectedRoute>
            }
          />

          {/* Módulo: entrenadores, asignaciones y rutinas */}
          <Route
            path="/training"
            element={
              <ProtectedRoute roles={['administrador', 'recepcionista', 'entrenador']}>
                <VistaTraining />
              </ProtectedRoute>
            }
          />
          <Route
            path="/training/mi-carga"
            element={
              <ProtectedRoute roles={['entrenador']}>
                <EntrenadoresPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/training/asignaciones"
            element={
              <ProtectedRoute roles={['administrador', 'recepcionista']}>
                <AsignacionesPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/training/rutinas"
            element={
              <ProtectedRoute roles={['administrador', 'entrenador', 'recepcionista']}>
                <RutinasPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/training/seguimiento"
            element={
              <ProtectedRoute roles={['administrador', 'entrenador']}>
                <SeguimientoPage />
              </ProtectedRoute>
            }
          />

          {/* Administración: usuarios del sistema */}
          <Route
            path="/users"
            element={
              <ProtectedRoute roles={['administrador']}>
                <UsuariosPage />
              </ProtectedRoute>
            }
          />

          {/* Sprint 4: reportes financieros y de accesos (solo admin) */}
          <Route
            path="/reports"
            element={
              <ProtectedRoute roles={['administrador']}>
                <ReportesPage />
              </ProtectedRoute>
            }
          />

          {/* Módulo del cliente: consultas propias en solo lectura */}
          <Route
            path="/me/membership"
            element={
              <ProtectedRoute roles={['cliente']}>
                <MiMembresiaPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/me/routine"
            element={
              <ProtectedRoute roles={['cliente']}>
                <MiRutinaPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/me/info"
            element={
              <ProtectedRoute roles={['cliente']}>
                <MiInformacionPage />
              </ProtectedRoute>
            }
          />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <PiePagina />
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Aplicacion />
      </AuthProvider>
    </BrowserRouter>
  );
}
