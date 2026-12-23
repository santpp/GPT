<?php
/* © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt. */
declare(strict_types=1);
namespace Agora\Controllers;
use Agora\Core\{DB,Http};use Agora\Security\Auth;use Agora\Services\Records;
final class Messaging {
 public Records $r;public function __construct(public DB $db,public Auth $a){$this->r=new Records($db,$a);}
 public function reminders():object{
  $args=[$this->a->tenant];$scope='';if($this->a->assignedOnly()){$scope=' AND owner_id=?';$args[]=$this->a->user['id'];}
  $rows=$this->db->all("SELECT data FROM agora_records WHERE tenant_id=? AND kind='task' AND status='pendiente' AND uid LIKE 'reminder!_%' ESCAPE '!'$scope ORDER BY seq DESC LIMIT 100",$args);
  $map=[];
  foreach($rows as $row){
   $data=json_decode($row['data'],true);
   if(is_string($data['conversationId']??null)&&is_string($data['at']??null))$map[$data['conversationId']]=self::recordatorioDatos($data);
  }
  return (object)$map;
 }
 private static function recordatorioDatos(array $data):array{
  return ['at'=>$data['at'],'nota'=>(string)($data['detalle']??'')];
 }
 public function recordatoriosContactos(array $ids,bool $propios):array{
  if(!$ids)return [];
  $slots=implode(',',array_fill(0,count($ids),'?'));
  $args=[$this->a->tenant,...$ids];
  $scope='';
  if($propios){$scope=' AND owner_id=?';$args[]=$this->a->user['id'];}
  $rows=$this->db->all("SELECT data FROM agora_records WHERE tenant_id=? AND kind='task' AND status='pendiente'
   AND uid LIKE 'reminder!_%' ESCAPE '!' AND JSON_UNQUOTE(JSON_EXTRACT(data,'$.contactId')) IN ($slots)$scope",$args);
  $next=[];
  foreach($rows as $row){
   $data=json_decode($row['data'],true);
   $id=$data['contactId']??null;$at=$data['at']??null;
   if(is_string($id)&&is_string($at)&&(!isset($next[$id])||strcmp($at,$next[$id])<0))$next[$id]=$at;
  }
  return $next;
 }
 private function filaRecordatorio(string $cid,bool $lock):?array{
  $keys=['reminder_'.hash('sha256',$cid),'reminder_'.$cid];
  return $this->db->one("SELECT * FROM agora_records WHERE tenant_id=? AND kind='task' AND uid IN (?,?) ORDER BY seq DESC LIMIT 1".($lock?' FOR UPDATE':''),[$this->a->tenant,...$keys]);
 }
 public function guardarRecordatorio(string $cid,string $method,array $body,array $conversation):array{
  $this->a->write();
  return $this->db->transaction(function()use($cid,$method,$body,$conversation):array{
   $existing=$this->filaRecordatorio($cid,true);
   if($existing&&$this->a->assignedOnly()&&(int)$existing['owner_id']!==(int)$this->a->user['id'])
    Http::fail('Esta conversación tiene un recordatorio de otro usuario.',403);
   $uid=$existing['uid']??'reminder_'.hash('sha256',$cid);
   if($method==='DELETE'){
    if($existing)$this->r->delete('task',$uid);
    return ['ok'=>true];
   }
   $at=Http::text($body,'at',30);
   if(!preg_match('/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2})?(?:Z|[+-]\d{2}:\d{2})?$/D',$at))Http::fail('Fecha inválida.');
   $zone=new \DateTimeZone('America/Caracas');
   try{$date=new \DateTimeImmutable($at,$zone);}catch(\Exception){Http::fail('Fecha inválida.');}
   if(\DateTimeImmutable::getLastErrors()!==false)Http::fail('Fecha inválida.');
   if($date->getTimestamp()<=time())Http::fail('Selecciona una fecha futura.');
   $date=$date->setTimezone($zone);
   $contact=(string)($conversation['contactId']??'');
   $name=trim((string)($conversation['contactName']??''))?:trim((string)($conversation['fullName']??''))?:$contact;
   $old=$existing?$this->r->payload($existing):[];
   $data=['id'=>$uid,'titulo'=>'Seguimiento: '.$name,'detalle'=>Http::text($body,'nota',2000,false),
    'vence'=>$date->format('Y-m-d'),'hora'=>$date->format('H:i'),'estado'=>'pendiente',
    'responsable'=>$old['responsable']??$this->a->user['name'],'responsableId'=>$existing['owner_id']??$this->a->user['id'],
    'origen'=>'recordatorio','contactId'=>$contact,'conversationId'=>$cid,'contacto'=>$name,
    'at'=>$date->format(\DateTimeInterface::ATOM),'programadoEn'=>microtime(true)];
   $this->r->save('task',$uid,$data,$data['titulo'],'pendiente',$date->format('Y-m'));
   return self::recordatorioDatos($data);
  });
 }
 public function recordatorioTrasHistorial(string $cid,array $messages,array $authors):?array{
  return $this->db->transaction(function()use($cid,$messages,$authors):?array{
   $row=$this->filaRecordatorio($cid,true);
   if(!$row||$row['status']!=='pendiente'||($this->a->assignedOnly()&&(int)$row['owner_id']!==(int)$this->a->user['id']))return null;
   $data=$this->r->payload($row);
   $scheduled=$data['programadoEn']??strtotime($row['updated_at'].' UTC');
   foreach($messages as $message){
    if(($message['direction']??'')!=='outbound'||!in_array($message['status']??'',['sent','delivered','read'],true))continue;
    $byTeam=isset($authors[$message['id']??''])||(!empty($message['userId'])&&!in_array($message['source']??'',['workflow','campaign','bulk_actions'],true));
    if(!$byTeam||!is_string($message['dateAdded']??null)||$message['dateAdded']==='')continue;
    try{$sent=(float)(new \DateTimeImmutable($message['dateAdded']))->format('U.u');}catch(\Exception){continue;}
    if($sent<=$scheduled)continue;
    $data['estado']='hecha';
    unset($data['version']);
    $this->r->save('task',$row['uid'],$data,$row['label'],'hecha',$row['period']);
    return null;
   }
   return self::recordatorioDatos($data);
  });
 }
 public function handle(string $p,string $m,array $b):array{
  if($p==='workspace/adjunto'&&!in_array($m,['POST','DELETE'],true))Http::fail('Método no permitido.',405);
  if($p==='workspace/adjunto')Http::fail('Esta subcuenta todavía no está conectada con su cuenta. Agencia → Datos de la empresa → Conexión.',503);
  $cid=(string)($_GET['conversationId']??$b['conversationId']??'');$conv=$this->r->payload($this->r->get('conversation',$cid,$m!=='GET'));$contact=(string)$conv['contactId'];
  if($p==='workspace/contact'&&$m==='GET'){$_GET['contactId']=$contact;return (new Workspace($this->db,$this->a))->contacts('GET',[])+['notes'=>[],'tasks'=>[],'appointments'=>[]];}
  if($p==='workspace/messages'&&$m==='GET'){$args=[$this->a->tenant,$cid];$before=max(0,(int)($_GET['before']??$_GET['lastMessageId']??0));$where='';if($before){$where=' AND seq<?';$args[]=$before;}$rows=$this->db->all("SELECT * FROM agora_records WHERE tenant_id=? AND kind='message' AND status=?$where ORDER BY seq DESC LIMIT 101",$args);$more=count($rows)>100;if($more)array_pop($rows);return ['items'=>array_reverse(array_map(fn($r)=>$this->r->payload($r),$rows)),'hasMore'=>$more,'lastMessageId'=>$more?(string)end($rows)['seq']:null,'nextCursor'=>$more?(string)end($rows)['seq']:null,'contactId'=>$contact,'conversationId'=>$cid,'syncIntervalSeconds'=>120,'channels'=>array_map(fn($type)=>['type'=>$type,'label'=>$type,'available'=>isset($this->a->config['ghl']['tenants'][$this->a->tenant]),'needsSubject'=>$type==='Email'],['Email','WhatsApp','IG','FB'])];}
  if($p==='workspace/activity'&&$m==='GET'){$rows=$this->db->all("SELECT * FROM agora_records WHERE tenant_id=? AND kind='note' AND status=? ORDER BY seq DESC LIMIT 100",[$this->a->tenant,$cid]);return ['items'=>[],'notes'=>array_map(fn($r)=>$this->r->payload($r),$rows),'tasks'=>[],'appointments'=>[]];}
  if($p==='workspace/assign'&&$m==='GET')return ['assignees'=>(new Workspace($this->db,$this->a))->assignees(),'assignedTo'=>$conv['assignedTo']??null];
  $this->a->write();
  if($p==='workspace/read'&&$m==='POST'){$conv['unreadCount']=0;unset($conv['version']);$this->r->save('conversation',$cid,$conv,$conv['contactName']??'');return ['ok'=>true];}
  if($p==='workspace/send'&&$m==='POST'){
   if(!(new \Agora\Services\GhlConnection($this->db,$this->a->config))->status((int)$this->a->tenant)['configurada'])Http::fail('Esta subcuenta todavía no está conectada con su cuenta. Agencia → Datos de la empresa → Conexión.',503);
   $text=Http::text(['body'=>$b['body']??$b['message']??''],'body',10000);$type=$b['type']??$b['channel']??'';$types=['TYPE_EMAIL'=>'Email','TYPE_WHATSAPP'=>'WhatsApp','TYPE_INSTAGRAM'=>'IG','TYPE_FACEBOOK'=>'FB'];$type=$types[$type]??$type;if(!in_array($type,['Email','WhatsApp','IG','FB'],true))Http::fail('Canal no válido.');
   $subject=$type==='Email'?Http::text($b,'subject',190):'';
   $id=bin2hex(random_bytes(12));$msg=['id'=>$id,'body'=>$text,'direction'=>'outbound','dateAdded'=>gmdate('c'),'type'=>$type,'status'=>'queued','conversationId'=>$cid,'contactId'=>$contact];$this->r->save('message',$id,$msg,'Mensaje en cola',$cid);
   $this->db->run("INSERT INTO agora_jobs(tenant_id,kind,payload) VALUES(?,'ghl.send',?)",[$this->a->tenant,DB::json(['messageId'=>$id,'conversationId'=>$cid,'contactId'=>$contact,'type'=>$type,'message'=>$text,'subject'=>$subject])]);return ['ok'=>true,'queued'=>true,'message'=>$msg,'id'=>$id,'delivery'=>'queued','messageId'=>$id,'deliveryStatus'=>'queued'];
  }
  if($p==='workspace/assign'&&$m==='POST'){$this->a->permit('conversaciones.reasignar');$owner=Http::integer($b['assignedTo']??0,1,PHP_INT_MAX);if(!$this->db->one('SELECT id FROM agora_users WHERE id=? AND local_tenant_id=? AND active=1',[$owner,$this->a->tenant]))Http::fail('Responsable no disponible.');$conv['assignedTo']=(string)$owner;unset($conv['version']);$this->r->save('conversation',$cid,$conv,$conv['contactName']??'');$this->db->run("UPDATE agora_records SET owner_id=? WHERE tenant_id=? AND ((kind='conversation' AND uid=?) OR (kind='contact' AND uid=?))",[$owner,$this->a->tenant,$cid,$contact]);return ['assignedTo'=>(string)$owner,'moved'=>1];}
  if($p==='workspace/reminders'&&in_array($m,['POST','DELETE'],true))return $this->guardarRecordatorio($cid,$m,$b,$conv);
  if($p==='workspace/activity/contact'&&$m==='POST'){$_GET['contactId']=$contact;return (new Workspace($this->db,$this->a))->contacts('POST',$b);}
  if($p==='workspace/activity/note'&&$m==='POST'){$id=bin2hex(random_bytes(12));$d=['id'=>$id,'body'=>Http::text(['body'=>$b['body']??$b['note']??''],'body',5000),'dateAdded'=>gmdate('c'),'userId'=>$this->a->user['id']];$this->r->save('note',$id,$d,'Nota',$cid);return ['ok'=>true,'note'=>$d];}
  Http::fail('Acción no disponible en esta integración.',501);
 }
}
