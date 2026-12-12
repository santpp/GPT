-- The audited executive is the effective actor, including operations performed with Entrar como.
-- Leave any edited or explicitly linked historical sales outside this repair.
UPDATE agora_records AS venta
JOIN (
 SELECT tenant_id,target,
 CAST(COALESCE(NULLIF(JSON_UNQUOTE(JSON_EXTRACT(details,'$.actuandoComo.id')),'null'),actor_id) AS UNSIGNED) AS ejecutivo_id
 FROM agora_audit
 WHERE action='venta.ganada' AND module='ventas'
) AS alta ON alta.tenant_id=venta.tenant_id AND alta.target=venta.uid
JOIN agora_users AS ejecutivo ON ejecutivo.id=alta.ejecutivo_id AND ejecutivo.local_tenant_id=venta.tenant_id
 AND ejecutivo.role='EJECUTIVO' AND ejecutivo.active=1
SET venta.owner_id=ejecutivo.id,
 venta.data=JSON_SET(venta.data,'$.vendedorId',ejecutivo.id,'$.vendedor',ejecutivo.name),
 venta.version=venta.version+1,
 venta.updated_at=UTC_TIMESTAMP()
WHERE venta.kind='venta'
 AND JSON_UNQUOTE(JSON_EXTRACT(venta.data,'$.oportunidadEnCuenta'))='true'
 AND JSON_UNQUOTE(JSON_EXTRACT(venta.data,'$.vendedorId'))=CAST(venta.owner_id AS CHAR)
 AND venta.owner_id<>ejecutivo.id
 AND NOT EXISTS (
   SELECT 1 FROM agora_audit AS actividad
   WHERE actividad.tenant_id=venta.tenant_id AND actividad.module='ventas' AND actividad.target=venta.uid
   AND actividad.action='venta.editada'
 );
