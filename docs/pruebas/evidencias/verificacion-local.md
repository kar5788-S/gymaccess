# Verificación local del Sprint 6

- **Fecha**: 2026-11-29
- **Código**: rama `feature/sprint-6-despliegue`, cambios del Sprint 6 **sin commit** sobre `71117a0`
- **Entorno**: Windows 11, AMD Athlon Gold 3150U, 6 GB, Node.js 20.20.0, MySQL 8.0.45
- **Base de datos**: instancia temporal creada solo para estas pruebas, con datos
  ficticios. No se usó la base local del proyecto ni su `.env`.
- **Ejecutó**: agente (Claude Code). Pendiente de revisión por la persona responsable.

Nada de esto sustituye las pruebas sobre el sistema desplegado.

## Suites automatizadas (CP-36)

| Verificación | Resultado |
|---|---|
| `npm test` en el backend | 47 archivos, 459 pruebas aprobadas (línea base: 403) |
| `npm test` en el frontend | 21 archivos, 87 pruebas aprobadas (línea base: 77) |
| `npm run build` | Correcta |
| Compilación con `VERCEL=1` sin `VITE_API_URL` | Falla con el mensaje esperado |
| Compilación con `VERCEL=1` y una dirección `https` | Correcta; el resultado no contiene `localhost:4000` |

## Arranque en modo producción (CP-05)

| Caso | Resultado |
|---|---|
| Sin `TZ` | No arranca: «Faltan estas variables: TZ» |
| Sin `DB_NOMBRE`, `DB_USUARIO`, `DB_CONTRASENA`, `JWT_SECRET` o `CORS_ORIGEN` | No arranca y nombra la variable (ver nota) |
| `TZ=UTC` | No arranca: «TZ debe ser America/Mexico_City» |
| Secreto corto o igual al de desarrollo | No arranca y lo explica, sin mostrar el valor |
| Origen con `http` | No arranca y lo explica |

Nota: los casos «sin variable» se ejecutaron en Git Bash, que además omite `TZ`;
cada mensaje nombró la variable retirada junto con `TZ`. Los demás casos se
ejecutaron en PowerShell.

## Migración y cuenta administradora

- Base vacía: seis archivos aplicados, 15 tablas y la vista `estadisticas_dashboard`.
- Segunda ejecución: se niega porque la base ya tiene tablas.
- Cuenta en producción sin credenciales o con `Admin1234`: rechazada. Con
  credenciales propias: creada.

## `deploy:verify`

Las 8 comprobaciones aprobadas contra el backend en modo producción y la
compilación del frontend servida en local. **HTTPS y la redirección se
simularon**; el enrutado de Vercel (`vercel.json`) no se puede probar en local.

## Zona horaria, bloqueo y registros

- Con MySQL global en UTC, la sesión del sistema quedó en `-06:00` y `CURTIME()`
  coincidió con la hora de Node.
- Cinco fallos: `401 401 401 401 423`, sexto intento `423`.
- Un JSON mal formado respondió 400 y no dejó rastro en el registro del servidor.

## Respaldo y restauración (prueba de los scripts)

| Caso | Resultado |
|---|---|
| Destino dentro del repositorio | Rechazado |
| Fallo provocado de `mysqldump` | Error informado; 0 archivos en el destino |
| Respaldo correcto | `.sql` y manifiesto; sin cláusulas `DEFINER` |
| Restauración en base vacía | Conteos iguales; descriptores y textos con acentos idénticos; 2 s |
| Restaurar sobre datos sin `--overwrite` | Rechazado |
| Revocar y restaurar con `--overwrite` | El rostro revocado se eliminó y la revocación se volvió a registrar |

## Rendimiento del acceso facial (CP-35)

`npm run perf:access`: 500 rostros, 200 intentos medidos en el servidor (100
autorizados y 100 rechazados).

| p50 | p95 | Máximo | Meta |
|---|---|---|---|
| 33.4 ms | **48.0 ms** | 171.0 ms | p95 < 200 ms: cumplida |

Medido en el equipo de desarrollo, no en el hardware de Railway.

## Secretos en el repositorio (CP-09)

- Versionados que coinciden con patrones sensibles: solo los tres `.env.example`.
- Historial completo: sin asignaciones con valor de `JWT_SECRET`, contraseñas de
  base o de administrador, claves privadas, tokens ni URL con credenciales.
- Existe en el repositorio la contraseña **de desarrollo** `Admin1234` y su hash
  (seed `001`, documentación y pruebas). Es un valor público de desarrollo que
  producción rechaza.
- Límite: la búsqueda es por patrones; no garantiza detectar cualquier formato.
