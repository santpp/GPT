<?php
/* © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt. */
declare(strict_types=1);
namespace Agora\Security;
use Agora\Core\{DB,Http};

/**
 * Agora New App 2.29.0 · Permisos individuales por módulo (pedido del usuario).
 * Cada módulo tiene un permiso general «ver» y, si aplica, crear, editar, eliminar y descargar. Si «ver» está apagado la persona no
 * entra al módulo aunque tenga las acciones encendidas. Son restricciones dentro de lo que permite su rol (no dan más de lo que el rol da).
 * Se guardan en agora_settings(subcuenta, 'permissions.user.<id>') bajo 'modulos' => [módulo => [acción => false]] (solo lo apagado).
 * El servidor lo exige aquí, ruta por ruta (exigir()); la pantalla esconde el módulo y los botones.
 */
final class Modulos {
 public const ACCIONES=['ver'=>'Ver','crear'=>'Crear','editar'=>'Editar','eliminar'=>'Eliminar','descargar'=>'Descargar'];
 /** módulo => acciones que tiene (además de «ver»). Los ids son los de la pantalla (MODS). */
 public const MODULOS=[
  'comercial'=>['descargar'],'inicio'=>['descargar'],'bandeja'=>['crear','editar'],'contactos'=>['crear','editar','descargar'],
  'oportunidades'=>['crear','editar','descargar'],'tareas'=>['crear','editar'],'equipo'=>['descargar'],'publicidad'=>['descargar'],'redes'=>['descargar'],
  'ventas'=>['crear','editar','descargar'],'facturacion'=>['editar','descargar'],'productos'=>['crear','editar','eliminar'],'catalogo'=>['descargar'],
  'costos'=>['editar','descargar'],'tendencias'=>['descargar'],'calidad'=>['descargar'],
  'facturas'=>['crear','editar','eliminar','descargar'],'libroVentas'=>['descargar'],'datosFiscales'=>['editar','eliminar'],'tasasBcv'=>['editar'],
  'convenios'=>['crear','editar','eliminar','descargar'],'conConvenio'=>['descargar'],'registro'=>['descargar'],'auditoria'=>['descargar'],
  'configuracion'=>['editar'],'usuarios'=>['crear','editar','eliminar'],'conexiones'=>['editar'],'personalizar'=>['editar'],'migracion'=>['crear','descargar'],
  'comunicacion'=>['crear','editar','eliminar'],
  'buzon'=>['crear','eliminar'],'agenda'=>['crear','editar','eliminar'], // 2.48.0
  'aprobaciones'=>['crear','editar'], // 2.50.14
  // 2.50.0 · Finanzas y operaciones (del colega). «eliminar» = anular un movimiento con motivo (nunca se borra).
  'finGastos'=>['crear','editar','eliminar','descargar'],'finInversion'=>['crear','editar','eliminar','descargar'],'finCaja'=>['crear','editar','eliminar','descargar'],
  'finDeudas'=>['editar','descargar'],'finMatriz'=>['editar','descargar'],'finRentabilidad'=>['descargar'],
  'finInversionistas'=>['crear','editar','eliminar','descargar'],'finUtilidades'=>['crear','editar','eliminar','descargar'],'finComisiones'=>['crear','editar','eliminar','descargar'],
  'finPausas'=>['crear','editar','eliminar','descargar'],'finPlan'=>['crear','editar','eliminar'],
 ];
 /**
  * Ruta => [módulos, acción]. Acción null = según el método (GET ver, POST crear, PUT/PATCH editar, DELETE eliminar).
  * Una lectura que usan varios módulos solo se niega si la persona no ve NINGUNO de ellos; una escritura la decide el primero (su dueño). Una ruta que termina en «/» vale para lo que cuelga de ella.
  */
 private const RUTAS=[
  // 2.48.0 · Buzón y Agenda: basta con ver el módulo; cada controlador decide crear y retirar o cancelar (lo propio siempre se puede retirar o cancelar).
  'workspace/aprobaciones'=>[['aprobaciones'],'ver'],'workspace/buzon'=>[['buzon'],'ver'],'workspace/buzon/leido'=>[['buzon'],'ver'],'workspace/agenda'=>[['agenda'],'ver'],'workspace/agenda/respuesta'=>[['agenda'],'ver'],
  'workspace/chat/'=>[['comunicacion'],null],'workspace/chat/mensajes'=>[['comunicacion'],'crear'],'workspace/chat/leido'=>[['comunicacion'],'ver'],'workspace/chat/revision'=>[['comunicacion'],'ver'],'workspace/chat/revisiones'=>[['comunicacion'],'ver'], // 2.46.63
  'workspace/inbox'=>[['bandeja'],'ver'],'workspace/messages'=>[['bandeja'],'ver'],'workspace/automatizaciones'=>[['bandeja'],'ver'],'workspace/conversation'=>[['bandeja'],'ver'],'workspace/read'=>[['bandeja'],'ver'],
  'workspace/pulse'=>[['bandeja'],'ver'],'workspace/templates'=>[['bandeja'],'ver'],'workspace/send'=>[['bandeja'],'crear'],'workspace/adjunto'=>[['bandeja'],'crear'],'workspace/assign'=>[['bandeja'],'editar'],
  'workspace/contact'=>[['bandeja','contactos'],null],'workspace/contacts'=>[['contactos'],null],'workspace/contactos/nuevo'=>[['contactos'],'crear'],
  'workspace/contact-fields'=>[['contactos','bandeja'],null],'workspace/observaciones'=>[['contactos','bandeja'],'editar'],'workspace/import'=>[['contactos'],'crear'],
  'workspace/opportunities'=>[['oportunidades'],null],'workspace/board'=>[['oportunidades'],null],'workspace/opportunity/new'=>[['oportunidades'],'crear'],
  'workspace/etapas/resumen'=>[['oportunidades'],'ver'],'workspace/etapas/detalle'=>[['oportunidades'],null],'workspace/etapas/mapa'=>[['oportunidades'],'ver'],'workspace/etapas/aviso'=>[['oportunidades'],'ver'], // 2.50.15 · cada controlador exige administración para configurar
  'workspace/opportunity/edit'=>[['oportunidades'],'editar'],'workspace/opportunity/status'=>[['oportunidades'],'editar'],'workspace/won'=>[['oportunidades','ventas'],'ver'],
  'workspace/won-alert'=>[['oportunidades'],null],'workspace/embudos'=>[['personalizar','oportunidades'],null] /* 2.34.7: configurar embudos es de Personalizar */,
  'workspace/tareas'=>[['tareas'],null],'workspace/reminders'=>[['tareas','bandeja'],null],'workspace/activity/contact'=>[['contactos'],'editar'] /* 2.34.5 · guardar la ficha es de Contactos → Editar */,'workspace/activity/task'=>[['tareas'],'crear'],'workspace/activity/task-state'=>[['tareas'],'editar'],
  'workspace/dashboard'=>[['comercial'],'ver'],'workspace/dashboard/asesores'=>[['comercial'],'ver'],'workspace/dia'=>[['comercial'],'ver'],'workspace/indicadores'=>[['personalizar','comercial'],null] /* 2.34.7: leer, con Gestión comercial; cambiar, Personalizar → Editar */,
  'workspace/ventas'=>[['ventas','facturacion'],null],'workspace/ventas/contexto'=>[['ventas','facturacion'],'ver'],'workspace/ventas/alumno'=>[['ventas'],'editar'],'workspace/ventas/productos'=>[['productos'],'editar'],
  'workspace/ventas/cobro'=>[['facturacion'],'editar'],'workspace/ventas/pendiente'=>[['facturacion'],'editar'],
  'workspace/productos'=>[['productos','ventas','facturas'],null],
  'workspace/facturas'=>[['facturas'],null],'workspace/facturas/ver'=>[['facturas'],'ver'],'workspace/facturas/doc'=>[['facturas'],'ver'],'workspace/facturas/envios'=>[['facturas'],'ver'],
  'workspace/facturas/emitir'=>[['facturas'],'crear'],'workspace/facturas/nota'=>[['facturas'],'crear'],'workspace/facturas/anular'=>[['facturas'],'eliminar'],
  'workspace/facturas/enviar'=>[['facturas'],'editar'],'workspace/facturas/control'=>[['facturas'],'editar'],
  'workspace/libro-ventas'=>[['libroVentas'],'ver'],
  'workspace/fiscal'=>[['facturas','libroVentas','datosFiscales','tasasBcv'],'ver'],'workspace/fiscal/perfil'=>[['datosFiscales','facturas'],null],'workspace/fiscal/rangos'=>[['datosFiscales'],null],
  'workspace/fiscal/rangos/anular'=>[['datosFiscales'],'eliminar'],'workspace/fiscal/clientes'=>[['facturas','datosFiscales'],null],'workspace/fiscal/proteccion'=>[['datosFiscales'],'editar'],
  'workspace/fiscal/verificar'=>[['datosFiscales','facturas'],'ver'],'workspace/fiscal/tasas'=>[['tasasBcv','facturas'],null],'workspace/fiscal/tasas/actualizar'=>[['tasasBcv'],'editar'],
  'workspace/fiscal/monedas'=>[['tasasBcv','facturas'],'ver'],
  'workspace/redes'=>[['redes'],'ver'],'workspace/redes/publicaciones'=>[['redes'],'ver'],'workspace/campanas'=>[['publicidad'],'ver'],
  'contratos'=>[['convenios','conConvenio'],null],'contratos/'=>[['convenios','conConvenio'],null],'registro'=>[['registro'],'ver'],'workspace/auditoria'=>[['auditoria'],'ver'],
  'workspace/config-mensual'=>[['configuracion'],null],
  'workspace/usuarios'=>[['usuarios'],null],'workspace/usuarios/'=>[['usuarios'],null],'workspace/permisos'=>[['usuarios'],null],
  'workspace/meet'=>[['conexiones'],null],'workspace/meet/sala'=>[['bandeja'],'crear'], // 2.50.12
  'admin/integrations'=>[['conexiones'],null],'admin/integrations/'=>[['conexiones'],null],'admin/access-channel'=>[['conexiones'],null],'admin/access-channel/'=>[['conexiones'],null],
  'workspace/personalizar'=>[['personalizar'],null],'workspace/migracion/'=>[['migracion'],null],'workspace/campos'=>[['migracion'],null] /* 2.34.7 */,
 ];
 /** 2.29.0 · Cómo se leen las restricciones viejas (una por función) en el modelo por módulo. Al guardar con la pantalla nueva se cambian por estas. */
 public const ANTES=[
  'datos.consultar'=>[['bandeja','ver'],['contactos','ver'],['oportunidades','ver'],['tareas','ver'],['comercial','ver'],['convenios','ver'],['conConvenio','ver']],
  'conversaciones.atender'=>[['bandeja','crear']],'conversaciones.reasignar'=>[['bandeja','editar']],'convenios.enviar'=>[['convenios','crear']],
  'usuarios.administrar'=>[['usuarios','ver']],'ajustes.editar'=>[['conexiones','ver']],'auditoria.ver'=>[['auditoria','ver'],['registro','ver']],
  'facturas.ver'=>[['facturas','ver']],'facturas.emitir'=>[['facturas','crear']],'facturas.anular'=>[['facturas','eliminar']],
  'fiscal.configurar'=>[['datosFiscales','editar']],'libro.ventas'=>[['libroVentas','ver']],
 ];
 /** Acciones de rutas concretas que no siguen la regla del método. */
 private const POST_ES=['workspace/etapas/detalle'=>'editar','workspace/usuarios/permisos'=>'editar','workspace/usuarios/invitacion'=>'crear','workspace/usuarios/clave-temporal'=>'editar','workspace/usuarios/cuenta'=>'editar','workspace/usuarios/enlace'=>'editar','workspace/usuarios/equipo'=>'ver',
  'workspace/usuarios/borrar/desafio'=>'eliminar','workspace/migracion/exportar'=>'descargar','workspace/migracion/plantilla'=>'descargar','workspace/contact'=>'editar','workspace/contacts'=>'editar',
  'workspace/won-alert'=>'editar','workspace/embudos'=>'editar','workspace/config-mensual'=>'editar','workspace/personalizar'=>'editar','workspace/fiscal/perfil'=>'editar','workspace/fiscal/rangos'=>'crear',
  'workspace/fiscal/clientes'=>'editar','workspace/fiscal/tasas'=>'editar','contratos/calculo'=>'ver','workspace/reminders'=>'editar','workspace/campos'=>'crear'];

 /** 2.30.0 · El rol es solo una PLANTILLA (como en la cuenta): qué trae cada rol por defecto en cada módulo. A cada persona se le
  *  puede encender o apagar cualquier cosa encima de su plantilla. Los dueños (MASTER, SUPERADMIN) tienen todo. */
 private const A=['ADMIN'],AS=['ADMIN','SUPERVISOR'],ASE=['ADMIN','SUPERVISOR','EJECUTIVO'],ASER=['ADMIN','SUPERVISOR','EJECUTIVO','REMITENTE'],
  LEC=['ADMIN','SUPERVISOR','EJECUTIVO','CONSULTA'],FAC=['ADMIN','SUPERVISOR','EJECUTIVO','REMITENTE','CONSULTA','USUARIO'],TODOS=['ADMIN','SUPERVISOR','EJECUTIVO','CONSULTA','REMITENTE','USUARIO','VISOR'];
 public const PLANTILLA=[
  'comercial'=>['ver'=>self::LEC,'descargar'=>self::LEC],'inicio'=>['ver'=>self::AS,'descargar'=>self::AS],
  'bandeja'=>['ver'=>self::LEC,'crear'=>self::ASER,'editar'=>self::AS],'contactos'=>['ver'=>self::LEC,'crear'=>self::ASER,'editar'=>self::ASER,'descargar'=>self::LEC],
  'oportunidades'=>['ver'=>self::LEC,'crear'=>self::ASER,'editar'=>self::ASER,'descargar'=>self::LEC],'tareas'=>['ver'=>self::LEC,'crear'=>self::ASER,'editar'=>self::ASER],
  'equipo'=>['ver'=>self::AS,'descargar'=>self::AS],'publicidad'=>['ver'=>self::AS,'descargar'=>self::AS],'redes'=>['ver'=>self::AS,'descargar'=>self::AS],
  'ventas'=>['ver'=>self::LEC,'crear'=>self::ASER,'editar'=>self::AS,'descargar'=>self::LEC],'facturacion'=>['ver'=>self::LEC,'editar'=>self::ASE,'descargar'=>self::LEC],
  'productos'=>['ver'=>self::LEC,'crear'=>self::A,'editar'=>self::A,'eliminar'=>self::A],'catalogo'=>['ver'=>self::AS,'descargar'=>self::AS],
  'costos'=>['ver'=>self::AS,'editar'=>self::A,'descargar'=>self::AS],'tendencias'=>['ver'=>self::AS,'descargar'=>self::AS],'calidad'=>['ver'=>self::AS,'descargar'=>self::AS],
  'facturas'=>['ver'=>self::FAC,'crear'=>['ADMIN','SUPERVISOR','EJECUTIVO','REMITENTE','USUARIO'],'editar'=>self::AS,'eliminar'=>self::AS,'descargar'=>self::FAC],
  'libroVentas'=>['ver'=>self::AS,'descargar'=>self::AS],'datosFiscales'=>['ver'=>self::AS,'editar'=>self::A,'eliminar'=>self::A],'tasasBcv'=>['ver'=>self::TODOS,'editar'=>self::A],
  'convenios'=>['ver'=>self::LEC,'crear'=>['ADMIN','EJECUTIVO'],'editar'=>['ADMIN','EJECUTIVO'],'eliminar'=>self::A,'descargar'=>self::LEC],'conConvenio'=>['ver'=>self::LEC,'descargar'=>self::LEC],
  'registro'=>['ver'=>self::AS,'descargar'=>self::AS],'auditoria'=>['ver'=>self::AS,'descargar'=>self::AS],'configuracion'=>['ver'=>self::A,'editar'=>self::A],
  'usuarios'=>['ver'=>self::A,'crear'=>self::A,'editar'=>self::A,'eliminar'=>self::A],'conexiones'=>['ver'=>self::A,'editar'=>self::A],
  'personalizar'=>['ver'=>self::A,'editar'=>self::A],'migracion'=>['ver'=>self::A,'crear'=>self::A,'descargar'=>self::A],
  // 2.46.63 · Comunicación interna: todos leen y escriben; crear canales Admin y Supervisor; archivarlos Admin.
  'comunicacion'=>['ver'=>self::TODOS,'crear'=>self::TODOS,'editar'=>self::AS,'eliminar'=>self::A],
  // 2.48.0 · Buzón: todos leen; publica Admin y Supervisor; retirar lo ajeno, Admin. Agenda: todos ven las suyas; crean todos menos Consulta y Visor; cambiar o cancelar lo ajeno, Admin y Supervisor / Admin.
  'buzon'=>['ver'=>self::TODOS,'crear'=>self::AS,'eliminar'=>self::A],
  'agenda'=>['ver'=>self::TODOS,'crear'=>['ADMIN','SUPERVISOR','EJECUTIVO','REMITENTE','USUARIO'],'editar'=>self::AS,'eliminar'=>self::A],
  // 2.50.14 · Aprobaciones: piden todos menos Consulta y Visor; aprueban Admin y Supervisor.
  'aprobaciones'=>['ver'=>self::TODOS,'crear'=>['ADMIN','SUPERVISOR','EJECUTIVO','REMITENTE','USUARIO'],'editar'=>self::AS],
  // 2.50.0 · Finanzas y operaciones: el dinero lo ven administración y supervisión (Ventas no ve gastos, caja ni inversionistas).
  'finGastos'=>['ver'=>self::AS,'crear'=>self::AS,'editar'=>self::AS,'eliminar'=>self::A,'descargar'=>self::AS],
  'finInversion'=>['ver'=>self::AS,'crear'=>self::AS,'editar'=>self::AS,'eliminar'=>self::A,'descargar'=>self::AS],
  'finCaja'=>['ver'=>self::AS,'crear'=>self::AS,'editar'=>self::A,'eliminar'=>self::A,'descargar'=>self::AS],
  'finDeudas'=>['ver'=>self::AS,'editar'=>self::AS,'descargar'=>self::AS],'finMatriz'=>['ver'=>self::AS,'editar'=>self::A,'descargar'=>self::AS],
  'finRentabilidad'=>['ver'=>self::AS,'descargar'=>self::AS],
  'finInversionistas'=>['ver'=>self::AS,'crear'=>self::A,'editar'=>self::A,'eliminar'=>self::A,'descargar'=>self::AS],
  'finUtilidades'=>['ver'=>self::AS,'crear'=>self::A,'editar'=>self::A,'eliminar'=>self::A,'descargar'=>self::AS],
  'finComisiones'=>['ver'=>self::AS,'crear'=>self::AS,'editar'=>self::AS,'eliminar'=>self::A,'descargar'=>self::AS],
  'finPausas'=>['ver'=>self::LEC,'crear'=>self::ASE,'editar'=>self::ASE,'eliminar'=>self::AS,'descargar'=>self::LEC],
  'finPlan'=>['ver'=>self::LEC,'crear'=>self::AS,'editar'=>self::ASE,'eliminar'=>self::AS],
 ];
 /** Permisos de función de antes (Auth::POLICY) → de qué módulo y acción salen ahora. */
 public const CLAVES=[
  'datos.consultar'=>[['bandeja','ver'],['contactos','ver'],['oportunidades','ver'],['tareas','ver'],['comercial','ver'],['convenios','ver'],['conConvenio','ver']],
  'conversaciones.atender'=>[['bandeja','crear'],['contactos','editar']],'conversaciones.reasignar'=>[['bandeja','editar']],'convenios.enviar'=>[['convenios','crear']],
  'usuarios.administrar'=>[['usuarios','ver']],'ajustes.editar'=>[['conexiones','ver'],['configuracion','ver']],'auditoria.ver'=>[['auditoria','ver'],['registro','ver']],
  'equipo.metricas'=>[['equipo','ver'],['inicio','ver']],'facturas.ver'=>[['facturas','ver']],'facturas.emitir'=>[['facturas','crear']],'facturas.anular'=>[['facturas','eliminar']],
  'fiscal.configurar'=>[['datosFiscales','editar']],'libro.ventas'=>[['libroVentas','ver']],
 ];
 private const DUENOS=['MASTER','SUPERADMIN'];
 /** Roles que por plantilla solo ven lo asignado a ellos. */
 public const SOLO_PROPIO=['USUARIO','CONSULTA','VISOR','REMITENTE','EJECUTIVO'];
 /** true mientras la ruta pedida está permitida por los permisos de la persona: las comprobaciones de rol de esa ruta se dan por cumplidas. */
 public static bool $ruta=false;
 private static array $cache=[];

 public static function plantilla(string $rol):array{
  $out=[];foreach(self::PLANTILLA as $mod=>$accs)foreach($accs as $a=>$roles)$out[$mod][$a]=in_array($rol,self::DUENOS,true)||in_array($rol,$roles,true);
  return $out;
 }
 /** 2.35.0 · Módulos que nunca se apagan por subcuenta: sin ellos no se administra ni se vuelve a encender nada. */
 public const FIJOS=['centro','personalizar','usuarios','conexiones','ayuda'];
 /** 2.35.0 · Contratos, por ahora, solo para ASOCIM (decisión del usuario): una subcuenta sin elección tiene Contratos apagado. */
 public const APAGADOS_POR_DEFECTO=['convenios','conConvenio','registro'];
 /** 2.46.63 · Módulos nuevos que nacen apagados en TODAS las subcuentas, también en las que ya guardaron su lista: se encienden en Agencia → Módulos. */
 public const OPCIONALES=['comunicacion','buzon','agenda','aprobaciones','etapasPipeline'];
 private static array $agencia=[];
 /** 2.35.0 · Módulos que los dueños apagaron para la subcuenta (interruptor de Agencia). Aplican a todos, dueños incluidos. */
 public static function deAgencia(DB $db,int $t):array{
  if($t<=0)return [];if(isset(self::$agencia[$t]))return self::$agencia[$t];
  $s=$db->setting($t,'agencia.modulos',null);$l=is_array($s)&&is_array($s['apagados']??null)?$s['apagados']:self::APAGADOS_POR_DEFECTO;
  $conoce=is_array($s)&&is_array($s['conoce']??null)?$s['conoce']:[];foreach(self::OPCIONALES as $o)if(!in_array($o,$conoce,true)&&!in_array($o,$l,true))$l[]=$o;
  return self::$agencia[$t]=array_values(array_filter($l,fn($x)=>is_string($x)&&!in_array($x,self::FIJOS,true)));
 }
 public static function guardarAgencia(DB $db,int $t,mixed $l):array{
  if(!is_array($l)||!array_is_list($l)||count($l)>80)Http::fail('Lista de módulos inválida.');
  $out=[];foreach($l as $x){if(!is_string($x)||!preg_match('/^[a-zA-Z]{2,24}$/D',$x))Http::fail('Módulo inválido.');if(!in_array($x,self::FIJOS,true))$out[$x]=true;}
  $out=array_keys($out);$db->saveSetting($t,'agencia.modulos',['apagados'=>$out,'conoce'=>self::OPCIONALES]);unset(self::$agencia[$t]);return $out;
 }
 private static function guardado(DB $db,int $t,int $uid):array{$k=$t.':'.$uid;return self::$cache[$k]??=(array)$db->setting($t,'permissions.user.'.$uid,[]);}
 public static function olvidar():void{self::$cache=[];self::$agencia=[];}
 /** Lo que tiene la persona: plantilla de su rol + lo que se le cambió (y lo que se guardó con el sistema anterior). Sin «ver», sin acciones. */
 public static function efectivos(string $rol,mixed $s):array{
  $e=self::plantilla($rol);if(in_array($rol,self::DUENOS,true))return $e;
  $s=is_array($s)?$s:[];
  foreach(self::ANTES as $k=>$pares)if(($s[$k]??null)===false)foreach($pares as [$mod,$a])$e[$mod][$a]=false;
  foreach((is_array($s['modulos']??null)?$s['modulos']:[]) as $mod=>$accs)if(isset($e[$mod])&&is_array($accs))foreach($accs as $a=>$v)if(isset($e[$mod][$a])&&is_bool($v))$e[$mod][$a]=$v;
  foreach($e as $mod=>$accs)if(!$accs['ver'])foreach($accs as $a=>$_)$e[$mod][$a]=false;
  return $e;
 }
 /** ¿Ve solo lo asignado a ella? Por plantilla según el rol; se puede cambiar por persona. */
 public static function soloPropio(string $rol,mixed $s):bool{
  if(in_array($rol,self::DUENOS,true))return false;$a=is_array($s)?($s['alcance']??null):null;
  return $a==='propio'?true:($a==='todo'?false:in_array($rol,self::SOLO_PROPIO,true));
 }
 public static function cierrePropio(array $usuario,bool $soloAsignado):bool{
  return $soloAsignado||($usuario['role']??'')==='EJECUTIVO';
 }
 public static function de(DB $db,array $u,int $t):array{
  $e=self::efectivos($u['role'],$t>0?self::guardado($db,$t,(int)$u['id']):[]);
  foreach(self::deAgencia($db,$t) as $m)if(isset($e[$m]))foreach($e[$m] as $a=>$_)$e[$m][$a]=false; // 2.35.0: apagado por la agencia
  return $e;
 }
 /** Un permiso de función (los de antes) según los módulos de la persona. null = no depende de módulos. */
 public static function clave(DB $db,array $u,int $t,string $key):?bool{
  if(!isset(self::CLAVES[$key]))return null;$e=self::de($db,$u,$t);
  foreach(self::CLAVES[$key] as [$m,$a])if($e[$m][$a]??false)return true;
  return false;
 }
 /** Compatibilidad: lo apagado respecto de la plantilla (para quien lea el formato de 2.29.0). */
 public static function apagados(DB $db,int $tenant,int $user):array{
  $u=$db->one('SELECT id,role FROM agora_users WHERE id=?',[$user]);if(!$u)return [];
  $p=self::plantilla($u['role']);$e=self::efectivos($u['role'],self::guardado($db,$tenant,$user));$out=[];
  foreach($e as $m=>$accs)foreach($accs as $a=>$v)if(!$v&&$p[$m][$a])$out[$m][$a]=false;return $out;
 }
 /** Decide la ruta con los permisos de la persona. Si la permite, las comprobaciones de rol de esa ruta se dan por cumplidas. */
 public static function reglaVentaManual(string $path,string $method,array $body):?array{
  if($path==='workspace/campos'&&$method==='GET'&&($_GET['modulo']??null)==='ventas')return [['ventas','migracion'],'ver'];
  if($path==='workspace/migracion/importar'&&$method==='POST'&&($body['modulo']??null)==='ventas'
   &&\Agora\Controllers\Migracion::esAltaManual($body))return [['ventas'],'crear'];
  return null;
 }
 public static function exigir(Auth $a,DB $db,string $path,string $method,array $body=[]):void{
  self::$ruta=false;$u=$a->user;if(!$u)return;
  if($path==='workspace/auditoria'&&$method!=='GET')return; // apuntar una descarga lo hace cualquier módulo
  $regla=self::reglaVentaManual($path,$method,$body)??self::RUTAS[$path]??null;
  if(!$regla){$mejor='';foreach(self::RUTAS as $r=>$x)if(str_ends_with($r,'/')&&str_starts_with($path,$r)&&strlen($r)>strlen($mejor)){$mejor=$r;$regla=$x;}}
  if(!$regla)return;
  $t=(int)($_SERVER['HTTP_X_WORKSPACE_ID']??0);if($t<=0)return;
  // 2.35.0 · Interruptor de Agencia: si todos los módulos de la ruta están apagados para la subcuenta, nadie entra (dueños incluidos).
  if(!array_diff($regla[0],self::deAgencia($db,$t)))Http::fail('Este módulo no está activo en esta subcuenta. Lo enciende la agencia.',403);
  if(in_array($u['role'],self::DUENOS,true))return;
  [$mods,$accion]=$regla;
  if($accion===null)$accion=$method==='GET'?'ver':(self::POST_ES[$path]??($method==='DELETE'?'eliminar':(in_array($method,['PUT','PATCH'],true)?'editar':'crear')));
  // 2.44.0 · Contratos: editar, cambiar el cliente o revocar un convenio es «editar» (antes contaba como «crear»).
  if($method==='POST'&&preg_match('~^contratos/[a-f0-9]{24}/(editar|cliente|revocar|observacion)$~D',$path))$accion='editar';
  if($method==='GET')$accion='ver';
  if($accion!=='ver')$mods=[$mods[0]]; // una escritura la decide el módulo dueño de la ruta; una lectura compartida, cualquiera de ellos
  $e=self::de($db,$u,$t);$ok=false;foreach($mods as $m)if(($e[$m][$accion]??$e[$m]['ver']??false)===true){$ok=true;break;}
  // 2.34.7 · Una regla de solo «ver» no aprueba escrituras: así no se saltan las comprobaciones de administración de esa ruta.
  if($ok){self::$ruta=!($regla[1]==='ver'&&$method!=='GET');return;}
  Http::fail($accion==='ver'?'Tu acceso no incluye este módulo. Si lo necesitas, pídelo a la administración.':'Tu acceso a este módulo no te deja '.$accion.'. Si lo necesitas, pídelo a la administración.',403);
 }
 /** Valida lo que llega de la pantalla y guarda solo lo que difiere de la plantilla del rol. */
 public static function limpiar(mixed $m,string $rol):array{
  if($m===null)return [];if(!is_array($m))Http::fail('Permisos por módulo inválidos.');
  $p=self::plantilla($rol);$out=[];
  foreach($m as $mod=>$acc){
   if(!isset(self::PLANTILLA[$mod])||!is_array($acc))Http::fail('Permisos por módulo inválidos.');
   foreach($acc as $a=>$v){if(!is_bool($v)||!isset(self::PLANTILLA[$mod][$a]))Http::fail('Permisos por módulo inválidos.');if($v!==$p[$mod][$a])$out[$mod][$a]=$v;}
  }
  return $out;
 }
}
