# Tareas: Aviso de privacidad y consentimiento de datos personales (Sprint 5)

**Entrada**: Documentos de diseño de `gymaccess/specs/005-sprint5-privacidad-consentimiento/`

**Prerrequisitos**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md), [data-model.md](data-model.md), [contracts/api.md](contracts/api.md), [quickstart.md](quickstart.md)

**Pruebas**: Incluidas porque la constitución (Principio X) exige probar autenticación, validación de roles, clientes, reconocimiento facial y accesos, y el plan define las suites. En cada historia, escribir las pruebas primero y verificar que fallan antes de implementar.

**Organización**: Tareas agrupadas por historia de usuario para implementarlas y probarlas de forma incremental.

## Formato: `[ID] [P?] [Story] Descripción`

- **[P]**: Puede ejecutarse en paralelo (archivos distintos y sin depender de tareas incompletas)
- **[Story]**: Historia de usuario (US1…US6)

## Convenciones

- Rutas desde la raíz del repositorio: `gymaccess/backend/…`, `gymaccess/frontend/…`, `gymaccess/database/…`, `docs/…`.
- Backend y frontend en ES Modules; sin dependencias nuevas.
- Identificadores en inglés o según la convención ya usada en el código; comentarios, mensajes y nombres de pruebas en español.
- Consultas siempre parametrizadas. El descriptor facial nunca aparece en respuestas ni en auditoría.

---

## Fase 1: Preparación (Infraestructura compartida)

**Propósito**: Autorización del alcance, base de datos y configuración

- [ ] T001 Confirmar con el equipo la autorización del alcance del Sprint 5 y registrarla en la sección de sprints de `docs/project-context.md` (Principio I; tarea humana: no implementar el resto sin esta autorización)
- [ ] T002 Crear la migración `gymaccess/database/migrations/005_sprint5.sql` con `CREATE TABLE IF NOT EXISTS consentimientos` (InnoDB, `utf8mb4`, `utf8mb4_unicode_ci`): `id INT UNSIGNED NOT NULL AUTO_INCREMENT` PK; `cliente_id INT UNSIGNED NULL`; `usuario_id INT UNSIGNED NULL`; `tipo ENUM('datos_personales','datos_biometricos') NOT NULL`; `evento ENUM('aceptacion','revocacion') NOT NULL`; `version_aviso INT UNSIGNED NULL`; `registrado_por INT UNSIGNED NOT NULL`; `creado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP`; índices `idx_consentimientos_cliente (cliente_id, tipo, id)`, `idx_consentimientos_usuario (usuario_id, tipo, id)`, `idx_consentimientos_registrado_por (registrado_por)`; FK a `clientes(id)` y `usuarios(id)` (dos) **sin** `ON DELETE` ni `ON UPDATE`; `CHECK`: `chk_consentimientos_titular` (exactamente uno de `cliente_id` y `usuario_id` tiene valor), `chk_consentimientos_personal` (si `usuario_id` tiene valor: `tipo='datos_personales'` y `evento='aceptacion'`), `chk_consentimientos_revocacion` (`evento='revocacion'` solo con `tipo='datos_biometricos'`), `chk_consentimientos_version` (una `aceptacion` siempre tiene `version_aviso`). Sin `ALTER`, sin seeds y sin migrar datos (R-49, R-56, R-57)
- [ ] T003 [P] Documentar en `gymaccess/database/README.md` la fila de `005_sprint5.sql`, el orden de aplicación después de la 004, el requisito de MySQL 8.0.16+ (no MariaDB), que `consentimientos` es de solo inserción (sin `UPDATE` ni `DELETE`) y que la excepción de borrado de `rostros` incluye ahora la revocación (RN-S5-05)
- [ ] T004 Respaldar la base local; con el código actual (antes de implementar las fases 3 en adelante) registrar un "cliente previo" con rostro y membresía activa (paso manual con cámara); aplicar `gymaccess/database/migrations/005_sprint5.sql` en MySQL 8 (`SELECT VERSION();`) y comprobar con `SHOW CREATE TABLE consentimientos` que existen los índices, las FK y los 4 `CHECK`, y que una fila con los dos titulares a la vez es rechazada (usar una transacción con `ROLLBACK`) (depende de T002)
- [ ] T005 [P] Añadir `PRIVACIDAD_RESPONSABLE_NOMBRE=` y `PRIVACIDAD_RESPONSABLE_DOMICILIO=` (vacías, opcionales, con comentario en español) a `gymaccess/.env.example` y `gymaccess/backend/.env.example` (R-48)

**Punto de control**: Tabla `consentimientos` disponible y configuración documentada

---

## Fase 2: Fundamentos (Prerrequisitos bloqueantes)

**Propósito**: Aviso versionado, reglas de consentimiento y soporte de pruebas que usan todas las historias

**⚠ CRÍTICO**: Ninguna historia puede iniciar hasta completar esta fase

- [ ] T006 [P] Añadir a `gymaccess/backend/src/utils/errors.js` los códigos `CONSENTIMIENTO_REQUERIDO` (400, "Se requiere la aceptación del aviso de privacidad."), `VERSION_AVISO_DESACTUALIZADA` (400, "El aviso de privacidad cambió. Revise la versión vigente y acéptela."), `AVISO_NO_ACEPTADO` (403, "Debe aceptar el aviso de privacidad para continuar."), `AVISO_NO_DISPONIBLE` (503, "El aviso de privacidad no está disponible. Intente más tarde.") y `SIN_CONSENTIMIENTO_REVOCABLE` (409, "El cliente no tiene consentimiento biométrico ni rostro registrado que revocar.") (contracts/api.md)
- [ ] T007 [P] Redactar `gymaccess/backend/src/privacidad/avisos/aviso-v1.json` con `version: 1`, `fecha_publicacion` en formato `YYYY-MM-DD`, `titulo` y `secciones` (lista no vacía; cada una con `titulo` y `parrafos`, lista no vacía de texto plano) que cubran: datos que se recaban (clientes: nombre completo, teléfono, correo, notas, membresías, pagos, accesos y descriptor facial, señalado como dato sensible; personal: nombre, correo, contraseña protegida con hash y rol; **sin dirección**), finalidades, responsable (se muestra aparte), conservación y eliminación, derechos del titular, medio para pedir la revocación biométrica y para solicitudes sobre datos personales, y que es una propuesta académica pendiente de revisión (FR-002, R-47)
- [ ] T008 [P] Crear `gymaccess/backend/src/config/privacidad.js` con `obtenerResponsable(entorno = process.env)` que devuelva `{ nombre, domicilio }` desde `PRIVACIDAD_RESPONSABLE_NOMBRE` y `PRIVACIDAD_RESPONSABLE_DOMICILIO`; cada valor vacío se sustituye por "Responsable ficticio de ejemplo (configure PRIVACIDAD_RESPONSABLE_NOMBRE)" o "Domicilio ficticio de ejemplo (configure PRIVACIDAD_RESPONSABLE_DOMICILIO)" (R-48)
- [ ] T009 Escribir `gymaccess/backend/tests/unit/aviso.test.js`: la versión vigente es el número mayor; rechaza archivos con campos faltantes o con `version` distinta del nombre `aviso-v<N>.json`; sin ningún archivo válido lanza `AVISO_NO_DISPONIBLE`; marcadores del responsable cuando faltan una o las dos variables; huella SHA-256 de `JSON.stringify` del contenido de cada versión publicada igual a la registrada en la prueba (detecta ediciones) (depende de T006, T007, T008)
- [ ] T010 Crear `gymaccess/backend/src/services/aviso.service.js` con carga desde un directorio (parámetro opcional para pruebas), validación, caché en memoria, `versionVigente()`, `obtenerAviso()` (`version`, `fecha_publicacion`, `titulo`, `secciones`, `responsable`) y `reiniciarCache()`; errores como `AppError` `AVISO_NO_DISPONIBLE` sin rutas ni detalle interno (hace pasar T009) — FR-003
- [ ] T011 Modificar `gymaccess/backend/src/server.js` para validar el aviso al arrancar: en producción detener el arranque con mensaje en español si no hay versión válida; en desarrollo solo advertir (depende de T010)
- [ ] T012 [P] Permitir transacción en la auditoría: `crear(datos, conexion)` con `ejecutarCon` en `gymaccess/backend/src/models/auditoria.model.js` y nueva `registrarEnTransaccion(datos, conexion)` en `gymaccess/backend/src/services/auditoria.service.js` que sanee la descripción como `registrar` pero **no** capture errores (R-52)
- [ ] T013 [P] Añadir `conexion` opcional como último parámetro (`consultarCon` / `ejecutarCon`) a `crear`, `actualizar` y `findById` y una función `bloquear(id, conexion)` (`SELECT id, estado FROM clientes WHERE id = ? FOR UPDATE`, devuelve `{ id, estado }`) en `gymaccess/backend/src/models/cliente.model.js`; añadir `bloquear(id, conexion)` (`SELECT id FROM usuarios WHERE id = ? FOR UPDATE`) en `gymaccess/backend/src/models/usuario.model.js` (R-50)
- [ ] T014 [P] Escribir `gymaccess/backend/tests/unit/consentimiento-model.test.js` (doble de `config/db.js`, patrón de `alerta-model.test.js`; usar `vi.unmock` del modelo): `ultimoEvento` filtra por titular y `tipo`, ordena `id DESC` con `LIMIT 1` y parametriza; `crear` inserta las 6 columnas; el modelo no contiene `UPDATE` ni `DELETE`
- [ ] T015 Crear `gymaccess/backend/src/models/consentimiento.model.js` con `ultimoEvento({ clienteId, usuarioId, tipo }, conexion)` y `crear({ cliente_id, usuario_id, tipo, evento, version_aviso, registrado_por }, conexion)` (hace pasar T014) — FR-005, FR-007
- [ ] T016 Escribir `gymaccess/backend/tests/unit/consentimiento-service.test.js`: estados `pendiente` (sin eventos), `revocado`, `vigente` y `desactualizado` (versión distinta de la vigente, incluso mayor); `validarAceptacion` rechaza objeto ausente o `acepta` distinto de `true` con `CONSENTIMIENTO_REQUERIDO` y versión ausente o distinta con `VERSION_AVISO_DESACTUALIZADA`; `registrarAceptacion` bloquea al titular antes de leer, no duplica si ya está vigente y audita dentro de la transacción (depende de T006). Crear además `gymaccess/backend/tests/unit/transaccion.test.js` (doble de `config/db.js`): `conTransaccion` confirma y libera la conexión al terminar bien; ante un error revierte, libera y propaga el error original (la función ya existe, por lo que esta prueba nace en verde)
- [ ] T017 Crear `gymaccess/backend/src/services/consentimiento.service.js` con `derivarEstado(evento, versionVigente)`, `validarAceptacion(consentimiento)` (devuelve la versión) y `registrarAceptacion({ clienteId, usuarioId, tipo, version, registradoPor }, conexion)`: bloquea al titular como primera sentencia, devuelve `{ creado: false }` si el último evento ya es aceptación de esa versión; si no, inserta y audita con `accion='aceptar_consentimiento'`, `modulo='consentimientos'`, `resultado='exitoso'` y descripción "Titular: cliente #12; tipo: datos_biometricos; versión: 1." (o `usuario #N`), sin nombres (depende de T010, T012, T013, T015; hace pasar T016) — FR-008
- [ ] T018 Crear `gymaccess/backend/tests/preparacion.js` con un `vi.mock` por defecto de `../src/models/consentimiento.model.js` (todas sus funciones; `ultimoEvento` devuelve una aceptación de la versión vigente) y registrarlo en `setupFiles` de `gymaccess/backend/vitest.config.js`; ejecutar `npm test` y confirmar que las pruebas previas siguen en verde (R-51; depende de T015)

**Punto de control**: Aviso cargable, reglas de consentimiento probadas y pruebas preparadas

---

## Fase 3: Historia de usuario 1 - Consulta del aviso de privacidad (Prioridad: P1) 🎯 MVP

**Objetivo**: Cualquier persona consulta el aviso vigente sin autenticarse y llega a él desde el pie.

**Prueba independiente**: Sin sesión, abrir `/privacidad` y ver texto, versión, fecha y responsable; el enlace del pie lleva allí desde el inicio de sesión y desde dentro de la aplicación.

### Pruebas de historia de usuario 1

- [ ] T019 [P] [US1] Tests contract de `GET /api/privacidad/aviso` en `gymaccess/backend/tests/contract/privacidad.test.js`: `200` sin token con `version`, `fecha_publicacion`, `titulo`, `secciones` y `responsable`; `503 AVISO_NO_DISPONIBLE` cuando el servicio no puede cargarlo
- [ ] T020 [P] [US1] Tests de `gymaccess/frontend/src/pages/AvisoPrivacidadPage.test.jsx` y `gymaccess/frontend/src/components/PiePagina.test.jsx`: muestra secciones, versión, fecha y responsable; mensaje en español si la carga falla; el enlace del pie apunta a `/privacidad` con `target="_blank"` y `rel="noopener noreferrer"`

### Implementación de historia de usuario 1

- [ ] T021 [US1] Crear `gymaccess/backend/src/controllers/privacidad.controller.js` y `gymaccess/backend/src/routes/privacidad.routes.js` con `GET /aviso` sin autenticación y montarlo en `gymaccess/backend/src/app.js` como `app.use('/api/privacidad', privacidadRutas)` (FR-001; hace pasar T019)
- [ ] T022 [P] [US1] Crear `gymaccess/frontend/src/services/privacidad.api.js` con `obtenerAviso()` sobre `apiFetch`
- [ ] T023 [US1] Crear `gymaccess/frontend/src/pages/AvisoPrivacidadPage.jsx` (secciones, versión, fecha, responsable, estados de carga y error) (depende de T022)
- [ ] T024 [P] [US1] Crear `gymaccess/frontend/src/components/PiePagina.jsx` con el enlace "Aviso de privacidad" (nueva pestaña) y sus estilos en `gymaccess/frontend/src/styles/estilos.css`, sin romper el diseño dividido del inicio de sesión (FR-004)
- [ ] T025 [US1] En `gymaccess/frontend/src/App.jsx` añadir la ruta pública `/privacidad` (con y sin sesión, antes del comodín `*`) y mostrar `PiePagina` en todas las pantallas (depende de T023, T024)

**Punto de control**: US1 funcional y demostrable (paso 1 del flujo)

---

## Fase 4: Historia de usuario 2 - Consentimiento en el alta de clientes (Prioridad: P1)

**Objetivo**: Ningún cliente se crea sin consentimiento de datos personales; los clientes existentes pueden regularizarse desde su ficha.

**Prueba independiente**: Alta con casilla marcada crea cliente y consentimiento; sin consentimiento o con versión antigua el servidor responde `400` y no crea nada; la ficha advierte y regulariza un cliente pendiente.

### Pruebas de historia de usuario 2

- [ ] T026 [P] [US2] Ampliar `gymaccess/backend/tests/contract/clientes-escritura.test.js`: dobles de `utils/transaccion.js` y del modelo de consentimientos; añadir `bloquear` (devuelve `{ id, estado }`) al doble del modelo de clientes; enviar `consentimiento` en las altas existentes; casos nuevos: sin objeto y `acepta:false` → `400 CONSENTIMIENTO_REQUERIDO` sin cliente; `version_aviso:99` → `400 VERSION_AVISO_DESACTUALIZADA` sin cliente; alta válida crea un consentimiento `datos_personales` con `registrado_por` del token y auditoría; duplicado confirmado crea uno solo; `PUT` no exige consentimiento; el doble de transacción entrega una conexión centinela; cliente, consentimiento y auditoría la reciben; si falla el consentimiento, el error se propaga y la respuesta es `500`
- [ ] T027 [P] [US2] Enviar `consentimiento: { acepta: true, version_aviso: 1 }` en las altas, añadir el doble de `utils/transaccion.js` y la función `bloquear` (devuelve `{ id, estado }`) al doble del modelo de clientes en `gymaccess/backend/tests/integration/acceso.test.js`, `membresias.test.js`, `pagos.test.js` y `renovacion.test.js`
- [ ] T028 [P] [US2] Crear `gymaccess/backend/tests/contract/consentimientos.test.js` con `GET /api/clientes/:id/consentimientos` (administrador y recepcionista `200` con los dos tipos, `version_vigente` y `rostro_registrado`, sin historial ni descriptor; entrenador y cliente `403`; `404`) y `POST` de `datos_personales` (`201`, repetido `200` sin fila nueva, `400` por tipo no admitido, falta de aceptación o versión antigua)
- [ ] T029 [P] [US2] Tests de `gymaccess/frontend/src/components/CasillaConsentimiento.test.jsx` y `gymaccess/frontend/src/pages/ClienteFormPage.test.jsx`: casilla sin marcar de inicio, texto dirigido al cliente, enlace al aviso; deshabilitada si el aviso no carga; "Registrar cliente" deshabilitado hasta marcar; sin casilla al editar por ID; ante `VERSION_AVISO_DESACTUALIZADA` se recarga el aviso y se desmarca; con `variante="personal"` el texto va en primera persona y sin la indicación dirigida al cliente
- [ ] T030 [P] [US2] Tests de `gymaccess/frontend/src/pages/FichaClientePage.test.jsx` (parte US2): muestra estados, versión y fecha; advierte datos personales pendientes o desactualizados; advierte el biométrico desactualizado, o pendiente con rostro almacenado, con enlace al registro facial; "Registrar aceptación" exige marcar la casilla

### Implementación de historia de usuario 2

- [ ] T031 [US2] En `gymaccess/backend/src/services/cliente.service.js`, `crearCliente(datos, usuario)`: validar el consentimiento antes de buscar duplicados y crear cliente, aceptación `datos_personales` y auditoría dentro de `conTransaccion`; en `gymaccess/backend/src/controllers/cliente.controller.js` pasar `req.usuario` a `crearCliente` (FR-010, FR-011; hace pasar T026)
- [ ] T032 [US2] Añadir a `gymaccess/backend/src/services/consentimiento.service.js` `estadosDeCliente(clienteId)` (`404` si no existe; `{ cliente_id, version_vigente, rostro_registrado, consentimientos:[{tipo,estado,version,fecha}] }`) y `registrarParaCliente(clienteId, datos, usuario)` para `datos_personales` en transacción (FR-013)
- [ ] T033 [US2] Crear `gymaccess/backend/src/validators/consentimiento.validators.js` (`tipo` en `datos_personales` o `datos_biometricos`), `gymaccess/backend/src/controllers/consentimiento.controller.js` (`201` si crea, `200` si ya estaba vigente) y `gymaccess/backend/src/routes/consentimiento.routes.js` (`Router({ mergeParams: true })` con `GET /` y `POST /`); montarlo en `gymaccess/backend/src/routes/cliente.routes.js` como `router.use('/:id/consentimientos', …)`; añadir a `MATRIZ_PERMISOS` en `gymaccess/backend/src/middlewares/authorization.js` `GET` y `POST /api/clientes/:id/consentimientos` para `administrador` y `recepcionista` (depende de T032; hace pasar T028)
- [ ] T034 [P] [US2] Añadir `obtenerConsentimientos(token, id)` y `registrarConsentimiento(token, id, { tipo, acepta, version_aviso })` en `gymaccess/frontend/src/services/privacidad.api.js`
- [ ] T035 [US2] Crear `gymaccess/frontend/src/components/CasillaConsentimiento.jsx`: carga el aviso, nunca marcada de antemano, indica "El cliente debe marcar esta casilla personalmente", texto distinto para `datos_personales` y `datos_biometricos` (este último autoriza expresamente tratar el rostro) con la versión, enlace al aviso en nueva pestaña, `onCambio({ acepta, version })`, propiedad para recargar y deshabilitada si falla la carga; propiedad `variante` (`cliente` por defecto, o `personal`): la variante personal muestra "Leí el aviso de privacidad (versión N) y acepto el tratamiento de mis datos de cuenta." y omite "El cliente debe marcar esta casilla personalmente" (FR-012, FR-006)
- [ ] T036 [US2] En `gymaccess/frontend/src/pages/ClienteFormPage.jsx` mostrar la casilla solo en altas, deshabilitar el botón hasta marcarla, enviar `consentimiento`, desmarcar tras guardar y manejar `VERSION_AVISO_DESACTUALIZADA` (depende de T035; hace pasar T029)
- [ ] T037 [US2] Crear `gymaccess/frontend/src/pages/FichaClientePage.jsx` (datos del cliente, tabla de consentimientos, advertencia y regularización de datos personales, advertencia del biométrico desactualizado o pendiente con rostro almacenado, enlace a `/access/rostro`), la ruta `/clients/:id` para `administrador` y `recepcionista` en `gymaccess/frontend/src/App.jsx` y el enlace "Ver ficha" solo para esos roles en `gymaccess/frontend/src/pages/ClientesPage.jsx` (depende de T034, T035; hace pasar T030)

**Punto de control**: US2 funcional (pasos 2 y 6 del flujo)

---

## Fase 5: Historia de usuario 3 - Consentimiento expreso para el registro facial (Prioridad: P1)

**Objetivo**: Ningún rostro se guarda ni se coteja sin consentimiento biométrico.

**Prueba independiente**: Sin consentimiento la cámara no se activa y el servidor responde `400`; el cliente previo no es identificado y vuelve a serlo al registrar su consentimiento sin recapturar.

### Pruebas de historia de usuario 3

- [ ] T038 [P] [US3] Crear `gymaccess/backend/tests/unit/rostro-model.test.js`: `listarConDescriptor` exige `r.estado = 'activo'` y que el último evento `datos_biometricos` del cliente (subconsulta `ORDER BY c.id DESC LIMIT 1`) sea `'aceptacion'`
- [ ] T039 [P] [US3] Ampliar `gymaccess/backend/tests/contract/rostros.test.js`: dobles de transacción, consentimientos y `bloquear` del modelo de clientes (devuelve `{ id, estado }`); enviar `consentimiento` en los registros existentes que lo necesiten; sin consentimiento vigente → `400 CONSENTIMIENTO_REQUERIDO` y sin fila en `rostros`, aunque tenga datos personales; versión antigua → `400 VERSION_AVISO_DESACTUALIZADA`; con consentimiento guarda rostro y aceptación; vigente permite reemplazar sin el objeto; desactualizado y revocado lo exigen; orden `404` → `409` → `DESCRIPTOR_INVALIDO` → consentimiento; rostro, consentimiento y auditoría reciben la conexión centinela; un fallo al guardar el rostro responde `500`; si `findById` devuelve activo y `bloquear` devuelve inactivo → `409 CLIENTE_NO_ACTIVO` sin guardar rostro ni consentimiento
- [ ] T040 [P] [US3] Ampliar `gymaccess/backend/tests/contract/consentimientos.test.js`: `POST` de `datos_biometricos` con rostro almacenado (`201`), sin rostro (`409 ROSTRO_NO_ENCONTRADO`), cliente inactivo (`409 CLIENTE_NO_ACTIVO`); si `findById` devuelve activo y `bloquear` devuelve inactivo → `409 CLIENTE_NO_ACTIVO` sin guardar el consentimiento
- [ ] T041 [P] [US3] Ampliar `gymaccess/backend/tests/integration/acceso.test.js`: el doble de `listarConDescriptor` respeta el consentimiento; un rostro sin aceptación produce `rechazado`, `rostro_no_identificado`, `cliente: null` y queda registrado; tras aceptar, se identifica
- [ ] T042 [P] [US3] Crear `gymaccess/frontend/src/pages/RegistrarRostroPage.test.jsx` (simulando `CapturaFacial`): sin vigente, cámara no montada hasta marcar; vigente muestra versión y fecha sin casilla; al desmarcar o cambiar de cliente se descarta la captura; "Registrar consentimiento sin capturar" solo si hay rostro almacenado

### Implementación de historia de usuario 3

- [ ] T043 [US3] En `gymaccess/backend/src/models/rostro.model.js` añadir `conexion` opcional a `guardar` y `findByClienteId` y filtrar en `listarConDescriptor` por última aceptación biométrica en SQL (R-53; hace pasar T038) — FR-016
- [ ] T044 [US3] En `gymaccess/backend/src/services/rostro.service.js`, `registrarRostro`: dentro de `conTransaccion`, bloquear al cliente, comprobar el estado biométrico, volver a comprobar el estado devuelto por `bloquear` (si es `inactivo`, responder `409 CLIENTE_NO_ACTIVO` sin guardar), exigir y registrar el consentimiento si no está vigente (ignorarlo si lo está) y guardar el rostro; si no cumple, no almacenar nada (FR-014; depende de T043; hace pasar T039)
- [ ] T045 [US3] Extender `registrarParaCliente` en `gymaccess/backend/src/services/consentimiento.service.js` para `datos_biometricos`: `409 CLIENTE_NO_ACTIVO` si está inactivo (comprobándolo de nuevo, dentro de la transacción, con el estado devuelto por `bloquear`) y `409 ROSTRO_NO_ENCONTRADO` si no hay rostro (depende de T043; hace pasar T040 y T041)
- [ ] T046 [P] [US3] En `gymaccess/frontend/src/services/rostros.api.js`, `registrarRostro(token, clienteId, descriptor, consentimiento)` envía `consentimiento` solo si se proporciona
- [ ] T047 [US3] En `gymaccess/frontend/src/pages/RegistrarRostroPage.jsx` consultar los estados del cliente; mostrar siempre un enlace al aviso (FR-004); con biométrico vigente mostrar versión y fecha; si no, mostrar `CasillaConsentimiento` y montar `CapturaFacial` solo al marcarla; ofrecer registrar el consentimiento sin recapturar cuando hay rostro; descartar la captura al desmarcar o cambiar de cliente; manejar `VERSION_AVISO_DESACTUALIZADA` (FR-015; depende de T046; hace pasar T042)

**Punto de control**: MVP publicable (US1–US3): sin consentimiento no hay alta, ni rostro, ni cotejo (paso 3 del flujo)

---

## Fase 6: Historia de usuario 4 - Consentimiento del personal (Prioridad: P2)

**Objetivo**: Administrador, recepcionista y entrenador aceptan el aviso antes de usar los módulos.

**Prueba independiente**: Una cuenta sin aceptación recibe `403 AVISO_NO_ACEPTADO` y solo ve la pantalla de aceptación; tras aceptar entra y no se le vuelve a pedir; el rol cliente no se ve afectado.

### Pruebas de historia de usuario 4

- [ ] T048 [P] [US4] Ampliar `gymaccess/backend/tests/contract/privacidad.test.js`: dobles de transacción, consentimientos y `bloquear` del modelo de usuarios; `GET` y `POST /api/privacidad/mi-consentimiento` (`401` sin token, `403` rol cliente, `201`, repetido `200` sin fila nueva, `400` por versión o aceptación, ignora identificadores ajenos en el cuerpo); personal `pendiente` o `desactualizado` recibe `403 AVISO_NO_ACEPTADO` en `GET /api/clientes`, `GET /api/usuarios` y `POST /api/accesos/intento`, antes que el `403` por rol; rol cliente accede a `GET /api/clientes/mio`; login y `GET /aviso` siguen abiertos
- [ ] T049 [P] [US4] Tests de `gymaccess/frontend/src/pages/AceptarAvisoPage.test.jsx` y `gymaccess/frontend/src/context/AuthContext.test.jsx`: botón deshabilitado sin casilla; "Cerrar sesión" no registra nada; personal pendiente queda en estado de aceptación; cliente no consulta; el evento de `AVISO_NO_ACEPTADO` activa la pantalla a media sesión; si la consulta falla se muestra error con reintento, sin módulos
- [ ] T050 [P] [US4] Simular `../services/privacidad.api.js` en `gymaccess/frontend/src/pages/LoginPage.test.jsx` para que las pruebas del inicio de sesión no consulten la red

### Implementación de historia de usuario 4

- [ ] T051 [US4] Añadir a `gymaccess/backend/src/services/consentimiento.service.js` `estadoDeUsuario(usuarioId)` (`{ requiere_aceptacion, version_vigente, estado, version_aceptada, fecha }`, con `null` si `pendiente`) y `aceptarPropio(datos, usuario)` en transacción, con `tipo='datos_personales'` y titular tomado del token (FR-019)
- [ ] T052 [US4] Crear `gymaccess/backend/src/middlewares/consentimiento.js` con `exigirAvisoAceptado`: para `administrador`, `recepcionista` y `entrenador` responde `403 AVISO_NO_ACEPTADO` si el estado no es `vigente`; el rol `cliente` pasa (depende de T051)
- [ ] T053 [US4] En `gymaccess/backend/src/middlewares/authentication.js` exportar `autenticarToken` (lógica actual) y redefinir `autenticar` como `[autenticarToken, exigirAvisoAceptado]`, sin modificar los demás archivos de rutas (R-51; depende de T052)
- [ ] T054 [US4] Añadir `GET` y `POST /mi-consentimiento` en `gymaccess/backend/src/routes/privacidad.routes.js` y `gymaccess/backend/src/controllers/privacidad.controller.js` usando `autenticarToken` y roles de personal, y registrarlos en `MATRIZ_PERMISOS` de `gymaccess/backend/src/middlewares/authorization.js`; ejecutar `npm test` (depende de T053; hace pasar T048)
- [ ] T055 [P] [US4] Añadir `miConsentimiento(token)` y `aceptarAviso(token, version)` en `gymaccess/frontend/src/services/privacidad.api.js` y emitir en `gymaccess/frontend/src/services/http.js` el evento `window` `aviso-pendiente` cuando la respuesta sea `AVISO_NO_ACEPTADO`
- [ ] T056 [US4] En `gymaccess/frontend/src/context/AuthContext.jsx` mantener el estado de aceptación (`comprobando`, `pendiente`, `aceptado`, `error`), consultarlo para personal al iniciar o restaurar la sesión, tratar al cliente como aceptado y escuchar `aviso-pendiente` (depende de T055)
- [ ] T057 [US4] Crear `gymaccess/frontend/src/pages/AceptarAvisoPage.jsx` (aviso, `CasillaConsentimiento` con `variante="personal"`, "Aceptar y continuar", "Cerrar sesión") y en `gymaccess/frontend/src/App.jsx` mostrarla en lugar de navbar y módulos mientras esté pendiente, dejando accesible `/privacidad` (FR-018; depende de T035 y T056; hace pasar T049) — FR-009

**Punto de control**: US4 funcional; las historias anteriores siguen en verde

---

## Fase 7: Historia de usuario 5 - Revocación y eliminación de datos biométricos (Prioridad: P2)

**Objetivo**: El administrador revoca el consentimiento biométrico y elimina el rostro sin tocar el historial.

**Prueba independiente**: Tras confirmar, no hay rostro, el cliente no es identificado y conserva pagos, membresías y accesos; otros roles reciben `403`.

### Pruebas de historia de usuario 5

- [ ] T058 [P] [US5] Ampliar `gymaccess/backend/tests/contract/consentimientos.test.js`: `POST …/biometricos/revocacion` exige `confirmar: true` (`400 VALIDACION`); revoca con aceptación o con rostro sin aceptación; borra el rostro; revocación repetida o sin nada → `409 SIN_CONSENTIMIENTO_REVOCABLE`; recepcionista, entrenador y cliente `403` sin cambios; audita `revocar_consentimiento` y, si había rostro, `eliminar_biometrico`; revocación, borrado y auditorías reciben la conexión centinela; un fallo al borrar responde `500`
- [ ] T059 [P] [US5] Ampliar `gymaccess/backend/tests/contract/rostros.test.js`: la baja de un cliente con rostro audita `eliminar_biometrico` con "motivo: baja del cliente."; sin rostro no la audita; no inserta eventos de consentimiento
- [ ] T060 [P] [US5] Ampliar `gymaccess/frontend/src/pages/FichaClientePage.test.jsx`: botón de revocar solo para administrador y solo si hay algo que revocar; pide confirmación que advierte eliminación definitiva; cancelar no llama a la API; éxito actualiza estados

### Implementación de historia de usuario 5

- [ ] T061 [US5] Añadir `conexion` opcional a `eliminarPorCliente` en `gymaccess/backend/src/models/rostro.model.js` y crear en `gymaccess/backend/src/services/consentimiento.service.js` `revocarBiometrico(clienteId, usuario)`: transacción con bloqueo del cliente; permitir si el último evento biométrico es aceptación o existe rostro; insertar `revocacion` con la última versión aceptada (o `null`), borrar el rostro y auditar `revocar_consentimiento` y `eliminar_biometrico` ("Titular: cliente #N; motivo: revocación.") (FR-021, FR-022)
- [ ] T062 [US5] Exponer `POST /biometricos/revocacion` en `gymaccess/backend/src/routes/consentimiento.routes.js`, `controllers/consentimiento.controller.js` y `validators/consentimiento.validators.js`, y añadirlo a `MATRIZ_PERMISOS` solo para `administrador` en `gymaccess/backend/src/middlewares/authorization.js`; mensajes "Consentimiento biométrico revocado y rostro eliminado." o "Consentimiento biométrico revocado." (FR-020; depende de T061; hace pasar T058)
- [ ] T063 [US5] En `gymaccess/backend/src/services/cliente.service.js` hacer transaccional la baja de `modificarCliente(id, cambios, usuario)` (actualización, borrado del rostro y auditoría `eliminar_biometrico` solo si había rostro; `bloquear` es la primera sentencia de la transacción de baja) y pasar `req.usuario` en `gymaccess/backend/src/controllers/cliente.controller.js` (FR-025; depende de T061; hace pasar T059)
- [ ] T064 [US5] Añadir `revocarBiometrico(token, id)` en `gymaccess/frontend/src/services/privacidad.api.js` y el botón con confirmación en `gymaccess/frontend/src/pages/FichaClientePage.jsx` (depende de T062; hace pasar T060)

**Punto de control**: US5 funcional (paso 5 del flujo)

---

## Fase 8: Historia de usuario 6 - Consulta de consentimientos (Prioridad: P3)

**Objetivo**: El administrador demuestra el cumplimiento con estados, historial y auditoría.

**Prueba independiente**: La ficha muestra cada evento en orden cronológico; recepción no ve historial; la auditoría lista aceptaciones, revocaciones y eliminaciones.

### Pruebas de historia de usuario 6

- [ ] T065 [P] [US6] Ampliar `gymaccess/backend/tests/contract/consentimientos.test.js`: `GET …/consentimientos/historial` solo administrador (`403` para los demás), orden ascendente con `id`, `tipo`, `evento`, `version`, `fecha` y `registrado_por { id, nombre }`, `404`; `GET /api/auditoria?modulo=consentimientos` incluye las tres acciones sin descriptor
- [ ] T066 [P] [US6] Ampliar `gymaccess/frontend/src/pages/FichaClientePage.test.jsx`: historial visible solo para administrador; recepción ve estados sin pedir el historial

### Implementación de historia de usuario 6

- [ ] T067 [US6] Añadir `listarPorCliente(clienteId)` (con `JOIN usuarios`, `ORDER BY c.id ASC`) en `gymaccess/backend/src/models/consentimiento.model.js` (y en el doble de `gymaccess/backend/tests/preparacion.js`) e `historialDeCliente(clienteId)` en `gymaccess/backend/src/services/consentimiento.service.js`
- [ ] T068 [US6] Exponer `GET /historial` en `gymaccess/backend/src/routes/consentimiento.routes.js` y `controllers/consentimiento.controller.js`, con `GET /api/clientes/:id/consentimientos/historial` solo para `administrador` en `MATRIZ_PERMISOS` de `gymaccess/backend/src/middlewares/authorization.js` (FR-023, FR-024; depende de T067; hace pasar T065)
- [ ] T069 [US6] Añadir `obtenerHistorial(token, id)` en `gymaccess/frontend/src/services/privacidad.api.js` y la tabla de historial para administrador en `gymaccess/frontend/src/pages/FichaClientePage.jsx`, actualizada tras registrar o revocar (depende de T068; hace pasar T066)

**Punto de control**: Las seis historias funcionan (paso 4 del flujo)

---

## Fase 9: Pulido y aspectos transversales

- [ ] T070 [P] Crear `gymaccess/backend/tests/integration/consentimiento.test.js` con los seis pasos del flujo demostrable (aviso público, alta con consentimiento, rostro con consentimiento, consulta, revocación con rechazo de acceso e historial intacto, alta sin consentimiento `400`), comprobando que ninguna respuesta contiene `descriptor` (SC-002, SC-009) — FR-017
- [ ] T071 [P] Actualizar `gymaccess/README.md`: migración 005 antes de desplegar el código, aceptación inicial del personal, que tras publicar una versión cada usuario debe aceptarla antes de operar el acceso, rostros previos bloqueados hasta consentir, publicación de una versión nueva del aviso (archivo y huella en la prueba), variables del responsable, matriz de roles, reglas de borrado y que `scripts/verificar-quickstart*.mjs` corresponden a sus sprints y fallan con la migración 005 (R-56)
- [ ] T072 [P] Actualizar el alcance, las tablas y las reglas en `docs/project-context.md` y `docs/reglas.md`, y añadir en `gymaccess/.specify/memory/constitution.md` una nota pendiente de ratificación (cuarta etapa de base de datos) sin modificar principios ni versión (depende de T001)
- [ ] T073 Ejecutar `npm test` en `gymaccess/backend/` y `npm test` y `npm run build` en `gymaccess/frontend/`; corregir fallos (línea base: 281 y 24 pruebas)
- [ ] T074 Ejecutar manualmente el flujo y los 34 escenarios de `gymaccess/specs/005-sprint5-privacidad-consentimiento/quickstart.md` contra MySQL 8 con cámara, incluidas la conservación de `pagos`, `membresias` y `accesos` tras revocar, la meta de menos de 200 ms en el 95 % de los intentos con unos 500 rostros consentidos (datos de prueba en una base temporal) y los tiempos de SC-006 y SC-007; anotar los resultados en ese archivo

---

## Dependencias y orden de ejecución

### Fases

- **Preparación (1)**: T001 bloquea la implementación; T004 depende de T002.
- **Fundamentos (2)**: depende de la preparación y **bloquea todas las historias**.
- **US1 (3)**: solo depende de Fundamentos.
- **US2 (4)**: depende de US1 (la casilla enlaza al aviso y usa `obtenerAviso`).
- **US3 (5)**: depende de US2 (`CasillaConsentimiento`, rutas y servicio de consentimientos).
- **US4 (6)**: depende de US1 y de T035; en backend es independiente de US2 y US3. Comparte `App.jsx`, `privacidad.api.js` y `consentimiento.service.js`.
- **US5 (7)**: depende de US3 (rostros transaccionales) y de la ficha de US2.
- **US6 (8)**: depende de la ficha de US2; para ver revocaciones, de US5.
- **Pulido (9)**: depende de las historias que se vayan a entregar.

### Archivos compartidos (no editar en paralelo)

| Archivo | Tareas |
|---|---|
| `backend/src/services/consentimiento.service.js` | T017, T032, T045, T051, T061, T067 |
| `backend/src/middlewares/authorization.js` | T033, T054, T062, T068 |
| `backend/tests/contract/consentimientos.test.js` | T028, T040, T058, T065 |
| `frontend/src/services/privacidad.api.js` | T022, T034, T055, T064, T069 |
| `frontend/src/pages/FichaClientePage.jsx` y su prueba | T030, T037, T060, T064, T066, T069 |
| `frontend/src/App.jsx` | T025, T037, T057 |

### Dentro de cada historia

Pruebas primero (deben fallar) → modelos → servicios → rutas → interfaz → punto de control.

## Ejemplos en paralelo

```text
Fundamentos: T006, T007, T008, T012, T013 y T014 a la vez.
US1: T019 y T020; luego T022 y T024.
US2: T026, T027, T028, T029 y T030; después backend (T031–T033) y frontend (T034–T037) por separado.
US3: T038 a T042; T046 junto a T043–T045.
US4: T048, T049 y T050; T055 junto a T051–T054.
US5: T058, T059 y T060.
US6: T065 y T066.
Pulido: T070, T071 y T072.
```

## Estrategia de implementación

### MVP (US1 a US3)

La primera historia entrega solo el aviso; **el mínimo que cumple el objetivo
legal es US1 + US2 + US3**, todas de prioridad P1.

1. Fases 1 y 2.
2. US1 y validar: aviso público.
3. US2 y validar: alta con consentimiento.
4. US3 y validar: rostro y acceso con consentimiento.
5. **Detenerse y comprobar** los pasos 1, 2, 3 y 6 del flujo.

### Entrega incremental

Añadir US4 (personal), US5 (revocación) y US6 (consulta), ejecutando las pruebas
al cerrar cada una. El Sprint 6 (despliegue) necesita las seis historias y el
pulido.

## Notas

- Un commit por tarea o grupo lógico, con Conventional Commits en español.
- No editar las migraciones 001 a 004 ni una versión del aviso ya publicada.
- Al desplegar: aplicar la migración 005 **antes** que el código.
