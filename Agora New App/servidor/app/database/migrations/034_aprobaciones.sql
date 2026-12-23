-- © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt.
-- Agora New App 2.50.14 · Solicitudes de aprobación del equipo de cada subcuenta (idea del colega)
CREATE TABLE IF NOT EXISTS agora_aprobaciones (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  tenant_id BIGINT UNSIGNED NOT NULL,
  solicitante_id BIGINT UNSIGNED NOT NULL,
  solicitante_nombre VARCHAR(120) NOT NULL DEFAULT '',
  aprobador_id BIGINT UNSIGNED NOT NULL,
  aprobador_nombre VARCHAR(120) NOT NULL DEFAULT '',
  tipo VARCHAR(20) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  titulo VARCHAR(160) NOT NULL,
  detalle VARCHAR(2000) NOT NULL DEFAULT '',
  datos TEXT NULL,
  prioridad VARCHAR(12) CHARACTER SET ascii COLLATE ascii_bin NOT NULL DEFAULT 'normal',
  vence DATE NOT NULL,
  estado VARCHAR(12) CHARACTER SET ascii COLLATE ascii_bin NOT NULL DEFAULT 'pendiente',
  comentario VARCHAR(600) NOT NULL DEFAULT '',
  resultado VARCHAR(300) NOT NULL DEFAULT '',
  resuelto_por BIGINT UNSIGNED NULL,
  resuelto_nombre VARCHAR(120) NOT NULL DEFAULT '',
  resuelto_en DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY por_aprobador (tenant_id, aprobador_id, estado, id),
  KEY por_solicitante (tenant_id, solicitante_id, id),
  KEY por_subcuenta (tenant_id, estado, id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
