<?php
/* © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt. */
declare(strict_types=1);
namespace Agora\Controllers;
use Agora\Core\{DB,Http,MotorMobile};use Agora\Security\{Auth,Modulos};use Agora\Services\{Notificaciones,Records};
/*
 * 2.50.14 · Aprobaciones: el equipo pide a supervisión o administración un descuento especial, un permiso, una tarea u otra cosa (idea del colega).
 *  GET  workspace/aprobaciones                          Por aprobar, enviadas y, para la administración, todas las de la subcuenta.
 *  POST workspace/aprobaciones {tipo, titulo, detalle, aprobador, vence, prioridad, datos}   Pide (permiso «Pedir»).
 *  PUT  workspace/aprobaciones {id, accion: aprobar|rechazar|retirar, comentario}
 * Aprueba la persona elegida (con permiso «Aprobar»), la administración o un dueño. Nadie aprueba lo suyo.
 * El monto final de un descuento se calcula aquí. Aprobar no cambia facturas ni cobros: deja constancia y avisa.
 */
final class Aprobaciones {
 public const TIPOS=['descuento'=>'Descuento especial','permiso'=>'Permiso','tarea'=>'Tarea','otro'=>'Otra solicitud'];
 public const PRIORIDADES=['urgente'=>'Urgente','alta'=>'Alta','normal'=>'Normal','baja'=>'Baja'];
 public const MONEDAS=['USD','VES','EUR'];
 private int $t;private array $u;
 public function __construct(private DB $db,private Auth $auth,private Records $records){}
 public function route(string $m,array $b):array{
  $this->u=$this->auth->requireUser();$this->t=(int)$this->auth->tenant;
  if($this->t<=0)Http::fail('Elige una subcuenta.',422);
  if($m==='GET')return $this->lista();
  if($m!=='POST'&&$m!=='PUT')Http::fail('Método no permitido.',405);
  if($this->auth->viewer)Http::fail('Mientras entras como otra persona puedes leer sus aprobaciones, pero no actuar en su nombre.',403);
  return $m==='POST'?$this->pedir($b):$this->resolver($b);
 }
 private function uid():int{return (int)$this->u['id'];}
 private function dueno():bool{return in_array($this->u['role']??'',['MASTER','SUPERADMIN'],true);}
 private function puede(string $accion):bool{return $this->dueno()||(Modulos::de($this->db,$this->u,$this->t)['aprobaciones'][$accion]??false)===true;}
 private function todas():bool{return $this->dueno()||($this->u['role']??'')==='ADMIN';}
 /** Hoy en Venezuela: el vencimiento se compara con el día de la gente, no con el del servidor. */
 private static function hoy():string{return gmdate('Y-m-d',time()-4*3600);}
 /** Personas activas de la subcuenta con permiso para aprobar, sin quien pregunta. */
 private function aprobadores():array{
  $o=[];foreach($this->db->all("SELECT id,name,role FROM agora_users WHERE active=1 AND local_tenant_id=? AND role NOT IN ('MASTER','SUPERADMIN') AND id<>? ORDER BY name LIMIT 500",[$this->t,$this->uid()]) as $r)
   if(Modulos::de($this->db,$r,$this->t)['aprobaciones']['editar']??false)$o[]=['id'=>(int)$r['id'],'nombre'=>(string)$r['name'],'rol'=>(string)$r['role']];
  return $o;
 }
 private function fila(array $r):array{
  $yo=$this->uid();$pend=$r['estado']==='pendiente';$mia=(int)$r['solicitante_id']===$yo;
  return ['id'=>(int)$r['id'],'tipo'=>$r['tipo'],'tipoNombre'=>self::TIPOS[$r['tipo']]??'Solicitud','titulo'=>$r['titulo'],'detalle'=>$r['detalle'],
   'datos'=>json_decode((string)$r['datos'],true)?:(object)[],'prioridad'=>$r['prioridad'],'prioridadNombre'=>self::PRIORIDADES[$r['prioridad']]??'Normal',
   'vence'=>$r['vence'],'vencida'=>$pend&&$r['vence']<self::hoy(),'estado'=>$r['estado'],'comentario'=>$r['comentario'],'resultado'=>$r['resultado'],
   'solicitante'=>$r['solicitante_nombre'],'aprobador'=>$r['aprobador_nombre'],'resolvio'=>$r['resuelto_nombre'],
   'resuelto'=>$r['resuelto_en']?str_replace(' ','T',$r['resuelto_en']).'Z':null,'fecha'=>str_replace(' ','T',$r['created_at']).'Z','mia'=>$mia,
   'puedoResolver'=>$pend&&!$mia&&!$this->auth->viewer&&$this->resuelve($r),'puedoRetirar'=>$pend&&$mia&&!$this->auth->viewer];
 }
 private function resuelve(array $r):bool{return $this->puede('editar')&&((int)$r['aprobador_id']===$this->uid()||$this->todas());}
 private function lista():array{
  $o="ORDER BY (estado='pendiente') DESC,CASE WHEN estado='pendiente' THEN FIELD(prioridad,'urgente','alta','normal','baja') ELSE 0 END,CASE WHEN estado='pendiente' THEN vence END,id DESC LIMIT 300";
  $q=fn(string $w,array $a)=>array_map(fn($r)=>$this->fila($r),$this->db->all("SELECT * FROM agora_aprobaciones WHERE tenant_id=? $w $o",[$this->t,...$a]));
  $rec=$q('AND aprobador_id=?',[$this->uid()]);
  return ['recibidas'=>$rec,'enviadas'=>$q('AND solicitante_id=?',[$this->uid()]),'todas'=>$this->todas()?$q('',[]):null,
   'porAprobar'=>count(array_filter($rec,fn($r)=>$r['estado']==='pendiente')),'aprobadores'=>$this->aprobadores(),
   'puedePedir'=>$this->puede('crear')&&!$this->auth->viewer,'puedeAprobar'=>$this->puede('editar'),'tipos'=>self::TIPOS,'prioridades'=>self::PRIORIDADES,'hoy'=>self::hoy()];
 }
 private static function dia(mixed $v,string $campo):string{
  if(!is_string($v)||!preg_match('/^(\d{4})-(\d{2})-(\d{2})$/D',$v,$x)||!checkdate((int)$x[2],(int)$x[3],(int)$x[1]))Http::fail('Elige una fecha en «'.$campo.'».');
  return $v;
 }
 private static function monto(mixed $v,string $campo):float{
  if(!is_int($v)&&!is_float($v)||!is_finite((float)$v)||$v<=0||$v>999999999)Http::fail('Escribe un número mayor que cero en «'.$campo.'».');
  return round((float)$v,2);
 }
 private function datos(string $tipo,mixed $d):array{
  $d=is_array($d)?$d:[];
  if($tipo==='permiso'){
   $a=self::dia($d['desde']??null,'Desde');$z=self::dia($d['hasta']??null,'Hasta');
   if($z<$a)Http::fail('«Hasta» no puede ser antes de «Desde».');
   return ['desde'=>$a,'hasta'=>$z];
  }
  if($tipo!=='descuento')return [];
  $mon=$d['moneda']??'USD';if(!in_array($mon,self::MONEDAS,true))Http::fail('Moneda inválida.');
  $forma=$d['forma']??'porcentaje';if(!in_array($forma,['porcentaje','monto'],true))Http::fail('Tipo de descuento inválido.');
  $cliente=Http::text($d,'cliente',160);$monto=self::monto($d['monto']??null,'Monto');$valor=self::monto($d['valor']??null,'Descuento');
  if($forma==='porcentaje'&&$valor>100)Http::fail('El descuento no puede pasar de 100 %.');
  $rebaja=$forma==='porcentaje'?round($monto*$valor/100,2):$valor;
  if($rebaja>$monto)Http::fail('El descuento no puede ser mayor que el monto.');
  return ['cliente'=>$cliente,'concepto'=>Http::text($d,'concepto',160,false),'moneda'=>$mon,'monto'=>$monto,'forma'=>$forma,'valor'=>$valor,'rebaja'=>$rebaja,'final'=>round($monto-$rebaja,2)];
 }
 private function pedir(array $b):array{
  if(!$this->puede('crear'))Http::fail('Tu acceso a Aprobaciones no te deja enviar solicitudes.',403);
  $tipo=$b['tipo']??'';if(!is_string($tipo)||!isset(self::TIPOS[$tipo]))Http::fail('Elige qué necesitas.');
  $pr=$b['prioridad']??'normal';if(!is_string($pr)||!isset(self::PRIORIDADES[$pr]))Http::fail('Prioridad inválida.');
  $titulo=Http::text($b,'titulo',160);$detalle=Http::text($b,'detalle',2000,false);
  $vence=self::dia($b['vence']??null,'Vence');if($vence<self::hoy())Http::fail('«Vence» no puede ser un día que ya pasó.');
  $para=Http::integer($b['aprobador']??null,1,PHP_INT_MAX);$a=null;foreach($this->aprobadores() as $x)if($x['id']===$para)$a=$x;
  if(!$a)Http::fail('Elige a una persona de esta subcuenta que pueda aprobar.');
  $datos=$this->datos($tipo,$b['datos']??[]);
  $this->auth->rate('aprobaciones:'.$this->uid(),30,3600);
  $this->db->run('INSERT INTO agora_aprobaciones(tenant_id,solicitante_id,solicitante_nombre,aprobador_id,aprobador_nombre,tipo,titulo,detalle,datos,prioridad,vence,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,UTC_TIMESTAMP())',
   [$this->t,$this->uid(),(string)$this->u['name'],$a['id'],$a['nombre'],$tipo,$titulo,$detalle,DB::json($datos),$pr,$vence]);
  $id=(int)$this->db->pdo->lastInsertId();
  $this->auth->audit('aprobacion.pedida','aprobaciones',(string)$id,['detalle'=>self::TIPOS[$tipo].' «'.$titulo.'» para '.$a['nombre']]);
  Notificaciones::crear($this->db,$a['id'],$this->t,'aprobacion',($pr==='urgente'?'Urgente · ':'').$this->u['name'].' pide tu aprobación',self::TIPOS[$tipo].': '.$titulo,'/aprobaciones/'.$id,'aprobacion:'.$id.':nueva');
  return ['ok'=>true,'solicitud'=>$this->una($id)];
 }
 private function una(int $id):array{return $this->fila($this->db->one('SELECT * FROM agora_aprobaciones WHERE id=? AND tenant_id=?',[$id,$this->t]));}
 private function resolver(array $b):array{
  $id=Http::integer($b['id']??null,1,PHP_INT_MAX);$acc=$b['accion']??'';$com=Http::text($b,'comentario',600,false);
  if(!in_array($acc,['aprobar','rechazar','retirar'],true))Http::fail('Acción inválida.');
  $r=$this->db->transaction(function()use($id,$acc,$com){
   $r=$this->db->one('SELECT * FROM agora_aprobaciones WHERE id=? AND tenant_id=? FOR UPDATE',[$id,$this->t]);
   $mia=$r&&(int)$r['solicitante_id']===$this->uid();
   // Quien no participa no se entera de que la solicitud existe.
   if(!$r||(!$mia&&(int)$r['aprobador_id']!==$this->uid()&&!$this->todas()))Http::fail('Esa solicitud no existe.',404);
   if($acc==='retirar'?!$mia:$mia)Http::fail($acc==='retirar'?'Solo quien envió la solicitud puede retirarla.':'No puedes resolver tu propia solicitud.',403);
   if($acc!=='retirar'&&!$this->resuelve($r))Http::fail('Tu acceso no te deja resolver esta solicitud.',403);
   if($r['estado']!=='pendiente')Http::fail('Esta solicitud ya fue resuelta. Recarga para ver la respuesta.',409);
   if($acc==='rechazar'&&$com==='')Http::fail('Escribe por qué la rechazas: le llega a quien la pidió.');
   $res=$acc==='aprobar'?$this->aplicar($r):'';
   $this->db->run('UPDATE agora_aprobaciones SET estado=?,comentario=?,resultado=?,resuelto_por=?,resuelto_nombre=?,resuelto_en=UTC_TIMESTAMP() WHERE id=?',
    [['aprobar'=>'aprobada','rechazar'=>'rechazada','retirar'=>'retirada'][$acc],$com,$res,$this->uid(),(string)$this->u['name'],$id]);
   return $r+['res'=>$res];
  });
  $this->auth->audit('aprobacion.'.['aprobar'=>'aprobada','rechazar'=>'rechazada','retirar'=>'retirada'][$acc],'aprobaciones',(string)$id,['detalle'=>'«'.$r['titulo'].'» de '.$r['solicitante_nombre']]);
  $this->db->run('UPDATE agora_notifications SET leida_at=UTC_TIMESTAMP() WHERE clave=? AND leida_at IS NULL',['aprobacion:'.$id.':nueva']);
  if($acc!=='retirar')Notificaciones::crear($this->db,(int)$r['solicitante_id'],$this->t,'aprobacion',($acc==='aprobar'?'Aprobada: ':'Rechazada: ').$r['titulo'],
   trim($this->u['name'].($com!==''?': '.$com:'').($r['res']!==''?' · '.$r['res']:'')),'/aprobaciones/'.$id,'aprobacion:'.$id.':respuesta');
  return ['ok'=>true,'solicitud'=>$this->una($id)];
 }
 /** Lo que deja la aprobación. Una tarea se crea sola si la subcuenta no está conectada; conectada, cada tarea necesita un contacto. */
 private function aplicar(array $r):string{
  $d=json_decode((string)$r['datos'],true)?:[];
  if($r['tipo']==='descuento')return 'Queda en '.number_format((float)($d['final']??0),2,',','.').' '.($d['moneda']??'USD');
  if($r['tipo']!=='tarea')return '';
  if(MotorMobile::conectada($this->db,$this->t))return 'Créala en Tareas con su contacto';
  $id=bin2hex(random_bytes(12));$o=(int)$r['solicitante_id'];$ti=(string)$r['titulo'];
  $this->records->save('task',$id,['id'=>$id,'titulo'=>$ti,'detalle'=>(string)$r['detalle'],'vence'=>$r['vence'],'hora'=>'','estado'=>'pendiente','responsable'=>$r['solicitante_nombre'],'responsableId'=>$o,'origen'=>'aprobacion','contactId'=>'','conversationId'=>null,'contacto'=>''],$ti,'pendiente',substr($r['vence'],0,7),$o);
  return 'Tarea creada a nombre de '.$r['solicitante_nombre'];
 }
}
