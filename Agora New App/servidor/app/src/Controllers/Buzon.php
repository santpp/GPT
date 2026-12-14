<?php
/* © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt. */
declare(strict_types=1);
namespace Agora\Controllers;
use Agora\Core\{DB,Http};use Agora\Security\{Auth,Modulos};use Agora\Services\Notificaciones;
/*
 * 2.48.0 · Buzón de comunicados de la subcuenta (lo pidió el usuario; idea tomada de la versión del colega, sin Aprobaciones).
 *  GET    workspace/buzon                 Recibidos (con leído), enviados (con cuántos lo leyeron) y si puede publicar.
 *  POST   workspace/buzon {titulo, cuerpo, importancia: normal|alta, para: 'todos'|[roles]}   Publica (permiso «Crear»).
 *  DELETE workspace/buzon {id}            Retira un comunicado: su autor o quien tiene «Eliminar».
 *  POST   workspace/buzon/leido {id}      Marca leído (y apaga su aviso de la campana).
 * Quién lo recibe se fija al publicar: las personas activas de la subcuenta con esos roles. Los dueños no son equipo.
 * Entrando como otra persona se lee, pero no se publica ni se marca leído en su nombre.
 */
final class Buzon {
 public const MAX_CUERPO=4000,ROLES=['ADMIN','SUPERVISOR','EJECUTIVO','REMITENTE','CONSULTA','USUARIO','VISOR'];
 private int $t;private array $u;
 public function __construct(private DB $db,private Auth $auth){}
 public function route(string $p,string $m,array $b):array{
  $this->u=$this->auth->requireUser();$this->t=(int)$this->auth->tenant;
  if($this->t<=0)Http::fail('Elige una subcuenta.',422);
  if($p==='workspace/buzon'){
   if($m==='GET')return $this->lista();
   $this->escribe();
   if($m==='POST')return $this->publicar($b);
   if($m==='DELETE')return $this->retirar($b);
  }
  if($p==='workspace/buzon/leido'&&$m==='POST'){$this->escribe();return $this->leido($b);}
  Http::fail('Método no permitido.',405);
 }
 private function escribe():void{if($this->auth->viewer)Http::fail('Mientras entras como otra persona puedes leer su buzón, pero no actuar en su nombre.',403);}
 private function dueno():bool{return in_array($this->u['role']??'',['MASTER','SUPERADMIN'],true);}
 private function puede(string $accion):bool{return $this->dueno()||(Modulos::de($this->db,$this->u,$this->t)['buzon'][$accion]??false)===true;}
 private function uid():int{return (int)$this->u['id'];}
 private static function iso(?string $f):?string{return $f?str_replace(' ','T',$f).'Z':null;}
 private function fila(array $r,bool $enviado=false):array{
  $o=['id'=>(int)$r['id'],'titulo'=>(string)$r['titulo'],'cuerpo'=>(string)$r['cuerpo'],'importancia'=>(string)$r['importancia'],
   'para'=>$r['para']==='todos'?'todos':array_values(array_filter(explode(',',(string)$r['para']))),
   'autor'=>(string)$r['autor_nombre'],'autorId'=>(int)$r['autor_id'],'fecha'=>self::iso($r['created_at']),
   'propio'=>(int)$r['autor_id']===$this->uid()];
  if(array_key_exists('leido_at',$r))$o['leido']=self::iso($r['leido_at']);
  if($enviado){$o['destinatarios']=(int)($r['total']??0);$o['leidos']=(int)($r['leidos']??0);}
  return $o;
 }
 public function lista():array{
  $recibidos=$this->db->all('SELECT c.*,d.leido_at FROM agora_comunicado_dest d JOIN agora_comunicados c ON c.id=d.comunicado_id
   WHERE d.user_id=? AND c.tenant_id=? AND c.archivado=0 ORDER BY c.id DESC LIMIT 200',[$this->uid(),$this->t]);
  $enviados=$this->db->all('SELECT c.*,(SELECT COUNT(*) FROM agora_comunicado_dest d WHERE d.comunicado_id=c.id) total,
   (SELECT COUNT(*) FROM agora_comunicado_dest d WHERE d.comunicado_id=c.id AND d.leido_at IS NOT NULL) leidos
   FROM agora_comunicados c WHERE c.tenant_id=? AND c.archivado=0 AND c.autor_id=? ORDER BY c.id DESC LIMIT 200',[$this->t,$this->uid()]);
  $sin=0;foreach($recibidos as $r)if(!$r['leido_at'])$sin++;
  return ['recibidos'=>array_map(fn($r)=>$this->fila($r),$recibidos),'enviados'=>array_map(fn($r)=>$this->fila($r,true),$enviados),
   'sinLeer'=>$sin,'puedePublicar'=>$this->puede('crear')&&!$this->auth->viewer,'puedeRetirar'=>$this->puede('eliminar')&&!$this->auth->viewer,
   'roles'=>self::ROLES];
 }
 /** Personas activas de la subcuenta que reciben un comunicado con ese alcance (sin el autor ni los dueños). */
 private function destinatarios(array|string $para):array{
  $sql="SELECT id FROM agora_users WHERE active=1 AND local_tenant_id=? AND role NOT IN ('MASTER','SUPERADMIN') AND id<>?";$args=[$this->t,$this->uid()];
  if($para!=='todos'){$sql.=' AND role IN ('.implode(',',array_fill(0,count($para),'?')).')';$args=[...$args,...$para];}
  return array_map(fn($r)=>(int)$r['id'],$this->db->all($sql.' LIMIT 1000',$args));
 }
 public function publicar(array $b):array{
  if(!$this->puede('crear'))Http::fail('Tu acceso al Buzón no te deja publicar comunicados.',403);
  $titulo=Http::text($b,'titulo',160);$cuerpo=Http::text($b,'cuerpo',self::MAX_CUERPO);
  $imp=$b['importancia']??'normal';if(!in_array($imp,['normal','alta'],true))Http::fail('Importancia inválida.');
  $para=$b['para']??'todos';
  if($para!=='todos'){
   if(!is_array($para)||!array_is_list($para)||!$para||count($para)>count(self::ROLES))Http::fail('Elige para quién es el comunicado.');
   foreach($para as $r)if(!in_array($r,self::ROLES,true))Http::fail('Rol inválido.');
   $para=array_values(array_unique($para));
  }
  $dest=$this->destinatarios($para);
  if(!$dest)Http::fail('No hay personas activas con ese alcance en la subcuenta.',422);
  $this->auth->rate('buzon:'.$this->uid(),20,3600);
  $id=$this->db->transaction(function()use($titulo,$cuerpo,$imp,$para,$dest){
   $this->db->run('INSERT INTO agora_comunicados(tenant_id,autor_id,autor_nombre,titulo,cuerpo,importancia,para,created_at) VALUES(?,?,?,?,?,?,?,UTC_TIMESTAMP())',
    [$this->t,$this->uid(),(string)$this->u['name'],$titulo,$cuerpo,$imp,$para==='todos'?'todos':implode(',',$para)]);
   $id=(int)$this->db->pdo->lastInsertId();
   foreach(array_chunk($dest,200) as $lote)
    $this->db->run('INSERT IGNORE INTO agora_comunicado_dest(comunicado_id,user_id) VALUES '.implode(',',array_fill(0,count($lote),'(?,?)')),array_merge(...array_map(fn($u)=>[$id,$u],$lote)));
   return $id;
  });
  $this->auth->audit('buzon.publicado','buzon',(string)$id,['detalle'=>'Comunicado «'.$titulo.'» para '.count($dest).' personas']);
  try{
   $corto=mb_substr(preg_replace('/\s+/u',' ',$cuerpo),0,140);
   foreach($dest as $u)Notificaciones::crear($this->db,$u,$this->t,'buzon',($imp==='alta'?'Importante · ':'').$titulo,(string)$this->u['name'].': '.$corto,'/buzon/'.$id,'buzon:'.$id);
  }catch(\Throwable $e){error_log('Agora buzón aviso: '.get_class($e));}
  $r=$this->db->one('SELECT c.*,(SELECT COUNT(*) FROM agora_comunicado_dest d WHERE d.comunicado_id=c.id) total,0 leidos FROM agora_comunicados c WHERE c.id=?',[$id]);
  return ['ok'=>true,'comunicado'=>$this->fila($r,true)];
 }
 private function propio(array $b):array{
  $id=Http::integer($b['id']??null,1,PHP_INT_MAX);
  $r=$this->db->one('SELECT * FROM agora_comunicados WHERE id=? AND tenant_id=? AND archivado=0',[$id,$this->t]);
  if(!$r)Http::fail('Ese comunicado no existe.',404);
  return $r;
 }
 public function retirar(array $b):array{
  $r=$this->propio($b);
  if((int)$r['autor_id']!==$this->uid()&&!$this->puede('eliminar'))Http::fail('Solo quien publicó el comunicado o la administración puede retirarlo.',403);
  $this->db->run('UPDATE agora_comunicados SET archivado=1 WHERE id=?',[(int)$r['id']]);
  $this->db->run("UPDATE agora_notifications SET leida_at=UTC_TIMESTAMP() WHERE clave=? AND leida_at IS NULL",['buzon:'.(int)$r['id']]);
  $this->auth->audit('buzon.retirado','buzon',(string)$r['id'],['detalle'=>'Se retiró el comunicado «'.$r['titulo'].'»']);
  return ['ok'=>true];
 }
 public function leido(array $b):array{
  $r=$this->propio($b);
  $n=$this->db->run('UPDATE agora_comunicado_dest SET leido_at=UTC_TIMESTAMP() WHERE comunicado_id=? AND user_id=? AND leido_at IS NULL',[(int)$r['id'],$this->uid()])->rowCount();
  $this->db->run('UPDATE agora_notifications SET leida_at=UTC_TIMESTAMP() WHERE user_id=? AND clave=? AND leida_at IS NULL',[$this->uid(),'buzon:'.(int)$r['id']]);
  return ['ok'=>true,'marcado'=>$n===1];
 }
}
