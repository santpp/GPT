<?php
/* © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt. */
declare(strict_types=1);

final class ExternalChatMessages {
 public static function hasConfirmed(int $connectionId,array $messages,array $authors):bool{
  $candidates=[];
  foreach($messages as $message){
   $id=$message['id']??null;
   if(!is_string($id)||$id===''||isset($authors[$id])||($message['direction']??'')!=='outbound')continue;
   if(!in_array($message['status']??null,['sent','delivered','read'],true))continue;
   $type=$message['messageType']??$message['type']??null;
   $source=$message['source']??null;
   if(!is_string($source))continue;
   $source=strtolower(trim($source));
   // A generic team label also covers missing attribution. Only known human origins qualify.
   $manualApp=$source==='app'&&in_array($type,['TYPE_WHATSAPP','TYPE_INSTAGRAM','TYPE_FACEBOOK','TYPE_FB_MESSENGER','TYPE_EMAIL'],true);
   $nativeWhatsApp=$type==='TYPE_WHATSAPP'&&in_array($source,['whatsapp','whatsapp_business_app'],true);
   if($manualApp||$nativeWhatsApp)$candidates[$id]=$id;
  }
  if(!$candidates)return false;
  $slots=implode(',',array_fill(0,count($candidates),'?'));
  $known=query("SELECT message_id FROM message_send_attempts WHERE connection_id=? AND message_id IN ($slots)",[$connectionId,...array_values($candidates)])->fetchAll(PDO::FETCH_COLUMN);
  return array_diff_key($candidates,array_fill_keys($known,true))!==[];
 }
}
