SET XACT_ABORT ON;
BEGIN TRANSACTION;
DECLARE @lock int;
EXEC @lock = sys.sp_getapplock @Resource = N'BienestarSchema', @LockMode = 'Exclusive';
IF @lock < 0 THROW 50000, 'No se pudo bloquear la migracion.', 1;

IF OBJECT_ID('dbo.Servicios', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.Servicios (
        id nvarchar(80) PRIMARY KEY, nombre nvarchar(200) NOT NULL,
        descripcion nvarchar(max) NOT NULL, duracion int NOT NULL, precio decimal(12,2) NOT NULL,
        orden int NOT NULL
    );
    CREATE TABLE dbo.Clientes (
        id nvarchar(80) PRIMARY KEY, nombre nvarchar(100) NOT NULL,
        correo nvarchar(254) NOT NULL UNIQUE, sal nvarchar(80) NOT NULL, hash char(128) NOT NULL
    );
    CREATE TABLE dbo.Solicitudes (
        id nvarchar(80) COLLATE Latin1_General_100_BIN2 PRIMARY KEY,
        servicioId nvarchar(80) NOT NULL REFERENCES dbo.Servicios(id),
        clienteId nvarchar(80) NULL REFERENCES dbo.Clientes(id),
        fecha date NOT NULL, hora time(0) NOT NULL, estado nvarchar(20) NOT NULL,
        referencia nvarchar(80) COLLATE Latin1_General_100_BIN2 NULL
    );
    CREATE UNIQUE INDEX UX_Solicitudes_Horario ON dbo.Solicitudes(servicioId, fecha, hora)
        WHERE estado <> N'cancelada';
    CREATE UNIQUE INDEX UX_Solicitudes_Referencia ON dbo.Solicitudes(clienteId, referencia)
        WHERE clienteId IS NOT NULL AND referencia IS NOT NULL;
    CREATE TABLE dbo.Administracion (id int PRIMARY KEY CHECK (id = 1), hash char(64) NOT NULL);
    CREATE TABLE dbo.Sesiones (
        hash char(64) PRIMARY KEY, clienteId nvarchar(80) NOT NULL REFERENCES dbo.Clientes(id),
        vence datetime2 NOT NULL
    );

    INSERT dbo.Servicios
    SELECT id, nombre, descripcion, duracion, precio, CONVERT(int, item.[key])
    FROM OPENJSON(@seed, '$.servicios') item
    CROSS APPLY OPENJSON(item.value) WITH (
        id nvarchar(80), nombre nvarchar(200), descripcion nvarchar(max), duracion int, precio decimal(12,2)
    );
    INSERT dbo.Clientes (id, nombre, correo, sal, hash)
    SELECT id, nombre, correo, sal, hash FROM OPENJSON(@seed, '$.clientes')
    WITH (id nvarchar(80), nombre nvarchar(100), correo nvarchar(254), sal nvarchar(80), hash char(128));
    INSERT dbo.Solicitudes (id, servicioId, clienteId, fecha, hora, estado, referencia)
    SELECT id, servicioId, clienteId, fecha, hora, COALESCE(estado, N'simulada'), referencia
    FROM OPENJSON(@seed, '$.solicitudes')
    WITH (id nvarchar(80), servicioId nvarchar(80), clienteId nvarchar(80),
          fecha date, hora time(0), estado nvarchar(20), referencia nvarchar(80));
END;

IF COL_LENGTH('dbo.Clientes', 'telefono') IS NULL
    ALTER TABLE dbo.Clientes ADD telefono nvarchar(16) NULL;

IF COL_LENGTH('dbo.Solicitudes', 'nombreRegistrado') IS NULL
    ALTER TABLE dbo.Solicitudes ADD nombreRegistrado nvarchar(100) NULL;
IF COL_LENGTH('dbo.Solicitudes', 'telefonoCita') IS NULL
    ALTER TABLE dbo.Solicitudes ADD telefonoCita nvarchar(16) NULL;

IF OBJECT_ID('dbo.ConsultasAsistente', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.ConsultasAsistente (
        id int IDENTITY PRIMARY KEY,
        clienteId nvarchar(80) NOT NULL REFERENCES dbo.Clientes(id),
        pregunta nvarchar(800) NOT NULL,
        respuesta nvarchar(max) NULL,
        estado varchar(12) NOT NULL CHECK (estado IN ('pendiente', 'respondida', 'noDisponible')),
        creada datetime2 NOT NULL DEFAULT SYSUTCDATETIME()
    );
    CREATE INDEX IX_ConsultasAsistente_Cliente ON dbo.ConsultasAsistente(clienteId, id DESC);
END;

IF OBJECT_ID('dbo.ConsultasInvitado', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.ConsultasInvitado (
        id int IDENTITY PRIMARY KEY,
        invitadoHash char(64) NOT NULL,
        pregunta nvarchar(800) NOT NULL,
        respuesta nvarchar(max) NULL,
        estado varchar(12) NOT NULL CHECK (estado IN ('pendiente', 'respondida', 'noDisponible')),
        creada datetime2 NOT NULL DEFAULT SYSUTCDATETIME()
    );
    CREATE INDEX IX_ConsultasInvitado_Chat ON dbo.ConsultasInvitado(invitadoHash, id DESC);
    CREATE INDEX IX_ConsultasInvitado_Fecha ON dbo.ConsultasInvitado(creada);
END;

IF OBJECT_ID('dbo.Administradores', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.Administradores (
        id nvarchar(80) PRIMARY KEY, correo nvarchar(254) NOT NULL UNIQUE,
        sal nvarchar(80) NOT NULL, hash char(128) NOT NULL
    );
    CREATE TABLE dbo.SesionesAdmin (
        hash char(64) PRIMARY KEY, adminId nvarchar(80) NOT NULL REFERENCES dbo.Administradores(id),
        vence datetime2 NOT NULL
    );
END;

IF @adminHash IS NOT NULL
BEGIN
    UPDATE dbo.Administracion SET hash = @adminHash WHERE id = 1;
    IF @@ROWCOUNT = 0 INSERT dbo.Administracion VALUES (1, @adminHash);
END;
COMMIT;
