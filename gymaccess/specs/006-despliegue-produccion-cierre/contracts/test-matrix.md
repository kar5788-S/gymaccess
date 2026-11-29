# Contrato de la matriz esencial de pruebas

36 casos. Los resultados se registran en `docs/pruebas/matriz-pruebas.md` con las
columnas de FR-017. Severidad: la indicada si el caso falla. Entorno: `P`
producción, `L` local o de prueba.

| ID | Área | Caso y resultado esperado | Entorno | Severidad |
|---|---|---|---|---|
| CP-01 | Despliegue | El sitio abre por HTTPS sin advertencias; sin cifrar redirige | P | crítica |
| CP-02 | Despliegue | `/api/health` indica producción y base `ok` | P | crítica |
| CP-03 | Despliegue | Recargar una pantalla interna la muestra | P | mayor |
| CP-04 | Datos | Migraciones `001`–`005` sobre base vacía: tablas, vista, índices y restricciones | P | crítica |
| CP-05 | Seguridad | Sin cada variable obligatoria, o con secreto débil, no arranca y lo explica | L | crítica |
| CP-06 | Seguridad | Origen configurado autorizado; `localhost` y ajeno no | P | crítica |
| CP-07 | Seguridad | Credenciales de desarrollo rechazadas; el seed se niega a crearlas | P y L | crítica |
| CP-08 | Seguridad | Error interno y JSON mal formado sin detalles; registros sin datos sensibles | P y L | crítica |
| CP-09 | Seguridad | Sin secretos ni respaldos en el repositorio y su historial | L | crítica |
| CP-10 | Autenticación | Inicio y cierre de sesión; credenciales incorrectas rechazadas | P | crítica |
| CP-11 | Autenticación | 5 fallos bloquean 10 minutos; después permite entrar | P | mayor |
| CP-12 | Roles | Administrador accede a usuarios, reportes y auditoría | P | crítica |
| CP-13 | Roles | Recepcionista opera clientes y pagos; sin reportes ni usuarios (también por API) | P | crítica |
| CP-14 | Roles | Entrenador solo ve su carga y ninguna cifra financiera | P | crítica |
| CP-15 | Roles | Cliente solo consulta lo propio; no accede a datos de terceros | P | crítica |
| CP-16 | Clientes | Alta con consentimiento y modificación | P | crítica |
| CP-17 | Privacidad | Sin consentimiento de datos personales no se crea el cliente | P | crítica |
| CP-18 | Membresías | Asignar y consultar estado | P | crítica |
| CP-19 | Membresías | Renovar; con adeudo pendiente se bloquea | P | mayor |
| CP-20 | Pagos | Registrar y consultar un pago | P | crítica |
| CP-21 | Adeudos | Consultar adeudos de un cliente con saldo | P | mayor |
| CP-22 | Facial | Sin consentimiento biométrico no se registra el rostro | P | crítica |
| CP-23 | Facial | Registrar rostro con la cámara | P | crítica |
| CP-24 | Accesos | Rostro con membresía vigente: autorizado | P | crítica |
| CP-25 | Accesos | Membresía vencida y rostro desconocido: rechazados con motivo | P | crítica |
| CP-26 | Accesos | Todos los intentos aparecen con fecha y hora del centro de México | P | mayor |
| CP-27 | Privacidad | Revocar elimina el rostro y conserva pagos, membresías y accesos | P | crítica |
| CP-28 | Reportes | Reporte financiero: solo confirmados suman; exporta PDF y CSV | P | mayor |
| CP-29 | Reportes | Reporte de accesos y alertas de vencimiento | P | menor |
| CP-30 | Entrenamiento | Asignar entrenador, crear rutina y progreso; el cliente los consulta | P | mayor |
| CP-31 | Dashboard | Indicadores por rol | P | menor |
| CP-32 | Auditoría | Las acciones del entorno desplegado quedan registradas | P | mayor |
| CP-33 | Respaldo | Respaldo generado fuera del repositorio; un fallo no deja copia válida | P | crítica |
| CP-34 | Respaldo | Restauración en base de prueba con conteos iguales y revocaciones aplicadas | L | crítica |
| CP-35 | Rendimiento | Percentil 95 menor de 200 ms con unos 500 rostros (no bloqueante) | L | mayor |
| CP-36 | Calidad | Suites de backend y frontend sin fallos | L | crítica |

## Orden de ejecución

1. Locales previos a publicar: CP-36, CP-05, CP-09, CP-35.
2. Tras publicar: CP-01 a CP-04, CP-06 a CP-08, CP-10 a CP-15.
3. Flujo principal: CP-16 a CP-32 (sirve de ensayo del video).
4. Cierre: CP-33 y CP-34.

Los casos con severidad crítica bloquean la entrega si fallan (FR-021). CP-35
figura como `mayor` y no bloquea.

## Escenarios pendientes de sprints anteriores (FR-019)

La matriz de resultados incluye un anexo con los escenarios de Sprint 1 (14),
Sprint 4 (34) y Sprint 5 (34). Cada uno indica el `CP` que lo cubre por completo
o `no ejecutado` con su motivo. Una cobertura parcial no cuenta como ejecutada.
