-- Agora New App 2.37.0 · Plantilla de contratos por subcuenta (la elige la agencia al encender Contratos).
-- ASOCIM ya usaba la suya. Solo inserta si no existe: se puede repetir.
INSERT INTO agora_settings(tenant_id,setting_key,data)
SELECT t.id,'contratos.plantilla','{"id":"asocim","datos":{}}' FROM agora_tenants t
WHERE LOWER(CONCAT(t.name,' ',t.subaccount,' ',t.code)) LIKE '%asocim%'
AND NOT EXISTS(SELECT 1 FROM agora_settings s WHERE s.tenant_id=t.id AND s.setting_key='contratos.plantilla');
