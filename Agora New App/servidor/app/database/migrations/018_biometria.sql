-- Agora New App 2.32.0 · Entrada con huella o rostro (llaves de acceso del equipo).
-- Solo se guarda la llave pública del equipo y su contador. La huella o el rostro nunca salen del teléfono.
CREATE TABLE IF NOT EXISTS agora_passkeys (
 id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
 user_id BIGINT UNSIGNED NOT NULL,
 credential_id VARCHAR(255) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
 public_key TEXT CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
 alg INT NOT NULL,
 sign_count BIGINT UNSIGNED NOT NULL DEFAULT 0,
 auth_version BIGINT UNSIGNED NOT NULL DEFAULT 1,
 nombre VARCHAR(80) NOT NULL DEFAULT '',
 created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
 last_used_at DATETIME NULL,
 UNIQUE KEY passkey_credential (credential_id),
 KEY passkey_user (user_id)
) DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CREATE TABLE IF NOT EXISTS agora_passkey_retos (
 reto_hash CHAR(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL PRIMARY KEY,
 uso VARCHAR(10) NOT NULL,
 user_id BIGINT UNSIGNED NULL,
 expires_at DATETIME NOT NULL,
 KEY passkey_reto_exp (expires_at)
) DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
