<?php
/* © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt. */
declare(strict_types=1);
namespace Agora\Core;

/**
 * 2.50.13 · Freno para lecturas a un servicio de afuera que está caído (idea de la 2.52.7 del colega).
 * Tras 5 lecturas seguidas sin respuesta o con error 5xx, durante 30 s no se le insiste: la pantalla recibe el fallo al instante en lugar
 * de esperar 15 s por cada consulta. Pasado ese tiempo se deja pasar una sola de prueba; si sale bien, todo vuelve a la normalidad.
 * Solo lecturas: un envío nunca se corta aquí. Los 429 (espera de una subcuenta) no cuentan, porque son de una cuenta y no del servicio.
 * El estado vive en servidor/storage/freno/; si no se puede escribir, se llama como siempre.
 */
final class Freno {
 public const FALLOS=5;public const ABIERTO=30;public const PRUEBA=20;
 private static function estado(string $s,callable $f):bool{
  $d=dirname(__DIR__,3).'/storage/freno';if(!is_dir($d)&&!@mkdir($d,0770,true)&&!is_dir($d))return true;
  $h=@fopen($d.'/'.preg_replace('/[^a-z]/','',$s).'.json','c+');if(!$h)return true;
  try{flock($h,LOCK_EX);$antes=json_decode((string)stream_get_contents($h),true);$e=(is_array($antes)?$antes:[])+['fallos'=>0,'hasta'=>0];
   [$nuevo,$sale]=$f($e);if($nuevo!==$antes){ftruncate($h,0);rewind($h);fwrite($h,json_encode($nuevo));}return $sale;
  }finally{flock($h,LOCK_UN);fclose($h);}
 }
 public static function permite(string $s):bool{
  return self::estado($s,static function(array $e):array{
   if($e['fallos']<self::FALLOS)return [$e,true];
   if(time()<$e['hasta'])return [$e,false];
   $e['hasta']=time()+self::PRUEBA;return [$e,true]; // esta es la de prueba; las demás esperan
  });
 }
 public static function anota(string $s,int $status):void{
  $mal=$status===0||$status>=500;
  self::estado($s,static fn(array $e):array=>[$mal?['fallos'=>$e['fallos']+1,'hasta'=>$e['fallos']+1>=self::FALLOS?time()+self::ABIERTO:0]:['fallos'=>0,'hasta'=>0],true]);
 }
}
