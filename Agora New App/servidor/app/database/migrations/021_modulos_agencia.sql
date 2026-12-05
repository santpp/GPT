-- Agora New App 2.35.0 · Interruptor de módulos por subcuenta (Agencia). Sin elección guardada, Contratos queda apagado
-- (por ahora solo es para ASOCIM). Aquí ASOCIM queda con todo encendido. Solo inserta si no existe: se puede repetir.
INSERT INTO agora_settings(tenant_id,setting_key,data)
SELECT t.id,'agencia.modulos','{"apagados":[]}' FROM agora_tenants t
WHERE LOWER(CONCAT(t.name,' ',t.subaccount,' ',t.code)) LIKE '%asocim%'
AND NOT EXISTS(SELECT 1 FROM agora_settings s WHERE s.tenant_id=t.id AND s.setting_key='agencia.modulos');
