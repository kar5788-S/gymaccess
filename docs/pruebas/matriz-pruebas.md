# Matriz de pruebas del Sprint 6

Definición: `gymaccess/specs/006-despliegue-produccion-cierre/contracts/test-matrix.md`.

- **Estado**: `no ejecutado`, `aprobado` o `no aprobado`.
- **Severidad si falla**: `crítica`, `mayor` o `menor`. Los críticos bloquean la entrega.
- **Entorno**: `P` producción; `L` local o de prueba.
- En las evidencias no incluya contraseñas, tokens ni datos personales reales.
- Los casos aprobados por el agente corresponden a código **sin commit**. Si el
  código cambia antes de entregar, repita CP-36 y los que se vean afectados.

## Resumen

| ID | Área | Entorno | Severidad | Estado |
|---|---|---|---|---|
| CP-01 | Despliegue | P | crítica | no ejecutado |
| CP-02 | Despliegue | P | crítica | no ejecutado |
| CP-03 | Despliegue | P | mayor | no ejecutado |
| CP-04 | Datos | P | crítica | no ejecutado |
| CP-05 | Seguridad | L | crítica | aprobado |
| CP-06 | Seguridad | P | crítica | no ejecutado |
| CP-07 | Seguridad | P y L | crítica | no ejecutado |
| CP-08 | Seguridad | P y L | crítica | no ejecutado |
| CP-09 | Seguridad | L | crítica | aprobado |
| CP-10 | Autenticación | P | crítica | no ejecutado |
| CP-11 | Autenticación | P | mayor | no ejecutado |
| CP-12 | Roles | P | crítica | no ejecutado |
| CP-13 | Roles | P | crítica | no ejecutado |
| CP-14 | Roles | P | crítica | no ejecutado |
| CP-15 | Roles | P | crítica | no ejecutado |
| CP-16 | Clientes | P | crítica | no ejecutado |
| CP-17 | Privacidad | P | crítica | no ejecutado |
| CP-18 | Membresías | P | crítica | no ejecutado |
| CP-19 | Membresías | P | mayor | no ejecutado |
| CP-20 | Pagos | P | crítica | no ejecutado |
| CP-21 | Adeudos | P | mayor | no ejecutado |
| CP-22 | Facial | P | crítica | no ejecutado |
| CP-23 | Facial | P | crítica | no ejecutado |
| CP-24 | Accesos | P | crítica | no ejecutado |
| CP-25 | Accesos | P | crítica | no ejecutado |
| CP-26 | Accesos | P | mayor | no ejecutado |
| CP-27 | Privacidad | P | crítica | no ejecutado |
| CP-28 | Reportes | P | mayor | no ejecutado |
| CP-29 | Reportes | P | menor | no ejecutado |
| CP-30 | Entrenamiento | P | mayor | no ejecutado |
| CP-31 | Dashboard | P | menor | no ejecutado |
| CP-32 | Auditoría | P | mayor | no ejecutado |
| CP-33 | Respaldo | P | crítica | no ejecutado |
| CP-34 | Respaldo | L | crítica | no ejecutado |
| CP-35 | Rendimiento | L | mayor | aprobado |
| CP-36 | Calidad | L | crítica | aprobado |

**Totales**: 36 casos · 4 aprobados · 0 no aprobados · 32 no ejecutados.

## Detalle

### CP-01 · Despliegue

| Campo | Valor |
|---|---|
| Historia o requisito | US1 · FR-001, FR-007 |
| Entorno | P |
| Precondiciones | Sistema publicado |
| Pasos | Abrir la URL del frontend; escribirla con `http://`; ejecutar `deploy:verify` (comprobaciones 1 y 2) |
| Resultado esperado | Abre por HTTPS sin advertencias; sin cifrar redirige a HTTPS |
| Resultado obtenido |  |
| Estado | no ejecutado |
| Evidencia |  |
| Severidad | crítica |
| Acción |  |
| Fecha |  |
| Responsable |  |

### CP-02 · Despliegue

| Campo | Valor |
|---|---|
| Historia o requisito | US1 · FR-007 |
| Entorno | P |
| Precondiciones | Backend publicado |
| Pasos | Abrir `<backend>/api/health` |
| Resultado esperado | Modo `produccion` y base `ok` |
| Resultado obtenido |  |
| Estado | no ejecutado |
| Evidencia |  |
| Severidad | crítica |
| Acción |  |
| Fecha |  |
| Responsable |  |

### CP-03 · Despliegue

| Campo | Valor |
|---|---|
| Historia o requisito | US1 · FR-003 |
| Entorno | P |
| Precondiciones | Sesión iniciada |
| Pasos | Abrir `/clients` y recargar; abrir `/reports` en una pestaña nueva |
| Resultado esperado | Se muestra la pantalla (o el inicio de sesión), sin «no encontrado» |
| Resultado obtenido |  |
| Estado | no ejecutado |
| Evidencia |  |
| Severidad | mayor |
| Acción |  |
| Fecha |  |
| Responsable |  |

### CP-04 · Datos

| Campo | Valor |
|---|---|
| Historia o requisito | US1 · FR-005 |
| Entorno | P |
| Precondiciones | Base de producción vacía |
| Pasos | `npm run db:migrate-production`; revisar `SHOW TABLES`, `SHOW INDEX` de pagos, membresias, accesos y rostros, y `SHOW CREATE TABLE consentimientos` |
| Resultado esperado | 15 tablas, vista `estadisticas_dashboard`, 6 índices del Sprint 4 y 4 restricciones `CHECK` |
| Resultado obtenido |  |
| Estado | no ejecutado |
| Evidencia |  |
| Severidad | crítica |
| Acción |  |
| Fecha |  |
| Responsable |  |

### CP-05 · Seguridad

| Campo | Valor |
|---|---|
| Historia o requisito | US2 · FR-008, FR-009, FR-036 |
| Entorno | L |
| Precondiciones | Código a entregar |
| Pasos | Arrancar con `NODE_ENV=production` sin cada variable obligatoria, con secreto débil, origen `http` y `TZ=UTC` |
| Resultado esperado | No arranca y explica el motivo en español sin mostrar valores |
| Resultado obtenido | No arranca en ningún caso y nombra la variable sin mostrar valores |
| Estado | aprobado |
| Evidencia | [verificación local](evidencias/verificacion-local.md) |
| Severidad | crítica |
| Acción | Ninguna |
| Fecha | 2026-11-29 |
| Responsable | Agente (Claude Code), por revisar |

### CP-06 · Seguridad

| Campo | Valor |
|---|---|
| Historia o requisito | US2 · FR-010 |
| Entorno | P |
| Precondiciones | Sistema publicado |
| Pasos | `deploy:verify`, comprobación 4 |
| Resultado esperado | Solo el origen del frontend está autorizado |
| Resultado obtenido |  |
| Estado | no ejecutado |
| Evidencia |  |
| Severidad | crítica |
| Acción |  |
| Fecha |  |
| Responsable |  |

### CP-07 · Seguridad

| Campo | Valor |
|---|---|
| Historia o requisito | US2 · FR-011 |
| Entorno | P y L |
| Precondiciones | Cuenta de producción creada |
| Pasos | Intentar entrar con `admin@gimnasio.test` / `Admin1234`; ejecutar el seed en modo producción con esa contraseña |
| Resultado esperado | Inicio rechazado; el seed se niega |
| Resultado obtenido |  |
| Estado | no ejecutado |
| Evidencia |  |
| Severidad | crítica |
| Acción |  |
| Fecha |  |
| Responsable |  |

### CP-08 · Seguridad

| Campo | Valor |
|---|---|
| Historia o requisito | US2 · FR-013, FR-016 |
| Entorno | P y L |
| Precondiciones | Sistema publicado |
| Pasos | `deploy:verify`, comprobación 6; revisar los registros del backend en Railway |
| Resultado esperado | 400 sin detalles; registros sin contraseñas, tokens ni descriptores |
| Resultado obtenido |  |
| Estado | no ejecutado |
| Evidencia |  |
| Severidad | crítica |
| Acción |  |
| Fecha |  |
| Responsable |  |

### CP-09 · Seguridad

| Campo | Valor |
|---|---|
| Historia o requisito | US2 · FR-014 |
| Entorno | L |
| Precondiciones | Repositorio completo |
| Pasos | `git ls-files` y búsqueda en `git log --all -p` de `.env`, secretos y respaldos |
| Resultado esperado | Sin secretos reales ni respaldos |
| Resultado obtenido | Sin secretos reales ni respaldos. Persiste la contraseña pública de desarrollo `Admin1234` |
| Estado | aprobado |
| Evidencia | [verificación local](evidencias/verificacion-local.md) |
| Severidad | crítica |
| Acción | Ninguna |
| Fecha | 2026-11-29 |
| Responsable | Agente (Claude Code), por revisar |

### CP-10 · Autenticación

| Campo | Valor |
|---|---|
| Historia o requisito | US1 · FR-015 |
| Entorno | P |
| Precondiciones | Cuenta de administrador |
| Pasos | Iniciar sesión, cerrar sesión e intentar con contraseña incorrecta |
| Resultado esperado | Entra y sale; el intento incorrecto se rechaza con mensaje genérico |
| Resultado obtenido |  |
| Estado | no ejecutado |
| Evidencia |  |
| Severidad | crítica |
| Acción |  |
| Fecha |  |
| Responsable |  |

### CP-11 · Autenticación

| Campo | Valor |
|---|---|
| Historia o requisito | US2 · FR-034 |
| Entorno | P |
| Precondiciones | Cuenta de prueba (no la del profesor) |
| Pasos | Fallar 5 veces; intentar con la correcta; esperar 10 minutos y entrar |
| Resultado esperado | Quinto fallo y siguientes bloqueados; tras 10 minutos entra |
| Resultado obtenido |  |
| Estado | no ejecutado |
| Evidencia |  |
| Severidad | mayor |
| Acción |  |
| Fecha |  |
| Responsable |  |

### CP-12 · Roles

| Campo | Valor |
|---|---|
| Historia o requisito | FR-015 |
| Entorno | P |
| Precondiciones | Cuenta de administrador |
| Pasos | Abrir Usuarios, Reportes y Auditoría |
| Resultado esperado | Acceso a los tres |
| Resultado obtenido |  |
| Estado | no ejecutado |
| Evidencia |  |
| Severidad | crítica |
| Acción |  |
| Fecha |  |
| Responsable |  |

### CP-13 · Roles

| Campo | Valor |
|---|---|
| Historia o requisito | FR-015 |
| Entorno | P |
| Precondiciones | Cuenta de recepcionista |
| Pasos | Registrar cliente y pago; abrir `/reports` y `/users`; llamar `GET /api/reports/financial` y `GET /api/usuarios` con su token |
| Resultado esperado | Opera clientes y pagos; sin reportes ni usuarios (403 en la API) |
| Resultado obtenido |  |
| Estado | no ejecutado |
| Evidencia |  |
| Severidad | crítica |
| Acción |  |
| Fecha |  |
| Responsable |  |

### CP-14 · Roles

| Campo | Valor |
|---|---|
| Historia o requisito | FR-015 |
| Entorno | P |
| Precondiciones | Entrenador con un cliente asignado |
| Pasos | Revisar Mi carga y su panel; llamar `GET /api/pagos` con su token |
| Resultado esperado | Solo su carga, sin cifras financieras; 403 |
| Resultado obtenido |  |
| Estado | no ejecutado |
| Evidencia |  |
| Severidad | crítica |
| Acción |  |
| Fecha |  |
| Responsable |  |

### CP-15 · Roles

| Campo | Valor |
|---|---|
| Historia o requisito | FR-015 |
| Entorno | P |
| Precondiciones | Cuenta de cliente vinculada a una ficha |
| Pasos | Revisar su información; llamar `GET /api/clientes/{id de otro}` con su token |
| Resultado esperado | Solo lo propio; 403 sin datos ajenos |
| Resultado obtenido |  |
| Estado | no ejecutado |
| Evidencia |  |
| Severidad | crítica |
| Acción |  |
| Fecha |  |
| Responsable |  |

### CP-16 · Clientes

| Campo | Valor |
|---|---|
| Historia o requisito | FR-015, FR-018 |
| Entorno | P |
| Precondiciones | Recepcionista o administrador |
| Pasos | Registrar un cliente ficticio marcando el consentimiento y modificar su teléfono |
| Resultado esperado | Se crea y se modifica con confirmación |
| Resultado obtenido |  |
| Estado | no ejecutado |
| Evidencia |  |
| Severidad | crítica |
| Acción |  |
| Fecha |  |
| Responsable |  |

### CP-17 · Privacidad

| Campo | Valor |
|---|---|
| Historia o requisito | FR-015 |
| Entorno | P |
| Precondiciones | Formulario de alta |
| Pasos | Intentar registrar sin marcar el consentimiento; enviar el alta por API sin `consentimiento` |
| Resultado esperado | Botón deshabilitado; `400 CONSENTIMIENTO_REQUERIDO` y no se crea |
| Resultado obtenido |  |
| Estado | no ejecutado |
| Evidencia |  |
| Severidad | crítica |
| Acción |  |
| Fecha |  |
| Responsable |  |

### CP-18 · Membresías

| Campo | Valor |
|---|---|
| Historia o requisito | FR-018 |
| Entorno | P |
| Precondiciones | Cliente ficticio |
| Pasos | Asignar una membresía y consultarla |
| Resultado esperado | Fechas y estado `activa` correctos |
| Resultado obtenido |  |
| Estado | no ejecutado |
| Evidencia |  |
| Severidad | crítica |
| Acción |  |
| Fecha |  |
| Responsable |  |

### CP-19 · Membresías

| Campo | Valor |
|---|---|
| Historia o requisito | FR-018 |
| Entorno | P |
| Precondiciones | Membresía con adeudo y otra pagada |
| Pasos | Renovar ambas |
| Resultado esperado | La pagada se renueva; la que tiene adeudo se bloquea con mensaje |
| Resultado obtenido |  |
| Estado | no ejecutado |
| Evidencia |  |
| Severidad | mayor |
| Acción |  |
| Fecha |  |
| Responsable |  |

### CP-20 · Pagos

| Campo | Valor |
|---|---|
| Historia o requisito | FR-018 |
| Entorno | P |
| Precondiciones | Membresía asignada |
| Pasos | Registrar un pago y consultarlo |
| Resultado esperado | Aparece en el historial y reduce el saldo |
| Resultado obtenido |  |
| Estado | no ejecutado |
| Evidencia |  |
| Severidad | crítica |
| Acción |  |
| Fecha |  |
| Responsable |  |

### CP-21 · Adeudos

| Campo | Valor |
|---|---|
| Historia o requisito | FR-018 |
| Entorno | P |
| Precondiciones | Cliente con pago parcial |
| Pasos | Administrador consulta adeudos |
| Resultado esperado | Saldo correcto |
| Resultado obtenido |  |
| Estado | no ejecutado |
| Evidencia |  |
| Severidad | mayor |
| Acción |  |
| Fecha |  |
| Responsable |  |

### CP-22 · Facial

| Campo | Valor |
|---|---|
| Historia o requisito | FR-015 |
| Entorno | P |
| Precondiciones | Cliente sin consentimiento biométrico |
| Pasos | Abrir su registro facial |
| Resultado esperado | La cámara no se activa sin marcar el consentimiento |
| Resultado obtenido |  |
| Estado | no ejecutado |
| Evidencia |  |
| Severidad | crítica |
| Acción |  |
| Fecha |  |
| Responsable |  |

### CP-23 · Facial

| Campo | Valor |
|---|---|
| Historia o requisito | FR-004, FR-018 |
| Entorno | P |
| Precondiciones | Integrante del equipo con consentimiento |
| Pasos | Registrar su rostro con la cámara |
| Resultado esperado | Modelos cargados y rostro guardado |
| Resultado obtenido |  |
| Estado | no ejecutado |
| Evidencia |  |
| Severidad | crítica |
| Acción |  |
| Fecha |  |
| Responsable |  |

### CP-24 · Accesos

| Campo | Valor |
|---|---|
| Historia o requisito | FR-018 |
| Entorno | P |
| Precondiciones | Rostro registrado y membresía vigente |
| Pasos | Intentar acceso |
| Resultado esperado | Autorizado |
| Resultado obtenido |  |
| Estado | no ejecutado |
| Evidencia |  |
| Severidad | crítica |
| Acción |  |
| Fecha |  |
| Responsable |  |

### CP-25 · Accesos

| Campo | Valor |
|---|---|
| Historia o requisito | FR-018 |
| Entorno | P |
| Precondiciones | Cliente con membresía vencida o suspendida; persona sin registro |
| Pasos | Intentar acceso con cada uno |
| Resultado esperado | Rechazados con su motivo |
| Resultado obtenido |  |
| Estado | no ejecutado |
| Evidencia |  |
| Severidad | crítica |
| Acción |  |
| Fecha |  |
| Responsable |  |

### CP-26 · Accesos

| Campo | Valor |
|---|---|
| Historia o requisito | FR-036 |
| Entorno | P |
| Precondiciones | Intentos de CP-24 y CP-25 |
| Pasos | Consultar el historial y comparar con el reloj local |
| Resultado esperado | Todos los intentos con fecha y hora del centro de México |
| Resultado obtenido |  |
| Estado | no ejecutado |
| Evidencia |  |
| Severidad | mayor |
| Acción |  |
| Fecha |  |
| Responsable |  |

### CP-27 · Privacidad

| Campo | Valor |
|---|---|
| Historia o requisito | FR-015 |
| Entorno | P |
| Precondiciones | Cliente con rostro, pagos y accesos |
| Pasos | Administrador revoca el consentimiento biométrico e intenta acceder |
| Resultado esperado | Rostro eliminado, acceso rechazado; pagos, membresías y accesos intactos |
| Resultado obtenido |  |
| Estado | no ejecutado |
| Evidencia |  |
| Severidad | crítica |
| Acción |  |
| Fecha |  |
| Responsable |  |

### CP-28 · Reportes

| Campo | Valor |
|---|---|
| Historia o requisito | FR-018 |
| Entorno | P |
| Precondiciones | Pagos registrados |
| Pasos | Generar el reporte financiero y exportar PDF y CSV |
| Resultado esperado | Total solo con confirmados; archivos iguales a la pantalla |
| Resultado obtenido |  |
| Estado | no ejecutado |
| Evidencia |  |
| Severidad | mayor |
| Acción |  |
| Fecha |  |
| Responsable |  |

### CP-29 · Reportes

| Campo | Valor |
|---|---|
| Historia o requisito | FR-018, FR-036 |
| Entorno | P |
| Precondiciones | Accesos y una membresía que vence en 5 días o menos |
| Pasos | Generar reporte de accesos y ver alertas |
| Resultado esperado | Detalle y horas pico correctos; alerta destacada |
| Resultado obtenido |  |
| Estado | no ejecutado |
| Evidencia |  |
| Severidad | menor |
| Acción |  |
| Fecha |  |
| Responsable |  |

### CP-30 · Entrenamiento

| Campo | Valor |
|---|---|
| Historia o requisito | FR-018 |
| Entorno | P |
| Precondiciones | Perfil de entrenador |
| Pasos | Asignar entrenador, crear rutina y progreso; entrar como cliente |
| Resultado esperado | El cliente ve su rutina y evolución |
| Resultado obtenido |  |
| Estado | no ejecutado |
| Evidencia |  |
| Severidad | mayor |
| Acción |  |
| Fecha |  |
| Responsable |  |

### CP-31 · Dashboard

| Campo | Valor |
|---|---|
| Historia o requisito | FR-018 |
| Entorno | P |
| Precondiciones | Datos cargados |
| Pasos | Abrir el dashboard como administrador y como entrenador |
| Resultado esperado | Indicadores por rol; sin finanzas para el entrenador |
| Resultado obtenido |  |
| Estado | no ejecutado |
| Evidencia |  |
| Severidad | menor |
| Acción |  |
| Fecha |  |
| Responsable |  |

### CP-32 · Auditoría

| Campo | Valor |
|---|---|
| Historia o requisito | FR-015 |
| Entorno | P |
| Precondiciones | Casos anteriores ejecutados |
| Pasos | Administrador consulta la auditoría |
| Resultado esperado | Constan las acciones hechas en producción |
| Resultado obtenido |  |
| Estado | no ejecutado |
| Evidencia |  |
| Severidad | mayor |
| Acción |  |
| Fecha |  |
| Responsable |  |

### CP-33 · Respaldo

| Campo | Valor |
|---|---|
| Historia o requisito | US4 · FR-024, FR-025 |
| Entorno | P |
| Precondiciones | Proxy activo, sin actividad |
| Pasos | `npm run db:backup -- --out <carpeta>`; repetir con credencial errónea |
| Resultado esperado | Respaldo con manifiesto fuera del repositorio; el fallo no deja copia |
| Resultado obtenido |  |
| Estado | no ejecutado |
| Evidencia |  |
| Severidad | crítica |
| Acción |  |
| Fecha |  |
| Responsable |  |

### CP-34 · Respaldo

| Campo | Valor |
|---|---|
| Historia o requisito | US4 · FR-026, FR-027, SC-008 |
| Entorno | L |
| Precondiciones | Respaldo de producción |
| Pasos | Restaurar en base vacía midiendo el tiempo; revocar un rostro y restaurar con `--overwrite` |
| Resultado esperado | Conteos iguales en menos de 30 minutos; el rostro no reaparece |
| Resultado obtenido |  |
| Estado | no ejecutado |
| Evidencia |  |
| Severidad | crítica |
| Acción |  |
| Fecha |  |
| Responsable |  |

### CP-35 · Rendimiento

| Campo | Valor |
|---|---|
| Historia o requisito | SC-006 |
| Entorno | L |
| Precondiciones | Base local `gymaccess_perf` migrada |
| Pasos | `npm run perf:access` |
| Resultado esperado | p95 < 200 ms con unos 500 rostros (no bloqueante) |
| Resultado obtenido | p95 48.0 ms (p50 33.4, máx. 171.0) con 500 rostros, en equipo de desarrollo |
| Estado | aprobado |
| Evidencia | [verificación local](evidencias/verificacion-local.md) |
| Severidad | mayor |
| Acción | Ninguna |
| Fecha | 2026-11-29 |
| Responsable | Agente (Claude Code), por revisar |

### CP-36 · Calidad

| Campo | Valor |
|---|---|
| Historia o requisito | FR-022 |
| Entorno | L |
| Precondiciones | Código a entregar |
| Pasos | `npm test` en backend y frontend; `npm run build` |
| Resultado esperado | 0 fallos |
| Resultado obtenido | Backend 459/459 (47 archivos), frontend 87/87 (21 archivos) y compilación correcta |
| Estado | aprobado |
| Evidencia | [verificación local](evidencias/verificacion-local.md) |
| Severidad | crítica |
| Acción | Ninguna |
| Fecha | 2026-11-29 |
| Responsable | Agente (Claude Code), por revisar |

## Anexo: escenarios pendientes de sprints anteriores (FR-019)

Solo cuatro escenarios del Sprint 4 están cubiertos por completo por un caso ya
ejecutado. En los demás, cambie el estado únicamente cuando un caso cubra
**todo** el escenario: la columna «Caso relacionado» es una referencia y no
cuenta como cobertura.

### Sprint 1 (T051)

El escenario 3 describe el bloqueo anterior de 15 minutos; desde el Sprint 6 son 10.

| N.º | Escenario | Caso relacionado | Estado | Motivo |
|---|---|---|---|---|
| 1 | Login correcto | CP-10 | no ejecutado | Pendiente: matriz esencial priorizada por el plazo |
| 2 | Credenciales inválidas | CP-10 | no ejecutado | Pendiente: matriz esencial priorizada por el plazo |
| 3 | Bloqueo por fallos | CP-11 | no ejecutado | Pendiente: matriz esencial priorizada por el plazo |
| 4 | Crear usuario | CP-12 | no ejecutado | Pendiente: matriz esencial priorizada por el plazo |
| 5 | Política de contraseña | — | no ejecutado | Pendiente: matriz esencial priorizada por el plazo |
| 6 | Gestión exclusiva de admin | CP-13 | no ejecutado | Pendiente: matriz esencial priorizada por el plazo |
| 7 | Registrar cliente | CP-16 | no ejecutado | Pendiente: matriz esencial priorizada por el plazo |
| 8 | Cliente duplicado | — | no ejecutado | Pendiente: matriz esencial priorizada por el plazo |
| 9 | Vista del entrenador | CP-14 | no ejecutado | Pendiente: matriz esencial priorizada por el plazo |
| 10 | Cliente ve lo propio | CP-15 | no ejecutado | Pendiente: matriz esencial priorizada por el plazo |
| 11 | Sin eliminación física | — | no ejecutado | Pendiente: matriz esencial priorizada por el plazo |
| 12 | Contraseñas protegidas | — | no ejecutado | Pendiente: matriz esencial priorizada por el plazo |
| 13 | Sesión expirada | — | no ejecutado | Pendiente: matriz esencial priorizada por el plazo |
| 14 | Acceso a BD | CP-09 | no ejecutado | Pendiente: matriz esencial priorizada por el plazo |

### Sprint 4 (T044)

Fuente: quickstart del Sprint 4.

| N.º | Escenario | Caso relacionado | Estado | Motivo |
|---|---|---|---|---|
| 1 | Reporte financiero completo | CP-28 | no ejecutado | Pendiente: matriz esencial priorizada por el plazo |
| 2 | Pagos no confirmados | CP-28 | no ejecutado | Pendiente: matriz esencial priorizada por el plazo |
| 3 | Suma de subtotales | — | no ejecutado | Pendiente: matriz esencial priorizada por el plazo |
| 4 | Rango invertido | — | no ejecutado | Pendiente: matriz esencial priorizada por el plazo |
| 5 | Periodo sin registros | — | no ejecutado | Pendiente: matriz esencial priorizada por el plazo |
| 6 | Denegación financiera | CP-13 | no ejecutado | Pendiente: matriz esencial priorizada por el plazo |
| 7 | Auditoría de reportes | CP-32 | no ejecutado | Pendiente: matriz esencial priorizada por el plazo |
| 8 | Membresía por vencer | CP-29 | no ejecutado | Pendiente: matriz esencial priorizada por el plazo |
| 9 | Vence hoy mismo | — | no ejecutado | Pendiente: matriz esencial priorizada por el plazo |
| 10 | Estados que no alertan | — | no ejecutado | Pendiente: matriz esencial priorizada por el plazo |
| 11 | Varias membresías activas | — | no ejecutado | Pendiente: matriz esencial priorizada por el plazo |
| 12 | Panel sin alertas | — | no ejecutado | Pendiente: matriz esencial priorizada por el plazo |
| 13 | Destacado amarillo | CP-29 | no ejecutado | Pendiente: matriz esencial priorizada por el plazo |
| 14 | Roles denegados en alertas | — | no ejecutado | Pendiente: matriz esencial priorizada por el plazo |
| 15 | Reporte de accesos | CP-29 | no ejecutado | Pendiente: matriz esencial priorizada por el plazo |
| 16 | Horas pico | CP-29 | no ejecutado | Pendiente: matriz esencial priorizada por el plazo |
| 17 | Filtro por cliente | — | no ejecutado | Pendiente: matriz esencial priorizada por el plazo |
| 18 | Intento no identificado | — | no ejecutado | Pendiente: matriz esencial priorizada por el plazo |
| 19 | Accesos sin datos | — | no ejecutado | Pendiente: matriz esencial priorizada por el plazo |
| 20 | Recepcionista sin reporte | — | no ejecutado | Pendiente: matriz esencial priorizada por el plazo |
| 21 | Entrenador y cliente sin reporte | — | no ejecutado | Pendiente: matriz esencial priorizada por el plazo |
| 22 | Exportar PDF | CP-28 | no ejecutado | Pendiente: matriz esencial priorizada por el plazo |
| 23 | Exportar CSV (Excel) | CP-28 | no ejecutado | Pendiente: matriz esencial priorizada por el plazo |
| 24 | Exportar sin registros | — | no ejecutado | Pendiente: matriz esencial priorizada por el plazo |
| 25 | Sin archivos en el servidor | — | no ejecutado | Pendiente: matriz esencial priorizada por el plazo |
| 26 | Roles sin exportación | — | no ejecutado | Pendiente: matriz esencial priorizada por el plazo |
| 27 | Rendimiento de reportes | — | no ejecutado | Pendiente: matriz esencial priorizada por el plazo |
| 28 | Validación facial | CP-35 | aprobado | Cubierto por CP-35 (2026-11-29) |
| 29 | Producción incompleta | CP-05 | aprobado | Cubierto por CP-05 (2026-11-29) |
| 30 | Sin secretos en el repositorio | CP-09 | aprobado | Cubierto por CP-09 (2026-11-29) |
| 31 | Proceso de compilación | — | no ejecutado | Pendiente: matriz esencial priorizada por el plazo |
| 32 | Índices creados | CP-04 | no ejecutado | Pendiente: matriz esencial priorizada por el plazo |
| 33 | Pruebas automatizadas | CP-36 | aprobado | Cubierto por CP-36 (2026-11-29) |
| 34 | Demostración completa | — | no ejecutado | Pendiente: matriz esencial priorizada por el plazo |

### Sprint 5 (T074)

Fuente: quickstart del Sprint 5, sección «Escenarios de validación».

| N.º | Escenario | Caso relacionado | Estado | Motivo |
|---|---|---|---|---|
| 1 | El enlace del pie funciona en el inicio de sesión y dentro de la aplicación. | — | no ejecutado | Pendiente: matriz esencial priorizada por el plazo |
| 2 | Abrir el aviso desde el alta con datos escritos no los borra. | — | no ejecutado | Pendiente: matriz esencial priorizada por el plazo |
| 3 | Con `PRIVACIDAD_RESPONSABLE_NOMBRE` y `…_DOMICILIO` definidas, aparecen esos datos; qui… | — | no ejecutado | Pendiente: matriz esencial priorizada por el plazo |
| 4 | Primer inicio del administrador: pantalla de aceptación; ningún módulo accesible. | — | no ejecutado | Pendiente: matriz esencial priorizada por el plazo |
| 5 | Sin aceptar, `GET /api/clientes` responde `403 AVISO_NO_ACEPTADO`. | — | no ejecutado | Pendiente: matriz esencial priorizada por el plazo |
| 6 | "Cerrar sesión" desde la pantalla de aceptación no registra nada. | — | no ejecutado | Pendiente: matriz esencial priorizada por el plazo |
| 7 | Tras aceptar, se entra al sistema; al volver a iniciar sesión no se pide. | — | no ejecutado | Pendiente: matriz esencial priorizada por el plazo |
| 8 | Un usuario con rol `cliente` entra sin pantalla de aceptación. | — | no ejecutado | Pendiente: matriz esencial priorizada por el plazo |
| 9 | `POST /api/privacidad/mi-consentimiento` repetido responde `200` sin fila nueva. | — | no ejecutado | Pendiente: matriz esencial priorizada por el plazo |
| 10 | `acepta: false` → `400 CONSENTIMIENTO_REQUERIDO`. | CP-17 | no ejecutado | Pendiente: matriz esencial priorizada por el plazo |
| 11 | `version_aviso: 99` → `400 VERSION_AVISO_DESACTUALIZADA`. | — | no ejecutado | Pendiente: matriz esencial priorizada por el plazo |
| 12 | Posible duplicado: confirmar y reenviar con la casilla marcada crea un solo cliente y u… | — | no ejecutado | Pendiente: matriz esencial priorizada por el plazo |
| 13 | Editar un cliente previo sin consentimiento está permitido y la ficha advierte que está… | — | no ejecutado | Pendiente: matriz esencial priorizada por el plazo |
| 14 | Regularizar datos personales desde la ficha lo deja vigente. | — | no ejecutado | Pendiente: matriz esencial priorizada por el plazo |
| 15 | El cliente previo intenta acceder: rechazado, `rostro_no_identificado`, registrado en e… | — | no ejecutado | Pendiente: matriz esencial priorizada por el plazo |
| 16 | `POST /api/rostros` sin consentimiento → `400`; la tabla `rostros` no cambia. | CP-22 | no ejecutado | Pendiente: matriz esencial priorizada por el plazo |
| 17 | En su registro facial, marcar la casilla y registrar sin recapturar: vuelve a ser ident… | — | no ejecutado | Pendiente: matriz esencial priorizada por el plazo |
| 18 | Reemplazar el rostro de un cliente vigente no pide casilla y muestra versión y fecha. | — | no ejecutado | Pendiente: matriz esencial priorizada por el plazo |
| 19 | Marcar la casilla de un cliente sin rostro y salir sin guardar no crea consentimiento. | — | no ejecutado | Pendiente: matriz esencial priorizada por el plazo |
| 20 | Cancelar la confirmación no cambia nada. | — | no ejecutado | Pendiente: matriz esencial priorizada por el plazo |
| 21 | Recepción, entrenador y cliente reciben `403` al revocar. | CP-27 | no ejecutado | Pendiente: matriz esencial priorizada por el plazo |
| 22 | Revocar dos veces: la segunda responde `409 SIN_CONSENTIMIENTO_REVOCABLE`. | — | no ejecutado | Pendiente: matriz esencial priorizada por el plazo |
| 23 | Revocar un rostro previo nunca consentido lo elimina y el estado queda `revocado`. | — | no ejecutado | Pendiente: matriz esencial priorizada por el plazo |
| 24 | Tras revocar, volver a capturar exige la casilla y conserva la revocación en el historial. | — | no ejecutado | Pendiente: matriz esencial priorizada por el plazo |
| 25 | Recepción ve estados, no historial (`403`); el entrenador no ve nada (`403`). | — | no ejecutado | Pendiente: matriz esencial priorizada por el plazo |
| 26 | Dar de baja un cliente con rostro genera `eliminar_biometrico` en auditoría. | — | no ejecutado | Pendiente: matriz esencial priorizada por el plazo |
| 27 | `GET /api/auditoria?modulo=consentimientos` muestra aceptaciones, revocaciones y elimin… | CP-32 | no ejecutado | Pendiente: matriz esencial priorizada por el plazo |
| 28 | Ninguna respuesta de los pasos anteriores contiene `descriptor`. | — | no ejecutado | Pendiente: matriz esencial priorizada por el plazo |
| 29 | Añadir `aviso-v2.json` y reiniciar el backend: `/privacidad` muestra la versión 2. | — | no ejecutado | Pendiente: matriz esencial priorizada por el plazo |
| 30 | El personal debe aceptar de nuevo, también a media sesión; las filas de la versión 1 se… | — | no ejecutado | Pendiente: matriz esencial priorizada por el plazo |
| 31 | Un cliente con biométrico de la versión 1 aparece desactualizado, la ficha lo advierte,… | — | no ejecutado | Pendiente: matriz esencial priorizada por el plazo |
| 32 | Un formulario de alta abierto antes del reinicio responde `VERSION_AVISO_DESACTUALIZADA… | — | no ejecutado | Pendiente: matriz esencial priorizada por el plazo |
| 33 | Ejecutar `CREATE TRIGGER prueba_fallo_alta BEFORE INSERT ON consentimientos FOR EACH RO… | — | no ejecutado | Pendiente: matriz esencial priorizada por el plazo |
| 34 | Ejecutar `CREATE TRIGGER prueba_fallo_revocacion BEFORE DELETE ON rostros FOR EACH ROW … | — | no ejecutado | Pendiente: matriz esencial priorizada por el plazo |
