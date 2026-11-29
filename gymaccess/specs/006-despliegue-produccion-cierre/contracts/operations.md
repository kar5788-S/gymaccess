# Contrato de operación: variables y comandos

Los comandos nuevos se implementan en este sprint; todavía no existen.

## Variables del backend (Railway)

| Variable | Producción | Regla o valor |
|---|---|---|
| `NODE_ENV` | Obligatoria | `production` |
| `TZ` | Obligatoria | `America/Mexico_City` |
| `CORS_ORIGEN` | Obligatoria | `https://<proyecto>.vercel.app`, sin barra final |
| `JWT_SECRET` | Obligatoria | Aleatorio, 32 caracteres o más, distinto al de desarrollo |
| `DB_NOMBRE`, `DB_USUARIO`, `DB_CONTRASENA` | Obligatorias | Referencias a las variables del servicio MySQL |
| `DB_HOST`, `DB_PORT` | Necesarias | Dirección privada del servicio MySQL |
| `PORT` | La define Railway | No fijarla a mano |
| `FACIAL_UMBRAL_COINCIDENCIA` | Opcional | `0.6` |
| `PRIVACIDAD_RESPONSABLE_NOMBRE`, `PRIVACIDAD_RESPONSABLE_DOMICILIO` | Opcionales | Si faltan, marcador ficticio |

Las variables `ADMIN_*` se usan solo al crear la cuenta y no se dejan en el servicio.

## Variables del frontend (Vercel)

| Variable | Regla |
|---|---|
| `VITE_API_URL` | `https://<backend>.up.railway.app`, sin barra final; obligatoria al compilar en Vercel |

## Configuración de los servicios

| Servicio | Raíz | Compilación | Inicio | Otros |
|---|---|---|---|---|
| Backend (Railway) | `gymaccess/backend` | Automática | `npm start` | Healthcheck `/api/health`; dominio público generado |
| MySQL (Railway) | — | Imagen `mysql:8.4` | — | Proxy TCP solo mientras se migra o respalda |
| Frontend (Vercel) | `gymaccess/frontend` | `npm run build` | — | Salida `dist`; rama de producción `main` |

## Comandos (desde `gymaccess/backend`)

Los comandos que usan la base de producción reciben `DB_*` apuntando al proxy
público mediante variables de la terminal, sin escribirlas en archivos versionados.

| Comando | Función | Debe fallar si |
|---|---|---|
| `npm run db:migrate-production` | Aplica `001`–`005` y el seed `002` | La base tiene tablas; falla una sentencia (indica archivo) |
| `npm run db:seed-admin` | Crea la cuenta administradora | Producción o base no local sin contraseña propia de 12 caracteres o más, o con `Admin1234` |
| `npm run db:backup -- --out <carpeta>` | Genera volcado y manifiesto | La carpeta está dentro del repositorio; `mysqldump` falla |
| `npm run db:restore -- --file <archivo>` | Restaura y compara conteos | La base destino tiene datos y no se pasa `--overwrite`; los conteos difieren |
| `npm run deploy:verify -- --api <url> --web <url>` | Comprobaciones externas | Cualquier comprobación no pasa |
| `npm run perf:access` | Medición de rendimiento facial | La base no es local o su nombre no termina en `_perf` |

Códigos de salida: `0` correcto; distinto de `0` ante cualquier fallo. Todos los
mensajes en español y sin imprimir secretos.

`MYSQL_BIN_DIR` (opcional, solo para respaldo y restauración): carpeta de
`mysql` y `mysqldump` cuando no están en el `PATH`.

## `deploy:verify`: comprobaciones

1. El sitio y la API responden por HTTPS.
2. Las direcciones sin cifrar redirigen a HTTPS.
3. `/api/health` indica `produccion` y base `ok`.
4. El origen configurado está autorizado; `http://localhost:5173` y un origen ajeno no.
5. `admin@gimnasio.test` / `Admin1234` es rechazado.
6. Un JSON mal formado devuelve 400 sin detalles internos.
7. Una ruta interna del sitio devuelve la aplicación.
8. Los manifiestos de `/modelos` se descargan.
