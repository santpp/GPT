-- © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt.
-- Agora New App 2.50.7 · Subcuentas que ya estaban suspendidas al actualizar: se cierran las sesiones que su gente dejó abiertas
-- No cambia el estado de ninguna subcuenta ni borra datos, claves o equipos conocidos
DELETE FROM agora_sessions WHERE user_id IN (SELECT u.id FROM agora_users u JOIN agora_tenants t ON t.id=u.local_tenant_id WHERE t.status='inactiva' AND u.role NOT IN ('MASTER','SUPERADMIN'));
DELETE FROM agora_view_as WHERE tenant_id IN (SELECT id FROM agora_tenants WHERE status='inactiva');
