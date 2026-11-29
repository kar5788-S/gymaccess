# Guía de validación: Despliegue en producción

Guía para comprobar de extremo a extremo que el sprint funciona. Detalles en
[contracts/operations.md](contracts/operations.md),
[contracts/api.md](contracts/api.md) y
[contracts/test-matrix.md](contracts/test-matrix.md). Los comandos nuevos existirán
tras la implementación.

## Requisitos previos

- Cuentas de Vercel y Railway, y acceso al repositorio en GitHub.
- MySQL 8.0 local (`mysql` y `mysqldump`) y equipo con cámara.
- Rama fusionada en `main`.
- Una carpeta privada fuera del repositorio para respaldos.

## 1. Antes de publicar

```bash
cd gymaccess/backend && npm test
cd ../frontend && npm test && npm run build
```

Esperado: 0 fallos. Después, `npm run perf:access` con una base `*_perf`: informa
el percentil 95.

## 2. Publicar (en este orden)

1. Railway: crear el proyecto y el servicio MySQL fijando `mysql:8.4`.
2. Activar el proxy TCP y ejecutar `npm run db:migrate-production`.
3. Ejecutar `npm run db:seed-admin` con credenciales propias.
4. Crear el servicio del backend, cargar sus variables y generar su dominio.
5. Vercel: crear el proyecto con `VITE_API_URL` y publicar.
6. Poner en `CORS_ORIGEN` la dirección de producción de Vercel y volver a desplegar el backend.
7. Desactivar el proxy TCP.

`CORS_ORIGEN` es obligatoria: hasta el paso 6 se usa la dirección que tendrá el
proyecto de Vercel (se puede reservar el nombre antes).

## 3. Verificar

```bash
cd gymaccess/backend
npm run deploy:verify -- --api https://<backend> --web https://<frontend>
```

Esperado: las 8 comprobaciones aprobadas. A mano: la cámara se activa y la
auditoría muestra el inicio de sesión.

## 4. Matriz y flujo principal

Crear las cuentas de recepcionista, entrenador y cliente (12 caracteres o más,
distintas). Ejecutar la matriz en el orden indicado y registrar evidencias.
Esperado: ningún caso crítico en `no aprobado`.

## 5. Respaldo y restauración

Activar el proxy, sin actividad en el sistema:

```bash
npm run db:backup -- --out <carpeta-privada>
```

Desactivar el proxy. Con `DB_*` apuntando a una base local de prueba vacía:

```bash
npm run db:restore -- --file <carpeta-privada>/<archivo>.sql
```

Esperado: conteos iguales en menos de 30 minutos. Repetir el respaldo cada día
hasta la exposición.

## 6. Cierre

- Revisar el consumo de Railway frente al 15 de diciembre (FR-035).
- Grabar el video (hasta 5 minutos).
- Actualizar Notion y Jira con el estado real.
- Enviar el paquete; las credenciales, por un canal privado.

## Si algo falla

| Síntoma | Revisar |
|---|---|
| El backend no arranca | Mensaje de variables en los registros de Railway |
| El navegador bloquea las peticiones | `CORS_ORIGEN` exacto, sin barra final |
| Error 404 al recargar | `vercel.json` en la raíz del proyecto de Vercel |
| La compilación falla en Vercel | `VITE_API_URL` y versión de Node |
| No hay proxy TCP | Limitación de la cuenta de prueba (R-56) |
| Migración a medias | Vaciar la base y repetir desde el inicio (solo antes de la entrega) |
