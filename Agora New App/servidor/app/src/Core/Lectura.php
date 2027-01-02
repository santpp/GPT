<?php
/* © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt. */
declare(strict_types=1);
namespace Agora\Core;
/*
 * 2.50.28 · Lo que todos los módulos leen igual: la fecha de negocio (hora de Venezuela) y los números escritos a mano.
 * El servidor guarda en UTC; «hoy», «este mes» y los límites de un mes se calculan aquí, nunca con gmdate().
 */
final class Lectura {
 public const ZONA='America/Caracas';
 public static function ahora(?int $t=null):\DateTimeImmutable{return (new \DateTimeImmutable('@'.($t??time())))->setTimezone(new \DateTimeZone(self::ZONA));}
 public static function hoy():string{return self::ahora()->format('Y-m-d');}
 public static function mes():string{return self::ahora()->format('Y-m');}
 /** Límites de un mes de Venezuela en UTC, para comparar con columnas guardadas en UTC: desde <= x < hasta. */
 public static function limitesMes(string $mes):array{
  $d=new \DateTimeImmutable($mes.'-01 00:00:00',new \DateTimeZone(self::ZONA));$u=new \DateTimeZone('UTC');
  return [$d->setTimezone($u)->format('Y-m-d H:i:s'),$d->modify('+1 month')->setTimezone($u)->format('Y-m-d H:i:s')];
 }
 /** Mismas reglas que numeroVE() del navegador. null = vacío, NAN = no es un número. */
 public static function numero(mixed $v,bool $tasa=false,bool $pct=false):?float{
  if(is_int($v)||is_float($v))return (float)$v;
  if(!is_string($v)&&$v!==null)return NAN;
  $s=(string)preg_replace('/US\$|USDT?|Bs\.?S?|VES|EUR|[$€%\s\x{00A0}]/iu','',(string)$v);if($s==='')return null;
  if(!preg_match('/^-?\d[\d.,]*$|^-?[.,]\d+$/D',$s))return NAN;
  $p=substr_count($s,'.');$c=substr_count($s,',');
  if($p&&$c){
   $dec=strrpos($s,',')>strrpos($s,'.')?',':'.';$mil=$dec===','?'.':',';
   if(($dec===','?$c:$p)>1||!preg_match('/^-?\d{1,3}(\\'.$mil.'\d{3})+\\'.$dec.'\d*$/D',$s))return NAN;
   $s=str_replace([$mil,$dec],['','.'],$s);
  }elseif($p+$c>1){if(!preg_match('/^-?\d{1,3}([.,]\d{3})+$/D',$s))return NAN;$s=str_replace(['.',','],'',$s);}
  elseif($p+$c===1)$s=!$tasa&&!$pct&&preg_match('/^-?[1-9]\d{0,2}[.,]\d{3}$/D',$s)?str_replace(['.',','],'',$s):str_replace(',','.',$s);
  return (float)$s;
 }
}
