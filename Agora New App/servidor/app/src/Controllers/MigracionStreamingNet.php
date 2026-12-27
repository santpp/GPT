<?php
/* © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt. */
declare(strict_types=1);
namespace Agora\Controllers;
use Agora\Core\{DB,Http,MotorMobile};use Agora\Security\Auth;use Agora\Services\{Espejo,FormatosVenta,Records,ProductosVenta};
/**
 * 2.50.21 · Clientes de StreamingNet desde su planilla de Excel. Solo dueños, desde Agencia → Subcuenta.
 *  POST {id, modo:'revisar', cabeceras, filas, pagina}     Dice qué haría con cada fila. No guarda nada.
 *  POST {id, modo:'guardar', cabeceras, filas, decisiones} Guarda según lo revisado.
 * Un cliente que ya está se completa: solo se llenan los datos vacíos. Nunca se borra, se duplica ni se cambia un cobro.
 */
final class MigracionStreamingNet {
 private array $cat=['rubros'=>[],'productos'=>[]]; // productos creados de la subcuenta
 private const MAX=500;
 /** Columna → dato de toda venta. Las propias del formato salen de FormatosVenta. */
 private const BASE=['cedula'=>'documento','telefonocelular'=>'telefono','correoelectronico'=>'correo','direccionfiscal'=>'direccion','fechadecontrato'=>'fecha','tipodefacturacion'=>'frecuencia','nombreservicio1'=>'producto','totaltarifa1'=>'monto','observaciones'=>'notas'];
 private const MINIMAS=['nombrescliente','cedula','nombreservicio1','totaltarifa1'];
 private int $t;private array $ventas=[];private array $contactos=[];private bool $conectada=false;
 public function __construct(private DB $db,private Auth $auth,private Records $records){$this->t=(int)$auth->tenant;}

 public function route(string $m,array $b):array{
  if(FormatosVenta::id($this->db,$this->t)!=='streamingnet')Http::fail('Esta migración es solo para la subcuenta de StreamingNet.',403);
  if($m==='GET')return ['ok'=>true];
  $modo=$b['modo']??'';if(!in_array($modo,['revisar','guardar'],true))Http::fail('Modo inválido.');
  $this->cat=ProductosVenta::catalogo($this->db,$this->t);$filas=$this->filas($b);$this->conectada=MotorMobile::conectada($this->db,$this->t);$this->cargar();
  return $modo==='revisar'?$this->revisar($filas,$b):$this->db->transaction(fn()=>$this->guardar($filas,$b));
 }

 /* ---------- Lectura de la planilla ---------- */
 private function filas(array $b):array{
  $cab=$b['cabeceras']??null;$filas=$b['filas']??null;
  if(!is_array($cab)||!array_is_list($cab)||count($cab)>120||!is_array($filas)||!array_is_list($filas))Http::fail('No se pudo leer el archivo.',422);
  if(count($filas)>5000)Http::fail('El archivo trae demasiadas filas.',422);
  $col=[];$propias=FormatosVenta::columnas();
  foreach($cab as $i=>$h){$n=Migracion::norm(is_scalar($h)?(string)$h:'');$k=self::BASE[$n]??$propias[$n]??null;if($n!==''&&$k!==null&&!in_array($k,$col,true))$col[$i]=$k;}
  $faltan=array_diff(self::MINIMAS,array_map(fn($h)=>Migracion::norm(is_scalar($h)?(string)$h:''),$cab));
  if($faltan)Http::fail('Este archivo no es la planilla de clientes de StreamingNet: faltan las columnas de nombres, cédula, servicio o tarifa.',422);
  $out=[];
  foreach($filas as $i=>$r){
   if(!is_array($r))Http::fail('No se pudo leer la fila '.($i+2).'.',422);
   $x=[];foreach($col as $j=>$k){$v=$r[$j]??'';$x[$k]=is_scalar($v)?$v:'';}
   if(!array_filter(['nombres','documento','telefono','correo'],fn($k)=>trim((string)($x[$k]??''))!==''))continue; // fila vacía o solo con valores de relleno
   $out[]=$this->fila($i,$x);
  }
  if(!$out)Http::fail('El archivo no trae clientes.',422);
  if(count($out)>self::MAX)Http::fail('El archivo puede traer hasta '.self::MAX.' clientes.',422);
  return $out;
 }
 /** Una fila de la planilla como venta. Lo que no se entiende se deja vacío y se avisa: no se inventa nada. */
 private function fila(int $i,array $x):array{
  $malos=[];$d=[];
  foreach(FormatosVenta::campos('streamingnet') as $c){
   $k=$c['clave'];if(!array_key_exists($k,$x))continue;
   $v=$k==='telefono1'||$k==='telefono2'?self::telefono($x[$k]):FormatosVenta::valor($c['tipo'],$x[$k],$c['max'],$k);
   if($v===null){$malos[]=$c['nombre'];continue;}
   if($v!=='')$d[$k]=$v;
  }
  if(($d['tipoCliente']??'')==='Jurídico')unset($d['apellidos']);
  $clave=$d['clave']??null;unset($d['clave']);
  $doc=preg_replace('/\D/','',(string)($x['documento']??''))??'';if($doc!==''&&strlen($doc)<5){$malos[]='Cédula';$doc='';}
  $correo=mb_strtolower(trim((string)($x['correo']??'')));if($correo!==''&&!filter_var($correo,FILTER_VALIDATE_EMAIL)){$malos[]='Correo electrónico';$correo='';}
  $tel=self::telefono($x['telefono']??'');if($tel===null){$malos[]='Teléfono celular';$tel='';}
  $fecha=trim((string)($x['fecha']??''))===''?'':Migracion::fecha($x['fecha']);if($fecha===null){$malos[]='Fecha de contrato';$fecha='';}
  $monto=trim((string)($x['monto']??''))===''?0.0:Migracion::numero($x['monto']);if($monto===null||$monto<0){$malos[]='Total tarifa';$monto=0.0;}
  $frec=mb_strtolower(trim((string)($x['frecuencia']??'')));
  $cliente=['nombre'=>mb_substr(trim(($d['nombres']??'').' '.($d['apellidos']??'')),0,190),'documento'=>$doc===''?'':($d['tipoDocumento']??'V').'-'.$doc,'correo'=>$correo,'telefono'=>$tel,'direccion'=>self::texto($x['direccion']??'',254),'empresa'=>''];
  if(($d['tipoCliente']??'')==='Jurídico')$cliente['empresa']=$cliente['nombre'];
  return ['n'=>$i,'cliente'=>$cliente,'producto'=>self::texto($x['producto']??'',190),'monto'=>round((float)$monto,2),'fecha'=>$fecha,'frecuencia'=>in_array($frec,['semanal','quincenal','mensual','trimestral','semestral','anual'],true)?$frec:'mensual',
   'notas'=>self::texto($x['notas']??'',2000),'datos'=>$d,'clave'=>$clave,'malos'=>$malos];
 }
 private static function texto(mixed $v,int $max):string{return mb_substr(trim(preg_replace('/\s+/u',' ',(string)$v)??''),0,$max);}
 /** Un celular guardado como número pierde el 0 de adelante. */
 private static function telefono(mixed $v):?string{
  $s=trim((string)$v);if($s==='')return '';$n=preg_replace('/\D/','',$s);
  if(preg_match('/^[24]\d{9}$/D',$n))return '0'.substr($n,0,3).'-'.substr($n,3);
  return FormatosVenta::valor('telefono',$s,40);
 }

 /* ---------- Quién ya está ---------- */
 private static function dig(mixed $v):string{return preg_replace('/\D/','',(string)$v)??'';}
 private static function tel(mixed $v):string{$n=self::dig($v);return strlen($n)>=10?substr($n,-10):'';}
 private static function palabras(string $n):array{$o=array_values(array_unique(array_filter(array_map(fn($p)=>Migracion::norm($p),preg_split('/\s+/u',$n)?:[]),fn($p)=>strlen($p)>2)));sort($o);return $o;}
 private function cargar():void{
  foreach($this->db->all("SELECT uid,data FROM agora_records WHERE tenant_id=? AND kind='venta' ORDER BY seq LIMIT 5000",[$this->t]) as $r){
   $v=json_decode($r['data'],true);if(!is_array($v))continue;$c=is_array($v['cliente']??null)?$v['cliente']:['nombre'=>(string)($v['cliente']??'')];
   $this->ventas[$r['uid']]=$this->ficha((string)($c['nombre']??''),$c['documento']??$v['documento']??'',$c['correo']??$v['correo']??'',$c['telefono']??$v['telefono']??'')
    +['codigo'=>Migracion::norm((string)($v['formato']['datos']['abonadoAnterior']??'')),'contacto'=>(string)($v['contactoId']??'')];
  }
  foreach($this->db->all('SELECT ghl_id,nombre,correo,telefono FROM agora_cuenta_contactos WHERE tenant_id=? LIMIT 20000',[$this->t]) as $r)$this->contactos[$r['ghl_id']]=$this->ficha((string)$r['nombre'],'',$r['correo'],$r['telefono']);
 }
 private function ficha(string $n,mixed $doc,mixed $correo,mixed $tel):array{return ['nombre'=>$n,'p'=>self::palabras($n),'doc'=>self::dig($doc),'correo'=>mb_strtolower(trim((string)$correo)),'tel'=>self::tel($tel)];}
 /**
  * Compara la fila con lo que hay. Seguro: misma cédula, mismo código de abonado, o mismo correo o celular con el nombre parecido.
  * Dudoso: solo coincide el nombre a medias, o el correo o celular de alguien con otro nombre.
  * @return array{0:list<string>,1:list<string>}
  */
 private function parecidos(array $f,array $lista):array{
  $y=$this->ficha($f['cliente']['nombre'],$f['cliente']['documento'],$f['cliente']['correo'],$f['cliente']['telefono']);$cod=Migracion::norm((string)($f['datos']['abonadoAnterior']??''));
  $seguros=[];$dudas=[];
  foreach($lista as $id=>$x){
   if($y['doc']!==''&&$x['doc']!==''){if($y['doc']===$x['doc'])$seguros[]=(string)$id;continue;} // con cédula en los dos lados, manda la cédula
   $comunes=count(array_intersect($y['p'],$x['p']));$igual=$y['p']&&count($y['p'])>1&&$y['p']===$x['p'];$cerca=$comunes>=2;
   $via=($y['correo']!==''&&$y['correo']===$x['correo'])||($y['tel']!==''&&$y['tel']===$x['tel']);
   if($cod!==''&&($x['codigo']??'')===$cod&&$comunes>=1)$seguros[]=(string)$id;
   elseif($via)$comunes>=1?$seguros[]=(string)$id:$dudas[]=(string)$id;
   elseif($igual)$seguros[]=(string)$id;
   elseif($cerca)$dudas[]=(string)$id;
  }
  return [$seguros,$dudas];
 }
 /** Qué toca hacer con una fila: completar una venta, agregarla a un contacto que ya está, crearla o preguntar. */
 private function destino(array $f):array{
  if($f['cliente']['nombre']==='')return ['tipo'=>'omitir','motivo'=>'No trae el nombre.'];
  [$sv,$dv]=$this->parecidos($f,$this->ventas);[$sc,$dc]=$this->parecidos($f,$this->contactos);
  if(!$sv&&count($sc)===1){$cid=$sc[0];foreach($this->ventas as $id=>$v)if($v['contacto']===$cid&&($v['doc']===''||$f['cliente']['documento']===''||$v['doc']===self::dig($f['cliente']['documento'])))$sv[]=(string)$id;}
  if(count($sv)===1)return ['tipo'=>'venta','id'=>$sv[0]];
  $op=[];foreach(array_slice(array_unique([...$sv,...$dv]),0,6) as $id)$op[]=['tipo'=>'venta','id'=>$id,'texto'=>$this->ventas[$id]['nombre'].' · ya tiene venta'];
  if(!$sv&&count($sc)===1&&!$dv)return $this->puedeCrear($f,['tipo'=>'contacto','id'=>$sc[0]]);
  foreach(array_slice(array_unique([...$sc,...$dc]),0,6) as $id)$op[]=['tipo'=>'contacto','id'=>$id,'texto'=>$this->contactos[$id]['nombre'].' · contacto sin venta'];
  if($op)return ['tipo'=>'duda','opciones'=>$op,'puedeCrear'=>$this->puedeCrear($f,['tipo'=>'nueva'])['tipo']==='nueva'];
  return $this->puedeCrear($f,['tipo'=>'nueva']);
 }
 /** Una venta nueva necesita tarifa y fecha: sin eso no hay plan de cobros. */
 private function puedeCrear(array $f,array $si):array{
  $m=[];if(!($f['monto']>0))$m[]='la tarifa';if($f['fecha']==='')$m[]='la fecha de contrato';elseif($f['fecha']<Ventas::DESDE)$m[]='una fecha desde el 1 de enero de 2026';elseif($f['fecha']>gmdate('Y-m-d',time()+86400))$m[]='una fecha que no sea futura';
  return $m?['tipo'=>'omitir','motivo'=>'Le falta '.implode(' y ',$m).'.'.($si['tipo']==='contacto'?' Ya está en Contactos.':'')]:$si;
 }
 /**
  * Trae los contactos de la cuenta por páginas de 100, para comparar con todos y no solo con los ya leídos en Ágora.
  * Sigue en la página pedida y para a los 12 segundos: la pantalla pide el resto. La lectura queda guardada en Ágora.
  */
 private function leerCuenta(int $pagina):array{
  $fin=microtime(true)+12;$total=0;
  try{
   require_once dirname(__DIR__,3).'/motor/src/ContactProfile.php';
   $c=MotorMobile::conexion($this->db,$this->auth->config,$this->t);$g=new \GhlGateway();$espejo=new Espejo($this->db,$this->t);
   do{
    $r=$g->execute($c,fn(\GhlClient $cl):array=>$cl->searchContacts($c['location_id'],[],$pagina,100),false,true);
    $l=array_filter((array)($r['contacts']??[]),fn($k)=>is_array($k)&&is_string($k['id']??null)&&($k['locationId']??$c['location_id'])===$c['location_id']);
    foreach($l as $k){$espejo->contacto($k);$this->contactos[$k['id']]=$this->ficha(\ContactProfile::nombre($k),'',$k['email']??'',$k['phone']??'');}
    $total=(int)($r['total']??0);$sigue=count((array)($r['contacts']??[]))===100&&$pagina<100;$pagina++;
   }while($sigue&&microtime(true)<$fin);
   return ['pagina'=>$sigue?$pagina:0,'total'=>$total,'fallo'=>false];
  }catch(\Throwable){return ['pagina'=>$pagina,'total'=>$total,'fallo'=>true];}
 }

 /* ---------- Revisar ---------- */
 private function revisar(array $filas,array $b):array{
  $cuenta=['pagina'=>0,'total'=>0,'fallo'=>false];$pag=isset($b['pagina'])?Http::integer($b['pagina'],0,100):1;
  if($this->conectada&&$pag>0)$cuenta=$this->leerCuenta($pag);
  if($cuenta['pagina']>0&&($b['deTodosModos']??false)!==true)return ['cuenta'=>$cuenta]; // todavía falta por leer
  $out=[];$usadas=[];$serv=[];
  foreach($filas as $f){
   $k=Migracion::norm($f['producto']);if($k!=='')$serv[$k]??=['nombre'=>$f['producto'],'sugerido'=>ProductosVenta::sugerir($f['producto'],$this->cat)];
   $f['p']=$k!==''&&$serv[$k]['sugerido']!==''?ProductosVenta::de($serv[$k]['sugerido'],'',$this->cat):null;
   $d=$this->destino($f);$x=['n'=>$f['n'],'nombre'=>$f['cliente']['nombre'],'documento'=>$f['cliente']['documento'],'producto'=>$f['producto'],'monto'=>$f['monto'],'malos'=>$f['malos']];
   $ref=isset($d['id'])?$d['tipo'].$d['id']:null;
   if($ref!==null&&isset($usadas[$ref])){$d=['tipo'=>'duda','opciones'=>[['tipo'=>$d['tipo'],'id'=>$d['id'],'texto'=>'El mismo cliente de la fila '.($usadas[$ref]+2)]],'puedeCrear'=>$this->puedeCrear($f,['tipo'=>'nueva'])['tipo']==='nueva'];}
   elseif($ref!==null)$usadas[$ref]=$f['n'];
   if($d['tipo']==='venta'){[,$n,$dif]=$this->completar($this->venta($d['id']),$f);$x['llena']=$n;$x['distintos']=$dif;$x['ya']=$this->ventas[$d['id']]['nombre'];}
   if($d['tipo']==='contacto')$x['ya']=$this->contactos[$d['id']]['nombre'];
   if(!in_array($d['tipo'],['omitir'],true))$x['faltan']=FormatosVenta::faltan($d['tipo']==='venta'?$this->completar($this->venta($d['id']),$f)[0]:$this->nueva($f,null));
   if($this->necesita($f,$d['tipo'],$d['id']??''))$x['servicio']=$serv[$k]['nombre'];
   $out[]=$x+['destino'=>$d];
  }
  return ['filas'=>$out,'cuenta'=>$cuenta,'servicios'=>array_values($serv),'productos'=>ProductosVenta::opciones($this->cat)];
 }
 /** 2.50.24 · ¿Hay que decir a qué producto creado corresponde el servicio de esta fila? */
 private function necesita(array $f,string $tipo,string $id):bool{
  if($f['producto']===''||$tipo==='omitir')return false;if($tipo!=='venta'||!isset($this->ventas[$id]))return true;
  $v=$this->venta($id);$n=trim((string)($v['producto']??''));if($n==='')return true;
  return !ProductosVenta::de((string)($v['productoId']??''),$n,$this->cat)&&Migracion::norm($n)===Migracion::norm($f['producto']);
 }
 private function venta(string $id):array{$v=$this->records->payload($this->records->get('venta',$id));unset($v['version']);return $v;}
 /** Llena solo lo vacío. @return array{0:array,1:list<string>,2:list<string>} venta, datos que se llenan y datos distintos que se respetan. */
 private function completar(array $v,array $f):array{
  $lleno=[];$dif=[];$vacio=fn($x)=>trim((string)($x??''))==='';
  $c=is_array($v['cliente']??null)?$v['cliente']:['nombre'=>(string)($v['cliente']??'')];
  $igual=fn($k,$a,$n)=>match($k){'documento'=>self::dig($a)===self::dig($n),'telefono','telefono1','telefono2'=>self::tel($a)===self::tel($n),default=>Migracion::norm((string)$a)===Migracion::norm((string)$n)};
  $nombres=['documento'=>'cédula o RIF','correo'=>'correo','telefono'=>'celular','direccion'=>'dirección fiscal','empresa'=>'empresa'];
  foreach($nombres as $k=>$n){$x=$f['cliente'][$k];if($x==='')continue;if($vacio($c[$k]??$v[$k]??null)){$c[$k]=$x;if($k!=='empresa')$lleno[]=$n;}elseif($k!=='empresa'&&!$igual($k,$c[$k]??$v[$k],$x))$dif[]=$n;}
  $v['cliente']=$c+['nombre'=>'','documento'=>'','correo'=>'','telefono'=>'','direccion'=>'','empresa'=>''];foreach(['documento','correo','telefono'] as $k)$v[$k]=(string)($v['cliente'][$k]??'');
  if($f['producto']!==''){
   $p=$f['p']??null;$tiene=ProductosVenta::de((string)($v['productoId']??''),(string)($v['producto']??''),$this->cat);
   if($vacio($v['producto']??null)||(!$tiene&&$igual('producto',$v['producto'],$f['producto']))){if($p)$v=ProductosVenta::unir($v,$p,$this->cat);$lleno[]='producto';}
   elseif($tiene&&$p?$tiene['id']!==$p['id']:!$igual('producto',$v['producto'],$f['producto']))$dif[]='producto';
  }
  if($f['monto']>0&&abs((float)($v['monto']??0)-$f['monto'])>0.004)$dif[]='tarifa';
  if($f['fecha']!==''&&($v['fecha']??'')!==$f['fecha'])$dif[]='fecha de contrato';
  if($f['notas']!==''&&!str_contains(Migracion::norm((string)($v['notas']??'')),Migracion::norm($f['notas']))){$v['notas']=mb_substr(trim(($v['notas']??'')."\n".$f['notas']),0,2000);$lleno[]='observaciones';}
  $d=is_array($v['formato']['datos']??null)?$v['formato']['datos']:[];
  foreach(FormatosVenta::campos('streamingnet') as $x){$k=$x['clave'];$n=$f['datos'][$k]??'';if($n==='')continue;if($vacio($d[$k]??null)){$d[$k]=$n;$lleno[]=$x['nombre'];}elseif(!$igual($k,$d[$k],$n))$dif[]=$x['nombre'];}
  if($f['clave']!==null&&$vacio($d['clave']??null)){$d['clave']='Guardada';$lleno[]='Contraseña';}
  $v['formato']=['id'=>'streamingnet','datos'=>$d];
  return [$v,$lleno,$dif];
 }
 /** Venta nueva: suscripción sin fecha de fin; los cobros con fecha pasada quedan pagados, como en toda carga por Excel. */
 private function nueva(array $f,?string $contacto):array{
  $p=$f['p']??null;$rub='';foreach($this->cat['rubros'] as $x)if($p&&($x['id']??'')===($p['rubroId']??''))$rub=(string)$x['nombre'];
  $d=$f['datos'];if($f['clave']!==null)$d['clave']='Guardada';
  return ['fecha'=>$f['fecha'],'fechaInicio'=>$f['fecha'],'creada'=>gmdate('c'),'origen'=>'migracion','oportunidadId'=>'','contactoId'=>$contacto??'','cliente'=>$f['cliente'],'documento'=>$f['cliente']['documento'],'correo'=>$f['cliente']['correo'],'telefono'=>$f['cliente']['telefono'],
   'productoId'=>(string)($p['id']??''),'producto'=>(string)($p['nombre']??''),'codigo'=>(string)($p['codigo']??''),'rubro'=>$rub,'cantidad'=>1,'monto'=>$f['monto'],'moneda'=>'USD','cobro'=>'recurrente','frecuencia'=>$f['frecuencia'],'cuotas'=>null,'diaCobro'=>null,
   'vendedorId'=>null,'vendedor'=>null,'notas'=>$f['notas'],'customFields'=>[],'tareas'=>[],'registradaPor'=>$this->auth->user['name']??'','formato'=>['id'=>'streamingnet','datos'=>$d]];
 }

 /* ---------- Guardar ---------- */
 private function guardar(array $filas,array $b):array{
  $dec=is_array($b['decisiones']??null)?$b['decisiones']:[];$res=['creados'=>0,'completados'=>0,'iguales'=>0,'omitidos'=>0,'avisos'=>[]];$espejo=new Espejo($this->db,$this->t);
  $aviso=function(array $f,string $m)use(&$res){$res['omitidos']++;$res['avisos'][]=['fila'=>$f['n']+2,'nombre'=>$f['cliente']['nombre'],'mensaje'=>$m];};
  $prod=ProductosVenta::elegidos($b['productos']??null,$this->cat); // antes de guardar nada: cada servicio con su producto
  foreach($filas as &$f){$f['p']=$prod[Migracion::norm($f['producto'])]??null;$q=$dec[$f['n']]??null;
   if(!$f['p']&&is_array($q)&&$this->necesita($f,(string)($q['tipo']??'omitir'),is_string($q['id']??null)?$q['id']:''))Http::fail('Elige a qué producto de tu lista corresponde «'.$f['producto'].'». Si no está, créalo primero en Productos y servicios.',422);}
  unset($f);
  foreach($filas as $f){
   $q=$dec[$f['n']]??null;$tipo=is_array($q)?($q['tipo']??''):'omitir';$id=is_array($q)&&is_string($q['id']??null)?$q['id']:'';
   if($tipo==='omitir')continue;
   if($tipo==='venta'){
    if(!isset($this->ventas[$id])){$aviso($f,'La venta elegida ya no está.');continue;}
    $row=$this->records->get('venta',$id,true);$v=$this->records->payload($row);unset($v['version']);[$n,$lleno]=$this->completar($v,$f);
    if(!$lleno){$res['iguales']++;continue;}
    $n['completada']=gmdate('c');
    $this->records->save('venta',$id,$n,($n['productoId']??'')!==($v['productoId']??'')?mb_substr($n['cliente']['nombre'].' · '.$n['producto'],0,190):(string)$row['label'],(string)$row['status'],(string)$row['period']);
    if(in_array('Contraseña',$lleno,true))FormatosVenta::guardarClave($this->db,$this->auth->config,$this->t,$id,(string)$f['clave']);
    $res['completados']++;continue;
   }
   if(!in_array($tipo,['contacto','nueva'],true)||$f['cliente']['nombre']===''){$aviso($f,'No se eligió qué hacer.');continue;}
   if($tipo==='contacto'&&!isset($this->contactos[$id])){$aviso($f,'El contacto elegido ya no está.');continue;}
   $p=$this->puedeCrear($f,['tipo'=>'nueva']);if($p['tipo']!=='nueva'){$aviso($f,$p['motivo']);continue;}
   // Si alguien repite la carga o llega de otra pestaña, no se crea dos veces.
   if($f['cliente']['documento']!==''&&empty($q['otra']))foreach($this->ventas as $x)if($x['doc']!==''&&$x['doc']===self::dig($f['cliente']['documento'])){$aviso($f,'Ya hay una venta con esa cédula. Vuelve a revisar el archivo.');continue 2;}
   $uid=bin2hex(random_bytes(12));$v=Ventas::planImportada(['id'=>$uid]+$this->nueva($f,$tipo==='contacto'?$id:null),gmdate('Y-m-d'));$owner=null;
   if($tipo==='contacto'){
    $ct=$espejo->contactoPorId($id);$owner=MotorMobile::usuarioDe($this->db,$this->t,$ct['asignado_a']??null);
    if($owner){$u=$this->db->one('SELECT name FROM agora_users WHERE id=?',[$owner]);$v['vendedorId']=$owner;$v['vendedor']=$u['name']??null;}
    // Su oportunidad ganada queda unida a esta venta: así no sale también como «venta por completar».
    $g=$this->db->all("SELECT ghl_id,nombre FROM agora_cuenta_oportunidades WHERE tenant_id=? AND contacto_id=? AND estado='won' AND (venta_id IS NULL OR venta_id='') LIMIT 2",[$this->t,$id]);
    if(count($g)===1){$v['oportunidadId']=$g[0]['ghl_id'];$v['oportunidad']=$g[0]['nombre'];$v['oportunidadEnCuenta']=true;$espejo->enlazarVenta($g[0]['ghl_id'],$uid);}
   }
   $this->records->save('venta',$uid,$v,$v['cliente']['nombre'].($v['producto']!==''?' · '.$v['producto']:''),$v['estado'],substr($v['fecha'],0,7),$owner);
   if($f['clave']!==null)FormatosVenta::guardarClave($this->db,$this->auth->config,$this->t,$uid,$f['clave']);
   $this->ventas[$uid]=$this->ficha($v['cliente']['nombre'],$v['documento'],$v['correo'],$v['telefono'])+['codigo'=>'','contacto'=>$v['contactoId']];$res['creados']++;
  }
  $this->auth->audit('streamingnet.clientes.migrados','ventas',(string)$this->t,array_diff_key($res,['avisos'=>1]));
  return ['ok'=>true]+$res;
 }
}
