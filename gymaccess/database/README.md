# Base de datos

MySQL local con motor **InnoDB** y codificación **utf8mb4**.

## Contenido

| Ruta | Descripción |
|---|---|
| `migrations/001_initial.sql` | Estructura inicial: `usuarios`, `clientes` y tablas base de membresías/pagos (Sprint 1) |
| `migrations/002_sprint2.sql` | Sprint 2: `estado` en `clientes` (baja sin borrado, FR-003/FR-022), `descripcion`/`estado` en tipos, `precio` congelado en membresías, pagos obligatorios con método `efectivo`, y tablas nuevas `rostros`, `accesos`, `auditoria` |
| `migrations/003_sprint3.sql` | Sprint 3 (tercera etapa de BD, R-36): tablas nuevas `entrenadores`, `asignaciones_entrenador`, `rutinas`, `ejercicios_rutina`, `objetivos_entrenamiento` y `progresos_clientes`, más la vista `estadisticas_dashboard` con los indicadores globales. Sin `ALTER` sobre tablas existentes y sin seeds nuevos |
| `migrations/004_sprint4.sql` | Sprint 4: `estado` en `pagos` (`confirmado`, `pendiente`, `anulado` con `confirmado` por defecto; aclaración Q5) e índices `idx_pagos_fecha`, `idx_pagos_estado`, `idx_membresias_estado`, `idx_membresias_vencimiento`, `idx_accesos_fecha_hora (fecha, hora)` y `idx_rostros_estado` (RN-S4-04, research R-43). Sin tablas nuevas y sin seeds |
| `migrations/005_sprint5.sql` | Sprint 5: tabla nueva `consentimientos` (registro de **solo inserción**, sin `UPDATE` ni `DELETE`). Requiere **MySQL 8.0.16 o posterior** (no MariaDB) para aplicar sus restricciones `CHECK`. Sin `ALTER` y sin seeds |
| `seeds/001_admin_inicial.sql` | Cuenta administradora inicial (bcrypt cost 10) |
| `seeds/002_tipos_membresia.sql` | Tipos de membresía de ejemplo: mensual (30 días), trimestral (90) y anual (365) |

## Aplicar (orden obligatorio)

```bash
mysql -u root -p -e "CREATE DATABASE gymaccess CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
mysql -u root -p gymaccess < migrations/001_initial.sql
mysql -u root -p gymaccess < migrations/002_sprint2.sql
mysql -u root -p gymaccess < migrations/003_sprint3.sql
mysql -u root -p gymaccess < migrations/004_sprint4.sql
mysql -u root -p gymaccess < migrations/005_sprint5.sql
mysql -u root -p gymaccess < seeds/001_admin_inicial.sql
mysql -u root -p gymaccess < seeds/002_tipos_membresia.sql
```

Sobre una base ya existente del Sprint 1, basta con aplicar
`002_sprint2.sql`, `003_sprint3.sql`, `004_sprint4.sql` y `005_sprint5.sql`
(más sus seeds correspondientes). La migración 003 usa `CREATE TABLE IF NOT EXISTS` y
`CREATE OR REPLACE VIEW`, por lo que se puede aplicar sin riesgo sobre la
base vigente; la migración 004 usa `ALTER TABLE` simples sin guarda
`IF NOT EXISTS`, por lo que se aplica **una sola vez** (convención de esta
carpeta: no editar un archivo ya aplicado, crear una nueva migración).

La migración 005 se aplica **después de la 004** y **antes** de desplegar el
código del Sprint 5. Confirme la versión del servidor con `SELECT VERSION();`.
La única excepción a la prohibición de borrado sigue siendo `rostros`, que desde
el Sprint 5 también incluye la revocación del consentimiento biométrico
(RN-S5-05).

## Producción (Sprint 6)

No use los comandos anteriores contra producción: incluyen el seed `001`. Desde
`backend/`, con las variables `DB_*` apuntando a la base de producción:

```powershell
npm run db:migrate-production   # solo sobre una base vacía
npm run db:seed-admin           # con ADMIN_EMAIL y ADMIN_CONTRASENA propios
```

Si una migración falla, vacíe la base y repita desde el principio (solo antes de
la entrega). Los archivos aplicados no se editan.

## Respaldo y restauración

```powershell
npm run db:backup -- --out C:\ruta\privada      # carpeta fuera del repositorio
npm run db:restore -- --file C:\ruta\privada\gymaccess-AAAAMMDD-HHMMSS.sql
```

- Si `mysql` y `mysqldump` no están en el `PATH`, defina `MYSQL_BIN_DIR`.
- Un respaldo es válido solo si existen el `.sql` y su manifiesto `.json`.
  Hágalo sin actividad en el sistema.
- Contiene datos personales, financieros y **biométricos**: guárdelo con acceso
  restringido.
- Restaurar sobre una base con datos exige `--overwrite`; en un servidor no
  local, además `--confirm-review`. El script vuelve a registrar las
  revocaciones posteriores al respaldo y elimina los rostros que no deben
  reaparecer. Si la base anterior se perdió, revise las revocaciones a mano.
- Si una restauración falla a la mitad, queda un archivo `.pendiente.json` junto
  al respaldo: no lo borre y repita el comando con `--overwrite`.

## Seed administrador

> `seeds/001_admin_inicial.sql` es **solo para desarrollo local**.

- El SQL usa un hash precalkulado de la contraseña por defecto `Admin1234`
  (igual a `ADMIN_CONTRASENA` en `.env.example`) y `INSERT IGNORE`: nunca
  sobrescribe una cuenta existente.
- Para usar credenciales definidas por variables de entorno (recomendado):

  ```bash
  cd backend
  cp .env.example .env   # completar ADMIN_* y DB_*
  npm run db:seed-admin
  ```

## Reglas

- Consultas siempre parametrizadas (`?`); nunca interpolación de valores.
- No hay operaciones de borrado físico: la gestión usa estados
  (`usuarios.estado`, `clientes` se conservan). Ver FR-014.
- **Excepción única**: la tabla `rostros` sí se borra físicamente cuando el
  cliente se da de baja o pasa a inactivo (FR-022 / research R-27); la
  prohibición de DELETE aplica a `pagos`, `accesos` y `auditoria`.
- `pagos.metodo` solo admite `efectivo` en este sprint (research R-18) y
  `pagos.membresia_id` es obligatorio (FR-007).
- Sprint 4: `pagos.estado` distingue `confirmado`, `pendiente` y `anulado`;
  las filas existentes quedan en `confirmado` (valor por defecto) y el total
  recaudado del reporte financiero suma únicamente los confirmados, que
  aparecen listados con su estado (FR-001, aclaración Q5 del 2026-11-04).
  Este sprint no expone endpoint para cambiar el estado: los estados
  distintos de `confirmado` se cargan en datos de prueba (research R-39).
- `accesos.motivo_rechazo` es obligatorio cuando `resultado = 'rechazado'`
  (se valida en el servidor, no en la base de datos).
- Sprint 3: las tablas de entrenamiento **tampoco se borran**:
  `entrenadores` pasan a `estado = 'inactivo'`, `asignaciones_entrenador`
  se cierran con `fecha_fin` (una sola vigente por cliente, garantizada en
  transacción) y `rutinas` pasan a `archivada` cuando surge otra activa
  para el mismo cliente.
- La vista `estadisticas_dashboard` es de solo lectura y la consulta
  únicamente el backend (`dashboard.model`); el frontend nunca la invoca
  directamente (FR-018/FR-019, Principio II).
- Migraciones versionadas en orden: `NNN_nombre.sql`; no editar un archivo
  ya aplicado, crear una nueva migración.
- Sprint 4: los índices de pagos aceleran el filtro por periodo y estado;
  los de membresías respaldan el estado y la fecha de vencimiento usados por
  las alertas; el índice compuesto de accesos soporta rangos por fecha y
  agrupación por hora; el índice de rostros apoya la búsqueda por estado.
  Los índices de cliente ya existentes cubren las claves foráneas requeridas.
