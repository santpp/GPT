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
 public static function crear(DB $db,int $userId,?int $tenant,string $tipo,string $titulo,string $texto='',string $enlace='',string $clave=''):bool{
  try{
   if($tenant!==null&&Suspension::suspendida($db,$tenant))return false; // 2.50.7 · suspendida: no se avisa nada
   return $db->run('INSERT IGNORE INTO agora_notifications(user_id,tenant_id,tipo,titulo,texto,enlace,clave) VALUES(?,?,?,?,?,?,?)',
    [$userId,$tenant,mb_substr($tipo,0,30),mb_substr($titulo,0,160),mb_substr($texto,0,300),mb_substr($enlace,0,200),mb_substr($clave!==''?$clave:$tipo.':'.bin2hex(random_bytes(6)),0,120)])->rowCount()===1;
  }catch(\Throwable $e){error_log('Agora notificacion no guardada: '.get_class($e));return false;} // 2.46.62 · antes se perdía en silencio
 }
 /** A todas las personas activas con esos roles (de la subcuenta, o los dueños si $tenant es null). */
 public static function aRoles(DB $db,?int $tenant,array $roles,string $tipo,string $titulo,string $texto='',string $enlace='',string $clave=''):void{
  if(!$roles)return;$ph=implode(',',array_fill(0,count($roles),'?'));
  try{
   $u=$tenant===null?$db->all("SELECT id FROM agora_users WHERE active=1 AND role IN ($ph)",$roles)
    :$db->all("SELECT id FROM agora_users WHERE active=1 AND role IN ($ph) AND local_tenant_id=?",array_merge($roles,[$tenant]));
   foreach($u as $r)self::crear($db,(int)$r['id'],$tenant,$tipo,$titulo,$texto,$enlace,$clave);
  }catch(\Throwable $e){error_log('Agora notificacion a roles no guardada: '.get_class($e));} // 2.50.4 · antes se perdía en silencio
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
  if(!$para)foreach($cache['usuarios'] as $u)if($u['role']==='SUPERVISOR')$para[]=(int)$u['id']; // 2.46.62 · subcuenta sin administración: a supervisión, para que no se pierda
  return [$para,true];
 }

 /**
  * Lo que hace el cron después de cada pasada: mensajes nuevos de clientes y leads nuevos en cada subcuenta conectada, tareas y limpieza.
  * Le llega a su responsable (ver responsables()).
  *
  * 2.46.62 · «A veces no salen» (usuario, 14 dic). Antes se comparaba con una sola marca por subcuenta (la fecha del último mensaje avisado)
  * y solo si el último mensaje era del cliente. Se perdían: (1) el mensaje al que una automatización contestaba antes de la revisión,
  * (2) los que la cuenta listaba tarde con una fecha anterior a otro ya avisado, (3) los de una conversación reasignada (avisaba al
  * responsable anterior) y (4) todas las subcuentas siguientes si una fallaba. Ahora cada conversación lleva su estado
  * (agora_notif_conversaciones): hay mensaje nuevo del cliente cuando sube el contador de no leídos, o cuando llega otro con el mismo
  * contador y el último es del cliente. El aviso va al responsable del contacto. Cada subcuenta se revisa por separado.
  */
 public static function generar(DB $db,?array $config=null):array{
  $hechos=0;$leads=0;$tareas=0;
  try{$subcuentas=$db->all("SELECT c.tenant_id FROM agora_ghl_connections c JOIN agora_tenants t ON t.id=c.tenant_id AND t.status<>'inactiva' WHERE c.status='conectada'");}catch(\Throwable $e){error_log('Agora notificaciones: '.get_class($e));$subcuentas=[];}
  foreach($subcuentas as $c){
   $t=(int)$c['tenant_id'];
   if($config!==null){try{$leads+=self::leads($db,$config,$t);}catch(\Throwable $e){error_log('Agora notificaciones leads: '.get_class($e));}}
   try{$hechos+=self::mensajes($db,$config,$t);}catch(\Throwable $e){error_log('Agora notificaciones mensajes: '.get_class($e));}
  }
  try{\Agora\Controllers\Agenda::recordatorios($db);}catch(\Throwable $e){error_log('Agora agenda recordatorios: '.get_class($e));} // 2.48.0
  try{$tareas=self::tareasDelDia($db);}catch(\Throwable $e){error_log('Agora notificaciones tareas: '.get_class($e));}
  try{if(random_int(1,30)===1){$db->run('DELETE FROM agora_notifications WHERE created_at<UTC_TIMESTAMP()-INTERVAL 60 DAY');$db->run('DELETE FROM agora_notif_conversaciones WHERE updated_at<UTC_TIMESTAMP()-INTERVAL 30 DAY');}}catch(\Throwable){}
  return ['mensajes'=>$hechos,'leads'=>$leads,'tareas'=>$tareas];
 }

 /** 2.46.62 · Mensajes nuevos de clientes de una subcuenta (ver generar()). */
 public static function mensajes(DB $db,?array $config,int $t):int{
  $st=$db->setting($t,'notif.mensajes',['ms'=>0]);$inicio=(int)($st['ms']??0);$ahora=(int)(microtime(true)*1000);
  if($inicio===0){$db->saveSetting($t,'notif.mensajes',['ms'=>$ahora,'revisado'=>time()]);return 0;} // la primera vez solo marca desde cuándo (no avisa de lo viejo)
  $revisado=(int)($st['revisado']??0);if($revisado<=0)$revisado=time()-300;
  // Lo que la pasada de la Bandeja cambió desde la última revisión (con 2 min de margen); lo más reciente primero.
  try{$rows=$db->all('SELECT conversation_id,payload FROM conversation_index WHERE connection_id=? AND content_changed_at>=FROM_UNIXTIME(?) ORDER BY content_changed_at DESC LIMIT 500',[$t,$revisado-120]);}catch(\PDOException){return 0;}
  // 2.50.4 · La marca se guarda al terminar: si la pasada fallaba a mitad, lo que faltaba por revisar ya no se avisaba (la clave evita repetir).
  $marca=time();
  if(!$rows){$db->saveSetting($t,'notif.mensajes',['ms'=>$inicio,'revisado'=>$marca]);return 0;}
  $ids=array_column($rows,'conversation_id');$ph=implode(',',array_fill(0,count($ids),'?'));
  $antes=[];foreach($db->all("SELECT conversation_id,unread,ultimo_ms FROM agora_notif_conversaciones WHERE tenant_id=? AND conversation_id IN ($ph)",array_merge([$t],$ids)) as $r)$antes[$r['conversation_id']]=$r;
  $n=0;$cache=null;$lecturas=5; // lecturas de ficha a la cuenta por pasada (cuidan la cuota)
  foreach($rows as $r){
   $p=json_decode((string)$r['payload'],true);if(!is_array($p))continue;
   $cid=(string)$r['conversation_id'];
   $ms=is_numeric($p['lastMessageDate']??null)?(int)$p['lastMessageDate']:(int)(strtotime((string)($p['lastMessageDate']??''))*1000);
   $sin=max(0,(int)($p['unreadCount']??0));$entrante=($p['lastMessageDirection']??'')!=='outbound';
   $prev=$antes[$cid]??null;
   $db->run('INSERT INTO agora_notif_conversaciones(tenant_id,conversation_id,unread,ultimo_ms) VALUES(?,?,?,?) ON DUPLICATE KEY UPDATE unread=VALUES(unread),ultimo_ms=GREATEST(ultimo_ms,VALUES(ultimo_ms))',[$t,mb_substr($cid,0,80),$sin,$ms]);
   if($sin<=0||$ms<=$inicio)continue;
   if($prev===null)$nuevo=$ms>$ahora-1800000;                       // conversación que no se había visto: solo si el mensaje es reciente
   else $nuevo=$sin>(int)$prev['unread']||($entrante&&$ms>(int)$prev['ultimo_ms']);
   if(!$nuevo)continue;
   $asignado=(string)($p['assignedTo']??'');
   if($config!==null&&is_string($p['contactId']??null)){$dueno=\Agora\Core\MotorMobile::responsableContacto($db,$config,$t,$p['contactId'],$lecturas);if($dueno!==null)$asignado=$dueno;}
   [$para,$sinResp]=self::responsables($db,$t,$asignado,$cache);
   $quien=trim((string)($p['contactName']??$p['fullName']??''))?:'Un cliente';
   $texto=$entrante?mb_substr(trim((string)($p['lastMessageBody']??'')),0,140):'Escribió un mensaje nuevo.';
   foreach($para as $uid)if(self::crear($db,$uid,$t,'mensaje',($sinResp?'Sin responsable · ':'').'Nuevo mensaje de '.$quien,$texto,'/bandeja?c='.rawurlencode($cid),'msg:'.$cid.':'.$ms))$n++;
  }
  $db->saveSetting($t,'notif.mensajes',['ms'=>$inicio,'revisado'=>$marca]);
  return $n;
 }

 /**
  * 2.33.0 · Leads nuevos: contactos que entraron a la cuenta desde la última revisión (una consulta por subcuenta y minuto).
  * La primera vez solo marca desde cuándo. Si la cuenta falla, se reintenta en el minuto siguiente sin perder lo que entró.
  */
 /**
  * 2.50.5 · Leads nuevos (pedido del usuario, 22 dic): el aviso le llega apenas entra a QUIEN SE LE ASIGNÓ, y si entran muchos a la vez,
  * un solo aviso resumen.
  *  - Una búsqueda por subcuenta en cada pasada del cron (cada ~10 s; antes cada 55 s). Son ~8.600 consultas al día por subcuenta, muy por
  *    debajo del límite diario de la cuenta, y GhlGateway respeta el de ráfaga.
  *  - La búsqueda trae los contactos de los últimos 10 min con su responsable ACTUAL: un lead que una automatización asigna segundos
  *    después de entrar se ve en la pasada siguiente sin gastar otra consulta.
  *  - Sin responsable: se esperan ESPERA_SIN segundos (dos pasadas; el usuario pidió avisar cuanto antes) por si una automatización lo asigna; si sigue sin nadie, va a administración «Sin responsable». Si lo
  *    asignan después (dentro de la ventana), también le llega a quien lo recibió.
  *  - Más de RESUMEN leads para una misma persona en una pasada → un aviso «Entraron N leads nuevos». Página llena (hay más de los que
  *    trae una consulta) → administración recibe además el total («Entraron N leads nuevos en pocos minutos»; antes P-2504).
  *  - vistos (contacto|persona → hora) evita repetir lo ya avisado en un resumen; la clave lead:<id> evita repetir el aviso suelto.
  */
 public const LEADS_CADA=10,ESPERA_SIN=20,RESUMEN=3;
 public static function leads(DB $db,array $config,int $t):int{
  $clave='notif.leads';$st=$db->setting($t,$clave,['desde'=>'','prox'=>0]);
  if(time()<(int)($st['prox']??0))return 0;
  if(($st['desde']??'')===''){$g=gmdate('Y-m-d\TH:i:s\Z');$db->saveSetting($t,$clave,['desde'=>$g,'inicio'=>$g,'prox'=>time()+self::LEADS_CADA,'vistos'=>[]]);return 0;}
  $desde=(string)$st['desde'];$inicio=(string)($st['inicio']??$desde);$ahora=time();
  $vistos=array_filter((array)($st['vistos']??[]),fn($h)=>is_int($h)&&$h>$ahora-1500);
  $guardar=function(string $d)use($db,$t,$clave,$inicio,&$vistos){if(count($vistos)>800)$vistos=array_slice($vistos,-800,null,true);$db->saveSetting($t,$clave,['desde'=>$d,'inicio'=>$inicio,'prox'=>time()+self::LEADS_CADA,'vistos'=>$vistos]);};
  // 2.46.62 · La búsqueda de la cuenta muestra un contacto nuevo con retraso: se pide con 10 min de margen.
  $r=\Agora\Core\MotorMobile::contactosNuevos($db,$config,$t,gmdate('Y-m-d\\TH:i:s\\Z',max(strtotime($inicio),strtotime($desde)-600)),true);
  if($r===null){$guardar($desde);return 0;}
  $lista=$r['contactos'];$n=0;$max=strtotime($desde);$cache=null;$porPersona=[];
  foreach($lista as $c){
   $id=(string)($c['id']??'');$at=strtotime((string)($c['dateAdded']??''));
   if(!preg_match('/^[A-Za-z0-9_-]{1,80}$/D',$id)||!$at||$at<=strtotime($inicio))continue;
   $max=max($max,$at);
   if(in_array('agora-acceso-interno',(array)($c['tags']??[]),true)||in_array('agora-documentos',(array)($c['tags']??[]),true))continue; // fichas que crea Ágora (correo de acceso y documentos): no son leads
   $asignado=(string)($c['assignedTo']??'');
   if($asignado===''&&$ahora-$at<self::ESPERA_SIN)continue; // todavía puede asignarlo una automatización
   [$para,$sin]=self::responsables($db,$t,$asignado,$cache);
   $nombre=trim((string)($c['contactName']??trim(($c['firstName']??'').' '.($c['lastName']??''))))?:'Contacto sin nombre';
   $dato=trim(implode(' · ',array_filter([(string)($c['source']??''),(string)($c['phone']??''),(string)($c['email']??'')])));
   foreach($para as $uid){
    if(isset($vistos[$id.'|'.$uid]))continue;
    if($db->one('SELECT 1 FROM agora_notifications WHERE user_id=? AND clave=?',[$uid,'lead:'.$id]))continue;
    $porPersona[$uid][]=['id'=>$id,'nombre'=>$nombre,'dato'=>$dato,'sin'=>$sin];
   }
  }
  foreach($porPersona as $uid=>$ls){
   if(count($ls)<=self::RESUMEN){
    foreach($ls as $l)if(self::crear($db,$uid,$t,'lead',($l['sin']?'Sin responsable · ':'').'Nuevo lead: '.$l['nombre'],mb_substr($l['dato'],0,140),'/contactos?c='.rawurlencode($l['id']),'lead:'.$l['id']))$n++;
    continue;
   }
   $nombres=array_column(array_slice($ls,0,3),'nombre');$resto=count($ls)-3;
   $sin=!array_filter($ls,fn($l)=>!$l['sin']);
   if(self::crear($db,$uid,$t,'lead',($sin?'Sin responsable · ':'').'Entraron '.count($ls).' leads nuevos',mb_substr(implode(', ',$nombres).($resto>0?' y '.$resto.' más':''),0,140),'/contactos','leads:'.$t.':'.$uid.':'.$ahora))$n++;
   foreach($ls as $l)$vistos[$l['id'].'|'.$uid]=$ahora;
  }
  // Página llena: hay más leads de los que trae una consulta. Administración recibe el total (uno cada 10 min como máximo).
  $total=(int)($r['total']??0);
  if($total>count($lista)&&count($lista)>0){
   $adm=$db->all("SELECT id FROM agora_users WHERE active=1 AND local_tenant_id=? AND role='ADMIN'",[$t])?:$db->all("SELECT id FROM agora_users WHERE active=1 AND local_tenant_id=? AND role='SUPERVISOR'",[$t]);
   foreach($adm as $u)if(self::crear($db,(int)$u['id'],$t,'lead','Entraron '.$total.' leads nuevos en pocos minutos','Revísalos en Contactos.','/contactos','leads-lote:'.$t.':'.intdiv($ahora,600)))$n++;
  }
  $guardar(gmdate('Y-m-d\TH:i:s\Z',$max));
  return $n;
 }

 /**
  * 2.33.0 · Tareas. Encendidas para todos desde 2.50.23 (pedido del usuario).
  *  - tareaAsignada(): cuando alguien le asigna una tarea a otra persona (la llama quien crea o reasigna la tarea).
  *  - tareasDelDia(): desde el cron, una vez por tarea y día: «vence hoy» y «vencida» al responsable.
  */
 /** 2.50.23 · Encendidos para todos (pedido del usuario). Se apagan con agora_settings(0,'notif.tareas') = {"activo":false}; «desde» = hora de Caracas. */
 private static function ajusteTareas(DB $db):array{try{$a=(array)$db->setting(0,'notif.tareas',[]);}catch(\Throwable){return ['activo'=>false,'desde'=>0];}return ['activo'=>(bool)($a['activo']??true),'desde'=>(int)($a['desde']??self::HORA_TAREAS)];}
 /** Los avisos del día no salen de madrugada: también suenan en el teléfono. */
 public const HORA_TAREAS=7;
 public static function tareasActivas(DB $db):bool{return self::ajusteTareas($db)['activo'];}
 /** Solo a personas activas de esa subcuenta que pueden abrir Tareas (módulo encendido y permiso de ver). */
 private static function veTareas(DB $db,int $t,int $uid):bool{
  $u=$db->one('SELECT id,role,local_tenant_id FROM agora_users WHERE id=? AND active=1',[$uid]);if(!$u)return false;
  if(in_array($u['role'],['MASTER','SUPERADMIN'],true))return true;
  return (int)$u['local_tenant_id']===$t&&(\Agora\Security\Modulos::de($db,$u,$t)['tareas']['ver']??false)===true;
 }
 public static function tareaAsignada(DB $db,int $tenant,int $responsable,int $quien,string $nombreQuien,array $tarea):void{
  if($responsable<=0||$responsable===$quien||!self::tareasActivas($db)||!self::veTareas($db,$tenant,$responsable))return;
  $id=(string)($tarea['id']??'');if($id==='')return;
  $vence=(string)($tarea['vence']??'');
  self::crear($db,$responsable,$tenant,'tarea','Nueva tarea para ti: '.mb_substr((string)($tarea['titulo']??'Tarea'),0,120),trim(($nombreQuien!==''?'Te la asignó '.$nombreQuien:'').($vence!==''?' · vence el '.date('d/m',strtotime($vence)):'')),'/tareas','tarea-asig:'.$id.':'.$responsable);
 }
/**
  * 2.50.22 · Más de RESUMEN_TAREAS tareas nuevas para la misma persona en una pasada → un solo aviso («Tienes 12 tareas vencidas»): antes salía
  * uno por tarea y en la campana tapaban los leads. notif.tareas.vistas (uid → «v» vencida o el día que tocaba, y a quién) evita repetir lo que ya
  * salió en un resumen; lo avisado antes de esta versión se reconoce por su clave.
  */
 public const RESUMEN_TAREAS=3;
 public static function tareasDelDia(DB $db,?\DateTimeImmutable $ahora=null):int{
  $aj=self::ajusteTareas($db);if(!$aj['activo'])return 0;
  $ahora=($ahora??new \DateTimeImmutable('now'))->setTimezone(new \DateTimeZone('America/Caracas'));if((int)$ahora->format('G')<$aj['desde'])return 0;
  $st=$db->setting(0,'notif.tareas.prox',['t'=>0]);if(time()<(int)($st['t']??0))return 0;
  $db->saveSetting(0,'notif.tareas.prox',['t'=>time()+300]);
  $hoy=$ahora->format('Y-m-d');$n=0;$porCuenta=[];$ve=[];
  $rows=$db->all("SELECT tenant_id,uid,owner_id,data FROM agora_records WHERE kind='task' AND status<>'hecha' AND owner_id IS NOT NULL LIMIT 5000");
  foreach($rows as $r){
   $d=json_decode((string)$r['data'],true);if(!is_array($d)||($d['estado']??'')==='hecha')continue;
   $v=(string)($d['vence']??'');if(!preg_match('/^\d{4}-\d{2}-\d{2}$/D',$v)||$v>$hoy)continue;
   $kv=$r['tenant_id'].'|'.$r['owner_id'];if(!($ve[$kv]??=self::veTareas($db,(int)$r['tenant_id'],(int)$r['owner_id'])))continue;
   $porCuenta[(int)$r['tenant_id']][]=['uid'=>(string)$r['uid'],'quien'=>(int)$r['owner_id'],'vence'=>$v,'titulo'=>mb_substr((string)($d['titulo']??'Tarea'),0,120),'hora'=>trim((string)($d['hora']??''))];
   $n++;
  }
  foreach($porCuenta as $t=>$tareas){
   $claves=array_flip(array_column($db->all("SELECT CONCAT(user_id,'|',clave) clave FROM agora_notifications WHERE tenant_id=? AND tipo='tarea' AND (clave LIKE 'tarea-vencida:%' OR clave LIKE ?)",[$t,'tarea-hoy:%:'.$hoy]),'clave'));
   $antes=(array)$db->setting($t,'notif.tareas.vistas',[]);$vistas=[];$grupos=[];
   foreach($tareas as $x){
    $marca=$x['vence']===$hoy?$hoy:'v';$clave=$marca==='v'?'tarea-vencida:'.$x['uid']:'tarea-hoy:'.$x['uid'].':'.$hoy;
    if(($antes[$x['uid']]??'')===$marca.':'.$x['quien']||isset($claves[$x['quien'].'|'.$clave])){$vistas[$x['uid']]=$marca.':'.$x['quien'];continue;}
    $grupos[$x['quien'].'|'.$marca][]=$x+['clave'=>$clave,'marca'=>$marca];
   }
   // Guardado ahora o ya guardado antes con esa clave: en los dos casos la persona ya lo tiene.
   $avisar=fn(int $u,string $ti,string $tx,string $c)=>self::crear($db,$u,$t,'tarea',$ti,$tx,'/tareas',$c)||$db->one('SELECT id FROM agora_notifications WHERE user_id=? AND clave=?',[$u,$c]);
   foreach($grupos as $g){
    $venc=$g[0]['marca']==='v';$quien=$g[0]['quien'];
    if(count($g)>self::RESUMEN_TAREAS){
     usort($g,fn($a,$b)=>strcmp($b['vence'],$a['vence']));$c=count($g);
     $texto=implode(' · ',array_map(fn($x)=>mb_substr($x['titulo'],0,60),array_slice($g,0,3))).' y '.($c-3).' más';
     if($avisar($quien,'Tienes '.$c.' tareas '.($venc?'vencidas':'para hoy'),$texto,'tareas-resumen:'.md5($quien.'|'.implode(',',array_column($g,'clave')))))foreach($g as $x)$vistas[$x['uid']]=$x['marca'].':'.$quien;
    }else foreach($g as $x){
     $ok=$venc?$avisar($quien,'Tarea vencida: '.$x['titulo'],'Vencía el '.date('d/m',strtotime($x['vence'])),$x['clave'])
      :$avisar($quien,'Tarea para hoy: '.$x['titulo'],$x['hora']!==''?'A las '.$x['hora']:'',$x['clave']);
     if($ok)$vistas[$x['uid']]=$x['marca'].':'.$quien;
    }
   }
   if($vistas!=$antes)$db->saveSetting($t,'notif.tareas.vistas',$vistas); // solo las pendientes de hoy: no crece
  }
  return $n;
 }
}
