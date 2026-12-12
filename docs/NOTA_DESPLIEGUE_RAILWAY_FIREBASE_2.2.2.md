# CRM Atlantic City 2.2.2 — corrección del cambio obligatorio de contraseña

## Qué corrige
- Reemplaza la ventana emergente del navegador por un formulario visible dentro de la pantalla de acceso.
- Valida que la nueva contraseña tenga entre 12 y 200 caracteres y que ambas entradas coincidan.
- Actualiza la contraseña de Firebase Authentication desde el backend usando la identidad Firebase verificada.
- Actualiza el hash local y desactiva `must_change_password` en la base SQLite.
- Si el usuario recarga la página durante el proceso, vuelve a mostrar el formulario obligatorio en vez de abrir el CRM.
- El endpoint `/api/health` informa la versión 2.2.2.

## Despliegue en Railway
1. Actualiza el código del repositorio GitHub con los archivos de esta versión.
2. No subas archivos `.env`, JSON de cuentas de servicio, `node_modules` ni bases SQLite locales.
3. En Railway conserva el volumen persistente y las variables existentes, especialmente `SQLITE_FILE`, `JWT_SECRET`, `FIREBASE_PROJECT_ID` y `FIREBASE_SERVICE_ACCOUNT_JSON`.
4. No borres ni recrees usuarios en Firebase ni registros en SQLite.
5. Cuando termine el despliegue, abre `/api/health` y confirma `version: 2.2.2`.
6. Prueba el acceso de una cuenta que tenga `must_change_password=1`: debe aparecer el formulario, guardar la contraseña y entrar al CRM.

## Seguridad
La cuenta de servicio Firebase Admin debe existir únicamente como variable privada `FIREBASE_SERVICE_ACCOUNT_JSON` en Railway. Si una clave privada fue incluida en un ZIP o en un commit de GitHub, revócala en Google Cloud Console, genera una nueva clave y actualiza la variable privada de Railway. Borrar el archivo del repositorio no revoca una clave que ya fue expuesta.
