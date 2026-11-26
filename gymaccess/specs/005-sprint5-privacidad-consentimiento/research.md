# Investigación (Fase 0) — Sprint 5: aviso de privacidad y consentimiento

**Fecha**: 2026-11-26 | **Especificación**: [spec.md](spec.md)

Continúa la numeración de decisiones de los sprints anteriores (R-01 a R-46).
No quedan puntos marcados como `NEEDS CLARIFICATION`.

## R-47: Formato, ubicación y versionado del aviso

- **Decisión**: un archivo JSON por versión en
  `backend/src/privacidad/avisos/aviso-v<N>.json`, con `version` (entero),
  `fecha_publicacion` (`YYYY-MM-DD`), `titulo` y `secciones` (cada una con
  `titulo` y `parrafos` en texto plano). La versión vigente es el número mayor
  presente. El servicio lee y valida los archivos una vez y los conserva en
  memoria. Una prueba unitaria compara la huella SHA-256 del contenido
  canónico de cada versión publicada con una lista registrada en la propia
  prueba, para detectar ediciones de una versión ya publicada.
- **Justificación**: cumple la aclaración D-3 sin editor ni tablas; el JSON
  estructurado se muestra en React sin añadir un intérprete de Markdown
  (Principio III); la huella sobre el contenido canónico no depende de los
  finales de línea de Windows.
- **Alternativas**: Markdown (exige una dependencia o un intérprete propio);
  tabla en la base de datos (descartada en D-3); puntero explícito a la versión
  vigente (un segundo dato que puede quedar desincronizado).
- **Fallos**: si no se puede cargar ninguna versión, las operaciones que la
  necesitan responden `503 AVISO_NO_DISPONIBLE`. Esto incluye todos los módulos
  del personal, también el control de acceso, porque exigen la versión vigente
  (R-51). En producción el arranque se detiene antes; una vez cargado, el aviso
  permanece en memoria. Al publicar una versión nueva, el control de acceso
  responde `403 AVISO_NO_ACEPTADO` a cada usuario hasta que la acepte.

## R-48: Datos del responsable configurables

- **Decisión**: variables opcionales `PRIVACIDAD_RESPONSABLE_NOMBRE` y
  `PRIVACIDAD_RESPONSABLE_DOMICILIO`. El backend las entrega en un campo
  `responsable` separado del texto. Cada una que falte se sustituye por un
  marcador que dice expresamente que es ficticio.
- **Justificación**: aclaración D-5. Separarlas del texto mantiene intacta la
  huella de cada versión (R-47). No son secretos ni se vuelven obligatorias en
  producción, porque la especificación admite el marcador.
- **Alternativas**: marcadores `{{…}}` dentro del texto (mezcla configuración y
  contenido versionado); guardar los datos con cada consentimiento (descartado
  en la aclaración).

## R-49: Consentimientos como registro de eventos

- **Decisión**: una tabla nueva `consentimientos` de solo inserción. Cada fila
  es un evento (`aceptacion` o `revocacion`) de un titular y un tipo. El estado
  se deriva del último evento por titular y tipo (mayor `id`). No se alteran
  `clientes`, `usuarios` ni `rostros`.
- **Justificación**: FR-007 prohíbe sobrescribir; permite registrar la
  revocación de un rostro anterior al sprint que nunca tuvo aceptación; el
  historial cronológico (US6) es una consulta directa; la versión desactualizada
  aparece sola al publicar un archivo nuevo, sin actualizar filas.
- **Alternativas**: fila por aceptación con columnas `revocado_en` y
  `revocado_por` (exige `UPDATE` y no representa una revocación sin
  aceptación); columnas de estado en `clientes` y `usuarios` (pierde historial).

## R-50: Atomicidad y concurrencia

- **Decisión**: usar `conTransaccion` en el alta de cliente, el registro
  facial, el registro de un consentimiento, la revocación y la baja de cliente.
  Cuando la operación depende del estado previo, la primera sentencia de la
  transacción bloquea la fila del titular (`SELECT … FOR UPDATE`). Los modelos
  reciben la conexión como último parámetro opcional (patrón heredado
  `consultarCon` / `ejecutarCon`). El estado del cliente se vuelve a comprobar
  después del bloqueo; la baja usa el mismo bloqueo.
- **Justificación**: FR-011 y FR-021 exigen todo o nada. El bloqueo serializa
  revocación contra registro facial y evita aceptaciones duplicadas por doble
  envío. Con `REPEATABLE READ`, leer después del bloqueo ve los datos ya
  confirmados por la transacción que lo tenía.
- **Alternativas**: índice único sobre titular, tipo y versión (impediría
  aceptar de nuevo la misma versión tras una revocación); aislamiento
  `SERIALIZABLE` (más bloqueos sin necesidad).

## R-51: Control de consentimiento del personal

- **Decisión**: `authentication.js` exporta `autenticarToken` (solo valida el
  JWT) y `autenticar` pasa a ser la cadena `[autenticarToken,
  exigirAvisoAceptado]`. Solo las rutas de consentimiento propio usan
  `autenticarToken`. La comprobación aplica a `administrador`, `recepcionista`
  y `entrenador`, consulta la base en cada petición y responde
  `403 AVISO_NO_ACEPTADO`.
- **Justificación**: los 17 archivos de rutas ya usan `autenticar`, así que
  quedan protegidos sin tocarlos y cualquier ruta nueva queda cerrada por
  defecto (FR-018, RN-13). La consulta usa un índice y a la escala del proyecto
  no requiere caché.
- **Alternativas**: añadir el middleware ruta por ruta (fácil de olvidar);
  incluir la aceptación en el JWT (un token de 8 h quedaría obsoleto y
  obligaría a reemitirlo).
- **Efecto en pruebas**: las pruebas existentes usan tokens de personal. Un
  archivo de preparación de Vitest sustituirá por defecto el modelo de
  consentimientos con "versión vigente aceptada"; las pruebas del sprint lo
  reemplazan con su propio doble.

## R-52: Auditoría dentro de la transacción

- **Decisión**: las aceptaciones, revocaciones y eliminaciones biométricas se
  auditan dentro de la misma transacción, mediante una función nueva
  `registrarEnTransaccion` que no ignora los errores. Módulo `consentimientos`;
  acciones `aceptar_consentimiento`, `revocar_consentimiento` y
  `eliminar_biometrico`. La descripción identifica al titular por tipo e
  identificador (`cliente #12`), el tipo y la versión, sin nombre ni datos
  biométricos. El resto de la auditoría conserva su comportamiento actual.
- **Justificación**: FR-025 y SC-008 exigen el 100 %; la auditoría heredada
  (`registrar`) descarta los fallos en silencio.
- **Alternativas**: auditoría posterior "best effort" (puede perder eventos).
- **Consulta**: se reutiliza `GET /api/auditoria?modulo=consentimientos`. No se
  crea una pantalla de auditoría; la ficha muestra el historial de
  consentimientos (FR-023).

## R-53: Excluir rostros sin consentimiento en el control de acceso

- **Decisión**: `listarConDescriptor` devuelve solo los rostros activos cuyo
  último evento biométrico sea `aceptacion`, filtrando en SQL con una
  subconsulta correlacionada apoyada en el índice
  `(cliente_id, tipo, id)`.
- **Justificación**: los descriptores sin consentimiento ni siquiera se cargan
  en memoria (FR-016, D-2); falla cerrado; incluye las versiones
  desactualizadas, como indica la especificación. A unos 500 clientes se
  mantiene la meta heredada de validación facial en menos de 200 ms en el 95 %
  de los intentos.
- **Alternativas**: identificar y rechazar después (trata datos biométricos sin
  consentimiento); filtrar en JavaScript (carga descriptores no autorizados).
- No se agregan motivos de rechazo: el resultado es `rostro_no_identificado`.

## R-54: Contrato de consentimiento en las operaciones

- **Decisión**: `POST /api/clientes` y `POST /api/rostros` aceptan un objeto
  `consentimiento: { acepta, version_aviso }`. El servicio lo valida para
  responder con códigos propios: `CONSENTIMIENTO_REQUERIDO` y
  `VERSION_AVISO_DESACTUALIZADA`, ambos `400`. `acepta` debe ser exactamente
  `true`. En rostros el objeto solo es obligatorio si el cliente no tiene un
  consentimiento biométrico vigente. La revocación exige `confirmar: true`.
- **Justificación**: una sola petición permite la operación atómica; mismo
  patrón que `DESCRIPTOR_INVALIDO` (validación en el servicio) y que la
  confirmación de duplicados.
- **Alternativas**: dos llamadas (no es atómico); validar con
  `express-validator` (devolvería el código genérico `VALIDACION`).

## R-55: Interfaz de usuario

- **Decisión**:
  - Página pública `/privacidad`, disponible con y sin sesión.
  - Pie de la aplicación con enlace al aviso; todos los enlaces abren otra
    pestaña para no perder lo capturado.
  - Componente reutilizable de casilla de consentimiento: nunca marcada de
    antemano, texto dirigido al titular y deshabilitada si el aviso no carga.
    Tiene dos variantes: `cliente` (indica que el cliente debe marcarla
    personalmente) y `personal` (texto en primera persona para la aceptación
    propia).
  - El contexto de sesión consulta el consentimiento propio del personal; si
    está pendiente, se muestra la pantalla de aceptación en lugar de los
    módulos. Un `403 AVISO_NO_ACEPTADO` en cualquier llamada la activa también
    a media sesión.
  - La cámara se monta solo cuando hay consentimiento vigente o la casilla está
    marcada (desmontada equivale a apagada).
  - Página nueva de ficha del cliente `/clients/:id` (administrador y
    recepcionista), porque hoy solo existe la tabla de consulta.
- **Justificación**: FR-004, FR-012, FR-015, FR-018 y FR-023; reutiliza
  `react-router`, `apiFetch` y los estilos existentes sin dependencias nuevas.
- **Alternativas**: ventana modal para el aviso (más código y accesibilidad que
  resolver); mostrar los consentimientos dentro del formulario de edición por ID
  (no constituye una ficha consultable).

## R-56: Datos existentes y puesta en marcha

- **Decisión**: la migración `005_sprint5.sql` solo crea la tabla; no genera
  consentimientos para datos existentes ni borra rostros. No hay seeds nuevos.
- **Efectos esperados al desplegar**: el personal (incluida la cuenta inicial)
  debe aceptar el aviso en su siguiente uso; ningún rostro existente identifica
  hasta que el cliente consienta (D-2); la ficha de cada cliente existente
  muestra ambos consentimientos como pendientes.
- **Scripts heredados**: `scripts/verificar-quickstart*.mjs` crean datos sin
  consentimiento y dejarán de pasar contra una base con la migración 005. Se
  documentará que son verificaciones de sus sprints; no forman parte de
  `npm test`.

## R-57: Stack y motor de base de datos

- **Decisión**: conservar el stack actual (React con Vite, Express en ES Modules
  y MySQL) y entregar el cambio de estructura en `005_sprint5.sql`. La
  migración usa `CREATE TABLE IF NOT EXISTS`, como la 003, y no edita ninguna
  migración aplicada.
- **Comprobado el 2026-11-26**: Node.js 20.20.0, Express 4.22.3, `mysql2`
  3.24.5, React 18.3.1 y Vite 5.4.21; `backend/src` y `frontend/src` no usan
  `require` ni `module.exports`. El puerto 3306 configurado en `.env` lo
  atiende el servicio MySQL 8.0 (servidor 8.0.45).
- **Advertencia**: el equipo también tiene instalado XAMPP con MariaDB 10.4.27,
  que no estaba en ejecución. La migración y el cotejo se diseñan y validan
  para MySQL 8; confirmar la versión con `SELECT VERSION();` antes de aplicarla.
- **Pendiente**: la sentencia de creación no se ha ejecutado todavía contra el
  servidor; se comprueba al implementarla.
