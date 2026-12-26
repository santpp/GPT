<?php
/* © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt. */
declare(strict_types=1);
namespace Agora\Controllers;
use Agora\Core\{DB,Http};use Agora\Security\{Auth,Modulos};use Agora\Services\Notificaciones;
/*
 * 2.48.0 · Agenda interna de la subcuenta: reuniones del equipo (lo pidió el usuario; idea tomada de la versión del colega, sin salas).
 *  GET    workspace/agenda ?desde&hasta        Reuniones del rango (máx. 62 días) y el equipo para invitar.
 *  POST   workspace/agenda {titulo, descripcion, inicio, fin, lugar, enlace, invitados:[id…]}   Crea (permiso «Crear»).
 *  PUT    workspace/agenda {id, version, …}    Cambia: quien la organiza o quien tiene «Editar». Avisa a los invitados.
 *  DELETE workspace/agenda {id, motivo}        Cancela (no se borra): quien la organiza o quien tiene «Eliminar».
 *  POST   workspace/agenda/respuesta {id, respuesta: si|no}   Cada invitado confirma o declina.
 * Quién ve qué: cada persona ve las reuniones que organiza o a las que está invitada. La administración y los dueños ven todas.
 * Las horas llegan con zona (ISO 8601) y se guardan en UTC. El cron avisa 15 minutos antes (recordatorios()).
 */
final class Agenda {
 public const MAX_INVITADOS=50,MAX_HORAS=12,AVISO_MIN=15;
 private int $t;private array $u;
 public function __construct(private DB $db,private Auth $auth){}
 public function route(string $p,string $m,array $b):array{
  $this->u=$this->auth->requireUser();$this->t=(int)$this->auth->tenant;
  if($this->t<=0)Http::fail('Elige una subcuenta.',422);
  if($p==='workspace/agenda'){
   if($m==='GET')return $this->lista();
   $this->escribe();
   if($m==='POST')return $this->crear($b);
   if($m==='PUT')return $this->cambiar($b);
   if($m==='DELETE')return $this->cancelar($b);
  }
  if($p==='workspace/agenda/respuesta'&&$m==='POST'){$this->escribe();return $this->responder($b);}
  Http::fail('Método no permitido.',405);
 }
 private function escribe():void{if($this->auth->viewer)Http::fail('Mientras entras como otra persona puedes ver su agenda, pero no actuar en su nombre.',403);}
 private function dueno():bool{return in_array($this->u['role']??'',['MASTER','SUPERADMIN'],true);}
 private function puede(string $accion):bool{return $this->dueno()||(Modulos::de($this->db,$this->u,$this->t)['agenda'][$accion]??false)===true;}
 private function veTodo():bool{return $this->dueno()||($this->u['role']??'')==='ADMIN';}
 private function uid():int{return (int)$this->u['id'];}
 private static function iso(string $f):string{return str_replace(' ','T',$f).'Z';}
 /** Fecha con zona → «Y-m-d H:i:s» en UTC. */
 private static function utc(mixed $v,string $campo):string{
  if(!is_string($v)||strlen($v)>40||!preg_match('/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d{1,3})?)?(Z|[+-]\d{2}:\d{2})$/D',$v))Http::fail("Fecha inválida: $campo.");
  try{$d=new \DateTimeImmutable($v);}catch(\Throwable){Http::fail("Fecha inválida: $campo.");}
  $y=(int)$d->format('Y');if($y<2024||$y>2100)Http::fail("Fecha fuera de rango: $campo.");
  return $d->setTimezone(new \DateTimeZone('UTC'))->format('Y-m-d H:i:s');
 }
 private function equipo():array{
  return $this->db->all("SELECT id,name,role FROM agora_users WHERE active=1 AND local_tenant_id=? AND role NOT IN ('MASTER','SUPERADMIN') ORDER BY name LIMIT 500",[$this->t]);
 }
 private function fila(array $r,array $inv,array $nombres):array{
  $mia=null;$lista=[];
  foreach($inv as $i){$uid=(int)$i['user_id'];if($uid===$this->uid())$mia=$i['respuesta'];$lista[]=['id'=>$uid,'nombre'=>$nombres[$uid]??'Persona sin acceso','respuesta'=>$i['respuesta']];}
  $org=(int)$r['organizador_id']===$this->uid();
  return ['id'=>(int)$r['id'],'titulo'=>$r['titulo'],'descripcion'=>$r['descripcion'],'inicio'=>self::iso($r['inicio']),'fin'=>self::iso($r['fin']),
   'lugar'=>$r['lugar'],'enlace'=>$r['enlace'],'organizador'=>$r['organizador_nombre'],'organizadorId'=>(int)$r['organizador_id'],'estado'=>$r['estado'],
   'motivo'=>$r['motivo'],'version'=>(int)$r['version'],'invitados'=>$lista,'miRespuesta'=>$mia,'organizo'=>$org,
   'puedeEditar'=>!$this->auth->viewer&&$r['estado']==='programada'&&($org||$this->puede('editar')),
   'puedeCancelar'=>!$this->auth->viewer&&$r['estado']==='programada'&&($org||$this->puede('eliminar'))];
 }
 private function filas(array $rs):array{
  if(!$rs)return [];
  $ids=array_map(fn($r)=>(int)$r['id'],$rs);
  $inv=[];foreach($this->db->all('SELECT * FROM agora_reunion_invitados WHERE reunion_id IN ('.implode(',',array_fill(0,count($ids),'?')).')',$ids) as $i)$inv[(int)$i['reunion_id']][]=$i;
  $nombres=[];foreach($this->db->all('SELECT id,name FROM agora_users WHERE local_tenant_id=? OR id IN (SELECT organizador_id FROM agora_reuniones WHERE tenant_id=?) LIMIT 2000',[$this->t,$this->t]) as $p)$nombres[(int)$p['id']]=$p['name'];
  return array_map(fn($r)=>$this->fila($r,$inv[(int)$r['id']]??[],$nombres),$rs);
 }
 public function lista():array{
  if(isset($_GET['id'])){ // una sola reunión (el aviso de la campana abre /agenda/<id>)
   $r=$this->una(Http::integer($_GET['id'],1,PHP_INT_MAX));
   if(!$this->veTodo()&&(int)$r['organizador_id']!==$this->uid()&&!$this->db->one('SELECT 1 ok FROM agora_reunion_invitados WHERE reunion_id=? AND user_id=?',[(int)$r['id'],$this->uid()]))Http::fail('Esa reunión no existe.',404);
   return ['reuniones'=>$this->filas([$r])];
  }
  $desde=isset($_GET['desde'])?self::utc($_GET['desde'],'desde'):gmdate('Y-m-d H:i:s',time()-86400);
  $hasta=isset($_GET['hasta'])?self::utc($_GET['hasta'],'hasta'):gmdate('Y-m-d H:i:s',strtotime($desde.' UTC')+14*86400);
  if(strtotime($hasta)<=strtotime($desde)||strtotime($hasta)-strtotime($desde)>62*86400)Http::fail('El rango de la agenda es de hasta 62 días.');
  $sql='SELECT r.* FROM agora_reuniones r WHERE r.tenant_id=? AND r.fin>? AND r.inicio<?';$args=[$this->t,$desde,$hasta];
  if(!$this->veTodo()){$sql.=' AND (r.organizador_id=? OR EXISTS(SELECT 1 FROM agora_reunion_invitados i WHERE i.reunion_id=r.id AND i.user_id=?))';$args[]=$this->uid();$args[]=$this->uid();}
  $rs=$this->db->all($sql.' ORDER BY r.inicio,r.id LIMIT 500',$args);
  return ['reuniones'=>$this->filas($rs),'equipo'=>array_map(fn($p)=>['id'=>(int)$p['id'],'nombre'=>$p['name'],'rol'=>$p['role']],$this->equipo()),
   'puedeCrear'=>$this->puede('crear')&&!$this->auth->viewer,'veTodo'=>$this->veTodo(),'yo'=>$this->uid()];
 }
 /** Valida y normaliza lo que llega de la pantalla. */
 private function datos(array $b):array{
  $d=['titulo'=>Http::text($b,'titulo',160),'descripcion'=>Http::text($b,'descripcion',2000,false),'lugar'=>Http::text($b,'lugar',160,false),
   'enlace'=>Http::text($b,'enlace',300,false),'inicio'=>self::utc($b['inicio']??null,'inicio'),'fin'=>self::utc($b['fin']??null,'fin')];
  if($d['enlace']!==''&&!preg_match('~^https://[^\s<>"]+$~iD',$d['enlace']))Http::fail('El enlace de la reunión debe empezar con https://');
  $dur=strtotime($d['fin'].' UTC')-strtotime($d['inicio'].' UTC');
  if($dur<=0)Http::fail('La reunión debe terminar después de empezar.');
  if($dur>self::MAX_HORAS*3600)Http::fail('Una reunión dura como máximo '.self::MAX_HORAS.' horas.');
  $inv=$b['invitados']??[];
  if(!is_array($inv)||!array_is_list($inv)||count($inv)>self::MAX_INVITADOS)Http::fail('Lista de invitados inválida (máximo '.self::MAX_INVITADOS.').');
  $validos=array_map(fn($p)=>(int)$p['id'],$this->equipo());$ids=[];
  foreach($inv as $i){$i=filter_var($i,FILTER_VALIDATE_INT);if($i===false||!in_array($i,$validos,true))Http::fail('Solo puedes invitar a personas activas de esta subcuenta.');if($i!==$this->uid())$ids[$i]=true;}
  $d['invitados']=array_keys($ids);
  return $d;
 }
 /** Invitados que ya tienen otra reunión a esa hora (aviso, no bloquea). */
 private function choques(array $d,int $sin=0):array{
  $gente=[...$d['invitados'],$this->uid()];if(!$gente)return [];
  $in=implode(',',array_fill(0,count($gente),'?'));
  $rs=$this->db->all("SELECT DISTINCT u.name FROM agora_reuniones r LEFT JOIN agora_reunion_invitados i ON i.reunion_id=r.id AND i.respuesta<>'no' JOIN agora_users u ON u.id=i.user_id OR u.id=r.organizador_id
   WHERE r.tenant_id=? AND r.estado='programada' AND r.id<>? AND r.inicio<? AND r.fin>? AND u.id IN ($in) LIMIT 20",[$this->t,$sin,$d['fin'],$d['inicio'],...$gente]);
  return array_map(fn($r)=>$r['name'],$rs);
 }
 private function una(int $id):array{
  $r=$this->db->one('SELECT * FROM agora_reuniones WHERE id=? AND tenant_id=?',[$id,$this->t]);
  if(!$r)Http::fail('Esa reunión no existe.',404);
  return $r;
 }
 private function salida(int $id,array $extra=[]):array{return ['ok'=>true,'reunion'=>$this->filas([$this->una($id)])[0]]+$extra;}
 private function avisar(array $ids,int $id,string $titulo,string $texto,string $clave):void{
  try{foreach($ids as $u)if((int)$u!==$this->uid())Notificaciones::crear($this->db,(int)$u,$this->t,'agenda',$titulo,$texto,'/agenda/'.$id,$clave);}
  catch(\Throwable $e){error_log('Agora agenda aviso: '.get_class($e));}
 }
 public function crear(array $b):array{
  if(!$this->puede('crear'))Http::fail('Tu acceso a la Agenda no te deja crear reuniones.',403);
  $d=$this->datos($b);$this->auth->rate('agenda:'.$this->uid(),40,3600);
  $id=$this->db->transaction(function()use($d){
   $this->db->run('INSERT INTO agora_reuniones(tenant_id,titulo,descripcion,inicio,fin,lugar,enlace,organizador_id,organizador_nombre) VALUES(?,?,?,?,?,?,?,?,?)',
    [$this->t,$d['titulo'],$d['descripcion'],$d['inicio'],$d['fin'],$d['lugar'],$d['enlace'],$this->uid(),(string)$this->u['name']]);
   $id=(int)$this->db->pdo->lastInsertId();
   foreach($d['invitados'] as $u)$this->db->run('INSERT INTO agora_reunion_invitados(reunion_id,user_id) VALUES(?,?)',[$id,$u]);
   return $id;
  });
  $this->auth->audit('agenda.creada','agenda',(string)$id,['detalle'=>'Reunión «'.$d['titulo'].'» con '.count($d['invitados']).' invitados']);
  $this->avisar($d['invitados'],$id,'Te invitaron: '.$d['titulo'],(string)$this->u['name'].' te invitó a una reunión.','agenda:'.$id.':1');
  return $this->salida($id,['choques'=>$this->choques($d,$id)]);
 }
 public function cambiar(array $b):array{
  $r=$this->una(Http::integer($b['id']??null,1,PHP_INT_MAX));
  if($r['estado']!=='programada')Http::fail('Esa reunión ya fue cancelada.',422);
  if((int)$r['organizador_id']!==$this->uid()&&!$this->puede('editar'))Http::fail('Solo quien organiza la reunión o la administración puede cambiarla.',403);
  if((int)($b['version']??0)!==(int)$r['version'])Http::fail('Otra persona cambió esta reunión. Recarga para ver la versión actual.',409);
  $d=$this->datos($b);$id=(int)$r['id'];
  $antes=array_map(fn($i)=>(int)$i['user_id'],$this->db->all('SELECT user_id FROM agora_reunion_invitados WHERE reunion_id=?',[$id]));
  $horaCambio=$d['inicio']!==$r['inicio']||$d['fin']!==$r['fin'];
  $this->db->transaction(function()use($d,$id,$antes,$horaCambio){
   $this->db->run('UPDATE agora_reuniones SET titulo=?,descripcion=?,inicio=?,fin=?,lugar=?,enlace=?,version=version+1 WHERE id=?',
    [$d['titulo'],$d['descripcion'],$d['inicio'],$d['fin'],$d['lugar'],$d['enlace'],$id]);
   $fuera=array_diff($antes,$d['invitados']);
   if($fuera)$this->db->run('DELETE FROM agora_reunion_invitados WHERE reunion_id=? AND user_id IN ('.implode(',',array_fill(0,count($fuera),'?')).')',[$id,...array_values($fuera)]);
   foreach($d['invitados'] as $u)$this->db->run('INSERT IGNORE INTO agora_reunion_invitados(reunion_id,user_id) VALUES(?,?)',[$id,$u]);
   if($horaCambio)$this->db->run("UPDATE agora_reunion_invitados SET respuesta='pendiente' WHERE reunion_id=?",[$id]); // con otra hora, cada quien vuelve a confirmar
  });
  $v=(int)$r['version']+1;
  $this->auth->audit('agenda.cambiada','agenda',(string)$id,['detalle'=>'Se cambió la reunión «'.$d['titulo'].'»']);
  $nuevos=array_diff($d['invitados'],$antes);$siguen=array_intersect($d['invitados'],$antes);
  $this->avisar($nuevos,$id,'Te invitaron: '.$d['titulo'],(string)$this->u['name'].' te invitó a una reunión.','agenda:'.$id.':'.$v);
  $this->avisar($siguen,$id,'Cambió la reunión: '.$d['titulo'],$horaCambio?'Tiene otra hora. Confirma de nuevo si asistes.':'Revisa los detalles.','agenda:'.$id.':'.$v);
  return $this->salida($id,['choques'=>$this->choques($d,$id)]);
 }
 public function cancelar(array $b):array{
  $r=$this->una(Http::integer($b['id']??null,1,PHP_INT_MAX));
  if($r['estado']!=='programada')Http::fail('Esa reunión ya fue cancelada.',422);
  if((int)$r['organizador_id']!==$this->uid()&&!$this->puede('eliminar'))Http::fail('Solo quien organiza la reunión o la administración puede cancelarla.',403);
  $motivo=Http::text($b,'motivo',300,false);$id=(int)$r['id'];
  $this->db->run("UPDATE agora_reuniones SET estado='cancelada',motivo=?,version=version+1 WHERE id=?",[$motivo,$id]);
  $this->auth->audit('agenda.cancelada','agenda',(string)$id,['detalle'=>'Se canceló la reunión «'.$r['titulo'].'»'.($motivo!==''?': '.$motivo:'')]);
  $ids=array_map(fn($i)=>(int)$i['user_id'],$this->db->all('SELECT user_id FROM agora_reunion_invitados WHERE reunion_id=?',[$id]));
  $this->avisar([...$ids,(int)$r['organizador_id']],$id,'Reunión cancelada: '.$r['titulo'],$motivo!==''?$motivo:'Ya no se hará.','agenda:'.$id.':cancelada');
  return $this->salida($id);
 }
 public function responder(array $b):array{
  $r=$this->una(Http::integer($b['id']??null,1,PHP_INT_MAX));
  $resp=$b['respuesta']??'';if(!in_array($resp,['si','no'],true))Http::fail('Respuesta inválida.');
  if($r['estado']!=='programada')Http::fail('Esa reunión ya fue cancelada.',422);
  $n=$this->db->run('UPDATE agora_reunion_invitados SET respuesta=? WHERE reunion_id=? AND user_id=?',[$resp,(int)$r['id'],$this->uid()])->rowCount();
  if(!$n&&!$this->db->one('SELECT 1 ok FROM agora_reunion_invitados WHERE reunion_id=? AND user_id=?',[(int)$r['id'],$this->uid()]))Http::fail('No estás invitado a esa reunión.',403);
  if($n&&$resp==='no')$this->avisar([(int)$r['organizador_id']],(int)$r['id'],(string)$this->u['name'].' no asistirá',$r['titulo'],'agenda-resp:'.(int)$r['id'].':'.$this->uid().':'.(int)$r['version']);
  return $this->salida((int)$r['id']);
 }
 /** Cron: aviso 15 minutos antes a quien organiza y a los invitados que no dijeron que no. Una vez por reunión y hora. */
 public static function recordatorios(DB $db):int{
  $n=0;
  $rs=$db->all("SELECT * FROM agora_reuniones WHERE estado='programada' AND inicio>UTC_TIMESTAMP() AND inicio<=UTC_TIMESTAMP()+INTERVAL ".self::AVISO_MIN.' MINUTE LIMIT 200');
  foreach($rs as $r){
   $ids=array_map(fn($i)=>(int)$i['user_id'],$db->all("SELECT user_id FROM agora_reunion_invitados WHERE reunion_id=? AND respuesta<>'no'",[(int)$r['id']]));
   $ids[]=(int)$r['organizador_id'];
   $donde=$r['enlace']!==''?'Con enlace para entrar.':($r['lugar']!==''?'En '.$r['lugar'].'.':'');
   foreach(array_unique($ids) as $u)if(Notificaciones::crear($db,$u,(int)$r['tenant_id'],'agenda','En 15 minutos: '.$r['titulo'],$donde,'/agenda/'.(int)$r['id'],'agenda-rec:'.(int)$r['id'].':'.$r['inicio']))$n++;
  }
  return $n;
 }
}
