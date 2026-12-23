<?php
/* © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt. */
declare(strict_types=1);
namespace Agora\Core;

/**
 * 2.50.13 · Peticiones lentas (idea de la 2.52.7 del colega). Las que pasan de 'lentas_ms' (1500 por omisión; 0 lo apaga) quedan en
 * servidor/storage/logs/lentas.log, una línea por petición: hora, método, ruta sin números ni claves, milisegundos y cuánto se fue en
 * esperar a la cuenta. Sin datos de personas. Rota al pasar de 2 MB. El resumen sale en php servidor/bin/diagnostico.php.
 */
final class Lentas {
 public static float $fuera=0.0;
 public static function archivo():string{return dirname(__DIR__,3).'/storage/logs/lentas.log';}
 public static function vigila(array $config,string $metodo,string $ruta,string $ref):void{
  $tope=(int)($config['lentas_ms']??1500);if($tope<=0)return;$t0=(float)($_SERVER['REQUEST_TIME_FLOAT']??microtime(true));
  register_shutdown_function(static function()use($tope,$metodo,$ruta,$ref,$t0):void{
   try{
    $ms=(int)round((microtime(true)-$t0)*1000);if($ms<$tope)return;
    $r=preg_replace(['~/\d+(?=/|$)~','~/[A-Za-z0-9_\-]{16,}(?=/|$)~'],['/:id','/:clave'],'/'.$ruta);
    $f=self::archivo();if(!is_dir(dirname($f))&&!@mkdir(dirname($f),0770,true))return;
    if(@filesize($f)>2097152)@rename($f,$f.'.1');
    @file_put_contents($f,json_encode(['hora'=>gmdate('c'),'metodo'=>$metodo,'ruta'=>mb_substr((string)$r,0,120),'ms'=>$ms,'cuenta_ms'=>(int)round(self::$fuera*1000),'status'=>(int)http_response_code(),'ref'=>$ref],JSON_UNESCAPED_SLASHES)."\n",FILE_APPEND|LOCK_EX);
   }catch(\Throwable){}
  });
 }
 /** @return array<int,array{ruta:string,veces:int,media:int,peor:int}> las 8 rutas que más pesan */
 public static function resumen():array{
  $g=[];foreach(@file(self::archivo(),FILE_IGNORE_NEW_LINES|FILE_SKIP_EMPTY_LINES)?:[] as $l){$x=json_decode($l,true);if(!is_array($x))continue;$k=$x['metodo'].' '.$x['ruta'];$g[$k]['ruta']=$k;$g[$k]['veces']=($g[$k]['veces']??0)+1;$g[$k]['suma']=($g[$k]['suma']??0)+$x['ms'];$g[$k]['peor']=max($g[$k]['peor']??0,$x['ms']);}
  usort($g,static fn($a,$b)=>$b['suma']<=>$a['suma']);
  return array_map(static fn($x)=>['ruta'=>$x['ruta'],'veces'=>$x['veces'],'media'=>intdiv($x['suma'],$x['veces']),'peor'=>$x['peor']],array_slice($g,0,8));
 }
}
