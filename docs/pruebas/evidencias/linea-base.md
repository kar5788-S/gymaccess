# Línea base antes del Sprint 6 (T001)

- **Fecha**: 2026-11-29
- **Commit**: `71117a0` (rama `feature/sprint-6-despliegue`), sin cambios de código
- **Entorno**: Windows 11, Node.js 20.20.0, npm 10.8.2

| Verificación | Comando | Resultado |
|---|---|---|
| Pruebas del backend | `npm test` en `gymaccess/backend` | 41 archivos y 403 pruebas aprobadas |
| Pruebas del frontend | `npm test` en `gymaccess/frontend` | 20 archivos y 77 pruebas aprobadas |
| Compilación | `npm run build` en `gymaccess/frontend` | Correcta |

Avisos presentes antes de cualquier cambio: advertencias `act(...)` de React en
algunas pruebas del frontend y aviso de Vite por un archivo mayor de 500 kB.
