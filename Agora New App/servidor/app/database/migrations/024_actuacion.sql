-- Agora New App · Distingue cada entrada delegada, incluso si se repite en el mismo segundo.
SET @agora_ddl_actuacion = IF(EXISTS(SELECT 1 FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='agora_view_as' AND COLUMN_NAME='contexto'), 'DO 0', 'ALTER TABLE agora_view_as ADD COLUMN contexto CHAR(32) CHARACTER SET ascii COLLATE ascii_bin NULL');
PREPARE agora_stmt_actuacion FROM @agora_ddl_actuacion;
EXECUTE agora_stmt_actuacion;
DEALLOCATE PREPARE agora_stmt_actuacion;
