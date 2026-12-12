# CRM Atlantic City 2.2.3 — corrección de inicio de sesión y límite 429

## Cambios
- El inicio de sesión intenta autenticar primero con Firebase.
- La ruta de migración local se ejecuta únicamente si Firebase responde `auth/user-not-found`; no se consume en cada inicio de sesión.
- Los errores 429 muestran un mensaje claro y la ruta de migración devuelve JSON con el motivo.
- Se mantiene el cambio obligatorio de contraseña y la sincronización con Firebase/SQLite.

## Despliegue
1. Reemplazar el contenido del repositorio por esta versión.
2. Esperar el despliegue en Railway.
3. Verificar `/api/health` y confirmar `version: 2.2.3`.
4. Probar una sola vez el acceso con el correo y contraseña habituales.

No borrar el volumen de Railway ni la base de datos persistente. No subir credenciales de Firebase Admin al repositorio.
