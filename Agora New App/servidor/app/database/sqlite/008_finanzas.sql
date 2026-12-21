-- Agora New App 2.50.0 (modo pruebas) · equivalente SQLite de migrations/032_finanzas.sql
CREATE TABLE IF NOT EXISTS agora_fin (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  tenant_id INTEGER NOT NULL,
  tipo VARCHAR(20) NOT NULL,
  fecha DATE NULL,
  monto_usd DECIMAL(16,2) NULL,
  estado VARCHAR(16) NOT NULL DEFAULT '',
  ref_id INTEGER NULL,
  numero VARCHAR(20) NULL,
  datos TEXT NULL,
  anulado_at DATETIME NULL,
  anulado_nombre VARCHAR(120) NOT NULL DEFAULT '',
  anulado_motivo VARCHAR(300) NOT NULL DEFAULT '',
  created_by INTEGER NULL,
  created_nombre VARCHAR(120) NOT NULL DEFAULT '',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS fin_por_tipo ON agora_fin (tenant_id, tipo, fecha);
CREATE INDEX IF NOT EXISTS fin_por_ref ON agora_fin (tenant_id, ref_id);
CREATE TABLE IF NOT EXISTS agora_fin_adjuntos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  tenant_id INTEGER NOT NULL,
  registro_id INTEGER NOT NULL,
  clase VARCHAR(20) NOT NULL DEFAULT 'otro',
  nombre VARCHAR(160) NOT NULL,
  mime VARCHAR(60) NOT NULL,
  bytes INTEGER NOT NULL DEFAULT 0,
  archivo VARCHAR(80) NOT NULL,
  sha256 CHAR(64) NOT NULL,
  created_by INTEGER NULL,
  created_nombre VARCHAR(120) NOT NULL DEFAULT '',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  borrado_at DATETIME NULL
);
CREATE INDEX IF NOT EXISTS fin_adj_registro ON agora_fin_adjuntos (tenant_id, registro_id);
