-- Agora New App 2.31.0 · «Entrar como»: un dueño (Master o Superadmin) mira Ágora como una persona de una subcuenta.
-- Una fila por sesión del dueño. Mientras dura, solo se puede mirar: el servidor rechaza toda escritura.
CREATE TABLE IF NOT EXISTS agora_view_as (
 token_hash CHAR(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL PRIMARY KEY,
 owner_id BIGINT UNSIGNED NOT NULL,
 user_id BIGINT UNSIGNED NOT NULL,
 tenant_id BIGINT UNSIGNED NOT NULL,
 started_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
 expires_at DATETIME NOT NULL,
 KEY view_as_owner (owner_id)
) DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
