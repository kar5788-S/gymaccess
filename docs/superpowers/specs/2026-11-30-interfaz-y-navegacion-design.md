# Interfaz y navegación de GymAccess

Fecha: 2026-11-30. Pedido por la persona responsable del proyecto.

## Intención

Que el sistema se vea más agradable y sea más fácil de usar, sin agregar
funciones. El acento cambia de naranja a rojo.

## Objetivos

- Cada rol ve solo las opciones que puede usar (el entrenador entraba a
  «Acceso» y recibía «no tiene permisos»; recepción veía Suspender, Cancelar y
  Reactivar, que el servidor rechaza).
- Navegación clara: menú lateral en escritorio, barra superior en pantallas
  angostas y pestañas por módulo.
- Texto legible: fondo oscuro con color base, listas desplegables oscuras,
  etiquetas sin mayúsculas sostenidas.
- Pantallas ordenadas: indicadores agrupados, estados como insignias, acciones
  destructivas distinguibles, mensajes visibles y resultado del acceso junto a
  la cámara.

## No objetivos

- Funciones, endpoints, permisos o datos nuevos.
- Cambiar la edición de clientes (D-17), el registro de un mismo rostro (D-19) o
  quitar el botón de intento sin cámara.

## Enfoques considerados

| Enfoque | A favor | En contra | Decisión |
|---|---|---|---|
| Solo hoja de estilos | Riesgo mínimo | No corrige las opciones sin permiso | Descartado |
| Estilos y reorganización de la presentación | Resuelve navegación y legibilidad sin tocar el servidor | Hay que revisar algunos casos | **Elegido** |
| Rediseño completo de flujos | Mayor mejora | Repetir casi todas las pruebas cerca de la entrega | Descartado |

## Colores

| Uso | Valor |
|---|---|
| Fondo | `#0d0f13` |
| Superficie | `#161a21` |
| Texto secundario | `#b4bac5` |
| Acento (rojo) | `#d62839` |
| Texto en rojo sobre fondo oscuro | `#ff7a83` |

## Comprobación

Pruebas automáticas del frontend, compilación y revisión en el navegador por rol
con datos simulados.

## Segunda versión (2026-12-01)

La primera versión se consideró demasiado simple. Se agrega, sin funciones del
servidor nuevas:

- Logo de GymAccess vectorizado a partir de los PNG originales (de baja
  resolución); copias en alta calidad en docs/logos/alta-calidad/.
- La señal inalámbrica del logo como motivo en encabezados e inicio de sesión.
- Escaneo facial animado en el inicio de sesión y marco de escaneo en la cámara.
- Gráficas del panel calculadas con los mismos indicadores, avatares con
  iniciales y animaciones que se apagan con «reducir movimiento».
- Botón para mostrar la contraseña.

Para volver a una versión anterior: node respaldos/interfaz/restaurar.mjs
(carpeta local, fuera del repositorio).
