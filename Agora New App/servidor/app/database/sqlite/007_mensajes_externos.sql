CREATE TABLE IF NOT EXISTS agora_external_chat_alerts (
  tenant_id INTEGER NOT NULL REFERENCES agora_tenants(id),
  conversation_id TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (tenant_id, conversation_id)
);
