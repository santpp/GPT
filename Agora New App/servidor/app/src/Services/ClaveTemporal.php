<?php
/* © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt. */
declare(strict_types=1);
namespace Agora\Services;
use Agora\Core\{DB,Http};
/**
 * 2.39.0 · Clave temporal (pedido del usuario; antes, desde 2.24.0, Ágora nunca generaba claves).
 * La administración la crea para copiarla y enviarla a la persona. Se muestra una sola vez y se guarda solo su huella.
 * Al entrar con ella, Ágora obliga a crear una clave propia (clave/temporal) y, mientras tanto, no se guarda nada más.
 * Nunca para dueños (MASTER/SUPERADMIN): su clave se cambia solo por terminal.
 */
final class ClaveTemporal {
 private const LETRAS='ABCDEFGHJKMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789'; // sin 0/O, 1/l/I: se dicta y se copia sin dudas
 public static function generar():string{
  $g=fn(int $n)=>implode('',array_map(fn()=>self::LETRAS[random_int(0,strlen(self::LETRAS)-1)],range(1,$n)));
  return 'Agora-'.$g(4).'-'.$g(4).'-'.$g(4);
 }
 /** Pone una clave temporal nueva a la persona, cierra sus sesiones y equipos de confianza. Devuelve la clave (solo esta vez). */
 public static function poner(DB $db,array $u):string{
  if(in_array($u['role'],['MASTER','SUPERADMIN'],true))Http::fail('La clave de una cuenta de dueño se cambia solo desde la terminal del servidor.',403);
  if(!(int)$u['active'])Http::fail('Esta persona está suspendida. Reactívala primero.',409);
  $c=self::generar();
  $db->transaction(function()use($db,$u,$c){
   $db->run('UPDATE agora_users SET password_hash=?,clave_temporal=1,auth_version=auth_version+1 WHERE id=?',[password_hash($c,PASSWORD_DEFAULT),$u['id']]);
   $db->run('DELETE FROM agora_sessions WHERE user_id=?',[$u['id']]);$db->run('DELETE FROM agora_trusted_devices WHERE user_id=?',[$u['id']]);});
  return $c;
 }
}
