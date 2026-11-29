# Plan de implementación: Aviso de privacidad y consentimiento de datos personales (Sprint 5)

**Branch**: `feature/sprint-5-privacidad` | **Fecha**: 2026-11-26 | **Especificación**: [spec.md](spec.md)

**Input**: especificación de `specs/005-sprint5-privacidad-consentimiento/spec.md`

## Resumen

Añadir un aviso de privacidad versionado y público, exigir en el servidor el
consentimiento para el alta de clientes, el registro facial y el uso del sistema
por el personal, y permitir al administrador revocar el consentimiento
biométrico eliminando el rostro sin tocar el historial.

Enfoque técnico (según [research.md](research.md)): el aviso es un archivo JSON
por versión (R-47) con los datos del responsable en variables de entorno (R-48);
los consentimientos son un registro de eventos de solo inserción en una tabla
nueva, con el estado derivado (R-49); las operaciones compuestas y su auditoría
van en una transacción (R-50, R-52); el control del personal se integra en
`autenticar` para quedar cerrado por defecto (R-51); el cotejo facial filtra en
SQL los rostros sin consentimiento (R-53).

## Contexto técnico

**Stack confirmado**: el actual, sin cambios — React con Vite, Express en ES
Modules y MySQL (R-57).

**Lenguaje/versión**: JavaScript (ES Modules) — Node.js 20.20, Express 4.22;
React 18.3 con Vite 5.4.

**Dependencias principales**: solo las heredadas (`express`, `mysql2`,
`jsonwebtoken`, `bcrypt`, `express-validator`, `cors`, `dotenv`; `react`,
`react-router-dom`, `@vladmandic/face-api`). **Sin dependencias nuevas.**

**Almacenamiento**: MySQL 8.0.45 local (mínimo 8.0.16) sin ORM; migración
`database/migrations/005_sprint5.sql` (1 tabla nueva, sin `ALTER` y sin seeds),
aplicada después de la 004. Aviso en archivos del repositorio.

**Pruebas**: Vitest con Supertest en backend (unit, contract, integration, con
modelos sustituidos por dobles) y Testing Library en frontend. Línea base
comprobada el 2026-11-26: 281 pruebas de backend y 24 de frontend en verde.
[quickstart.md](quickstart.md) cubre la validación manual contra MySQL, que es
donde se comprueban la migración, las restricciones y el SQL real.

**Plataforma objetivo**: aplicación web local (navegador moderno, Node y MySQL
en la misma máquina), previa al despliegue del Sprint 6.

**Tipo de proyecto**: aplicación web (`frontend/` + `backend/` + `database/`).

**Metas de rendimiento**: se mantiene la validación facial en menos de 200 ms en
el 95 % de los intentos; registrar la aceptación añade menos de 30 segundos al
alta (SC-006); consultar consentimientos de un cliente en menos de 1 minuto de
trabajo del usuario (SC-007).

**Restricciones**: validación en el servidor (RN-13); descriptor nunca expuesto
(RN-S5-06); sin `DELETE` salvo en `rostros`; consultas parametrizadas; no se
editan migraciones aplicadas; textos en español; aclaraciones D-1 a D-5.

**Escala/alcance**: 1 sede, unos 20 usuarios y 500 clientes; 1 tabla, 7
endpoints nuevos y 4 modificados; 3 páginas y 3 componentes o servicios nuevos
en frontend; 6 historias de usuario, 25 requisitos funcionales y 9 criterios de
éxito.

## Revisión de la constitución

*Compuerta previa a la Fase 0 y repetida tras la Fase 1.* Constitución:
`.specify/memory/constitution.md` v1.1.0.

| Principio | Evidencia en el plan | Estado |
|---|---|---|
| I. Alcance y MVP (NN) | Solo el alcance de `docs/sprints/sprint-5.md`; fuera de alcance respetado. El sprint aún no figura en `docs/project-context.md` | **PASA CON CONDICIÓN**: autorización del equipo antes de implementar (ver seguimiento de complejidad) |
| II. Arquitectura separada (NN) | Módulos `aviso` y `consentimiento` con ruta→controlador→servicio→modelo→validador; el frontend solo usa la API | PASA |
| III. Stack | React, Express, MySQL, REST, JWT; ninguna dependencia nueva | PASA |
| IV. Base de datos (NN) | Cambio documentado en [data-model.md](data-model.md) y `database/README.md`; es una cuarta etapa frente a las "dos" que enuncia el principio | **JUSTIFICADO** |
| V. Seguridad (NN) | Consentimiento y roles validados en el servidor; control del personal cerrado por defecto; responsable por variables de entorno documentadas en `.env.example` | PASA |
| VI. Roles y permisos | Matriz en [contracts/api.md](contracts/api.md); revocación e historial solo administrador; sin roles nuevos | PASA |
| VII. Integridad (NN) | Historial de consentimientos, pagos y accesos conservado; todo intento de acceso sigue registrándose | PASA |
| VIII. Facial y acceso | Restringe más el uso biométrico: sin consentimiento no se coteja | PASA |
| IX. API y errores | Envolvente heredada, 5 códigos nuevos sin detalle interno, errores centralizados | PASA |
| X. Pruebas | Contrato, integración y unitarias para autenticación, roles, reconocimiento, accesos y clientes; quickstart contra MySQL | PASA |
| XI. UX/UI | Confirmación antes de revocar, mensajes claros, estados visibles, botón deshabilitado sin casilla | PASA |

**Repetición tras el diseño**: mismo resultado. El modelo de datos, el contrato y
la guía no introducen otras violaciones: no hay borrados nuevos (la eliminación
de rostros ya era la excepción vigente, ampliada a la revocación que exige
RN-S5-05), ni dependencias, ni roles.

## Estructura del proyecto

### Documentación (esta funcionalidad)

```text
specs/005-sprint5-privacidad-consentimiento/
├── spec.md
├── plan.md              # este archivo
├── research.md          # Fase 0
├── data-model.md        # Fase 1
├── quickstart.md        # Fase 1
├── contracts/api.md     # Fase 1
├── checklists/requirements.md
└── tasks.md             # lo genera /speckit-tasks
```

### Código fuente (raíz `gymaccess/`)

`+` nuevo, `~` modificado.

```text
database/
├── migrations/005_sprint5.sql                + tabla consentimientos
└── README.md                                 ~

backend/src/
├── privacidad/avisos/aviso-v1.json           + texto versionado (R-47)
├── config/privacidad.js                      + responsable por entorno (R-48)
├── routes/privacidad.routes.js               + aviso y consentimiento propio
├── routes/consentimiento.routes.js           + rutas por cliente, montadas desde cliente.routes.js
├── routes/cliente.routes.js                  ~ monta las rutas de consentimiento
├── controllers/{privacidad,consentimiento}.controller.js   +
├── services/aviso.service.js                 + carga y validación del aviso
├── services/consentimiento.service.js        + estados, aceptación, revocación
├── services/cliente.service.js               ~ alta y baja transaccionales
├── services/rostro.service.js                ~ exige consentimiento
├── services/auditoria.service.js             ~ registrarEnTransaccion (R-52)
├── models/consentimiento.model.js            +
├── models/{cliente,rostro,auditoria}.model.js ~ conexión opcional, bloqueo, filtro (R-50, R-53)
├── controllers/cliente.controller.js         ~ pasa el usuario al servicio
├── validators/consentimiento.validators.js   +
├── middlewares/authentication.js             ~ autenticarToken + autenticar con aviso (R-51)
├── middlewares/consentimiento.js             + exigirAvisoAceptado
├── middlewares/authorization.js              ~ matriz ampliada
├── utils/errors.js                           ~ 5 códigos
├── app.js                                    ~ monta /api/privacidad
└── server.js                                 ~ valida el aviso al arrancar

backend/tests/
├── preparacion.js                            + doble por defecto de consentimientos (R-51)
├── contract/{privacidad,consentimientos}.test.js           +
├── integration/consentimiento.test.js        + flujo demostrable
├── unit/{aviso,consentimiento-model,consentimiento-service,rostro-model,transaccion}.test.js  +
└── contract/ e integration/ existentes       ~ envían consentimiento y simulan la transacción
backend/vitest.config.js                      ~ setupFiles

frontend/src/
├── pages/AvisoPrivacidadPage.jsx             +
├── pages/AceptarAvisoPage.jsx                +
├── pages/FichaClientePage.jsx                +
├── components/CasillaConsentimiento.jsx      +
├── components/PiePagina.jsx                  +
├── services/privacidad.api.js                +
├── pages/{ClienteFormPage,RegistrarRostroPage,ClientesPage}.jsx ~
├── context/AuthContext.jsx                   ~ estado de aceptación del personal
├── services/http.js                          ~ señala AVISO_NO_ACEPTADO
├── App.jsx                                   ~ rutas, pie y pantalla de aceptación
├── styles/estilos.css                        ~
└── *.test.jsx junto a cada página o componente afectado     + ~

.env.example, README.md                       ~
../docs/project-context.md, ../docs/reglas.md ~ alcance del sprint
```

**Decisión de estructura**: se conserva la arquitectura de tres piezas y el
patrón modular del backend. `aviso` (contenido público) y `consentimiento`
(evidencia y reglas) son servicios separados para que `cliente` y `rostro`
dependan solo de las reglas de consentimiento. El control del personal es un
middleware propio compuesto dentro de `autenticar`.

## Orden de implementación sugerido

1. Migración, aviso y servicios base (HU1).
2. Alta de cliente con consentimiento (HU2).
3. Registro facial y filtro de acceso (HU3). Las HU1 a HU3 son el mínimo
   publicable.
4. Control del personal (HU4). Es el cambio que afecta a todas las pruebas
   existentes: la preparación de Vitest debe ir antes que el middleware.
5. Revocación (HU5) y consulta con ficha (HU6).
6. Documentación y validación del quickstart.

## Riesgos

| Riesgo | Mitigación |
|---|---|
| Bloquear al personal por completo, incluido el control de acceso, si el aviso no carga o falta la migración 005 | Validación al arrancar (R-47); aplicar la migración antes de desplegar el código; quickstart escenario 4 |
| Rostros existentes dejan de identificar el día del despliegue | Es el comportamiento acordado (D-2); avisar a recepción y regularizar desde el registro facial |
| Las pruebas con dobles no detectan errores del SQL ni de las restricciones | Pruebas de modelo que revisan la consulta y los parámetros, más quickstart contra MySQL |
| Scripts `verificar-quickstart*.mjs` de sprints anteriores dejan de pasar | Documentarlo en el README (R-56) |

## Seguimiento de complejidad

| Violación | Por qué es necesaria | Alternativa más simple descartada porque |
|---|---|---|
| Principio I: sprint ausente del alcance en `docs/project-context.md` | Obligación legal previa al despliegue, definida en `docs/sprints/sprint-5.md`. **El equipo debe autorizarlo** y actualizar `project-context.md` y `reglas.md`; la enmienda de la constitución se prepara como nota pendiente de ratificación, igual que en el Sprint 3 | Desplegar sin consentimiento incumple el objetivo del sprint |
| Principio IV: cuarta etapa de base de datos (`005_sprint5.sql`) | Los consentimientos necesitan historial verificable | Columnas en `clientes` o `usuarios` pierden el historial (RN-S5-04) y alteran tablas existentes |
