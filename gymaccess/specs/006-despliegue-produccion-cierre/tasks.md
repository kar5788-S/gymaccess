---
description: "Lista de tareas del Sprint 6: despliegue en producción y cierre"
---

# Tareas: Despliegue en producción y cierre del proyecto

**Entrada**: documentos de diseño de `gymaccess/specs/006-despliegue-produccion-cierre/`

**Prerrequisitos**: `plan.md`, `spec.md`, `research.md`, `data-model.md`, `contracts/` y `quickstart.md`

**Pruebas**: se incluyen para el código que cambia (constitución, Principio X, y FR-022). Se escriben antes de implementar y primero deben fallar. Los nombres y mensajes van en español.

**Fecha límite**: 2026-11-30

## Estado de la implementación (2026-11-29)

- 36 tareas completadas; los cambios están **sin commit**. Guía para las restantes: `docs/guia-tareas-manuales.md`.
- **T018 y T027**: pruebas y compilación correctas; falta el commit (no autorizado en esta sesión).
- **T056**: guía redactada en `docs/despliegue.md`; falta confirmarla con el despliegue real y completar plan y costo.
- **T061**: informe redactado; el dictamen espera la matriz en producción (T043). **T055**: plantilla creada en `docs/entrega.md`.
- **T039**: se midió en una instancia temporal de MySQL con la base `gym_perf` (no `gymaccess_perf`).
- **T044 a T047**: los scripts se probaron contra la instancia temporal; esto no sustituye CP-33 ni CP-34.
- Módulos no previstos en el plan: `backend/src/utils/registro-errores.js`, `backend/scripts/lib/mysql-cli.js` y `frontend/src/config/validar-url-api.js`.
- El intento de acceso medido es `POST /api/accesos/intento`.

## Formato: `[ID] [P?] [Story] Descripción`

- **[P]**: puede hacerse en paralelo (archivos distintos y sin dependencias pendientes).
- **[US1]…[US7]**: historia de usuario de `spec.md`.
- Las rutas son relativas a la raíz del repositorio (`C:\gymaccess-proyect`).
- **(manual)**: requiere a la persona responsable (cuentas, secretos, cámara, video, Notion, Jira o una acción externa que debe confirmarse). Un agente puede guiar, pero no marcarla sin evidencia.
- Nunca escribir secretos, contraseñas ni datos personales reales en archivos del repositorio.

---

## Fase 1: Preparación

**Propósito**: conocer el punto de partida y dejar listo lo compartido.

- [X] T001 Ejecutar `npm test` en `gymaccess/backend` y en `gymaccess/frontend`, y `npm run build` en el frontend, antes de cambiar código; anotar fecha, commit y totales en `docs/pruebas/evidencias/linea-base.md`. Si algo falla, corregirlo antes de continuar
- [X] T002 Añadir `"engines": { "node": "22.x" }` en `gymaccess/backend/package.json` y `gymaccess/frontend/package.json`, y en el del backend los scripts `db:migrate-production` (`node scripts/migrate-production.mjs`), `db:backup` (`node scripts/backup-db.mjs`), `db:restore` (`node scripts/restore-db.mjs`), `deploy:verify` (`node scripts/verify-deployment.mjs`) y `perf:access` (`node scripts/measure-access.mjs`); actualizar ambos `package-lock.json` con `npm install --package-lock-only` (R-55)
- [ ] T003 [P] (manual) Crear o revisar las cuentas de Vercel y Railway; anotar en `docs/despliegue.md` el plan, el crédito disponible, la fecha de inicio de la prueba y si la cuenta permite el proxy TCP (si no lo permite, contratar Hobby) (R-56)

---

## Fase 2: Fundamentos

No hay tareas bloqueantes adicionales: no hay tablas, migraciones ni dependencias nuevas. Con la Fase 1 terminada comienzan las historias.

La historia 2 se ejecuta antes que la 1, aunque ambas son P1, porque el sistema no debe publicarse sin la configuración segura.

---

## Fase 3: Historia de usuario 2 - Configuración de producción segura (Prioridad: P1) 🎯 MVP

**Objetivo**: que el backend no pueda funcionar en producción con valores de desarrollo ni exponer datos.

**Prueba independiente**: arrancar sin cada variable obligatoria, pedir desde un origen ajeno, provocar errores, intentar crear la cuenta con `Admin1234` y fallar cinco veces el inicio de sesión.

### Validación del entorno

- [X] T004 [P] [US2] Actualizar `gymaccess/backend/tests/unit/entorno.test.js`: en producción faltan `CORS_ORIGEN` y `TZ`; se rechazan `JWT_SECRET` de menos de 32 caracteres o igual a `dev-secret-no-usar-en-produccion`, `CORS_ORIGEN` sin `https://`, con barra final o ruta, y `TZ` distinta de `America/Mexico_City`; los mensajes nombran la variable y nunca su valor; el caso de producción válido usa valores que cumplan las reglas
- [X] T005 [US2] Implementar esas reglas en `gymaccess/backend/src/config/entorno.js`: obligatorias en producción `DB_NOMBRE`, `DB_USUARIO`, `DB_CONTRASENA`, `JWT_SECRET`, `CORS_ORIGEN` y `TZ`, conservando el retorno `{ modo, faltantes }` y la advertencia en desarrollo (FR-008, FR-009, FR-036; depende de T004)

### Origen permitido

- [X] T006 [P] [US2] Crear `gymaccess/backend/tests/contract/cors.test.js` (con `vi.resetModules` e importación dinámica de `app.js`): con `CORS_ORIGEN` definido, `Access-Control-Allow-Origin` es ese valor también cuando la solicitud llega de `http://localhost:5173` o de un origen ajeno; en desarrollo sin la variable es `http://localhost:5173`; en producción sin la variable no se envía la cabecera
- [X] T007 [US2] En `gymaccess/backend/src/app.js`, sustituir el origen fijo por `CORS_ORIGEN`, con `http://localhost:5173` solo fuera de producción, conservando `credentials: true` (FR-010, R-57; depende de T006)

### Zona horaria

- [X] T008 [P] [US2] Crear `gymaccess/backend/tests/unit/zona-horaria.test.js` para una función exportada `formatearDesfase(minutos)` que recibe el valor de `getTimezoneOffset()` y devuelve `-06:00` para 360, `+00:00` para 0 y `+05:30` para -330
- [X] T009 [US2] En `gymaccess/backend/src/config/db.js`, implementar `formatearDesfase` y fijar en cada conexión nueva del pool (`pool.on('connection', ...)`) `SET time_zone = ?` con el desfase del proceso, para que `CURRENT_DATE`, `CURDATE()` y `CURRENT_TIMESTAMP` coincidan con `new Date()` (FR-036, R-60; depende de T008)

### Credenciales iniciales

- [X] T010 [P] [US2] Crear `gymaccess/backend/tests/unit/credenciales-admin.test.js`: cuando `NODE_ENV=production` o `DB_HOST` no es `localhost`, `127.0.0.1` ni `::1`, se exigen `ADMIN_EMAIL` y `ADMIN_CONTRASENA` de al menos 12 caracteres, que cumpla `POLITICA_CONTRASENA` y distinta de `Admin1234`; en local de desarrollo se mantienen los valores predeterminados
- [X] T011 [US2] Crear `gymaccess/backend/scripts/lib/credenciales-admin.js` con esa validación (importando `POLITICA_CONTRASENA` de `src/validators/usuario.validators.js`) y usarla en `gymaccess/backend/scripts/seed-admin.js` antes de consultar la base; ante un rechazo, mensaje en español, sin imprimir la contraseña, y código de salida distinto de 0 (FR-011, FR-012, R-61; depende de T010)
- [X] T012 [P] [US2] Añadir al comentario de `gymaccess/database/seeds/001_admin_inicial.sql` la advertencia de que es solo para desarrollo y nunca se aplica en producción, sin cambiar la sentencia SQL

### Errores y registros

- [X] T013 [P] [US2] Crear `gymaccess/backend/tests/unit/error-handler.test.js`: un error con `type = 'entity.parse.failed'` responde 400 `VALIDACION` «El contenido de la solicitud no es válido.»; un error interno responde 500 genérico; lo escrito en `console.error` no contiene `body`, `sql`, `sqlMessage`, contraseñas, tokens ni descriptores incluidos en el error de prueba
- [X] T014 [US2] En `gymaccess/backend/src/middlewares/error-handler.js`, responder 400 al JSON mal formado y registrar solo `name`, `code`, `errno`, `sqlState` y las líneas `at …` de la pila (incluir `message` solo si el error no tiene `sql`, `sqlMessage` ni `body`); en `gymaccess/backend/src/services/auditoria.service.js`, registrar `error.code` en lugar del mensaje de la base (FR-013, FR-016, R-62; depende de T013)

### Bloqueo de inicio de sesión

- [X] T015 [P] [US2] Actualizar `gymaccess/backend/tests/contract/auth.test.js` y `gymaccess/backend/tests/integration/login.test.js` según esta tabla: quinto fallo consecutivo → bloqueada 10 minutos (423); intento durante el bloqueo → 423 aun con la contraseña correcta; bloqueo vencido con contraseña incorrecta → 401 y `intentos_fallidos = 1`; bloqueo vencido con contraseña correcta → 200 y contador en 0
- [X] T016 [US2] En `gymaccess/backend/src/services/auth.service.js`, cambiar `MINUTOS_BLOQUEO` a 10 y tratar el contador como 0 cuando `bloqueado_hasta` ya venció, sin cambiar códigos ni mensajes ni tablas (FR-034, R-63; depende de T015)

### Cierre de la historia

- [X] T017 [P] [US2] Documentar `CORS_ORIGEN`, `TZ` y las reglas de producción, sin valores secretos, en `gymaccess/backend/.env.example` y `gymaccess/.env.example` (FR-014)
- [ ] T018 [US2] Ejecutar `npm test` en `gymaccess/backend` sin fallos y hacer commit en `gymaccess/` de los cambios de las tareas T002 y T004 a T017 con Conventional Commits en español (por ejemplo `feat(config): endurecer la configuración de producción`)

**Punto de control**: el código no admite configuración insegura en producción.

---

## Fase 4: Historia de usuario 1 - Sistema publicado con HTTPS y base de datos lista (Prioridad: P1) 🎯 MVP

**Objetivo**: GymAccess accesible en una dirección pública, con base de datos creada desde las migraciones.

**Prueba independiente**: desde un equipo externo, abrir la dirección, iniciar sesión, registrar un dato, recargar y activar la cámara.

### Código para publicar

- [X] T019 [P] [US1] Crear `gymaccess/backend/tests/contract/health.test.js` (doble de `consultar`): `GET /api/health` sin autenticación responde 200 `{ exito: true, datos: { modo, baseDatos: 'ok' }, mensaje: 'Servicio disponible.' }`, con `modo` igual a `produccion` o `desarrollo`; si la consulta falla responde 503 `SERVICIO_NO_DISPONIBLE` sin detalles
- [X] T020 [US1] Añadir `SERVICIO_NO_DISPONIBLE` en `gymaccess/backend/src/utils/errors.js`, crear `gymaccess/backend/src/controllers/health.controller.js` (consulta `SELECT 1`) y `gymaccess/backend/src/routes/health.routes.js`, y montar `/api/health` en `gymaccess/backend/src/app.js` según `contracts/api.md` (R-59; depende de T007 y T019)
- [X] T021 [P] [US1] Crear `gymaccess/backend/scripts/migrate-production.mjs`: usa las variables `DB_*`, conexión con `multipleStatements`, se detiene si la base ya tiene tablas, aplica en orden `database/migrations/001_initial.sql` a `005_sprint5.sql` y luego `database/seeds/002_tipos_membresia.sql`, nunca `001_admin_inicial.sql`; indica en español el archivo que falla, lista las tablas creadas al terminar y sale con código distinto de 0 ante errores (FR-005, R-61)
- [X] T022 [P] [US1] Crear `gymaccess/frontend/vercel.json` con `rewrites` de `/(.*)` a `/index.html` para recargar cualquier pantalla (FR-003, R-65)
- [X] T023 [P] [US1] Crear `gymaccess/frontend/src/config/validar-url-api.test.js` y `gymaccess/frontend/src/config/validar-url-api.js`: con compilación en Vercel (`process.env.VERCEL`) la función rechaza `VITE_API_URL` ausente, sin `https://`, con barra final o que apunte a `localhost` o `127.0.0.1`; fuera de Vercel no restringe. Invocarla desde `gymaccess/frontend/vite.config.js` usando `loadEnv` (FR-002)
- [X] T024 [P] [US1] Añadir a `gymaccess/frontend/src/services/http.test.js` un caso: si `fetch` rechaza, `apiFetch` lanza un error con mensaje «No se pudo comunicar con el servidor. Intente de nuevo.» y `codigo = 'SIN_CONEXION'`
- [X] T025 [US1] En `gymaccess/frontend/src/services/http.js`, capturar el fallo de red como pide T024 y usar `http://localhost:4000` por defecto solo cuando `import.meta.env.DEV` (depende de T024)
- [X] T026 [P] [US1] Crear `gymaccess/backend/scripts/verify-deployment.mjs` con `--api` y `--web`, usando `fetch` de Node, con las 8 comprobaciones de la sección «deploy:verify» de `contracts/operations.md`; imprime «aprobado» o «no aprobado» por comprobación y sale con código distinto de 0 si alguna falla (FR-007)
- [ ] T027 [US1] Ejecutar `npm test` en `gymaccess/backend` y `gymaccess/frontend` y `npm run build` sin fallos; hacer commit (por ejemplo `feat(deploy): preparar la publicación en Vercel y Railway`) (depende de T019 a T026)

### Publicación (en este orden)

- [ ] T028 [US1] (manual) Con confirmación de la persona responsable, fusionar `feature/sprint-6-despliegue` en `main` y subir a GitHub; anotar el commit publicado en `docs/despliegue.md` (depende de T018 y T027)
- [ ] T029 [US1] (manual) En Railway, crear el proyecto y el servicio MySQL fijando la imagen `mysql:8.4` antes de cargar datos y activar el proxy TCP; anotar la versión en `docs/despliegue.md` (depende de T003)
- [ ] T030 [US1] (manual) Con `DB_*` apuntando al proxy solo en la terminal, ejecutar `npm run db:migrate-production` y comprobar tablas, vista `estadisticas_dashboard`, índices del Sprint 4 y restricciones de `consentimientos`; guardar la salida sin secretos en `docs/pruebas/evidencias/` (CP-04; depende de T021 y T029)
- [ ] T031 [US1] (manual) Ejecutar `npm run db:seed-admin` contra producción con correo y contraseña propios y `TZ=America/Mexico_City`, sin guardarlos en `gymaccess/backend/.env` versionado (depende de T011 y T030)
- [ ] T032 [US1] (manual) Crear en Railway el servicio del backend con raíz `gymaccess/backend`, inicio `npm start`, healthcheck `/api/health`, las variables de `contracts/operations.md` (conexión por la red privada, `CORS_ORIGEN` con la dirección reservada para Vercel) y generar su dominio; anotar la URL en `docs/despliegue.md` (depende de T028 y T031)
- [ ] T033 [US1] (manual) Crear en Vercel el proyecto con raíz `gymaccess/frontend`, rama de producción `main` y `VITE_API_URL` con la URL del backend; publicar y anotar la URL en `docs/despliegue.md` (depende de T032)
- [ ] T034 [US1] (manual) Confirmar que `CORS_ORIGEN` es la dirección de producción de Vercel (sin barra final), volver a desplegar si cambió y desactivar el proxy TCP; anotarlo en `docs/despliegue.md` (FR-006; depende de T033)
- [ ] T035 [US1] (manual) Ejecutar `npm run deploy:verify -- --api <url> --web <url>` desde `gymaccess/backend` y comprobar a mano la cámara y el registro de auditoría; guardar el resultado en `docs/pruebas/evidencias/` (depende de T026 y T034)

**Punto de control**: sistema en línea y verificado. Primer incremento entregable.

---

## Fase 5: Historia de usuario 3 - Matriz de pruebas y evidencia (Prioridad: P1)

**Objetivo**: demostrar con evidencia qué funciona y qué no.

**Prueba independiente**: cada caso de la matriz tiene estado, evidencia, fecha y responsable y puede repetirse siguiendo sus pasos.

- [X] T036 [P] [US3] Crear `docs/pruebas/matriz-pruebas.md` con los 36 casos de `contracts/test-matrix.md` y las columnas: ID, historia o requisito, precondiciones, pasos, resultado esperado, resultado obtenido, estado (`no ejecutado`, `aprobado`, `no aprobado`), evidencia, severidad (`crítica`, `mayor`, `menor`), acción, fecha y responsable; todos inician en `no ejecutado`. Añadir un anexo con los escenarios de los quickstarts de los Sprints 1 (14), 4 (34) y 5 (34), cada uno con el `CP` que lo cubre por completo o `no ejecutado` con motivo (FR-017 a FR-019)
- [X] T037 [P] [US3] Crear `gymaccess/backend/scripts/measure-access.mjs`: se niega a ejecutarse si `DB_HOST` no es local o `DB_NOMBRE` no termina en `_perf`; genera unos 500 clientes ficticios activos con consentimientos, membresía vigente y descriptor aleatorio de 128 valores, envía 200 intentos autenticados a `POST /api/accesos` del backend local e informa p50, p95, máximo y equipo usado (SC-006, R-66)
- [X] T038 [US3] Ejecutar y registrar CP-36 (suites), CP-05 (arranque sin variables y con secreto débil) y CP-09 (`git ls-files` y `git log --all -p` sin `.env`, secretos ni respaldos; si hay un secreto real, reemplazarlo) en `docs/pruebas/matriz-pruebas.md` (depende de T027 y T036)
- [X] T039 [US3] Crear una base local `gymaccess_perf` con las migraciones, ejecutar `npm run perf:access` y registrar CP-35 con la cifra en `docs/pruebas/matriz-pruebas.md`. Si p95 ≥ 200 ms, intentar corregir la consulta `listarConDescriptor` de `gymaccess/backend/src/models/rostro.model.js` y repetir; si no se logra, dejar `no aprobado`, anotar deuda técnica y continuar (depende de T036 y T037)
- [ ] T040 [US3] (manual) Desde la aplicación desplegada, crear las cuentas de demostración de recepcionista, entrenador y cliente (vinculada a una ficha) con contraseñas distintas de 12 caracteres o más, aceptar el aviso con el personal y cargar solo datos ficticios; registrar los roles creados, sin contraseñas, en `docs/despliegue.md` (FR-012, FR-031; depende de T035)
- [ ] T041 [US3] (manual) Ejecutar CP-01 a CP-04, CP-06 a CP-08 y CP-10 a CP-15 y registrar resultados y evidencias en `docs/pruebas/matriz-pruebas.md`; para CP-11 usar una cuenta de prueba, no la del profesor (depende de T040)
- [ ] T042 [US3] (manual) Ejecutar el flujo principal y CP-16 a CP-32, usando solo rostros de integrantes del equipo con consentimiento; registrar resultados y evidencias sin datos reales ni credenciales en `docs/pruebas/matriz-pruebas.md` (depende de T040)
- [ ] T043 [US3] Corregir todo fallo crítico en `gymaccess/` con su prueba, volver a publicar desde `main`, repetir el caso y anotar la acción en `docs/pruebas/matriz-pruebas.md`; los fallos no críticos sin corregir pasan a deuda técnica (FR-021; depende de T038, T041 y T042)

**Punto de control**: ningún caso crítico en `no aprobado` (CP-33 y CP-34 se completan en la historia 4).

---

## Fase 6: Historia de usuario 4 - Respaldos y restauración (Prioridad: P2)

**Objetivo**: respaldar producción y demostrar que se puede restaurar.

**Prueba independiente**: generar un respaldo, restaurarlo en una base local vacía y comparar conteos por tabla.

- [X] T044 [P] [US4] Crear `gymaccess/backend/tests/unit/respaldo.test.js` para las funciones de `scripts/lib/respaldo.js`: rechaza carpetas de salida dentro del repositorio; elimina `DEFINER=...` solo en líneas de definición (no en datos); compara conteos del manifiesto e indica las tablas que difieren; calcula qué rostros restaurados deben eliminarse (clientes que existían antes de restaurar y no tenían rostro)
- [X] T045 [US4] Implementar `gymaccess/backend/scripts/lib/respaldo.js` (depende de T044)
- [X] T046 [US4] Crear `gymaccess/backend/scripts/backup-db.mjs` con `--out`: ejecuta `mysqldump` (desde `MYSQL_BIN_DIR` si está definida) con `--single-transaction --hex-blob --no-tablespaces --set-gtid-purged=OFF --routines --triggers`, contraseña mediante `MYSQL_PWD` y nunca como argumento; escribe en un archivo temporal, lo renombra a `gymaccess-AAAAMMDD-HHMMSS.sql` solo si termina sin error y crea el manifiesto `.json` (fecha, base, versión del servidor y filas por tabla); un respaldo es válido solo si ambos existen (FR-024, R-64; depende de T045)
- [X] T047 [US4] Crear `gymaccess/backend/scripts/restore-db.mjs` con `--file`: se detiene si la base destino tiene datos y no se pasa `--overwrite`; en destino no local exige además `--confirm-review`; antes de sobrescribir guarda los eventos de revocación biométrica y los clientes sin rostro; restaura con `mysql`, compara conteos con el manifiesto, vuelve a insertar las revocaciones que falten, elimina los rostros que no deben reaparecer e informa lo aplicado; si la base estaba vacía, avisa de revisar a mano las revocaciones posteriores al respaldo (FR-027; depende de T045)
- [X] T048 [P] [US4] Añadir a `.gitignore` y `gymaccess/.gitignore` las reglas `respaldos/` y `gymaccess-*.sql` y comprobar con `git check-ignore` que las migraciones y seeds siguen versionados
- [ ] T049 [US4] (manual) Activar el proxy, sin actividad en el sistema ejecutar `npm run db:backup -- --out <carpeta-privada>`, provocar además un fallo (credencial errónea) para comprobar que no queda copia válida, desactivar el proxy y registrar CP-33 en `docs/pruebas/matriz-pruebas.md` (depende de T046 y T042)
- [ ] T050 [US4] (manual) Restaurar en una base local vacía midiendo el tiempo (menos de 30 minutos); después revocar un consentimiento biométrico en esa base, restaurar de nuevo con `--overwrite` y comprobar que el rostro no reaparece; registrar CP-34 en `docs/pruebas/matriz-pruebas.md` (SC-008; depende de T047 y T049)
- [ ] T051 [US4] (manual) Programar el respaldo diario hasta la exposición y anotar en `docs/despliegue.md` responsable, ubicación genérica con acceso restringido y comando (FR-025; depende de T049)

**Punto de control**: recuperación demostrada.

---

## Fase 7: Historia de usuario 5 - Paquete de entrega (Prioridad: P2)

**Objetivo**: reunir lo que recibe el profesor. El envío final es la tarea T064.

**Prueba independiente**: una persona ajena al despliegue entra y reproduce el flujo usando solo el paquete.

- [ ] T052 [US5] (manual) Grabar un video de hasta 5 minutos sobre el sistema desplegado con: registrar cliente con consentimiento, asignar membresía, registrar pago, registrar rostro, intento de acceso facial, consultar accesos, dashboard y reporte financiero exportado; sin mostrar contraseñas; anotar el enlace en `docs/entrega.md` (depende de T043)
- [ ] T053 [US5] (manual) Completar en Notion el sitio personalizado (logotipo, colores, íconos y portada de `docs/notion/portada_gymaccess.png`), la bitácora de calidad (vistas 4.1, 4.2 y 4.3 con el resumen de la matriz), la Fase 5 (entrega final, viabilidad y deuda técnica, lecciones aprendidas) y el presupuesto con plan y costo; anotar el enlace en `docs/entrega.md` (FR-023, FR-030, FR-033; depende de T043 y T061)
- [ ] T054 [US5] (manual) Actualizar en Jira GYM-42 y GYM-12 a GYM-16 según las 5 fases del PMI y el estado real (modo offline como trabajo futuro y riesgo aceptado; tareas con verificación parcial siguen abiertas) y enlazar la matriz; anotar el resumen en `docs/entrega.md` (FR-019, FR-033; depende de T043)
- [ ] T055 [US5] Completar `docs/entrega.md` con URL, enlaces a Notion, video, matriz y dictamen, roles disponibles e indicación de que las credenciales se envían por canal privado, sin escribirlas (FR-032; depende de T052 a T054)

---

## Fase 8: Historia de usuario 6 - Despliegue reproducible (Prioridad: P3)

**Objetivo**: repetir el despliegue siguiendo solo la documentación.

**Prueba independiente**: otra persona sigue la guía en un entorno vacío sin pasos no escritos.

- [ ] T056 [P] [US6] Completar `docs/despliegue.md` con la guía en español: requisitos, base de datos, migraciones, variables, cuenta administradora, backend, frontend, verificación posterior, respaldo, restauración, problemas frecuentes, plan y costo (según `quickstart.md`) (FR-028; depende de T035)
- [X] T057 [P] [US6] Actualizar en `gymaccess/README.md` las secciones «Puesta en marcha» y «Compilación y despliegue» (Node 22 en producción, `CORS_ORIGEN`, `TZ`, comandos nuevos, bloqueo de 10 minutos, advertencia sobre `Admin1234`) y en `gymaccess/database/README.md` el procedimiento de producción, respaldo y restauración
- [X] T058 [P] [US6] Actualizar `docs/project-context.md` (secciones 8, 9.3 y 21) con el despliegue en línea, la zona horaria y las variables, y el modo offline como trabajo futuro y riesgo aceptado (FR-030)
- [ ] T059 [US6] (manual) Pedir a otra persona que reproduzca el despliegue en un entorno de prueba con `docs/despliegue.md` y corregir lo que falte; si no se hace antes de la entrega, anotarlo como no verificado en ese archivo (SC-009; depende de T056)

---

## Fase 9: Historia de usuario 7 - Auditoría del código y dictamen (Prioridad: P3)

**Objetivo**: emitir un dictamen de producción sustentado.

**Prueba independiente**: cada criterio tiene resultado, cada hallazgo una decisión y el informe un dictamen.

- [X] T060 [US7] Auditar `gymaccess/backend/src`, `gymaccess/backend/scripts` y `gymaccess/frontend/src`: ausencia de `require` y `module.exports`, consultas parametrizadas (revisar interpolaciones en `models/`), secretos, manejo de errores, permisos por rol en rutas, `npm audit --omit=dev` en ambos proyectos y `EXPLAIN` de las consultas principales; anotar evidencias en `docs/auditoria-produccion.md` (FR-029; depende de T027)
- [ ] T061 [US7] Completar `docs/auditoria-produccion.md` con deuda técnica y riesgos aceptados (modo offline, bloqueo por cuenta que un tercero puede provocar y que revela cuentas, sin cabeceras de seguridad, usuario de base de datos con privilegios amplios, matriz parcial, rendimiento medido en local, pruebas locales con Node 20, ratificaciones pendientes del equipo) y el dictamen «apto», «apto con observaciones» o «no apto» con su justificación (depende de T043 y T060)

---

## Fase final: Cierre y entrega

- [ ] T062 Marcar en `gymaccess/specs/001-sprint1-auth-clientes/tasks.md` (T051), `gymaccess/specs/004-reportes-notificaciones-despliegue/tasks.md` (T003, T008, T043, T044, T046, T048) y `gymaccess/specs/005-sprint5-privacidad-consentimiento/tasks.md` (T004, T074) solo las tareas verificadas por completo; en las demás, no cambiar la casilla y reflejar su estado en el anexo de `docs/pruebas/matriz-pruebas.md` (depende de T043 y T050)
- [ ] T063 Ejecutar las suites completas, repetir `npm run deploy:verify`, confirmar que no quedan casos sin estado ni críticos abiertos en `docs/pruebas/matriz-pruebas.md`, comprobar en `docs/despliegue.md` que el crédito cubre hasta el 15 de diciembre (FR-035), hacer commit y, con confirmación, fusionar en `main` (depende de T050, T055, T057, T058, T061 y T062)
- [ ] T064 (manual) Enviar al profesor el contenido de `docs/entrega.md` y las credenciales por canal privado, a más tardar el 30 de noviembre, y comprobar desde un equipo externo que se puede entrar en menos de 1 minuto (SC-001, SC-010; depende de T063)
- [ ] T065 (manual) El día de la exposición, repetir la comprobación de acceso, el respaldo y la revisión del crédito, y anotarlo en `docs/despliegue.md` (SC-001, FR-025, FR-035)

---

## Dependencias y orden de ejecución

```text
Fase 1 (T001–T003)
   └─> US2 (T004–T018)
         └─> US1 (T019–T035)
               └─> US3 (T036–T043)
                     └─> US4 (T044–T051)  CP-33 y CP-34 cierran la matriz
                           ├─> US7 (T060–T061)
                           ├─> US6 (T056–T059)
                           └─> US5 (T052–T055)  necesita el dictamen (T061)
                                 └─> Cierre (T062–T065)
```

- El código de US4 (T044–T048) y de `T036`–`T037` puede escribirse mientras se publica.
- US6 (T056–T058) solo necesita el sistema publicado; US7 (T060) solo el código terminado.
- Aunque US5 es P2, la tarea T053 necesita el dictamen de US7 (P3): hacer T060 y T061 antes de cerrar Notion.
- `app.js` lo modifican T007 y T020: en ese orden.

## Oportunidades de paralelismo

| Historia | Pueden hacerse a la vez |
|---|---|
| US2 | Pruebas T004, T006, T008, T010, T013, T015; textos T012 y T017 |
| US1 | T019, T021, T022, T023, T024, T026 |
| US3 | T036 y T037; luego T041 y T042 si hay dos personas |
| US4 | T044 y T048 |
| US6 | T056, T057 y T058 |

Ejemplo (US1):

```text
T021 backend/scripts/migrate-production.mjs
T022 frontend/vercel.json
T023 frontend/src/config/validar-url-api.js
T026 backend/scripts/verify-deployment.mjs
```

Mientras una persona programa, otra puede adelantar T003, T029, T036 y la estructura de Notion.

## Estrategia de implementación

### Entrega mínima (29 de noviembre)

Fases 1, 3 y 4: sistema seguro y publicado (T001–T035). Detenerse y verificar con `deploy:verify`. US2 y US1 forman el mínimo porque publicar sin US2 expondría credenciales conocidas.

### 30 de noviembre

1. Matriz esencial (US3).
2. Respaldo y restauración (US4).
3. Auditoría y dictamen (US7), guía (US6) y paquete (US5).
4. Cierre y envío.

### Si falta tiempo

Recortar en este orden y declarar lo no hecho en la matriz y en la deuda técnica: T059 (reproducción por otra persona), parte de T057–T058, y profundidad de T060. No recortar: seguridad (US2), casos críticos de la matriz, un respaldo restaurado ni el paquete de entrega.

## Notas

- Hacer commit al terminar cada grupo lógico, con Conventional Commits en español.
- No marcar una tarea sin evidencia de que se hizo.
- Pedir confirmación antes de fusionar, publicar o modificar Notion, Jira o servicios externos.
