# Modelo de datos — Sprint 5

**Fecha**: 2026-11-26 | **Especificación**: [spec.md](spec.md) | **Investigación**: [research.md](research.md)

Un cambio de estructura: la migración
`database/migrations/005_sprint5.sql` crea la tabla `consentimientos`. No altera
tablas existentes, no agrega seeds y no migra datos (R-56). InnoDB y `utf8mb4`.
Usa `CREATE TABLE IF NOT EXISTS` y se aplica después de la 004 (R-57).

## Tabla nueva: `consentimientos` (R-49)

Registro de eventos de solo inserción: la aplicación nunca ejecuta `UPDATE` ni
`DELETE` sobre ella.

| Columna | Tipo | Nulo | Descripción |
|---|---|---|---|
| `id` | `INT UNSIGNED AUTO_INCREMENT` | No | Clave primaria; define el orden de los eventos. |
| `cliente_id` | `INT UNSIGNED` | Sí | Titular cuando es un cliente. FK a `clientes(id)`. |
| `usuario_id` | `INT UNSIGNED` | Sí | Titular cuando es personal. FK a `usuarios(id)`. |
| `tipo` | `ENUM('datos_personales','datos_biometricos')` | No | Tipo de consentimiento. |
| `evento` | `ENUM('aceptacion','revocacion')` | No | Qué ocurrió. |
| `version_aviso` | `INT UNSIGNED` | Sí | Versión aceptada. En una revocación, la última aceptada; nula si nunca hubo aceptación. |
| `registrado_por` | `INT UNSIGNED` | No | Usuario que atendió u operó. FK a `usuarios(id)`. |
| `creado_en` | `DATETIME DEFAULT CURRENT_TIMESTAMP` | No | Fecha y hora del evento. |

### Índices

- `idx_consentimientos_cliente (cliente_id, tipo, id)`
- `idx_consentimientos_usuario (usuario_id, tipo, id)`
- `idx_consentimientos_registrado_por (registrado_por)`

### Restricciones

Las claves foráneas se declaran sin acciones `ON DELETE` ni `ON UPDATE`, requisito
de MySQL 8 para usar esas columnas en restricciones `CHECK`.

| Restricción | Regla |
|---|---|
| `chk_consentimientos_titular` | Exactamente uno de `cliente_id` y `usuario_id` tiene valor. |
| `chk_consentimientos_personal` | Si el titular es un usuario: `tipo = 'datos_personales'` y `evento = 'aceptacion'`. |
| `chk_consentimientos_revocacion` | `evento = 'revocacion'` solo con `tipo = 'datos_biometricos'`. |
| `chk_consentimientos_version` | Una `aceptacion` siempre tiene `version_aviso`. |

Requiere MySQL 8.0.16 o posterior para que las restricciones `CHECK` se
apliquen. El servicio valida las mismas reglas.

## Estado derivado

Para un titular y un tipo, sea `u` el evento de mayor `id`:

| Condición | Estado |
|---|---|
| No existe `u` | `pendiente` |
| `u.evento = 'revocacion'` | `revocado` |
| `u.evento = 'aceptacion'` y `u.version_aviso` = versión vigente | `vigente` |
| `u.evento = 'aceptacion'` y `u.version_aviso` ≠ versión vigente | `desactualizado` |

### Transiciones

| Desde | Suceso | Hacia |
|---|---|---|
| `pendiente` | aceptación | `vigente` |
| `pendiente` (con rostro anterior) | revocación | `revocado` |
| `vigente` | se publica una versión nueva | `desactualizado` |
| `vigente` o `desactualizado` | revocación | `revocado` |
| `desactualizado` | aceptación | `vigente` |
| `revocado` | aceptación | `vigente` |

La revocación solo existe para `datos_biometricos` y la ejecuta el
administrador.

### Efecto de cada estado

| Estado | Alta o registro facial | Identificación en el acceso | Personal usa módulos |
|---|---|---|---|
| `pendiente` | Exige aceptar | No (biométrico) | No |
| `vigente` | Permitido sin volver a pedirlo | Sí | Sí |
| `desactualizado` | Exige aceptar | Sí | No |
| `revocado` | Exige aceptar | No | No aplica |

## Reglas de escritura

El estado del cliente se vuelve a comprobar después del bloqueo; la baja usa el
mismo bloqueo.

- **Aceptación repetida**: si el último evento ya es una aceptación de la versión
  vigente, no se inserta otra fila (idempotencia).
- **Alta de cliente**: cliente, aceptación de `datos_personales` y auditoría en
  una transacción.
- **Registro facial**: bloqueo del cliente; aceptación biométrica (si hace
  falta), guardado del rostro y auditoría en una transacción.
- **Revocación**: bloqueo del cliente; se permite si el último evento biométrico
  es una aceptación o si existe un rostro almacenado. Inserta la revocación,
  borra la fila de `rostros` si existe y audita ambas acciones.
- **Baja de cliente**: actualización, borrado del rostro y, solo si había rostro,
  auditoría `eliminar_biometrico`, en una transacción. No inserta eventos de
  consentimiento.

## Tablas existentes

| Tabla | Cambio de estructura | Cambio de uso |
|---|---|---|
| `clientes` | Ninguno | Se bloquea la fila durante las operaciones de consentimiento. |
| `usuarios` | Ninguno | Titular y responsable de eventos. |
| `rostros` | Ninguno | El cotejo solo lee rostros con aceptación biométrica sin revocar (R-53); la revocación borra la fila. |
| `auditoria` | Ninguno | Módulo `consentimientos` con tres acciones nuevas (R-52). |
| `pagos`, `membresias`, `accesos` | Ninguno | Sin cambios: la revocación no los toca (FR-022). |

## Aviso de privacidad (archivo, no tabla)

`backend/src/privacidad/avisos/aviso-v<N>.json` (R-47):

| Campo | Tipo | Regla |
|---|---|---|
| `version` | entero ≥ 1 | Coincide con el `<N>` del nombre del archivo. |
| `fecha_publicacion` | texto `YYYY-MM-DD` | Obligatorio. |
| `titulo` | texto | No vacío. |
| `secciones` | lista no vacía | Cada una con `titulo` y `parrafos` (lista no vacía de textos). |

La versión 1 describe los datos que el sistema recaba hoy: de clientes, nombre
completo, teléfono, correo, notas, membresías, pagos, accesos y descriptor
facial (sensible); del personal, nombre, correo, contraseña protegida con hash y
rol. Incluye finalidades, conservación y eliminación, derechos del titular, el
medio para pedir la revocación biométrica y para presentar solicitudes sobre
datos personales, y la advertencia de que es una propuesta académica pendiente de
revisión.
