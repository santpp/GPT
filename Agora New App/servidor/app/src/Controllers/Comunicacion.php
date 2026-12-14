<?php
/* © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt. */
declare(strict_types=1);
namespace Agora\Controllers;
use Agora\Core\{DB,Http};use Agora\Security\{Auth,Modulos};use Agora\Services\Notificaciones;
/*
 * 2.46.63 · Comunicación interna: el chat del equipo de cada subcuenta (PLAN-COMUNICACION-INTERNA.md, versión 1).
 *  GET    workspace/chat/canales                  Canales y directos de la persona, con lo que tiene sin leer y las personas para un directo.
 *  POST   workspace/chat/canales  {tipo:'directo', personas:[id…]}   Abre (o reutiliza) un directo de 2 a 8 personas.
 *                                 {tipo:'canal', nombre}             Crea un canal para todo el equipo (permiso «Editar» del módulo).
 *  DELETE workspace/chat/canales  {id}            Archiva un canal (permiso «Eliminar»). «General» no se archiva.
 *  GET    workspace/chat/mensajes ?canal&desde&antes&version   Mensajes nuevos (id > desde), anteriores (id < antes) y los editados o borrados.
 *  POST   workspace/chat/mensajes {canal, texto}  Envía (4.000 caracteres, 30 por minuto).
 *  PUT    workspace/chat/mensajes {id, texto}     Edita un mensaje propio de hace menos de 15 minutos.
 *  DELETE workspace/chat/mensajes {id}            Borra un mensaje propio: queda «Mensaje eliminado».
 *  POST   workspace/chat/leido    {canal, id}     Marca leído hasta ese mensaje (y apaga sus avisos de la campana).
 * Los canales son de todo el equipo de la subcuenta. Los directos solo los leen sus miembros: ni la administración ni los dueños.
 * Con «Entrar como» se lee, pero no se escribe en nombre de otra persona.
 */
final class Comunicacion {
 public const MAX_TEXTO=4000,EDITAR_MIN=15,MAX_DIRECTO=8,RETENCION_MESES=12;
 private int $t;private array $u;
 public function __construct(private DB $db,private Auth $auth){}
 public function route(string $p,string $m,array $b):array{
  $this->u=$this->auth->requireUser();$this->t=(int)$this->auth->tenant;
  if($p==='workspace/chat/canales'){
   if($m==='GET')return $this->canales();
   $this->escribe();
   if($m==='POST')return ($b['tipo']??'')==='canal'?$this->nuevoCanal($b):$this->directo($b);
   if($m==='DELETE')return $this->archivar($b);
  }
  if($p==='workspace/chat/mensajes'){
   if($m==='GET')return $this->mensajes();
   $this->escribe();
   if($m==='POST')return $this->enviar($b);
   if($m==='PUT')return $this->editar($b);
   if($m==='DELETE')return $this->borrar($b);
  }
  if($p==='workspace/chat/leido'&&$m==='POST')return $this->leido($b);
  Http::fail('Método no permitido.',405);
 }
 private function escribe():void{if($this->auth->viewer)Http::fail('Mientras entras como otra persona puedes leer sus canales, pero no escribir en su nombre.',403);}
 private function puede(string $accion):bool{return (Modulos::de($this->db,$this->u,$this->t)['comunicacion'][$accion]??false)===true;}
 private function uid():int{return (int)$this->u['id'];}
 /** El equipo de la subcuenta: personas activas de ella (los dueños no cuentan como equipo). */
 private function equipo():array{
  return $this->db->all("SELECT id,name,role FROM agora_users WHERE active=1 AND local_tenant_id=? AND role NOT IN ('MASTER','SUPERADMIN') ORDER BY name LIMIT 500",[$this->t]);
 }
 private function general():void{
  $this->db->run("INSERT IGNORE INTO agora_chat_canales(tenant_id,tipo,nombre,clave) VALUES(?,'canal','General','general')",[$this->t]);
 }
 /** El canal, si la persona puede verlo. Un directo solo para sus miembros. */
 private function canal(mixed $id):array{
  $id=Http::integer($id,1,PHP_INT_MAX);
  $c=$this->db->one('SELECT * FROM agora_chat_canales WHERE id=? AND tenant_id=?',[$id,$this->t]);
  if(!$c)Http::fail('Esa conversación no existe en esta subcuenta.',404);
  if($c['tipo']==='directo'&&!$this->db->one('SELECT 1 FROM agora_chat_miembros WHERE canal_id=? AND user_id=? AND miembro=1',[$id,$this->uid()]))Http::fail('Esa conversación no existe en esta subcuenta.',404);
  return $c;
 }
 private function nombres(array $ids):array{
  $ids=array_values(array_unique(array_map('intval',$ids)));if(!$ids)return [];
  $out=[];foreach($this->db->all('SELECT id,name FROM agora_users WHERE id IN ('.implode(',',array_fill(0,count($ids),'?')).')',$ids) as $r)$out[(int)$r['id']]=(string)$r['name'];
  return $out;
 }
 public function canales():array{
  $this->general();$uid=$this->uid();
  if(random_int(1,200)===1)$this->limpiar();
  $rows=$this->db->all("SELECT c.id,c.tipo,c.nombre,c.clave,c.ultimo_id,COALESCE(mi.ultimo_leido,0) leido FROM agora_chat_canales c
    LEFT JOIN agora_chat_miembros mi ON mi.canal_id=c.id AND mi.user_id=?
    WHERE c.tenant_id=? AND c.archivado=0 AND (c.tipo='canal' OR mi.miembro=1) ORDER BY c.tipo='directo',c.clave<=>'general' DESC,c.nombre,c.id LIMIT 300",[$uid,$this->t]);
  $ids=array_map(fn($r)=>(int)$r['id'],$rows);$sin=[];$ultimos=[];$miembros=[];
  if($ids){
   $ph=implode(',',array_fill(0,count($ids),'?'));
   foreach($this->db->all("SELECT m.canal_id,COUNT(*) n FROM agora_chat_mensajes m LEFT JOIN agora_chat_miembros mi ON mi.canal_id=m.canal_id AND mi.user_id=?
     WHERE m.canal_id IN ($ph) AND m.id>COALESCE(mi.ultimo_leido,0) AND m.user_id<>? AND m.borrado=0 GROUP BY m.canal_id",array_merge([$uid],$ids,[$uid])) as $r)$sin[(int)$r['canal_id']]=(int)$r['n'];
   $ult=array_filter(array_map(fn($r)=>(int)$r['ultimo_id'],$rows));
   if($ult)foreach($this->db->all('SELECT id,canal_id,user_id,texto,borrado,created_at FROM agora_chat_mensajes WHERE id IN ('.implode(',',array_fill(0,count($ult),'?')).')',array_values($ult)) as $r)$ultimos[(int)$r['canal_id']]=$r;
   foreach($this->db->all("SELECT canal_id,user_id FROM agora_chat_miembros WHERE canal_id IN ($ph) AND miembro=1",$ids) as $r)$miembros[(int)$r['canal_id']][]=(int)$r['user_id'];
  }
  $quien=$this->nombres(array_merge(array_map(fn($r)=>(int)$r['user_id'],$ultimos),...array_values($miembros?:[[]])));
  $out=[];$total=0;
  foreach($rows as $r){$id=(int)$r['id'];$n=$sin[$id]??0;$total+=$n;$u=$ultimos[$id]??null;
   $otros=array_values(array_filter($miembros[$id]??[],fn($x)=>$x!==$uid));
   $nombre=$r['tipo']==='directo'?implode(', ',array_map(fn($x)=>$quien[$x]??'Persona',$otros))?:'Solo tú':(string)$r['nombre'];
   $out[]=['id'=>$id,'tipo'=>$r['tipo'],'nombre'=>$nombre,'general'=>$r['clave']==='general','miembros'=>$r['tipo']==='directo'?$otros:null,'sinLeer'=>$n,'leido'=>(int)$r['leido'],
    'ultimo'=>$u?['id'=>(int)$u['id'],'autor'=>(int)$u['user_id']===$uid?'Tú':($quien[(int)$u['user_id']]??'Persona'),'texto'=>(int)$u['borrado']?'Mensaje eliminado':mb_substr((string)$u['texto'],0,90),'fecha'=>self::iso((string)$u['created_at'])]:null];}
  $personas=array_values(array_map(fn($r)=>['id'=>(int)$r['id'],'nombre'=>(string)$r['name'],'rol'=>(string)$r['role']],array_filter($this->equipo(),fn($r)=>(int)$r['id']!==$uid)));
  return ['canales'=>$out,'sinLeer'=>$total,'personas'=>$personas,'yo'=>$uid,'puede'=>['enviar'=>$this->puede('crear')&&!$this->auth->viewer,'canal'=>$this->puede('editar')&&!$this->auth->viewer,'archivar'=>$this->puede('eliminar')&&!$this->auth->viewer],
   'editarMin'=>self::EDITAR_MIN,'maxTexto'=>self::MAX_TEXTO];
 }
 private function nuevoCanal(array $b):array{
  if(!$this->puede('editar'))Http::fail('Tu acceso a Comunicación interna no te deja crear canales. Pídelo a la administración.',403);
  $nombre=preg_replace('/\s+/u',' ',Http::text($b,'nombre',40));
  if(mb_strlen($nombre)<2)Http::fail('Escribe un nombre de al menos 2 letras para el canal.',422);
  $n=(int)($this->db->one("SELECT COUNT(*) n FROM agora_chat_canales WHERE tenant_id=? AND tipo='canal' AND archivado=0",[$this->t])['n']??0);
  if($n>=30)Http::fail('Esta subcuenta ya tiene 30 canales. Archiva alguno antes de crear otro.',422);
  if($this->db->one("SELECT 1 FROM agora_chat_canales WHERE tenant_id=? AND tipo='canal' AND archivado=0 AND LOWER(nombre)=LOWER(?)",[$this->t,$nombre]))Http::fail('Ya hay un canal con ese nombre.',409);
  $this->db->run("INSERT INTO agora_chat_canales(tenant_id,tipo,nombre,creado_por) VALUES(?,'canal',?,?)",[$this->t,$nombre,$this->uid()]);
  $id=(int)$this->db->pdo->lastInsertId();$this->auth->audit('chat.canal','comunicacion',(string)$id,['nombre'=>$nombre]);
  return ['ok'=>true,'id'=>$id];
 }
 private function directo(array $b):array{
  if(!$this->puede('crear'))Http::fail('Tu acceso a Comunicación interna es solo de lectura.',403);
  $l=$b['personas']??null;if(!is_array($l)||!array_is_list($l)||!$l||count($l)>self::MAX_DIRECTO-1)Http::fail('Elige de 1 a '.(self::MAX_DIRECTO-1).' personas.',422);
  $validos=array_map(fn($r)=>(int)$r['id'],$this->equipo());$ids=[];
  foreach($l as $x){$x=Http::integer($x,1,PHP_INT_MAX);if($x===$this->uid())continue;if(!in_array($x,$validos,true))Http::fail('Esa persona no es del equipo de esta subcuenta.',422);$ids[$x]=true;}
  $ids=array_keys($ids);if(!$ids)Http::fail('Elige al menos a otra persona.',422);
  $todos=array_merge($ids,[$this->uid()]);sort($todos);$clave='dm:'.implode('-',$todos);
  $c=$this->db->one('SELECT id FROM agora_chat_canales WHERE tenant_id=? AND clave=?',[$this->t,$clave]);
  if(!$c){
   $this->db->run("INSERT IGNORE INTO agora_chat_canales(tenant_id,tipo,clave,creado_por) VALUES(?,'directo',?,?)",[$this->t,$clave,$this->uid()]);
   $c=$this->db->one('SELECT id FROM agora_chat_canales WHERE tenant_id=? AND clave=?',[$this->t,$clave]);
  }
  $id=(int)$c['id'];
  foreach($todos as $x)$this->db->run('INSERT INTO agora_chat_miembros(canal_id,user_id,miembro) VALUES(?,?,1) ON DUPLICATE KEY UPDATE miembro=1',[$id,$x]);
  $this->db->run('UPDATE agora_chat_canales SET archivado=0 WHERE id=?',[$id]);
  return ['ok'=>true,'id'=>$id];
 }
 private function archivar(array $b):array{
  if(!$this->puede('eliminar'))Http::fail('Tu acceso a Comunicación interna no te deja archivar canales.',403);
  $c=$this->canal($b['id']??null);
  if($c['tipo']!=='canal')Http::fail('Los mensajes directos no se archivan.',422);
  if($c['clave']==='general')Http::fail('El canal General no se archiva.',422);
  $this->db->run('UPDATE agora_chat_canales SET archivado=1 WHERE id=?',[(int)$c['id']]);$this->auth->audit('chat.archivar','comunicacion',(string)$c['id'],['nombre'=>$c['nombre']]);
  return ['ok'=>true];
 }
 private static function iso(string $d):string{return gmdate('Y-m-d\TH:i:s',strtotime($d.' UTC')).'Z';}
 private function fila(array $r,array $quien):array{
  $propio=(int)$r['user_id']===$this->uid();$borrado=(int)$r['borrado']===1;
  return ['id'=>(int)$r['id'],'autor'=>(int)$r['user_id'],'nombre'=>$quien[(int)$r['user_id']]??'Persona','propio'=>$propio,'texto'=>$borrado?'':(string)$r['texto'],
   'borrado'=>$borrado,'editado'=>(int)$r['editado']===1,'fecha'=>self::iso((string)$r['created_at']),
   'editable'=>$propio&&!$borrado&&strtotime((string)$r['created_at'].' UTC')>time()-self::EDITAR_MIN*60];
 }
 public function mensajes():array{
  $c=$this->canal($_GET['canal']??null);$id=(int)$c['id'];
  $desde=isset($_GET['desde'])?Http::integer($_GET['desde'],0,PHP_INT_MAX):0;$antes=isset($_GET['antes'])?Http::integer($_GET['antes'],1,PHP_INT_MAX):0;
  $ver=(string)($_GET['version']??'');if($ver!==''&&!preg_match('/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}(\.\d{1,3})?$/D',$ver))$ver='';
  $ahora=(string)$this->db->one('SELECT UTC_TIMESTAMP(3) t')['t'];
  if($antes>0)$rows=array_reverse($this->db->all('SELECT * FROM agora_chat_mensajes WHERE canal_id=? AND id<? ORDER BY id DESC LIMIT 50',[$id,$antes]));
  elseif($desde>0)$rows=$this->db->all('SELECT * FROM agora_chat_mensajes WHERE canal_id=? AND id>? ORDER BY id LIMIT 200',[$id,$desde]);
  else $rows=array_reverse($this->db->all('SELECT * FROM agora_chat_mensajes WHERE canal_id=? ORDER BY id DESC LIMIT 50',[$id]));
  $cambios=($ver!==''&&$desde>0)?$this->db->all('SELECT * FROM agora_chat_mensajes WHERE canal_id=? AND id<=? AND updated_at>=? AND (editado=1 OR borrado=1) LIMIT 200',[$id,$desde,$ver]):[];
  $quien=$this->nombres(array_merge(array_column($rows,'user_id'),array_column($cambios,'user_id')));
  $mas=$antes>0||$desde===0?count($rows)===50:null;
  return ['canal'=>$id,'mensajes'=>array_map(fn($r)=>$this->fila($r,$quien),$rows),'cambios'=>array_map(fn($r)=>$this->fila($r,$quien),$cambios),'hayMas'=>$mas,'version'=>$ahora];
 }
 private function texto(array $b):string{
  $v=$b['texto']??'';if(!is_string($v))Http::fail('Escribe el mensaje.',422);
  $v=trim(preg_replace('/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/u','',str_replace("\r\n","\n",$v))??'');
  if($v==='')Http::fail('Escribe el mensaje.',422);
  if(mb_strlen($v)>self::MAX_TEXTO)Http::fail('El mensaje es muy largo: el máximo es de '.self::MAX_TEXTO.' caracteres.',422);
  return $v;
 }
 public function enviar(array $b):array{
  if(!$this->puede('crear'))Http::fail('Tu acceso a Comunicación interna es solo de lectura.',403);
  $c=$this->canal($b['canal']??null);$texto=$this->texto($b);$this->auth->rate('chat:'.$this->uid(),30,60);
  if((int)$c['archivado']===1)Http::fail('Este canal está archivado.',422);
  $this->db->run('INSERT INTO agora_chat_mensajes(canal_id,user_id,texto) VALUES(?,?,?)',[(int)$c['id'],$this->uid(),$texto]);
  $mid=(int)$this->db->pdo->lastInsertId();
  $this->db->run('UPDATE agora_chat_canales SET ultimo_id=GREATEST(ultimo_id,?) WHERE id=?',[$mid,(int)$c['id']]);
  $this->db->run('INSERT INTO agora_chat_miembros(canal_id,user_id,miembro,ultimo_leido) VALUES(?,?,?,?) ON DUPLICATE KEY UPDATE ultimo_leido=GREATEST(ultimo_leido,VALUES(ultimo_leido))',[(int)$c['id'],$this->uid(),$c['tipo']==='directo'?1:0,$mid]);
  $this->avisar($c,$mid,$texto);
  $r=$this->db->one('SELECT * FROM agora_chat_mensajes WHERE id=?',[$mid]);
  return ['ok'=>true,'mensaje'=>$this->fila($r,[$this->uid()=>(string)$this->u['name']])];
 }
 /** Campana y push: en un directo, un aviso por mensaje; en un canal, uno por persona hasta que lo lea (clave con su marca de lectura). */
 private function avisar(array $c,int $mid,string $texto):void{
  try{
   $id=(int)$c['id'];$autor=(string)$this->u['name'];$corto=mb_substr(preg_replace('/\s+/u',' ',$texto),0,140);$enlace='/comunicacion/'.$id;
   if($c['tipo']==='directo'){
    foreach($this->db->all('SELECT user_id FROM agora_chat_miembros WHERE canal_id=? AND miembro=1 AND user_id<>?',[$id,$this->uid()]) as $r)
     Notificaciones::crear($this->db,(int)$r['user_id'],$this->t,'chat',$autor.' te escribió',$corto,$enlace,'chat:'.$id.':'.$mid);
    return;
   }
   $leidos=[];foreach($this->db->all('SELECT user_id,ultimo_leido FROM agora_chat_miembros WHERE canal_id=?',[$id]) as $r)$leidos[(int)$r['user_id']]=(int)$r['ultimo_leido'];
   foreach($this->equipo() as $p){$u=(int)$p['id'];if($u===$this->uid())continue;
    Notificaciones::crear($this->db,$u,$this->t,'chat','#'.$c['nombre'].' · '.$autor,$corto,$enlace,'chat:'.$id.':'.($leidos[$u]??0));}
  }catch(\Throwable $e){error_log('Agora chat aviso: '.get_class($e));}
 }
 private function propio(array $b):array{
  $id=Http::integer($b['id']??null,1,PHP_INT_MAX);
  $r=$this->db->one('SELECT m.*,c.tenant_id FROM agora_chat_mensajes m JOIN agora_chat_canales c ON c.id=m.canal_id WHERE m.id=?',[$id]);
  if(!$r||(int)$r['tenant_id']!==$this->t)Http::fail('Ese mensaje no existe.',404);
  $this->canal($r['canal_id']);
  if((int)$r['user_id']!==$this->uid())Http::fail('Solo quien escribió el mensaje puede cambiarlo.',403);
  if((int)$r['borrado']===1)Http::fail('Ese mensaje ya se eliminó.',409);
  return $r;
 }
 public function editar(array $b):array{
  $r=$this->propio($b);$texto=$this->texto($b);
  if(strtotime((string)$r['created_at'].' UTC')<=time()-self::EDITAR_MIN*60)Http::fail('Un mensaje solo se puede editar durante '.self::EDITAR_MIN.' minutos.',409);
  $this->db->run('UPDATE agora_chat_mensajes SET texto=?,editado=1 WHERE id=?',[$texto,(int)$r['id']]);
  return ['ok'=>true,'mensaje'=>$this->fila($this->db->one('SELECT * FROM agora_chat_mensajes WHERE id=?',[(int)$r['id']]),[$this->uid()=>(string)$this->u['name']])];
 }
 public function borrar(array $b):array{
  $r=$this->propio($b);
  $this->db->run("UPDATE agora_chat_mensajes SET texto='',borrado=1 WHERE id=?",[(int)$r['id']]);
  $this->db->run("UPDATE agora_notifications SET leida_at=UTC_TIMESTAMP() WHERE clave=? AND leida_at IS NULL",['chat:'.$r['canal_id'].':'.$r['id']]);
  return ['ok'=>true];
 }
 public function leido(array $b):array{
  $c=$this->canal($b['canal']??null);$hasta=Http::integer($b['id']??0,0,PHP_INT_MAX);
  if($this->auth->viewer)return ['ok'=>true,'sinCambios'=>true]; // «Entrar como» no marca leído por la otra persona
  $hasta=min($hasta,(int)$c['ultimo_id']);
  $this->db->run('INSERT INTO agora_chat_miembros(canal_id,user_id,miembro,ultimo_leido) VALUES(?,?,?,?) ON DUPLICATE KEY UPDATE ultimo_leido=GREATEST(ultimo_leido,VALUES(ultimo_leido))',[(int)$c['id'],$this->uid(),$c['tipo']==='directo'?1:0,$hasta]);
  if($hasta>=(int)$c['ultimo_id'])$this->db->run("UPDATE agora_notifications SET leida_at=UTC_TIMESTAMP() WHERE user_id=? AND tipo='chat' AND leida_at IS NULL AND clave LIKE ?",[$this->uid(),'chat:'.(int)$c['id'].':%']);
  return ['ok'=>true];
 }
 /** Retención: los mensajes de más de 12 meses se borran (decisión del plan). */
 private function limpiar():void{
  try{$this->db->run('DELETE FROM agora_chat_mensajes WHERE created_at<UTC_TIMESTAMP()-INTERVAL '.self::RETENCION_MESES.' MONTH LIMIT 5000');}catch(\Throwable){}
 }
}
