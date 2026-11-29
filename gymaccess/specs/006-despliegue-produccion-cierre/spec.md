# Especificación de la funcionalidad: Despliegue en producción y cierre del proyecto

**Rama de la funcionalidad**: `feature/sprint-6-despliegue`

**Creada**: 2026-11-29

**Estado**: Borrador

**Épica de Jira**: GYM-42 (el insumo la relaciona además con EPIC-5, GYM-12 a GYM-16)

**Fecha límite de entrega**: 2026-11-30 (exposición prevista alrededor del 2026-12-08)

**Entrada**: Descripción del usuario: "Usa como insumo ../docs/sprints/sprint-6.md (épica GYM-42). Alojamiento: frontend en Vercel; backend y MySQL en Railway. La entrega es el 30 de noviembre: prioriza el despliegue, la seguridad de producción y la matriz de pruebas."

## Clarifications

### Session 2026-11-29

- Q: ¿Debe el sistema desplegado bloquear temporalmente el inicio de sesión tras varios intentos fallidos? → A: Sí: tras 5 intentos fallidos se bloquean nuevos intentos durante 10 minutos (sin las cabeceras de seguridad adicionales).
- Q: ¿Qué pruebas deben estar ejecutadas antes de entregar el 30 de noviembre? → A: Una matriz esencial de unos 35 casos (al menos uno por cada área mínima, más despliegue, seguridad y respaldo); los escenarios pendientes no cubiertos se marcan «no ejecutado» con su motivo.
- Q: ¿Cuánto se puede gastar para mantener el sistema en línea hasta al menos el 15 de diciembre? → A: Empezar con planes gratuitos o crédito de prueba y pagar solo si el crédito disponible no alcanza hasta esa fecha.
- Q: Si la validación facial no cumple menos de 200 ms en el 95 % de los casos, ¿se bloquea la entrega y cuándo se corrige? → A: No la bloquea: se intenta corregir antes del 30 de noviembre y, si no se logra, se entrega con el fallo registrado.
- Q: El inicio de sesión ya bloqueaba la cuenta 15 minutos tras 5 fallos (la primera pregunta partió de que no existía). ¿Cómo queda? → A: Se conserva el bloqueo por cuenta, con 10 minutos y reinicio del conteo al vencer. Reemplaza el criterio «por correo y origen» y se aceptan como riesgo el bloqueo provocado por terceros y que el aviso de bloqueo revele que la cuenta existe.
- Q: ¿Qué zona horaria usa el gimnasio en producción? → A: Centro de México (`America/Mexico_City`).

## Orden de prioridad ante el plazo

La entrega es un día después de la fecha de creación de este documento. Las historias se ejecutan en este orden y las de prioridad P1 son el corte mínimo entregable:

| Prioridad | Historia | Origen en el insumo |
|-----------|----------|---------------------|
| P1 | 1. Sistema publicado con HTTPS y base de datos lista | US-S6-01 y US-S6-02 (migraciones) |
| P1 | 2. Configuración de producción segura | US-S6-03 |
| P1 | 3. Matriz de pruebas y evidencia | US-S6-06 |
| P2 | 4. Respaldos y restauración | US-S6-02 (respaldos) |
| P2 | 5. Paquete de entrega | US-S6-07 |
| P3 | 6. Despliegue reproducible | US-S6-04 |
| P3 | 7. Auditoría del código y dictamen de producción | US-S6-05 |

La prioridad indica el orden de trabajo, no que una historia sea opcional: el paquete de entrega (historia 5) es parte de la evaluación del curso.

## Escenarios de usuario y pruebas *(obligatorio)*

### Historia de usuario 1 - Sistema publicado con HTTPS y base de datos lista (Prioridad: P1)

Como administrador, quiero acceder a GymAccess desde una dirección pública con HTTPS para operar el gimnasio en línea y poder usar la cámara del navegador.

**Por qué esta prioridad**: sin un sistema en línea no hay entrega; las demás historias dependen de esta.

**Prueba independiente**: desde un equipo ajeno al de desarrollo, abrir la dirección pública, iniciar sesión, registrar un dato, recargar y comprobar que se conserva y que el navegador permite activar la cámara.

**Escenarios de aceptación**:

1. **Dado** el sistema desplegado, **Cuando** una persona abre la dirección pública, **Entonces** ve la pantalla de inicio de sesión por HTTPS, sin advertencias de certificado ni de contenido inseguro.
2. **Dado** el sistema desplegado, **Cuando** el administrador inicia sesión con las credenciales de producción, **Entonces** accede a los módulos y los datos provienen de la base de datos de producción.
3. **Dada** una base de datos de producción vacía, **Cuando** se aplican en orden las migraciones `001` a `005`, **Entonces** queda el esquema completo, incluidos los índices del Sprint 4 y la tabla de consentimientos del Sprint 5.
4. **Dada** una sesión iniciada, **Cuando** la persona recarga o abre directamente la dirección de una pantalla interna, **Entonces** el sistema la muestra (o pide iniciar sesión) en lugar de una página de "no encontrado".
5. **Dado** el sistema desplegado, **Cuando** el personal registra un rostro e intenta un acceso facial, **Entonces** la cámara funciona, los recursos de reconocimiento se cargan y el intento queda registrado.
6. **Dada** una persona que escribe la dirección sin HTTPS, **Cuando** abre el sitio, **Entonces** es llevada a la versión HTTPS.

---

### Historia de usuario 2 - Configuración de producción segura (Prioridad: P1)

Como administrador de sistemas, quiero una configuración propia de producción, un origen permitido restringido al frontend desplegado y credenciales iniciales cambiadas para no exponer el sistema con valores de desarrollo.

**Por qué esta prioridad**: el sistema queda expuesto en internet y maneja datos personales, financieros y biométricos.

**Prueba independiente**: intentar arrancar sin cada variable obligatoria, enviar solicitudes desde un origen no autorizado, provocar un error interno, probar las credenciales de desarrollo y revisar el repositorio en busca de secretos.

**Escenarios de aceptación**:

1. **Dado** el entorno de producción sin alguna variable obligatoria, **Cuando** se inicia el servidor, **Entonces** no arranca y muestra en español qué variables faltan, sin revelar valores.
2. **Dado** un secreto de sesión igual al valor de desarrollo o de menos de 32 caracteres, **Cuando** se inicia el servidor en producción, **Entonces** no arranca y explica el motivo en español.
3. **Dado** el sistema desplegado, **Cuando** el navegador solicita datos desde el origen del frontend configurado, **Entonces** la solicitud se atiende.
4. **Dado** el sistema desplegado, **Cuando** un navegador hace la solicitud desde cualquier otro origen, incluidos `localhost` y las direcciones de vista previa, **Entonces** no se le autoriza.
5. **Dada** la base de producción, **Cuando** se intenta iniciar sesión con `admin@gimnasio.test` y `Admin1234`, **Entonces** el sistema lo rechaza.
6. **Dada** la creación de la cuenta administradora en producción, **Cuando** no se proporciona una contraseña propia o se proporciona la predeterminada, **Entonces** la cuenta no se crea y se explica el motivo.
7. **Dado** un error interno en producción, **Cuando** el sistema responde, **Entonces** muestra un mensaje genérico en español sin stack trace, consultas, rutas internas ni nombres de variables.
8. **Dados** 5 intentos fallidos seguidos sobre una misma cuenta, **Cuando** se intenta de nuevo antes de 10 minutos, incluso con la contraseña correcta, **Entonces** el sistema rechaza el intento y explica en español que debe esperar.
9. **Dado** un bloqueo de inicio de sesión, **Cuando** transcurren 10 minutos, **Entonces** la persona puede iniciar sesión con sus credenciales correctas y el conteo de fallos comienza de nuevo.

---

### Historia de usuario 3 - Matriz de pruebas y evidencia (Prioridad: P1)

Como líder de proyecto, quiero ejecutar una matriz de pruebas sobre el sistema desplegado y registrar los resultados para sustentar el cierre en Jira y en Notion.

**Por qué esta prioridad**: es la evidencia de que lo desplegado funciona y la base del dictamen y del cierre.

**Prueba independiente**: abrir la matriz y comprobar que cada caso tiene resultado, evidencia, fecha y responsable, y que cualquier caso se puede repetir siguiendo sus pasos.

**Escenarios de aceptación**:

1. **Dada** la matriz definida, **Cuando** se ejecuta un caso sobre el sistema desplegado, **Entonces** queda registrado su resultado (aprobado, no aprobado o no ejecutado) con evidencia, fecha y responsable.
2. **Dado** un caso no aprobado, **Cuando** se registra, **Entonces** incluye su severidad y la acción tomada: corregido y vuelto a probar, o anotado como deuda técnica.
3. **Dado** un caso no ejecutado, **Cuando** se presenta la matriz, **Entonces** aparece como tal con su motivo y no se cuenta como aprobado.
4. **Dados** datos de prueba representativos en una base de datos temporal, **Cuando** se mide la validación de acceso facial, **Entonces** se resuelve en menos de 200 ms en el 95 % de los casos, y la medición queda como evidencia; si no se alcanza tras intentar corregirlo, el caso se registra como no aprobado y la entrega continúa.
5. **Dada** la versión que se va a entregar, **Cuando** se ejecutan las suites automatizadas del backend y del frontend, **Entonces** ambas terminan sin fallos y se guarda la evidencia.

---

### Historia de usuario 4 - Respaldos y restauración (Prioridad: P2)

Como administrador de sistemas, quiero respaldos periódicos de la base de datos de producción, con restauración comprobada, para recuperar la información ante una falla.

**Por qué esta prioridad**: forma parte del flujo demostrable, pero requiere que la base de producción ya esté funcionando.

**Prueba independiente**: generar un respaldo, restaurarlo en una base de prueba vacía y comparar el número de registros por tabla.

**Escenarios de aceptación**:

1. **Dada** la base de producción con datos, **Cuando** se ejecuta el procedimiento de respaldo, **Entonces** se genera una copia fechada almacenada fuera del proveedor de alojamiento y fuera del repositorio.
2. **Dado** un respaldo, **Cuando** se restaura en un entorno de prueba, **Entonces** el esquema y los conteos por tabla coinciden con los del momento del respaldo.
3. **Dada** una falla durante el respaldo, **Cuando** termina el procedimiento, **Entonces** informa el error y no presenta una copia incompleta como válida.
4. **Dado** un respaldo anterior a una revocación biométrica, **Cuando** se restaura sobre un entorno en uso, **Entonces** las revocaciones posteriores se vuelven a aplicar antes de operar, de modo que ningún rostro revocado reaparezca.

---

### Historia de usuario 5 - Paquete de entrega (Prioridad: P2)

Como alumno, quiero reunir la URL, las credenciales, el video del flujo principal y la documentación para entregarlos al profesor.

**Por qué esta prioridad**: es lo que el profesor recibe y evalúa; depende de que las historias P1 estén cerradas.

**Prueba independiente**: una persona que no participó en el despliegue usa solo el paquete para entrar al sistema y reproducir el flujo principal.

**Escenarios de aceptación**:

1. **Dado** el paquete de entrega, **Cuando** el profesor sigue la URL e inicia sesión con las credenciales recibidas, **Entonces** accede al sistema y puede recorrer el flujo principal.
2. **Dado** el flujo principal (registrar cliente con consentimiento, asignar membresía, registrar pago, registrar rostro, intentar acceso facial, consultar accesos, dashboard y reporte financiero exportado), **Cuando** se reproduce el video, **Entonces** se ven todos sus pasos sobre el sistema desplegado.
3. **Dado** Notion y Jira, **Cuando** se comparan con el código y la matriz, **Entonces** los estados y avances coinciden con la realidad.

---

### Historia de usuario 6 - Despliegue reproducible (Prioridad: P3)

Como desarrollador, quiero scripts y documentación de compilación, inicio y despliegue para repetirlo sin depender de pasos recordados de memoria.

**Por qué esta prioridad**: el primer despliegue puede hacerse mientras se documenta; la reproducibilidad completa se verifica después.

**Prueba independiente**: una segunda persona sigue la guía y obtiene un sistema funcionando en un entorno vacío sin pedir ayuda.

**Escenarios de aceptación**:

1. **Dado** el repositorio recién clonado, **Cuando** se siguen los comandos documentados, **Entonces** el frontend se compila y el backend se inicia.
2. **Dada** la guía de despliegue, **Cuando** se sigue desde cero, **Entonces** enumera en orden la creación de la base, las migraciones, las variables, la cuenta administradora, la publicación y la verificación posterior.

---

### Historia de usuario 7 - Auditoría del código y dictamen de producción (Prioridad: P3)

Como desarrollador, quiero auditar el código generado con IA y documentar la deuda técnica para emitir un dictamen de producción.

**Por qué esta prioridad**: sustenta el cierre académico; los hallazgos críticos de seguridad ya se atienden en las historias P1.

**Prueba independiente**: revisar el informe y comprobar que cada criterio tiene un resultado, cada hallazgo una decisión y el documento un dictamen.

**Escenarios de aceptación**:

1. **Dado** el código a entregar, **Cuando** se audita, **Entonces** el informe indica el resultado sobre uso de módulos ES, consultas parametrizadas, manejo de secretos y errores, permisos en el servidor y rendimiento.
2. **Dados** los hallazgos, **Cuando** se emite el dictamen, **Entonces** este es "apto", "apto con observaciones" o "no apto", con justificación y lista de deuda técnica.

### Casos límite

- El servidor se publica sin declararse en modo producción: las comprobaciones estrictas no se activarían; la verificación posterior al despliegue debe detectarlo antes de la entrega.
- El frontend se compila sin la dirección del backend de producción: no debe publicarse una versión que apunte a `localhost`.
- El backend o la base de datos no responden: la persona ve un mensaje comprensible en español y puede reintentar.
- El servidor arranca antes de que la base de datos esté disponible: la verificación posterior debe confirmar la conexión real, no solo que el proceso está encendido.
- Una migración falla a la mitad sobre la base de producción: antes de la entrega se vacía la base y se vuelve a aplicar desde la `001`; no se editan archivos ya aplicados.
- Se ejecutan los datos iniciales de desarrollo en producción por error: la cuenta con contraseña predeterminada no debe quedar activa.
- Una solicitud llega con contenido mal formado: la respuesta no revela detalles internos.
- Se hacen intentos fallidos con un correo que no existe: se responde que las credenciales son incorrectas y no hay cuenta que bloquear.
- Un tercero falla a propósito con el correo del profesor: la cuenta queda bloqueada 10 minutos (riesgo aceptado).
- El servidor se reinicia durante un bloqueo: el bloqueo se conserva.
- El servidor de alojamiento usa otra zona horaria: las fechas de vencimiento, las alertas y las horas de acceso deben seguir correspondiendo al centro de México, también por la noche.
- La persona niega el permiso de cámara o el equipo no tiene cámara: se explica cómo continuar.
- Las pruebas sobre producción generan accesos y pagos que no deben borrarse de forma ordinaria: la matriz usa datos ficticios y, si se requiere una base limpia, se reconstruye completa antes de cargar los datos de demostración y nunca después de la entrega.
- El plan de alojamiento agota su crédito o suspende el servicio antes de la exposición.
- Se descubre un secreto en el repositorio o en su historial: se reemplaza el secreto, además de retirarlo.

## Requisitos *(obligatorio)*

### Requisitos funcionales

#### Despliegue

- **FR-001**: El sistema DEBE estar disponible en una dirección pública con HTTPS y certificado válido, y las solicitudes sin cifrar DEBEN llevarse a HTTPS.
- **FR-002**: El frontend publicado DEBE comunicarse únicamente con el backend de producción, también por HTTPS; la compilación de producción NO DEBE publicarse apuntando a un entorno local.
- **FR-003**: El sistema DEBE permitir abrir y recargar directamente cualquiera de sus pantallas.
- **FR-004**: Los modelos de reconocimiento facial DEBEN servirse desde el mismo alojamiento que el frontend.
- **FR-005**: La base de datos de producción DEBE construirse vacía aplicando las migraciones `001` a `005` en orden, sin tablas nuevas salvo que la auditoría las justifique.
- **FR-006**: La base de datos DEBE ser utilizada solo por el backend; cualquier acceso externo para migrar o respaldar DEBE requerir credenciales propias de producción y usarse solo durante esas tareas.
- **FR-007**: DEBE existir una verificación posterior al despliegue que confirme: HTTPS, modo producción, conexión a la base de datos, restricción de origen, rechazo de credenciales de desarrollo, registro de auditoría y cámara.
- **FR-036**: El sistema desplegado DEBE calcular y registrar fechas y horas en la zona `America/Mexico_City`; en producción, el servidor DEBE negarse a iniciar si la zona horaria no está configurada.
- **FR-035**: Antes de la entrega y de nuevo antes de la exposición DEBE comprobarse que el crédito o plan disponible cubre el consumo estimado hasta el 15 de diciembre; si no lo cubre, DEBE contratarse un plan de pago antes de que el servicio se suspenda.

#### Seguridad de producción

- **FR-008**: En producción, el servidor DEBE negarse a iniciar, con un mensaje claro en español, si falta el nombre, usuario o contraseña de la base de datos, el secreto de sesión o el origen permitido del frontend.
- **FR-009**: En producción, el servidor DEBE rechazar un secreto de sesión igual al de desarrollo o de menos de 32 caracteres.
- **FR-010**: El backend DEBE autorizar en navegadores únicamente el origen del frontend configurado por variable de entorno, sin valores fijos de desarrollo en producción.
- **FR-011**: Ninguna cuenta activa en producción DEBE usar la contraseña predeterminada `Admin1234`; los datos iniciales y la creación de la cuenta administradora DEBEN impedirlo.
- **FR-012**: Las contraseñas de las cuentas de producción DEBEN ser propias, distintas entre sí y de al menos 12 caracteres.
- **FR-013**: Las respuestas de error en producción NO DEBEN revelar stack traces ni detalles internos.
- **FR-014**: Ningún secreto, archivo `.env`, credencial real ni respaldo DEBE estar en el repositorio ni en su historial; los ejemplos de configuración DEBEN documentar todas las variables sin valores secretos.
- **FR-015**: El entorno desplegado DEBE conservar los permisos por rol, la exigencia de consentimientos, el registro de auditoría y la no exposición del descriptor facial.
- **FR-016**: Los registros del servidor en producción NO DEBEN contener contraseñas, tokens ni descriptores faciales.
- **FR-034**: Tras 5 intentos fallidos seguidos sobre una cuenta, el backend DEBE rechazar nuevos intentos durante 10 minutos, con un mensaje en español. Un inicio de sesión correcto antes del bloqueo, o el vencimiento del bloqueo, DEBE reiniciar el conteo. Se usa el mecanismo existente, sin tablas ni columnas nuevas.

#### Matriz de pruebas

- **FR-017**: La matriz DEBE registrar por caso: identificador, historia o requisito relacionado, precondiciones, pasos, resultado esperado, resultado obtenido, estado, evidencia, severidad si falla, fecha y responsable.
- **FR-018**: La matriz esencial, de unos 35 casos y ejecutada por completo antes de la entrega, DEBE incluir al menos un caso de cada una de estas áreas: registro y modificación de clientes; registro y renovación de membresías; pagos; adeudos; autenticación, incluido el bloqueo por intentos fallidos; validación de los cuatro roles; reconocimiento facial; autorización y rechazo de accesos; registro de accesos; reportes y su exportación; consentimiento y revocación biométrica; rutinas, progresos y dashboard; la medición de rendimiento del acceso facial; y las comprobaciones de despliegue, seguridad y respaldo de esta especificación.
- **FR-019**: Los escenarios manuales pendientes de los Sprints 1, 4 y 5 DEBEN quedar referenciados en la matriz: los cubiertos por un caso esencial lo indican y los demás se marcan como «no ejecutado» con su motivo. Las tareas que dependan de ellos permanecen abiertas en las listas de tareas, en Jira y en Notion.
- **FR-020**: Los casos de la matriz relacionados con el sistema en uso DEBEN ejecutarse sobre el sistema desplegado; la medición de rendimiento con volumen y la restauración DEBEN usar entornos de prueba, nunca la base de producción.
- **FR-021**: Todo fallo crítico (impide el flujo principal, expone información o permite acceso indebido) DEBE corregirse y volver a probarse antes de la entrega. No cumplir la meta de rendimiento del acceso facial (SC-006) no es un fallo crítico: DEBE intentarse corregir antes de la entrega y, si no se logra, se registra como «no aprobado» con la cifra medida, se anota como deuda técnica y se menciona en el dictamen.
- **FR-022**: Las suites automatizadas del backend y del frontend DEBEN terminar sin fallos sobre la versión entregada.
- **FR-023**: La matriz DEBE guardarse con la documentación del proyecto y resumirse en Notion, con enlace desde Jira.

#### Respaldos

- **FR-024**: DEBE existir un procedimiento documentado y ejecutable con un solo comando que genere un respaldo completo, fechado y restaurable.
- **FR-025**: Los respaldos DEBEN generarse antes de la entrega y diariamente hasta la exposición, y guardarse con acceso restringido fuera del proveedor y del repositorio, por contener datos sensibles.
- **FR-026**: DEBE comprobarse al menos una restauración completa en un entorno de prueba antes de la entrega, con evidencia.
- **FR-027**: El procedimiento de restauración DEBE exigir que se vuelvan a aplicar las revocaciones biométricas posteriores al respaldo.

#### Reproducibilidad, auditoría y cierre

- **FR-028**: DEBEN existir comandos documentados para compilar el frontend e iniciar el backend, y una guía en español para repetir el despliegue.
- **FR-029**: DEBE entregarse un informe de auditoría del código con resultados, deuda técnica, riesgos aceptados y dictamen de producción.
- **FR-030**: La documentación DEBE reflejar el despliegue en línea (hoy describe una base de datos local), el modo offline como trabajo futuro y riesgo aceptado, y el plan y costo del alojamiento.
- **FR-031**: Producción DEBE contener solo datos ficticios de demostración; los rostros registrados solo pueden pertenecer a personas del equipo que hayan dado su consentimiento.
- **FR-032**: El paquete de entrega DEBE incluir enlace a Notion, URL del sistema, credenciales por rol (administrador, recepcionista, entrenador y cliente) enviadas por un canal privado, y un video de hasta 5 minutos del flujo principal.
- **FR-033**: Notion DEBE contar con el sitio personalizado, la bitácora de calidad (vistas 4.1, 4.2 y 4.3) y la Fase 5 completa; Jira DEBE reflejar estados y avance reales según las 5 fases del PMI.

### Entidades clave

No se agregan entidades de datos al sistema. Participan:

- **Tablas existentes (migraciones `001` a `005`)**: se crean en la base de producción vacía.
- **Cuenta de usuario**: la cuenta administradora inicial se reemplaza por credenciales de producción y se crean cuentas de demostración por rol.
- **Auditoría**: debe registrar las acciones en el entorno desplegado.
- **Caso de prueba** (documento, no tabla): atributos definidos en FR-017.
- **Respaldo** (archivo, no tabla): copia fechada de la base, con datos sensibles y acceso restringido.
- **Paquete de entrega** (documento): enlaces, credenciales, video y documentación.

## Criterios de éxito *(obligatorio)*

### Resultados medibles

- **SC-001**: Desde un equipo externo, una persona abre el sistema por HTTPS e inicia sesión en menos de 1 minuto, el 30 de noviembre y el día de la exposición.
- **SC-002**: El flujo principal se completa de principio a fin sobre el sistema desplegado en menos de 10 minutos y sin errores.
- **SC-003**: El 100 % de las pruebas de seguridad de producción (variables faltantes, origen no autorizado, credenciales de desarrollo, bloqueo por intentos fallidos, errores internos y secretos en el repositorio) resultan aprobadas.
- **SC-004**: El 100 % de los casos esenciales está ejecutado con evidencia, y el 100 % de las entradas de la matriz, incluidos los escenarios pendientes, tiene un estado registrado.
- **SC-005**: El 100 % de los casos críticos está aprobado y no queda ningún fallo crítico abierto al entregar.
- **SC-006**: La validación de acceso facial se resuelve en menos de 200 ms en el 95 % de los casos con unos 500 rostros de prueba, medida en el servidor, sin contar la captura ni la red. Es una meta no bloqueante para la entrega (FR-021).
- **SC-007**: Las suites automatizadas terminan con 0 fallos.
- **SC-008**: Un respaldo se restaura en un entorno de prueba en menos de 30 minutos con el 100 % de las tablas y conteos coincidentes.
- **SC-009**: Una persona distinta de quien desplegó reproduce el despliegue siguiendo la guía sin pasos no documentados.
- **SC-010**: El paquete de entrega está completo y enviado a más tardar el 30 de noviembre, y no hay discrepancias entre Jira, Notion y el estado real.

## Supuestos

### Decisiones tomadas

- **Alojamiento** (decidido por la persona responsable del proyecto): frontend en Vercel; backend y base de datos MySQL en Railway. Queda pendiente la aprobación del equipo que la constitución pide para el método de despliegue y el hosting.
- **Dominio y certificado**: se usan los subdominios y certificados que entregan los proveedores, sin comprar dominio.
- **Costo**: se empieza con planes gratuitos o crédito de prueba y se paga solo si no alcanzan para mantener el sistema disponible hasta al menos el 15 de diciembre (FR-035); el plan y su costo vigentes se registran en el presupuesto de Notion.
- **Modelos faciales**: se publican junto con el frontend.
- **Respaldos**: manuales, con un comando, diarios hasta la exposición; no se exige automatización.
- **Datos y credenciales**: datos ficticios y una cuenta por rol; las credenciales no se escriben en el repositorio ni en páginas públicas de Notion o Jira.
- **Matriz de pruebas**: documento tabular en la documentación del proyecto, resumido en Notion y enlazado desde Jira.
- **Variables obligatorias**: las de RN-S6-01 del insumo, más el origen permitido del frontend y la zona horaria.

### Dependencias

- **Prerrequisitos del insumo**, aún sin marcar en sus listas de tareas: `T003`, `T008`, `T043`, `T044`, `T046` y `T048` del Sprint 4, y `T051` del Sprint 1.
- **Pendientes adicionales no citados en el insumo**: `T004` (verificar la migración `005`) y `T074` (validación manual) del Sprint 5. Se tratan igual que los anteriores (FR-019).
- **Cierre parcial de prerrequisitos** (decidido el 2026-11-29): publicar no exige completar los escenarios manuales pendientes; solo se marcan como terminadas las tareas cuya verificación se haya realizado completa.
- **Integración**: la rama de trabajo está 10 commits adelante de `main` y debe fusionarse antes de publicar la versión final.
- Cuentas activas en Vercel y Railway con permisos para publicar y crear la base de datos.
- Equipo con cámara para las pruebas faciales y la grabación del video.
- Acceso de edición a Notion y Jira.

### Fuera de alcance

- Modo offline, caché y cola local ante cortes de internet (GYM-12): trabajo futuro y riesgo aceptado; se conserva el pool de conexiones MySQL existente.
- Pasarelas de pago en línea.
- Aplicación móvil nativa.
- Múltiples sucursales.
- Balanceo de carga, alta disponibilidad y escalado automático.
- Monitoreo avanzado y alertas de infraestructura.
- Cabeceras de seguridad adicionales y otros endurecimientos no pedidos en el insumo: se evalúan en la auditoría y se registran como deuda técnica o riesgo aceptado, salvo que el equipo autorice incluirlos. El bloqueo por intentos fallidos ya existía; este sprint solo ajusta su duración y reinicio (FR-034).
