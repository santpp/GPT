-- Agora New App 2.50.0 (versión 2.52.0 del colega) · Finanzas y operaciones (módulos traídos de la v12.3: gastos e inversión con «por pagar», caja, cuentas por pagar,
-- matriz económica, rentabilidad, inversionistas, utilidades y socios, comisiones, pausas de clientes y plan de acción).
-- Un registro por movimiento o ficha, lo propio de cada tipo va en «datos» (JSON). Nada se borra: los movimientos de dinero se anulan con motivo.
CREATE TABLE IF NOT EXISTS agora_fin (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  tenant_id BIGINT UNSIGNED NOT NULL,
  tipo VARCHAR(20) NOT NULL,
  fecha DATE NULL,
  monto_usd DECIMAL(16,2) NULL,
  estado VARCHAR(16) NOT NULL DEFAULT '',
  ref_id BIGINT UNSIGNED NULL,
  numero VARCHAR(20) NULL,
  datos TEXT NULL,
  anulado_at DATETIME NULL,
  anulado_nombre VARCHAR(120) NOT NULL DEFAULT '',
  anulado_motivo VARCHAR(300) NOT NULL DEFAULT '',
  created_by BIGINT UNSIGNED NULL,
  created_nombre VARCHAR(120) NOT NULL DEFAULT '',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY fin_por_tipo (tenant_id, tipo, fecha),
  KEY fin_por_ref (tenant_id, ref_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
-- Facturas del proveedor, recibos y comprobantes (PDF o foto). El archivo vive en servidor/storage/finanzas/, fuera de public_html.
CREATE TABLE IF NOT EXISTS agora_fin_adjuntos (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  tenant_id BIGINT UNSIGNED NOT NULL,
  registro_id BIGINT UNSIGNED NOT NULL,
  clase VARCHAR(20) NOT NULL DEFAULT 'otro',
  nombre VARCHAR(160) NOT NULL,
  mime VARCHAR(60) NOT NULL,
  bytes INT UNSIGNED NOT NULL DEFAULT 0,
  archivo VARCHAR(80) NOT NULL,
  sha256 CHAR(64) NOT NULL,
  created_by BIGINT UNSIGNED NULL,
  created_nombre VARCHAR(120) NOT NULL DEFAULT '',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  borrado_at DATETIME NULL,
  KEY fin_adj_registro (tenant_id, registro_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
