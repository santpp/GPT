<?php
/* © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt. */
declare(strict_types=1);
namespace Agora\Services;
use Agora\Core\{DB,MotorMobile};
/**
 * 2.50.15 · «No asistió»: a los 10 minutos escribe al contacto y pasa la oportunidad a «Seguimiento».
 * Nace apagado: la administración lo enciende y elige cómo se envía. Antes de escribir vuelve a mirar la oportunidad,
 * así que si alguien ya la movió no sale nada. Un envío sin confirmar nunca se repite solo.
 */
final class AvisoNoAsistio {
 public const TIPO='etapas.no_asistio',AJUSTE='etapas.aviso',MINUTOS=10;
 public const TEXTO='Hola {nombre}, vimos que no pudiste sumarte a la llamada de hoy. ¿Quieres que la reprogramemos?';
 public static function ajustes(DB $db,int $t):array{$s=$db->setting($t,self::AJUSTE,[]);$s=is_array($s)?$s:[];
  return ['activo'=>($s['activo']??false)===true,'canal'=>($s['canal']??'')==='directo'?'directo':'flujo','flujo'=>(string)($s['flujo']??''),'texto'=>trim((string)($s['texto']??''))?:self::TEXTO];}
 public static function programar(DB $db,int $t,string $id):void{
  if(!self::ajustes($db,$t)['activo'])return;
  $db->run("INSERT INTO agora_jobs(tenant_id,kind,payload,status,available_at) VALUES(?,?,?,'queued',?)",[$t,self::TIPO,DB::json(['id'=>$id]),gmdate('Y-m-d H:i:s',time()+60*self::MINUTOS)]);
  $db->run('UPDATE agora_etapas_hitos SET aviso_job=? WHERE tenant_id=? AND oportunidad_id=?',[(int)$db->pdo->lastInsertId(),$t,$id]);
 }
 public static function cancelar(DB $db,int $job):void{$db->run("UPDATE agora_jobs SET status='cancelled',last_error='La oportunidad salió de «No asistió» antes del aviso.' WHERE id=? AND status='queued'",[$job]);}
 /** Lo corre bin/worker.php. Devuelve [estado del trabajo, detalle]. */
 public static function ejecutar(DB $db,array $config,array $job):array{
  $t=(int)$job['tenant_id'];$id=(string)(json_decode((string)$job['payload'],true)['id']??'');$aj=self::ajustes($db,$t);
  $h=EtapasPipeline::fila($db,$t,$id);$sigue=fn($h)=>$h&&$h['etapa_slug']==='no_asistio'&&(int)$h['aviso_job']===(int)$job['id'];
  $fin=function(string $m)use($db,$t,$id,$job){$db->run('UPDATE agora_etapas_hitos SET aviso_job=NULL WHERE tenant_id=? AND oportunidad_id=? AND aviso_job=?',[$t,$id,$job['id']]);return ['done',$m];};
  if(!$sigue($h)||!$aj['activo']||!EtapasPipeline::activo($db,$t))return $fin('Sin efecto: la oportunidad ya no está en «No asistió» o el aviso está apagado.');
  $mapa=EtapasPipeline::mapa($db,$t,(string)$h['embudo_id']);$destino=(string)(array_search('seguimiento',$mapa,true)?:'');
  // Cómo está ahora de verdad, no lo último que vio Ágora.
  try{$x=MotorMobile::oportunidadCuenta($db,$config,$t,$id);}
  catch(\Throwable $e){if((int)$job['attempts']<2){$db->run("UPDATE agora_jobs SET available_at=? WHERE id=?",[gmdate('Y-m-d H:i:s',time()+300),$job['id']]);return ['queued','No se pudo leer la oportunidad. Se intenta de nuevo en 5 minutos.'];}return ['failed',$fin('No se pudo leer la oportunidad: no se envió nada.')[1]];}
  $op=$x['op'];$etapa=(string)($op['pipelineStageId']??'');
  if(($op['status']??'')!=='open'||($mapa[$etapa]??'')!=='no_asistio'){if($etapa!=='')EtapasPipeline::registrar($db,$t,$id,'cuenta',(string)($op['pipelineId']??$h['embudo_id']),(string)$h['etapa_id'],$etapa,'',['cuenta',null,'La cuenta']);return $fin('Sin efecto: ya la habían movido.');}
  $contacto=(string)($op['contactId']??'');$nombre=(string)($x['contacto']['firstName']??$x['contacto']['name']??'');
  [$nota,$dudoso]=self::enviar($db,$config,$t,$aj,$contacto,$nombre,(int)$job['id']);
  if($destino==='')return [$dudoso?'manual_review':'done',$fin($nota.' El embudo no tiene «Seguimiento».')[1]];
  try{
   MotorMobile::etapaSistema($db,$config,$t,$id,$destino);
   EtapasPipeline::registrar($db,$t,$id,'cuenta',(string)$h['embudo_id'],(string)$h['etapa_id'],$destino,'',['sistema',null,'Aviso automático'],$nota);
   $db->run('UPDATE agora_cuenta_oportunidades SET etapa_id=? WHERE tenant_id=? AND ghl_id=?',[$destino,$t,$id]);
  }catch(\Throwable){$fin('');return ['manual_review',$nota.' No se pudo pasar a «Seguimiento».'];}
  return [$dudoso?'manual_review':'done',$nota];
 }
 /** @return array{0:string,1:bool} lo que se anota y si el envío quedó sin confirmar */
 private static function enviar(DB $db,array $config,int $t,array $aj,string $contacto,string $nombre,int $job):array{
  if($contacto==='')return ['La oportunidad no tiene contacto: no se envió mensaje.',false];
  if($aj['canal']==='flujo'&&$aj['flujo']==='')return ['Falta elegir la plantilla: no se envió mensaje.',false];
  try{
   $c=MotorMobile::conexion($db,$config,$t);
   if($aj['canal']==='flujo'){
    require_once dirname(__DIR__,3).'/motor/src/WhatsappFlows.php';
    (new \WhatsappFlows())->send($c,['contactId'=>$contacto,'id'=>''],$aj['flujo'],"noasistio-$t-$job",['nombre'=>'Aviso automático']);return ['Se pidió la plantilla de WhatsApp.',false];
   }
   $texto=str_replace('{nombre}',explode(' ',trim($nombre))[0],$aj['texto']);if(trim($nombre)==='')$texto=preg_replace('/\s+,/u',',',$texto);
   $r=(new \GhlGateway())->execute($c,fn(\GhlClient $cl):array=>$cl->sendMessage(['type'=>'WhatsApp','contactId'=>$contacto,'message'=>$texto]),false);
   return empty($r['messageId'])?['El envío del WhatsApp quedó sin confirmar.',true]:['Se envió el WhatsApp.',false];
  }catch(\GhlCooldown){return ['No se pudo enviar el WhatsApp en ese momento.',false];}
  catch(\GhlApiException $e){return $e->status>=500?['El envío del WhatsApp quedó sin confirmar.',true]:['No se aceptó el WhatsApp. Si pasaron más de 24 horas desde su último mensaje, hace falta una plantilla.',false];}
  catch(\Throwable $e){return $e instanceof \FlowProblem?[$e->getMessage(),$e->reason==='send_unknown']:['El envío del WhatsApp quedó sin confirmar.',true];}
 }
}
