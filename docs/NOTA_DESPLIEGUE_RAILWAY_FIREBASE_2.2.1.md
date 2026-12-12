# Nota de despliegue Railway – versión 2.2.1

## Corrección del fallo de instalación

El manifiesto principal `package.json` declara `firebase-admin`, pero el `package-lock.json` recibido no incluía esa dependencia ni su árbol transitivo. Por eso `npm ci` fallaba con el mensaje de que ambos archivos no estaban sincronizados.

Se retiró el lockfile obsoleto del proyecto raíz y el lockfile secundario de `backend/`. En el siguiente despliegue, Nixpacks debe resolver las dependencias desde `package.json` mediante `npm install` en vez de ejecutar `npm ci` contra un lockfile inconsistente.

## Versión de Node.js

El proyecto declara Node.js `>=24.12.0` y contiene `.nvmrc` con `24.12.0`, para evitar que el build seleccione una versión anterior a la requerida por el árbol actualizado de dependencias.

## Datos y secretos

- No se modificó el código de SQLite ni su esquema.
- Los archivos de base de datos locales y `node_modules` no forman parte del paquete de despliegue.
- En Railway conserva el volumen persistente y la variable `SQLITE_FILE` apuntando a ese volumen (por ejemplo, `/data/atlantic_crm.db`).
- Mantén `FIREBASE_PROJECT_ID` y `FIREBASE_SERVICE_ACCOUNT_JSON` como variables privadas de Railway. No subas el JSON de Firebase Admin a GitHub.
- No elimines todavía las variables antiguas de correo hasta confirmar el funcionamiento de Firebase en producción.

## Verificaciones realizadas

- `npm run check`: correcto (validación sintáctica de los archivos JavaScript incluidos en el script).
- `npm run test:sqlite`: correcto (esquema e integridad SQLite, reglas VIP, consultas parametrizadas, transacciones, tickets y beneficios).
- No se pudo ejecutar una instalación limpia de dependencias en este entorno porque el registro npm no respondió (error de red `EAI_AGAIN`). Por tanto, el build definitivo debe confirmarse en Railway.
