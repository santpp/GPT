<?php
/* © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt. */
declare(strict_types=1);
namespace Agora\Services;
use Agora\Core\{DB,Http,MotorMobile};
/**
 * 2.50.15 · Pipeline de 8 etapas (módulo opcional «etapasPipeline», idea del colega).
 * La administración dice a cuál de las 8 equivale cada etapa de su embudo. Nunca se renombra, junta ni mueve nada:
 * el embudo y las tarjetas siguen como estaban, y con el módulo apagado nada de esto corre.
 */
final class EtapasPipeline {
 public const MODULO='etapasPipeline',AJUSTE='etapas.mapa',LEIDO='etapas.leido';
 public const LISTA=['nuevo'=>'Nuevo lead','contactado'=>'Contactado','calificado'=>'Calificado','agendada'=>'Llamada agendada','asistio'=>'Asistió','no_asistio'=>'No asistió','seguimiento'=>'Seguimiento','cerrado'=>'Cerrado'];
 /** Puntos que se dan por alcanzados al entrar a cada etapa. «No asistió» nunca cuenta como «Asistió». */
 private const HITOS=['calificado'=>['calificado_en'],'agendada'=>['calificado_en','agendado_en'],'asistio'=>['calificado_en','agendado_en','asistio_en'],
  'no_asistio'=>['calificado_en','agendado_en','no_asistio_en'],'seguimiento'=>['calificado_en'],'cerrado'=>['calificado_en','agendado_en','asistio_en']];
 private const EXIGE_VALOR=['calificado','agendada','asistio','seguimiento','cerrado'];
 public static function activo(DB $db,int $t):bool{return $t>0&&!in_array(self::MODULO,\Agora\Security\Modulos::deAgencia($db,$t),true);}
 public static function ahora():string{return gmdate('Y-m-d H:i:s');}
 public static function iso(?string $v):?string{return $v?str_replace(' ','T',substr($v,0,19)).'Z':null;}
 public static function origen(DB $db,int $t):string{return MotorMobile::conectada($db,$t)?'cuenta':'local';}
 public static function fecha(mixed $v):?string{
  if($v===null||$v==='')return null;$mal=fn()=>Http::fail('Revisa la fecha y la hora de la llamada.',422);
  if(!is_string($v)||!preg_match('/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d{1,6})?)?(Z|[+-]\d{2}:\d{2})$/D',$v)||!checkdate((int)substr($v,5,2),(int)substr($v,8,2),(int)substr($v,0,4)))$mal();
  try{$d=(new \DateTimeImmutable($v))->setTimezone(new \DateTimeZone('UTC'));}catch(\Throwable){$mal();}
  if((int)$d->format('Y')<2000||(int)$d->format('Y')>2100)$mal();return $d->format('Y-m-d H:i:s');
 }
 /* ---------- Qué etapa del embudo es cada una de las 8 ---------- */
 public static function mapas(DB $db,int $t):array{$m=$db->setting($t,self::AJUSTE,[]);return is_array($m)?$m:[];}
 public static function mapa(DB $db,int $t,string $embudo):array{$m=self::mapas($db,$t)[$embudo]??[];return is_array($m)?array_filter($m,fn($s)=>isset(self::LISTA[$s])):[];}
 public static function sugerir(array $etapas):array{
  $reglas=['no_asistio'=>'/no asist|no show|noshow|ausent|no se present|no vino/','cerrado'=>'/ganad|cerrad|cierre|pagad|^pago|matricul|inscrito/','nuevo'=>'/^nuev|lead|entrante|prospecto|sin contactar/',
   'asistio'=>'/asisti|realizad|atendid|hecha/','agendada'=>'/agend|cita|llamada|entrevista|reunion|demo|visita/','calificado'=>'/calific|evalua|diagnost|interesad/',
   'seguimiento'=>'/seguim|propuesta|negoci|cotiz|pendiente/','contactado'=>'/contact|conversaci|escrib|respond/'];
  $out=[];foreach($etapas as $e){$n=strtr(mb_strtolower((string)$e['name']),['á'=>'a','é'=>'e','í'=>'i','ó'=>'o','ú'=>'u']);foreach($reglas as $s=>$rx)if(!in_array($s,$out,true)&&preg_match($rx,$n)){$out[(string)$e['id']]=$s;break;}}
  return $out;
 }
 public static function guardarMapa(DB $db,int $t,array $embudos,array $b):void{
  $id=Http::text($b,'embudo',80);$e=null;foreach($embudos as $x)if($x['id']===$id)$e=$x;if(!$e)Http::fail('Ese embudo ya no existe. Actualiza la pantalla.',422);
  $in=$b['etapas']??null;if(!is_array($in))Http::fail('Faltan las etapas.',422);$reales=array_column($e['stages'],'id');$m=[];
  foreach($in as $sid=>$slug){$sid=(string)$sid;if($slug===''||$slug===null)continue;
   if(!in_array($sid,$reales,true))Http::fail('Una de las etapas ya no existe. Actualiza la pantalla.',422);if(!is_string($slug)||!isset(self::LISTA[$slug]))Http::fail('Etapa inválida.',422);
   if(in_array($slug,$m,true))Http::fail('«'.self::LISTA[$slug].'» quedó en dos etapas. Va en una sola.',422);$m[$sid]=$slug;}
  $todos=self::mapas($db,$t);$todos[$id]=$m;$db->saveSetting($t,self::AJUSTE,$todos);
  foreach($m as $sid=>$slug)$db->run('UPDATE agora_etapas_hitos SET etapa_slug=? WHERE tenant_id=? AND embudo_id=? AND etapa_id=?',[$slug,$t,$id,$sid]);
 }
 /* ---------- Cambios de etapa ---------- */
 public static function fila(DB $db,int $t,string $id):?array{return $db->one('SELECT * FROM agora_etapas_hitos WHERE tenant_id=? AND oportunidad_id=?',[$t,$id]);}
 public static function asegurar(DB $db,int $t,string $id,string $origen,string $embudo,string $etapa):array{
  $db->run('INSERT IGNORE INTO agora_etapas_hitos(tenant_id,oportunidad_id,origen,embudo_id,etapa_id,etapa_slug) VALUES(?,?,?,?,?,?)',[$t,$id,$origen,$embudo,$etapa,self::mapa($db,$t,$embudo)[$etapa]??null]);
  return self::fila($db,$t,$id);
 }
 /** Lo que pide la etapa destino. Las automatizaciones no pasan por aquí. */
 public static function validar(?string $slug,?string $llamada,float $valor):void{
  if($slug==='agendada'&&!$llamada)Http::fail('Para pasar a «Llamada agendada» indica la fecha y la hora de la llamada.',422);
  if(in_array($slug,self::EXIGE_VALOR,true)&&$valor<=0)Http::fail('Para pasar a «'.self::LISTA[$slug].'» indica el valor de la oportunidad.',422);
 }
 /** $quien: ['usuario'|'cuenta'|'sistema', ?id, nombre]. Si ya estaba en esa etapa no hace nada. */
 public static function registrar(DB $db,int $t,string $id,string $origen,string $embudo,string $de,string $a,string $nombre,array $quien,string $nota=''):void{
  if($a===''||$de===$a)return;
  $db->transaction(function()use($db,$t,$id,$origen,$embudo,$de,$a,$nombre,$quien,$nota){
   $h=self::asegurar($db,$t,$id,$origen,$embudo,$de);$mapa=self::mapa($db,$t,$embudo);$slug=$mapa[$a]??null;$ahora=self::ahora();
   $sets='';$args=[];foreach(array_unique([...self::HITOS[$h['etapa_slug']??'']??[],...self::HITOS[$slug??'']??[]]) as $c)if($h[$c]===null){$sets.=",$c=?";$args[]=$ahora;}
   $db->run('UPDATE agora_etapas_hitos SET embudo_id=?,etapa_id=?,etapa_slug=?,cambiada_en=?,aviso_job=NULL'.$sets.' WHERE tenant_id=? AND oportunidad_id=?',[$embudo,$a,$slug,$ahora,...$args,$t,$id]);
   $db->run('INSERT INTO agora_etapas_cambios(tenant_id,oportunidad_id,de_etapa,a_etapa,a_slug,a_nombre,usuario_id,origen,autor,nota,creado_en) VALUES(?,?,?,?,?,?,?,?,?,?,?)',[$t,$id,$de?:null,$a,$slug,mb_substr($nombre,0,190),$quien[1],$quien[0],mb_substr($quien[2],0,120),mb_substr($nota,0,400),$ahora]);
   if($h['aviso_job']!==null)AvisoNoAsistio::cancelar($db,(int)$h['aviso_job']);
   if($slug==='no_asistio'&&$quien[0]!=='sistema')AvisoNoAsistio::programar($db,$t,$id);
  });
 }
 /* ---------- Tablero ---------- */
 public static function tablero(DB $db,int $t,array $b,array $user):array{
  if(!is_array($b['stages']??null))return $b;
  $origen=self::origen($db,$t);$pid=(string)($b['pipelineId']??'');$mapa=self::mapa($db,$t,$pid);$ids=[];
  foreach($b['stages'] as $s)foreach($s['items'] as $i)$ids[]=(string)$i['id'];
  $h=$viejas=[];
  foreach(array_chunk($ids,200) as $ch){$in=implode(',',array_fill(0,count($ch),'?'));
   foreach($db->all("SELECT * FROM agora_etapas_hitos WHERE tenant_id=? AND oportunidad_id IN ($in)",[$t,...$ch]) as $r)$h[$r['oportunidad_id']]=$r;
   if($origen==='cuenta')foreach($db->all("SELECT ghl_id,embudo_id,etapa_id FROM agora_cuenta_oportunidades WHERE tenant_id=? AND ghl_id IN ($in)",[$t,...$ch]) as $r)$viejas[$r['ghl_id']]=$r;}
  $reciente=gmdate('Y-m-d H:i:s',time()-90);
  foreach($b['stages'] as &$s){$sid=(string)($s['id']??'');$s['slug']=$mapa[$sid]??null;
   foreach($s['items'] as &$i){$id=(string)$i['id'];$f=$h[$id]??null;$antes=$f['etapa_id']??$viejas[$id]['etapa_id']??'';
    // Lo que se movió fuera de Ágora se anota al verlo. Lo que se acaba de mover aquí se respeta: el tablero puede venir con un minuto de retraso.
    if($origen==='cuenta'&&$sid!==''&&$antes!==''&&$antes!==$sid&&!($f&&$f['cambiada_en']>$reciente)){self::registrar($db,$t,$id,$origen,$pid,$antes,$sid,(string)$s['name'],['cuenta',null,'La cuenta']);$f=self::fila($db,$t,$id);}
    $i['llamadaEn']=self::iso($f['llamada_en']??null);$i['notas']=(string)($f['notas']??'');$i['noAsistio']=($f['no_asistio_en']??null)!==null;$i['avisoPendiente']=($f['aviso_job']??null)!==null;}
   unset($i);}
  unset($s);
  if($origen==='cuenta'&&empty($b['partial'])&&empty($b['restricted'])&&$pid!==''){$l=$db->setting($t,self::LEIDO,[]);$l=is_array($l)?$l:[];$l[$pid]=self::ahora();$db->saveSetting($t,self::LEIDO,$l);}
  $b['etapas8']=['ubicadas'=>count($mapa),'puedeConfigurar'=>in_array($user['role']??'',['MASTER','SUPERADMIN','ADMIN'],true),'conectada'=>$origen==='cuenta'];
  return $b;
 }
 /** Subcuenta conectada, antes de escribir: valida la etapa destino. Devuelve lo que necesita despues(). */
 public static function antes(DB $db,int $t,string $ruta,array $in):array{
  $id=(string)($_GET['opportunityId']??'');$op=$id!==''?(new Espejo($db,$t))->op($id):null;$h=$id!==''?self::fila($db,$t,$id):null;
  $pid=(string)($in['pipelineId']??$h['embudo_id']??$op['embudo_id']??'');$a=is_string($in['pipelineStageId']??null)?$in['pipelineStageId']:'';$de=(string)($h['etapa_id']??$op['etapa_id']??'');
  if($a!==''&&$a!==$de&&$ruta==='workspace/opportunity/edit'&&!in_array($in['status']??'open',['lost','abandoned'],true))self::validar(self::mapa($db,$t,$pid)[$a]??null,$h['llamada_en']??null,is_numeric($in['monetaryValue']??null)?(float)$in['monetaryValue']:(float)($op['valor']??0));
  return ['id'=>$id,'pid'=>$pid,'de'=>$de,'a'=>$a,'in'=>$in];
 }
 public static function despues(DB $db,int $t,array $user,array $cx,array $r):void{
  if(($r['state']??'')!=='accepted'||$cx['id']==='')return;$in=$cx['in'];
  // El espejo se pone al día ya: una perdida deja de salir en el tablero y nadie más lo corregiría.
  $sets=[];$args=[];foreach(['pipelineId'=>'embudo_id','pipelineStageId'=>'etapa_id','status'=>'estado'] as $k=>$c)if(is_string($in[$k]??null)&&$in[$k]!==''){$sets[]="$c=?";$args[]=$in[$k];}
  if(is_numeric($in['monetaryValue']??null)){$sets[]='valor=?';$args[]=round((float)$in['monetaryValue'],2);}
  if($sets)$db->run('UPDATE agora_cuenta_oportunidades SET '.implode(',',$sets).' WHERE tenant_id=? AND ghl_id=?',[...$args,$t,$cx['id']]);
  self::registrar($db,$t,$cx['id'],'cuenta',$cx['pid'],$cx['de'],$cx['a'],'',['usuario',(int)$user['id'],(string)($user['name']??'')]);
 }
 public static function historial(DB $db,int $t,string $id):array{
  return array_map(fn($r)=>['etapa'=>$r['a_slug']?self::LISTA[$r['a_slug']]:($r['a_nombre']?:'Otra etapa'),'origen'=>$r['origen'],'por'=>$r['autor'],'nota'=>$r['nota'],'en'=>self::iso($r['creado_en'])],
   $db->all('SELECT * FROM agora_etapas_cambios WHERE tenant_id=? AND oportunidad_id=? ORDER BY id DESC LIMIT 50',[$t,$id]));
 }
 /* ---------- Resumen ---------- */
 /** De las oportunidades que entraron en el período, hasta dónde llegaron. $dueno: solo las de esa persona. */
 public static function resumen(DB $db,int $t,string $pid,string $desde,string $hasta,?string $dueno):array{
  $utc=function(string $d,int $mas=0){$x=\DateTimeImmutable::createFromFormat('!Y-m-d',$d,new \DateTimeZone('America/Caracas'));if(!$x||$x->format('Y-m-d')!==$d)Http::fail('Revisa las fechas del período.',422);return $x->modify("+$mas day")->setTimezone(new \DateTimeZone('UTC'))->format('Y-m-d H:i:s');};
  $a=$utc($desde);$z=$utc($hasta,1);if($a>=$z)Http::fail('La fecha «desde» es posterior a «hasta».',422);
  $flags=implode(',',array_map(fn($c)=>"SUM(h.$c IS NOT NULL) $c",['calificado_en','agendado_en','asistio_en','no_asistio_en']));
  if(self::origen($db,$t)==='cuenta'){
   $leido=$db->setting($t,self::LEIDO,[])[$pid]??'2000-01-01 00:00:00';
   $sql="SELECT o.etapa_id e,o.estado s,o.leido_en>=? al_dia,COUNT(*) n,SUM(o.valor) v,$flags FROM agora_cuenta_oportunidades o LEFT JOIN agora_etapas_hitos h ON h.tenant_id=o.tenant_id AND h.oportunidad_id=CONVERT(o.ghl_id USING utf8mb4) COLLATE utf8mb4_unicode_ci WHERE o.tenant_id=? AND o.embudo_id=? AND COALESCE(o.creada_en,o.leido_en)>=? AND COALESCE(o.creada_en,o.leido_en)<?";
   $args=[$leido,$t,$pid,$a,$z];if($dueno!==null){$sql.=' AND o.asignado_a=?';$args[]=$dueno;}
  }else{
   $j=fn($k)=>"JSON_UNQUOTE(JSON_EXTRACT(r.data,'$.$k'))";
   $sql="SELECT {$j('pipelineStageId')} e,r.status s,1 al_dia,COUNT(*) n,SUM(COALESCE({$j('monetaryValue')},0)) v,$flags FROM agora_records r LEFT JOIN agora_etapas_hitos h ON h.tenant_id=r.tenant_id AND h.oportunidad_id=CONVERT(r.uid USING utf8mb4) COLLATE utf8mb4_unicode_ci WHERE r.tenant_id=? AND r.kind='opportunity' AND {$j('pipelineId')}=? AND {$j('dateAdded')}>=? AND {$j('dateAdded')}<?";
   $args=[$t,$pid,str_replace(' ','T',$a),str_replace(' ','T',$z)];if($dueno!==null){$sql.=' AND r.owner_id=?';$args[]=$dueno;}
  }
  $mapa=self::mapa($db,$t,$pid);$leads=$cerr=0;$dinero=0.0;$p=['calificado_en'=>0,'agendado_en'=>0,'asistio_en'=>0,'no_asistio_en'=>0];$hoy=array_fill_keys(array_keys(self::LISTA),0);
  foreach($db->all($sql.' GROUP BY e,s,al_dia',$args) as $r){
   $n=(int)$r['n'];$slug=$mapa[(string)$r['e']]??null;$cerrada=$r['s']==='won'||($slug==='cerrado'&&$r['s']==='open');$leads+=$n;
   if($cerrada){$cerr+=$n;$dinero+=(float)$r['v'];$hoy['cerrado']+=$n;}elseif($r['s']==='open'&&$slug!==null&&$r['al_dia'])$hoy[$slug]+=$n;
   foreach($p as $c=>$_)$p[$c]+=in_array($c,self::HITOS[$cerrada?'cerrado':($slug??'')]??[],true)?$n:(int)$r[$c];
  }
  $pct=fn($x,$y)=>$y>0?(int)round($x*100/$y):0;$ns=$p['no_asistio_en'];
  return ['leads'=>$leads,'calificados'=>$p['calificado_en'],'agendadas'=>$p['agendado_en'],'asistieron'=>$p['asistio_en'],'noAsistieron'=>$ns,'cerrados'=>$cerr,'dinero'=>round($dinero,2),'asistencia'=>$pct($p['asistio_en'],$p['asistio_en']+$ns),
   'etapas'=>array_map(fn($k)=>['slug'=>$k,'nombre'=>self::LISTA[$k],'n'=>$hoy[$k],'pct'=>$pct($hoy[$k],$leads),'ubicada'=>in_array($k,$mapa,true)],array_keys(self::LISTA))];
 }
}
