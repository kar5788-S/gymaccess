# Especificación de la funcionalidad: Aviso de privacidad y consentimiento de datos personales (Sprint 5)

**Feature Branch**: `feature/sprint-5-privacidad`

**Created**: 2026-11-26

**Status**: Draft

**Input**: User description: "Crea la especificación del Sprint 5 a partir de @../docs/sprints/sprint-5.md. Usa el nombre corto sprint5-privacidad-consentimiento." (fuente: `docs/sprints/sprint-5.md`)

## Contexto

GymAccess recaba datos personales de clientes y personal, y datos biométricos
(el descriptor facial de los clientes), pero hoy no solicita ni registra el
consentimiento del titular. Los datos biométricos son datos personales
sensibles y requieren consentimiento expreso. Este sprint cierra esa falta y
es condición previa del despliegue (Sprint 6): el sistema no debe publicarse
en internet sin este mecanismo.

### Estados de un consentimiento

Cada titular tiene, por cada tipo de consentimiento, uno de estos estados:

| Estado | Significado |
|---|---|
| Pendiente | No existe ninguna aceptación registrada. |
| Vigente | La aceptación corresponde a la versión actual del aviso y no está revocada. |
| Desactualizado | La aceptación corresponde a una versión anterior del aviso y no está revocada. |
| Revocado | El consentimiento fue revocado y no existe una aceptación posterior. Solo aplica a los datos biométricos. |

## Clarifications

### Session 2026-11-26

- Q: ¿Qué debe pasar en el punto de acceso con los clientes que ya tienen el rostro registrado, pero nunca dieron su consentimiento biométrico? → A: Bloqueo inmediato, sin periodo de gracia: no se les identifica; el rostro se conserva sin usarse y se reactiva al registrar el consentimiento.
- Q: ¿Quién debe marcar la casilla de consentimiento de un cliente cuando lo atiende recepción o administración? → A: El propio cliente, personalmente, en el equipo del gimnasio; después el personal guarda y queda registrado quién atendió.
- Q: Además del consentimiento biométrico, ¿el administrador debe poder revocar en este sprint el consentimiento de datos personales de un cliente? → A: No; solo se pueden revocar los biométricos. Las solicitudes sobre datos personales se atienden fuera del sistema, por el medio que indique el aviso.
- Q: ¿Dónde debe guardarse el texto de cada versión del aviso de privacidad? → A: En archivos del repositorio, uno por versión; publicar una versión nueva requiere agregar el archivo y volver a desplegar, sin editor en la aplicación.
- Q: ¿Cómo debe aparecer en el aviso de privacidad el nombre y el domicilio del responsable del gimnasio? → A: Configurables mediante variables de entorno al instalar el sistema; si faltan, se muestra un marcador ficticio. Pueden cambiarse sin publicar otra versión del aviso.

## Escenarios de usuario y pruebas *(obligatorio)*

### Historia de usuario 1 - Consulta del aviso de privacidad (Prioridad: P1)

Como visitante o usuario del sistema, quiero consultar el aviso de privacidad
vigente para conocer qué datos se recaban, con qué finalidad y cómo ejercer
mis derechos.

**Por qué esta prioridad**: Es el cimiento del sprint: no puede pedirse un
consentimiento sobre un aviso que no se puede leer. Entrega valor por sí sola
al informar al titular.

**Prueba independiente**: Puede probarse abriendo el aviso sin iniciar sesión
y verificando que muestre el texto y la versión vigente, y que los enlaces del
pie de la aplicación, del alta de clientes y del registro facial lleven a él.

**Escenarios de aceptación**:

1. **Dado** un visitante sin sesión iniciada, **Cuando** abre la página
   "Aviso de privacidad", **Entonces** ve el texto completo, el número de
   versión vigente y su fecha de publicación, sin que se le pida autenticarse.
2. **Dado** el aviso vigente, **Cuando** el titular lo lee, **Entonces**
   encuentra los datos que se recaban (distinguiendo los biométricos como
   sensibles), las finalidades, el responsable del tratamiento y la forma de
   ejercer sus derechos, incluida la revocación.
3. **Dado** cualquier pantalla de la aplicación, incluidas el alta de clientes
   y el registro facial, **Cuando** el usuario busca el aviso, **Entonces**
   dispone de un enlace visible hacia él (en el pie de la aplicación y, además,
   junto a cada casilla de consentimiento).
4. **Dado** un formulario con datos capturados sin guardar, **Cuando** el
   usuario abre el aviso desde su enlace, **Entonces** puede leerlo y volver al
   formulario sin perder lo capturado.
5. **Dado** un sistema instalado con el nombre y el domicilio del responsable
   configurados, **Cuando** se consulta el aviso, **Entonces** aparecen esos
   datos; y **Dado** que falte alguno, **Entonces** en su lugar aparece un
   marcador claramente identificado como ficticio.

---

### Historia de usuario 2 - Consentimiento en el alta de clientes (Prioridad: P1)

Como recepcionista o administrador, quiero registrar la aceptación del aviso
de privacidad del cliente al darlo de alta para cumplir con la obligación
legal de contar con su consentimiento.

**Por qué esta prioridad**: Detiene el problema en su origen: ningún cliente
nuevo entra al sistema sin consentimiento.

**Prueba independiente**: Puede probarse dando de alta un cliente con la
casilla marcada y verificando el consentimiento registrado, e intentando el
alta sin consentimiento desde la interfaz y directamente contra el servidor.

**Escenarios de aceptación**:

1. **Dado** el formulario de alta de un cliente con la casilla de aceptación
   sin marcar, **Cuando** el personal completa los datos, **Entonces** el botón
   de guardar permanece deshabilitado y el formulario indica que el propio
   cliente debe marcar la casilla.
2. **Dado** la casilla marcada personalmente por el cliente y datos válidos,
   **Cuando** el personal guarda, **Entonces** se crea el cliente y, en la
   misma operación, su consentimiento de datos personales con titular, tipo,
   versión del aviso, fecha y hora, y el usuario del personal que atendió.
3. **Dado** una solicitud de alta enviada directamente al servidor sin
   consentimiento (o con el consentimiento negado), **Cuando** se procesa,
   **Entonces** el sistema responde `400` con un mensaje en español y no crea
   el cliente ni ningún consentimiento.
4. **Dado** un formulario abierto con una versión del aviso que dejó de ser la
   vigente, **Cuando** se intenta guardar, **Entonces** el sistema responde
   `400`, indica que el aviso cambió y pide revisarlo y aceptar la versión
   nueva, sin crear el cliente.
5. **Dado** un cliente existente con consentimiento de datos personales
   pendiente o desactualizado, **Cuando** el recepcionista o el administrador
   abre su ficha, **Entonces** el sistema lo advierte y permite que el cliente
   acepte la versión vigente y que el personal registre esa aceptación.

---

### Historia de usuario 3 - Consentimiento expreso para el registro facial (Prioridad: P1)

Como recepcionista o administrador, quiero solicitar un consentimiento
independiente para el tratamiento de datos biométricos antes de capturar el
rostro del cliente para que la información facial solo se almacene con su
autorización expresa.

**Por qué esta prioridad**: Es el riesgo legal más grave del sistema actual:
se almacenan datos sensibles sin autorización expresa.

**Prueba independiente**: Puede probarse abriendo el registro facial de un
cliente sin consentimiento biométrico, verificando que la cámara no se active
hasta marcar la casilla, y que el servidor rechace un registro sin
consentimiento.

**Escenarios de aceptación**:

1. **Dado** un cliente sin consentimiento biométrico vigente, **Cuando** se
   abre su registro facial, **Entonces** el sistema muestra una casilla de
   consentimiento biométrico, distinta de la de datos personales, y la cámara
   permanece desactivada mientras no esté marcada.
2. **Dado** la casilla marcada personalmente por el cliente y una captura
   válida, **Cuando** el personal guarda el rostro, **Entonces** se almacenan,
   en la misma operación, el descriptor facial y el consentimiento biométrico
   con titular, tipo, versión, fecha y hora, y usuario que atendió.
3. **Dado** un cliente sin consentimiento biométrico vigente, **Cuando** se
   envía al servidor un registro facial que tampoco lo otorga, **Entonces** el
   sistema responde `400` y no almacena el descriptor, aunque el cliente tenga
   consentimiento de datos personales.
4. **Dado** un cliente con consentimiento biométrico vigente, **Cuando** se
   reemplaza su rostro, **Entonces** el sistema no vuelve a pedir la casilla y
   muestra la versión y la fecha ya aceptadas.
5. **Dado** un cliente con un rostro almacenado antes de este sprint y sin
   consentimiento biométrico, **Cuando** intenta acceder por reconocimiento
   facial, **Entonces** no es identificado, el intento se rechaza y queda
   registrado.
6. **Dado** ese mismo cliente, **Cuando** marca la casilla biométrica en el
   registro facial y el personal guarda su consentimiento, **Entonces** vuelve
   a poder ser identificado, sin obligar a capturar el rostro de nuevo.

---

### Historia de usuario 4 - Consentimiento del personal (Prioridad: P2)

Como usuario del personal (administrador, recepcionista o entrenador), quiero
aceptar el aviso de privacidad en mi primer inicio de sesión para que el
tratamiento de mis datos de cuenta quede respaldado.

**Por qué esta prioridad**: Cubre a otro grupo de titulares, con menor volumen
y sensibilidad que los datos de los clientes.

**Prueba independiente**: Puede probarse iniciando sesión con una cuenta de
personal sin aceptación, verificando que no pueda usar ningún módulo hasta
aceptar y que en la siguiente sesión no se le vuelva a pedir.

**Escenarios de aceptación**:

1. **Dado** un usuario del personal sin aceptación registrada, **Cuando**
   inicia sesión, **Entonces** el sistema le muestra el aviso y solicita su
   aceptación antes de permitir el uso de cualquier módulo.
2. **Dado** ese usuario sin haber aceptado, **Cuando** solicita una operación
   de un módulo directamente al servidor, **Entonces** el sistema responde
   `403 Forbidden` indicando que debe aceptar el aviso.
3. **Dado** la pantalla de aceptación, **Cuando** el usuario marca la casilla y
   confirma, **Entonces** se registra su consentimiento y accede a los módulos
   de su rol.
4. **Dado** la pantalla de aceptación, **Cuando** el usuario no desea aceptar,
   **Entonces** puede cerrar su sesión y no se registra consentimiento alguno.
5. **Dado** un usuario que aceptó una versión anterior, **Cuando** inicia
   sesión o usa un módulo después de publicarse una versión nueva, **Entonces**
   se le solicita aceptar la nueva y su aceptación anterior se conserva.
6. **Dado** un usuario con la versión vigente aceptada, **Cuando** inicia
   sesión, **Entonces** accede directamente sin que se le vuelva a preguntar.

---

### Historia de usuario 5 - Revocación y eliminación de datos biométricos (Prioridad: P2)

Como administrador, quiero revocar el consentimiento de un cliente y eliminar
su información facial para atender su derecho de cancelación sin perder el
historial financiero.

**Por qué esta prioridad**: Permite ejercer el derecho de cancelación; depende
de que antes exista el registro de consentimientos.

**Prueba independiente**: Puede probarse revocando el consentimiento
biométrico de un cliente con pagos y accesos, y comprobando que su rostro
desaparece, que ya no se le identifica y que su historial permanece intacto.

**Escenarios de aceptación**:

1. **Dado** un cliente con consentimiento biométrico y rostro registrado,
   **Cuando** el administrador solicita la revocación, **Entonces** el sistema
   pide confirmación explicando que el rostro se eliminará de forma
   definitiva.
2. **Dado** la confirmación, **Cuando** se ejecuta la revocación, **Entonces**
   en la misma operación se registra la revocación (fecha, hora y usuario), se
   elimina el descriptor facial y ambas acciones quedan en auditoría.
3. **Dado** un cliente revocado, **Cuando** se presenta en el punto de acceso,
   **Entonces** el sistema no lo identifica, rechaza el intento con el motivo
   de rostro no identificado y registra el intento.
4. **Dado** un cliente revocado, **Cuando** se consultan sus pagos, membresías
   y accesos anteriores, **Entonces** permanecen completos y sin cambios.
5. **Dado** un usuario con rol recepcionista, entrenador o cliente, **Cuando**
   intenta revocar un consentimiento, **Entonces** el sistema responde
   `403 Forbidden` y no modifica nada.
6. **Dado** un cliente revocado, **Cuando** vuelve a autorizar el tratamiento,
   **Entonces** se registra un consentimiento nuevo, se captura su rostro de
   nuevo y la revocación anterior se conserva en el historial.

---

### Historia de usuario 6 - Consulta de consentimientos (Prioridad: P3)

Como administrador, quiero consultar el estado de consentimiento de cada
cliente y la auditoría de cambios para demostrar el cumplimiento ante una
revisión.

**Por qué esta prioridad**: Es evidencia de cumplimiento; aporta valor una vez
que existen consentimientos registrados.

**Prueba independiente**: Puede probarse abriendo la ficha de un cliente con
aceptaciones y una revocación, y verificando estados, versiones, fechas y
entradas de auditoría.

**Escenarios de aceptación**:

1. **Dado** una sesión de administrador, **Cuando** consulta la ficha de un
   cliente, **Entonces** ve, para cada tipo de consentimiento, su estado, la
   versión aceptada y la fecha.
2. **Dado** un cliente con varias aceptaciones o revocaciones, **Cuando** el
   administrador consulta su historial, **Entonces** ve cada evento en orden
   cronológico con tipo, versión, fecha, hora y usuario responsable.
3. **Dado** una sesión de administrador, **Cuando** consulta la auditoría,
   **Entonces** encuentra cada aceptación, revocación y eliminación biométrica
   con usuario, acción, fecha y resultado.
4. **Dado** una sesión de entrenador o cliente, **Cuando** intenta consultar
   consentimientos de un cliente, **Entonces** el sistema responde
   `403 Forbidden`.
5. **Dado** una sesión de recepcionista, **Cuando** consulta la ficha de un
   cliente, **Entonces** ve el estado actual de cada consentimiento, pero no el
   historial ni la auditoría.

---

### Casos límite

- **Fallo parcial en el alta**: si no puede registrarse el consentimiento, no
  se crea el cliente; si no puede crearse el cliente, no queda un
  consentimiento huérfano.
- **Fallo parcial en el registro facial**: descriptor y consentimiento se
  guardan juntos o ninguno.
- **Cliente ausente**: si el cliente no está presente para marcar la casilla,
  el personal no registra el consentimiento.
- **Captura abandonada**: si el cliente no tiene un rostro almacenado y se
  marca la casilla biométrica sin guardar ninguno, no se registra el
  consentimiento.
- **Fallo en la revocación**: si la eliminación del descriptor falla, la
  revocación no se da por hecha; se informa el error y puede reintentarse.
- **Revocación repetida**: revocar un consentimiento ya revocado, o inexistente
  sin rostro almacenado, no genera cambios y se informa con un mensaje claro.
- **Rostro previo sin consentimiento**: el administrador puede eliminarlo
  mediante la revocación aunque nunca se haya registrado una aceptación.
- **Baja del cliente**: la eliminación del rostro que ya ocurre al dar de baja
  a un cliente se audita como eliminación biométrica. La baja no revoca ni
  altera sus consentimientos; si se reactiva, el registro facial sigue las
  reglas ordinarias.
- **Cambio de versión del aviso**: ningún consentimiento anterior se borra ni
  se modifica; pasa a mostrarse como desactualizado.
- **Rostro con consentimiento desactualizado**: el cliente sigue siendo
  identificado, pero reemplazar su rostro exige aceptar la versión vigente.
- **Doble envío**: enviar dos veces la misma aceptación no produce registros
  duplicados para el mismo titular, tipo y versión mientras siga vigente.
- **Revocación y acceso simultáneos**: una vez completada la revocación, ningún
  intento posterior identifica al cliente.
- **Aviso no disponible**: si no puede obtenerse el aviso vigente, no se
  permiten nuevas aceptaciones y se muestra un mensaje en español sin detalles
  técnicos. Mientras no esté disponible, el personal tampoco puede usar los
  módulos.

## Requisitos *(obligatorio)*

### Requisitos funcionales

#### Aviso de privacidad

- **FR-001**: El sistema DEBE entregar el texto del aviso de privacidad
  vigente, su versión y su fecha de publicación sin requerir autenticación.
- **FR-002**: El aviso DEBE describir en español los datos que se recaban
  (identificando los biométricos como sensibles), las finalidades, el
  responsable del tratamiento, la conservación y eliminación de los datos y la
  forma de ejercer los derechos del titular, incluidos el medio para pedir la
  revocación biométrica y para presentar solicitudes sobre datos personales. El
  nombre y el domicilio del responsable se configuran al instalar el sistema;
  cada dato que falte se sustituye por un marcador claramente identificado como
  ficticio.
- **FR-003**: El sistema DEBE tener en todo momento una única versión vigente
  del aviso y conservar el texto de las versiones anteriores, de modo que cada
  consentimiento pueda relacionarse con el texto de la versión que se aceptó.
  Una versión publicada no se edita (todo cambio de texto genera una versión
  nueva) y la publicación la realiza el equipo del proyecto al actualizar la
  instalación. Los datos configurables del responsable quedan fuera de este
  versionado: cambiarlos no crea una versión ni exige una nueva aceptación, y
  el sistema no conserva cuáles se mostraron en cada aceptación.
- **FR-004**: El sistema DEBE mostrar un enlace al aviso en el formulario de
  alta de clientes, en el registro facial y en el pie de la aplicación.

#### Registro de consentimientos

- **FR-005**: El sistema DEBE manejar dos tipos de consentimiento
  independientes: datos personales y datos biométricos. Aceptar uno no implica
  aceptar el otro.
- **FR-006**: Cada consentimiento DEBE guardar el titular (cliente o usuario
  del personal), el tipo, la versión del aviso aceptada, la fecha y hora y el
  usuario que lo registró. La casilla de consentimiento de un cliente, de
  cualquiera de los dos tipos, la marca personalmente el titular en el equipo
  del gimnasio; la pantalla lo indica con un texto dirigido a él y el usuario
  registrado es el miembro del personal que atendió. Este sprint no verifica
  por medios técnicos quién marcó la casilla.
- **FR-007**: El sistema DEBE conservar el historial de consentimientos: las
  aceptaciones y revocaciones nunca se borran ni se sobrescriben.
- **FR-008**: El sistema DEBE validar en el servidor el consentimiento y la
  versión aceptada; los controles de la interfaz no sustituyen esta validación.
- **FR-009**: Cuando cambie la versión del aviso, el sistema DEBE solicitar una
  nueva aceptación en la siguiente interacción relevante: inicio de sesión o
  uso de un módulo (personal), apertura de la ficha (advertencia sobre
  cualquier consentimiento desactualizado) y registro o reemplazo del rostro
  (aceptación biométrica).

#### Clientes

- **FR-010**: El sistema DEBE impedir el alta de un cliente sin consentimiento
  de datos personales sobre la versión vigente, respondiendo `400` con un
  mensaje en español y sin crear el registro.
- **FR-011**: El alta del cliente y el registro de su consentimiento DEBEN
  completarse juntos o no realizarse.
- **FR-012**: El formulario de alta DEBE mantener deshabilitado el botón de
  guardar mientras la casilla de aceptación no esté marcada. La casilla nunca
  aparece marcada de antemano.
- **FR-013**: El administrador y el recepcionista DEBEN poder registrar el
  consentimiento de un cliente existente: el de datos personales, pendiente o
  desactualizado, desde la ficha; y el biométrico, pendiente, desactualizado o
  revocado, desde el registro facial (junto con la captura o, si ya existe un
  rostro almacenado, por sí solo). Un consentimiento de datos personales
  pendiente o desactualizado se advierte en la ficha, pero no impide corregir
  los datos del cliente. La ficha advierte también un consentimiento biométrico
  desactualizado, o pendiente con rostro almacenado, y enlaza al registro
  facial.

#### Registro facial y control de acceso

- **FR-014**: El sistema DEBE rechazar con `400`, sin almacenar el descriptor,
  todo registro o reemplazo de rostro sin consentimiento biométrico vigente, ya
  sea registrado antes u otorgado en la misma operación.
- **FR-015**: Si el cliente no tiene un consentimiento biométrico vigente, la
  pantalla de registro facial DEBE mantener deshabilitadas la cámara y la
  acción de guardar mientras la casilla correspondiente no esté marcada. La
  casilla nunca aparece marcada de antemano.
- **FR-016**: El control de acceso NO DEBE utilizar para identificar rostros de
  clientes cuyo consentimiento biométrico esté pendiente o revocado, sin
  periodo de gracia para los registrados antes de este sprint. Esos intentos se
  rechazan como rostro no identificado y se registran. Un rostro almacenado sin
  consentimiento se conserva sin utilizarse hasta que se registre la
  aceptación o el administrador lo elimine.
- **FR-017**: El descriptor facial NO DEBE exponerse en ninguna respuesta del
  sistema, incluidas las consultas de consentimientos y la auditoría.

#### Personal

- **FR-018**: El sistema DEBE exigir a administradores, recepcionistas y
  entrenadores la aceptación de la versión vigente del aviso antes de permitir
  el uso de los módulos, y rechazar en el servidor con `403 Forbidden` las
  operaciones de quien no la tenga. Quedan disponibles únicamente la consulta
  del aviso, la aceptación y el cierre de sesión.
- **FR-019**: Solo el propio usuario DEBE poder registrar su aceptación como
  miembro del personal.

#### Revocación y eliminación

- **FR-020**: Solo el administrador DEBE poder revocar el consentimiento
  biométrico de un cliente; recepcionista, entrenador y cliente reciben
  `403 Forbidden`. El consentimiento de datos personales no puede revocarse
  desde el sistema.
- **FR-021**: La revocación DEBE pedir confirmación y, en una sola operación,
  registrar la revocación y eliminar de forma definitiva el descriptor facial.
- **FR-022**: La revocación NO DEBE eliminar ni alterar la ficha del cliente,
  sus pagos, membresías, accesos ni registros de auditoría.

#### Consulta y auditoría

- **FR-023**: El administrador DEBE poder consultar en la ficha del cliente el
  estado, la versión y la fecha de cada consentimiento, junto con su historial.
- **FR-024**: El recepcionista DEBE poder consultar solo el estado actual de
  los consentimientos de un cliente (con su versión y fecha), sin historial ni
  auditoría; el entrenador y el cliente no tienen acceso a esta información.
  Toda consulta no permitida recibe `403 Forbidden`.
- **FR-025**: El sistema DEBE registrar en auditoría cada aceptación,
  revocación y eliminación biométrica (incluida la causada por la baja de un
  cliente), con usuario, acción, titular afectado, fecha y resultado, sin datos
  biométricos.

### Entidades clave

- **Aviso de privacidad**: Texto informativo identificado por una versión y una
  fecha de publicación. Una sola versión está vigente; las anteriores se
  conservan. Muestra los datos del responsable configurados en la instalación.
- **Consentimiento**: Evidencia de que un titular aceptó el aviso para un tipo
  de tratamiento. Reúne titular, tipo (datos personales o datos biométricos),
  versión aceptada, fecha y hora, usuario que lo registró y, en su caso, fecha
  y usuario de la revocación. De él se deriva el estado del titular.
- **Cliente**: Titular de datos personales y, si lo autoriza, biométricos. No
  puede crearse sin consentimiento de datos personales.
- **Usuario del personal**: Titular de sus datos de cuenta; debe aceptar el
  aviso para usar el sistema. También figura como responsable de los registros.
- **Información facial**: Descriptor biométrico de un cliente. Solo se almacena
  y utiliza con consentimiento biométrico y se elimina al revocarlo.
- **Registro de auditoría**: Evidencia de cada aceptación, revocación y
  eliminación biométrica.

## Criterios de éxito *(obligatorio)*

### Resultados medibles

- **SC-001**: El 100 % de los clientes creados a partir de este sprint cuenta
  con un consentimiento de datos personales con versión, fecha y responsable.
- **SC-002**: El 100 % de los intentos de alta o de registro facial sin el
  consentimiento correspondiente se rechaza, incluso omitiendo la interfaz, sin
  dejar datos almacenados.
- **SC-003**: Ningún cliente sin consentimiento biométrico, o con él revocado,
  es identificado en el punto de acceso.
- **SC-004**: Tras una revocación, el rostro queda eliminado de inmediato y el
  100 % de los pagos, membresías y accesos previos del cliente se conserva.
- **SC-005**: Una persona sin cuenta llega al aviso vigente con un solo clic
  desde el pie de la aplicación.
- **SC-006**: Registrar la aceptación añade menos de 30 segundos al alta de un
  cliente, sin contar la lectura del aviso.
- **SC-007**: El administrador obtiene en menos de 1 minuto el estado, la
  versión, la fecha y el historial de consentimientos de cualquier cliente.
- **SC-008**: El 100 % de las aceptaciones, revocaciones y eliminaciones
  biométricas aparece en la auditoría.
- **SC-009**: El flujo demostrable de los seis pasos del insumo del sprint se
  completa de principio a fin sin errores.

## Supuestos

- Un consentimiento biométrico desactualizado no bloquea el acceso: el cliente
  sigue siendo identificado mientras no se revoque. La ficha lo advierte y la
  nueva aceptación se solicita en el registro facial, obligatoriamente al
  reemplazar el rostro.
- El requisito del insumo de "rechazar los intentos de acceso facial con el
  motivo correspondiente" tras revocar se cumple con el motivo de rostro no
  identificado: sin descriptor, el sistema no puede saber de quién se trata y
  el intento no se asocia al cliente.
- Las cuentas con rol cliente quedan fuera de la exigencia de aceptación al
  iniciar sesión; el consentimiento de los clientes se registra a través del
  personal sobre su ficha.
- El aviso describe los datos que el sistema recaba realmente. El insumo
  menciona la dirección, pero la ficha de cliente actual no la incluye (registra
  nombre, teléfono, correo y notas); este sprint no agrega ese campo.
- La eliminación biométrica abarca los datos operativos del sistema; la gestión
  de copias de respaldo externas queda fuera de este sprint.
- El texto del aviso es una propuesta académica en español que debe revisar el
  responsable del proyecto; no constituye un dictamen jurídico.

### Dependencias

- Sprint 1 (clientes, usuarios y roles), Sprint 2 (registro facial, control de
  acceso y auditoría) y Sprint 4 (no exponer datos biométricos).
- El Sprint 6 (despliegue) depende de que este sprint esté terminado.
- Reglas heredadas aplicables: RN-01, RN-06, RN-09, RN-12, RN-13 y RN-14.
  Reglas del sprint: RN-S5-01 a RN-S5-07.
- Los cambios de estructura de datos se agregan como una migración nueva
  numerada, sin editar las ya aplicadas, conforme a las restricciones heredadas
  del proyecto.
- Restricciones fijadas en la aclaración: cada versión del aviso es un archivo
  propio en el repositorio y publicarla requiere volver a desplegar; el nombre
  y el domicilio del responsable se configuran mediante variables de entorno.
- **Gobernanza**: el alcance de este sprint no figura aún en el alcance del MVP
  de `docs/project-context.md` y añade una etapa más a la base de datos
  (Principios I y IV de la constitución). Requiere que el equipo lo autorice y
  que se actualice la documentación.

### Fuera de alcance

- Portal de autoservicio para que el cliente gestione sus derechos ARCO.
- Revocación del consentimiento de datos personales desde el sistema.
- Editor o publicación del aviso desde la aplicación.
- Envío de correos o SMS de confirmación del consentimiento.
- Firma autógrafa o digital del aviso.
- Cifrado de campos adicionales de la base de datos.
- Dictamen jurídico del texto del aviso.
- Modo offline y caché local.
