<?php
/* © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt. */
declare(strict_types=1);
namespace Agora\Services;
use Agora\Core\DB;
/**
 * 2.50.7 · Subcuenta suspendida (pedido del usuario, 22 dic): su gente puede iniciar sesión, pero solo ve que el espacio está suspendido
 * y no puede hacer nada; los enlaces de firma tampoco funcionan. Al suspender se cierran las sesiones abiertas.
 * Todo sale del estado que ya tenía la subcuenta (agora_tenants.status): una suspendida antes de esta versión queda igual que una nueva.
 * No se borra ni se cambia ningún dato del cliente; al reactivar, todo vuelve.
 */
final class Suspension {
 /** Lo único que puede pedir la gente de una subcuenta suspendida, además de entrar. */
 private const PERMITIDO=['me','yo','logout','session/csrf','status','health','login','login/codigo','login/reenviar','login/opciones','login/google',
  'clave/olvido','clave/restablecer','biometria/opciones-entrar','biometria/entrar','sign','factura-publica','entrar-como/salir'];
 /** null si la persona trabaja normal; si no, el estado y el nombre de su subcuenta. Los dueños nunca se bloquean. */
 public static function de(DB $db,?array $u):?array{
  if(!$u||in_array($u['role'],['MASTER','SUPERADMIN'],true)||!$u['local_tenant_id'])return null;
  $t=$db->one('SELECT name,status FROM agora_tenants WHERE id=?',[(int)$u['local_tenant_id']]);
  return $t&&$t['status']!=='activa'?['estado'=>$t['status'],'subcuenta'=>$t['name']]:null;
 }
 public static function permite(string $ruta,string $metodo):bool{
  // DELETE push: al cerrar sesión, el equipo deja de recibir avisos.
  return in_array($ruta,self::PERMITIDO,true)||str_starts_with($ruta,'sign/pdf')||($ruta==='push'&&$metodo==='DELETE');
 }
 public static function mensaje(array $s):string{return $s['estado']==='pendiente'?'Tu espacio todavía no está activo. Escribe a tu agencia.':'Tu espacio está suspendido. Escribe a tu agencia.';}
 /** ¿Está suspendida? Solo «inactiva»: una pendiente de activar conserva sus enlaces. */
 public static function suspendida(DB $db,int $t):bool{return ($db->one('SELECT status FROM agora_tenants WHERE id=?',[$t])['status']??'')==='inactiva';}
 /** Lo que acompaña al cambio de estado. Se llama después de guardarlo, en la misma operación. */
 public static function alCambiar(DB $db,int $t,string $antes,string $despues):void{
  if($antes===$despues)return;
  if($despues==='inactiva'){
   // Las sesiones de su gente y las de dueños que estén actuando como alguien de allí. Claves, huellas y equipos conocidos se conservan.
   $db->run("DELETE FROM agora_sessions WHERE user_id IN (SELECT id FROM agora_users WHERE local_tenant_id=? AND role NOT IN ('MASTER','SUPERADMIN'))",[$t]);
   $db->run('DELETE FROM agora_view_as WHERE tenant_id=?',[$t]);
  }
  if($antes==='inactiva'&&$despues==='activa'){
   // Los avisos siguen desde ahora: lo que entró durante la suspensión está en la Bandeja, sin una avalancha de avisos viejos.
   $g=gmdate('Y-m-d\TH:i:s\Z');
   $db->saveSetting($t,'notif.mensajes',['ms'=>(int)(microtime(true)*1000),'revisado'=>time()]);
   $db->saveSetting($t,'notif.leads',['desde'=>$g,'inicio'=>$g,'prox'=>time(),'vistos'=>[]]);
   // La espera que dejaron los fallos anteriores ya no aplica: la primera pantalla consulta la cuenta al momento.
   if(\Agora\Core\MotorMobile::conectada($db,$t))try{require_once dirname(__DIR__,3).'/motor/src/GhlGateway.php';\GhlGateway::soltarEsperas($t,static fn(string $s,array $p=[])=>$db->run($s,$p));}catch(\Throwable $e){error_log('Agora motor: esperas no soltadas ('.get_class($e).')');}
   // Un envío que quedó en cola no sale tarde solo: alguien decide.
   $db->run("UPDATE agora_jobs SET status='manual_review',last_error='Quedó pendiente durante la suspensión; revisar antes de enviar.' WHERE tenant_id=? AND status='queued'",[$t]);
  }
 }
}
