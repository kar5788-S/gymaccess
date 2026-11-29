# Auditoría del código y dictamen de producción

- **Fecha**: 2026-11-29
- **Alcance**: `gymaccess/backend/src`, `gymaccess/backend/scripts` y
  `gymaccess/frontend/src`; cambios del Sprint 6 sin commit sobre `71117a0`
- **Auditó**: agente (Claude Code). Requiere revisión de la persona responsable;
  parte del código auditado lo escribió el mismo agente en este sprint.

## 1. Resultados

| Criterio | Resultado | Evidencia |
|---|---|---|
| Módulos ES | Cumple | Sin `require(` ni `module.exports` en las carpetas auditadas |
| Validación de entradas | **Observación** | `usuario_id` de clientes sin validar (D-16) |
| Consultas parametrizadas | Cumple | Las interpolaciones de `models/` solo insertan fragmentos fijos del código, marcadores `?` o nombres de columna filtrados por listas permitidas; los valores viajan como parámetros |
| Secretos | Cumple con observación | Ver [verificación local](pruebas/evidencias/verificacion-local.md). Persiste la contraseña pública de desarrollo `Admin1234`, rechazada en producción |
| Manejo de errores | Cumple tras corregir | Antes se registraba el error completo y un JSON inválido respondía 500; corregido con pruebas |
| Permisos en el servidor | Cumple (revisión estática) | Los routers protegidos usan `autenticar` y `autorizar`; consentimientos hereda la autenticación del router de clientes. Solo `login`, `health` y las rutas públicas del aviso no exigen sesión. Falta comprobarlo en producción (CP-12 a CP-15) |
| Configuración de producción | Cumple (local) | CP-05; CORS, zona horaria y credenciales probados |
| Rendimiento | Cumple en local | p95 de 48 ms con 500 rostros (CP-35) |
| Pruebas | Cumple | 459 del backend y 87 del frontend aprobadas (CP-36) |
| Dependencias | **Observaciones** | Ver sección 2 |

### Planes de ejecución (`EXPLAIN`, base de medición)

| Consulta | Índice usado | Observación |
|---|---|---|
| Descriptores para el cotejo | `idx_consentimientos_cliente` en la subconsulta | Recorre `rostros` completo (necesario: se comparan todos) y ordena una fila por rostro |
| Pagos por periodo | `idx_pagos_fecha` | La tabla de prueba no tenía pagos |
| Accesos por periodo | Ninguno elegido | Casi todas las filas de prueba caían en el rango; hay índices disponibles |
| Membresías por vencer | `idx_membresias_vencimiento` | Correcto |
| Membresía vigente de un cliente | `idx_membresias_cliente` | Ordenación en memoria de pocas filas |

Estos planes no equivalen a la medición de reportes en menos de 5 segundos
(Sprint 4), que no se ejecutó.

## 2. Dependencias (`npm audit --omit=dev`)

| Paquete | Severidad | Origen | Valoración | Acción propuesta |
|---|---|---|---|---|
| `body-parser` 1.20.8 | Alta | Express | Denegación de servicio en solicitudes comprimidas; afecta al servidor expuesto | `npm audit fix` (sin cambio mayor) y repetir pruebas |
| `qs` 6.16.0 | Moderada | Express | Denegación de servicio en un uso concreto | Incluida en la anterior |
| `tar`, `@mapbox/node-pre-gyp`, `bcrypt` 5.1.1 | Crítica / alta | Instalación de `bcrypt` | Afectan a la extracción de archivos durante la instalación, no a las solicitudes | `bcrypt` 6 es un cambio mayor: posponer |
| `react-router-dom` 6.30.6 | Moderada | Frontend | Redirección abierta y un fallo de renderizado en servidor (que no se usa) | Versión 7 es un cambio mayor: posponer |

**Ninguna actualización se ha aplicado**: requiere autorización.

## 3. Deuda técnica y riesgos aceptados

| # | Elemento | Riesgo | Tipo |
|---|---|---|---|
| D-01 | Modo offline, caché y cola local (GYM-12) | El gimnasio no opera sin internet | Aceptado; trabajo futuro |
| D-02 | Bloqueo por cuenta | Un tercero puede bloquear una cuenta 10 minutos | Aceptado |
| D-03 | Respuesta 423 del bloqueo | Revela que la cuenta existe | Aceptado |
| D-04 | Sin límite de intentos por origen | Se pueden probar muchas cuentas | Deuda |
| D-05 | Sin cabeceras de seguridad adicionales | Menor protección en el navegador; `X-Powered-By` visible | Deuda |
| D-06 | Sesión en `localStorage` y token válido 8 horas | Deshabilitar una cuenta no cierra sesiones abiertas | Deuda |
| D-07 | Usuario de base de datos con privilegios amplios | Mayor impacto ante una intrusión | Deuda |
| D-08 | Dependencias con avisos (sección 2) | Ver tabla | Pendiente de decisión |
| D-09 | Matriz esencial parcial respecto a sprints anteriores | Escenarios sin ejecutar | Declarado en el anexo de la matriz |
| D-10 | Rendimiento medido en el equipo de desarrollo | Puede diferir en Railway | Deuda |
| D-11 | Pruebas locales con Node 20 y producción con Node 22 | Diferencias de entorno | Verificar en la publicación |
| D-12 | Respaldos manuales | Se pueden olvidar | Aceptado hasta la exposición |
| D-13 | Paquete del frontend mayor de 500 kB | Carga inicial lenta | Deuda |
| D-14 | `verificar-quickstart*.mjs` fallan con la migración 005 | Herramientas de verificación obsoletas | Deuda |
| D-15 | Constitución sin ratificar (hosting y alcances de Sprints 3 y 5) | Gobernanza pendiente | Requiere al equipo |
| D-16 | La API de clientes acepta `usuario_id` sin validar que la cuenta exista con rol `cliente`; la interfaz no permite vincularla | Un administrador o recepcionista puede vincular una cuenta equivocada y exponerle una ficha ajena | Deuda |

Añada aquí los casos no críticos que queden `no aprobado` en la matriz.

## 4. Dictamen

**Pendiente.** No se puede emitir hasta ejecutar la matriz sobre el sistema
desplegado (tarea T043).

Valoración provisional del código: **apto con observaciones**, sujeta a que los
casos críticos de producción se aprueben y a decidir sobre `body-parser`.

| Campo | Valor |
|---|---|
| Dictamen final (`apto`, `apto con observaciones`, `no apto`) | _pendiente_ |
| Justificación | _pendiente_ |
| Fecha y responsable | _pendiente_ |

Criterio: **no apto** si queda un caso crítico sin aprobar; **apto con
observaciones** si todos los críticos están aprobados y queda deuda; **apto** si
además no quedan observaciones de seguridad.
