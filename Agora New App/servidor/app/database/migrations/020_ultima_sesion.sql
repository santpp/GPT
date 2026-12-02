-- Agora New App 2.34.2 · Última sesión de cada persona: además de la hora en que escribió la clave (last_login_at),
-- la última vez que usó Ágora con su sesión abierta (se anota como mucho cada 5 minutos).
ALTER TABLE agora_users ADD COLUMN last_seen_at DATETIME NULL AFTER last_login_at;
