# Contrato de la API: cambios del Sprint 6

Se mantienen los contratos de los Sprints 1 a 5 y la envolvente
`{ exito, datos, mensaje }` / `{ exito, error: { codigo, mensaje } }`.

## `GET /api/health` (nuevo, público)

Sin autenticación. No expone versiones, nombres de variables ni datos del servidor.

**200**: el proceso responde y la base contesta una consulta.

```json
{ "exito": true, "datos": { "modo": "produccion", "baseDatos": "ok" }, "mensaje": "Servicio disponible." }
```

**503**: la base no contesta.

```json
{ "exito": false, "error": { "codigo": "SERVICIO_NO_DISPONIBLE", "mensaje": "El servicio no está disponible. Intente de nuevo más tarde." } }
```

`modo` es `produccion` o `desarrollo`.

## `POST /api/auth/login` (ajuste)

| Caso | Respuesta |
|---|---|
| Credenciales incorrectas o cuenta inexistente | 401 `CREDENCIALES_INVALIDAS` |
| Quinto fallo consecutivo, o intento durante el bloqueo | 423 `CUENTA_BLOQUEADA` |
| Transcurridos 10 minutos | El conteo vuelve a cero y se evalúan las credenciales |

Cambia la duración (15 → 10 minutos) y el reinicio del conteo; los códigos y
mensajes no cambian.

## CORS

| Origen de la solicitud | Resultado |
|---|---|
| Igual a `CORS_ORIGEN` | Incluye `Access-Control-Allow-Origin` con ese valor |
| Cualquier otro | El navegador no recibe autorización para ese origen |

## Errores

| Caso | Respuesta |
|---|---|
| Cuerpo JSON mal formado | 400 `VALIDACION`, «El contenido de la solicitud no es válido.» |
| Error interno | 500 `ERROR_INTERNO`, mensaje genérico, sin detalles |
| Ruta inexistente | 404 `NO_ENCONTRADO` |
