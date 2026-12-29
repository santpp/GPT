<?php
/* © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt. */
declare(strict_types=1);
namespace Agora\Services;
use Agora\Core\DB;
/** 2.50.20 · Lo que se guarda en la auditoría, dicho en palabras: grupo, acción y sobre quién o qué fue. Lo usan Auditoría, Registro y Agencia → Actividad. */
final class Rastro {
 /** grupo => [nombre, módulos guardados]. Lo que no esté aquí cae en «ajustes». */
 public const GRUPOS=[
  'contratos'=>['Contratos',['contract','contrato']],'contactos'=>['Contactos',['contact','contacto']],'conversaciones'=>['Conversaciones',['conversation','conversacion','message']],
  'oportunidades'=>['Oportunidades',['opportunity','oportunidad','oportunidades','pipeline']],'tareas'=>['Tareas',['task','tarea']],'ventas'=>['Ventas',['venta','ventas']],
  'facturacion'=>['Facturación',['facturacion','invoice']],'finanzas'=>['Finanzas',['finanzas']],'interno'=>['Comunicación interna',['buzon','agenda','aprobaciones','comunicacion']],
  'usuarios'=>['Usuarios',['usuario']],'acceso'=>['Acceso',['sesion']],'agencia'=>['Agencia',['agencia']],'ajustes'=>['Ajustes',[]]];
 private const COSA=['contract'=>'un contrato','contact'=>'un contacto','opportunity'=>'una oportunidad','task'=>'una tarea','venta'=>'una venta','pipeline'=>'un embudo','report'=>'el reporte del mes','conversation'=>'una conversación'];
 private const TEXTO=[
  'contrato.identificadores_posfirma'=>'Cambió los números de un contrato firmado','contrato.observacion'=>'Cambió la observación de un contrato','contrato.observacion_posfirma'=>'Agregó una observación a un contrato firmado',
  'convenio.correo'=>'Envió un contrato por correo','convenio.correo_fallido'=>'No salió el correo de un contrato','convenio.crear'=>'Preparó un contrato','convenio.datos_cliente'=>'Corrigió los datos del cliente de un contrato','convenio.flujo_firma'=>'Avisó del enlace de firma por la automatización','convenio.correo_completado'=>'Completó el correo de una ficha',
  'contacto.creado'=>'Creó un contacto','factura.correo'=>'Envió una factura por correo','facturacion'=>'Movimiento de facturación','facturas.importadas'=>'Cargó facturas',
  'agenda.creada'=>'Creó una reunión','agenda.cambiada'=>'Cambió una reunión','agenda.cancelada'=>'Canceló una reunión','buzon.publicado'=>'Publicó un comunicado','buzon.retirado'=>'Retiró un comunicado',
  'aprobacion.pedida'=>'Pidió una aprobación','aprobacion.aprobada'=>'Aprobó una solicitud','aprobacion.rechazada'=>'Rechazó una solicitud','aprobacion.retirada'=>'Retiró una solicitud',
  'chat.canal'=>'Creó un canal','chat.archivar'=>'Archivó un canal','chat.revision'=>'Abrió una revisión de mensajes directos',
  'metas.actualizadas'=>'Cambió las cifras del mes','indicadores.actualizados'=>'Cambió los indicadores','vista.equipo'=>'Cambió las tarjetas del equipo','personalizacion.actualizada'=>'Personalizó la subcuenta','identidad.actualizada'=>'Cambió la imagen de la empresa','productos.actualizados'=>'Actualizó los productos','ventas.productos.unidos'=>'Unió productos duplicados','ventas.productos.separados'=>'Deshizo la unión de productos','embudos.actualizados'=>'Cambió los embudos',
  'meet.conectado'=>'Conectó Google Meet','meet.fijo'=>'Puso un enlace fijo de Meet','meet.quitado'=>'Quitó Google Meet','cliente:descargo.excel'=>'Descargó datos','migracion.exportada'=>'Exportó datos','migracion.importada'=>'Importó datos',
  'etapas.aviso'=>'Cambió el aviso de «No asistió»','etapas.detalle'=>'Actualizó los datos de una etapa','etapas.mapa'=>'Cambió las equivalencias de etapas','tabla.fila.eliminada'=>'Eliminó una fila propia',
  'biometria.activada'=>'Activó el acceso biométrico','biometria.quitada'=>'Quitó el acceso biométrico','clave.codigo'=>'Pidió un código para su clave','clave.restablecida'=>'Creó una clave nueva','clave.creada'=>'Creó su clave','clave.cambiada'=>'Cambió su clave','codigo.enviado'=>'Recibió un código para entrar',
  'entrar_como.inicio'=>'Empezó a actuar como otra persona','entrar_como.fin'=>'Dejó de actuar como otra persona','entrar_como.accion'=>'Hizo un cambio actuando como otra persona',
  'equipo.actualizado'=>'Actualizó el equipo de la cuenta','perfil.actualizado'=>'Actualizó su perfil','permisos.actualizados'=>'Cambió permisos','usuario.actualizado'=>'Editó a una persona','usuario.creado'=>'Creó a una persona','usuario.borrado'=>'Eliminó a una persona','usuario.revocado'=>'Quitó el acceso a una persona',
  'usuario.clave_temporal'=>'Generó una clave temporal','usuario.cuenta'=>'Creó a una persona en la cuenta','usuario.enlace'=>'Cambió el enlace con la cuenta','usuario.enlace_clave'=>'Envió un enlace para crear clave','usuario.invitacion'=>'Envió una invitación','usuario.invitado'=>'Invitó a una persona',
  'venta.alumno'=>'Cambió el estado de un estudiante','venta.cobro.pagado'=>'Marcó un cobro como pagado','venta.editada'=>'Editó una venta','venta.ganada'=>'Registró una venta ganada',
  'formula.creada'=>'Creó una fórmula','formula.borrada'=>'Eliminó una fórmula','plantilla.creada'=>'Creó una plantilla de tablero','plantilla.aplicada'=>'Aplicó una plantilla de tablero','tablero.guardado'=>'Guardó los widgets','tablero.restablecido'=>'Restableció los widgets','variable.guardada'=>'Guardó una variable','variable.borrada'=>'Eliminó una variable',
  'agencia.conexion'=>'Cambió la conexión de la agencia','agencia.conexion.probada'=>'Probó la conexión de la agencia','agencia.flujo_firma'=>'Cambió la automatización de firma','agencia.flujo_firma_muestra'=>'Envió una muestra a la automatización','agencia.modulos'=>'Cambió los módulos de una subcuenta','consumos.regla'=>'Asignó un gasto a una subcuenta','consumos.regla.quitada'=>'Quitó una regla de gastos',
  'correo.canal'=>'Cambió el correo de Ágora','correo.prueba'=>'Probó el correo de Ágora','google.app'=>'Configuró Google','google.quitado'=>'Quitó Google','textos.actualizados'=>'Editó textos del panel','estado.actualizado'=>'Cambió un estado','whatsapp.flujos'=>'Cambió las plantillas de WhatsApp',
  'subcuenta.creada'=>'Creó una subcuenta','subcuenta.actualizada'=>'Editó una subcuenta','subcuenta.estado'=>'Cambió el estado de una subcuenta','subcuenta.borrada'=>'Eliminó una subcuenta','subcuenta.cobros'=>'Actualizó los cobros de una subcuenta','subcuenta.tipo'=>'Cambió el tipo de una subcuenta','subcuenta.conexion'=>'Cambió la conexión con la cuenta','subcuenta.conexion.probada'=>'Probó la conexión con la cuenta',
  'entro'=>'Entró','salio'=>'Salió'];
 private const FIN=['creado'=>'Registró','pagado'=>'Pagó','anulado'=>'Anuló','cambiado'=>'Cambió','editado'=>'Cambió','agregado'=>'Agregó','quitado'=>'Quitó','borrado'=>'Eliminó'];
 private const FIN_DE=['egreso'=>'un egreso','entrada'=>'un ingreso de caja','inversionista'=>'un inversionista','recibo'=>'un recibo','aporte'=>'un aporte','adjunto'=>'un adjunto','socio'=>'un socio','persona'=>'una persona','comision'=>'una comisión','pausa'=>'una pausa','accion'=>'una tarea del plan'];
 /** Acciones delicadas: borrados, claves, permisos, descargas y accesos a nombre de otra persona. */
 public const DELICADAS="(action IN ('elimino','cliente:descargo.excel','migracion.exportada','permisos.actualizados','usuario.borrado','usuario.revocado','usuario.clave_temporal','chat.revision','entrar_como.inicio','subcuenta.borrada','subcuenta.estado') OR action LIKE '%.anulado' OR action LIKE '%.borrad_')";

 public static function grupo(string $modulo):string{foreach(self::GRUPOS as $g=>[,$m])if(in_array($modulo,$m,true))return $g;return 'ajustes';}
 /** Condición SQL de un grupo: [texto, argumentos]. null si el grupo no existe. */
 public static function filtro(string $grupo):?array{
  if(!isset(self::GRUPOS[$grupo]))return null;$m=self::GRUPOS[$grupo][1];$no=!$m;if($no)foreach(self::GRUPOS as [,$x])$m=array_merge($m,$x);
  return ['module '.($no?'NOT ':'').'IN ('.implode(',',array_fill(0,count($m),'?')).')',$m];
 }
 public static function texto(string $accion,string $modulo):string{
  if(isset(self::TEXTO[$accion]))return self::TEXTO[$accion];
  $v=['creo'=>'Creó','edito'=>'Editó','elimino'=>'Eliminó','firmo'=>'Firmó','envio'=>'Envió'][$accion]??null;if($v)return $v.' '.(self::COSA[$modulo]??'un registro');
  if(preg_match('/^finanzas\.([a-z]+)\.([a-z]+)$/D',$accion,$x))return (self::FIN[$x[2]]??'Cambió').' '.(self::FIN_DE[$x[1]]??'un movimiento');
  return 'Hizo un cambio';
 }
 public static function tono(string $accion):string{return preg_match('/elimin|borrad|anulad|revocad|fallido|rechazad/',$accion)?'bad':(preg_match('/^creo$|cread|firmo|ganada|pagado|aprobada/',$accion)?'ok':(preg_match('/clave|permisos|entrar_como|descargo|exportad|estado/',$accion)?'warn':(preg_match('/^(entro|salio)$|codigo/',$accion)?'gray':'info')));}
 /** Nombre de lo tocado (persona, subcuenta, cliente, tarea…): id de la fila => texto. Consultas en bloque. */
 public static function sobre(DB $db,?int $t,array $rows):array{
  $out=[];$u=[];$s=[];$r=[];
  foreach($rows as $x){$g=self::grupo($x['module']);$id=(string)$x['target'];if($id==='')continue;
   if(in_array($g,['usuarios','acceso'],true)&&ctype_digit($id))$u[$id]=1;elseif($g==='agencia'&&ctype_digit($id))$s[$id]=1;elseif($t&&in_array($g,['contratos','contactos','oportunidades','tareas','ventas'],true))$r[$id]=1;}
  $in=fn(array $l)=>implode(',',array_fill(0,count($l),'?'));$U=$S=$R=[];
  if($u)foreach($db->all('SELECT id,name FROM agora_users WHERE id IN ('.$in($u).')',array_map('strval',array_keys($u))) as $x)$U[(string)$x['id']]=$x['name'];
  if($s)foreach($db->all('SELECT id,name FROM agora_tenants WHERE id IN ('.$in($s).')',array_map('strval',array_keys($s))) as $x)$S[(string)$x['id']]=$x['name'];
  if($r)foreach($db->all('SELECT uid,data FROM agora_records WHERE tenant_id=? AND uid IN ('.$in($r).')',[$t,...array_map('strval',array_keys($r))]) as $x){$d=json_decode((string)$x['data'],true)?:[];$c=$d['cliente']??null;$R[(string)$x['uid']]=(string)(is_array($c)?($c['nombre']??''):($c?:($d['name']??$d['titulo']??'')));}
  foreach($rows as $x){$g=self::grupo($x['module']);$id=(string)$x['target'];$out[(int)$x['id']]=match(true){in_array($g,['usuarios','acceso'],true)=>$U[$id]??'',$g==='agencia'=>$S[$id]??'',default=>$R[$id]??''};}
  return $out;
 }
}
