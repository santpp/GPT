<?php
/* © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt. */
declare(strict_types=1);
namespace Agora\Services;
use Agora\Core\DB;

/**
 * 2.20.0 · Notificaciones dentro de Ágora (pedido del usuario: «notificaciones en tiempo real»). No van al teléfono (eso sigue en pausa):
 * aparecen en la campana de la barra de arriba y como aviso corto, en cuanto la pantalla consulta (cada 20 s, y al volver a la pestaña).
 *  - Al momento: convenio firmado, factura abierta por el cliente, reporte de un problema, intentos de código sospechosos.
 *  - Desde el cron (bin/cron.php), después de cada pasada de la Bandeja: mensajes nuevos de clientes.
 * Cada aviso es de una persona y sale una sola vez (clave única por persona). Se guardan 60 días.
 */
final class Notificaciones {
 public static function crear(DB $db,int $userId,?int $tenant,string $tipo,string $titulo,string $texto='',string $enlace='',string $clave=''):void{
  try{
   $db->run('INSERT IGNORE INTO agora_notifications(user_id,tenant_id,tipo,titulo,texto,enlace,clave) VALUES(?,?,?,?,?,?,?)',
    [$userId,$tenant,mb_substr($tipo,0,30),mb_substr($titulo,0,160),mb_substr($texto,0,300),mb_substr($enlace,0,200),mb_substr($clave!==''?$clave:$tipo.':'.bin2hex(random_bytes(6)),0,120)]);
  }catch(\Throwable){}
 }
 /** A todas las personas activas con esos roles (de la subcuenta, o los dueños si $tenant es null). */
 public static function aRoles(DB $db,?int $tenant,array $roles,string $tipo,string $titulo,string $texto='',string $enlace='',string $clave=''):void{
  if(!$roles)return;$ph=implode(',',array_fill(0,count($roles),'?'));
  try{
   $u=$tenant===null?$db->all("SELECT id FROM agora_users WHERE active=1 AND role IN ($ph)",$roles)
    :$db->all("SELECT id FROM agora_users WHERE active=1 AND role IN ($ph) AND local_tenant_id=?",array_merge($roles,[$tenant]));
   foreach($u as $r)self::crear($db,(int)$r['id'],$tenant,$tipo,$titulo,$texto,$enlace,$clave);
  }catch(\Throwable){}
 }
 public static function aDuenos(DB $db,string $tipo,string $titulo,string $texto='',string $enlace='',string $clave=''):void{self::aRoles($db,null,['MASTER','SUPERADMIN'],$tipo,$titulo,$texto,$enlace,$clave);}

/**
  * 2.33.0 · A quién le toca algo de la cuenta (pedido del usuario: «sólo a cada uno de sus responsables por subcuenta»).
  * Responsable = la persona de Ágora de ESA subcuenta enlazada con el usuario de la cuenta que lo tiene asignado.
  * Si no hay nadie asignado (o la persona asignada no tiene usuario en Ágora) le llega solo a administración (ADMIN)
  * de esa subcuenta, para que lo asigne. Nunca a otras subcuentas ni a los dueños.
  * @return array{0:int[],1:bool} ids de agora_users y si fue por falta de responsable
  */
 public static function responsables(DB $db,int $t,string $asignado,?array &$cache=null):array{
  if($cache===null){$u=$db->all('SELECT id,email,role FROM agora_users WHERE active=1 AND local_tenant_id=?',[$t]);$cache=['usuarios'=>$u,'enlaces'=>array_filter((new UserLinks($db))->forUsers($t,$u))];}
  $para=[];if($asignado!=='')foreach($cache['enlaces'] as $uid=>$e)if(($e['id']??'')===$asignado)$para[]=(int)$uid;
  if($para)return [$para,false];
  foreach($cache['usuarios'] as $u)if($u['role']==='ADMIN')$para[]=(int)$u['id'];
  return [$para,true];
 }

 /**
  * Lo que hace el cron después de cada pasada: mensajes nuevos de clientes y leads nuevos en cada subcuenta conectada, tareas y limpieza.
  * Mensaje nuevo = conversación con mensajes sin leer cuyo último mensaje es del cliente y llegó después de la última revisión.
  * Le llega a su responsable (ver responsables()).
  */
 public static function generar(DB $db,?array $config=null):array{
  $hechos=0;$leads=0;$tareas=0;
  try{
   foreach($db->all("SELECT tenant_id FROM agora_ghl_connections WHERE status='conectada'") as $c){
    $t=(int)$c['tenant_id'];$clave='notif.mensajes';
    if($config!==null)$leads+=self::leads($db,$config,$t);
    $desde=(int)($db->setting($t,$clave,['ms'=>0])['ms']??0);
    if($desde===0){$db->saveSetting($t,$clave,['ms'=>(int)(microtime(true)*1000)]);continue;} // la primera vez solo marca desde cuándo (no avisa de lo viejo)
    try{$rows=$db->all('SELECT conversation_id,payload FROM conversation_index WHERE connection_id=? AND seen_at>=FROM_UNIXTIME(?) LIMIT 300',[$t,intdiv($desde,1000)-120]);}catch(\PDOException){continue;}
    $max=$desde;$cache=null;
    foreach($rows as $r){
     $p=json_decode((string)$r['payload'],true);if(!is_array($p))continue;
     $ms=is_numeric($p['lastMessageDate']??null)?(int)$p['lastMessageDate']:(int)(strtotime((string)($p['lastMessageDate']??''))*1000);
     if($ms<=$desde||(int)($p['unreadCount']??0)<=0||($p['lastMessageDirection']??'')==='outbound')continue;
     $max=max($max,$ms);
     [$para,$sin]=self::responsables($db,$t,(string)($p['assignedTo']??''),$cache);
     $quien=trim((string)($p['contactName']??$p['fullName']??''))?:'Un cliente';
     $texto=mb_substr(trim((string)($p['lastMessageBody']??'')),0,140);
     foreach($para as $uid){self::crear($db,$uid,$t,'mensaje',($sin?'Sin responsable · ':'').'Nuevo mensaje de '.$quien,$texto,'/bandeja?c='.rawurlencode((string)$r['conversation_id']),'msg:'.$r['conversation_id'].':'.$ms);$hechos++;}
    }
    if($max>$desde)$db->saveSetting($t,$clave,['ms'=>$max]);
   }
  }catch(\Throwable $e){error_log('Agora notificaciones: '.get_class($e));}
  try{$tareas=self::tareasDelDia($db);}catch(\Throwable $e){error_log('Agora notificaciones tareas: '.get_class($e));}
  try{if(random_int(1,30)===1)$db->run('DELETE FROM agora_notifications WHERE created_at<UTC_TIMESTAMP()-INTERVAL 60 DAY');}catch(\Throwable){}
  return ['mensajes'=>$hechos,'leads'=>$leads,'tareas'=>$tareas];
 }

 /**
  * 2.33.0 · Leads nuevos: contactos que entraron a la cuenta desde la última revisión (una consulta por subcuenta y minuto).
  * La primera vez solo marca desde cuándo. Si la cuenta falla, se reintenta en el minuto siguiente sin perder lo que entró.
  */
 public static function leads(DB $db,array $config,int $t):int{
  $clave='notif.leads';$st=$db->setting($t,$clave,['desde'=>'','prox'=>0]);
  if(time()<(int)($st['prox']??0))return 0;
  if(($st['desde']??'')===''){$db->saveSetting($t,$clave,['desde'=>gmdate('Y-m-d\TH:i:s\Z'),'prox'=>time()+55]);return 0;}
  $desde=(string)$st['desde'];
  $lista=\Agora\Core\MotorMobile::contactosNuevos($db,$config,$t,$desde);
  if($lista===null){$db->saveSetting($t,$clave,['desde'=>$desde,'prox'=>time()+55]);return 0;}
  $n=0;$max=strtotime($desde);$cache=null;
  foreach($lista as $c){
   $id=(string)($c['id']??'');$at=strtotime((string)($c['dateAdded']??''));
   if(!preg_match('/^[A-Za-z0-9_-]{1,80}$/D',$id)||!$at||$at<=strtotime($desde))continue;
   $max=max($max,$at);
   if(in_array('agora-acceso-interno',(array)($c['tags']??[]),true)||in_array('agora-documentos',(array)($c['tags']??[]),true))continue; // fichas que crea Ágora (correo de acceso y documentos): no son leads
   [$para,$sin]=self::responsables($db,$t,(string)($c['assignedTo']??''),$cache);
   $nombre=trim((string)($c['contactName']??trim(($c['firstName']??'').' '.($c['lastName']??''))))?:'Contacto sin nombre';
   $dato=trim(implode(' · ',array_filter([(string)($c['source']??''),(string)($c['phone']??''),(string)($c['email']??'')])));
   foreach($para as $uid){self::crear($db,$uid,$t,'lead',($sin?'Sin responsable · ':'').'Nuevo lead: '.$nombre,mb_substr($dato,0,140),'/contactos?c='.rawurlencode($id),'lead:'.$id);$n++;}
  }
  $db->saveSetting($t,$clave,['desde'=>gmdate('Y-m-d\TH:i:s\Z',$max),'prox'=>time()+55]);
  return $n;
 }

 /**
  * 2.33.0 · Tareas (preparado para el módulo nuevo de Tareas, en construcción). Apagado hasta que el módulo salga:
  * se enciende con agora_settings(0,'notif.tareas') = {"activo":true}. Mientras tanto estas funciones no hacen nada.
  *  - tareaAsignada(): cuando alguien le asigna una tarea a otra persona (la llama quien crea o reasigna la tarea).
  *  - tareasDelDia(): desde el cron, una vez por tarea y día: «vence hoy» y «vencida» al responsable.
  */
 public static function tareasActivas(DB $db):bool{try{return (bool)($db->setting(0,'notif.tareas',['activo'=>false])['activo']??false);}catch(\Throwable){return false;}}
 public static function tareaAsignada(DB $db,int $tenant,int $responsable,int $quien,string $nombreQuien,array $tarea):void{
  if($responsable<=0||$responsable===$quien||!self::tareasActivas($db))return;
  $id=(string)($tarea['id']??'');if($id==='')return;
  $vence=(string)($tarea['vence']??'');
  self::crear($db,$responsable,$tenant,'tarea','Nueva tarea para ti: '.mb_substr((string)($tarea['titulo']??'Tarea'),0,120),trim(($nombreQuien!==''?'Te la asignó '.$nombreQuien:'').($vence!==''?' · vence el '.date('d/m',strtotime($vence)):'')),'/tareas','tarea-asig:'.$id.':'.$responsable);
 }
 public static function tareasDelDia(DB $db):int{
  if(!self::tareasActivas($db))return 0;
  $st=$db->setting(0,'notif.tareas.prox',['t'=>0]);if(time()<(int)($st['t']??0))return 0;
  $db->saveSetting(0,'notif.tareas.prox',['t'=>time()+300]);
  $hoy=(new \DateTimeImmutable('now',new \DateTimeZone('America/Caracas')))->format('Y-m-d');$n=0;
  $rows=$db->all("SELECT tenant_id,uid,owner_id,data FROM agora_records WHERE kind='task' AND status<>'hecha' AND owner_id IS NOT NULL LIMIT 5000");
  foreach($rows as $r){
   $d=json_decode((string)$r['data'],true);if(!is_array($d)||($d['estado']??'')==='hecha')continue;
   $v=(string)($d['vence']??'');if(!preg_match('/^\d{4}-\d{2}-\d{2}$/D',$v)||$v>$hoy)continue;
   $titulo=mb_substr((string)($d['titulo']??'Tarea'),0,120);
   if($v===$hoy)self::crear($db,(int)$r['owner_id'],(int)$r['tenant_id'],'tarea','Tarea para hoy: '.$titulo,trim((string)($d['hora']??''))!==''?'A las '.$d['hora']:'','/tareas','tarea-hoy:'.$r['uid'].':'.$hoy);
   else self::crear($db,(int)$r['owner_id'],(int)$r['tenant_id'],'tarea','Tarea vencida: '.$titulo,'Vencía el '.date('d/m',strtotime($v)),'/tareas','tarea-vencida:'.$r['uid']);
   $n++;
  }
  return $n;
 }
}
