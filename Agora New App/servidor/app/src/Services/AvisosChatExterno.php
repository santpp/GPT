<?php
/* © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt. */
declare(strict_types=1);
namespace Agora\Services;
use Agora\Core\{DB,MotorMobile};

final class AvisosChatExterno {
 public const TITULO='Atención · Atenea';
 public const TEXTO='Atenea detecta que existen mensajes en esta conversación enviados por el equipo fuera de la app. Ágora no se hace responsable de la comunicación fuera de la misma ni sobre aquello que no se relacione en la bitácora.';

 /** Once per conversation, independent of the notification inbox retention. */
 public static function detectar(DB $db,int $tenant,string $conversation,bool $confirmado):bool{
  if(!$confirmado)return (bool)$db->one('SELECT 1 FROM agora_external_chat_alerts WHERE tenant_id=? AND conversation_id=?',[$tenant,$conversation]);
  $db->transaction(function()use($db,$tenant,$conversation):void{
   $admins=$db->all("SELECT id,email FROM agora_users WHERE active=1 AND role='ADMIN' AND local_tenant_id=?",[$tenant]);
   if(!$admins)return;
   $insert=$db->sqlite()
    ?'INSERT INTO agora_external_chat_alerts(tenant_id,conversation_id) VALUES(?,?) ON CONFLICT(tenant_id,conversation_id) DO NOTHING'
    :'INSERT IGNORE INTO agora_external_chat_alerts(tenant_id,conversation_id) VALUES(?,?)';
   $creado=$db->run($insert,[$tenant,$conversation]);
   if(!$creado->rowCount())return;
   $enlace='/bandeja?c='.rawurlencode($conversation);
   $clave='atenea:fuera:'.hash('sha256',$tenant.'|'.$conversation);
   foreach($admins as $admin){
    $db->run('INSERT INTO agora_notifications(user_id,tenant_id,tipo,titulo,texto,enlace,clave) VALUES(?,?,?,?,?,?,?)',
     [$admin['id'],$tenant,'aviso',self::TITULO,self::TEXTO,$enlace,$clave]);
    if(filter_var($admin['email'],FILTER_VALIDATE_EMAIL)){
     $db->run("INSERT INTO agora_jobs(tenant_id,kind,payload) VALUES(?,'atenea.chat_externo',?)",
      [$tenant,DB::json(['adminId'=>(int)$admin['id'],'conversationId'=>$conversation])]);
    }
   }
  });
  return true;
 }

 /** Recheck the recipient at delivery time, since roles and addresses may have changed. */
 public static function enviarCorreo(DB $db,array $config,int $tenant,array $payload):void{
  $admin=$db->one("SELECT email FROM agora_users WHERE id=? AND local_tenant_id=? AND role='ADMIN' AND active=1",[$payload['adminId']??0,$tenant]);
  if(!$admin||!filter_var($admin['email'],FILTER_VALIDATE_EMAIL))return;
  $base=rtrim((string)($config['app_url']??''),'/');
  $link='/bandeja?c='.rawurlencode((string)($payload['conversationId']??''));
  $boton=str_starts_with($base,'https://')?['texto'=>'Abrir conversación','url'=>$base.$link]:null;
  if(!MotorMobile::correo($db,$config,$admin['email'],'Atenea · Mensajes fuera de Ágora',self::TITULO,self::TEXTO,null,
   'Aviso para administración de tu subcuenta.',self::TEXTO,$boton)){
   throw new \RuntimeException('Correo de Ágora sin configurar.');
  }
 }
}
