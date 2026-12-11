CREATE TABLE IF NOT EXISTS agora_external_chat_alerts (
  tenant_id BIGINT UNSIGNED NOT NULL,
  conversation_id VARCHAR(80) NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (tenant_id, conversation_id),
  FOREIGN KEY (tenant_id) REFERENCES agora_tenants(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
