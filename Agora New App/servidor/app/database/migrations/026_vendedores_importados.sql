-- Link old imported sales only when their original seller text identifies exactly one user.
-- Historical entries held by a seller keep that owner when the text points elsewhere.
UPDATE agora_records AS venta
JOIN (
 SELECT local_tenant_id, LOWER(TRIM(name)) AS referencia, MIN(id) AS user_id, MAX(active) AS activo
 FROM agora_users
 WHERE local_tenant_id IS NOT NULL AND LOCATE('@',name)=0
 GROUP BY local_tenant_id, LOWER(TRIM(name))
 HAVING COUNT(*)=1
 UNION ALL
 SELECT local_tenant_id, LOWER(TRIM(email)), MIN(id), MAX(active)
 FROM agora_users
 WHERE local_tenant_id IS NOT NULL AND LOCATE('@',email)>0
 GROUP BY local_tenant_id, LOWER(TRIM(email))
 HAVING COUNT(*)=1
) AS vendedor ON vendedor.local_tenant_id=venta.tenant_id AND vendedor.activo=1
 AND vendedor.referencia=CONVERT(LOWER(TRIM(JSON_UNQUOTE(JSON_EXTRACT(venta.data,'$.vendedor')))) USING utf8mb4) COLLATE utf8mb4_unicode_ci
LEFT JOIN agora_users AS registro ON registro.id=venta.owner_id
SET venta.owner_id=vendedor.user_id,
 venta.data=JSON_SET(venta.data,'$.vendedorId',vendedor.user_id),
 venta.version=venta.version+1,
 venta.updated_at=UTC_TIMESTAMP()
WHERE venta.kind='venta'
 AND JSON_UNQUOTE(JSON_EXTRACT(venta.data,'$.origen'))='migracion'
 AND COALESCE(JSON_UNQUOTE(JSON_EXTRACT(venta.data,'$.vendedorId')),'null') IN ('null','','0')
 AND (venta.owner_id IS NULL OR venta.owner_id=vendedor.user_id OR registro.role IN ('MASTER','SUPERADMIN','ADMIN','SUPERVISOR'));
