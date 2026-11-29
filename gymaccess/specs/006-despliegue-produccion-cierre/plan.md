# Plan de implementación: Despliegue en producción y cierre del proyecto

**Rama**: `feature/sprint-6-despliegue` | **Fecha**: 2026-11-29 | **Especificación**: [spec.md](spec.md)

**Entrada**: especificación de `specs/006-despliegue-produccion-cierre/spec.md`

## Resumen

Publicar GymAccess con el frontend en Vercel y el backend y MySQL en Railway,
cerrando antes los valores de desarrollo que impiden o exponen el despliegue:
origen CORS fijo, credenciales por defecto, validación de entorno, zona horaria,
registros de error y compilación del frontend. Se agregan scripts de migración,
respaldo, restauración, verificación y medición, y se ejecuta una matriz esencial
de 36 casos. Sin tablas ni dependencias nuevas.

## Contexto técnico

**Lenguaje y versión**: JavaScript con ES Modules. Node.js 20.20.0 en local; `22.x` en producción (R-55).

**Dependencias principales**: Express 4, mysql2, jsonwebtoken, bcrypt, cors, express-validator; React 18, Vite 5, react-router 6, `@vladmandic/face-api`. Ninguna nueva.

**Almacenamiento**: MySQL 8.4 en Railway (producción); MySQL 8.0 local (pruebas y restauración).

**Pruebas**: Vitest con Supertest y React Testing Library; matriz manual y script de verificación.

**Plataforma de destino**: Railway (backend y base), Vercel (sitio estático) y navegador con cámara sobre HTTPS.

**Tipo de proyecto**: aplicación web (frontend y backend separados).

**Metas de rendimiento**: validación de acceso en menos de 200 ms (percentil 95, unos 500 rostros); no bloqueante.

**Restricciones**: entrega el 30 de noviembre; disponibilidad hasta el 15 de diciembre; bajo costo; zona `America/Mexico_City`.

**Escala y alcance**: demostración académica, una sucursal, una instancia de backend.

Sin puntos `NEEDS CLARIFICATION`: ver [research.md](research.md).

## Verificación de la constitución

*Se evaluó antes de la investigación y de nuevo tras el diseño, con el mismo resultado.*

| Principio | Estado | Comentario |
|---|---|---|
| I. Alcance y MVP | Cumple | Alcance del insumo; el modo offline queda fuera. La zona horaria (FR-036) es necesaria para que las reglas de vigencia sigan siendo correctas |
| II. Responsabilidades separadas | Cumple | Frontend, backend y base desplegados por separado |
| III. Stack y dependencias | Cumple | Sin dependencias nuevas |
| IV. Persistencia | Cumple | Sin tablas ni migraciones nuevas; solo el backend usa la base. El proxy temporal es para tareas administrativas |
| V. Seguridad | Cumple con riesgos aceptados | Endurece la configuración. Riesgos del bloqueo por cuenta documentados (R-63) |
| VI. Roles | Cumple | Sin cambios; se comprueban en CP-12 a CP-15 |
| VII. Reglas de negocio | Cumple | La zona horaria corrige el cálculo de vigencias en producción |
| VIII. Facial y acceso | Cumple | Solo datos ficticios y rostros consentidos del equipo |
| IX. API y errores | Cumple | Envolvente estándar; errores sin detalles |
| X. Pruebas | Cumple con salvedad | La matriz cubre todas las áreas mínimas; parte de los escenarios de sprints anteriores quedará «no ejecutado» y declarada |
| XI. UX/UI | Cumple | Mensajes en español ante fallos de conexión |

**Pendiente de gobernanza** (no bloquea el diseño; requiere al equipo):

- Aprobar hosting y método de despliegue (sección «Decisiones Pendientes»).
- Siguen sin ratificar los alcances de los Sprints 3 y 5.
- `docs/project-context.md` describe MySQL local; se actualiza con este sprint (FR-030).

## Estructura del proyecto

### Documentación de la funcionalidad

```text
specs/006-despliegue-produccion-cierre/
├── spec.md
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   ├── api.md
│   ├── operations.md
│   └── test-matrix.md
├── checklists/requirements.md
└── tasks.md                 # lo crea /speckit-tasks
```

### Código fuente

`(nuevo)` marca lo que se creará; el resto se modifica.

```text
gymaccess/
├── backend/
│   ├── package.json                      # engines y scripts nuevos
│   ├── .env.example
│   ├── src/
│   │   ├── app.js                        # CORS configurable, ruta health
│   │   ├── server.js                     # mensaje de arranque
│   │   ├── config/entorno.js             # variables y reglas de producción
│   │   ├── config/db.js                  # zona horaria de la sesión
│   │   ├── routes/health.routes.js       # (nuevo)
│   │   ├── controllers/health.controller.js  # (nuevo)
│   │   ├── middlewares/error-handler.js  # JSON inválido y registro saneado
│   │   ├── services/auth.service.js      # 10 minutos y reinicio
│   │   └── utils/errors.js               # SERVICIO_NO_DISPONIBLE
│   ├── scripts/
│   │   ├── seed-admin.js
│   │   ├── migrate-production.mjs        # (nuevo)
│   │   ├── backup-db.mjs                 # (nuevo)
│   │   ├── restore-db.mjs                # (nuevo)
│   │   ├── verify-deployment.mjs         # (nuevo)
│   │   └── measure-access.mjs            # (nuevo)
│   └── tests/                            # unit y contract: entorno, auth, health, errores, CORS
├── frontend/
│   ├── package.json                      # engines
│   ├── vite.config.js                    # validación de VITE_API_URL
│   ├── vercel.json                       # (nuevo)
│   └── src/services/http.js              # sin localhost en producción; fallo de red
├── database/README.md                    # producción, respaldo y restauración
└── README.md                             # guía de despliegue

docs/
├── project-context.md
├── despliegue.md                         # (nuevo) guía, plan y costo
├── auditoria-produccion.md               # (nuevo) informe, deuda y dictamen
└── pruebas/                              # (nuevo) matriz y evidencias
```

**Decisión de estructura**: se conserva la aplicación web existente; los scripts
operativos viven en `backend/scripts/` y los documentos de cierre en `docs/`.

## Orden de ejecución ante el plazo

| Bloque | Cuándo | Contenido | Corte |
|---|---|---|---|
| A. Preparar el código | 29-nov | Pruebas en verde de partida; entorno, CORS, zona horaria, seed, errores, bloqueo, health, frontend | P1 |
| B. Publicar | 29-nov | Cuentas, MySQL, migraciones, backend, frontend, verificación | P1 |
| C. Probar | 29 y 30-nov | Matriz esencial, rendimiento, correcciones | P1 |
| D. Respaldar | 30-nov | Respaldo, restauración de prueba | P2 |
| E. Entregar | 30-nov | Cuentas por rol, video, Notion, Jira, envío | P2 |
| F. Documentar y auditar | 30-nov | Guía, auditoría, dictamen | P3 |

Publicar una primera versión cuanto antes descubre pronto los problemas de los
proveedores. Si falta tiempo, F se reduce a lo que exige el curso (dictamen y
deuda técnica) y se declara lo no hecho.

**Pasos que solo puede hacer la persona responsable**: crear cuentas y contratar
en Vercel y Railway, introducir secretos, fusionar a `main`, usar la cámara,
grabar el video, editar Notion y Jira, y enviar el paquete.

## Riesgos

| Riesgo | Mitigación |
|---|---|
| Plazo de un día | Orden P1 → P3 y publicación temprana |
| Crédito o límites de Railway | R-56 y FR-035 |
| Diferencia Node 20 local y 22 en producción | Verificar compilación y arranque en la primera publicación |
| Respaldo con cliente 8.0 desde servidor 8.4 | Restauración de prueba obligatoria |
| Suites de partida en rojo | Ejecutarlas antes de cambiar código |
| La verificación SQL del Sprint 5 nunca se ejecutó (`T004`) | CP-04 sobre la base nueva |

## Seguimiento de complejidad

Sin infracciones de la constitución que justificar.
