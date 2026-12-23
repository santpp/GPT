-- 2.50.15 · Pipeline de 8 etapas (módulo opcional). Una fila por oportunidad con la llamada, las notas y la primera vez que llegó a cada punto,
-- más el historial de cambios de etapa. Las etapas, el valor, el estado y el responsable siguen en su sitio de siempre.
CREATE TABLE IF NOT EXISTS agora_etapas_hitos (
  tenant_id BIGINT UNSIGNED NOT NULL,
  oportunidad_id VARCHAR(80) NOT NULL,
  origen VARCHAR(10) NOT NULL DEFAULT 'cuenta',
  embudo_id VARCHAR(80) NOT NULL DEFAULT '',
  etapa_id VARCHAR(80) NOT NULL DEFAULT '',
  etapa_slug VARCHAR(20) NULL,
  llamada_en DATETIME NULL,
  notas TEXT NULL,
  calificado_en DATETIME NULL,
  agendado_en DATETIME NULL,
  asistio_en DATETIME NULL,
  no_asistio_en DATETIME NULL,
  aviso_job BIGINT UNSIGNED NULL,
  cambiada_en DATETIME NULL,
  creado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (tenant_id, oportunidad_id),
  CONSTRAINT etapas_hitos_tenant FOREIGN KEY (tenant_id) REFERENCES agora_tenants(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CREATE TABLE IF NOT EXISTS agora_etapas_cambios (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  tenant_id BIGINT UNSIGNED NOT NULL,
  oportunidad_id VARCHAR(80) NOT NULL,
  de_etapa VARCHAR(80) NULL,
  a_etapa VARCHAR(80) NOT NULL,
  a_slug VARCHAR(20) NULL,
  a_nombre VARCHAR(190) NOT NULL DEFAULT '',
  usuario_id BIGINT UNSIGNED NULL,
  origen VARCHAR(12) NOT NULL DEFAULT 'usuario',
  autor VARCHAR(120) NOT NULL DEFAULT '',
  nota VARCHAR(400) NOT NULL DEFAULT '',
  creado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY por_oportunidad (tenant_id, oportunidad_id, id),
  CONSTRAINT etapas_cambios_tenant FOREIGN KEY (tenant_id) REFERENCES agora_tenants(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
