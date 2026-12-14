# Bienestar en Calacoto

Demostración académica no afiliada, inspirada en el centro de bienestar de Casa Grande Hotel. No recibe reservas reales ni datos personales.

## Inicio local

En Windows, con Node.js, Windows PowerShell y SQL Server LocalDB instalados, ejecuta `npm.cmd install`. Puedes abrir la aplicación con `Iniciar-Spa.cmd` o con dos terminales:

- `npm.cmd run api`: API REST en el puerto 3001. Crea e inicializa la base si todavía no existe.
- `npm.cmd run dev`: aplicación Vue en la dirección que indica Vite.

## Administración

En **Administración**, selecciona **Ingresar con la clave de administración** para acceder con la clave existente. Desde **Crear administrador**, registra una cuenta con correo y contraseña (mínimo 12 caracteres). Solo un administrador autenticado puede crear cuentas. Después, usa el correo y contraseña para iniciar sesión.

**Editar cita** cambia el servicio, la fecha o la hora en una cita activa sin cambiar su folio ni cliente. **Cancelar cita** conserva el folio y libera el horario. **Eliminar cita** borra la solicitud y su folio de forma permanente, tras confirmación.

## Asistente IA

En **Inicio**, el botón flotante **Hablar con Lucía** abre el chat sin pedir una cuenta. SQL Server guarda las conversaciones de invitados en `dbo.ConsultasInvitado`; pueden recuperarse al recargar la misma pestaña. Si el cliente ya inició sesión, se guarda el historial de su cuenta en `dbo.ConsultasAsistente`. Si el proveedor de IA no responde, Lucía usa el catálogo para informar sobre los servicios, sus precios y duraciones, y orientar sobre las reservas.

Configura `OPENAI_API_KEY` en el entorno de la API (nunca en Vite). Opcionalmente, `OPENAI_MODEL` cambia el modelo predeterminado, `gpt-5-mini`. Para generar la respuesta se envía al proveedor la consulta y hasta cinco intercambios recientes del mismo cliente, sin adjuntar datos de su cuenta.

## Base de datos en SSMS 22

Conéctate a `(localdb)\MSSQLLocalDB` con **Autenticación de Windows**, usando la misma cuenta que ejecuta la API. Si aún no has iniciado la API, crea la base y migra los datos con `npm.cmd run api -- --init-db`. Actualiza **Bases de datos** en SSMS y abre **proyecto final**.

Las tablas son `Servicios`, `Clientes`, `Solicitudes`, `Sesiones` y `Administracion`. Las citas antiguas conservan su folio y, si no tenían un cliente asociado, siguen sin cliente. `db.json` es la fuente de la primera migración, no el almacenamiento de la aplicación. `--db` permite indicar otro JSON de origen antes de esa primera migración. La API inicializa o actualiza el hash de administración a partir de `SPA_ADMIN_KEY` o `.admin-key`, sin guardar la clave en texto plano en SQL Server.

El catálogo, el registro, el inicio de sesión y ambos paneles usan SQL Server. La API valida la fecha y el horario, SQL Server impide dos citas activas en la misma franja de un servicio y reintentar la misma referencia devuelve el folio existente. Para usar otra instancia SQL Server, crea primero la base vacía y configura `SPA_SQL_CONNECTION` en el servidor con su cadena de conexión. No configures esa cadena en Vite ni la guardes en el repositorio.

Las fotografías de las tarjetas de experiencias y del catálogo son imágenes ilustrativas generadas. La foto ambiental de la portada es de [Hyatt Regency Riyadh Olaya](https://www.hyatt.com/en-US/spas/Sokoun-Spa/treatments), no de Casa Grande Hotel.

Para compilar: `npm.cmd run build`. La demostración pública usa `VITE_DEMO_WEB=true`: permite probar el catálogo, las citas por folio, el panel de administración y las respuestas de Lucía. En **Registrarse** se puede crear una cuenta de prueba con datos ficticios, o continuar desde la reserva como cliente de prueba sin registrarse. Las cuentas y los datos de prueba quedan en el navegador; no se publica SQL Server LocalDB ni se hacen llamadas a la IA. Para publicar la versión completa, hospeda la API y SQL Server por separado y configura `VITE_API_URL` con la dirección HTTPS de la API.
