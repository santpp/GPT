<?php
/* © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt. */
declare(strict_types=1);
namespace Agora\Controllers;
use Agora\Core\{DB,Http};use Agora\Security\Auth;use Agora\Services\{Records,Pdf,ConvenioPdf,IesoPdf,StreamingNetPdf,Plantillas,FlujoFirma};
/**
 * Convenios de pago. 2.36.0 · Contratos dentro de Ágora con el motor de ASOCIM (reglas de cálculo, PDF con su diseño,
 * firma del cliente en tres lugares y firma y sello del jefe de ventas). Los convenios anteriores (sin «formato»)
 * siguen con su documento simple.
 */
final class Contracts {
 public const MESES=['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
 private const UNIDADES=['cero','uno','dos','tres','cuatro','cinco','seis','siete','ocho','nueve','diez','once','doce','trece','catorce','quince','dieciséis','diecisiete','dieciocho','diecinueve','veinte','veintiuno','veintidós','veintitrés','veinticuatro','veinticinco','veintiséis','veintisiete','veintiocho','veintinueve'];
 public Records $r;public function __construct(public DB $db,public Auth $auth){$this->r=new Records($db,$auth);}
 public static function cents(mixed $v):int{if(!is_scalar($v)||!preg_match('/^\d{1,9}(?:\.\d{1,2})?$/D',(string)$v))Http::fail('Monto inválido. Usa punto decimal.');$p=explode('.',(string)$v);return (int)$p[0]*100+(int)str_pad($p[1]??'',2,'0');}
 public static function money(int $c):string{return intdiv($c,100).'.'.str_pad((string)($c%100),2,'0',STR_PAD_LEFT);}
 /**
  * Reglas de ASOCIM (motor inicial): precio = cuota × meses. 1 cuota vence el 30; 2 cuotas el 15 y el 30;
  * 4 cuotas los viernes elegidos del mes (1.º a 5.º). Sin día 30, el último del mes. La última parte se queda con el redondeo.
  * El descuento (%) se aplica a la cuota del primer mes. Total = cuotas + cargos (inscripción).
  */
 public static function calculate(array $b):array{
  $monthly=self::cents($b['cuota']??0);if($monthly===0)Http::fail('La cuota debe ser mayor que cero.');$months=Http::integer($b['meses']??0,1,20);$year=Http::integer($b['anio']??0,2000,2100);$month=Http::integer($b['mes']??0,1,12);$per=Http::integer($b['cuotas_por_mes']??1,1,4);if(!in_array($per,[1,2,4],true))Http::fail('Frecuencia no válida.');$discount=self::cents($b['descuento']??0);if($discount>10000)Http::fail('Descuento fuera de rango.');
  $viernes=[1,2,3,4];if($per===4&&isset($b['viernes'])){$v=$b['viernes'];if(!is_array($v)||count($v)!==4)Http::fail('Elige cuatro viernes del mes.');$viernes=[];foreach($v as $x){$x=Http::integer($x,1,5);if(in_array($x,$viernes,true))Http::fail('Elige cuatro viernes distintos.');$viernes[]=$x;}sort($viernes);}
  $charges=$b['cargos']??[];if(!is_array($charges)||count($charges)>30)Http::fail('Cargos inválidos.');$totalCharges=0;$clean=[];foreach($charges as $c){if(!is_array($c))Http::fail('Cargos inválidos.');$amount=self::cents($c['monto']??0);if($amount===0)continue;$totalCharges+=$amount;$clean[]=['concepto'=>Http::text($c,'concepto',150),'monto'=>self::money($amount)];}
  $installments=[];$sum=0;$n=0;
  for($i=0;$i<$months;$i++){
   $base=(new \DateTimeImmutable(sprintf('%04d-%02d-01',$year,$month)))->modify("+$i months");$ult=(int)$base->format('t');
   if($per===4){$pv=1+(5-(int)$base->format('w')+7)%7;$days=array_map(fn($o)=>$pv+7*($o-1),$viernes);}else $days=$per===2?[15,30]:[30];
   $monthAmount=$monthly-($i===0?(int)round($monthly*$discount/10000):0);$part=intdiv($monthAmount,$per);
   foreach($days as $j=>$day){$value=$part+($j===$per-1?$monthAmount-$part*$per:0);$sum+=$value;$installments[]=['numero'=>++$n,'mes'=>$i+1,'vencimiento'=>$base->format('Y-m-').str_pad((string)min($day,$ult),2,'0',STR_PAD_LEFT),'monto'=>self::money($value)];}
  }
  return ['precio_curso'=>self::money($monthly*$months),'cargos'=>$clean,'total_a_pagar'=>self::money($sum+$totalCharges),'cuotas'=>$installments,'moneda'=>'USD',
   'terminos'=>['cuota'=>self::money($monthly),'meses'=>$months,'anio'=>$year,'mes'=>$month,'cuotas_por_mes'=>$per,'viernes'=>$per===4?$viernes:null,'descuento'=>self::money($discount)]];
 }
 public function listing():array{$p=$this->r->page('contract');$rows=array_map(fn($d)=>['uid'=>$d['uid'],'cliente'=>$d['cliente']['nombre'],'correo'=>$d['cliente']['correo'],'estado'=>$d['estado'],'version'=>$d['contractVersion'],'creado_en'=>$d['creado_en'],'visto'=>($d['visto']['version']??0)==$d['contractVersion']?$d['visto']['en']:null],$p['items']);return ['contratos'=>$rows]+$p;}
 public function detail(string $id):array{$d=$this->r->payload($this->r->get('contract',$id));$d['version']=$d['contractVersion'];$d['pdfs']=['enviado'=>$d['estado']!=='BORRADOR','firmado'=>$d['estado']==='FIRMADO','administrativo'=>self::tienePosfirma($d),'original'=>$d['estado']==='FIRMADO'&&(isset($d['observacionVigente'])||!empty($d['observacionesPosfirma']))];$d['observaciones']=self::observacionTexto($d);$d['enlace']=null;$d['enlace_guardable']=true;
  if(isset($d['signature']['imagen'])){$d['signature']['conImagen']=true;unset($d['signature']['imagen']);} // la imagen solo va en el PDF
  return $d;}
 private static function cliente(mixed $c):array{if(!is_array($c))Http::fail('Cliente inválido.');
  $out=['nombre'=>Http::text($c,'nombre',190),'correo'=>Http::email($c),'cedula'=>Http::text($c,'cedula',40),'telefono'=>Http::text($c,'telefono',40,false)];
  if(isset($c['contact_id'])&&is_string($c['contact_id'])&&preg_match('/^[A-Za-z0-9_-]{1,64}$/D',$c['contact_id']))$out['contact_id']=$c['contact_id'];return $out;}
 public function create(array $b):array{$this->auth->write();
  // 2.37.0 · Cada subcuenta usa la plantilla que eligió la agencia.
  $pl=Plantillas::de($this->db,(int)$this->auth->tenant);if(!$pl)Http::fail('Esta subcuenta todavía no tiene plantilla de contrato. La elige la agencia en Agencia → Subcuenta → Módulos.',409);
  if($pl['id']==='streamingnet')return $this->createStreamingNet($b);
  if($pl['id']==='ieso')return $this->createIeso($b,$pl);
  $client=self::cliente($b['cliente']??null);$course=$b['curso']??[];if(!is_array($course))Http::fail('Datos del curso inválidos.');$start=Http::period($course['mes_inicio']??'');
  $cargos=is_array($course['cargos']??null)?$course['cargos']:[];if(isset($course['inscripcion'])&&(string)$course['inscripcion']!==''&&(string)$course['inscripcion']!=='0')$cargos=[['concepto'=>'Inscripción','monto'=>$course['inscripcion']],...array_filter($cargos,fn($c)=>is_array($c)&&!preg_match('/^inscripci/i',(string)($c['concepto']??'')))];
  $calc=self::calculate(['cuota'=>$course['cuota_mensual']??0,'meses'=>$course['meses']??0,'anio'=>substr($start,0,4),'mes'=>(int)substr($start,5,2),'cuotas_por_mes'=>$course['cuotas_por_mes']??1,'viernes'=>$course['viernes']??null,'descuento'=>$course['descuento']??'0','cargos'=>$cargos]);
  $uid=bin2hex(random_bytes(12));$d=['uid'=>$uid,'numero'=>$this->siguienteNumero(),'contractVersion'=>1,'estado'=>'BORRADOR','formato'=>'asocim','cliente'=>$client,'calculo'=>$calc,'descuento'=>$calc['terminos']['descuento'],'observaciones'=>Http::text($b,'observaciones',self::OBS_MAX,false),'creado_en'=>gmdate('Y-m-d H:i:s'),'creadoPor'=>(string)($this->auth->user['name']??'')];
  if(isset($b['venta'])&&is_string($b['venta'])&&preg_match('/^[A-Za-z0-9_-]{6,64}$/D',$b['venta']))$d['venta']=$b['venta'];
  $this->r->save('contract',$uid,$d,$client['nombre'].' '.$client['correo'],'BORRADOR');$this->auth->audit('convenio.crear','contrato',$uid,['venta'=>$d['venta']??null]);return ['uid'=>$uid];}
 public function mutate(string $id,string $action,array $b):array{
  $this->auth->write();
  $lock='agora-firma:'.$this->auth->tenant.':'.$id;
  if(!(int)($this->db->one('SELECT GET_LOCK(?,0) AS ok',[$lock])['ok']??0))Http::fail('Ya se está procesando este documento.',409);
  try{return $this->mutar($id,$action,$b);}
  finally{$this->db->one('SELECT RELEASE_LOCK(?) AS ok',[$lock]);}
 }
 private function mutar(string $id,string $action,array $b):array{
  $row=$this->r->get('contract',$id,true);$d=$this->r->payload($row);unset($d['version']);
  if($action==='observacion')return $this->observar($id,$d,$b);
  if($action==='cliente'){
   // Los datos se corrigen hasta la firma. Si el documento ya se envió, se crea una versión nueva y su enlace deja de servir.
   if($d['estado']==='FIRMADO')Http::fail('El documento ya fue firmado: sus datos no se pueden cambiar.',409);
   $antes=$d['cliente'];$d['cliente']=self::cliente($b)+array_intersect_key($d['cliente'],['contact_id'=>1]);
   $campos=array_values(array_filter(['nombre','cedula','telefono','correo'],static fn($k)=>($antes[$k]??'')!==($d['cliente'][$k]??'')));
   if(!$campos)return ['ok'=>true,'version'=>$d['contractVersion']];
   if($d['estado']!=='BORRADOR'){$d['contractVersion']++;$d['estado']='BORRADOR';unset($d['envio']);$this->revoke($id);}
   $this->auth->audit('convenio.datos_cliente','contrato',$id,['campos'=>$campos,'version'=>$d['contractVersion']]);
  }
  elseif($action==='editar'){if($d['estado']==='FIRMADO')return $this->editarPosfirma($id,$d,$b);if($d['estado']!=='BORRADOR')$d['contractVersion']++;
   if(self::streamingNet($d))$d['streamingnet']=self::datosStreamingNet(array_replace($d['streamingnet'],$b));
   elseif(self::ieso($d)){$d['calculo']=self::calculoIeso($b);$d['ieso']=self::iesoDatos($b,(string)($d['numero']??$d['ieso']['numero']??''));}else $d['calculo']=self::calculate($b);$d['descuento']=$d['calculo']['terminos']['descuento'];if(array_key_exists('observaciones',$b))$d['observaciones']=Http::text($b,'observaciones',self::OBS_MAX,false);$d['estado']='BORRADOR';unset($d['envio']);$this->revoke($id);}
  elseif($action==='revocar'){if($d['estado']==='FIRMADO')Http::fail('El convenio ya fue firmado.',409);$this->revoke($id);$d['estado']='REVOCADA';}
  elseif($action==='delete'){if($d['estado']!=='BORRADOR')Http::fail('Solo puedes eliminar borradores.',409);$this->r->delete('contract',$id);return ['ok'=>true];}
  elseif(in_array($action,['enviar','enlace'],true)){
   if(!in_array($d['estado'],['BORRADOR','ENVIADO']))Http::fail('Estado incompatible para generar enlace.',409);
   $tenant=(int)$this->auth->tenant;$flujo=new FlujoFirma($this->db,$this->auth);
   $automatico=$flujo->activo($tenant);
   if($action==='enviar'&&$automatico&&$d['estado']==='ENVIADO')Http::fail('Ya se preparó un enlace. Abre el documento para consultar el envío o generar otro enlace.',409);
   unset($d['ultimoFlujoFirma']);
   if($automatico)$d['ultimoFlujoFirma']=['estado'=>'incierto','motivo'=>'La solicitud todavía no tiene confirmación.'];
   // 2.36.0 · Al enviar se fijan quién lo envía (va en «POR ASOCIM C.A») y la fecha del cierre (Maracay, hora de Caracas).
   if($d['estado']==='BORRADOR'||!isset($d['envio']))$d['envio']=['staff'=>(string)($this->auth->user['name']??''),'fecha'=>(new \DateTimeImmutable('now',new \DateTimeZone('America/Caracas')))->format('Y-m-d')];
   // Las versiones ya enviadas conservan el contenido y la huella de su PDF original.
   if(self::asocim($d)&&$d['estado']==='BORRADOR')$d['observacionesEnPdf']=true;
   $d['estado']='ENVIADO';$token=bin2hex(random_bytes(32));$hash=hash('sha256',$token);$expires=gmdate('Y-m-d H:i:s',time()+7*86400);
   $this->db->transaction(function()use($id,$row,$tenant,$d,$hash,$expires){
    $this->revoke($id);
    $this->db->run('INSERT INTO agora_signatures(token_hash,tenant_id,contract_uid,contract_version,document_hash,expires_at) VALUES(?,?,?,?,?,?)',
     [$hash,$tenant,$id,$d['contractVersion'],self::huella($d),$expires]);
    $this->r->save('contract',$id,$d,$d['cliente']['nombre'].' '.$d['cliente']['correo'],$d['estado'],'',null,(int)$row['version']);
   });
   // 2.20.0 · El enlace se envía por correo al cliente, desde la propia subcuenta (respaldo: Correo de Ágora). Si no sale, queda para compartirlo a mano.
   $enlace=$this->auth->config['app_url'].'/firmar.html#'.$token;
   $empresa=(string)($this->db->one('SELECT name FROM agora_tenants WHERE id=?',[$this->auth->tenant])['name']??'Tu asesor');$cli=$d['cliente'];$vence=date('d/m/Y',strtotime($expires.' UTC'));$ob=self::esContrato($d)?'contrato':'convenio'; // 2.38.0 · IESO es «contrato»
   $resultado=$automatico?$flujo->solicitar($tenant,$d,$enlace,$expires,$hash,$ob):null;
   $envio=\Agora\Core\MotorMobile::correoCliente($this->db,$this->auth->config,(int)$this->auth->tenant,(string)$cli['correo'],(string)$cli['nombre'],
    "Tu $ob con $empresa para firmar","Tu $ob está listo",'Hola '.trim(explode(' ',(string)$cli['nombre'])[0]).". $empresa te envió el $ob para que lo revises y lo firmes en línea, desde el teléfono o la computadora.",
    ["Revisar y firmar el $ob",$enlace],"El enlace es personal y vence el $vence. Si no esperabas este correo, ignóralo.","Hola. $empresa te envió el $ob para revisarlo y firmarlo: $enlace (vence el $vence).");
   $d['ultimoEnvio']=['fecha'=>gmdate('c'),'correo'=>$cli['correo'],'enviado'=>$envio['enviado'],'via'=>$envio['via']??null,'motivo'=>$envio['motivo']??null];
   $this->db->transaction(function()use($id,$d,$resultado){
    $actual=$this->r->payload($this->r->get('contract',$id,true));
    if($actual['estado']!=='ENVIADO'||$actual['contractVersion']!==$d['contractVersion'])return;
    unset($actual['version']);
    $actual['ultimoEnvio']=$d['ultimoEnvio'];
    if($resultado)$actual['ultimoFlujoFirma']=$resultado;
    $this->r->save('contract',$id,$actual,$actual['cliente']['nombre'].' '.$actual['cliente']['correo'],$actual['estado']);
   });
   if($resultado)$this->auth->audit('convenio.flujo_firma','contrato',$id,['estado'=>$resultado['estado']]);
   $this->auth->audit($envio['enviado']?'convenio.correo':'convenio.correo_fallido','contrato',$id,['via'=>$envio['via']??null]);
   return ['enlace'=>$enlace,'vence'=>$expires,'flujoFirma'=>$resultado,'delivery'=>$envio['enviado']?'correo':'manual','correo'=>$cli['correo'],'via'=>$envio['via']??null,
    'message'=>$envio['enviado']?'Se envió el enlace a '.$cli['correo'].'.':'No se pudo enviar el correo: '.($envio['motivo']??'').' Comparte el enlace por otra vía.'];
  }else Http::fail('Acción desconocida.',404);
  $this->r->save('contract',$id,$d,$d['cliente']['nombre'].' '.$d['cliente']['correo'],$d['estado']);return ['ok'=>true,'version'=>$d['contractVersion']];
 }
 private const SN_IDENTIFICADORES=['numero'=>20,'factura'=>20,'abonado'=>20];
 private static function tienePosfirma(array $d):bool{
  return self::streamingNet($d)&&$d['estado']==='FIRMADO'&&!empty($d['streamingnetPosfirma']);
 }
 /** Los identificadores administrativos quedan fuera de los datos que cubre la firma. */
 private function editarPosfirma(string $id,array $d,array $b):array{
  if(!self::streamingNet($d))Http::fail('Un convenio firmado es inmutable; crea otro convenio.',409);
  if(array_diff_key($b,self::SN_IDENTIFICADORES))Http::fail('Después de firmar solo puedes editar los identificadores de StreamingNet.',409);
  $firmados=array_intersect_key($d['streamingnet'],self::SN_IDENTIFICADORES);
  $anteriores=array_replace($firmados,$d['streamingnetPosfirma']??[]);
  $actuales=$anteriores;
  foreach(array_intersect_key(self::SN_IDENTIFICADORES,$b) as $k=>$max)$actuales[$k]=Http::text($b,$k,$max,false);
  $cambios=array_diff_assoc($actuales,$anteriores);
  if($cambios){
   $posfirma=array_diff_assoc($actuales,$firmados);
   if($posfirma)$d['streamingnetPosfirma']=$posfirma;
   else unset($d['streamingnetPosfirma']);
   $this->r->save('contract',$id,$d,$d['cliente']['nombre'].' '.$d['cliente']['correo'],$d['estado']);
   $this->auth->audit('contrato.identificadores_posfirma','contract',$id,['campos'=>array_keys($cambios)]);
  }
  return ['ok'=>true,'version'=>$d['contractVersion']];
 }
 /**
  * 2.49.12 · La observación es un solo campo, editable antes y después de la firma. Lo que aceptó el cliente (`observaciones`)
  * no se toca al firmar: la edición posterior va en `observacionVigente`, con lo anterior en el historial.
  * `observacionesPosfirma` son las que se agregaban por separado hasta 2.49.11; se unen al texto y se conservan.
  */
 public const OBS_MAX=4000;
 private static function observacionTexto(array $d):string{
  if(isset($d['observacionVigente']))return (string)$d['observacionVigente']['texto'];
  return implode("\n\n",array_filter([trim((string)($d['observaciones']??'')),...array_map(static fn($n)=>trim((string)$n['texto']),$d['observacionesPosfirma']??[])],static fn($t)=>$t!==''));
 }
 private function observar(string $id,array $d,array $b):array{
  $texto=Http::text($b,'texto',self::OBS_MAX,false);$antes=self::observacionTexto($d);
  if($texto===$antes)return ['ok'=>true,'version'=>$d['contractVersion']];
  if($d['estado']==='FIRMADO'){
   $h=$d['observacionHistorial']??[];$v=$d['observacionVigente']??null;
   $h[]=['texto'=>$antes,'por'=>(string)($v['por']??''),'fecha'=>(string)($v['fecha']??'')];$d['observacionHistorial']=array_slice($h,-20);
   $d['observacionVigente']=['texto'=>$texto,'por'=>(string)($this->auth->user['name']??''),'fecha'=>gmdate('c')];
  }else{
   $huella=self::huella($d);$d['observaciones']=$texto;
   // Si el texto va en el documento que ya se envió, se crea una versión nueva y su enlace deja de servir.
   if($d['estado']!=='BORRADOR'&&(self::asocim($d)||self::huella($d)!==$huella)){$d['contractVersion']++;$d['estado']='BORRADOR';unset($d['envio']);$this->revoke($id);}
  }
  $this->r->save('contract',$id,$d,$d['cliente']['nombre'].' '.$d['cliente']['correo'],$d['estado']);
  $this->auth->audit('contrato.observacion','contract',$id,['firmado'=>$d['estado']==='FIRMADO','version'=>$d['contractVersion']]);
  return ['ok'=>true,'version'=>$d['contractVersion']];
 }
 /**
  * La observación vigente para el PDF firmado, que se genera de nuevo con la firma cada vez que cambia (sin marca de edición, pedido del usuario).
  * Mientras no se edite, no se imprime lo que solo era una nota interna de la ficha.
  */
 private static function observacionPdf(array $d):string{
  if(!isset($d['observacionVigente'])&&!(self::asocim($d)&&!empty($d['observacionesEnPdf'])))unset($d['observaciones']);
  return self::observacionTexto($d);
 }
 private function revoke(string $id):void{$this->db->run('UPDATE agora_signatures SET revoked_at=UTC_TIMESTAMP() WHERE tenant_id=? AND contract_uid=? AND revoked_at IS NULL',[$this->auth->tenant,$id]);}
 /** Documento de los convenios anteriores a 2.36.0 (texto simple). */
 public static function document(array $d,string $notas=''):string{$lines=['AGORA DIGITAL | Convenio de pago','Referencia: '.$d['uid'].' | Version: '.$d['contractVersion'],'Cliente: '.$d['cliente']['nombre'],'Identificacion: '.$d['cliente']['cedula'],'Correo: '.$d['cliente']['correo'],'Total USD: '.$d['calculo']['total_a_pagar'],'Calendario de cuotas:'];foreach($d['calculo']['cuotas'] as $q)$lines[]=$q['numero'].' | '.$q['vencimiento'].' | USD '.$q['monto'];foreach($d['calculo']['cargos'] as $c)$lines[]=$c['concepto'].' | USD '.$c['monto'];$lines[]='El cliente confirma los datos y acepta el calendario de pagos mostrado.';if(isset($d['signature'])){$lines[]='Aceptado por: '.$d['signature']['name'];$lines[]='Fecha UTC: '.$d['signature']['at'];$lines[]='Documento previo SHA-256: '.$d['signature']['documentHash'];}if($notas!=='')foreach(explode("\n","\nOBSERVACIONES\n".$notas) as $l)foreach(mb_str_split($l,90)?:[''] as $x)$lines[]=$x;return Pdf::make($lines);}
 private static function asocim(array $d):bool{return ($d['formato']??'')==='asocim';}
 private static function ieso(array $d):bool{return ($d['formato']??'')==='ieso';}
 /** Formatos con firma dibujada y PDF con diseño (los convenios anteriores a 2.36.0 no). */
 private static function conDiseno(array $d):bool{return self::asocim($d)||self::esContrato($d);}
 private static function streamingNet(array $d):bool{return ($d['formato']??'')==='streamingnet';}
 private static function esContrato(array $d):bool{return self::ieso($d)||self::streamingNet($d);}
 private static function datosStreamingNet(array $b):array{
  $x=[];
  foreach(self::SN_IDENTIFICADORES+['fecha'=>10,'representante'=>40,'direccion'=>140,'gps'=>60,'ont'=>2] as $k=>$max)$x[$k]=Http::text($b,$k,$max,false);
  if($x['fecha']!==''&&(!preg_match('/^(\d{4})-(\d{2})-(\d{2})$/D',$x['fecha'],$m)||!checkdate((int)$m[2],(int)$m[3],(int)$m[1])))Http::fail('Revisa la fecha de afiliación.');
  if(!in_array($x['ont'],['','si','no'],true))Http::fail('Revisa el respaldo de equipo.');
  foreach(['instalacion','mensualidad','puntos'] as $k){
   $valor=Http::text($b,$k,14,false);$x[$k]=$valor===''?'':self::money(self::cents($valor));
  }
  return $x;
 }
 private function createStreamingNet(array $b):array{
  $cliente=self::cliente($b['cliente']??null);
  if(!is_array($b['streamingnet']??null))Http::fail('Revisa los datos del contrato.');
  $x=self::datosStreamingNet($b['streamingnet']);$uid=bin2hex(random_bytes(12));
  $d=['uid'=>$uid,'contractVersion'=>1,'estado'=>'BORRADOR','formato'=>'streamingnet','cliente'=>$cliente,
   'streamingnet'=>$x,'calculo'=>['cuotas'=>[],'cargos'=>[]],'observaciones'=>Http::text($b,'observaciones',self::OBS_MAX,false),
   'creado_en'=>gmdate('Y-m-d H:i:s'),'creadoPor'=>(string)($this->auth->user['name']??'')];
  if(isset($b['venta'])&&is_string($b['venta'])&&preg_match('/^[A-Za-z0-9_-]{6,64}$/D',$b['venta']))$d['venta']=$b['venta'];
  $this->r->save('contract',$uid,$d,$cliente['nombre'].' '.$cliente['correo'],'BORRADOR');
  $this->auth->audit('convenio.crear','contrato',$uid,['plantilla'=>'streamingnet']);
  return ['uid'=>$uid];
 }
 /* ---------- 2.37.0 · IESO: contrato de afiliación odontológica (plan familiar o individual, afiliación + 12 cuotas) ---------- */
 public static function calculoIeso(array $b):array{
  $af=self::cents((string)($b['afiliacion']??'10'));$cuota=self::cents($b['cuota']??0);if($cuota===0)Http::fail('La cuota mensual debe ser mayor que cero.');
  $ini=(string)($b['inicio']??'');if(!preg_match('/^(\d{4})-(\d{2})-(\d{2})$/D',$ini,$m)||!checkdate((int)$m[2],(int)$m[3],(int)$m[1]))Http::fail('Escribe la fecha de la primera cuota.');
  $dia=(int)$m[3];$q=[];for($i=0;$i<12;$i++){$b0=(new \DateTimeImmutable("$m[1]-$m[2]-01"))->modify("+$i months");$q[]=['numero'=>$i+1,'mes'=>$i+1,'vencimiento'=>$b0->format('Y-m-').str_pad((string)min($dia,(int)$b0->format('t')),2,'0',STR_PAD_LEFT),'monto'=>self::money($cuota)];}
  $cargos=$af?[['concepto'=>'Afiliación','monto'=>self::money($af)]]:[];
  return ['precio_curso'=>self::money($cuota*12),'cargos'=>$cargos,'total_a_pagar'=>self::money($cuota*12+$af),'cuotas'=>$q,'moneda'=>'USD','terminos'=>['cuota'=>self::money($cuota),'meses'=>12,'afiliacion'=>self::money($af),'inicio'=>$ini]];
 }
 /** Plan, número y afiliados (hasta 3, solo en el plan familiar). */
 private static function iesoDatos(array $b,string $numero=''):array{
  $plan=(string)($b['plan']??'');if(!in_array($plan,['familiar','individual'],true))Http::fail('Elige el plan: familiar o individual.');
  $af=[];if($plan==='familiar'){$l=$b['afiliados']??[];if(!is_array($l)||count($l)>3)Http::fail('El plan familiar admite hasta 3 afiliados además del titular.');
   foreach($l as $a){if(!is_array($a))Http::fail('Afiliado inválido.');$n=Http::text($a,'nombre',120,false);$c=Http::text($a,'cedula',40,false);if($n===''&&$c==='')continue;if($n===''||$c==='')Http::fail('Cada afiliado lleva nombre y cédula.');$af[]=['nombre'=>$n,'cedula'=>$c];}}
  return ['plan'=>$plan,'numero'=>$numero,'afiliados'=>$af];
 }
 private function createIeso(array $b,array $pl):array{
  $client=self::cliente($b['cliente']??null);$calc=self::calculoIeso(is_array($b['ieso']??null)?$b['ieso']:[]);$x=self::iesoDatos(is_array($b['ieso']??null)?$b['ieso']:[]);
  $x['numero']=$this->siguienteNumero();
  $uid=bin2hex(random_bytes(12));$d=['uid'=>$uid,'numero'=>$x['numero'],'contractVersion'=>1,'estado'=>'BORRADOR','formato'=>'ieso','cliente'=>$client,'calculo'=>$calc,'ieso'=>$x,'observaciones'=>Http::text($b,'observaciones',self::OBS_MAX,false),'creado_en'=>gmdate('Y-m-d H:i:s'),'creadoPor'=>(string)($this->auth->user['name']??'')];
  if(isset($b['venta'])&&is_string($b['venta'])&&preg_match('/^[A-Za-z0-9_-]{6,64}$/D',$b['venta']))$d['venta']=$b['venta'];
  $this->r->save('contract',$uid,$d,$client['nombre'].' '.$client['correo'],'BORRADOR');$this->auth->audit('convenio.crear','contrato',$uid,['venta'=>$d['venta']??null,'plantilla'=>'ieso']);return ['uid'=>$uid];
 }
 /** 2.38.0 · Número de contrato correlativo por subcuenta (cada una con su propia serie: 0001, 0002…). Va en la
  * transacción de la petición: la fila del contador queda bloqueada hasta guardar. En ASOCIM se guarda pero no se muestra
  * (su formato no lo lleva). */
 private function siguienteNumero():string{
  $t=(int)$this->auth->tenant;$this->db->run("INSERT IGNORE INTO agora_settings(tenant_id,setting_key,data) VALUES(?,'contratos.numero','0')",[$t]);
  $r=$this->db->one("SELECT data FROM agora_settings WHERE tenant_id=? AND setting_key='contratos.numero' FOR UPDATE",[$t]);
  $n=(int)json_decode((string)($r['data']??'0'),true)+1;$this->db->saveSetting($t,'contratos.numero',$n);return str_pad((string)$n,4,'0',STR_PAD_LEFT);
 }
 /** 2.38.2 · El cliente abrió el enlace: queda «Visto» (una vez por versión) y se avisa a quien lleva el contrato y a la administración. */
 private function marcarVisto(array &$d,array $r,int $t):void{
  if((int)($d['visto']['version']??0)===(int)$d['contractVersion'])return;
  $d['visto']=['en'=>gmdate('c'),'version'=>(int)$d['contractVersion']];
  $this->db->run('UPDATE agora_records SET data=? WHERE seq=?',[DB::json($d),$r['seq']]);
  $this->avisar($d,$r,$t,'visto','El cliente abrió el enlace para revisarlo.');
 }
 /** Aviso en la campana (y push) para quien creó el contrato y para Admin/Supervisor de la subcuenta. */
 private function avisar(array $d,array $r,int $t,string $que,string $texto):void{
  $tit=(self::esContrato($d)?'Contrato ':'Convenio ').($que==='visto'?'visto':'firmado').': '.$d['cliente']['nombre'];$clave=$que.':'.$d['uid'].':'.($d['contractVersion']??1);
  \Agora\Services\Notificaciones::aRoles($this->db,$t,['ADMIN','SUPERVISOR'],'convenio.'.$que,$tit,$texto,'/contratos/'.$d['uid'],$clave);
  if(!empty($r['owner_id']))\Agora\Services\Notificaciones::crear($this->db,(int)$r['owner_id'],$t,'convenio.'.$que,$tit,$texto,'/contratos/'.$d['uid'],$clave);
 }
 /** Manda el documento firmado y el mismo con el certificado de firma, como adjuntos. Nunca lanza. */
 private function enviarCopias(array $d,array $r,int $t,string $token):array{
  $base=rtrim((string)($this->auth->config['app_url']??''),'/');$ob=self::esContrato($d)?'contrato':'convenio';$q='?token='.rawurlencode($token);
  $sin=$base."/api/sign/pdf/$ob-firmado.pdf$q&copia=documento";$con=$base."/api/sign/pdf/$ob-firmado-con-certificado.pdf$q";$adj=[$sin,$con];
  $empresa=(string)($this->db->one('SELECT name FROM agora_tenants WHERE id=?',[$t])['name']??'');$cli=$d['cliente'];$nom=trim(explode(' ',(string)$cli['nombre'])[0]);
  $out=['cliente'=>['enviado'=>false],'ejecutivo'=>['enviado'=>false]];
  try{$e=\Agora\Core\MotorMobile::correoCliente($this->db,$this->auth->config,$t,(string)$cli['correo'],(string)$cli['nombre'],"Tu $ob firmado con $empresa",ucfirst($ob).' firmado',
    "Hola $nom. Firmaste tu $ob con $empresa. Te adjuntamos el $ob firmado y el certificado de firma.",["Descargar con certificado",$con],
    'Los enlaces de descarga funcionan durante 30 días. Guarda los archivos adjuntos.',"Hola $nom. Firmaste tu $ob con $empresa. Documento firmado: $sin . Con el certificado de firma: $con",$adj);
   $out['cliente']=['enviado'=>(bool)$e['enviado'],'via'=>$e['via']??null,'motivo'=>$e['motivo']??null];}catch(\Throwable){}
  $u=!empty($r['owner_id'])?$this->db->one('SELECT name,email FROM agora_users WHERE id=?',[(int)$r['owner_id']]):null;
  if($u&&filter_var($u['email']??'',FILTER_VALIDATE_EMAIL)){
   try{$ok=\Agora\Core\MotorMobile::correo($this->db,$this->auth->config,(string)$u['email'],ucfirst($ob).' firmado: '.$cli['nombre'],ucfirst($ob).' firmado',
     $cli['nombre']." firmó el $ob".($empresa!==''?" de $empresa":'').'. Van adjuntos el documento firmado y el certificado de firma.',null,
     'Este correo es para el equipo de la subcuenta.',$cli['nombre']." firmó el $ob. Documento firmado: $sin . Con el certificado de firma: $con",['Ver en Ágora',$base.'/contratos/'.$d['uid']],$adj);
    $out['ejecutivo']=['enviado'=>$ok,'correo'=>$u['email']];}catch(\Throwable){$out['ejecutivo']=['enviado'=>false,'correo'=>$u['email']];}
  }
  return $out;
 }
 private static function usd(int $c):string{return 'USD '.number_format(intdiv($c,100),0,'','.').','.str_pad((string)($c%100),2,'0',STR_PAD_LEFT);}
 public static function variablesIeso(array $d):array{
  $k=$d['calculo'];$t=$k['terminos'];$x=$d['ieso']??[];$e=$x['empresa']??[];$af=self::cents($t['afiliacion']??'0');$cuota=self::cents($t['cuota']);
  $f=new \DateTimeImmutable($d['envio']['fecha']??'now',new \DateTimeZone('America/Caracas'));$raya=fn($v,$n)=>trim((string)$v)!==''?(string)$v:str_repeat('_',$n);
  $pal=$af%100===0&&$af<10000?self::palabras(intdiv($af,100)).' dólares estadounidenses ('.self::usd($af).')':self::usd($af);
  return ['numero'=>(string)($d['numero']??$x['numero']??''),'plan'=>(string)($x['plan']??''),'registro_fecha'=>$raya($e['registro_fecha']??'',12),'registro_numero'=>$raya($e['registro_numero']??'',10),'registro_tomo'=>$raya($e['registro_tomo']??'',7),
   'titular_nombre'=>mb_strtoupper((string)$d['cliente']['nombre']),'titular_cedula'=>(string)$d['cliente']['cedula'],'afiliados'=>array_map(fn($a)=>['nombre'=>mb_strtoupper($a['nombre']),'cedula'=>$a['cedula']],$x['afiliados']??[]),
   'monto_total'=>self::usd(self::cents($k['total_a_pagar'])).' (afiliación de '.self::usd($af).' y 12 cuotas mensuales de '.self::usd($cuota).')','afiliacion_texto'=>$pal,
   'fecha_dia'=>(string)(int)$f->format('j'),'fecha_mes'=>self::MESES[(int)$f->format('n')-1],'fecha_anio'=>$f->format('Y')];
 }
 /** Huella de lo que el cliente firma: los datos del convenio enviado (no cambia por la firma ni por los envíos). */
 public static function huella(array $d):string{
  if(!self::conDiseno($d)){$x=$d;unset($x['signature']);return hash('sha256',self::document($x));}
  if(self::streamingNet($d))return hash('sha256',json_encode(['uid'=>$d['uid'],'v'=>$d['contractVersion'],'cliente'=>$d['cliente'],
   'datos'=>$d['streamingnet'],'plantilla'=>hash_file('sha256',StreamingNetPdf::PLANTILLA)],JSON_UNESCAPED_UNICODE|JSON_THROW_ON_ERROR));
  if(self::ieso($d))return hash('sha256',json_encode(['uid'=>$d['uid'],'v'=>$d['contractVersion'],'datos'=>self::variablesIeso($d),'cuotas'=>$d['calculo']['cuotas'],'cargos'=>$d['calculo']['cargos']],JSON_UNESCAPED_UNICODE));
  return hash('sha256',json_encode(['uid'=>$d['uid'],'v'=>$d['contractVersion'],'datos'=>self::variables($d),'cuotas'=>$d['calculo']['cuotas'],'cargos'=>$d['calculo']['cargos']],JSON_UNESCAPED_UNICODE));
 }
 private static function palabras(int $n):string{if($n<=29)return self::UNIDADES[$n];$d=['','','','treinta','cuarenta','cincuenta','sesenta','setenta','ochenta','noventa'][intdiv($n,10)];return $d.($n%10?' y '.self::UNIDADES[$n%10]:'');}
 private static function dinero(int $c):string{$t=number_format(intdiv($c,100),0,'','.');return $c%100?$t.','.str_pad((string)($c%100),2,'0',STR_PAD_LEFT):$t;}
 private static function modalidad(int $p):string{return [1=>'1 Cuota Mensual',2=>'2 Cuotas Mensuales',4=>'4 Cuotas Mensuales'][$p]??"$p Cuotas Mensuales";}
 /** Variables de la plantilla del convenio (las mismas del motor inicial). */
 public static function variables(array $d,string $staff=''):array{
  $k=$d['calculo'];$t=$k['terminos']??null;$q=$k['cuotas']??[];
  $meses=(int)($t['meses']??($q?max(array_column($q,'mes')):1));$cpm=(int)($t['cuotas_por_mes']??max(1,(int)round(count($q)/max(1,$meses))));
  $cuota=isset($t['cuota'])?self::cents($t['cuota']):intdiv(self::cents($k['precio_curso']),max(1,$meses));
  [$y,$m]=$t?[(int)$t['anio'],(int)$t['mes']]:array_map('intval',array_slice(explode('-',(string)($q[0]['vencimiento']??gmdate('Y-m-d'))),0,2));
  $ins=0;foreach($k['cargos']??[] as $c)if(preg_match('/^inscripci/iu',(string)$c['concepto']))$ins+=self::cents($c['monto']);
  $f=new \DateTimeImmutable($d['envio']['fecha']??'now',new \DateTimeZone('America/Caracas'));
  $cr=[];for($i=0;$i<$meses;$i++){$x=(new \DateTimeImmutable(sprintf('%04d-%02d-01',$y,$m)))->modify("+$i months");$cr[]=['n'=>(string)($i+1),'mes'=>ucfirst(self::MESES[(int)$x->format('n')-1]),'anio'=>$x->format('Y'),'modalidad_mes'=>self::modalidad($cpm)];}
  $desc=rtrim(rtrim(str_replace('.',',',(string)($t['descuento']??$d['descuento']??'0')),'0'),',');
  return ['estudiante_nombre'=>mb_strtoupper((string)$d['cliente']['nombre']),'estudiante_cedula'=>(string)preg_replace('/\D/','',(string)$d['cliente']['cedula']),'estudiante_telefono'=>(string)($d['cliente']['telefono']??''),
   'meses'=>(string)$meses,'meses_texto'=>self::palabras(min(99,$meses)),'precio_curso'=>self::dinero(self::cents($k['precio_curso'])),'cuota_mensual'=>self::dinero($cuota),'inscripcion'=>self::dinero($ins),
   'mora'=>'10,00','mora_palabras'=>'DIEZ DÓLARES AMERICANOS','descuento_primera'=>$desc===''?'0':$desc,'modalidad'=>self::modalidad($cpm),'staff_nombre'=>(string)($d['envio']['staff']??$staff),
   'fecha_dia'=>(string)(int)$f->format('j'),'fecha_mes'=>self::MESES[(int)$f->format('n')-1],'fecha_anio'=>$f->format('Y'),'cronograma'=>$cr]
   + ((($d['estado']??'')==='BORRADOR'||!empty($d['observacionesEnPdf']))&&($d['observaciones']??'')!==''
    ? ['observaciones'=>$d['observaciones']] : []);
 }
 /** PDF del convenio. Con $firmado y la firma guardada, lleva la firma del cliente en sus tres lugares. */
 public static function pdf(array $d,bool $firmado=false,string $staff='',?string $logo=null,string $empresa='',bool $conCertificado=true,bool $conNotas=false):string{
  $notas=$conNotas?self::observacionPdf($d):'';
  if(!self::conDiseno($d))return self::document($firmado?$d:array_diff_key($d,['signature'=>1]),$notas);
  $img=null;$el='';if($firmado&&isset($d['signature'])){$img=isset($d['signature']['imagen'])?base64_decode((string)$d['signature']['imagen'],true):null;
   $el='Firmado electrónicamente por '.$d['signature']['name'].' el '.(new \DateTimeImmutable($d['signature']['at']))->setTimezone(new \DateTimeZone('America/Caracas'))->format('d/m/Y H:i').' (hora de Caracas)';}
  // 2.38.0 · El PDF firmado termina con el certificado de firma (y «Powered by Ágora Digital»).
  $cert=$firmado&&$conCertificado&&isset($d['signature'])?self::certificado($d,$empresa):null;
  if($cert!==null){
   // ASOCIM tiene su recuadro de Observaciones; las demás plantillas las llevan en una hoja antes del certificado.
   if(self::asocim($d)){if($conNotas){$d['observaciones']=$notas;$d['observacionesEnPdf']=true;}$cert['observaciones']=!empty($d['observacionesEnPdf'])&&($d['observaciones']??'')!=='';}
   elseif($notas!==''){$cert['notas']=$notas;$cert['observaciones']=true;}
  }
  if(self::streamingNet($d))return StreamingNetPdf::generar($d,$img?:null,$cert);
  if(self::ieso($d))return IesoPdf::generar(self::variablesIeso($d),$img?:null,$el,$logo,$cert);
  return ConvenioPdf::generar(self::variables($d,$staff),$img?:null,$el,$logo,$cert);
 }
 /** Datos del certificado de firma: documento, firmante y recorrido (creado, enviado, firmado). Horas de Caracas. */
 private static function certificado(array $d,string $empresa):array{
  $h=fn(?string $t)=>$t?(new \DateTimeImmutable($t,new \DateTimeZone('UTC')))->setTimezone(new \DateTimeZone('America/Caracas'))->format('d/m/Y H:i:s'):'—';
  $s=$d['signature'];$ue=$d['ultimoEnvio']??[];
  return ['titulo'=>Plantillas::titulo((string)($d['formato']??'')),'empresa'=>$empresa,'referencia'=>$d['uid'],'version'=>(string)($d['contractVersion']??1),
   'numero'=>self::ieso($d)?(string)($d['numero']??$d['ieso']['numero']??''):($d['streamingnet']['numero']??''),'huella'=>(string)($s['documentHash']??''),
   'firmante'=>(string)$s['name'],'cedula'=>(string)($d['cliente']['cedula']??''),'correo'=>(string)($d['cliente']['correo']??''),'ip'=>(string)($s['ip']??''),'navegador'=>(string)($s['navegador']??''),'firma'=>isset($s['imagen'])?base64_decode((string)$s['imagen'],true):null,
   'eventos'=>array_values(array_filter([['Creado',$h(isset($d['creado_en'])?str_replace(' ','T',$d['creado_en']).'Z':null),trim((string)($d['creadoPor']??''))],
    isset($ue['fecha'])?['Enviado para firmar',$h($ue['fecha']),!empty($ue['enviado'])?'Por correo a '.($ue['correo']??''):'Enlace compartido a mano']:null,
    ['Firmado',$h($s['at']),'Por '.$s['name'].($s['ip']??''?' desde '.$s['ip']:'')]]))];
 }
 /** Una firma dibujada (PNG en data URL): se valida y se vuelve a dibujar con GD para quitarle cualquier dato extra. */
 private static function firmaImagen(mixed $v):string{
  if(!is_string($v)||!preg_match('~^data:image/png;base64,([A-Za-z0-9+/=]+)$~D',$v,$m)||strlen($m[1])>600000)Http::fail('Dibuja tu firma en el recuadro.');
  $bin=base64_decode($m[1],true);$i=$bin?@getimagesizefromstring($bin):false;if(!$i||$i[2]!==IMAGETYPE_PNG||$i[0]<40||$i[1]<20||$i[0]>2400||$i[1]>1200)Http::fail('La firma no es válida. Vuelve a dibujarla.');
  $im=@imagecreatefromstring($bin);if(!$im)Http::fail('La firma no es válida. Vuelve a dibujarla.');
  if(!imageistruecolor($im))imagepalettetotruecolor($im);$w=imagesx($im);$h=imagesy($im);$tinta=0;for($y=0;$y<$h;$y+=2)for($x=0;$x<$w;$x+=2)if(((imagecolorat($im,$x,$y)>>24)&0x7f)<100)$tinta++;
  if($tinta<15){imagedestroy($im);Http::fail('Dibuja tu firma en el recuadro.');}
  imagealphablending($im,false);imagesavealpha($im,true);ob_start();imagepng($im,null,9);$png=(string)ob_get_clean();imagedestroy($im);return base64_encode($png);
 }
 /** 2.50.7 · Con la subcuenta suspendida, sus enlaces (ver, PDF, firmar y copia firmada) quedan en pausa; al reactivarla vuelven a servir. */
 private function enlaceEnPausa(int $tenant):void{if(\Agora\Services\Suspension::suspendida($this->db,$tenant))Http::fail('Este documento está en pausa por ahora. Escribe a quien te lo envió.',403);}
 private function firmaPendiente(string $method,string $token):array{
  if(!preg_match('/^[a-f0-9]{64}$/D',$token))Http::fail('Enlace inválido.',404);
  $s=$this->db->one('SELECT * FROM agora_signatures WHERE token_hash=? AND expires_at>UTC_TIMESTAMP() AND revoked_at IS NULL AND used_at IS NULL'.($method==='POST'?' FOR UPDATE':''),[hash('sha256',$token)]);if(!$s)Http::fail('Enlace vencido, usado o revocado.',410);$this->enlaceEnPausa((int)$s['tenant_id']);
  $r=$this->db->one("SELECT * FROM agora_records WHERE tenant_id=? AND kind='contract' AND uid=?".($method==='POST'?' FOR UPDATE':''),[$s['tenant_id'],$s['contract_uid']]);if(!$r)Http::fail('Convenio no disponible.',404);$d=json_decode($r['data'],true);if($d['contractVersion']!=(int)$s['contract_version']||$d['estado']!=='ENVIADO')Http::fail('Versión no disponible.',409);
  if(!hash_equals($s['document_hash'],self::huella($d)))Http::fail('El documento cambió. Solicita un enlace nuevo.',409);
  return [$s,$r,$d];
 }
 /** El PDF se puede ver dentro de Ágora («Verlo aquí»): mismo origen, nada más. */
 private static function cabecerasPdf():void{header('Content-Type: application/pdf');header('Cache-Control: no-store');header('X-Frame-Options: SAMEORIGIN');header("Content-Security-Policy: default-src 'none'; frame-ancestors 'self'");header('Cross-Origin-Resource-Policy: same-origin');}
 /** PDF para la pantalla: previa (borrador, con quien lo mira como remitente), enviado (sin firma) o firmado. */
 public function pdfDe(string $id,string $tipo):never{
  $d=$this->r->payload($this->r->get('contract',$id));if(in_array($tipo,['firmado','original'],true)&&$d['estado']!=='FIRMADO')Http::fail('No existe documento firmado.',404);
  if($tipo==='administrativo'){
   if(!self::tienePosfirma($d))Http::fail('No hay una copia administrativa para este contrato.',404);
   $d['streamingnet']=array_replace($d['streamingnet'],$d['streamingnetPosfirma']);
   self::cabecerasPdf();header('Content-Disposition: inline; filename="contrato-copia-administrativa-'.$id.'.pdf"');
   echo StreamingNetPdf::generar($d,null,null,true);exit;
  }
  self::cabecerasPdf();header('Content-Disposition: inline; filename="'.(self::streamingNet($d)?'contrato':'convenio').'-'.$id.'.pdf"');
  // «firmado» lleva la observación vigente; «original» es lo que aceptó el cliente.
  echo self::pdf($d,$tipo==='firmado'||$tipo==='original',(string)($this->auth->user['name']??''),Plantillas::logoSubcuenta($this->db,(int)$this->auth->tenant),(string)($this->db->one('SELECT name FROM agora_tenants WHERE id=?',[(int)$this->auth->tenant])['name']??''),true,$tipo==='firmado');exit;
 }
 /** El PDF que el cliente va a firmar, desde su enlace (sin sesión). */
 public function publicPdf():never{
  // 2.38.0 · Con el enlace ya usado (y vigente), el cliente descarga su copia firmada, con el certificado de firma al final.
  $tok=(string)($_GET['token']??'');
  if(preg_match('/^[a-f0-9]{64}$/D',$tok)&&($s=$this->db->one('SELECT * FROM agora_signatures WHERE token_hash=? AND revoked_at IS NULL AND used_at IS NOT NULL AND used_at>UTC_TIMESTAMP()-INTERVAL 30 DAY',[hash('sha256',$tok)]))){
   $this->enlaceEnPausa((int)$s['tenant_id']);
   $r=$this->db->one("SELECT data FROM agora_records WHERE tenant_id=? AND kind='contract' AND uid=?",[$s['tenant_id'],$s['contract_uid']]);$d=$r?json_decode($r['data'],true):null;
   if(!$d||($d['estado']??'')!=='FIRMADO'||($d['signature']['documentHash']??'')!==$s['document_hash'])Http::fail('Documento no disponible.',404);
   self::cabecerasPdf();header('X-Robots-Tag: noindex');header('Content-Disposition: inline; filename="'.(self::esContrato($d)?'contrato':'convenio').'-firmado.pdf"');
   // 2.38.2 · ?copia=documento: el firmado sin la hoja del certificado (va adjunto junto al que la lleva).
   $emp=($_GET['copia']??'')==='documento'?null:(string)($this->db->one('SELECT name FROM agora_tenants WHERE id=?',[(int)$s['tenant_id']])['name']??'');
   echo self::pdf($d,true,'',Plantillas::logoSubcuenta($this->db,(int)$s['tenant_id']),$emp??'',$emp!==null);exit;
  }
  [$s, ,$d]=$this->firmaPendiente('GET',$tok);
  self::cabecerasPdf();header('X-Robots-Tag: noindex');header('Content-Disposition: inline; filename="'.(self::esContrato($d)?'contrato':'convenio').'.pdf"');echo self::pdf($d,false,'',Plantillas::logoSubcuenta($this->db,(int)$s['tenant_id']));exit;
 }
 public function publicSign(string $method,array $b):array{
  [$s,$r,$d]=$this->firmaPendiente($method,(string)($b['token']??$_GET['token']??''));
  if($method==='GET'){$out=['cliente'=>$d['cliente']['nombre'],'uid'=>$d['uid'],'calculo'=>$d['calculo'],'documentHash'=>$s['document_hash']];
   $t=$this->db->one('SELECT name,logo FROM agora_tenants WHERE id=?',[(int)$s['tenant_id']]);$pal=$this->db->setting((int)$s['tenant_id'],'ui.paleta',null);
   $out['marca']=['nombre'=>(string)($t['name']??''),'logo'=>preg_match('~^data:image/png;base64,~',(string)($t['logo']??''))?$t['logo']:null,'color'=>is_array($pal)&&isset($pal['principal'])&&preg_match('/^#[0-9a-fA-F]{6}$/D',(string)$pal['principal'])?$pal['principal']:null];
   if(self::streamingNet($d))$out['convenio']=['formato'=>'streamingnet','titulo'=>Plantillas::titulo('streamingnet'),
    'nombre'=>$d['cliente']['nombre'],'cedula'=>$d['cliente']['cedula'],'numero'=>$d['streamingnet']['numero'],
    'factura'=>$d['streamingnet']['factura'],'abonado'=>$d['streamingnet']['abonado'],'mensualidad'=>$d['streamingnet']['mensualidad'],'firma'=>true];
   if(self::ieso($d)){$v=self::variablesIeso($d);$k=$d['calculo']['terminos'];$out['convenio']=['formato'=>'ieso','titulo'=>'Contrato de afiliación','empresa'=>(string)($t['name']??'IESO'),'nombre'=>$d['cliente']['nombre'],'cedula'=>$d['cliente']['cedula'],'plan'=>$v['plan']==='familiar'?'Familiar':'Individual','numero'=>$v['numero'],'afiliados'=>$v['afiliados'],'afiliacion'=>$k['afiliacion'],'cuota'=>$k['cuota'],'total'=>$d['calculo']['total_a_pagar'],'firma'=>true];}
   $this->marcarVisto($d,$r,(int)$s['tenant_id']);
   if(self::asocim($d)){$v=self::variables($d);$out['convenio']=['formato'=>'asocim','empresa'=>'ASOCIM','nombre'=>$d['cliente']['nombre'],'cedula'=>$d['cliente']['cedula'],'meses'=>(int)$v['meses'],'cuota'=>$v['cuota_mensual'],'modalidad'=>$v['modalidad'],'inscripcion'=>$v['inscripcion'],'precio'=>$v['precio_curso'],'firma'=>true];}
   return $out;}
  if(($b['accept']??false)!==true)Http::fail(self::streamingNet($d)?'Debes aceptar el contrato.':'Debes aceptar el calendario.');$name=Http::text($b,'name',190);
  $d['signature']=['name'=>$name,'at'=>gmdate('c'),'documentHash'=>$s['document_hash'],'ip'=>$_SERVER['REMOTE_ADDR']??'','navegador'=>mb_substr(preg_replace('/[^\x20-\x7e]/','',(string)($_SERVER['HTTP_USER_AGENT']??'')),0,200)];
  if(self::conDiseno($d))$d['signature']['imagen']=self::firmaImagen($b['firma']??null);
  $d['estado']='FIRMADO';$this->db->run("UPDATE agora_records SET data=?,status='FIRMADO',version=version+1,updated_at=UTC_TIMESTAMP() WHERE seq=?",[DB::json($d),$r['seq']]);$this->db->run('UPDATE agora_signatures SET used_at=UTC_TIMESTAMP() WHERE token_hash=?',[$s['token_hash']]);$this->auth->tenant=(int)$s['tenant_id'];$this->auth->audit('firmo','contract',$d['uid'],['documentHash'=>$s['document_hash']]);$this->avisar($d,$r,(int)$s['tenant_id'],'firmado','Lo firmó '.$name.'.');
  // 2.38.2 · Copias firmadas (sin y con certificado) por correo al cliente y a quien lleva el contrato.
  $d['copias']=$this->enviarCopias($d,$r,(int)$s['tenant_id'],(string)$b['token']);
  $this->db->run('UPDATE agora_records SET data=? WHERE seq=?',[DB::json($d),$r['seq']]);
  return ['ok'=>true,'uid'=>$d['uid'],'copias'=>['cliente'=>$d['copias']['cliente']['enviado']]];
 }
}
