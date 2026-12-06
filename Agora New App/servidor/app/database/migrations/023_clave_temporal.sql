-- Agora New App 2.39.0 · Clave temporal (pedido del usuario): la administración puede crear una clave para copiarla y enviarla.
-- Mientras esté marcada, la persona debe crear su propia clave al entrar y no puede guardar nada más.
ALTER TABLE agora_users ADD COLUMN clave_temporal TINYINT(1) NOT NULL DEFAULT 0 AFTER password_hash;
