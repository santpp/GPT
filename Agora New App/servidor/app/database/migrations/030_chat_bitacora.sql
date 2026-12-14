-- Agora New App 2.46.63 · Comunicación interna: bitácora para los dueños (pedido del usuario).
-- Versiones anteriores de cada mensaje editado o eliminado (nadie del equipo las ve; solo los dueños, en lectura).
CREATE TABLE IF NOT EXISTS agora_chat_historial (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  mensaje_id BIGINT UNSIGNED NOT NULL,
  accion VARCHAR(10) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  texto TEXT NOT NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  KEY por_mensaje (mensaje_id, id),
  KEY por_fecha (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
-- Cada vez que un dueño abre una conversación privada (o la lee entrando como otra persona): quién, cuándo y por qué.
CREATE TABLE IF NOT EXISTS agora_chat_revisiones (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  tenant_id BIGINT UNSIGNED NOT NULL,
  canal_id BIGINT UNSIGNED NOT NULL,
  dueno_id BIGINT UNSIGNED NOT NULL,
  como_id BIGINT UNSIGNED NULL,
  motivo VARCHAR(300) NOT NULL DEFAULT '',
  ip VARCHAR(64) NOT NULL DEFAULT '',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY por_subcuenta (tenant_id, id),
  KEY por_canal (canal_id, dueno_id, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
