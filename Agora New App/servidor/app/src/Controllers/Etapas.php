<?php
/* © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt. */
declare(strict_types=1);
namespace Agora\Controllers;
use Agora\Core\{DB,Http,MotorMobile};use Agora\Security\Auth;use Agora\Services\{AvisoNoAsistio,EtapasPipeline as E,Espejo,Records,UserLinks};
/*
 * 2.50.15 · Pipeline de 8 etapas. Rutas (todas exigen el módulo encendido y ver Oportunidades):
 *  GET workspace/etapas/resumen?embudo=&desde=&hasta=   GET|POST workspace/etapas/detalle?opportunityId=  {llamadaEn, notas}
 *  GET|PUT workspace/etapas/mapa {embudo, etapas:{id:slug}}   GET|PUT workspace/etapas/aviso {activo, canal, flujo, texto}
 */
final class Etapas {
 public function __construct(private DB $db,private Auth $a,private array $config){}
 private function administra():bool{return in_array($this->a->user['role'],['MASTER','SUPERADMIN','ADMIN'],true);}
 private function soloAdmin():void{if(!$this->administra())Http::fail('Esto lo configura la administración.',403);}
 /** Quien solo ve lo suyo: su usuario en la cuenta (o su id si la subcuenta no está conectada). */
 private function dueno(int $t,bool $cuenta):?string{
  if(!$this->a->assignedOnly())return null;if(!$cuenta)return (string)$this->a->user['id'];
  return (new UserLinks($this->db))->forUser($t,['id'=>$this->a->user['id'],'email'=>$this->a->user['email']])['id']??'sin-enlace';
 }
 private function embudos(bool $cuenta):array{
  if($cuenta){$r=MotorMobile::capturar($this->db,$this->config,$this->a,'workspace/pipelines',[]);if(!$r||$r['status']>=400)Http::fail('No se pudieron leer los embudos de la cuenta. Intenta de nuevo en un momento.',424);$l=(array)($r['body']['pipelines']??[]);}
  else $l=(new Records($this->db,$this->a))->page('pipeline')['items'];
  return array_map(fn($p)=>['id'=>(string)$p['id'],'name'=>(string)($p['name']??''),'stages'=>array_map(fn($s)=>['id'=>(string)$s['id'],'name'=>(string)($s['name']??'')],array_values((array)($p['stages']??[])))],$l);
 }
 public function route(string $p,string $m,array $b):array{
  $t=$this->a->workspace();if(!E::activo($this->db,$t))Http::fail('Este módulo no está activo en esta subcuenta. Lo enciende la agencia.',403);
  $cuenta=E::origen($this->db,$t)==='cuenta';$metodo=fn(string ...$ok)=>in_array($m,$ok,true)?null:Http::fail('Método no permitido.',405);
  if($p==='workspace/etapas/resumen'){$metodo('GET');return E::resumen($this->db,$t,(string)($_GET['embudo']??''),(string)($_GET['desde']??''),(string)($_GET['hasta']??''),$this->dueno($t,$cuenta));}
  if($p==='workspace/etapas/detalle'){$metodo('GET','POST');return $this->detalle($t,$cuenta,$m,$b);}
  if($p==='workspace/etapas/mapa'){
   $metodo('GET','PUT');$this->soloAdmin();$l=$this->embudos($cuenta);if($m==='PUT'){E::guardarMapa($this->db,$t,$l,$b);$this->a->audit('etapas.mapa','oportunidades',(string)$b['embudo']);}
   $g=E::mapas($this->db,$t);return ['conectada'=>$cuenta,'etapas'=>E::LISTA,'embudos'=>array_map(fn($e)=>$e+['guardado'=>isset($g[$e['id']]),'mapa'=>(object)(isset($g[$e['id']])?E::mapa($this->db,$t,$e['id']):E::sugerir($e['stages']))],$l)];
  }
  if($p==='workspace/etapas/aviso'){
   $metodo('GET','PUT');$this->soloAdmin();
   if($m==='PUT'){
    $s=['activo'=>($b['activo']??false)===true,'canal'=>$b['canal']??'flujo','flujo'=>$b['flujo']??'','texto'=>trim((string)(is_string($b['texto']??'')?$b['texto']??'':''))];
    if(!in_array($s['canal'],['flujo','directo'],true))Http::fail('Elige cómo se envía el aviso.',422);if(!is_string($s['flujo'])||!preg_match('/^[A-Za-z0-9_-]{0,80}$/D',$s['flujo']))Http::fail('Elige una plantilla de la lista.',422);
    if(mb_strlen($s['texto'])>1000||($s['canal']==='directo'&&$s['texto']===''))Http::fail('Escribe un mensaje de hasta 1.000 letras.',422);
    if($s['activo']&&$cuenta&&$s['canal']==='flujo'&&$s['flujo']==='')Http::fail('Elige la plantilla que se envía.',422);
    $this->db->saveSetting($t,AvisoNoAsistio::AJUSTE,$s);$this->a->audit('etapas.aviso','oportunidades','',['activo'=>$s['activo'],'canal'=>$s['canal']]);
   }
   $f=[];if($cuenta)foreach((array)(MotorMobile::whatsapp($this->db,$this->config,$t,'ver')['flujos']??[]) as $x)$f[]=['id'=>(string)($x['id']??''),'nombre'=>(string)($x['nombre']??$x['label']??$x['name']??'')];
   return AvisoNoAsistio::ajustes($this->db,$t)+['conectada'=>$cuenta,'flujos'=>$f,'minutos'=>AvisoNoAsistio::MINUTOS];
  }
  Http::fail('Ruta no disponible.',404);
 }
 private function detalle(int $t,bool $cuenta,string $m,array $b):array{
  $id=(string)($_GET['opportunityId']??'');if(!preg_match('/^[A-Za-z0-9_-]{1,80}$/D',$id))Http::fail('Oportunidad inválida.',422);
  if($cuenta){$o=(new Espejo($this->db,$t))->op($id);$d=$this->dueno($t,true);if(!$o||($d!==null&&$o['asignado_a']!==$d))Http::fail('Oportunidad no encontrada.',404);$pid=(string)$o['embudo_id'];$sid=(string)$o['etapa_id'];}
  else{$r=new Records($this->db,$this->a);$o=$r->payload($r->get('opportunity',$id));$pid=(string)($o['pipelineId']??'');$sid=(string)($o['pipelineStageId']??'');}
  if($m==='POST'){
   $c=[];if(array_key_exists('llamadaEn',$b))$c['llamada_en']=E::fecha($b['llamadaEn']);
   if(array_key_exists('notas',$b)){if(!is_string($b['notas'])||mb_strlen($b['notas'])>4000)Http::fail('Las notas pueden tener hasta 4.000 letras.',422);$c['notas']=$b['notas'];}
   if(!$c)Http::fail('No hay nada que guardar.',422);
   $h=E::asegurar($this->db,$t,$id,$cuenta?'cuenta':'local',$pid,$sid);
   if($h['etapa_slug']==='agendada'&&array_key_exists('llamada_en',$c)&&!$c['llamada_en'])Http::fail('En «Llamada agendada» hacen falta la fecha y la hora.',422);
   $this->db->run('UPDATE agora_etapas_hitos SET '.implode(',',array_map(fn($k)=>"$k=?",array_keys($c))).' WHERE tenant_id=? AND oportunidad_id=?',[...array_values($c),$t,$id]);
   $this->a->audit('etapas.detalle','oportunidades',$id,array_keys($c));
  }
  $h=E::fila($this->db,$t,$id);$job=($h['aviso_job']??null)!==null?$this->db->one("SELECT available_at FROM agora_jobs WHERE id=? AND status='queued'",[$h['aviso_job']]):null;
  return ['llamadaEn'=>E::iso($h['llamada_en']??null),'notas'=>(string)($h['notas']??''),'avisoEn'=>E::iso($job['available_at']??null),'historial'=>E::historial($this->db,$t,$id)];
 }
}
