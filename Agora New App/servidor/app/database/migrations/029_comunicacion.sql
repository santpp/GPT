-- Agora New App 2.46.63 · Comunicación interna (chat del equipo de cada subcuenta).
-- Canales (todo el equipo de la subcuenta) y mensajes directos (2 a 8 personas).
CREATE TABLE IF NOT EXISTS agora_chat_canales (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  tenant_id BIGINT UNSIGNED NOT NULL,
  tipo VARCHAR(10) CHARACTER SET ascii COLLATE ascii_bin NOT NULL DEFAULT 'canal',
  nombre VARCHAR(80) NOT NULL DEFAULT '',
  clave VARCHAR(120) CHARACTER SET ascii COLLATE ascii_bin NULL,
  creado_por BIGINT UNSIGNED NULL,
  archivado TINYINT(1) NOT NULL DEFAULT 0,
  ultimo_id BIGINT UNSIGNED NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY por_clave (tenant_id, clave),
  KEY por_subcuenta (tenant_id, archivado)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
-- Quién está en cada directo y hasta dónde leyó cada persona (en los canales, solo la marca de lectura).
CREATE TABLE IF NOT EXISTS agora_chat_miembros (
  canal_id BIGINT UNSIGNED NOT NULL,
  user_id BIGINT UNSIGNED NOT NULL,
  miembro TINYINT(1) NOT NULL DEFAULT 1,
  ultimo_leido BIGINT UNSIGNED NOT NULL DEFAULT 0,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (canal_id, user_id),
  KEY por_persona (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CREATE TABLE IF NOT EXISTS agora_chat_mensajes (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  canal_id BIGINT UNSIGNED NOT NULL,
  user_id BIGINT UNSIGNED NOT NULL,
  texto TEXT NOT NULL,
  editado TINYINT(1) NOT NULL DEFAULT 0,
  borrado TINYINT(1) NOT NULL DEFAULT 0,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  KEY por_canal (canal_id, id),
  KEY por_cambio (canal_id, updated_at),
  KEY por_fecha (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
