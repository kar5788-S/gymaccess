# Contrato — API REST (Sprint 5)

**Fecha**: 2026-11-26 | **Especificación**: [spec.md](../spec.md) | **Investigación**: [research.md](../research.md)

Amplía los contratos de los sprints anteriores. Se conservan la base `/api`, la
autenticación `Authorization: Bearer <token>`, la envolvente
`{ exito, datos, mensaje }` / `{ exito, error: { codigo, mensaje } }` y las
consultas parametrizadas. **Ninguna respuesta incluye el descriptor facial.**

## Cambios que rompen el contrato anterior

1. `POST /api/clientes` exige `consentimiento`.
2. `POST /api/rostros` exige `consentimiento` si el cliente no tiene uno
   biométrico vigente.
3. Toda ruta protegida responde `403 AVISO_NO_ACEPTADO` al personal sin la
   versión vigente aceptada.

## Códigos de error nuevos

| Código | HTTP | Cuándo | Mensaje para el usuario |
|---|---|---|---|
| `CONSENTIMIENTO_REQUERIDO` | `400` | Falta `consentimiento` o `acepta` no es `true` | "Se requiere la aceptación del aviso de privacidad." |
| `VERSION_AVISO_DESACTUALIZADA` | `400` | `version_aviso` ausente o distinta de la vigente | "El aviso de privacidad cambió. Revise la versión vigente y acéptela." |
| `AVISO_NO_ACEPTADO` | `403` | Personal sin la versión vigente aceptada | "Debe aceptar el aviso de privacidad para continuar." |
| `AVISO_NO_DISPONIBLE` | `503` | No se puede cargar el aviso vigente | "El aviso de privacidad no está disponible. Intente más tarde." |
| `SIN_CONSENTIMIENTO_REVOCABLE` | `409` | No hay consentimiento biométrico ni rostro que revocar | "El cliente no tiene consentimiento biométrico ni rostro registrado que revocar." |

Se reutilizan `VALIDACION`, `NO_AUTENTICADO`, `SIN_PERMISO`, `NO_ENCONTRADO`,
`CLIENTE_NO_ACTIVO`, `ROSTRO_NO_ENCONTRADO` y `ERROR_INTERNO`.

## Matriz de permisos (ampliación)

| Método y ruta | público | administrador | recepcionista | entrenador | cliente | Exige aviso aceptado |
|---|---|---|---|---|---|---|
| `GET /api/privacidad/aviso` | ✅ | ✅ | ✅ | ✅ | ✅ | No |
| `GET /api/privacidad/mi-consentimiento` | `401` | ✅ | ✅ | ✅ | `403` | No |
| `POST /api/privacidad/mi-consentimiento` | `401` | ✅ | ✅ | ✅ | `403` | No |
| `GET /api/clientes/:id/consentimientos` | `401` | ✅ | ✅ | `403` | `403` | Sí |
| `GET /api/clientes/:id/consentimientos/historial` | `401` | ✅ | `403` | `403` | `403` | Sí |
| `POST /api/clientes/:id/consentimientos` | `401` | ✅ | ✅ | `403` | `403` | Sí |
| `POST /api/clientes/:id/consentimientos/biometricos/revocacion` | `401` | ✅ | `403` | `403` | `403` | Sí |

Orden de comprobación en rutas protegidas: token (`401`) → aviso del personal
(`403 AVISO_NO_ACEPTADO`) → rol (`403 SIN_PERMISO`) → validación (`400`).
`POST /api/auth/login` no cambia.

## Aviso

### `GET /api/privacidad/aviso`

Sin autenticación. `200`:

```json
{
  "exito": true,
  "datos": {
    "version": 1,
    "fecha_publicacion": "2026-11-26",
    "titulo": "Aviso de privacidad",
    "secciones": [{ "titulo": "Datos que recabamos", "parrafos": ["…"] }],
    "responsable": { "nombre": "…", "domicilio": "…" }
  },
  "mensaje": ""
}
```

`503 AVISO_NO_DISPONIBLE` si no hay versión cargable.

## Consentimiento propio del personal

### `GET /api/privacidad/mi-consentimiento`

`200`:

```json
{
  "requiere_aceptacion": true,
  "version_vigente": 2,
  "estado": "desactualizado",
  "version_aceptada": 1,
  "fecha": "2026-11-26T15:30:00.000Z"
}
```

`version_aceptada` y `fecha` son `null` si el estado es `pendiente`.

### `POST /api/privacidad/mi-consentimiento`

```json
{ "acepta": true, "version_aviso": 2 }
```

El titular es siempre el usuario del token; no se admite otro identificador
(FR-019). `201` si registra la aceptación; `200` si ya estaba vigente. `datos`
tiene la misma forma que el `GET`. Errores: `CONSENTIMIENTO_REQUERIDO`,
`VERSION_AVISO_DESACTUALIZADA`.

## Consentimientos de un cliente

### `GET /api/clientes/:id/consentimientos`

`200`:

```json
{
  "cliente_id": 12,
  "version_vigente": 1,
  "rostro_registrado": true,
  "consentimientos": [
    { "tipo": "datos_personales", "estado": "vigente", "version": 1, "fecha": "…" },
    { "tipo": "datos_biometricos", "estado": "pendiente", "version": null, "fecha": null }
  ]
}
```

Siempre devuelve los dos tipos. `fecha` es la del último evento. No incluye
historial ni quién registró. `404` si el cliente no existe.

### `GET /api/clientes/:id/consentimientos/historial`

Solo administrador. `200`, en orden cronológico ascendente:

```json
[
  {
    "id": 7,
    "tipo": "datos_biometricos",
    "evento": "aceptacion",
    "version": 1,
    "fecha": "…",
    "registrado_por": { "id": 2, "nombre": "Ana" }
  }
]
```

### `POST /api/clientes/:id/consentimientos`

```json
{ "tipo": "datos_personales", "acepta": true, "version_aviso": 1 }
```

`201` si registra; `200` si ya estaba vigente. `datos` tiene la forma del `GET`
de estados. Errores:

- `400 VALIDACION`: `tipo` distinto de los dos admitidos.
- `400 CONSENTIMIENTO_REQUERIDO` / `VERSION_AVISO_DESACTUALIZADA`.
- `404 NO_ENCONTRADO`.
- Solo para `datos_biometricos`: `409 CLIENTE_NO_ACTIVO` si está de baja;
  `409 ROSTRO_NO_ENCONTRADO` si no hay rostro almacenado (en ese caso se acepta
  junto con la captura en `POST /api/rostros`).

### `POST /api/clientes/:id/consentimientos/biometricos/revocacion`

```json
{ "confirmar": true }
```

`200` con la forma del `GET` de estados (`rostro_registrado: false`, biométrico
`revocado`) y mensaje "Consentimiento biométrico revocado y rostro eliminado."
(o "Consentimiento biométrico revocado." si no había rostro). Errores:
`400 VALIDACION` sin `confirmar: true`; `404`; `409
SIN_CONSENTIMIENTO_REVOCABLE`. No existe ruta para revocar datos personales.

## Endpoints modificados

### `POST /api/clientes`

Campo nuevo obligatorio:

```json
{
  "nombre_completo": "Lucía Torres",
  "telefono": "5550000000",
  "consentimiento": { "acepta": true, "version_aviso": 1 }
}
```

- Sin consentimiento o con `acepta` distinto de `true`:
  `400 CONSENTIMIENTO_REQUERIDO`, sin crear nada.
- Versión no vigente: `400 VERSION_AVISO_DESACTUALIZADA`, sin crear nada.
- Orden: validadores de campos → consentimiento → duplicado
  (`409 POSIBLE_DUPLICADO`; el reenvío confirmado incluye de nuevo el
  consentimiento).
- La respuesta `201` no cambia. `PUT /api/clientes/:id` no exige consentimiento
  e ignora ese campo.

### `POST /api/rostros`

```json
{
  "cliente_id": 12,
  "descriptor": [0.01],
  "consentimiento": { "acepta": true, "version_aviso": 1 }
}
```

(`descriptor` lleva 128 valores.)

- Si el estado biométrico es `vigente`, `consentimiento` es opcional y se
  ignora.
- En cualquier otro estado es obligatorio: `400 CONSENTIMIENTO_REQUERIDO` o
  `VERSION_AVISO_DESACTUALIZADA`, sin almacenar el descriptor.
- Orden: `404` → `409 CLIENTE_NO_ACTIVO` → `400 DESCRIPTOR_INVALIDO` →
  consentimiento.
- La respuesta `201` no cambia.

### `POST /api/accesos/intento`

Misma petición y respuesta. Los rostros de clientes sin aceptación biométrica o
revocados no participan: el resultado es `rechazado` con motivo
`rostro_no_identificado` y `cliente: null`.

### `PUT /api/clientes/:id` (baja)

Misma petición y respuesta. Si la baja elimina un rostro, se audita
`eliminar_biometrico`.

## Auditoría

`GET /api/auditoria?modulo=consentimientos` (sin cambios de contrato) devuelve:

| `accion` | `descripcion` (ejemplo) |
|---|---|
| `aceptar_consentimiento` | "Titular: cliente #12; tipo: datos_biometricos; versión: 1." |
| `revocar_consentimiento` | "Titular: cliente #12; tipo: datos_biometricos; versión: 1." |
| `eliminar_biometrico` | "Titular: cliente #12; motivo: revocación." / "motivo: baja del cliente." |

## Interfaz de usuario

| Ruta | Quién | Contenido |
|---|---|---|
| `/privacidad` | Cualquiera, con o sin sesión | Aviso vigente, versión, fecha y responsable. |
| (sin ruta propia) | Personal con aceptación pendiente | Pantalla de aceptación en lugar de los módulos; permite cerrar sesión. |
| `/clients/registro` | administrador, recepcionista | Casilla del titular; "Registrar cliente" deshabilitado hasta marcarla (solo en altas). |
| `/clients/:id` | administrador, recepcionista | Ficha con estados; regularización de datos personales; advertencia del biométrico desactualizado o pendiente con rostro almacenado, con enlace al registro facial; historial y revocación solo para administrador. |
| `/access/rostro` | administrador, recepcionista | Casilla biométrica o versión ya aceptada; cámara solo con consentimiento; opción de registrar el consentimiento sin recapturar. |
| Pie de la aplicación | Todas las pantallas | Enlace "Aviso de privacidad" (abre otra pestaña). |
