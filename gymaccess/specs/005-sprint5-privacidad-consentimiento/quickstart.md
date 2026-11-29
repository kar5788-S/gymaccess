# Guía de validación — Sprint 5

**Especificación**: [spec.md](spec.md) | **Contrato**: [contracts/api.md](contracts/api.md) | **Datos**: [data-model.md](data-model.md)

## Requisitos previos

- Node.js 20+, MySQL 8.0.16+ (no la MariaDB de XAMPP; compruébelo con
  `SELECT VERSION();`) y un navegador con cámara.
- Base `gymaccess` con las migraciones 001 a 004 y sus seeds (ver
  `database/README.md`). Para validar D-2, registre **antes** de aplicar la
  migración 005 un cliente con rostro y una membresía activa ("cliente previo").
- Haga un respaldo de la base antes de aplicar la migración.

## Preparación

Desde `gymaccess/`, en Git Bash. PowerShell no admite la redirección `<`. Si
`mysql` no está en el `PATH`, use
`"/c/Program Files/MySQL/MySQL Server 8.0/bin/mysql.exe"`.

```bash
mysql -u root -p gymaccess < database/migrations/005_sprint5.sql

cd backend && npm install && npm test
cd ../frontend && npm install && npm test && npm run build
```

Resultado esperado: todas las pruebas pasan (línea base previa al sprint: 281 en
backend y 24 en frontend) y la compilación termina sin errores.

Arranque en dos terminales: `npm run dev` en `backend/` y en `frontend/`.

## Flujo demostrable (SC-009)

Cada cuenta de personal acepta el aviso la primera vez que entra, antes de
ejecutar sus pasos.

| N.º | Acción | Resultado esperado |
|---|---|---|
| 1 | Sin sesión, abrir `/privacidad` | Texto, versión 1, fecha y responsable (marcador ficticio si no se configuró). |
| 2 | Recepción registra un cliente | "Registrar cliente" deshabilitado hasta que se marca la casilla; luego se crea. |
| 3 | Abrir el registro de rostro de ese cliente | Segunda casilla; la cámara no se enciende hasta marcarla. Capturar y guardar. |
| 4 | Administrador abre la ficha del cliente | Ambos consentimientos vigentes con versión y fecha; historial visible. |
| 5 | Administrador revoca el biométrico y confirma; intento de acceso | Rostro eliminado; acceso rechazado como no identificado; pagos y accesos previos intactos. |
| 6 | `POST /api/clientes` sin `consentimiento` con token de recepción | `400 CONSENTIMIENTO_REQUERIDO`; el cliente no existe. |

## Escenarios de validación

### Aviso (HU1)

1. El enlace del pie funciona en el inicio de sesión y dentro de la aplicación.
2. Abrir el aviso desde el alta con datos escritos no los borra.
3. Con `PRIVACIDAD_RESPONSABLE_NOMBRE` y `…_DOMICILIO` definidas, aparecen esos
   datos; quitando una, aparece su marcador ficticio.

### Personal (HU4)

4. Primer inicio del administrador: pantalla de aceptación; ningún módulo
   accesible.
5. Sin aceptar, `GET /api/clientes` responde `403 AVISO_NO_ACEPTADO`.
6. "Cerrar sesión" desde la pantalla de aceptación no registra nada.
7. Tras aceptar, se entra al sistema; al volver a iniciar sesión no se pide.
8. Un usuario con rol `cliente` entra sin pantalla de aceptación.
9. `POST /api/privacidad/mi-consentimiento` repetido responde `200` sin fila
   nueva.

### Alta y ficha (HU2)

10. `acepta: false` → `400 CONSENTIMIENTO_REQUERIDO`.
11. `version_aviso: 99` → `400 VERSION_AVISO_DESACTUALIZADA`.
12. Posible duplicado: confirmar y reenviar con la casilla marcada crea un solo
    cliente y un solo consentimiento.
13. Editar un cliente previo sin consentimiento está permitido y la ficha
    advierte que está pendiente.
14. Regularizar datos personales desde la ficha lo deja vigente.

### Rostro y acceso (HU3, D-2)

15. El cliente previo intenta acceder: rechazado, `rostro_no_identificado`,
    registrado en el historial.
16. `POST /api/rostros` sin consentimiento → `400`; la tabla `rostros` no cambia.
17. En su registro facial, marcar la casilla y registrar sin recapturar: vuelve a
    ser identificado.
18. Reemplazar el rostro de un cliente vigente no pide casilla y muestra versión
    y fecha.
19. Marcar la casilla de un cliente sin rostro y salir sin guardar no crea
    consentimiento.

### Revocación y consulta (HU5, HU6)

20. Cancelar la confirmación no cambia nada.
21. Recepción, entrenador y cliente reciben `403` al revocar.
22. Revocar dos veces: la segunda responde `409 SIN_CONSENTIMIENTO_REVOCABLE`.
23. Revocar un rostro previo nunca consentido lo elimina y el estado queda
    `revocado`.
24. Tras revocar, volver a capturar exige la casilla y conserva la revocación en
    el historial.
25. Recepción ve estados, no historial (`403`); el entrenador no ve nada (`403`).
26. Dar de baja un cliente con rostro genera `eliminar_biometrico` en auditoría.
27. `GET /api/auditoria?modulo=consentimientos` muestra aceptaciones,
    revocaciones y eliminaciones.
28. Ninguna respuesta de los pasos anteriores contiene `descriptor`.

### Cambio de versión

Hágalo al final, en un entorno de prueba.

29. Añadir `aviso-v2.json` y reiniciar el backend: `/privacidad` muestra la
    versión 2.
30. El personal debe aceptar de nuevo, también a media sesión; las filas de la
    versión 1 se conservan.
31. Un cliente con biométrico de la versión 1 aparece desactualizado, la ficha
    lo advierte, sigue siendo identificado y debe aceptar para reemplazar su
    rostro.
32. Un formulario de alta abierto antes del reinicio responde
    `VERSION_AVISO_DESACTUALIZADA` y vuelve a pedir la casilla.

Al terminar, quite `aviso-v2.json` si no se va a publicar y descarte la base de
prueba.

### Fallos parciales (solo en una base de prueba)

33. Ejecutar `CREATE TRIGGER prueba_fallo_alta BEFORE INSERT ON consentimientos
    FOR EACH ROW SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'fallo de prueba';`.
    Registrar un cliente responde error y no queda fila en `clientes`. Terminar
    con `DROP TRIGGER prueba_fallo_alta;`.
34. Ejecutar `CREATE TRIGGER prueba_fallo_revocacion BEFORE DELETE ON rostros
    FOR EACH ROW SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'fallo de prueba';`.
    Revocar responde error, el rostro permanece y no hay evento de revocación ni
    auditoría. Terminar con `DROP TRIGGER prueba_fallo_revocacion;`.

## Rendimiento y revocación

- Con unos 500 clientes con rostro consentido, el intento de acceso responde en
  menos de 200 ms en el 95 % de los casos (meta heredada).
- Comprobación en SQL tras revocar: no hay fila en `rostros` y los conteos de
  `pagos`, `membresias` y `accesos` del cliente son los mismos que antes.
