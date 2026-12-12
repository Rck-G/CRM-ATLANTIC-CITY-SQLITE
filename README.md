# CRM Atlantic City

**Versión 2.0.0 — Temas visuales unificados y centros de operaciones multirol.**

**Sistema de gestión de relaciones con clientes, fidelización y experiencias.**

CRM Atlantic City centraliza la administración de clientes, usuarios, campañas, beneficios, puntos de fidelización, reservas, eventos, ventas, tickets e integraciones en una aplicación web.

## Contenido del proyecto

| Componente              | Ubicación                                              | Responsabilidad                                                    |
| ----------------------- | ------------------------------------------------------ | ------------------------------------------------------------------ |
| Interfaz web            | `frontend/`                                            | Pantallas, estilos y comportamiento del usuario                    |
| API y lógica de negocio | `backend/src/`                                         | Autenticación, permisos, validaciones y servicios                  |
| Persistencia            | `backend/database/` y `database/`                      | Esquema y archivo local de datos                                   |
| Automatización          | `backend/scripts/`                                     | Configuración, datos de demostración y pruebas                     |
| Documentación           | `docs/`                                                | Instalación, operación, arquitectura y referencia técnica          |
| Material complementario | `legacy/documentacion-original/` y `legacy/sqlserver/` | Material de consulta que no se necesita para iniciar la aplicación |

## Requisitos

- Windows 10/11 para los archivos `.bat`; también es posible ejecutar los comandos manualmente en macOS o Linux.
- Node.js **22.13 o superior** y npm.
- Navegador web actualizado.
- Permisos de lectura y escritura en la carpeta del proyecto.

No se necesita instalar un servidor de base de datos independiente. La distribución no incluye secretos locales, datos operativos ni dependencias instaladas: se generan durante la instalación.

## Instalación rápida en Windows

1. Descomprima el ZIP en una carpeta local, por ejemplo `C:\Aplicaciones\CRM-Atlantic-City`.
2. Ejecute `instalar.bat`.
3. Espere a que se genere la configuración local y se instalen las dependencias.
4. Ejecute `iniciar.bat`.
5. Abra [http://localhost:3000](http://localhost:3000).
6. En la pantalla inicial, cree el primer usuario administrador.

El instalador crea `backend/.env` con secretos aleatorios. No comparta ese archivo.

## Instalación manual

Desde la carpeta raíz del proyecto:

```bash
npm install
node backend/scripts/setup.js
npm start
```

Para comprobar la conexión de la aplicación:

```text
http://localhost:3000/api/health
```

La respuesta satisfactoria informa `ok: true` y `engine: SQLite`.

## Funcionalidades principales

- Gestión de clientes y perfiles.
- Usuarios, autenticación y permisos por rol.
- Fidelización con niveles Silver, Gold y Platinum.
- Puntos, reglas de acumulación e historial de actividad.
- Campañas, beneficios y asignaciones.
- Restaurantes y reservas con validación de horarios.
- Eventos e inscripciones con control de aforo.
- Tickets de atención e historial.
- Registro de auditoría.
- Recepción de ventas e integración POS mediante clave de integración.
- Paneles e indicadores operativos.
- Portal de cliente con catálogo VIP, campañas elegibles, restaurantes y reservas propias.
- Solicitud de reservas desde la cuenta del cliente con validación de horario y capacidad.
- Activación y finalización automática de campañas según sus fechas de vigencia.

## Roles de acceso

- **ADMIN:** administración general y configuración.
- **EMPLOYEE:** tareas operativas autorizadas.
- **MARKETING:** actividades y herramientas de marketing autorizadas.
- **CLIENT:** consulta y gestión de la información propia habilitada.

El backend valida la sesión y los permisos; ocultar una opción en la interfaz no sustituye la validación del servidor.

## Fidelización

Los umbrales iniciales configurados son:

| Nivel    | Puntos mínimos |
| -------- | -------------: |
| Silver   |              0 |
| Gold     |            500 |
| Platinum |          1.500 |

Las reglas y los umbrales se administran desde el módulo correspondiente, según los permisos disponibles.

## Estructura de documentación

- `docs/INSTALACION.md`: instalación y puesta en marcha.
- `docs/MANUAL_USUARIO.md`: flujos de uso y módulos.
- `docs/ARQUITECTURA.md`: componentes y flujo de la aplicación.
- `docs/BASE_DATOS.md`: estructura de persistencia y modelo relacional.
- `docs/PRUEBAS.md`: verificaciones y pruebas funcionales.
- `docs/CONFIGURACION_Y_CICLO_DE_VIDA.md`: configuración, inicio, cierre y despliegue.
- `docs/OPERACION_Y_MANTENIMIENTO.md`: respaldos, seguridad y solución de problemas.
- `docs/INVENTARIO_ARCHIVOS.md`: descripción de los archivos del proyecto.
- `docs/PORTAL_CLIENTE.md`: portal de cliente, reglas VIP, campañas y reservas.

También se incluyen `Documentacion_CRM_Atlantic_City_SQLITE.docx` y `Presentacion_CRM_Atlantic_City_SQLITE.pptx` en la carpeta raíz.

## Datos de demostración

La carga de datos de demostración es opcional y está destinada exclusivamente a desarrollo o presentaciones controladas.

En PowerShell:

```powershell
$env:SEED_DEMO_DATA="true"
npm run seed:demo
```

En CMD:

```bat
set SEED_DEMO_DATA=true && npm run seed:demo
```

El script impide su ejecución cuando `NODE_ENV=production`. Las credenciales de demostración están documentadas en `Guia_Instalacion_CRM_Atlantic_City.txt`; cámbielas o no las utilice en un entorno real.

## Seguridad y cuidado de los datos

- Mantenga `backend/.env` privado.
- Utilice contraseñas robustas y únicas.
- No publique el puerto de la aplicación directamente en Internet sin una configuración de despliegue segura.
- Restrinja el acceso al equipo y a la carpeta que contiene la base de datos.
- Realice copias de seguridad periódicas y pruebe su restauración.
- No incluya la base de datos real ni secretos en repositorios o entregas públicas.
- Use los datos de demostración solo en entornos no productivos.

## Pruebas

Desde la carpeta raíz:

```bash
npm run check
npm run test:sqlite
```

Consulte `docs/PRUEBAS.md` para la matriz de comprobaciones funcionales y los criterios de aceptación.

## Soporte y operación

Para instalar, operar o mantener el sistema, siga el orden de la documentación de `docs/`. Antes de actualizar el proyecto, conserve una copia de seguridad de la base de datos y de `backend/.env`.

## Auditoría técnica

Consulte `docs/REVISION_TECNICA_Y_MEJORAS.md` para el resumen de hallazgos, correcciones aplicadas, pruebas realizadas y recomendaciones para el despliegue en producción.

> La distribución está limpia y no incorpora datos locales ni secretos. Si necesitas conservar los registros del ZIP revisado, usa la copia de base de datos entregada por separado y sigue las precauciones indicadas en `docs/REVISION_TECNICA_Y_MEJORAS.md`.

## Despliegue en Railway

Consulte `docs/DESPLIEGUE_RAILWAY.md` y `RAILWAY_VARIABLES.example.txt`. Para producción es obligatorio montar un volumen persistente en `/data` y configurar secretos propios. El respaldo SQLite incluido debe transferirse de forma privada; no subirlo a GitHub.

## Actualización 2.0.0

Esta versión amplía los dashboards de `ADMIN`, `MARKETING` y `EMPLOYEE` mediante el endpoint autenticado `/api/analytics/summary`. Los indicadores se calculan con consultas sobre las tablas existentes; no se agregan datos de demostración ni se ejecutan seeds durante la actualización.

- **ADMIN:** resumen global de clientes y niveles VIP, usuarios, campañas, beneficios, reservas, restaurantes, tickets y ventas; actividad reciente y gráficos por período.
- **MARKETING:** campañas, segmentación VIP, clientes con consentimiento, beneficios asignados/canjeados y próximos eventos. No recibe métricas financieras.
- **EMPLOYEE:** agenda de reservas, restaurantes activos, tickets pendientes, campañas, beneficios y eventos. No recibe importes ni agregados financieros.
- **CLIENT:** conserva el portal y dashboard de actividad propia existente.
- **Temas:** reglas finales centralizadas para superficies, textos, formularios, selectores, tablas, modales, notificaciones, estados y navegación lateral en modo claro y oscuro.
- **Roles:** se mantienen los cuatro roles realmente presentes en el esquema (`ADMIN`, `MARKETING`, `EMPLOYEE`, `CLIENT`). No se inventan roles de Gerencia o Atención al Cliente porque no existen en la base incluida.


## Seguridad, recuperación y respaldos

- Las cuentas creadas por administración reciben `must_change_password=1` y deben cambiar la contraseña en el primer acceso.
- Registro público: define `ALLOW_PUBLIC_REGISTRATION=false` para deshabilitar el autorregistro y permitir altas solo desde administración.
- Recuperación de contraseña: configura `RESEND_API_KEY`, `MAIL_FROM` y `APP_URL` (URL pública del servicio). El enlace expira en 30 minutos y es de un solo uso. Sin estas variables, el formulario responde de forma genérica pero no puede enviar correos.
- Respaldos SQLite automáticos: configura `SQLITE_FILE=/data/atlantic_crm.db` y `BACKUP_DIR=/data/backups` en Railway. Se genera un respaldo al iniciar y luego cada 24 horas; se conservan 30 días por defecto. El directorio debe estar en un volumen persistente o replicarse externamente para sobrevivir a la pérdida del volumen.
- Ejecuta `npm run backup:sqlite` para crear y verificar un respaldo manual.
- No compartas `backend/.env`; utiliza `backend/.env.example` como plantilla y define secretos en Railway Variables.

## Migración de autenticación a Firebase

La autenticación web usa Firebase Authentication (correo y contraseña). SQLite conserva los perfiles, roles, clientes y demás información del CRM. El backend verifica los ID tokens con Firebase Admin SDK y vincula cada identidad por correo al usuario local.

### Variables privadas en Railway

- `FIREBASE_PROJECT_ID=crm-atlantic-city`
- `FIREBASE_SERVICE_ACCOUNT_JSON`: contenido completo del JSON de Firebase Admin SDK, guardado como variable privada. No subir este archivo a GitHub ni incluirlo en el ZIP.

### Primera entrada de usuarios existentes

1. Desplegar esta versión y configurar las dos variables Firebase en Railway.
2. Cada usuario existente inicia sesión una vez con su correo y contraseña actuales. El backend verifica la contraseña bcrypt existente y crea/vincula su identidad Firebase.
3. A partir de ese momento, los siguientes inicios de sesión y los enlaces de recuperación se gestionan con Firebase Authentication.
4. Las cuentas creadas por el administrador también se vinculan al primer inicio de sesión.

Las contraseñas bcrypt existentes no se pueden importar como contraseñas de Firebase. Por ello, la primera entrada requiere la contraseña actual. Si una cuenta ya fue vinculada a Firebase y su contraseña se restableció allí, el backend utiliza la identidad Firebase vinculada y no vuelve a exigir el hash antiguo.

Durante la transición se siguen aceptando temporalmente JWT locales anteriores para no cortar sesiones existentes. No borrar el volumen SQLite ni retirar `JWT_SECRET` durante esta transición.

El correo de recuperación se envía desde Firebase. Revisa Authentication > Plantillas para personalizar el remitente y el contenido. Los usuarios deben haber completado su primera vinculación antes de poder recuperar su contraseña mediante Firebase.


## Actualización 2.2.0 — Firebase Authentication

Se incorpora Firebase Authentication con vinculación progresiva de cuentas locales y verificación de ID tokens en el backend. SQLite sigue siendo la base de datos funcional del CRM. Consulte la sección “Migración de autenticación a Firebase” antes del despliegue.
