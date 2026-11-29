# Sistema de Gestión de Acceso y Control Financiero para Gimnasio

Sistema con reconocimiento facial.

- **Sprint 1**: autenticación con JWT, roles y gestión de clientes.
- **Sprint 2**: tipos de membresía, membresías (asignar, renovar, estados),
  pagos y adeudos, información facial (descriptores de 128 dimensiones),
  control de acceso por rostro con registro de intentos y auditoría.
- **Sprint 3**: perfiles de entrenador, asignaciones cliente–entrenador,
  rutinas con ejercicios, objetivos y progresos de entrenamiento, consultas
  propias del cliente y dashboard por rol.
- **Sprint 4**: reportes financieros y de accesos para administración,
  alertas de membresías próximas a vencer y preparación para despliegue.
- **Sprint 5**: aviso de privacidad versionado y consentimiento verificable
  para clientes, datos biométricos y personal, con revocación y eliminación
  del rostro.

## Estructura

```
gymaccess/
├── frontend/    React + JavaScript (Vite)
├── backend/     Node + Express + JavaScript (ES Modules)
├── database/    migraciones y seeds SQL (MySQL local, InnoDB, utf8mb4)
└── specs/       especificaciones por sprint (Spec Kit)
```

## Requisitos

- Node.js 20 o 22 en local; producción usa **Node.js 22** (`engines`)
- MySQL 8.0.16 o posterior (InnoDB, utf8mb4). La migración 005 no está
  pensada para MariaDB
- Webcam para la captura facial en el navegador (solo en `localhost` o HTTPS)

## Puesta en marcha

1. **Base de datos** (desde `database/`):

   ```bash
   mysql -u root -p -e "CREATE DATABASE gymaccess CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
   mysql -u root -p gymaccess < migrations/001_initial.sql
   mysql -u root -p gymaccess < migrations/002_sprint2.sql
   mysql -u root -p gymaccess < migrations/003_sprint3.sql
   mysql -u root -p gymaccess < migrations/004_sprint4.sql
   mysql -u root -p gymaccess < migrations/005_sprint5.sql
   mysql -u root -p gymaccess < seeds/001_admin_inicial.sql
   mysql -u root -p gymaccess < seeds/002_tipos_membresia.sql
   ```

2. **Backend** (desde `backend/`):

   ```bash
   cp .env.example .env   # completar credenciales MySQL y JWT_SECRET
   npm install
   npm run db:seed-admin # alternativa al seed SQL (lee variables de entorno)
   npm run dev            # http://localhost:4000
   ```

3. **Frontend** (desde `frontend/`):

   ```bash
   npm install
   npm run dev            # http://localhost:5173
   ```

Cuenta inicial **solo para desarrollo local**: `admin@gimnasio.test` /
`Admin1234`. En producción está prohibida: no aplique
`seeds/001_admin_inicial.sql` y cree la cuenta con `npm run db:seed-admin` y
credenciales propias.

Tras 5 inicios de sesión fallidos seguidos, la cuenta se bloquea 10 minutos; al
vencer, el conteo vuelve a cero.

Los pesos de face-api.js para la captura facial están en
`frontend/public/modelos/` y el umbral de coincidencia facial se ajusta con
`FACIAL_UMBRAL_COINCIDENCIA` en `backend/.env` (defecto `0.6`, R-16).

## Módulos del Sprint 2

| Módulo | Backend | Frontend |
|---|---|---|
| Tipos de membresía | `tipos-membresia.*` (model/service/controller/routes/validators) | `TiposMembresiaPage.jsx` |
| Membresías, renovación y estados | `membresia.*` | `MembresiasPage.jsx` |
| Pagos (método único `efectivo`) y adeudos | `pago.*`, `adeudo.routes.js` | `PagosPage.jsx` |
| Información facial (registro/reemplazo/baja) | `rostro.*`, `utils/descriptor.js` | `RegistrarRostroPage.jsx`, `useCara.js` |
| Control de acceso (identificar → vigencia → registro) | `acceso.*`, `services/matching.service.js` | `AccesoPage.jsx` |
| Historial de accesos y consultas propias | `acceso.*` | `AccesosPage.jsx`, `MiInformacionPage.jsx` |
| Auditoría (solo administrador) | `auditoria.*` | vista `AuditoriaPage` |
| Membresía propia del cliente (solo lectura) | `cliente.service` (`/mio/membresia`) | `MiMembresiaPage.jsx` |

## Módulos del Sprint 3

| Módulo | Backend | Frontend |
|---|---|---|
| Perfiles de entrenador (alta, edición y baja lógica) | `entrenador.*` | `EntrenadoresPage.jsx` |
| Personal con carga y carga propia del entrenador (`/mio/clientes`) | `entrenador.*` | `EntrenadoresPage.jsx` (vista "Mi carga") |
| Asignaciones cliente–entrenador (la reasignación cierra la anterior) | `asignacion.*` | `AsignacionesPage.jsx` |
| Rutinas con ejercicios (una sola activa por cliente) | `rutina.*` | `RutinasPage.jsx` |
| Objetivos y progresos de entrenamiento | `objetivo.*`, `progreso.*` | `SeguimientoPage.jsx` |
| Consultas propias del cliente: rutina activa y evolución | `cliente.service` (`/mio/rutina`, `/mio/progreso`) | `MiRutinaPage.jsx` |
| Dashboard por rol (14 indicadores del admin / 5 del entrenador) | `dashboard.*`, vista `estadisticas_dashboard` | `DashboardPage.jsx` |

## Módulos del Sprint 4

| Módulo | Backend | Frontend |
|---|---|---|
| Reporte financiero, exclusivo del administrador | `reportes.*` | `ReportesPage.jsx` |
| Reporte de accesos y horas pico, exclusivo del administrador | `reportes.*` | `ReportesPage.jsx` |
| Alertas de membresías activas por vencer en cinco días o menos | `alerta.*` | `AlertasVencimiento.jsx`, dashboard y membresías |
| Exportación local a PDF y CSV compatible con Excel | — | `services/exportacion.js` |

Los reportes requieren un rango de fechas. El total financiero suma únicamente
pagos confirmados; las alertas incluyen el día de vencimiento y se muestran a
administradores y recepcionistas. La exportación se genera en el navegador y no
crea archivos temporales en el servidor.

## Módulos del Sprint 5

| Módulo | Backend | Frontend |
|---|---|---|
| Aviso de privacidad público y versionado | `privacidad.*`, `aviso.service.js`, `privacidad/avisos/` | `AvisoPrivacidadPage.jsx`, `PiePagina.jsx` |
| Consentimiento en el alta de clientes | `cliente.service`, `consentimiento.*` | `ClienteFormPage.jsx`, `CasillaConsentimiento.jsx` |
| Consentimiento biométrico y filtro del cotejo facial | `rostro.service`, `rostro.model` | `RegistrarRostroPage.jsx` |
| Aceptación del personal | `middlewares/consentimiento.js` | `AceptarAvisoPage.jsx`, `AuthContext.jsx` |
| Ficha, revocación e historial | `consentimiento.*` | `FichaClientePage.jsx` |

## Aviso de privacidad y consentimiento

### Antes de desplegar el Sprint 5

1. Haga un respaldo de la base de datos.
2. Aplique `database/migrations/005_sprint5.sql` **antes** de desplegar el
   código. Sin la tabla `consentimientos`, el personal no puede usar el
   sistema.

### Qué cambia al ponerlo en marcha

- Todo el personal (administrador, recepcionista y entrenador, incluida la
  cuenta inicial) debe aceptar el aviso en su siguiente uso. Hasta entonces el
  servidor responde `403 AVISO_NO_ACEPTADO` en todos los módulos.
- Los rostros registrados antes del sprint **no identifican** hasta que cada
  cliente acepte el consentimiento biométrico en la pantalla de registro facial
  (no es necesario capturar de nuevo). El intento queda registrado como rostro
  no identificado.
- Los clientes existentes muestran ambos consentimientos como pendientes en su
  ficha.
- Las altas por API exigen `consentimiento: { acepta: true, version_aviso }`.
- La casilla de un cliente la marca el propio cliente en el equipo del
  gimnasio; queda registrado quién lo atendió.

### Publicar una versión nueva del aviso

Una versión publicada **no se edita**.

1. Cree `backend/src/privacidad/avisos/aviso-v<N>.json` con el número siguiente.
2. Registre su huella en `HUELLAS` de `backend/tests/unit/aviso.test.js` (la
   prueba muestra el valor esperado frente al obtenido).
3. Ejecute `npm test` y vuelva a desplegar.

Tras publicarla, cada usuario del personal debe aceptarla antes de volver a
operar, también el control de acceso. Los clientes con consentimiento de una
versión anterior aparecen como desactualizados: se les sigue identificando y
deben aceptar la nueva para reemplazar su rostro. Los consentimientos previos
se conservan.

Si el aviso no puede cargarse, el personal tampoco puede usar los módulos; en
producción el backend no arranca en ese caso.

### Responsable del tratamiento

`PRIVACIDAD_RESPONSABLE_NOMBRE` y `PRIVACIDAD_RESPONSABLE_DOMICILIO` en
`backend/.env` son opcionales. Cada una que falte se muestra como un marcador
ficticio. Cambiarlas no crea una versión nueva del aviso.

El texto del aviso es una propuesta académica y debe revisarlo el responsable
del proyecto.

### Consultas

- La ficha del cliente (`/clients/:id`) muestra estados e historial.
- La auditoría se consulta por API:
  `GET /api/auditoria?modulo=consentimientos` (100 registros por defecto;
  admite `limite`).

## Pruebas

```bash
cd backend  && npm test   # contratos + integración (Vitest + Supertest)
cd frontend && npm test   # componentes (Vitest + React Testing Library)
cd frontend && npm run build
```

Las pruebas automáticas usan dobles de los modelos: el SQL y las restricciones
de `consentimientos` se validan contra MySQL con
`specs/005-sprint5-privacidad-consentimiento/quickstart.md`.

> Los scripts `verificar-quickstart*.mjs` corresponden a sus sprints. Crean
> clientes y usan cuentas sin consentimiento, por lo que **fallan** contra una
> base con la migración 005.

Verificación de extremo a extremo de los quickstarts (contra una base de datos
temporal `gymaccess_quickstart`, nunca la real):

```bash
cd backend && node scripts/verificar-quickstart.mjs         # Sprint 2: 34 escenarios
cd backend && node scripts/verificar-quickstart-sprint3.mjs # Sprint 3: 36 escenarios
```

## Compilación y despliegue

Producción: frontend en **Vercel**, backend y MySQL en **Railway**. La guía
completa está en [`../docs/despliegue.md`](../docs/despliegue.md).

| Comando (desde `backend/`) | Función |
|---|---|
| `npm run db:migrate-production` | Migraciones 001–005 y tipos de membresía sobre una base vacía |
| `npm run db:seed-admin` | Cuenta administradora (en producción exige credenciales propias) |
| `npm run deploy:verify -- --api <url> --web <url>` | Comprobaciones externas tras desplegar |
| `npm run db:backup -- --out <carpeta>` | Respaldo con manifiesto, fuera del repositorio |
| `npm run db:restore -- --file <respaldo.sql>` | Restauración con depuración de rostros revocados |
| `npm run perf:access` | Rendimiento del acceso facial en una base local `*_perf` |

Compilación e inicio: `npm start` en `backend/`; `npm run build` en
`frontend/` (salida en `dist/`). Al compilar en Vercel, `VITE_API_URL` es
obligatoria y debe ser `https`.

En producción (`NODE_ENV=production`) el backend no inicia si falta
`DB_NOMBRE`, `DB_USUARIO`, `DB_CONTRASENA`, `JWT_SECRET`, `CORS_ORIGEN` o `TZ`,
si el secreto tiene menos de 32 caracteres, si el origen no es una sola
dirección `https` o si la zona horaria no es `America/Mexico_City`. En
desarrollo usa valores predeterminados y lo advierte.

> En Windows, ejecute los comandos de producción desde **PowerShell**: Git Bash
> no entrega la variable `TZ` a Node.

## Roles y permisos

La autoridad de permisos es el servidor (`MATRIZ_PERMISOS` en
`backend/src/middlewares/authorization.js`); la interfaz solo oculta lo que
no le corresponde al rol.

| Función | administrador | recepcionista | entrenador | cliente |
|---|:-:|:-:|:-:|:-:|
| Login / propia sesión | ✅ | ✅ | ✅ | ✅ |
| Gestión de usuarios | ✅ | ✅ | ❌ | ❌ |
| Clientes: alta/edición/consulta completa | ✅ | ✅ | ❌ | ❌ |
| Clientes: consulta (solo nombre y contacto) | — | — | ✅ | ❌ |
| Cliente: propia ficha, pagos, adeudos y accesos | — | — | — | ✅ |
| Tipos de membresía: alta/edición | ✅ | ❌ | ❌ | ❌ |
| Tipos de membresía: consulta | ✅ | ✅ | ❌ | ❌ |
| Membresías: asignar, consultar y renovar | ✅ | ✅ | consulta ✅ | ❌ |
| Membresías: cambiar estado | ✅ | ❌ | ❌ | ❌ |
| Pagos: registrar y consultar | ✅ | ✅ | ❌ | ❌ |
| Adeudos: control financiero | ✅ | ❌ | ❌ | ❌ |
| Rostros: registrar y consultar | ✅ | ✅ | ❌ | ❌ |
| Intento de acceso (terminal) | ✅ | ✅ | ❌ | ❌ |
| Registro de accesos (historial) | ✅ | ✅ | ✅ | solo lo propio |
| Entrenadores: alta y edición | ✅ | ❌ | ❌ | ❌ |
| Entrenadores: consulta del personal y su carga | ✅ | ✅ | ✅ (solo la propia) | ❌ |
| Asignaciones cliente–entrenador (crear/cerrar) | ✅ | ✅ | ❌ | ❌ |
| Rutinas: crear y editar | ✅ | ❌ | ✅ (solo su carga) | ❌ |
| Rutinas: consulta | ✅ | ✅ (solo lectura) | ✅ (solo su carga) | ❌ |
| Objetivos y progresos (crear, editar, consultar) | ✅ | ❌ | ✅ (solo su carga) | ❌ |
| Cliente: propia rutina y evolución | — | — | — | ✅ (solo lectura) |
| Dashboard completo | ✅ | ❌ | ❌ | ❌ |
| Dashboard de la propia carga | ❌ | ❌ | ✅ | ❌ |
| Reportes financieros y consolidados de accesos | ✅ | ❌ | ❌ | ❌ |
| Alertas de membresías por vencer | ✅ | ✅ | ❌ | ❌ |
| Auditoría | ✅ | ❌ | ❌ | ❌ |
| Aviso de privacidad (público, sin sesión) | ✅ | ✅ | ✅ | ✅ |
| Aceptar el aviso para usar los módulos | obligatorio | obligatorio | obligatorio | no se exige |
| Consentimientos de un cliente: estado actual y registro | ✅ | ✅ | ❌ | ❌ |
| Consentimientos: historial | ✅ | ❌ | ❌ | ❌ |
| Revocar el consentimiento biométrico | ✅ | ❌ | ❌ | ❌ |

Reglas de negocio clave visibles en el sistema:

- El intento de acceso identifica el rostro **antes** de validar la
  membresía; la coincidencia facial sola nunca autoriza (FR-012/FR-013).
- Todo intento queda registrado con su motivo cerrado (FR-015, R-23).
- Nunca se exponen descriptores biométricos en ninguna respuesta (FR-017).
- Renovar bloquea mientras exista adeudo pendiente (FR-023).
- Suspender conserva la fecha de vencimiento; reactivar no la modifica (R-21).
- La baja de un cliente elimina físicamente su rostro (FR-022); no existen
  operaciones DELETE en la API (historial inmutable, FR-008).
- La revocación del consentimiento biométrico también elimina el rostro, sin
  tocar pagos, membresías ni accesos (RN-S5-05). Los consentimientos son un
  registro de solo inserción.
- Ningún cliente se crea sin consentimiento de datos personales y ningún rostro
  se guarda ni se coteja sin consentimiento biométrico (RN-S5-01, RN-S5-02).
- Solo se puede revocar el consentimiento biométrico; las solicitudes sobre
  datos personales se atienden fuera del sistema.
- Cada cliente tiene como máximo **una asignación de entrenador vigente**:
  la reasignación cierra la anterior con su `fecha_fin` y conserva el
  historial (FR-005, SC-008).
- Cada cliente tiene **una sola rutina activa**: al crear o activar otra,
  la anterior pasa a `archivada` en la misma transacción (clarify Q3).
- El entrenador solo opera sobre su carga y **jamás recibe cifras
  financieras** (Principio VI): su lista y su panel muestran estados, fechas
  e indicadores, sin importes, ingresos ni pagos.
- El dashboard es del administrador (14 indicadores agregados por periodo,
  sin nombres de clientes) y el entrenador solo ve su panel reducido de 5
  indicadores de su carga (FR-016 a FR-019).
- El cliente solo consulta lo propio en modo solo lectura: su ficha, su
  rutina activa y su evolución (clarify Q4, FR-014/FR-015).

## Documentación del proyecto

- Especificaciones por sprint bajo `specs/001-sprint1-auth-clientes/`,
  `specs/002-sprint2-membresias-pagos-acceso-facial/` y
  `specs/003-entrenadores-rutinas-dashboard/` (spec, plan, contratos API,
  modelo de datos, tareas, checklists y quickstart con resultados).
- Sprint 5: `specs/005-sprint5-privacidad-consentimiento/` (su quickstart está
  pendiente de ejecución manual).
- Reglas del proyecto: `../docs/reglas.md`.
