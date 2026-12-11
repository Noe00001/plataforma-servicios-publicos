-- =============================================================================
-- 02_servicios_publicos.sql
-- Esquema exclusivo del microservicio srv-servicios (sin objetos en public)
-- =============================================================================

CREATE SCHEMA IF NOT EXISTS servicios_publicos;

CREATE TABLE IF NOT EXISTS servicios_publicos.cliente (
  id          SERIAL PRIMARY KEY,
  documento   VARCHAR(20) UNIQUE NOT NULL,
  nombre      VARCHAR(120) NOT NULL,
  direccion   VARCHAR(200) NOT NULL,
  ciudad      VARCHAR(80)  NOT NULL,
  latitud     NUMERIC(9,6),
  longitud    NUMERIC(9,6),
  telefono    VARCHAR(20),
  estado      SMALLINT NOT NULL DEFAULT 1 CHECK (estado IN (0, 1)),
  creado_por  INT,
  creado_en   TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_cliente_estado
  ON servicios_publicos.cliente (estado);

CREATE TABLE IF NOT EXISTS servicios_publicos.servicio_contratado (
  id             SERIAL PRIMARY KEY,
  cliente_id     INT NOT NULL REFERENCES servicios_publicos.cliente(id),
  tipo           VARCHAR(10) NOT NULL CHECK (tipo IN ('Acueducto', 'Energía', 'Gas')),
  numero_medidor VARCHAR(30) NOT NULL,
  fecha_inicio   DATE NOT NULL DEFAULT CURRENT_DATE,
  activo         BOOLEAN NOT NULL DEFAULT true
);

-- Un solo servicio ACTIVO por tipo y cliente (refuerza regla de negocio 409)
CREATE UNIQUE INDEX IF NOT EXISTS ux_servicio_activo_tipo
  ON servicios_publicos.servicio_contratado (cliente_id, tipo) WHERE activo;

CREATE TABLE IF NOT EXISTS servicios_publicos.consumo (
  id                   SERIAL PRIMARY KEY,
  servicio_id          INT NOT NULL REFERENCES servicios_publicos.servicio_contratado(id),
  periodo              CHAR(7) NOT NULL CHECK (periodo ~ '^[0-9]{4}-(0[1-9]|1[0-2])$'),
  fecha_lectura        DATE NOT NULL,
  lectura              NUMERIC(12,2) NOT NULL CHECK (lectura > 0),
  temperatura_prom     NUMERIC(5,2),
  precipitacion_prom   NUMERIC(7,2),
  fuente_externa_error VARCHAR(200),
  UNIQUE (servicio_id, periodo)
);

CREATE TABLE IF NOT EXISTS servicios_publicos.factura (
  id                SERIAL PRIMARY KEY,
  consumo_id        INT NOT NULL UNIQUE REFERENCES servicios_publicos.consumo(id),
  tarifa            NUMERIC(12,2) NOT NULL CHECK (tarifa > 0),
  cargo_fijo        NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (cargo_fijo >= 0),
  valor_total       NUMERIC(14,2) NOT NULL CHECK (valor_total >= 0),
  fecha_emision     DATE NOT NULL DEFAULT CURRENT_DATE,
  fecha_vencimiento DATE NOT NULL,
  estado            VARCHAR(10) NOT NULL DEFAULT 'pendiente' CHECK (estado IN ('pendiente', 'pagada')),
  fecha_pago        TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS servicios_publicos.pqrs (
  id              SERIAL PRIMARY KEY,
  cliente_id      INT NOT NULL REFERENCES servicios_publicos.cliente(id),
  servicio_id     INT REFERENCES servicios_publicos.servicio_contratado(id),
  tipo            VARCHAR(12) NOT NULL CHECK (tipo IN ('Petición', 'Queja', 'Reclamo', 'Sugerencia')),
  asunto          VARCHAR(150) NOT NULL,
  descripcion     VARCHAR(2000) NOT NULL,
  estado          VARCHAR(10) NOT NULL DEFAULT 'abierta' CHECK (estado IN ('abierta', 'respondida')),
  respuesta       VARCHAR(2000),
  fecha_radicado  TIMESTAMPTZ NOT NULL DEFAULT now(),
  fecha_respuesta TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS servicios_publicos.tarifa (
  tipo         VARCHAR(10) PRIMARY KEY CHECK (tipo IN ('Acueducto', 'Energía', 'Gas')),
  valor_unidad NUMERIC(12,2) NOT NULL CHECK (valor_unidad > 0),
  cargo_fijo   NUMERIC(12,2) NOT NULL CHECK (cargo_fijo >= 0)
);

-- Proteger el esquema frente a exposición automática en la Data API de Supabase
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    REVOKE ALL ON SCHEMA servicios_publicos FROM anon;
    REVOKE ALL ON ALL TABLES IN SCHEMA servicios_publicos FROM anon;
    REVOKE ALL ON ALL SEQUENCES IN SCHEMA servicios_publicos FROM anon;
  END IF;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
    REVOKE ALL ON SCHEMA servicios_publicos FROM authenticated;
    REVOKE ALL ON ALL TABLES IN SCHEMA servicios_publicos FROM authenticated;
    REVOKE ALL ON ALL SEQUENCES IN SCHEMA servicios_publicos FROM authenticated;
  END IF;
END $$;
