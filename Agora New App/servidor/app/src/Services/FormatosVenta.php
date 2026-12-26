<?php
/* © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt. */
declare(strict_types=1);
namespace Agora\Services;
use Agora\Core\{DB,Http};
/**
 * 2.50.21 · Formato del formulario «Venta ganada». Cada subcuenta usa uno, que elige la agencia (Agencia → Subcuenta → Módulos).
 * Se guarda en agora_settings(t,'ventas.formato'). Si no se eligió, la subcuenta con el contrato de StreamingNet usa el suyo.
 *  general       El de fábrica (el que usa ASOCIM).
 *  streamingnet  El general más las columnas de la planilla de clientes de StreamingNet.
 * Lo que ya existe en toda venta (nombre, cédula, celular, correo, dirección, servicio, tarifa, fecha y observaciones) no se repite:
 * va en sus campos de siempre. Lo propio del formato va en la venta como formato = {id, datos:{clave:valor}}.
 */
final class FormatosVenta {
 public const AJUSTE='ventas.formato';
 public const LISTA=['general'=>'General de Ágora','streamingnet'=>'StreamingNet · clientes de internet'];
 /** La contraseña del equipo no va en la venta: se guarda cifrada en su propio registro. */
 public const CLAVE='venta_clave';
 /** [clave, nombre, paso, tipo, obligatorio, máximo, opciones, columna del Excel (sin espacios ni acentos)] */
 private const STREAMINGNET=[
  ['tipoCliente','Tipo de cliente','cliente','lista',true,20,['Natural','Jurídico'],'tipodecliente'],
  ['grupoAfinidad','Grupo de afinidad','cliente','lista',true,30,['Hogar','Corporativo'],'grupodeafinidad'],
  ['nombres','Nombres','cliente','texto',true,120,null,'nombrescliente'],
  ['apellidos','Apellidos','cliente','texto',true,120,null,'apellidoscliente'],
  ['tipoDocumento','Tipo de documento','cliente','lista',true,1,['V','E','J','G','P'],'tipodedocumento'],
  ['telefono1','Teléfono adicional 1','cliente','telefono',true,40,null,'telefonoadicional1'],
  ['telefono2','Teléfono adicional 2','cliente','telefono',true,40,null,'telefonoadicional2'],
  ['estado','Estado','direccion','texto',true,60,null,'estado'],
  ['municipio','Municipio','direccion','texto',true,80,null,'municipio'],
  ['sector','Sector','direccion','texto',true,120,null,'sector'],
  ['barrio','Barrio','direccion','texto',true,120,null,'barrio'],
  ['referencia','Referencia de dirección','direccion','texto',true,254,null,'referenciadedireccion'],
  ['tipoServicio','Tipo de servicio','servicio','texto',true,60,null,'tipodeservicio1'],
  ['saldo','Saldo','servicio','numero',true,16,null,'saldo'],
  ['fechaSaldo','Fecha del saldo','servicio','fecha',true,10,null,'fechasaldo'],
  ['marca','Marca del equipo','equipo','texto',true,60,null,'marcaequipo'],
  ['modelo','Modelo del equipo','equipo','texto',true,80,null,'modeloequipo'],
  ['serial','Serial / SN','equipo','texto',true,80,null,'serialsn'],
  ['mac','Código MAC','equipo','mac',true,40,null,'codigomacequipo'],
  ['ip','IP del equipo','equipo','ip',true,45,null,'ipequipo'],
  ['vlan','VLAN','equipo','texto',true,20,null,'vlan'],
  ['usuario','Usuario','equipo','texto',true,80,null,'user'],
  ['clave','Contraseña','equipo','clave',true,120,null,'password'],
  ['franquicia','Franquicia','contrato','texto',true,120,null,'franquicia'],
  ['estatus','Estatus del contrato','contrato','lista',true,30,['Activo','Suspendido','Retirado'],'estatuscontrato'],
  ['contratoFisico','Número de contrato físico','contrato','texto',false,20,null,'numerocontratofisico'],
  ['factura','Número de factura o recibo','contrato','texto',false,20,null,'numerofactura'],
  ['abonado','Número de abonado SAE Plus','contrato','texto',false,20,null,'numeroabonadosaeplus'],
  ['abonadoAnterior','Número de abonado anterior','contrato','texto',false,20,null,'numeroabonadoanterior'],
  ['cuadrilla','Cuadrilla','contrato','texto',true,120,null,'campoadicional'],
 ];
 /** Datos de toda venta que este formato vuelve obligatorios. */
 private const BASE=['documento'=>'la cédula o RIF','telefono'=>'el teléfono celular','correo'=>'el correo','direccion'=>'la dirección fiscal','producto'=>'el nombre del servicio','notas'=>'las observaciones'];
 private const EQUIPO=['serial','mac','ip','vlan','usuario','clave'];
 private const MARCAS=['sinTelefonos','equipoPendiente'];

 public static function opciones():array{$o=[];foreach(self::LISTA as $id=>$n)$o[]=['id'=>$id,'nombre'=>$n];return $o;}
 public static function id(DB $db,int $t):string{
  $v=$db->setting($t,self::AJUSTE,null);$id=is_array($v)?($v['id']??''):'';
  if(is_string($id)&&isset(self::LISTA[$id]))return $id;
  return Plantillas::id($db,$t)==='streamingnet'?'streamingnet':'general';
 }
 public static function limpiar(mixed $v):array{if(!is_string($v)||!isset(self::LISTA[$v]))Http::fail('Elige un formulario de venta válido.',422);return ['id'=>$v];}
 /** Campos propios del formato para la pantalla. */
 public static function campos(string $id):array{
  if($id!=='streamingnet')return [];
  return array_map(fn($c)=>['clave'=>$c[0],'nombre'=>$c[1],'paso'=>$c[2],'tipo'=>$c[3],'req'=>$c[4],'max'=>$c[5],'opciones'=>$c[6]],self::STREAMINGNET);
 }
 public static function publico(DB $db,int $t):array{$id=self::id($db,$t);return ['id'=>$id,'campos'=>self::campos($id)];}
 /** Columna del Excel → clave del formato. */
 public static function columnas():array{return array_column(self::STREAMINGNET,0,7);}
 private static function vacio(mixed $v):bool{return trim((string)($v??''))==='';}
 /** ¿Hace falta este dato, según lo que se respondió? Una empresa no tiene apellidos; un equipo sin instalar no tiene serial. */
 private static function aplica(string $k,array $d):bool{
  if($k==='apellidos')return ($d['tipoCliente']??'')!=='Jurídico';
  if($k==='telefono1'||$k==='telefono2')return empty($d['sinTelefonos']);
  if(in_array($k,self::EQUIPO,true))return empty($d['equipoPendiente']);
  return true;
 }
 /** Nombres de lo obligatorio que falta en una venta ya guardada. */
 public static function faltan(array $venta):array{
  $d=$venta['formato']['datos']??[];$o=[];
  foreach(self::BASE as $k=>$n)if(self::vacio($venta[$k]??$venta['cliente'][$k]??null))$o[]=preg_replace('/^(el|la|las) /','',$n);
  foreach(self::STREAMINGNET as [$k,$n,,,$req])if($req&&self::aplica($k,$d)&&self::vacio($d[$k]??null))$o[]=preg_match('/^\p{Lu}{2}/u',$n)?$n:mb_strtolower(mb_substr($n,0,1)).mb_substr($n,1);
  return $o;
 }
 /**
  * Valida lo que llega del formulario. $venta = datos de la venta ya validados; $antes = venta guardada (edición).
  * En una venta anterior o migrada, lo que ya faltaba puede seguir faltando; lo que estaba lleno no se puede vaciar.
  * @return array{datos:array,clave:?string}
  */
 public static function leer(mixed $in,array $venta,?array $antes):array{
  if(!is_array($in))Http::fail('Faltan los datos del formulario de esta subcuenta. Recarga la página.',422);
  $in=is_array($in['datos']??null)?$in['datos']:$in;$previo=$antes['formato']['datos']??[];
  $exige=fn(mixed $estaba):bool=>$antes===null||!self::vacio($estaba);
  foreach(self::BASE as $k=>$n)if(self::vacio($venta[$k]??$venta['cliente'][$k]??null)&&$exige($antes[$k]??$antes['cliente'][$k]??null))Http::fail("Completa $n.",422);
  $d=[];foreach(self::MARCAS as $m)if(($in[$m]??false)===true)$d[$m]=true;
  $clave=null;$tipo=['tipoCliente'=>is_string($in['tipoCliente']??null)?$in['tipoCliente']:''];
  foreach(self::STREAMINGNET as [$k,$n,,$t,$req,$max]){
   $pide=self::aplica($k,$d+$tipo);if(!$pide&&!str_starts_with($k,'telefono'))continue; // un teléfono escrito se guarda siempre
   $v=self::valor($t,$in[$k]??'',$max,$k);
   if($v===null)Http::fail("Revisa este dato: $n.",422);
   if($k==='clave'){if($v!==''&&$v!==($previo['clave']??null))$clave=$v;$v=$v!==''?'Guardada':(string)($previo['clave']??'');}
   if($v===''){if($req&&$pide&&$exige($previo[$k]??null))Http::fail("Completa: $n.",422);continue;}
   $d[$k]=$v;
  }
  return ['datos'=>$d,'clave'=>$clave];
 }
 /** Normaliza un valor según su tipo: '' si viene vacío, null si no sirve. */
 public static function valor(string $tipo,mixed $v,int $max=500,string $clave=''):?string{
  if(is_int($v)||is_float($v))$v=(string)$v;if($v===null)$v='';if(!is_string($v))return null;
  $v=trim(preg_replace('/\s+/u',' ',$v)??'');if($v==='')return '';if(mb_strlen($v)>$max)return null;
  switch($tipo){
   case 'numero':$n=\Agora\Controllers\Migracion::numero($v);return $n===null||abs($n)>1e9?null:rtrim(rtrim(number_format($n,2,'.',''),'0'),'.');
   case 'fecha':return \Agora\Controllers\Migracion::fecha($v);
   case 'telefono':return preg_match('/^[0-9+() .-]{7,40}$/D',$v)?$v:null;
   case 'ip':return filter_var($v,FILTER_VALIDATE_IP)?$v:null;
   case 'mac':$h=strtoupper(preg_replace('/[^0-9A-Fa-f]/','',$v)??'');return strlen($h)===12&&preg_match('/^[0-9A-Fa-f:.\- ]+$/D',$v)?implode(':',str_split($h,2)):null;
   case 'lista':
    $n=\Agora\Controllers\Migracion::norm($v);
    foreach(self::STREAMINGNET as $c)if($c[0]===$clave)foreach($c[6] as $o)if(\Agora\Controllers\Migracion::norm($o)===$n)return $o;
    return null;
  }
  return $v;
 }
 public static function guardarClave(DB $db,array $config,int $t,string $venta,string $clave):void{
  $c=DB::json(['cifrada'=>(new TokenVault($config))->seal($clave,$t,'equipo:'.$venta)]);
  $db->run("INSERT INTO agora_records(tenant_id,kind,uid,data) VALUES(?,?,?,?) ON DUPLICATE KEY UPDATE data=VALUES(data),version=version+1,updated_at=UTC_TIMESTAMP()",[$t,self::CLAVE,$venta,$c]);
 }
 public static function leerClave(DB $db,array $config,int $t,string $venta):string{
  $r=$db->one('SELECT data FROM agora_records WHERE tenant_id=? AND kind=? AND uid=?',[$t,self::CLAVE,$venta]);
  $c=json_decode((string)($r['data']??''),true)['cifrada']??null;if(!is_string($c))Http::fail('Esta venta no tiene contraseña guardada.',404);
  try{return (new TokenVault($config))->open($c,$t,'equipo:'.$venta);}catch(\Throwable){Http::fail('No se pudo abrir la contraseña guardada. Escríbela de nuevo.',409);}
 }
}
