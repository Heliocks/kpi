CREATE TABLE IF NOT EXISTS catalogs (
  id VARCHAR(40) PRIMARY KEY,
  type VARCHAR(32) NOT NULL CHECK (type IN ('usernames', 'departments', 'roles', 'groups', 'kpi_categories')),
  name VARCHAR(120) NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'catalogs_type_check'
      AND conrelid = 'catalogs'::regclass
  ) THEN
    ALTER TABLE catalogs DROP CONSTRAINT catalogs_type_check;
  END IF;

  ALTER TABLE catalogs
    ADD CONSTRAINT catalogs_type_check
    CHECK (type IN ('usernames', 'departments', 'roles', 'groups', 'kpi_categories'));
END $$;

CREATE UNIQUE INDEX IF NOT EXISTS uq_catalogs_type_name
  ON catalogs (type, LOWER(name));

CREATE TABLE IF NOT EXISTS users (
  id VARCHAR(40) PRIMARY KEY,
  nombre VARCHAR(120) NOT NULL,
  correo VARCHAR(160) NOT NULL UNIQUE,
  usuario VARCHAR(80) NOT NULL,
  departamento_catalog_id VARCHAR(40) NOT NULL REFERENCES catalogs(id),
  rol_catalog_id VARCHAR(40) NOT NULL REFERENCES catalogs(id),
  grupo_catalog_id VARCHAR(40) REFERENCES catalogs(id),
  jefe_directo_user_id VARCHAR(40) REFERENCES users(id) ON DELETE SET NULL,
  aprobador_designado_user_id VARCHAR(40) REFERENCES users(id) ON DELETE SET NULL,
  password_hash TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE users
  ADD COLUMN IF NOT EXISTS usuario VARCHAR(80);

ALTER TABLE users
  ADD COLUMN IF NOT EXISTS grupo_catalog_id VARCHAR(40) REFERENCES catalogs(id);

ALTER TABLE users
  ADD COLUMN IF NOT EXISTS jefe_directo_user_id VARCHAR(40) REFERENCES users(id) ON DELETE SET NULL;

ALTER TABLE users
  ADD COLUMN IF NOT EXISTS aprobador_designado_user_id VARCHAR(40) REFERENCES users(id) ON DELETE SET NULL;

ALTER TABLE users
  ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT TRUE;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_name = 'users'
      AND column_name = 'usuario_catalog_id'
  ) THEN
    EXECUTE '
      UPDATE users u
      SET usuario = c.name
      FROM catalogs c
      WHERE u.usuario IS NULL
        AND u.usuario_catalog_id = c.id
    ';

    EXECUTE '
      ALTER TABLE users
      ALTER COLUMN usuario_catalog_id DROP NOT NULL
    ';
  END IF;
END $$;

UPDATE users
SET usuario = COALESCE(NULLIF(usuario, ''), split_part(correo, '@', 1), id)
WHERE usuario IS NULL OR usuario = '';

WITH ranked AS (
  SELECT
    id,
    usuario,
    ROW_NUMBER() OVER (PARTITION BY LOWER(usuario) ORDER BY created_at, id) AS rn
  FROM users
)
UPDATE users u
SET usuario = CONCAT(r.usuario, '-', r.rn)
FROM ranked r
WHERE u.id = r.id
  AND r.rn > 1;

ALTER TABLE users
  ALTER COLUMN usuario SET NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS uq_users_usuario_lower
  ON users (LOWER(usuario));

CREATE INDEX IF NOT EXISTS idx_users_departamento_catalog_id
  ON users (departamento_catalog_id);

CREATE INDEX IF NOT EXISTS idx_users_rol_catalog_id
  ON users (rol_catalog_id);

CREATE INDEX IF NOT EXISTS idx_users_grupo_catalog_id
  ON users (grupo_catalog_id);

CREATE INDEX IF NOT EXISTS idx_users_jefe_directo_user_id
  ON users (jefe_directo_user_id);

CREATE INDEX IF NOT EXISTS idx_users_aprobador_designado_user_id
  ON users (aprobador_designado_user_id);

CREATE TABLE IF NOT EXISTS kpis (
  id SERIAL PRIMARY KEY,
  nombre VARCHAR(250) NOT NULL,
  tipo VARCHAR(16) NOT NULL DEFAULT 'captura' CHECK (tipo IN ('captura', 'gestion')),
  kpi_base_id INTEGER REFERENCES kpis(id) ON DELETE SET NULL,
  icono VARCHAR(80) NOT NULL,
  descripcion VARCHAR(500),
  frecuencia VARCHAR(16) NOT NULL CHECK (frecuencia IN ('diario', 'semanal', 'mensual', 'anual')),
  formato VARCHAR(16) NOT NULL CHECK (formato IN ('numero', 'fecha', 'porcentaje')),
  objetivo VARCHAR(120),
  mejor_direccion VARCHAR(16) NOT NULL CHECK (mejor_direccion IN ('arriba', 'abajo', 'no')),
  categoria_catalog_id VARCHAR(40) NOT NULL REFERENCES catalogs(id),
  tipo_agregacion VARCHAR(16) NOT NULL CHECK (tipo_agregacion IN ('suma', 'promedio')),
  valor_min NUMERIC(18, 4) NOT NULL,
  valor_suficiente NUMERIC(18, 4) NOT NULL,
  valor_sobresaliente NUMERIC(18, 4) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT ck_kpis_tipo_base_consistente CHECK (
    (tipo = 'captura' AND kpi_base_id IS NULL) OR
    (tipo = 'gestion' AND kpi_base_id IS NOT NULL)
  ),
  CONSTRAINT ck_kpis_base_distinto CHECK (kpi_base_id IS NULL OR kpi_base_id <> id),
  CONSTRAINT ck_kpis_valores_orden CHECK (valor_min <= valor_suficiente AND valor_suficiente <= valor_sobresaliente)
);

ALTER TABLE kpis
  ADD COLUMN IF NOT EXISTS tipo VARCHAR(16) NOT NULL DEFAULT 'captura';

ALTER TABLE kpis
  ADD COLUMN IF NOT EXISTS kpi_base_id INTEGER REFERENCES kpis(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_kpis_categoria_catalog_id
  ON kpis (categoria_catalog_id);

CREATE INDEX IF NOT EXISTS idx_kpis_frecuencia
  ON kpis (frecuencia);

CREATE INDEX IF NOT EXISTS idx_kpis_kpi_base_id
  ON kpis (kpi_base_id);

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'kpis_tipo_check'
      AND conrelid = 'kpis'::regclass
  ) THEN
    ALTER TABLE kpis DROP CONSTRAINT kpis_tipo_check;
  END IF;

  IF EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'ck_kpis_tipo_check'
      AND conrelid = 'kpis'::regclass
  ) THEN
    ALTER TABLE kpis DROP CONSTRAINT ck_kpis_tipo_check;
  END IF;

  ALTER TABLE kpis
    ADD CONSTRAINT ck_kpis_tipo_check
    CHECK (tipo IN ('captura', 'gestion'));
END $$;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'ck_kpis_valores_orden'
      AND conrelid = 'kpis'::regclass
  ) THEN
    ALTER TABLE kpis DROP CONSTRAINT ck_kpis_valores_orden;
  END IF;

  ALTER TABLE kpis
    ADD CONSTRAINT ck_kpis_valores_orden
    CHECK (
      (valor_min <= valor_suficiente AND valor_suficiente <= valor_sobresaliente) OR
      (valor_min >= valor_suficiente AND valor_suficiente >= valor_sobresaliente)
    );
END $$;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'ck_kpis_tipo_base_consistente'
      AND conrelid = 'kpis'::regclass
  ) THEN
    ALTER TABLE kpis DROP CONSTRAINT ck_kpis_tipo_base_consistente;
  END IF;

  ALTER TABLE kpis
    ADD CONSTRAINT ck_kpis_tipo_base_consistente
    CHECK (
      (tipo = 'captura' AND kpi_base_id IS NULL) OR
      (tipo = 'gestion' AND kpi_base_id IS NOT NULL)
    );
END $$;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'ck_kpis_base_distinto'
      AND conrelid = 'kpis'::regclass
  ) THEN
    ALTER TABLE kpis DROP CONSTRAINT ck_kpis_base_distinto;
  END IF;

  ALTER TABLE kpis
    ADD CONSTRAINT ck_kpis_base_distinto
    CHECK (kpi_base_id IS NULL OR kpi_base_id <> id);
END $$;

CREATE TABLE IF NOT EXISTS kpi_user_assignments (
  kpi_id INTEGER NOT NULL REFERENCES kpis(id) ON DELETE CASCADE,
  user_id VARCHAR(40) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (kpi_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_kpi_user_assignments_user_id
  ON kpi_user_assignments (user_id);

CREATE TABLE IF NOT EXISTS kpi_data_entries (
  kpi_id INTEGER NOT NULL REFERENCES kpis(id) ON DELETE CASCADE,
  user_id VARCHAR(40) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  work_year INTEGER NOT NULL,
  work_month INTEGER NOT NULL CHECK (work_month BETWEEN 1 AND 12),
  valor VARCHAR(120) NOT NULL,
  is_approved BOOLEAN NOT NULL DEFAULT FALSE,
  approved_by_user_id VARCHAR(40) REFERENCES users(id) ON DELETE SET NULL,
  approved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (kpi_id, user_id, work_year, work_month)
);

ALTER TABLE kpi_data_entries
  ADD COLUMN IF NOT EXISTS is_approved BOOLEAN NOT NULL DEFAULT FALSE;

ALTER TABLE kpi_data_entries
  ADD COLUMN IF NOT EXISTS approved_by_user_id VARCHAR(40) REFERENCES users(id) ON DELETE SET NULL;

ALTER TABLE kpi_data_entries
  ADD COLUMN IF NOT EXISTS approved_at TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS idx_kpi_data_entries_user_period
  ON kpi_data_entries (user_id, work_year, work_month);

CREATE INDEX IF NOT EXISTS idx_kpi_data_entries_pending_approvals
  ON kpi_data_entries (is_approved, approved_by_user_id);

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_name = 'kpis'
      AND column_name = 'objetivo'
      AND data_type <> 'character varying'
  ) THEN
    ALTER TABLE kpis
      ALTER COLUMN objetivo TYPE VARCHAR(120)
      USING objetivo::VARCHAR;
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS work_period_settings (
  id SMALLINT PRIMARY KEY CHECK (id = 1),
  work_year INTEGER NOT NULL,
  work_month INTEGER NOT NULL CHECK (work_month BETWEEN 1 AND 12),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
