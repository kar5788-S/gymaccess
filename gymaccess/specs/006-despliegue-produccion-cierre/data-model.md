# Modelo de datos: Despliegue en producción y cierre

Este sprint **no agrega ni modifica tablas, columnas ni migraciones**.

## Base de producción

| Orden | Archivo | Nota |
|---|---|---|
| 1 | `migrations/001_initial.sql` | `usuarios`, `clientes`, `tipos_membresia`, `membresias` y demás estructura inicial |
| 2 | `migrations/002_sprint2.sql` | Reconocimiento, accesos y auditoría |
| 3 | `migrations/003_sprint3.sql` | Entrenamiento y vista `estadisticas_dashboard` |
| 4 | `migrations/004_sprint4.sql` | Estado de pagos e índices; se aplica una sola vez |
| 5 | `migrations/005_sprint5.sql` | `consentimientos`; requiere MySQL 8.0.16 o posterior |
| 6 | `seeds/002_tipos_membresia.sql` | Planes de ejemplo |
| No aplicar | `seeds/001_admin_inicial.sql` | Contiene la contraseña de desarrollo (R-61) |

Reglas: la base debe estar vacía antes de empezar; si un paso falla, se vacía y
se repite desde la `001` (solo antes de la entrega).

## Bloqueo de inicio de sesión (columnas existentes de `usuarios`)

| Campo | Uso |
|---|---|
| `intentos_fallidos` | Fallos consecutivos de la cuenta |
| `bloqueado_hasta` | Fin del bloqueo; `NULL` sin bloqueo |

| Estado | Evento | Estado siguiente |
|---|---|---|
| Libre (0–4 fallos) | Contraseña incorrecta | Libre con un fallo más |
| Libre (4 fallos) | Contraseña incorrecta | Bloqueada 10 minutos |
| Libre | Contraseña correcta, cuenta activa | Libre con 0 fallos |
| Bloqueada | Cualquier intento | Bloqueada (respuesta 423) |
| Bloqueo vencido | Contraseña incorrecta | Libre con 1 fallo |
| Bloqueo vencido | Contraseña correcta, cuenta activa | Libre con 0 fallos |

## Artefactos fuera de la base

### Configuración de producción

Variables y reglas en [contracts/operations.md](contracts/operations.md).

### Respaldo

| Atributo | Regla |
|---|---|
| Archivo | `gymaccess-AAAAMMDD-HHMMSS.sql`, fuera del repositorio |
| Manifiesto | Mismo nombre con `.json`: fecha, base, versión del servidor y filas por tabla |
| Validez | Solo si `mysqldump` termina sin error y existe el manifiesto |
| Sensibilidad | Contiene datos personales, financieros y biométricos: acceso restringido |

Los conteos del manifiesto se toman junto al volcado; el respaldo se genera sin
actividad en el sistema para que coincidan (SC-008).

### Caso de prueba

| Atributo | Valores |
|---|---|
| ID | `CP-01` en adelante |
| Relación | Historia o requisito |
| Precondiciones, pasos, resultado esperado | Definidos antes de ejecutar |
| Resultado obtenido, evidencia, fecha, responsable | Se completan al ejecutar |
| Estado | `no ejecutado` → `aprobado` o `no aprobado`; un `no aprobado` puede volver a ejecutarse |
| Severidad | `crítica`, `mayor`, `menor` |
| Acción | Corregido y probado de nuevo, o deuda técnica |

### Paquete de entrega

Enlace a Notion, URL, credenciales por rol (canal privado), video de hasta 5
minutos y enlace a la matriz y al dictamen.
