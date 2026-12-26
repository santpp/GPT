<?php
/* © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt. */
declare(strict_types=1);
namespace Agora\Controllers;
use Agora\Core\{DB,Http};use Agora\Security\Auth;use Agora\Services\Records;
/* 2.1.17 · equipo experiencia · edición de datos que faltaba en la subcuenta.
   PUT workspace/tareas/{id}: corrige título, detalle, fecha, hora y estado de una tarea.
   Respeta la subcuenta activa, la propiedad del registro (EJECUTIVO y consulta solo lo suyo),
   la versión del registro (409 si cambió) y deja auditoría (Records::save registra "edito"). */
final class Experiencia {
 public function __construct(public DB $db,public Auth $auth,public Records $records){}
 public function route(string $p,string $m,array $b):array{
  if(preg_match('~^workspace/tareas/([a-z0-9_]{1,80})$~D',$p,$x)&&$m==='PUT')return $this->tarea($x[1],$b);
  Http::fail('Ruta no disponible.',404);
 }
 private function tarea(string $id,array $b):array{
  $this->auth->write();
  $r=$this->records->get('task',$id,true);$d=$this->records->payload($r);
  $title=Http::text($b,'titulo',250);
  $date=Http::text($b,'vence',10,false);
  if($date!==''&&(!preg_match('/^\d{4}-\d{2}-\d{2}$/D',$date)||!checkdate((int)substr($date,5,2),(int)substr($date,8,2),(int)substr($date,0,4))))Http::fail('Fecha inválida.');
  $hour=Http::text($b,'hora',5,false);
  if($hour!==''&&!preg_match('/^([01]\d|2[0-3]):[0-5]\d$/D',$hour))Http::fail('Hora inválida.');
  $status=(string)($b['estado']??($d['estado']??'pendiente'));
  if(!in_array($status,['pendiente','hecha'],true))Http::fail('Estado de tarea inválido.');
  $expected=isset($b['version'])?Http::integer($b['version'],1,PHP_INT_MAX):null;
  if($expected!==null&&(int)$r['version']!==$expected)Http::fail('El registro cambió. Recarga antes de guardar.',409); // 2.50.20 · antes de escribir en la cuenta
  $d['titulo']=$title;$d['detalle']=Http::text($b,'detalle',2000,false);$d['vence']=$date?:null;$d['hora']=$hour;$d['estado']=$status;
  // 2.4.0 · si la tarea vive en la cuenta, la corrección se escribe allí primero.
  if(($d['cuentaTareaId']??'')!==''&&($d['contactId']??'')!==''){
   $tz=is_string($b['tz']??null)&&preg_match('/^[+-]\d{2}:\d{2}$/D',$b['tz'])?$b['tz']:'Z';
   \Agora\Core\MotorMobile::tarea($this->db,$this->auth->config,$this->auth,'editar',(string)$d['contactId'],['taskId'=>(string)$d['cuentaTareaId'],'title'=>$title,'body'=>(string)$d['detalle'],'dueDate'=>($date?:gmdate('Y-m-d')).'T'.($hour?:'12:00').':00'.$tz,'completed'=>$status==='hecha']);
  }
  // 2.50.20 · Un recordatorio movido aquí también se mueve en el chat y en la bandeja.
  if(($d['origen']??'')==='recordatorio'&&$date!=='')$d['at']=(new \DateTimeImmutable($date.' '.($hour?:'09:00'),new \DateTimeZone('America/Caracas')))->format(\DateTimeInterface::ATOM);
  unset($d['version']);
  $saved=$this->records->save('task',$id,$d,$title,$status,substr($date,0,7),null,$expected);
  return ['ok'=>true,'tarea'=>$saved];
 }
}
