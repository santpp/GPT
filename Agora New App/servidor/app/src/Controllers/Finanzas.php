<?php
/* © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt. */
declare(strict_types=1);
namespace Agora\Controllers;
use Agora\Core\{DB,Http};use Agora\Security\Auth;
/*
 * 2.52.0 · Finanzas y operaciones (pedido del usuario: anexar los módulos de la v12.3 que la ARM no tenía).
 *  - Gastos e inversión con un solo formulario «Registrar egreso»: quién lo pagó, a quién se le paga, factura del proveedor, método y
 *    referencia; si no está pagado queda «por pagar» con su vencimiento y no sale de la caja hasta «Registrar pago».
 *  - Caja (entradas registradas, aportes y todo lo pagado), Cuentas por pagar, Matriz económica (presupuesto contra real),
 *    Rentabilidad, Inversionistas (aportes, gastos asumidos y devoluciones con recibo), Utilidades y socios, Comisiones del equipo,
 *    Pausas de clientes y Plan de acción.
 *  Los movimientos de dinero NO se borran: se anulan con motivo y quedan en la auditoría. Las fichas (inversionista, socio, persona,
 *  acción del plan, pausa) se pueden borrar si no tienen movimientos.
 *
 *  GET    workspace/finanzas                       todo lo de la subcuenta (lo que la persona puede ver) + ajustes y presupuesto
 *  POST   workspace/finanzas                       {tipo, datos, ref?}
 *  PUT    workspace/finanzas/{id}                  {datos}
 *  DELETE workspace/finanzas/{id}                  solo fichas sin movimientos
 *  POST   workspace/finanzas/{id}/anular           {motivo}
 *  POST   workspace/finanzas/{id}/pagar            {fechaPago, metodo, referencia}   (egreso por pagar o comisión pendiente)
 *  PUT    workspace/finanzas/config                {saldoInicial, inicio, categoriasExtra}
 *  PUT    workspace/finanzas/presupuesto           {anio, celdas:{"cat:nomina|2026-01": 1800, …}}
 *  GET    workspace/finanzas/{id}/adjuntos · POST workspace/finanzas/{id}/adjuntos {nombre, mime, clase, contenido(base64)}
 *  GET    workspace/finanzas/adjuntos/{id}  (devuelve el archivo en base64) · DELETE workspace/finanzas/adjuntos/{id}
 */
final class Finanzas {
 public const TIPOS=['egreso','entrada','inversionista','aporte','recibo','socio','persona','comision','pausa','accion'];
 private const FICHAS=['inversionista','socio','persona','pausa','accion'];
 private const MONEDAS=['USD','VES','EUR','USDT'];
 public const METODOS=['efectivo'=>'Efectivo','transferencia'=>'Transferencia','pago_movil'=>'Pago móvil','zelle'=>'Zelle','binance'=>'Binance','paypal'=>'PayPal','tarjeta'=>'Tarjeta','otro'=>'Otro'];
 public const CAT_GASTO=['comisiones_venta'=>'COGS','materiales'=>'COGS','plataformas'=>'COGS','nomina'=>'OPEX','alquiler'=>'OPEX','software'=>'OPEX','publicidad'=>'OPEX',
  'profesionales'=>'OPEX','internet'=>'OPEX','bancarias'=>'OPEX','formacion'=>'OPEX','otros'=>'OPEX','impuestos'=>'BELOW','depreciacion'=>'BELOW'];
 public const CAT_INVERSION=['captacion','producto','equipos','formacion_inv','otra_inv'];
 public const CAT_ENTRADA=['recurrente','unico','otro'];
 private const MIME=['application/pdf'=>'pdf','image/jpeg'=>'jpg','image/png'=>'png','image/webp'=>'webp','image/heic'=>'heic'];
 private const ADJ_MAX=6291456; // 6 MB por archivo
 private static bool $listo=false;
 public function __construct(public DB $db,public Auth $a){}

 /** Módulo de la pantalla (MODS) que manda sobre cada tipo de registro. */
 private static function modulo(string $tipo,array $d=[]):string{
  return match($tipo){
   'egreso'=>($d['clase']??'gasto')==='inversion'?'finInversion':'finGastos','entrada'=>'finCaja',
   'inversionista','aporte'=>'finInversionistas','recibo'=>($d['tipoRecibo']??'')==='utilidad'?'finUtilidades':'finInversionistas',
   'socio'=>'finUtilidades','persona','comision'=>'finComisiones','pausa'=>'finPausas','accion'=>'finPlan',default=>'finCaja'};
 }
 private function puede(string $mod,string $acc):bool{return $this->a->modulo($mod,$acc);}
 private function exigir(string $mod,string $acc):void{if(!$this->puede($mod,$acc))Http::fail($acc==='ver'?'Tu acceso no incluye este módulo de finanzas.':'Tu acceso no incluye esta acción. Si la necesitas, pídela a la administración.',403);}
 private function t():int{$t=(int)$this->a->tenant;if($t<=0)Http::fail('Entra a una subcuenta para usar Finanzas.',422);return $t;}

 public function route(string $p,string $m,array $b):array{
  $this->a->requireUser();$this->asegurar();$t=$this->t();
  if($p==='workspace/finanzas'&&$m==='GET')return $this->listado($t);
  if($p==='workspace/finanzas'&&$m==='POST')return $this->crear($t,$b);
  if($p==='workspace/finanzas/config'&&$m==='PUT')return $this->config($t,$b);
  if($p==='workspace/finanzas/presupuesto'&&$m==='PUT')return $this->presupuesto($t,$b);
  if(preg_match('~^workspace/finanzas/adjuntos/(\d{1,18})$~D',$p,$x)){if($m==='GET')return $this->adjunto($t,(int)$x[1]);if($m==='DELETE')return $this->borrarAdjunto($t,(int)$x[1]);}
  if(preg_match('~^workspace/finanzas/(\d{1,18})(?:/(anular|pagar|adjuntos))?$~D',$p,$x)){
   $id=(int)$x[1];$acc=$x[2]??'';
   if($acc===''&&$m==='PUT')return $this->editar($t,$id,$b);
   if($acc===''&&$m==='DELETE')return $this->borrar($t,$id);
   if($acc==='anular'&&$m==='POST')return $this->anular($t,$id,$b);
   if($acc==='pagar'&&$m==='POST')return $this->pagar($t,$id,$b);
   if($acc==='adjuntos'&&$m==='GET')return $this->adjuntos($t,$id);
   if($acc==='adjuntos'&&$m==='POST')return $this->adjuntar($t,$id,$b);
  }
  Http::fail('Ruta no disponible.',404);
 }

 /** Modo pruebas (SQLite): crea las tablas en bases viejas y siembra el ejemplo una vez por subcuenta de ASOCIM. */
 private function asegurar():void{
  if(self::$listo)return;self::$listo=true;
  if($this->db->sqlite()){try{$this->db->one('SELECT 1 FROM agora_fin LIMIT 1');}catch(\PDOException){$this->db->pdo->exec((string)file_get_contents(dirname(__DIR__,2).'/database/sqlite/008_finanzas.sql'));}}
  if(defined('AGORA_MODO_PRUEBAS')||$this->db->sqlite()){$t=(int)$this->a->tenant;if($t>0)try{self::sembrarEjemplo($this->db,$t,(int)$this->a->user['id'],(string)$this->a->user['name']);}catch(\Throwable $e){error_log('Agora finanzas · ejemplo: '.$e->getMessage());}}
 }

 // ---------------------------------------------------------------------------------------------- lectura
 private function listado(int $t):array{
  $ver=[];foreach(['finGastos','finInversion','finCaja','finDeudas','finMatriz','finRentabilidad','finInversionistas','finUtilidades','finComisiones','finPausas','finPlan'] as $mod)$ver[$mod]=$this->puede($mod,'ver');
  if(!array_filter($ver))Http::fail('Tu acceso no incluye los módulos de finanzas.',403);
  $dinero=$ver['finGastos']||$ver['finInversion']||$ver['finCaja']||$ver['finDeudas']||$ver['finMatriz']||$ver['finRentabilidad']||$ver['finInversionistas']||$ver['finUtilidades'];
  // 2.50.20 · Quien solo ve Comisiones, Pausas o Plan de acción no recibe egresos, caja, socios, saldo inicial ni presupuesto.
  $tipos=[];if($dinero)$tipos=array_diff(self::TIPOS,['pausa','accion']);elseif($ver['finComisiones'])$tipos=['persona','comision'];if($ver['finPausas'])$tipos[]='pausa';if($ver['finPlan'])$tipos[]='accion';
  $ph=implode(',',array_fill(0,count($tipos),'?'));
  $rows=$tipos?$this->db->all("SELECT id,tipo,fecha,monto_usd,estado,ref_id,numero,datos,anulado_at,anulado_nombre,anulado_motivo,created_nombre,created_at,updated_at FROM agora_fin WHERE tenant_id=? AND tipo IN ($ph) ORDER BY fecha DESC,id DESC LIMIT 20000",array_merge([$t],array_values($tipos))):[];
  $adj=[];foreach($this->db->all('SELECT registro_id,COUNT(*) n FROM agora_fin_adjuntos WHERE tenant_id=? AND borrado_at IS NULL GROUP BY registro_id',[$t]) as $r)$adj[(int)$r['registro_id']]=(int)$r['n'];
  $cfg=$dinero?$this->db->setting($t,'finanzas.config',[]):[];$anio=(int)gmdate('Y');
  $pres=[];if($dinero)foreach([$anio-1,$anio,$anio+1] as $y){$c=$this->db->setting($t,'finanzas.presupuesto.'.$y,null);if(is_array($c))$pres[(string)$y]=$c;}
  $acc=[];foreach($ver as $mod=>$v){if(!$v)continue;foreach(['crear','editar','eliminar','descargar'] as $a)$acc[$mod][$a]=$this->puede($mod,$a);}
  return ['registros'=>array_map(fn($r)=>$this->fila($r,$adj),$rows),'config'=>self::configLimpia($cfg),'presupuesto'=>$pres,'ver'=>$ver,'puede'=>$acc,
   'hoy'=>(new \DateTimeImmutable('now',new \DateTimeZone('America/Caracas')))->format('Y-m-d'),'metodos'=>self::METODOS,'moneda'=>'USD'];
 }
 private function fila(array $r,array $adj=[]):array{
  $d=json_decode((string)($r['datos']??''),true);
  return ['id'=>(int)$r['id'],'tipo'=>$r['tipo'],'fecha'=>$r['fecha']?substr((string)$r['fecha'],0,10):null,'usd'=>$r['monto_usd']!==null?round((float)$r['monto_usd'],2):null,
   'estado'=>$r['estado'],'ref'=>$r['ref_id']!==null?(int)$r['ref_id']:null,'numero'=>$r['numero'],'datos'=>is_array($d)?$d:[],
   'anulado'=>$r['anulado_at']?['en'=>gmdate('c',strtotime($r['anulado_at'].' UTC')),'por'=>$r['anulado_nombre'],'motivo'=>$r['anulado_motivo']]:null,
   'creadoPor'=>$r['created_nombre'],'creado'=>gmdate('c',strtotime($r['created_at'].' UTC')),'adjuntos'=>$adj[(int)$r['id']]??0];
 }
 private function registro(int $t,int $id):array{
  $r=$this->db->one('SELECT * FROM agora_fin WHERE id=? AND tenant_id=?',[$id,$t]);if(!$r)Http::fail('Ese registro no existe en esta subcuenta.',404);
  $r['_d']=json_decode((string)($r['datos']??''),true)?:[];return $r;
 }

 // ---------------------------------------------------------------------------------------------- validación
 /** 2.50.20 · Un pago con fecha futura salía de Cuentas por pagar y no aparecía en Caja hasta ese mes. */
 private static function noFutura(?string $f,string $campo):?string{
  if($f!==null&&$f>(new \DateTimeImmutable('now',new \DateTimeZone('America/Caracas')))->format('Y-m-d'))Http::fail("«{$campo}» no puede ser una fecha futura.");return $f;
 }
 private static function fecha(mixed $v,string $campo,bool $req=true):?string{
  if(($v===null||$v==='')&&!$req)return null;
  if(!is_string($v)||!preg_match('/^\d{4}-\d{2}-\d{2}$/D',$v)||\DateTimeImmutable::createFromFormat('!Y-m-d',$v)?->format('Y-m-d')!==$v)Http::fail("Revisa la fecha de «{$campo}».");
  if($v<'2000-01-01'||$v>'2100-12-31')Http::fail("La fecha de «{$campo}» está fuera de rango.");
  return $v;
 }
 private static function num(mixed $v,string $campo,float $min=0,float $max=1e12,bool $req=true):?float{
  if(($v===null||$v==='')&&!$req)return null;
  if(is_string($v))$v=str_replace(',','.',trim($v));
  if(!is_numeric($v))Http::fail("Escribe un número en «{$campo}».");$n=(float)$v;
  if($n<$min||$n>$max)Http::fail("«{$campo}» está fuera de rango.");return $n;
 }
 private static function txt(array $d,string $k,int $max,bool $req=false,string $et=''):string{
  $v=$d[$k]??'';if(!is_string($v)&&!is_numeric($v))$v='';$v=trim(preg_replace('/\s+/u',' ',(string)$v));
  if($req&&$v==='')Http::fail('Falta «'.($et?:$k).'».');if(mb_strlen($v)>$max)$v=mb_substr($v,0,$max);return $v;
 }
 private static function opcion(mixed $v,array $ok,string $campo,?string $def=null):string{
  if(($v===null||$v==='')&&$def!==null)return $def;if(!is_string($v)||!in_array($v,$ok,true))Http::fail("Elige una opción válida en «{$campo}».");return $v;
 }
 /** Monto en su moneda y su equivalente en US$ (tasa = unidades de esa moneda por 1 US$). */
 private static function dinero(array $d,string $et='Monto'):array{
  $monto=self::num($d['monto']??null,$et,0.01);$mon=self::opcion($d['moneda']??'USD',self::MONEDAS,'Moneda','USD');
  $tasa=$mon==='USD'?1.0:self::num($d['tasa']??null,'Tasa de cambio',0.000001,1e9);
  return ['monto'=>round($monto,2),'moneda'=>$mon,'tasa'=>$tasa,'usd'=>round($monto/$tasa,2)];
 }
 private function categoriasExtra(int $t):array{$c=$this->db->setting($t,'finanzas.config',[]);return is_array($c['categoriasExtra']??null)?$c['categoriasExtra']:[];}
 private function ref(int $t,mixed $id,string $tipo,string $et):int{
  $id=(int)$id;if($id<=0)Http::fail("Elige {$et}.");
  $r=$this->db->one('SELECT id FROM agora_fin WHERE id=? AND tenant_id=? AND tipo=? AND anulado_at IS NULL',[$id,$t,$tipo]);if(!$r)Http::fail("Ese {$et} no existe.",404);return $id;
 }

 /** Limpia los datos de un tipo. Devuelve [datos, fecha, usd, estado, ref]. */
 private function limpiar(int $t,string $tipo,array $d,?array $antes=null):array{
  $hoy=gmdate('Y-m-d');
  switch($tipo){
   case 'egreso':{
    $clase=self::opcion($d['clase']??'gasto',['gasto','inversion'],'Tipo de egreso','gasto');
    $extra=array_column(array_filter($this->categoriasExtra($t),fn($c)=>($c['clase']??'')===$clase),'id');
    $cats=$clase==='gasto'?array_keys(self::CAT_GASTO):self::CAT_INVERSION;
    $cat=self::opcion($d['categoria']??'',array_merge($cats,$extra),'Categoría');
    $fecha=self::fecha($d['fecha']??null,'Fecha');$m=self::dinero($d);
    $por=(string)($d['pagadoPor']??'empresa');
    if($por!=='empresa'){if(!preg_match('/^(inv|soc):(\d{1,18})$/D',$por,$x))Http::fail('Elige quién lo pagó.');$this->ref($t,$x[2],$x[1]==='inv'?'inversionista':'socio',$x[1]==='inv'?'inversionista':'socio');}
    $pagado=$por!=='empresa'?true:filter_var($d['pagado']??true,FILTER_VALIDATE_BOOLEAN);
    $metodo=$pagado?self::opcion($d['metodo']??'',array_keys(self::METODOS),'Método de pago','otro'):'';
    $fp=$pagado?self::noFutura(self::fecha($d['fechaPago']??null,'Fecha del pago',false)??$fecha,'Fecha del pago'):null;
    $vence=$pagado?null:self::fecha($d['vence']??null,'Vence',false);
    if(!$pagado&&!$vence)Http::fail('Escribe cuándo vence el pago (queda por pagar).');
    if($vence&&$vence<$fecha)Http::fail('El vencimiento no puede ser antes de la fecha del egreso.');
    $out=['clase'=>$clase,'categoria'=>$cat,'concepto'=>self::txt($d,'concepto',160,true,'Concepto')]+$m+['pagadoPor'=>$por,'proveedor'=>self::txt($d,'proveedor',120),
     'factura'=>self::txt($d,'factura',40),'pagado'=>$pagado,'metodo'=>$metodo,'referencia'=>$pagado?self::txt($d,'referencia',60):'','fechaPago'=>$fp,'vence'=>$vence,'nota'=>self::txt($d,'nota',400)];
    return [$out,$fecha,$m['usd'],$pagado?'pagado':'por_pagar',null];}
   case 'entrada':{
    $fecha=self::fecha($d['fecha']??null,'Fecha');$m=self::dinero($d);
    $out=['clase'=>self::opcion($d['clase']??'cobro',['cobro','otro'],'Tipo','cobro'),'categoria'=>self::opcion($d['categoria']??'recurrente',self::CAT_ENTRADA,'Tipo de ingreso','recurrente'),
     'concepto'=>self::txt($d,'concepto',160,true,'Concepto'),'cliente'=>self::txt($d,'cliente',120)]+$m+['metodo'=>self::opcion($d['metodo']??'',array_keys(self::METODOS),'Método','otro'),
     'referencia'=>self::txt($d,'referencia',60),'nota'=>self::txt($d,'nota',400)];
    return [$out,$fecha,$m['usd'],'cobrado',null];}
   case 'inversionista':
    return [['nombre'=>self::txt($d,'nombre',60,true,'Nombre'),'apellido'=>self::txt($d,'apellido',60),'documento'=>self::txt($d,'documento',20),'telefono'=>self::txt($d,'telefono',30),
     'correo'=>self::txt($d,'correo',90),'nota'=>self::txt($d,'nota',300)],null,null,'activo',null];
   case 'socio':{
    $bp=(int)round(self::num($d['participacion']??null,'Participación',0,10000));
    $otros=0;foreach($this->db->all("SELECT id,datos FROM agora_fin WHERE tenant_id=? AND tipo='socio' AND anulado_at IS NULL",[$t]) as $s){if($antes&&(int)$s['id']===(int)$antes['id'])continue;$otros+=(int)((json_decode((string)$s['datos'],true)['participacion'])??0);}
    if($otros+$bp>10000)Http::fail('La suma de las participaciones pasaría de 100 %. Quedan '.number_format((10000-$otros)/100,2,',','.').' % por asignar.');
    return [['nombre'=>self::txt($d,'nombre',60,true,'Nombre'),'apellido'=>self::txt($d,'apellido',60),'documento'=>self::txt($d,'documento',20),'telefono'=>self::txt($d,'telefono',30),
     'correo'=>self::txt($d,'correo',90),'participacion'=>$bp,'nota'=>self::txt($d,'nota',300)],null,null,'activo',null];}
   case 'persona':
    return [['nombre'=>self::txt($d,'nombre',80,true,'Nombre'),'rol'=>self::txt($d,'rol',60),'modalidad'=>self::opcion($d['modalidad']??'comision',['comision','implementacion','mixta'],'Cómo cobra','comision'),
     'pctRec'=>round(self::num($d['pctRec']??0,'% recurrente',0,100),2),'pctUni'=>round(self::num($d['pctUni']??0,'% único',0,100),2),'tarifa'=>round(self::num($d['tarifa']??0,'Tarifa por implementación',0,1e7),2)],null,null,'activo',null];
   case 'aporte':{
    $ref=$this->ref($t,$d['inversionista']??$d['ref']??0,'inversionista','el inversionista');$fecha=self::fecha($d['fecha']??null,'Fecha');$m=self::dinero($d);
    $forma=self::opcion($d['forma']??'efectivo',['efectivo','prestamo','especie'],'Forma del aporte','efectivo');
    $out=['forma'=>$forma,'reembolsable'=>$forma==='prestamo'?true:filter_var($d['reembolsable']??false,FILTER_VALIDATE_BOOLEAN),'concepto'=>self::txt($d,'concepto',160,true,'Concepto')]+$m
     +['metodo'=>$forma==='especie'?'':self::opcion($d['metodo']??'',array_keys(self::METODOS),'Método','otro'),'referencia'=>self::txt($d,'referencia',60),'nota'=>self::txt($d,'nota',400)];
    return [$out,$fecha,$m['usd'],'registrado',$ref];}
   case 'recibo':{
    $tr=self::opcion($d['tipoRecibo']??'inversionista',['inversionista','utilidad'],'Tipo de recibo');$ref=$this->ref($t,$d['ref']??0,$tr==='utilidad'?'socio':'inversionista',$tr==='utilidad'?'el socio':'el inversionista');
    $fecha=self::noFutura(self::fecha($d['fecha']??null,'Fecha'),'Fecha');$m=self::dinero($d);
    $out=['tipoRecibo'=>$tr,'beneficiario'=>self::txt($d,'beneficiario',120,true,'Pagado a'),'concepto'=>self::txt($d,'concepto',160,true,'Concepto')]+$m
     +['metodo'=>self::opcion($d['metodo']??'',array_keys(self::METODOS),'Método','otro'),'referencia'=>self::txt($d,'referencia',60),'periodo'=>preg_match('/^\d{4}(-\d{2})?$/D',(string)($d['periodo']??''))?(string)$d['periodo']:'','nota'=>self::txt($d,'nota',400)];
    return [$out,$fecha,$m['usd'],'emitido',$ref];}
   case 'comision':{
    $ref=$this->ref($t,$d['persona']??$d['ref']??0,'persona','la persona');$fecha=self::fecha($d['fecha']??null,'Fecha');
    $base=round(self::num($d['base']??0,'Base',0,1e10),2);$pct=round(self::num($d['pct']??0,'Porcentaje',0,100),2);
    if(($d['monto']??'')===''&&$base>0&&$pct>0)$d['monto']=round($base*$pct/100,2);
    $m=self::dinero($d,'Monto a pagar');$pagada=filter_var($d['pagada']??false,FILTER_VALIDATE_BOOLEAN);
    $out=['tipoCom'=>self::opcion($d['tipoCom']??'venta',['venta','implementacion','bono'],'Tipo de pago','venta'),'concepto'=>self::txt($d,'concepto',160,true,'Concepto'),'cliente'=>self::txt($d,'cliente',120),'base'=>$base,'pct'=>$pct]+$m
     +['pagada'=>$pagada,'fechaPago'=>$pagada?self::noFutura(self::fecha($d['fechaPago']??null,'Fecha del pago',false)??$fecha,'Fecha del pago'):null,'metodo'=>$pagada?self::opcion($d['metodo']??'',array_keys(self::METODOS),'Método','otro'):'','referencia'=>$pagada?self::txt($d,'referencia',60):''];
    return [$out,$fecha,$m['usd'],$pagada?'pagada':'pendiente',$ref];}
   case 'pausa':{
    $desde=self::fecha($d['desde']??null,'Desde');$hasta=self::fecha($d['hasta']??null,'Hasta',false);if($hasta&&$hasta<$desde)Http::fail('«Hasta» no puede ser antes de «Desde».');
    $out=['cliente'=>self::txt($d,'cliente',120,true,'Cliente'),'motivo'=>self::opcion($d['motivo']??'solicitud',['solicitud','falta_pago','vacaciones','otro'],'Motivo','solicitud'),'desde'=>$desde,'hasta'=>$hasta,
     'montoMensual'=>round(self::num($d['montoMensual']??0,'Ingreso fijo mensual',0,1e9),2),'nota'=>self::txt($d,'nota',300)];
    return [$out,$desde,null,$hasta&&$hasta<=$hoy?'terminada':'activa',null];}
   case 'accion':{
    $vence=self::fecha($d['vence']??null,'Fecha límite');
    $out=['titulo'=>self::txt($d,'titulo',160,true,'Tarea'),'horizonte'=>self::opcion($d['horizonte']??'D30',['D15','D30','D60','D90'],'Horizonte','D30'),'responsable'=>self::txt($d,'responsable',80),
     'vence'=>$vence,'estado'=>self::opcion($d['estado']??'pendiente',['pendiente','en_curso','hecha'],'Estado','pendiente'),'nota'=>self::txt($d,'nota',400)];
    return [$out,$vence,null,$out['estado'],null];}
  }
  Http::fail('Tipo de registro inválido.');
 }

 // ---------------------------------------------------------------------------------------------- escritura
 private function crear(int $t,array $b):array{
  $tipo=self::opcion($b['tipo']??'',self::TIPOS,'Tipo');$d=is_array($b['datos']??null)?$b['datos']:[];
  if(isset($b['ref']))$d['ref']=$b['ref'];
  $this->exigir(self::modulo($tipo,$d),'crear');
  [$datos,$fecha,$usd,$estado,$ref]=$this->limpiar($t,$tipo,$d);
  $u=$this->a->user;
  $id=$this->db->transaction(function()use($t,$tipo,$datos,$fecha,$usd,$estado,$ref,$u){
   $num=null;if($tipo==='recibo'){ // 2.50.20 · con la subcuenta bloqueada: dos personas a la vez sacaban el mismo número
    $this->db->one('SELECT id FROM agora_tenants WHERE id=? FOR UPDATE',[$t]);
    $n=(int)($this->db->one("SELECT MAX(CAST(SUBSTRING(numero,3) AS UNSIGNED)) n FROM agora_fin WHERE tenant_id=? AND tipo='recibo' FOR UPDATE",[$t])['n']??0)+1;$num='R-'.str_pad((string)$n,6,'0',STR_PAD_LEFT);}
   $this->db->run('INSERT INTO agora_fin(tenant_id,tipo,fecha,monto_usd,estado,ref_id,numero,datos,created_by,created_nombre,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,UTC_TIMESTAMP(),UTC_TIMESTAMP())',
    [$t,$tipo,$fecha,$usd,$estado,$ref,$num,DB::json($datos),(int)$u['id'],(string)$u['name']]);
   return (int)$this->db->pdo->lastInsertId();
  });
  $this->a->audit('finanzas.'.$tipo.'.creado','finanzas',(string)$id,['detalle'=>self::resumen($tipo,$datos,$usd)]);
  return ['ok'=>true,'item'=>$this->fila($this->db->one('SELECT * FROM agora_fin WHERE id=?',[$id]))];
 }
 private function editar(int $t,int $id,array $b):array{
  $r=$this->registro($t,$id);if($r['anulado_at'])Http::fail('Ese registro está anulado: ya no se puede editar.',409);
  $d=is_array($b['datos']??null)?$b['datos']:[];if($r['ref_id']!==null&&!isset($d['ref'])&&!isset($d['inversionista'])&&!isset($d['persona']))$d['ref']=(int)$r['ref_id'];
  $mod=self::modulo($r['tipo'],$r['_d']);$this->exigir($mod,'editar');
  if($r['tipo']==='egreso'&&($d['clase']??$r['_d']['clase']??'gasto')!==($r['_d']['clase']??'gasto'))$this->exigir(self::modulo('egreso',$d),'editar');
  [$datos,$fecha,$usd,$estado,$ref]=$this->limpiar($t,$r['tipo'],$d,$r);
  if($r['tipo']==='recibo')$estado=$r['estado'];
  $this->db->run('UPDATE agora_fin SET fecha=?,monto_usd=?,estado=?,ref_id=?,datos=?,updated_at=UTC_TIMESTAMP() WHERE id=? AND tenant_id=?',[$fecha,$usd,$estado,$ref,DB::json($datos),$id,$t]);
  $cambios=[];foreach($datos as $k=>$v)if(($r['_d'][$k]??null)!==$v)$cambios[]=$k;
  $this->a->audit('finanzas.'.$r['tipo'].'.editado','finanzas',(string)$id,['detalle'=>self::resumen($r['tipo'],$datos,$usd),'campos'=>$cambios]);
  return ['ok'=>true,'item'=>$this->fila($this->db->one('SELECT * FROM agora_fin WHERE id=?',[$id]))];
 }
 private function borrar(int $t,int $id):array{
  $r=$this->registro($t,$id);if(!in_array($r['tipo'],self::FICHAS,true))Http::fail('Los movimientos de dinero no se borran: usa «Anular» con su motivo.',409);
  $this->exigir(self::modulo($r['tipo'],$r['_d']),'eliminar');
  $usos=0;if(in_array($r['tipo'],['inversionista','socio','persona'],true)){
   $usos=(int)($this->db->one('SELECT COUNT(*) n FROM agora_fin WHERE tenant_id=? AND ref_id=?',[$t,$id])['n']??0);
   $clave=($r['tipo']==='inversionista'?'inv:':'soc:').$id;if($r['tipo']!=='persona')foreach($this->db->all("SELECT datos FROM agora_fin WHERE tenant_id=? AND tipo='egreso'",[$t]) as $e)if((json_decode((string)$e['datos'],true)['pagadoPor']??'')===$clave)$usos++;
  }
  if($usos)Http::fail('Tiene movimientos registrados ('.$usos.'): no se puede borrar. Sus movimientos se pueden anular uno por uno.',409);
  $this->db->run('DELETE FROM agora_fin WHERE id=? AND tenant_id=?',[$id,$t]);
  $this->a->audit('finanzas.'.$r['tipo'].'.borrado','finanzas',(string)$id,['detalle'=>self::resumen($r['tipo'],$r['_d'],null)]);
  return ['ok'=>true,'id'=>$id];
 }
 private function anular(int $t,int $id,array $b):array{
  $r=$this->registro($t,$id);if($r['anulado_at'])Http::fail('Ese registro ya estaba anulado.',409);
  if(in_array($r['tipo'],self::FICHAS,true))Http::fail('Las fichas no se anulan: se editan o se borran.',409);
  $this->exigir(self::modulo($r['tipo'],$r['_d']),'eliminar');
  $motivo=trim((string)($b['motivo']??''));if(mb_strlen($motivo)<4)Http::fail('Escribe el motivo de la anulación (al menos 4 letras).');$motivo=mb_substr($motivo,0,300);
  $this->db->run('UPDATE agora_fin SET anulado_at=UTC_TIMESTAMP(),anulado_nombre=?,anulado_motivo=?,updated_at=UTC_TIMESTAMP() WHERE id=? AND tenant_id=?',[(string)$this->a->user['name'],$motivo,$id,$t]);
  $this->a->audit('finanzas.'.$r['tipo'].'.anulado','finanzas',(string)$id,['detalle'=>self::resumen($r['tipo'],$r['_d'],$r['monto_usd']!==null?(float)$r['monto_usd']:null),'motivo'=>$motivo]);
  return ['ok'=>true,'item'=>$this->fila($this->db->one('SELECT * FROM agora_fin WHERE id=?',[$id]))];
 }
 private function pagar(int $t,int $id,array $b):array{
  $r=$this->registro($t,$id);if($r['anulado_at'])Http::fail('Ese registro está anulado.',409);
  $d=$r['_d'];
  if($r['tipo']==='egreso'){if(($d['pagado']??true)===true)Http::fail('Ese egreso ya está pagado.',409);$mod=self::modulo('egreso',$d);if(!$this->puede($mod,'editar')&&!$this->puede('finDeudas','editar'))$this->exigir($mod,'editar');}
  elseif($r['tipo']==='comision'){if(($d['pagada']??false)===true)Http::fail('Esa comisión ya está pagada.',409);if(!$this->puede('finComisiones','editar')&&!$this->puede('finDeudas','editar'))$this->exigir('finComisiones','editar');}
  else Http::fail('Solo se registra el pago de un egreso por pagar o de una comisión pendiente.',409);
  $fp=self::noFutura(self::fecha($b['fechaPago']??(new \DateTimeImmutable('now',new \DateTimeZone('America/Caracas')))->format('Y-m-d'),'Fecha del pago'),'Fecha del pago');if($fp<(string)$r['fecha'])Http::fail('El pago no puede ser antes de la fecha del registro.');
  $d['metodo']=self::opcion($b['metodo']??'',array_keys(self::METODOS),'Método de pago');$d['referencia']=self::txt($b,'referencia',60);$d['fechaPago']=$fp;
  if($r['tipo']==='egreso'){$d['pagado']=true;$d['vence']=null;$estado='pagado';}else{$d['pagada']=true;$estado='pagada';}
  $this->db->run('UPDATE agora_fin SET estado=?,datos=?,updated_at=UTC_TIMESTAMP() WHERE id=? AND tenant_id=?',[$estado,DB::json($d),$id,$t]);
  $this->a->audit('finanzas.'.$r['tipo'].'.pagado','finanzas',(string)$id,['detalle'=>self::resumen($r['tipo'],$d,(float)$r['monto_usd']),'fechaPago'=>$fp,'metodo'=>$d['metodo']]);
  return ['ok'=>true,'item'=>$this->fila($this->db->one('SELECT * FROM agora_fin WHERE id=?',[$id]))];
 }
 private static function configLimpia(mixed $c):array{
  $c=is_array($c)?$c:[];$ini=is_string($c['inicio']??null)&&preg_match('/^\d{4}-(0[1-9]|1[0-2])$/D',$c['inicio'])?$c['inicio']:null;
  return ['saldoInicial'=>round((float)($c['saldoInicial']??0),2),'inicio'=>$ini,'categoriasExtra'=>array_values(array_filter(is_array($c['categoriasExtra']??null)?$c['categoriasExtra']:[],'is_array'))];
 }
 private function config(int $t,array $b):array{
  if(!$this->puede('finCaja','editar')&&!$this->puede('finMatriz','editar'))$this->exigir('finCaja','editar');
  $c=self::configLimpia($this->db->setting($t,'finanzas.config',[]));
  if(array_key_exists('saldoInicial',$b))$c['saldoInicial']=round(self::num($b['saldoInicial'],'Saldo inicial',-1e10,1e10),2);
  if(array_key_exists('inicio',$b)){if($b['inicio']===null||$b['inicio']==='')$c['inicio']=null;else $c['inicio']=Http::period($b['inicio']);}
  if(array_key_exists('categoriasExtra',$b)){
   $l=$b['categoriasExtra'];if(!is_array($l)||!array_is_list($l)||count($l)>60)Http::fail('Hasta 60 conceptos propios.');$out=[];
   foreach($l as $x){if(!is_array($x))Http::fail('Concepto inválido.');$id=(string)($x['id']??'');if(!preg_match('/^x_[a-z0-9_]{2,30}$/D',$id))Http::fail('Identificador de concepto inválido.');
    $clase=self::opcion($x['clase']??'gasto',['gasto','inversion','entrada'],'Clase');$out[]=['id'=>$id,'nombre'=>self::txt($x,'nombre',80,true,'Nombre del concepto'),'clase'=>$clase,'grupo'=>$clase==='gasto'?self::opcion($x['grupo']??'OPEX',['COGS','OPEX','BELOW'],'Grupo','OPEX'):null];}
   $c['categoriasExtra']=$out;}
  $this->db->saveSetting($t,'finanzas.config',$c);$this->a->audit('finanzas.ajustes','finanzas','',['saldoInicial'=>$c['saldoInicial'],'inicio'=>$c['inicio'],'conceptos'=>count($c['categoriasExtra'])]);
  return ['ok'=>true,'config'=>$c];
 }
 private function presupuesto(int $t,array $b):array{
  $this->exigir('finMatriz','editar');$y=Http::integer($b['anio']??0,2000,2100);$c=$b['celdas']??null;
  if(!is_array($c)||count($c)>3000)Http::fail('Presupuesto inválido.');
  $act=$this->db->setting($t,'finanzas.presupuesto.'.$y,[]);$act=is_array($act)?$act:[];
  foreach($c as $k=>$v){if(!is_string($k)||!preg_match('/^(ing|cat|inv):[a-z0-9_]{2,32}\|'.$y.'-(0[1-9]|1[0-2])$/D',$k))Http::fail('Celda inválida: '.mb_substr((string)$k,0,40));
   if($v===null||$v===''){unset($act[$k]);continue;}$act[$k]=round(self::num($v,'Monto previsto',0,1e10),2);}
  $this->db->saveSetting($t,'finanzas.presupuesto.'.$y,$act);$this->a->audit('finanzas.presupuesto','finanzas',(string)$y,['celdas'=>count($c)]);
  return ['ok'=>true,'anio'=>$y,'presupuesto'=>$act];
 }

 // ---------------------------------------------------------------------------------------------- adjuntos
 private static function dir(int $t):string{$d=dirname(__DIR__,3).'/storage/finanzas/'.$t;if(!is_dir($d)&&!@mkdir($d,0770,true)&&!is_dir($d))Http::fail('No se pudo preparar la carpeta de adjuntos en servidor/storage/. Dale permisos de escritura al usuario del sitio.',503);return $d;}
 private function adjuntos(int $t,int $id):array{
  $r=$this->registro($t,$id);$this->exigir(self::modulo($r['tipo'],$r['_d']),'ver');
  $l=$this->db->all('SELECT id,clase,nombre,mime,bytes,created_nombre,created_at FROM agora_fin_adjuntos WHERE tenant_id=? AND registro_id=? AND borrado_at IS NULL ORDER BY id',[$t,$id]);
  return ['items'=>array_map(fn($a)=>['id'=>(int)$a['id'],'clase'=>$a['clase'],'nombre'=>$a['nombre'],'mime'=>$a['mime'],'bytes'=>(int)$a['bytes'],'por'=>$a['created_nombre'],'en'=>gmdate('c',strtotime($a['created_at'].' UTC'))],$l)];
 }
 private function adjuntar(int $t,int $id,array $b):array{
  $r=$this->registro($t,$id);$mod=self::modulo($r['tipo'],$r['_d']);if(!$this->puede($mod,'crear')&&!$this->puede($mod,'editar'))$this->exigir($mod,'editar');
  $mime=self::opcion($b['mime']??'',array_keys(self::MIME),'Tipo de archivo (PDF, JPG, PNG, WEBP o HEIC)');
  $raw=base64_decode((string)($b['contenido']??''),true);if($raw===false||$raw==='')Http::fail('El archivo llegó vacío o dañado.');
  if(strlen($raw)>self::ADJ_MAX)Http::fail('El archivo pasa de 6 MB. Usa uno más liviano.',413);
  $sig=substr($raw,0,12);$okSig=match($mime){'application/pdf'=>str_starts_with($sig,'%PDF'),'image/jpeg'=>str_starts_with($sig,"\xFF\xD8\xFF"),'image/png'=>str_starts_with($sig,"\x89PNG"),'image/webp'=>str_starts_with($sig,'RIFF')&&substr($sig,8,4)==='WEBP',default=>true};
  if(!$okSig)Http::fail('El contenido no coincide con el tipo de archivo.');
  if((int)($this->db->one('SELECT COUNT(*) n FROM agora_fin_adjuntos WHERE tenant_id=? AND registro_id=? AND borrado_at IS NULL',[$t,$id])['n']??0)>=10)Http::fail('Hasta 10 adjuntos por registro.');
  $nombre=preg_replace('/[^\p{L}\p{N} ._()-]+/u','',self::txt($b,'nombre',150,true,'Nombre del archivo'))?:'archivo';$clase=self::opcion($b['clase']??'otro',['factura','recibo','comprobante','otro'],'Clase','otro');
  $arch=bin2hex(random_bytes(16)).'.'.self::MIME[$mime];if(file_put_contents(self::dir($t).'/'.$arch,$raw)===false)Http::fail('No se pudo guardar el archivo en el servidor.',503);
  $u=$this->a->user;$this->db->run('INSERT INTO agora_fin_adjuntos(tenant_id,registro_id,clase,nombre,mime,bytes,archivo,sha256,created_by,created_nombre,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,UTC_TIMESTAMP())',
   [$t,$id,$clase,$nombre,$mime,strlen($raw),$arch,hash('sha256',$raw),(int)$u['id'],(string)$u['name']]);
  $aid=(int)$this->db->pdo->lastInsertId();$this->a->audit('finanzas.adjunto.agregado','finanzas',(string)$id,['detalle'=>$nombre,'bytes'=>strlen($raw)]);
  return ['ok'=>true,'id'=>$aid]+$this->adjuntos($t,$id);
 }
 private function adjuntoFila(int $t,int $aid):array{$a=$this->db->one('SELECT * FROM agora_fin_adjuntos WHERE id=? AND tenant_id=? AND borrado_at IS NULL',[$aid,$t]);if(!$a)Http::fail('Ese adjunto no existe.',404);return $a;}
 private function adjunto(int $t,int $aid):array{
  $a=$this->adjuntoFila($t,$aid);$r=$this->registro($t,(int)$a['registro_id']);$this->exigir(self::modulo($r['tipo'],$r['_d']),'ver');
  $f=self::dir($t).'/'.basename((string)$a['archivo']);if(!is_file($f))Http::fail('El archivo ya no está en el servidor.',410);
  $raw=(string)file_get_contents($f);if(!hash_equals((string)$a['sha256'],hash('sha256',$raw)))Http::fail('El archivo cambió en el servidor y no coincide con el original: no se muestra.',409);
  return ['nombre'=>$a['nombre'],'mime'=>$a['mime'],'contenido'=>base64_encode($raw)];
 }
 private function borrarAdjunto(int $t,int $aid):array{
  $a=$this->adjuntoFila($t,$aid);$r=$this->registro($t,(int)$a['registro_id']);$this->exigir(self::modulo($r['tipo'],$r['_d']),'editar');
  $this->db->run('UPDATE agora_fin_adjuntos SET borrado_at=UTC_TIMESTAMP() WHERE id=? AND tenant_id=?',[$aid,$t]);
  $this->a->audit('finanzas.adjunto.quitado','finanzas',(string)$a['registro_id'],['detalle'=>$a['nombre']]);
  return ['ok'=>true]+$this->adjuntos($t,(int)$a['registro_id']);
 }

 private static function resumen(string $tipo,array $d,?float $usd):string{
  $txt=$d['concepto']??$d['titulo']??$d['cliente']??trim(($d['nombre']??'').' '.($d['apellido']??''));
  return mb_substr($tipo.': '.$txt.($usd!==null?' · US$ '.number_format($usd,2,',','.'):''),0,300);
 }

 // ---------------------------------------------------------------------------------------------- ejemplo (modo pruebas)
 /** Siembra datos de ejemplo (servidor/datos-sinteticos/finanzas-ejemplo.json, con fechas relativas al mes actual) en una subcuenta de ASOCIM, una sola vez. */
 public static function sembrarEjemplo(DB $db,int $t,int $uid,string $nombre):void{
  if($db->setting($t,'finanzas.ejemplo',null)!==null)return;
  $ten=$db->one('SELECT name,subaccount,code FROM agora_tenants WHERE id=?',[$t]);if(!$ten||!str_contains(strtolower($ten['name'].' '.$ten['subaccount'].' '.$ten['code']),'asocim'))return;
  if($db->one('SELECT 1 FROM agora_fin WHERE tenant_id=? LIMIT 1',[$t])){$db->saveSetting($t,'finanzas.ejemplo',['omitido'=>true]);return;}
  $f=dirname(__DIR__,3).'/datos-sinteticos/finanzas-ejemplo.json';if(!is_file($f))return;
  $j=json_decode((string)file_get_contents($f),true);if(!is_array($j))return;
  $base=new \DateTimeImmutable('first day of this month',new \DateTimeZone('America/Caracas'));$hoy=new \DateTimeImmutable('today',new \DateTimeZone('America/Caracas'));
  $fe=function(mixed $v)use($base,$hoy):mixed{if(!is_array($v))return $v;if(isset($v['dias']))return $hoy->modify(($v['dias']>=0?'+':'').(int)$v['dias'].' days')->format('Y-m-d');
   $mes=$base->modify(((int)($v['m']??0)>=0?'+':'').(int)($v['m']??0).' months');$d=min((int)($v['d']??1),(int)$mes->format('t'));return $mes->setDate((int)$mes->format('Y'),(int)$mes->format('m'),$d)->format('Y-m-d');};
  $db->transaction(function()use($db,$t,$uid,$nombre,$j,$fe,$base,$hoy){
   $ids=[];$nrec=0;
   foreach($j['registros']??[] as $r){
    $d=$r['datos']??[];foreach($d as $k=>$v)if(is_array($v))$d[$k]=$fe($v);
    $fecha=isset($r['m'])?$fe(['m'=>$r['m'],'d'=>$r['d']??1]):null;
    if($fecha&&$fecha>$hoy->format('Y-m-d'))$fecha=$hoy->format('Y-m-d');
    $tipo=$r['tipo'];$usd=null;$estado='activo';$ref=isset($r['ref'])?($ids[$r['ref']]??null):null;$num=null;
    if(isset($d['monto']))$usd=round((float)$d['monto']/(float)($d['tasa']??1),2);
    if($tipo==='egreso'){if(is_string($d['pagadoPor']??null)&&preg_match('/^(inv|soc):(\w+)$/',$d['pagadoPor'],$x))$d['pagadoPor']=$x[1].':'.($ids[$x[2]]??0);$estado=$d['pagado']?'pagado':'por_pagar';if($d['pagado']&&empty($d['fechaPago']))$d['fechaPago']=$fecha;}
    elseif($tipo==='entrada')$estado='cobrado';elseif($tipo==='aporte')$estado='registrado';
    elseif($tipo==='recibo'){$estado='emitido';$num='R-'.str_pad((string)++$nrec,6,'0',STR_PAD_LEFT);}
    elseif($tipo==='comision'){$estado=$d['pagada']?'pagada':'pendiente';if($d['pagada']&&empty($d['fechaPago']))$d['fechaPago']=$fecha;}
    elseif($tipo==='pausa'){$fecha=$d['desde'];$estado=!empty($d['hasta'])&&$d['hasta']<=$hoy->format('Y-m-d')?'terminada':'activa';}
    elseif($tipo==='accion'){$fecha=$d['vence'];$estado=$d['estado'];}
    $db->run('INSERT INTO agora_fin(tenant_id,tipo,fecha,monto_usd,estado,ref_id,numero,datos,created_by,created_nombre,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,UTC_TIMESTAMP(),UTC_TIMESTAMP())',[$t,$tipo,$fecha,$usd,$estado,$ref,$num,DB::json($d),$uid,$nombre]);
    if(isset($r['clave']))$ids[$r['clave']]=(int)$db->pdo->lastInsertId();
   }
   $cfg=$j['config']??[];$ini=$base->modify(((int)($cfg['inicio']['m']??-3)).' months')->format('Y-m');
   $db->saveSetting($t,'finanzas.config',['saldoInicial'=>(float)($cfg['saldoInicial']??0),'inicio'=>$ini,'categoriasExtra'=>[]]);
   $pres=[];$y=(int)$base->format('Y');foreach(($j['presupuestoBase']??[]) as $k=>$v)for($mm=1;$mm<=12;$mm++)$pres[$k.'|'.$y.'-'.str_pad((string)$mm,2,'0',STR_PAD_LEFT)]=(float)$v;
   if($pres)$db->saveSetting($t,'finanzas.presupuesto.'.$y,$pres);
   $db->saveSetting($t,'finanzas.ejemplo',['fecha'=>gmdate('Y-m-d H:i:s')]);
  });
 }
}
