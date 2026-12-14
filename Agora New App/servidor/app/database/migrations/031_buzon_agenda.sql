-- Agora New App 2.48.0 · Buzón de comunicados y Agenda interna de cada subcuenta (pedido del usuario)
-- Comunicados que publica la administración o supervisión para todo el equipo o para algunos roles
CREATE TABLE IF NOT EXISTS agora_comunicados (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  tenant_id BIGINT UNSIGNED NOT NULL,
  autor_id BIGINT UNSIGNED NOT NULL,
  autor_nombre VARCHAR(120) NOT NULL DEFAULT '',
  titulo VARCHAR(160) NOT NULL,
  cuerpo TEXT NOT NULL,
  importancia VARCHAR(10) CHARACTER SET ascii COLLATE ascii_bin NOT NULL DEFAULT 'normal',
  para VARCHAR(120) CHARACTER SET ascii COLLATE ascii_bin NOT NULL DEFAULT 'todos',
  archivado TINYINT NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY por_subcuenta (tenant_id, archivado, id),
  KEY por_autor (autor_id, id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
-- Quién recibe cada comunicado (se fija al publicar) y cuándo lo leyó
CREATE TABLE IF NOT EXISTS agora_comunicado_dest (
  comunicado_id BIGINT UNSIGNED NOT NULL,
  user_id BIGINT UNSIGNED NOT NULL,
  leido_at DATETIME NULL,
  PRIMARY KEY (comunicado_id, user_id),
  KEY por_usuario (user_id, leido_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
-- Reuniones del equipo (hora en UTC)
CREATE TABLE IF NOT EXISTS agora_reuniones (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  tenant_id BIGINT UNSIGNED NOT NULL,
  titulo VARCHAR(160) NOT NULL,
  descripcion VARCHAR(2000) NOT NULL DEFAULT '',
  inicio DATETIME NOT NULL,
  fin DATETIME NOT NULL,
  lugar VARCHAR(160) NOT NULL DEFAULT '',
  enlace VARCHAR(300) NOT NULL DEFAULT '',
  organizador_id BIGINT UNSIGNED NOT NULL,
  organizador_nombre VARCHAR(120) NOT NULL DEFAULT '',
  estado VARCHAR(12) CHARACTER SET ascii COLLATE ascii_bin NOT NULL DEFAULT 'programada',
  motivo VARCHAR(300) NOT NULL DEFAULT '',
  version INT UNSIGNED NOT NULL DEFAULT 1,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY por_fecha (tenant_id, inicio),
  KEY por_organizador (organizador_id, inicio)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
-- Invitados y su respuesta (pendiente, si o no)
CREATE TABLE IF NOT EXISTS agora_reunion_invitados (
  reunion_id BIGINT UNSIGNED NOT NULL,
  user_id BIGINT UNSIGNED NOT NULL,
  respuesta VARCHAR(10) CHARACTER SET ascii COLLATE ascii_bin NOT NULL DEFAULT 'pendiente',
  PRIMARY KEY (reunion_id, user_id),
  KEY por_usuario (user_id, reunion_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
