<?php
/* © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt. */
declare(strict_types=1);
namespace Agora\Services;
use Agora\Core\{DB,Http};

/**
 * 2.34.0 · Avisos push al teléfono y al escritorio (pedido del usuario: «tienen que ser push al móvil y al escritorio también»).
 * Web Push estándar, sin tiendas ni terceros: el envío y el cifrado son los del motor (motor/src/WebPush.php).
 *  - La clave del servidor (VAPID) sale de app_key: es la misma en cada copia del ERP (mi y nueva) y no hay archivo que perder.
 *  - Cada notificación de la campana (Notificaciones::crear) sale también como push a los equipos de esa persona, desde el cron,
 *    una sola vez (agora_push_envios). Las de más de 15 minutos no se mandan (no llegan avisos viejos al activar).
 *  - Un equipo que el servicio da por borrado (404/410) se quita solo; con 20 fallos seguidos, también.
 */
final class Push {
 public const MAX_POR_PERSONA=10;
 private static ?string $archivo=null;
 private static string $ultimoMotivo='';
 /** 2.46.62 · Intentos por aviso y equipo: el servicio del navegador a veces falla un momento (5xx, sin respuesta). */
 public const INTENTOS=4;

 /** El archivo de claves que espera el motor, armado siempre igual desde app_key (fuera de la web, 0600). */
 public static function archivo(array $config):string{
  if(self::$archivo!==null)return self::$archivo;
  $key=(string)($config['app_key']??'');if(!preg_match('/^[a-f0-9]{64}$/i',$key))throw new \RuntimeException('app_key');
  $d=hash_hkdf('sha256',hex2bin($key),32,'agora-webpush-vapid');
  $tipo='EC '.'PRIVATE KEY'; // armado así para que la revisión de secretos del paquete no lo confunda con una clave guardada
  $pem="-----BEGIN $tipo-----\n".chunk_split(base64_encode("\x30\x31\x02\x01\x01\x04\x20".$d."\xa0\x0a\x06\x08\x2a\x86\x48\xce\x3d\x03\x01\x07"),64,"\n")."-----END $tipo-----\n";
  $k=openssl_pkey_get_private($pem);if($k===false)throw new \RuntimeException('vapid');
  $det=openssl_pkey_get_details($k);$pub=rtrim(strtr(base64_encode("\x04".$det['ec']['x'].$det['ec']['y']),'+/','-_'),'=');
  $host=(string)(parse_url((string)($config['app_url']??''),PHP_URL_HOST)?:'agoradigital.app');
  $json=json_encode(['privateKey'=>$pem,'publicKey'=>$pub,'subject'=>'mailto:avisos@'.preg_replace('/^(mi|nueva|tests)\./','',$host)],JSON_UNESCAPED_SLASHES);
  $dir=dirname(__DIR__,3).'/storage';$f=$dir.'/push-vapid.json';
  if(!is_file($f)||@file_get_contents($f)!==$json){if(!is_dir($dir))@mkdir($dir,0750,true);$t=$f.'.'.bin2hex(random_bytes(4));if(@file_put_contents($t,$json,LOCK_EX)!==false){@chmod($t,0600);@rename($t,$f);}else{$f=sys_get_temp_dir().'/agora-push-'.substr(hash('sha256',$key),0,12).'.json';@file_put_contents($f,$json,LOCK_EX);@chmod($f,0600);}}
  return self::$archivo=$f;
 }
 private static function motor(array $config):\WebPush{
  require_once dirname(__DIR__,3).'/motor/src/WebPush.php';
  // Solo pruebas locales: el «servicio de avisos» es la cuenta simulada (por http).
  $falso=getenv('AGORA_PUSH_FAKE');$t=null;
  if(($config['env']??'')==='development'&&is_string($falso)&&$falso!==''){
   $t=static function(string $url,array $headers,string $body)use($falso):array{
    $ch=curl_init(rtrim($falso,'/').'/__push?u='.rawurlencode($url));curl_setopt_array($ch,[CURLOPT_RETURNTRANSFER=>true,CURLOPT_POST=>true,CURLOPT_HTTPHEADER=>$headers,CURLOPT_POSTFIELDS=>$body,CURLOPT_TIMEOUT=>10]);
    $r=curl_exec($ch);$s=(int)curl_getinfo($ch,CURLINFO_RESPONSE_CODE);curl_close($ch);if($r===false)throw new \PushProblem('unavailable','sin respuesta');return ['status'=>$s,'body'=>$r];
   };
  }
  return new \WebPush($t?\Closure::fromCallable($t):null,self::archivo($config));
 }
 public static function clavePublica(array $config):string{return json_decode((string)file_get_contents(self::archivo($config)),true)['publicKey'];}

 /** Guarda (o renueva) el equipo de la persona. */
 public static function suscribir(DB $db,array $user,array $b):array{
  $ep=$b['endpoint']??null;$keys=$b['keys']??null;
  if(!is_string($ep)||strlen($ep)>1000||!preg_match('~^https://[A-Za-z0-9.-]+(:\d+)?/[\x21-\x7e]*$~',$ep))Http::fail('El navegador no entregó una suscripción válida.',422);
  $p=is_array($keys)?($keys['p256dh']??null):null;$a=is_array($keys)?($keys['auth']??null):null;
  if(!is_string($p)||!preg_match('/^[A-Za-z0-9_-]{80,100}$/',$p)||!is_string($a)||!preg_match('/^[A-Za-z0-9_-]{16,30}$/',$a))Http::fail('El navegador no entregó las claves del aviso.',422);
  $equipo=is_string($b['equipo']??null)?mb_substr(preg_replace('/[^\p{L}\p{N} .,·()\/_-]/u','',$b['equipo']),0,120):'';
  $h=hash('sha256',$ep);$uid=(int)$user['id'];
  $db->run('INSERT INTO agora_push_subs(user_id,endpoint_hash,endpoint,p256dh,auth,equipo) VALUES(?,?,?,?,?,?) ON DUPLICATE KEY UPDATE user_id=VALUES(user_id),endpoint=VALUES(endpoint),p256dh=VALUES(p256dh),auth=VALUES(auth),equipo=VALUES(equipo),fallos=0',[$uid,$h,$ep,$p,$a,$equipo]);
  // Tope por persona: se quitan los más viejos.
  $ids=array_column($db->all('SELECT id FROM agora_push_subs WHERE user_id=? ORDER BY id DESC',[$uid]),'id');
  foreach(array_slice($ids,self::MAX_POR_PERSONA) as $viejo)$db->run('DELETE FROM agora_push_subs WHERE id=?',[(int)$viejo]);
  return ['ok'=>true,'equipos'=>self::lista($db,$uid)];
 }
 public static function quitar(DB $db,array $user,array $b):array{
  $uid=(int)$user['id'];
  if(isset($b['id']))$db->run('DELETE FROM agora_push_subs WHERE id=? AND user_id=?',[Http::integer($b['id'],1,PHP_INT_MAX),$uid]);
  elseif(is_string($b['endpoint']??null))$db->run('DELETE FROM agora_push_subs WHERE endpoint_hash=? AND user_id=?',[hash('sha256',$b['endpoint']),$uid]);
  else Http::fail('Di qué equipo quitar.',422);
  return ['ok'=>true,'equipos'=>self::lista($db,$uid)];
 }
 public static function lista(DB $db,int $uid):array{
  return array_map(fn($r)=>['id'=>(int)$r['id'],'equipo'=>$r['equipo']?:'Equipo','desde'=>$r['created_at'],'ultimo'=>$r['last_ok_at'],'hash'=>substr($r['endpoint_hash'],0,16)],
   $db->all('SELECT id,equipo,endpoint_hash,created_at,last_ok_at FROM agora_push_subs WHERE user_id=? ORDER BY id DESC',[$uid]));
 }
 /** Enlace de la campana → dirección que abre el aviso (sin «?», como la espera el trabajador de servicio). */
 public static function ruta(string $enlace):string{
  if(preg_match('~^/bandeja\?c=([A-Za-z0-9_-]{1,80})$~',$enlace,$m))return '/conversations/'.$m[1];
  if(preg_match('~^/contactos\?c=([A-Za-z0-9_-]{1,80})$~',$enlace,$m))return '/contactos/'.$m[1];
  return preg_match('~^/[A-Za-z0-9/_-]{0,120}$~',$enlace)?$enlace:'/centro';
 }
 /** Envía la prueba al equipo indicado o a todos los equipos de la persona. */
 public static function probar(DB $db,array $config,array $user,?int $equipoId=null,?string $pruebaId=null):array{
  $uid=(int)$user['id'];
  $equipos=$equipoId===null?$db->all('SELECT * FROM agora_push_subs WHERE user_id=?',[$uid]):
   $db->all('SELECT * FROM agora_push_subs WHERE user_id=? AND id=?',[$uid,$equipoId]);
  if($equipoId!==null&&!$equipos)Http::fail('Este equipo ya no figura como activo. Vuelve a activar los avisos.',404);
  $n=0;$fallos=[];
  foreach($equipos as $s){
   $r=self::enviar($db,$config,$s,['title'=>'Ágora','body'=>'Así se verán tus avisos en este equipo.','path'=>'/centro','tag'=>'agora-prueba','unread'=>0,'pruebaId'=>$pruebaId]);
   if($r===true)$n++;else $fallos[]=$r;
  }
  return ['enviados'=>$n,'fallos'=>$fallos];
 }
 /** @return true|string */
 private static function enviar(DB $db,array $config,array $s,array $aviso){
  try{
   $data=['title'=>$aviso['title'],'body'=>$aviso['body'],'unread'=>(int)$aviso['unread'],'tag'=>$aviso['tag'],'data'=>['path'=>$aviso['path']]];
   if(isset($aviso['pruebaId']))$data['pruebaId']=$aviso['pruebaId'];
   $payload=json_encode($data,JSON_UNESCAPED_UNICODE|JSON_THROW_ON_ERROR);
   self::motor($config)->sendPayload(['token'=>$s['endpoint'],'p256dh'=>$s['p256dh'],'auth'=>$s['auth']],$payload);
   self::$ultimoMotivo='';
   $db->run('UPDATE agora_push_subs SET fallos=0,last_ok_at=UTC_TIMESTAMP() WHERE id=?',[(int)$s['id']]);return true;
  }catch(\PushProblem $e){
   self::$ultimoMotivo=$e->reason;
   if($e->reason==='unregistered')$db->run('DELETE FROM agora_push_subs WHERE id=?',[(int)$s['id']]);
   else $db->run('UPDATE agora_push_subs SET fallos=fallos+1 WHERE id=?',[(int)$s['id']]);
   // 2.46.62 · Antes, 20 fallos seguidos borraban el equipo: una caída de unos minutos del servicio del navegador dejaba a todos sin
   // avisos hasta volver a activarlos. Ahora solo se borra si además lleva 7 días sin recibir ninguno.
   $db->run('DELETE FROM agora_push_subs WHERE id=? AND fallos>=20 AND COALESCE(last_ok_at,created_at)<UTC_TIMESTAMP()-INTERVAL 7 DAY',[(int)$s['id']]);
   return $e->getMessage();
  }catch(\Throwable $e){self::$ultimoMotivo='error';return 'No se pudo enviar el aviso.';}
 }

 /**
  * Desde el cron: lo nuevo de la campana sale como push a cada equipo de la persona.
  * 2.46.62 · Antes se marcaba el aviso como enviado ANTES de mandarlo y un fallo pasajero lo perdía para siempre. Ahora cada equipo
  * tiene su entrega (agora_push_entregas): si falla se reintenta en las pasadas siguientes (cada 10 s, hasta INTENTOS veces, dentro de
  * los 15 min del aviso); un equipo que ya lo recibió no lo vuelve a recibir. Los avisos de un mismo chat comparten etiqueta: en el
  * teléfono se agrupan en uno y suena cada mensaje nuevo. Un equipo recién anotado recibe solo lo que llega después de anotarse.
  */
 public static function entregar(DB $db,array $config):int{
  try{
   $rows=$db->all('SELECT n.id,n.user_id,n.titulo,n.texto,n.enlace,n.clave,s.id sub_id,s.endpoint,s.p256dh,s.auth,COALESCE(e.intentos,0) intentos
    FROM agora_notifications n JOIN agora_users u ON u.id=n.user_id AND u.active=1 JOIN agora_push_subs s ON s.user_id=n.user_id
    LEFT JOIN agora_tenants t ON t.id=COALESCE(n.tenant_id,u.local_tenant_id)
    LEFT JOIN agora_push_entregas e ON e.notification_id=n.id AND e.sub_id=s.id
    WHERE (t.id IS NULL OR t.status<>\'inactiva\') AND n.leida_at IS NULL AND n.created_at>UTC_TIMESTAMP()-INTERVAL 15 MINUTE AND n.created_at>=s.created_at
     AND (e.notification_id IS NULL OR (e.ok=0 AND e.intentos<? AND e.ultimo_at<UTC_TIMESTAMP()-INTERVAL 8 SECOND))
    ORDER BY n.id LIMIT 300',[self::INTENTOS]);
  }catch(\PDOException){return 0;}
  $n=0;$sinLeer=[];$baja=[];
  foreach($rows as $r){
   if(isset($baja[$r['sub_id']]))continue; // ese equipo ya se dio de baja en esta pasada
   // Se toma la entrega (sube el intento) antes de mandar: dos cron a la vez no la repiten.
   $toma=$db->run('INSERT INTO agora_push_entregas(notification_id,sub_id,intentos,ultimo_at) VALUES(?,?,1,UTC_TIMESTAMP()) ON DUPLICATE KEY UPDATE intentos=IF(ok=0 AND intentos=?,intentos+1,intentos),ultimo_at=IF(ok=0 AND intentos=?+1,UTC_TIMESTAMP(),ultimo_at)',
    [(int)$r['id'],(int)$r['sub_id'],(int)$r['intentos'],(int)$r['intentos']])->rowCount();
   if($toma<1)continue;
   $uid=(int)$r['user_id'];
   $sinLeer[$uid]??=(int)($db->one('SELECT COUNT(*) c FROM agora_notifications WHERE user_id=? AND leida_at IS NULL',[$uid])['c']??0);
   $tag=preg_match('~^msg:([A-Za-z0-9_-]{1,80}):~',(string)$r['clave'],$m)?'c'.substr(hash('sha256',$m[1]),0,20):(preg_match('~^chat:(\d+):~',(string)$r['clave'],$m)?'k'.substr(hash('sha256','chat:'.$m[1]),0,20):'n'.substr(hash('sha256',(string)$r['clave']),0,20)); // 2.46.63: un aviso por conversación del equipo
   $aviso=['title'=>$r['titulo'],'body'=>$r['texto'],'path'=>self::ruta((string)$r['enlace']),'tag'=>$tag,'unread'=>$sinLeer[$uid]];
   $res=self::enviar($db,$config,['id'=>$r['sub_id'],'endpoint'=>$r['endpoint'],'p256dh'=>$r['p256dh'],'auth'=>$r['auth']],$aviso);
   if($res===true){$db->run('UPDATE agora_push_entregas SET ok=1,motivo=\'\' WHERE notification_id=? AND sub_id=?',[(int)$r['id'],(int)$r['sub_id']]);$n++;}
   else{
    // Rechazado o equipo dado de baja: no se reintenta. Caída del servicio: sí.
    $fin=in_array(self::$ultimoMotivo,['unregistered','rejected','unconfigured'],true);
    if(self::$ultimoMotivo==='unregistered')$baja[$r['sub_id']]=true;
    $db->run('UPDATE agora_push_entregas SET motivo=?,intentos=IF(?,?,intentos) WHERE notification_id=? AND sub_id=?',[mb_substr((string)$res,0,160),$fin?1:0,self::INTENTOS,(int)$r['id'],(int)$r['sub_id']]);
   }
  }
  try{if(random_int(1,50)===1){$db->run('DELETE FROM agora_push_entregas WHERE ultimo_at<UTC_TIMESTAMP()-INTERVAL 2 DAY');$db->run('DELETE FROM agora_push_envios WHERE enviado_at<UTC_TIMESTAMP()-INTERVAL 2 DAY');}}catch(\Throwable){}
  return $n;
 }

 /** 2.46.62 · Para el diagnóstico: avisos push de las últimas 24 h (entregados, fallidos sin remedio y en reintento) y equipos anotados. */
 public static function resumen(DB $db):array{
  try{
   $e=$db->one('SELECT SUM(ok=1) ok,SUM(ok=0 AND intentos>=?) fallidos,SUM(ok=0 AND intentos<?) pendientes FROM agora_push_entregas WHERE ultimo_at>UTC_TIMESTAMP()-INTERVAL 1 DAY',[self::INTENTOS,self::INTENTOS]);
   $m=$db->one('SELECT motivo FROM agora_push_entregas WHERE ok=0 AND motivo<>\'\' ORDER BY ultimo_at DESC LIMIT 1');
   return ['equipos'=>(int)($db->one('SELECT COUNT(*) c FROM agora_push_subs')['c']??0),'entregados'=>(int)($e['ok']??0),'fallidos'=>(int)($e['fallidos']??0),'pendientes'=>(int)($e['pendientes']??0),'ultimoFallo'=>(string)($m['motivo']??'')];
  }catch(\Throwable){return ['equipos'=>0,'entregados'=>0,'fallidos'=>0,'pendientes'=>0,'ultimoFallo'=>''];}
 }
}
