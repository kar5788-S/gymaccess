# Despliegue de GymAccess

Frontend en **Vercel**; backend y **MySQL 8.4** en **Railway**. Los comandos son
para **PowerShell** en Windows (Git Bash no entrega `TZ` a Node).

> Nunca escriba contraseñas, secretos ni direcciones de conexión en este archivo
> ni en ningún otro del repositorio.

## Registro del despliegue

Complete esta tabla al ejecutar cada paso.

| Dato | Valor |
|---|---|
| Plan de Vercel | _pendiente_ |
| Plan de Railway y costo mensual | _pendiente_ |
| Crédito disponible y fecha de inicio de la prueba | _pendiente_ |
| ¿La cuenta permite el proxy TCP? | _pendiente_ |
| Versión de MySQL | _pendiente_ |
| Commit publicado en `main` | _pendiente_ |
| URL del backend | _pendiente_ |
| URL del frontend | _pendiente_ |
| Proxy TCP desactivado | _pendiente_ |
| Resultado de `deploy:verify` (fecha) | _pendiente_ |
| Cámara y auditoría comprobadas | _pendiente_ |
| Cuentas creadas (solo roles) | _pendiente_ |
| Responsable y ubicación genérica de los respaldos | _pendiente_ |
| Consumo estimado hasta el 15 de diciembre | _pendiente_ |
| Reproducción por otra persona (SC-009) | _no verificada_ |
| Comprobación del día de la exposición | _pendiente_ |

## 1. Requisitos

- Cuentas de Vercel y Railway con acceso al repositorio de GitHub.
- La rama del sprint fusionada en `main`.
- Node.js 20 o 22 y las herramientas `mysql` y `mysqldump` de MySQL 8.
- Equipo con cámara.
- Una carpeta privada **fuera del repositorio** para respaldos.

## 2. Base de datos (Railway)

1. Crear un proyecto y añadir un servicio MySQL.
2. **Antes de cargar datos**, fijar la imagen del servicio en `mysql:8.4`.
   Cambiar de versión con datos puede obligar a vaciar el volumen.
3. En el servicio, activar el acceso público (proxy TCP) solo para migrar.

## 3. Migraciones y cuenta administradora

En una terminal nueva de PowerShell, desde `gymaccess\backend`:

```powershell
npm install

# Datos del proxy público, tomados del panel de Railway.
$env:DB_HOST = Read-Host 'Host del proxy'
$env:DB_PORT = Read-Host 'Puerto del proxy'
$env:DB_NOMBRE = Read-Host 'Nombre de la base'
$env:DB_USUARIO = Read-Host 'Usuario'
$clave = Read-Host 'Contraseña de la base' -AsSecureString
$env:DB_CONTRASENA = [System.Net.NetworkCredential]::new('', $clave).Password
$env:TZ = 'America/Mexico_City'

npm run db:migrate-production
```

Resultado esperado: seis líneas «Aplicado», 15 tablas y la vista
`estadisticas_dashboard`. Después, en la misma terminal:

```powershell
$env:ADMIN_EMAIL = Read-Host 'Correo del administrador'
$claveAdmin = Read-Host 'Contraseña (12 o más, una mayúscula y un número)' -AsSecureString
$env:ADMIN_CONTRASENA = [System.Net.NetworkCredential]::new('', $claveAdmin).Password

npm run db:seed-admin
```

**Cierre esa terminal** al terminar para borrar las variables.

> El comando lee además `gymaccess\backend\.env` si existe. Las variables de la
> terminal tienen prioridad; compruebe la línea «Destino:» que imprime la
> migración.

## 4. Backend (Railway)

1. Añadir un servicio desde el repositorio de GitHub, rama `main`.
2. Directorio raíz: `gymaccess/backend`. Inicio: `npm start`.
3. Healthcheck: `/api/health`.
4. Variables del servicio:

| Variable | Valor |
|---|---|
| `NODE_ENV` | `production` |
| `TZ` | `America/Mexico_City` |
| `CORS_ORIGEN` | `https://<proyecto>.vercel.app`, sin barra final |
| `JWT_SECRET` | Aleatorio de 32 caracteres o más (ver abajo) |
| `DB_HOST`, `DB_PORT` | Referencias a la dirección **privada** del servicio MySQL |
| `DB_NOMBRE`, `DB_USUARIO`, `DB_CONTRASENA` | Referencias a las variables del servicio MySQL |
| `PRIVACIDAD_RESPONSABLE_NOMBRE`, `…_DOMICILIO` | Opcionales |

No defina `PORT` ni las variables `ADMIN_*`.

Si el servicio de base de datos se llama `MySQL`, las referencias son:

```text
DB_HOST=${{MySQL.MYSQLHOST}}
DB_PORT=${{MySQL.MYSQLPORT}}
DB_NOMBRE=${{MySQL.MYSQLDATABASE}}
DB_USUARIO=${{MySQL.MYSQLUSER}}
DB_CONTRASENA=${{MySQL.MYSQLPASSWORD}}
```

Compruebe en el panel que `MYSQLHOST` es la dirección privada
(`….railway.internal`) y no la del proxy público.

Para generar el secreto y copiarlo al portapapeles sin mostrarlo:

```powershell
node -e "process.stdout.write(require('crypto').randomBytes(48).toString('base64url'))" | Set-Clipboard
```

5. Generar el dominio público del servicio y anotar la URL.

## 5. Frontend (Vercel)

1. Importar el repositorio.
2. Directorio raíz: `gymaccess/frontend`. Preset: Vite. Salida: `dist`.
3. Rama de producción: `main`.
4. Variable `VITE_API_URL` = URL del backend, con `https` y sin barra final.
5. Versión de Node: 22.
6. Publicar.

Si el nombre final del proyecto difiere del que puso en `CORS_ORIGEN`, corrija
la variable en Railway y vuelva a desplegar el backend. Use siempre la dirección
de **producción**: las vistas previas de Vercel quedan bloqueadas por CORS.

Desactive el proxy TCP de MySQL.

## 6. Verificación posterior

```powershell
npm run deploy:verify -- --api https://<backend> --web https://<frontend>
```

Deben aprobarse las 8 comprobaciones. Compruebe además a mano:

- Iniciar sesión, aceptar el aviso y revisar en **Auditoría** que hay registros.
- Activar la cámara en el registro facial.
- Recargar una pantalla interna.

## 7. Respaldo

Con el proxy activado, **sin actividad en el sistema** y las variables `DB_*` de
la sección 3:

```powershell
$env:MYSQL_BIN_DIR = 'C:\Program Files\MySQL\MySQL Server 8.0\bin'
npm run db:backup -- --out C:\ruta\privada
```

Desactive el proxy al terminar. Repítalo cada día hasta la exposición. La carpeta
no debe estar sincronizada con un servicio público ni compartida: el archivo
contiene datos biométricos.

## 8. Restauración en una base de prueba

En una terminal nueva (sin las variables de producción):

```powershell
mysql -u root -p -e "CREATE DATABASE gym_restauracion CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
$env:DB_HOST = 'localhost'; $env:DB_PORT = '3306'; $env:DB_NOMBRE = 'gym_restauracion'; $env:DB_USUARIO = 'root'
$clave = Read-Host 'Contraseña de MySQL local' -AsSecureString
$env:DB_CONTRASENA = [System.Net.NetworkCredential]::new('', $clave).Password
$env:MYSQL_BIN_DIR = 'C:\Program Files\MySQL\MySQL Server 8.0\bin'

npm run db:restore -- --file C:\ruta\privada\gymaccess-AAAAMMDD-HHMMSS.sql
```

Para comprobar que un rostro revocado no reaparece: arranque la aplicación local
contra esa base, revoque el consentimiento biométrico de un cliente y repita el
comando añadiendo `--overwrite`. El script informa «Rostros eliminados tras
restaurar: 1». Elimine la base de prueba al terminar.

## 9. Plan y costo

Según la página de precios de Railway consultada el 2026-11-29: prueba de 5 USD
por única vez durante 30 días; plan Hobby de 5 USD al mes con 5 USD de uso
incluido. Vercel Hobby es gratuito. **Confirme los precios al contratar** y
registre el plan y el costo en la tabla superior y en el presupuesto de Notion.

Se empieza con el crédito de prueba. Revise el consumo antes de entregar y antes
de la exposición; si no alcanza hasta el 15 de diciembre, contrate Hobby.

## 10. Problemas frecuentes

| Síntoma | Causa y solución |
|---|---|
| El backend no arranca | Los registros nombran la variable que falta o no es válida |
| El navegador bloquea las peticiones | `CORS_ORIGEN` debe coincidir exactamente, sin barra final |
| Healthcheck en 503 | La base no responde: revisar `DB_*` y la red privada |
| Error 404 al recargar | El directorio raíz de Vercel debe contener `vercel.json` |
| La compilación falla en Vercel | `VITE_API_URL` ausente o no `https`; versión de Node |
| `TZ` «falta» al ejecutar en local | Usó Git Bash; use PowerShell |
| No aparece el proxy TCP | Limitación de la cuenta de prueba: contratar Hobby |
| Migración a medias | Vaciar la base y repetir desde la sección 3 (solo antes de la entrega) |
| `mysqldump` no encontrado | Definir `MYSQL_BIN_DIR` |
