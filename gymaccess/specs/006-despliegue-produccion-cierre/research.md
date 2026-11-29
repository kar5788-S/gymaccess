# Investigación: Despliegue en producción y cierre

**Fecha**: 2026-11-29 · **Especificación**: [spec.md](spec.md)

Los identificadores continúan la numeración de sprints anteriores a partir de `R-54`.
Los datos de proveedores provienen de búsquedas web hechas en esta fecha: deben
confirmarse en el panel al contratar.

## Estado encontrado en el código

| Hallazgo | Ubicación | Efecto en producción | Decisión |
|---|---|---|---|
| CORS fijo en `http://localhost:5173` | `backend/src/app.js` | El frontend publicado no puede conectarse | R-57 |
| `Admin1234` como valor por defecto y en el seed SQL | `backend/scripts/seed-admin.js`, `database/seeds/001_admin_inicial.sql` | Cuenta con contraseña conocida | R-61 |
| Comprobaciones estrictas solo con `NODE_ENV=production` | `backend/src/config/entorno.js` | Si falta, arranca con valores de desarrollo | R-58, R-59 |
| El frontend usa `localhost` si falta `VITE_API_URL` | `frontend/src/services/http.js` | Publicación apuntando a un entorno local | R-65 |
| Un fallo de red no se traduce | `frontend/src/services/http.js` | La persona ve un mensaje en inglés | R-65 |
| El registro de errores imprime el objeto completo | `backend/src/middlewares/error-handler.js` | Puede escribir cuerpos de solicitud o consultas con datos sensibles | R-62 |
| Un JSON mal formado responde 500 | `backend/src/middlewares/error-handler.js` | Código incorrecto y su cuerpo queda en el registro | R-62 |
| Fechas calculadas con la hora del proceso y de MySQL | servicios y `CURRENT_DATE` | En UTC, el día cambia a las 18:00 del centro de México | R-60 |
| Bloqueo por cuenta de 15 minutos; el conteo no se reinicia al vencer | `backend/src/services/auth.service.js` | Un solo fallo posterior vuelve a bloquear | R-63 |

## Decisiones

### R-54. Topología

- **Decisión**: frontend estático en Vercel (raíz `gymaccess/frontend`); backend y MySQL como dos servicios de un mismo proyecto de Railway (raíz del backend `gymaccess/backend`). El backend usa la red privada de Railway hacia MySQL. El proxy TCP público se activa solo para migrar y respaldar.
- **Motivo**: alojamiento ya decidido; la red privada no expone la base ni genera cargo por tráfico saliente.
- **Alternativas**: VPS con todo el stack (más configuración de TLS y servidor, inviable en el plazo).

### R-55. Versiones de ejecución

- **Decisión**: declarar `engines.node` = `22.x` en ambos `package.json`. Crear MySQL con la imagen `mysql:8.4` fijada **antes** de cargar datos.
- **Motivo**: según la documentación de Vercel, Node 20 ya no está disponible para compilar (disponibles 22, 24 y 26). La plantilla de MySQL de Railway puede desplegar 9.x y cambiar de versión con datos obliga a vaciar el volumen; el proyecto está probado para 8.x (`README.md`).
- **Riesgo**: las pruebas locales corren con Node 20.20.0. Una línea `22.x` es la de menor salto; se verifica con la compilación y el arranque reales.
- **Alternativas**: `>=20` (resolvería a la versión más nueva, sin probar).

### R-56. Costo y disponibilidad

- **Decisión**: Vercel plan gratuito (Hobby). Railway: comenzar con el crédito de prueba y revisar el consumo el 30-nov y antes del 8-dic; pasar al plan Hobby si no alcanza hasta el 15-dic (FR-035).
- **Datos**: la página de precios de Railway indica una prueba de 5 USD por única vez durante 30 días, un plan gratuito con 1 USD mensual de uso y un plan Hobby de 5 USD mensuales que incluye 5 USD de uso.
- **Riesgos**: la prueba caduca a los 30 días de creada la cuenta; en cuentas de prueba limitadas puede no generarse el proxy TCP, necesario para migrar y respaldar. Si ocurre, se contrata Hobby.

### R-57. CORS

- **Decisión**: variable `CORS_ORIGEN` con un único origen exacto (sin barra final). En producción es obligatoria y debe empezar por `https://`. En desarrollo, valor por defecto `http://localhost:5173`.
- **Motivo**: cumple RN-S6-03 y FR-010 con la dependencia `cors` ya instalada.
- **Alternativas**: lista de orígenes o comodín para vistas previas (amplía la exposición y no se pide).
- **Límite**: CORS solo restringe navegadores; la protección de datos sigue en la autenticación y los roles.

### R-58. Validación del entorno

- **Decisión**: en producción son obligatorias `DB_NOMBRE`, `DB_USUARIO`, `DB_CONTRASENA`, `JWT_SECRET`, `CORS_ORIGEN` y `TZ`. `JWT_SECRET` debe tener al menos 32 caracteres y ser distinto del de desarrollo. Los mensajes nombran la variable, nunca su valor.
- **Motivo**: FR-008, FR-009 y FR-036 ampliando `validarEntorno`, que ya existe y tiene pruebas.

### R-59. Verificación posterior al despliegue

- **Decisión**: endpoint público `GET /api/health` que informa estado, modo y conexión real a la base; se usa también como healthcheck de Railway. Un script `verify-deployment.mjs` comprueba desde fuera HTTPS, redirección, modo, base de datos, CORS, rechazo de credenciales de desarrollo, JSON mal formado, rutas internas y modelos faciales.
- **Motivo**: FR-007 y los casos límite de modo producción y base no disponible. Sin dependencias nuevas (`fetch` de Node).
- **Se verifica a mano**: registro de auditoría y cámara.

### R-60. Zona horaria

- **Decisión**: `TZ=America/Mexico_City` en el backend y, al abrir cada conexión del pool, fijar `time_zone` de la sesión de MySQL con el desfase que calcule el propio proceso.
- **Motivo**: una sola variable alinea JavaScript (`new Date()`) y SQL (`CURRENT_DATE`, `CURDATE()`, `CURRENT_TIMESTAMP`). El centro de México ya no usa horario de verano, así que el desfase es estable.
- **Alternativas**: convertir fechas en cada consulta (muchos cambios y riesgo); configurar la zona en el servidor MySQL (paso manual que no queda en el repositorio).

### R-61. Credenciales iniciales

- **Decisión**: el script de migración de producción aplica `001` a `005` y el seed `002`, y **nunca** el seed `001`. `seed-admin.js` exige, cuando el modo es producción o la base no es local, correo y contraseña propios de al menos 12 caracteres que cumplan la política vigente y no sean `Admin1234`. El seed SQL `001` se conserva para desarrollo con una advertencia.
- **Motivo**: FR-011 sin romper el entorno local ni los scripts de verificación existentes.
- **Cuentas de demostración**: las crea el administrador desde la aplicación; la longitud de 12 se verifica en la matriz (FR-012).

### R-62. Errores y registros

- **Decisión**: un JSON mal formado responde 400 con mensaje en español; el registro de errores escribe solo nombre, código, mensaje técnico saneado y pila, sin el cuerpo de la solicitud ni la consulta SQL. En errores de base de datos no se registra `sql` ni `sqlMessage`.
- **Motivo**: FR-013 y FR-016.

### R-63. Bloqueo de inicio de sesión

- **Decisión**: conservar el mecanismo por cuenta (`intentos_fallidos`, `bloqueado_hasta`), cambiar a 10 minutos y reiniciar el conteo cuando el bloqueo haya vencido.
- **Motivo**: decisión del 2026-11-29; cambio pequeño con pruebas existentes.
- **Riesgos aceptados**: un tercero puede bloquear una cuenta; la respuesta 423 revela que la cuenta existe. Ambos van a la deuda técnica.

### R-64. Respaldo y restauración

- **Decisión**: scripts en Node que invocan `mysqldump` y `mysql` locales (MySQL 8.0 instalado). Opciones: `--single-transaction --hex-blob --no-tablespaces --set-gtid-purged=OFF --routines --triggers`. La salida se escribe primero en un archivo temporal y se renombra solo si termina bien; se elimina la cláusula `DEFINER` para que la vista funcione al restaurar en otro servidor; se guarda un manifiesto con conteos por tabla. Destino obligatorio fuera del repositorio.
- **Revocaciones**: al restaurar sobre una base con datos, el script exporta antes las revocaciones biométricas y los rostros vigentes, restaura y vuelve a eliminar los rostros que ya no debían existir. Si la base actual se perdió, se exige confirmar la revisión manual.
- **Motivo**: FR-024 a FR-027 sin dependencias nuevas; `--hex-blob` protege el descriptor binario.
- **Riesgo**: cliente 8.0 contra servidor 8.4; lo cubre la restauración obligatoria (FR-026).
- **Alternativas**: respaldos del proveedor (quedan dentro del proveedor y pueden depender del plan).

### R-65. Frontend publicable

- **Decisión**: `vercel.json` en `gymaccess/frontend` con reescritura de cualquier ruta a `index.html`; la compilación falla en Vercel si `VITE_API_URL` falta, no es `https://` o apunta a `localhost`; el valor local por defecto queda solo en desarrollo; los fallos de red muestran el mensaje en español.
- **Motivo**: FR-002 y FR-003. La documentación de Vercel indica que una aplicación de una sola página necesita esa reescritura. Los modelos de `public/modelos` (13 MB) se publican con el sitio (FR-004).

### R-66. Rendimiento facial

- **Decisión**: script que genera unos 500 clientes con consentimiento, membresía y descriptor aleatorio en una base **local temporal**, envía 200 intentos al backend local y calcula el percentil 95. El script se niega a ejecutarse contra una base no local o cuyo nombre no termine en `_perf`.
- **Motivo**: SC-006 y FR-020. Mide el tiempo del servidor sin captura ni red externa.
- **Límite**: mide en el equipo de desarrollo, no en el hardware de Railway; se anota en la evidencia. Si no cumple, primero se revisa la consulta de descriptores (subconsulta por rostro).

### R-67. Matriz de pruebas

- **Decisión**: definición de 36 casos en [contracts/test-matrix.md](contracts/test-matrix.md); resultados en `docs/pruebas/matriz-pruebas.md` y capturas en `docs/pruebas/evidencias/`, sin credenciales ni datos personales reales.
- **Motivo**: FR-017 a FR-023.

## Fuentes consultadas

- [Precios de Railway](https://railway.com/pricing.md)
- [MySQL en Railway](https://docs.railway.com/databases/mysql)
- [Cambio de versión de MySQL en Railway (foro)](https://station.railway.com/questions/deploying-mysql-8-instead-of-mysql-9-d09c0ccb)
- [Vite en Vercel](https://vercel.com/docs/frameworks/frontend/vite)
- [Versiones de Node.js en Vercel](https://vercel.com/docs/functions/runtimes/node-js/node-js-versions)
- [Monorepositorios en Railway](https://docs.railway.com/guides/monorepo)
- [Node.js en Railpack](https://railpack.com/languages/node)
