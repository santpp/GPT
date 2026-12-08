<?php
/* © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt. */
declare(strict_types=1);
namespace Agora\Services;
use Agora\Core\{DB,Http};
/**
 * 2.37.0 · Plantillas de contrato. Cada subcuenta con Contratos encendido usa una, que elige la agencia
 * (Agencia → Subcuenta → Módulos). Se guarda en agora_settings(t,'contratos.plantilla') = {id, datos{...}}.
 * Una plantilla define sus campos del formulario, su cálculo y su PDF (ver Contracts.php).
 */
final class Plantillas {
 /** id → nombre que ve la agencia, datos fijos de la empresa que pide (se escriben una vez al elegirla). */
 public const LISTA=[
  'asocim'=>['nombre'=>'ASOCIM · Convenio de pago (educación)','titulo'=>'Convenio de pago','datos'=>[]],
  'streamingnet'=>['nombre'=>'StreamingNet · Contrato de servicios','titulo'=>'Contrato de servicios','datos'=>[]],
  'ieso'=>['nombre'=>'IESO · Contrato de afiliación odontológica','titulo'=>'Contrato de afiliación','datos'=>[]], // 2.38.0: sin datos de registro (usuario)
 ];
 public static function opciones():array{$o=[];foreach(self::LISTA as $id=>$p)$o[]=['id'=>$id,'nombre'=>$p['nombre'],'datos'=>array_map(fn($k,$v)=>['clave'=>$k,'nombre'=>$v],array_keys($p['datos']),$p['datos'])];return $o;}
 /** Plantilla de la subcuenta, o null si la agencia no eligió ninguna. ASOCIM (subcuenta de origen) usa la suya. */
 public static function de(DB $db,int $t):?array{
  $p=$db->setting($t,'contratos.plantilla',null);
  if(is_array($p)&&isset(self::LISTA[$p['id']??'']))return ['id'=>$p['id'],'datos'=>is_array($p['datos']??null)&&$p['datos']?$p['datos']:new \stdClass()];
  return null;
 }
 public static function id(DB $db,int $t):?string{return self::de($db,$t)['id']??null;}
 /** Valida lo que manda la agencia: null quita la plantilla. */
 public static function limpiar(mixed $v):?array{
  if($v===null||$v==='')return null;
  if(!is_array($v)||!is_string($v['id']??null)||!isset(self::LISTA[$v['id']]))Http::fail('Elige una plantilla de contrato válida.',422);
  $datos=[];$pide=self::LISTA[$v['id']]['datos'];$in=is_array($v['datos']??null)?$v['datos']:[];
  foreach($pide as $k=>$n)$datos[$k]=Http::text($in,$k,80,false);
  return ['id'=>$v['id'],'datos'=>$datos?:new \stdClass()]; // 2.38.0 · sin datos se guarda {} (no [])
 }
 public static function titulo(string $id):string{return self::LISTA[$id]['titulo']??'Convenio de pago';}
 /** Logo de la subcuenta en bytes PNG (null si no tiene). */
 public static function logoSubcuenta(DB $db,int $t):?string{
  $l=(string)($db->one('SELECT logo FROM agora_tenants WHERE id=?',[$t])['logo']??'');
  if(!preg_match('~^data:image/png;base64,([A-Za-z0-9+/=]+)$~D',$l,$m))return null;$b=base64_decode($m[1],true);return $b?:null;
 }
}
