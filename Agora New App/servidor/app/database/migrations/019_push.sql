-- Agora New App 2.34.0 · Avisos push al teléfono y al escritorio (pedido del usuario). Equipos suscritos por persona y avisos ya enviados.
CREATE TABLE IF NOT EXISTS agora_push_subs (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT UNSIGNED NOT NULL,
  endpoint_hash CHAR(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  endpoint TEXT NOT NULL,
  p256dh VARCHAR(120) NOT NULL,
  auth VARCHAR(40) NOT NULL,
  equipo VARCHAR(120) NOT NULL DEFAULT '',
  fallos INT NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  last_ok_at DATETIME NULL,
  UNIQUE KEY un_equipo (endpoint_hash),
  KEY por_usuario (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CREATE TABLE IF NOT EXISTS agora_push_envios (
  notification_id BIGINT UNSIGNED NOT NULL PRIMARY KEY,
  enviado_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY por_fecha (enviado_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
