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
 ];
 /**
  * Ruta => [módulos, acción]. Acción null = según el método (GET ver, POST crear, PUT/PATCH editar, DELETE eliminar).
  * Una lectura que usan varios módulos solo se niega si la persona no ve NINGUNO de ellos; una escritura la decide el primero (su dueño). Una ruta que termina en «/» vale para lo que cuelga de ella.
  */
 private const RUTAS=[
  'workspace/inbox'=>[['bandeja'],'ver'],'workspace/messages'=>[['bandeja'],'ver'],'workspace/conversation'=>[['bandeja'],'ver'],'workspace/read'=>[['bandeja'],'ver'],
  'workspace/pulse'=>[['bandeja'],'ver'],'workspace/templates'=>[['bandeja'],'ver'],'workspace/send'=>[['bandeja'],'crear'],'workspace/assign'=>[['bandeja'],'editar'],
  'workspace/contact'=>[['bandeja','contactos'],null],'workspace/contacts'=>[['contactos'],null],'workspace/contactos/nuevo'=>[['contactos'],'crear'],
  'workspace/contact-fields'=>[['contactos','bandeja'],null],'workspace/observaciones'=>[['contactos','bandeja'],'editar'],'workspace/import'=>[['contactos'],'crear'],
  'workspace/opportunities'=>[['oportunidades'],null],'workspace/board'=>[['oportunidades'],null],'workspace/opportunity/new'=>[['oportunidades'],'crear'],
  'workspace/opportunity/edit'=>[['oportunidades'],'editar'],'workspace/opportunity/status'=>[['oportunidades'],'editar'],'workspace/won'=>[['oportunidades','ventas'],'ver'],
  'workspace/won-alert'=>[['oportunidades'],null],'workspace/embudos'=>[['oportunidades'],null],
  'workspace/tareas'=>[['tareas'],null],'workspace/reminders'=>[['tareas','bandeja'],null],'workspace/activity/task'=>[['tareas'],'crear'],'workspace/activity/task-state'=>[['tareas'],'editar'],
  'workspace/dashboard'=>[['comercial'],'ver'],'workspace/dia'=>[['comercial'],'ver'],'workspace/indicadores'=>[['comercial'],'ver'],
  'workspace/ventas'=>[['ventas','facturacion'],null],'workspace/ventas/contexto'=>[['ventas','facturacion'],'ver'],'workspace/ventas/alumno'=>[['ventas'],'editar'],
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
  'admin/integrations'=>[['conexiones'],null],'admin/integrations/'=>[['conexiones'],null],'admin/access-channel'=>[['conexiones'],null],'admin/access-channel/'=>[['conexiones'],null],
  'workspace/personalizar'=>[['personalizar'],null],'workspace/migracion/'=>[['migracion'],null],
 ];
 /** 2.29.1 · Lo que se puede DAR a una persona aunque su rol no lo traiga (módulo => acción => permiso del rol que concede). */
 public const OTORGABLES=['registro'=>['ver'=>'auditoria.ver'],'auditoria'=>['ver'=>'auditoria.ver'],'bandeja'=>['editar'=>'conversaciones.reasignar']];
 /** 2.29.1 · Módulos que solo usa la administración: dárselos a otro rol sería hacerlo administrador (cambia su rol). */
 public const SOLO_ADMIN=['usuarios','conexiones'];
 /** 2.29.0 · Cómo se leen las restricciones viejas (una por función) en el modelo por módulo. Al guardar con la pantalla nueva se cambian por estas. */
 public const ANTES=[
  'datos.consultar'=>[['bandeja','ver'],['contactos','ver'],['oportunidades','ver'],['tareas','ver'],['comercial','ver'],['convenios','ver'],['conConvenio','ver']],
  'conversaciones.atender'=>[['bandeja','crear']],'conversaciones.reasignar'=>[['bandeja','editar']],'convenios.enviar'=>[['convenios','crear']],
  'usuarios.administrar'=>[['usuarios','ver']],'ajustes.editar'=>[['conexiones','ver']],'auditoria.ver'=>[['auditoria','ver'],['registro','ver']],
  'facturas.ver'=>[['facturas','ver']],'facturas.emitir'=>[['facturas','crear']],'facturas.anular'=>[['facturas','eliminar']],
  'fiscal.configurar'=>[['datosFiscales','editar']],'libro.ventas'=>[['libroVentas','ver']],
 ];
 /** Acciones de rutas concretas que no siguen la regla del método. */
 private const POST_ES=['workspace/usuarios/permisos'=>'editar','workspace/usuarios/invitacion'=>'crear','workspace/usuarios/cuenta'=>'editar','workspace/usuarios/enlace'=>'editar','workspace/usuarios/equipo'=>'ver',
  'workspace/usuarios/borrar/desafio'=>'eliminar','workspace/migracion/exportar'=>'descargar','workspace/migracion/plantilla'=>'descargar','workspace/contact'=>'editar','workspace/contacts'=>'editar',
  'workspace/won-alert'=>'editar','workspace/embudos'=>'editar','workspace/config-mensual'=>'editar','workspace/personalizar'=>'editar','workspace/fiscal/perfil'=>'editar','workspace/fiscal/rangos'=>'crear',
  'workspace/fiscal/clientes'=>'editar','workspace/fiscal/tasas'=>'editar','contratos/calculo'=>'ver','workspace/reminders'=>'editar'];

 /** Lo que esta persona tiene apagado en esta subcuenta: [módulo => [acción => false]]. */
 public static function apagados(DB $db,int $tenant,int $user):array{
  return self::desde($db->setting($tenant,'permissions.user.'.$user,[]));
 }
 /** Lo apagado, a partir de lo guardado para la persona (formato nuevo y restricciones viejas). */
 public static function desde(mixed $s):array{
  $s=is_array($s)?$s:[];$m=is_array($s['modulos']??null)?$s['modulos']:[];
  $out=[];foreach(self::ANTES as $k=>$pares)if(($s[$k]??null)===false)foreach($pares as [$mod,$a])$out[$mod][$a]=false; // restricciones guardadas antes de 2.29.0
  foreach($m as $mod=>$acc)if(isset(self::MODULOS[$mod])&&is_array($acc))foreach($acc as $a=>$v)if($v===false&&isset(self::ACCIONES[$a]))$out[$mod][$a]=false;
  return $out;
 }
 /** 2.29.1 · Lo dado a la persona más allá de su rol: [módulo => [acción => true]]. */
 public static function otorgados(mixed $s):array{
  $s=is_array($s)?$s:[];$m=is_array($s['modulos']??null)?$s['modulos']:[];$out=[];
  foreach(self::OTORGABLES as $mod=>$accs)foreach($accs as $a=>$k)if(($m[$mod][$a]??null)===true&&($m[$mod]['ver']??null)!==false)$out[$mod][$a]=true;
  return $out;
 }
 /** ¿Algo dado a esta persona le concede este permiso del rol? */
 public static function concede(DB $db,int $tenant,int $user,string $key):bool{
  if($tenant<=0)return false;$o=self::otorgados($db->setting($tenant,'permissions.user.'.$user,[]));
  foreach(self::OTORGABLES as $mod=>$accs)foreach($accs as $a=>$k)if($k===$key&&($o[$mod][$a]??false))return true;
  return false;
 }
 public static function puede(array $apagados,string $mod,string $accion):bool{
  if(($apagados[$mod]['ver']??true)===false)return false;
  return ($apagados[$mod][$accion]??true)!==false;
 }
 /** Corta la petición si la ruta es de un módulo (o acción) que esta persona tiene apagado. Los dueños no tienen restricciones. */
 public static function exigir(Auth $a,DB $db,string $path,string $method):void{
  $u=$a->user;if(!$u||in_array($u['role'],['MASTER','SUPERADMIN'],true))return;
  if($path==='workspace/auditoria'&&$method!=='GET')return; // apuntar una descarga lo hace cualquier módulo
  $regla=self::RUTAS[$path]??null;
  if(!$regla){$mejor='';foreach(self::RUTAS as $r=>$x)if(str_ends_with($r,'/')&&str_starts_with($path,$r)&&strlen($r)>strlen($mejor)){$mejor=$r;$regla=$x;}}
  if(!$regla)return;
  $t=(int)($_SERVER['HTTP_X_WORKSPACE_ID']??0);if($t<=0)return;
  [$mods,$accion]=$regla;
  // 2.29.1 · lo que el rol no trae solo se usa si se le dio a la persona (por ejemplo, Registro sin Auditoría)
  $acc0=$accion??($method==='GET'?'ver':'');
  foreach($mods as $m0){$k=self::OTORGABLES[$m0][$acc0]??null;if($k&&!in_array($u['role'],Auth::POLICY[$k]??[],true)){$o=self::otorgados($db->setting($t,'permissions.user.'.(int)$u['id'],[]));if(!($o[$m0][$acc0]??false)&&count($mods)===1)Http::fail('Tu acceso no incluye este módulo. Si lo necesitas, pídelo a la administración.',403);}}
  $apag=self::apagados($db,$t,(int)$u['id']);if(!$apag)return;
  if($accion===null)$accion=$method==='GET'?'ver':(self::POST_ES[$path]??($method==='DELETE'?'eliminar':(in_array($method,['PUT','PATCH'],true)?'editar':'crear')));
  if($method==='GET')$accion='ver';
  if($accion!=='ver')$mods=[$mods[0]]; // una escritura la decide el módulo dueño de la ruta; una lectura compartida, cualquiera de ellos
  $ok=false;foreach($mods as $m)if(self::puede($apag,$m,$accion)){$ok=true;break;}
  if($ok)return;
  $acc=['ver'=>'ver','crear'=>'crear','editar'=>'editar','eliminar'=>'eliminar','descargar'=>'descargar'][$accion]??'usar';
  Http::fail($accion==='ver'?'Tu acceso no incluye este módulo. Si lo necesitas, pídelo a la administración.':'Tu acceso a este módulo no te deja '.$acc.'. Si lo necesitas, pídelo a la administración.',403);
 }
 /** Valida lo que llega de la pantalla y devuelve solo lo apagado. */
 public static function limpiar(mixed $m):array{
  if($m===null)return [];if(!is_array($m))Http::fail('Permisos por módulo inválidos.');
  $out=[];foreach($m as $mod=>$acc){
   if(!isset(self::MODULOS[$mod])||!is_array($acc))Http::fail('Permisos por módulo inválidos.');
   foreach($acc as $a=>$v){if(!is_bool($v)||!($a==='ver'||in_array($a,self::MODULOS[$mod],true)))Http::fail('Permisos por módulo inválidos.');if($v===false)$out[$mod][$a]=false;elseif(isset(self::OTORGABLES[$mod][$a]))$out[$mod][$a]=true;}
  }
  return $out;
 }
}
