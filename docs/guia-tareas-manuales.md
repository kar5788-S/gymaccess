# Guía de tareas manuales del Sprint 6

Entrega: **30 de noviembre**. Siga los pasos en orden. Marque cada tarea en
`gymaccess/specs/006-despliegue-produccion-cierre/tasks.md` solo cuando tenga
evidencia. Comandos para **PowerShell**.

Referencias: [despliegue.md](despliegue.md) ·
[matriz de pruebas](pruebas/matriz-pruebas.md) ·
[auditoría](auditoria-produccion.md) · [entrega](entrega.md)

---

## Hoy, 29 de noviembre: publicar

### Paso 0 · Revisar y confirmar los cambios (T018 y T027)

```powershell
cd C:\gymaccess-proyect
git status
git diff
```

Compruebe que no aparece ningún `.env`, contraseña ni respaldo. Repita las
pruebas y haga los commits:

```powershell
cd gymaccess\backend;  npm test
cd ..\frontend;        npm test;  npm run build
cd C:\gymaccess-proyect

git add gymaccess/backend/src gymaccess/backend/scripts/seed-admin.js gymaccess/backend/scripts/lib/credenciales-admin.js gymaccess/backend/tests gymaccess/backend/package.json gymaccess/backend/package-lock.json gymaccess/backend/.env.example gymaccess/.env.example gymaccess/database/seeds
git commit -m "feat(config): endurecer la configuración de producción"

git add gymaccess/backend/scripts gymaccess/frontend .gitignore gymaccess/.gitignore
git commit -m "feat(deploy): preparar la publicación, los respaldos y la verificación"

git add docs gymaccess/README.md gymaccess/database/README.md gymaccess/specs/006-despliegue-produccion-cierre
git commit -m "docs(sprint-6): agregar especificación, guía de despliegue, matriz y auditoría"
```

El primer commit incluye también la ruta `health` y las pruebas de respaldo, que
dependen del segundo: ambos deben publicarse juntos.

### Paso 1 · Decidir sobre las dependencias (recomendado)

`body-parser` tiene un aviso de severidad alta que se corrige sin cambio mayor:

```powershell
cd gymaccess\backend
npm audit fix
npm test
```

No use `--force`. Si las pruebas pasan, confirme `package-lock.json` con
`git commit -m "chore(deps): corregir avisos de seguridad sin cambios mayores"`.
Si fallan, descarte con `git checkout -- package-lock.json package.json` y
déjelo como deuda.

### Paso 2 · Cuentas (T003)

1. Crear o abrir las cuentas de Vercel y Railway.
2. En Railway, anotar plan, crédito, fecha de inicio y si permite el proxy TCP.
   Si no lo permite, contratar Hobby: sin él no se puede migrar ni respaldar.
3. Registrar todo en la tabla de [despliegue.md](despliegue.md).

### Paso 3 · Fusionar y subir (T028)

```powershell
cd C:\gymaccess-proyect
git checkout main
git pull
git merge --no-ff feature/sprint-6-despliegue
git push origin main
git log -1 --oneline      # anote este commit
git checkout feature/sprint-6-despliegue
```

### Paso 4 · Base de datos (T029 a T031)

Siga las secciones **2 y 3** de [despliegue.md](despliegue.md). Copie la salida
de la migración (no incluye contraseñas) a
`docs/pruebas/evidencias/migracion-produccion.md`.

Para completar **CP-04**, con el proxy aún activo:

```powershell
& 'C:\Program Files\MySQL\MySQL Server 8.0\bin\mysql.exe' -h $env:DB_HOST -P $env:DB_PORT -u $env:DB_USUARIO -p $env:DB_NOMBRE -e "SHOW TABLES; SHOW INDEX FROM pagos; SHOW INDEX FROM membresias; SHOW INDEX FROM accesos; SHOW INDEX FROM rostros; SHOW CREATE TABLE consentimientos\G"
```

Índices esperados: `idx_pagos_fecha`, `idx_pagos_estado`,
`idx_membresias_estado`, `idx_membresias_vencimiento`, `idx_accesos_fecha_hora`
e `idx_rostros_estado`.

### Paso 5 · Backend, frontend y CORS (T032 a T034)

Secciones **4 y 5** de [despliegue.md](despliegue.md). Al terminar, desactive el
proxy TCP.

### Paso 6 · Verificar (T035)

Sección **6**. Guarde la salida en
`docs/pruebas/evidencias/verificacion-produccion.md`. Si algo no pasa, no
continúe: revise la sección 10 de la guía.

**Si hoy solo alcanza hasta aquí, ya tiene un sistema en línea y seguro.**

---

## 29 y 30 de noviembre: probar

### Paso 7 · Cuentas y datos de demostración (T040)

1. Entrar como administrador y aceptar el aviso.
2. En **Usuarios**, crear recepcionista, entrenador y cliente con contraseñas
   **distintas de 12 caracteres o más**. El sistema solo exige 8: compruébelo
   usted.
3. Crear el perfil de entrenador y una ficha de cliente ficticia.
4. **Vincular la ficha con el usuario cliente.** La interfaz no tiene ese campo:
   con la sesión de administrador, abra la consola del navegador (F12), cambie
   `<backend>`, ejecute y anote los dos identificadores:

   ```js
   const clave = Object.keys(localStorage).find((k) => localStorage[k].includes('token'));
   const { token } = JSON.parse(localStorage[clave]);
   const api = 'https://<backend>/api';
   const cab = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };
   for (const ruta of ['usuarios', 'clientes']) {
     const r = await fetch(`${api}/${ruta}`, { headers: cab }).then((x) => x.json());
     console.log(ruta, r.datos);
   }
   ```

   Después, con los números correctos:

   ```js
   await fetch(`${api}/clientes/<ID_FICHA>`, {
     method: 'PUT', headers: cab, body: JSON.stringify({ usuario_id: <ID_USUARIO> }),
   }).then((r) => r.status);   // debe responder 200
   ```

   Compruebe entrando como cliente que ve su ficha.
5. Crear además un usuario de prueba para el bloqueo (CP-11).
6. Usar solo datos ficticios. Rostros únicamente de integrantes del equipo que
   acepten.
7. Guardar las contraseñas en un gestor, nunca en el repositorio.

### Paso 8 · Matriz (T041 y T042)

Ya están aprobados CP-05, CP-09, CP-35 y CP-36. Si cambió código después de hoy,
repítalos.

1. Primero CP-01 a CP-04, CP-06 a CP-08 y CP-10 a CP-15.
2. Luego CP-16 a CP-32, en orden (sirve de ensayo del video).
3. Por cada caso complete resultado, estado, evidencia, fecha y responsable, y
   actualice la tabla resumen y los totales.
4. Capturas en `docs/pruebas/evidencias/` con el nombre `CP-NN.png`, sin
   contraseñas, tokens ni datos reales.

Para las comprobaciones por API (CP-13 a CP-15, CP-17): abra las herramientas del
navegador (F12), inicie sesión con ese rol y en la consola ejecute lo siguiente,
cambiando la ruta. Debe responder `403`.

```js
const clave = Object.keys(localStorage).find((k) => localStorage[k].includes('token'));
const { token } = JSON.parse(localStorage[clave]);
fetch('https://<backend>/api/usuarios', { headers: { Authorization: `Bearer ${token}` } })
  .then((r) => console.log(r.status));
```

No capture la consola mostrando el token.

### Paso 9 · Corregir fallos (T043)

Un fallo **crítico** se corrige con su prueba, se publica desde `main` y se
repite. Uno no crítico se anota en la sección 3 de la auditoría.

---

## 30 de noviembre: respaldar, documentar y entregar

### Paso 10 · Respaldo (T049, CP-33)

Sección **7** de la guía. Después provoque un fallo para comprobar que no queda
copia (cambie solo el usuario):

```powershell
$usuario = $env:DB_USUARIO; $env:DB_USUARIO = 'inexistente'
npm run db:backup -- --out C:\ruta\privada-fallo
$env:DB_USUARIO = $usuario
Get-ChildItem C:\ruta\privada-fallo    # debe estar vacía
```

Desactive el proxy.

### Paso 11 · Restauración (T050, CP-34)

Sección **8** de la guía; anote el tiempo. Para la prueba de revocación sin
arrancar la aplicación, elija un cliente con rostro y ejecute **solo en la base de
prueba**:

```powershell
mysql -u root -p gym_restauracion -e "SELECT cliente_id FROM rostros"
mysql -u root -p gym_restauracion -e "INSERT INTO consentimientos (cliente_id,tipo,evento,registrado_por) VALUES (<ID>,'datos_biometricos','revocacion',1); DELETE FROM rostros WHERE cliente_id=<ID>"
npm run db:restore -- --file C:\ruta\privada\<archivo>.sql --overwrite
mysql -u root -p gym_restauracion -e "SELECT cliente_id FROM rostros"
```

El cliente elegido no debe reaparecer. Al terminar:
`mysql -u root -p -e "DROP DATABASE gym_restauracion"`.

### Paso 12 · Respaldo diario (T051)

Programe un recordatorio diario hasta la exposición y anote responsable y
ubicación genérica en la guía.

### Paso 13 · Guía y reproducción (T056 y T059)

Complete la tabla «Registro del despliegue» y corrija cualquier paso que no
coincida con lo que vio. Si otra persona puede reproducirlo en un entorno de
prueba, pídaselo; si no, deje «no verificada».

### Paso 14 · Dictamen (T061)

Complete la sección 4 de [auditoria-produccion.md](auditoria-produccion.md).
**Hágalo antes de Notion.**

### Paso 15 · Video (T052)

Máximo 5 minutos, sobre el sistema publicado, sin mostrar contraseñas:

| Minuto | Escena |
|---|---|
| 0:00 | URL con candado HTTPS e inicio de sesión |
| 0:30 | Registrar cliente marcando el consentimiento |
| 1:15 | Asignar membresía y registrar pago |
| 2:00 | Registrar rostro con consentimiento biométrico |
| 2:45 | Intento de acceso facial |
| 3:15 | Historial de accesos y dashboard |
| 4:00 | Reporte financiero y exportación |
| 4:30 | Matriz, respaldo restaurado y dictamen |

### Paso 16 · Notion (T053)

- Logotipo, colores, íconos y portada (`docs/notion/portada_gymaccess.png`).
- Bitácora de calidad: vistas 4.1, 4.2 y 4.3, con el resumen de la matriz.
- Fase 5: entrega final, viabilidad y deuda técnica (sección 3 de la auditoría) y
  lecciones aprendidas.
- Presupuesto: plan y costo del alojamiento.

### Paso 17 · Jira (T054)

Actualizar GYM-42 y GYM-12 a GYM-16 según las 5 fases del PMI y el estado real.
GYM-12 (modo offline): trabajo futuro y riesgo aceptado. Las tareas con
verificación parcial quedan abiertas. Enlazar la matriz.

### Paso 18 · Paquete (T055)

Completar [entrega.md](entrega.md).

### Paso 19 · Cierre (T062 y T063)

1. Marcar en los `tasks.md` de los Sprints 1, 4 y 5 **solo** lo verificado
   completo. T046 del Sprint 4 (suites completas) se cumplió hoy; revise T008. Las
   demás siguen abiertas salvo que complete sus escenarios.
2. `npm test` en ambos proyectos y `deploy:verify`.
3. Confirmar que no hay casos críticos abiertos.
4. Revisar que el crédito de Railway alcanza hasta el 15 de diciembre.
5. Commit, fusión en `main` y push.

### Paso 20 · Enviar (T064)

Enviar el mensaje de [entrega.md](entrega.md) y, aparte y por canal privado, las
credenciales. Desde otro equipo o el teléfono, comprobar que se entra en menos de
1 minuto.

## Día de la exposición (T065)

Comprobar el acceso, hacer un respaldo, revisar el crédito y anotarlo.

---

## Si falta tiempo

**No recorte**: pasos 0 a 6, los casos críticos de la matriz, un respaldo
restaurado y el paquete. Puede recortar la reproducción por otra persona y los
casos `menor`, dejándolos como `no ejecutado` con su motivo.
