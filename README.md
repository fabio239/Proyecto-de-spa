# Bienestar en Calacoto

Demostración académica no afiliada, inspirada en el centro de bienestar de Casa Grande Hotel. No recibe reservas reales ni datos personales.

## Inicio local

En Windows, con Node.js, Windows PowerShell y SQL Server LocalDB instalados, ejecuta `npm.cmd install`. Puedes abrir la aplicación con `Iniciar-Spa.cmd` o con dos terminales:

- `npm.cmd run api`: API REST en el puerto 3001. Crea e inicializa la base si todavía no existe.
- `npm.cmd run dev`: aplicación Vue en la dirección que indica Vite.

## Volver a ver las citas después de apagar el equipo

Abre [Iniciar-Spa-Internet.cmd](./Iniciar-Spa-Internet.cmd) desde la misma cuenta de Windows que creó la base. Inicia la API, Vite y el proxy de Docker; si hace falta, renueva el túnel y publica su dirección en GitHub. Si cambia la dirección, espera a que termine GitHub Pages. Sin conexión a Internet puedes usar [Iniciar-Spa.cmd](./Iniciar-Spa.cmd) y la [página local](http://127.0.0.1:5173/#/cuenta).

En **Mi cuenta**, inicia sesión con el mismo correo y contraseña. **Mis citas** consulta las reservas guardadas en SQL Server, incluidas las canceladas. La página no conserva tu contraseña ni tu sesión al cerrarse. Una cuenta nueva no puede consultar las citas de otra. Las citas sin cuenta siguen disponibles por folio y en Administración.

La laptop debe estar encendida para recibir reservas. Mientras esté abierta la ventana del iniciador, si el proveedor cambia el dominio del túnel, se comprueba la nueva dirección y se publica únicamente el cambio de `conexion-spa.txt` en GitHub. Usa `node iniciar-internet.js` para iniciar una sola vez sin seguir los cambios. Docker reenvía las solicitudes a Windows, pero no almacena las citas. Para verificar la persistencia tras reiniciar la API, ejecuta `node --test tests/persistencia.test.js` con LocalDB y el puerto 31984 libre. La prueba crea y retira su propia base temporal.

## Referencia de la API

Después de iniciar sesión en Administración, **Documentación API** abre un explorador con operaciones, parámetros, ejemplos y códigos HTTP. El [contrato OpenAPI 3.1](./src/openapi.json) se puede descargar desde el explorador e importar en herramientas de documentación o pruebas. Desde el explorador solo se ejecutan consultas de lectura: salud, catálogo, agenda y disponibilidad.

Con el servidor local iniciado, `curl.exe -i http://127.0.0.1:3001/salud` verifica que responde por HTTP, no el estado de SQL Server. Cada respuesta de la API incluye `X-Request-Id`. Los errores conservan `mensaje` y agregan `codigo` y `solicitudId` para encontrarlos en los registros.

El explorador no es parte del sitio público. El contrato descargable describe el servidor REST local.

## Administración

Con la aplicación y la API local iniciadas, abre directamente [http://localhost:5173/admin.html](http://localhost:5173/admin.html) (ajusta el puerto si Vite indica otro). El panel tiene su propia página: no hay un enlace desde la página pública y la demo de GitHub Pages no lo incluye.

Para crear la primera cuenta, elige **Crear cuenta con clave privada** en el panel. Ingresa la clave administrativa configurada en el servidor (por `SPA_ADMIN_KEY` o el archivo local no versionado `.admin-key`), un correo y una contraseña de al menos 12 caracteres. Luego inicia sesión con el correo y la contraseña nuevos. Si ya tienes una sesión administrativa, usa **Crear administrador** desde el panel para registrar otra cuenta. También puedes seguir ingresando con la clave inicial. La API valida el permiso en ambos flujos; las cuentas de clientes no otorgan acceso administrativo.

**Editar cita** cambia el servicio, la fecha o la hora en una cita activa sin cambiar su folio ni cliente. **Cancelar cita** conserva el folio y libera el horario. **Eliminar cita** borra la solicitud y su folio de forma permanente, tras confirmación.

## Asistente IA

En **Inicio**, el botón flotante **Hablar con Lucía** abre el chat sin pedir una cuenta. SQL Server guarda las conversaciones de invitados en `dbo.ConsultasInvitado`; pueden recuperarse al recargar la misma pestaña. Si el cliente ya inició sesión, se guarda el historial de su cuenta en `dbo.ConsultasAsistente`. Si el proveedor de IA no responde, Lucía usa el catálogo para informar sobre los servicios, sus precios y duraciones, y orientar sobre las reservas.

Configura `OPENAI_API_KEY` en el entorno de la API (nunca en Vite). Opcionalmente, `OPENAI_MODEL` cambia el modelo predeterminado, `gpt-5-mini`. Para generar la respuesta se envía al proveedor la consulta y hasta cinco intercambios recientes del mismo cliente, sin adjuntar datos de su cuenta.

## Base de datos en SSMS 22

Conéctate a `(localdb)\MSSQLLocalDB` con **Autenticación de Windows**, usando la misma cuenta que ejecuta la API. Si aún no has iniciado la API, crea la base y migra los datos con `npm.cmd run api -- --init-db`. Actualiza **Bases de datos** en SSMS y abre **proyecto final**.

Las tablas son `Servicios`, `Clientes`, `Solicitudes`, `Sesiones` y `Administracion`. Las citas antiguas conservan su folio y, si no tenían un cliente asociado, siguen sin cliente. `db.json` es la fuente de la primera migración, no el almacenamiento de la aplicación. `--db` permite indicar otro JSON de origen antes de esa primera migración. La API inicializa o actualiza el hash de administración a partir de `SPA_ADMIN_KEY` o `.admin-key`, sin guardar la clave en texto plano en SQL Server.

El catálogo, el registro, el inicio de sesión y ambos paneles usan SQL Server. La API valida la fecha y el horario, SQL Server impide dos citas activas en la misma franja de un servicio y reintentar la misma referencia devuelve el folio existente. Para usar otra instancia SQL Server, crea primero la base vacía y configura `SPA_SQL_CONNECTION` en el servidor con su cadena de conexión. No configures esa cadena en Vite ni la guardes en el repositorio.

Las fotografías de la galería, las tarjetas de experiencias y el catálogo son imágenes ilustrativas generadas, al igual que la composición animada de la portada. No son fotografías de Casa Grande Hotel.

Para compilar: `npm.cmd run build`. El modo de demostración sin servidor (`VITE_DEMO_WEB=true`) permite probar el catálogo, las citas por folio y las respuestas de Lucía. En **Mi cuenta** se puede crear una cuenta de prueba con datos ficticios, o continuar desde la reserva como cliente de prueba sin registrarse. En ese modo los datos quedan en el navegador, no se publica el panel ni se hacen llamadas a la IA.

### Guardar las citas del sitio público

1. Aloja la API con HTTPS en un servidor que pueda conectarse al SQL Server del panel de Administración. Configura la conexión en el servidor mediante `SPA_SQL_CONNECTION`, nunca en GitHub Pages.
2. En ese servidor, configura `SPA_WEB_ORIGINS=https://fabio239.github.io` (orígenes exactos, separados por comas si hay más de uno). Si el panel local usará directamente la misma API por HTTPS, agrega también su origen, por ejemplo `http://localhost:5173`, y configura su `VITE_API_URL` con esa dirección.
3. Configura la variable de repositorio `SPA_API_URL` con la URL HTTPS del servicio REST y vuelve a ejecutar **Publicar sitio del spa**. GitHub Pages usará la API en vez del simulador, sin incluir el panel privado.

Si `SPA_API_URL` no está configurada, GitHub Pages usa la dirección de [conexion-spa.txt](./conexion-spa.txt). Solo si ambas están vacías se publica la demo sin servidor. Las citas de esa demo no se migran automáticamente a SQL Server. En la versión conectada, las solicitudes se confirman al guardar en SQL Server y el panel visible se actualiza automáticamente.
