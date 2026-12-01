// T060 [US6] Dashboard por rol (HU6, FR-016…FR-019):
// - Administrador: tarjetas con los 14 indicadores agregados por periodo.
// - Entrenador: panel reducido SOLO de su carga y sin cifras financieras
//   (clarify Q1, respuesta B).
// Solo se pintan cifras: el backend jamás envía nombres de clientes.

import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { obtenerDashboard, obtenerMiDashboard } from '../services/dashboard.api.js';
import AlertasVencimiento from '../components/AlertasVencimiento.jsx';
import Anillo from '../components/Anillo.jsx';
import Contador from '../components/Contador.jsx';
import Icono from '../components/Icono.jsx';
import Medidor from '../components/Medidor.jsx';

// Los indicadores del administrador se leen por tema.
const GRUPOS_ADMIN = [
  [
    'Clientes y membresías',
    ['clientes_total', 'clientes_activos', 'membresias_activas', 'membresias_vencidas'],
  ],
  [
    'Ingresos y accesos',
    ['ingresos_periodo', 'pagos_periodo', 'accesos_autorizados', 'accesos_rechazados'],
  ],
  [
    'Entrenamiento',
    [
      'entrenadores_activos',
      'clientes_con_entrenador',
      'rutinas_activas',
      'objetivos_en_curso',
      'objetivos_cumplidos',
      'progresos_recientes',
    ],
  ],
];

const ETIQUETAS_ADMIN = [
  ['clientes_total', 'Clientes totales'],
  ['clientes_activos', 'Clientes activos'],
  ['membresias_activas', 'Membresías activas'],
  ['membresias_vencidas', 'Membresías vencidas'],
  ['ingresos_periodo', 'Ingresos del periodo'],
  ['pagos_periodo', 'Pagos del periodo'],
  ['accesos_autorizados', 'Accesos autorizados'],
  ['accesos_rechazados', 'Accesos rechazados'],
  ['entrenadores_activos', 'Entrenadores activos'],
  ['clientes_con_entrenador', 'Clientes con entrenador'],
  ['rutinas_activas', 'Rutinas activas'],
  ['objetivos_en_curso', 'Objetivos en curso'],
  ['objetivos_cumplidos', 'Objetivos cumplidos'],
  ['progresos_recientes', 'Progresos recientes'],
];

const ETIQUETAS_ENTRENADOR = [
  ['clientes_carga', 'Clientes en mi carga'],
  ['rutinas_activas', 'Rutinas activas'],
  ['objetivos_en_curso', 'Objetivos en curso'],
  ['objetivos_cumplidos', 'Objetivos cumplidos'],
  ['progresos_recientes', 'Progresos recientes'],
];

const ETIQUETAS_PERIODOS = [
  ['mes', 'Mes en curso'],
  ['30d', 'Últimos 30 días'],
  ['historico', 'Histórico'],
];

// Icono y tono de cada indicador.
const ASPECTO = {
  clientes_total: ['clientes'],
  clientes_activos: ['usuarios'],
  clientes_carga: ['clientes'],
  membresias_activas: ['membresias', 'bien'],
  membresias_vencidas: ['alerta', 'mal'],
  ingresos_periodo: ['pagos', 'destacado'],
  pagos_periodo: ['reportes'],
  accesos_autorizados: ['acceso', 'bien'],
  accesos_rechazados: ['bloqueo', 'mal'],
  entrenadores_activos: ['entrenamiento'],
  clientes_con_entrenador: ['usuarios'],
  rutinas_activas: ['entrenamiento'],
  objetivos_en_curso: ['objetivo'],
  objetivos_cumplidos: ['trofeo', 'bien'],
  progresos_recientes: ['progreso'],
};

const comoDinero = (valor) => `$${Number(valor).toFixed(2)}`;
const comoEntero = (valor) => String(Math.round(valor));

const FECHA_LARGA = new Intl.DateTimeFormat('es-MX', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
});

function Graficas({ datos, esEntrenador }) {
  const cifra = (clave) => Number(datos[clave] ?? 0);

  if (esEntrenador) {
    return (
      <div className="graficas">
        <Anillo
          titulo="Objetivos de mi carga"
          partes={[
            { etiqueta: 'En curso', valor: cifra('objetivos_en_curso'), tono: 'info' },
            { etiqueta: 'Cumplidos', valor: cifra('objetivos_cumplidos'), tono: 'bien' },
          ]}
        />
      </div>
    );
  }

  return (
    <div className="graficas">
      <Anillo
        titulo="Accesos"
        partes={[
          { etiqueta: 'Autorizados', valor: cifra('accesos_autorizados'), tono: 'bien' },
          { etiqueta: 'Rechazados', valor: cifra('accesos_rechazados'), tono: 'mal' },
        ]}
      />
      <Anillo
        titulo="Membresías"
        partes={[
          { etiqueta: 'Activas', valor: cifra('membresias_activas'), tono: 'bien' },
          { etiqueta: 'Vencidas', valor: cifra('membresias_vencidas'), tono: 'mal' },
        ]}
      />
      <div className="graficas-pila">
        <Medidor
          titulo="Proporción de clientes activos"
          valor={cifra('clientes_activos')}
          total={cifra('clientes_total')}
        />
        <Medidor
          titulo="Clientes activos con entrenador"
          valor={cifra('clientes_con_entrenador')}
          total={cifra('clientes_activos')}
        />
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const { sesion } = useAuth();
  const token = sesion.token;
  const esEntrenador = sesion.usuario.rol === 'entrenador';

  const [periodo, setPeriodo] = useState('mes');
  const [indicadores, setIndicadores] = useState(null);
  const [mensaje, setMensaje] = useState('');
  const [error, setError] = useState('');

  const etiquetas = new Map(esEntrenador ? ETIQUETAS_ENTRENADOR : ETIQUETAS_ADMIN);
  // El panel del entrenador es corto: va en un solo bloque sin título.
  const grupos = esEntrenador ? [['', [...etiquetas.keys()]]] : GRUPOS_ADMIN;

  useEffect(() => {
    async function cargar() {
      setMensaje('');
      setError('');
      try {
        const datos = esEntrenador
          ? await obtenerMiDashboard(token, periodo)
          : await obtenerDashboard(token, periodo);
        setIndicadores(datos.indicadores);
        if (Object.values(datos.indicadores).every((v) => Number(v) === 0)) {
          setMensaje(
            'Aún no hay actividad registrada que mostrar en este periodo.'
          );
        }
      } catch (e) {
        setIndicadores(null);
        setError(e.message);
      }
    }
    cargar();
  }, [token, periodo, esEntrenador]);

  return (
    <section>
      <h2>{esEntrenador ? 'Panel de mi carga' : 'Dashboard administrativo'}</h2>

      <div className="acciones barra-panel">
        <p className="saludo">
          Hola, <strong>{sesion.usuario.nombre}</strong>. Hoy es {FECHA_LARGA.format(new Date())}.
        </p>
        <label htmlFor="periodo">Periodo: </label>
        <select
          id="periodo"
          value={periodo}
          onChange={(e) => setPeriodo(e.target.value)}
        >
          {ETIQUETAS_PERIODOS.map(([valor, texto]) => (
            <option key={valor} value={valor}>
              {texto}
            </option>
          ))}
        </select>
      </div>

      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {mensaje && !error && <p className="ayuda">{mensaje}</p>}

      {indicadores && <Graficas datos={indicadores} esEntrenador={esEntrenador} />}

      {!esEntrenador && <AlertasVencimiento token={token} />}

      {indicadores &&
        grupos.map(([titulo, claves]) => (
          <div key={titulo || 'carga'}>
            {titulo && <h3>{titulo}</h3>}
            <div className="indicadores">
              {claves.map((clave) => (
                <div className={`tarjeta indicador ${ASPECTO[clave][1] ?? ''}`} key={clave}>
                  <span className="indicador-icono">
                    <Icono nombre={ASPECTO[clave][0]} />
                  </span>
                  <span className="valor">
                    <Contador
                      valor={Number(indicadores[clave] ?? 0)}
                      formato={clave === 'ingresos_periodo' ? comoDinero : comoEntero}
                    />
                  </span>
                  <span className="etiqueta">{etiquetas.get(clave)}</span>
                </div>
              ))}
            </div>
          </div>
        ))}

      {esEntrenador && (
        <p className="ayuda">
          Su panel muestra únicamente cifras de su carga: no incluye
          información financiera.
        </p>
      )}
    </section>
  );
}
