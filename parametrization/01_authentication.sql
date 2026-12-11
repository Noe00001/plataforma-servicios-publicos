-- =============================================================================
-- 01_authentication.sql
-- Esquema exclusivo del microservicio srv-autenticacion (sin objetos en public)
-- =============================================================================

CREATE SCHEMA IF NOT EXISTS authentication;

CREATE TABLE IF NOT EXISTS authentication.cuenta (
  id             SERIAL PRIMARY KEY,
  correo         VARCHAR(150) UNIQUE NOT NULL,
  nombre         VARCHAR(120),
  foto_url       VARCHAR(500),
  google_sub     VARCHAR(64) UNIQUE,
  creado_en      TIMESTAMPTZ NOT NULL DEFAULT now(),
  ultimo_ingreso TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS authentication.oauth_state (
  state     VARCHAR(128) PRIMARY KEY,
  expira_en TIMESTAMPTZ NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_oauth_state_expira
  ON authentication.oauth_state (expira_en);

CREATE TABLE IF NOT EXISTS authentication.codigo_un_uso (
  codigo    VARCHAR(128) PRIMARY KEY,
  cuenta_id INT NOT NULL REFERENCES authentication.cuenta(id) ON DELETE CASCADE,
  expira_en TIMESTAMPTZ NOT NULL,
  usado     BOOLEAN NOT NULL DEFAULT false
);

CREATE INDEX IF NOT EXISTS idx_codigo_un_uso_expira
  ON authentication.codigo_un_uso (expira_en);

-- Proteger el esquema frente a exposición automática en la Data API de Supabase
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    REVOKE ALL ON SCHEMA authentication FROM anon;
    REVOKE ALL ON ALL TABLES IN SCHEMA authentication FROM anon;
    REVOKE ALL ON ALL SEQUENCES IN SCHEMA authentication FROM anon;
  END IF;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
    REVOKE ALL ON SCHEMA authentication FROM authenticated;
    REVOKE ALL ON ALL TABLES IN SCHEMA authentication FROM authenticated;
    REVOKE ALL ON ALL SEQUENCES IN SCHEMA authentication FROM authenticated;
  END IF;
END $$;
