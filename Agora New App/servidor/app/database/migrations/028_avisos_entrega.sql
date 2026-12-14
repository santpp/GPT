-- Agora New App 2.46.62 · Avisos que no se pierden.
-- Estado de cada conversación para notar cada mensaje nuevo del cliente (aunque una automatización conteste antes de la revisión).
CREATE TABLE IF NOT EXISTS agora_notif_conversaciones (
  tenant_id BIGINT UNSIGNED NOT NULL,
  conversation_id VARCHAR(80) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  unread INT NOT NULL DEFAULT 0,
  ultimo_ms BIGINT NOT NULL DEFAULT 0,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (tenant_id, conversation_id),
  KEY por_fecha (updated_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
-- Cada aviso push, por equipo: se reintenta si el servicio del navegador falla un momento.
CREATE TABLE IF NOT EXISTS agora_push_entregas (
  notification_id BIGINT UNSIGNED NOT NULL,
  sub_id BIGINT UNSIGNED NOT NULL,
  intentos INT NOT NULL DEFAULT 0,
  ok TINYINT(1) NOT NULL DEFAULT 0,
  motivo VARCHAR(160) NOT NULL DEFAULT '',
  ultimo_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (notification_id, sub_id),
  KEY por_fecha (ultimo_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
