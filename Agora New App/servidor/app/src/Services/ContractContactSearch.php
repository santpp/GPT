<?php
/* © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt. */
declare(strict_types=1);
namespace Agora\Services;

final class ContractContactSearch {
 /** Consulta el directorio autorizado. La búsqueda adicional amplía candidatos, y siempre se filtra con el término original. */
 public static function buscar(string $consulta,callable $directorio):array{
  $consulta=trim(preg_replace('/\s+/u',' ',$consulta)??'');
  $telefono=preg_match('/^\+?[\d\s().-]+$/D',$consulta)===1?preg_replace('/\D/','',$consulta):'';
  $palabras=self::palabras($consulta);
  if(!$palabras)return [];
  $termino=$telefono!==''?(str_starts_with($consulta,'+')?'+'.$telefono:$telefono):$consulta;
  $resultados=self::ordenar($directorio($termino),$consulta,$palabras,$telefono);
  if(!$resultados&&$telefono===''&&!str_contains($consulta,'@')&&count($palabras)>1){
   preg_match_all('/[\p{L}\p{M}\p{N}]+/u',$consulta,$grupos);
   $terminos=$grupos[0];
   usort($terminos,static fn($a,$b)=>mb_strlen($b)<=>mb_strlen($a));
   $resultados=self::ordenar($directorio($terminos[0]),$consulta,$palabras,$telefono);
  }
  return array_slice($resultados,0,25);
 }

 private static function plano(string $valor):string{
  $valor=strtr(mb_strtolower(trim($valor)),['á'=>'a','é'=>'e','í'=>'i','ó'=>'o','ú'=>'u','ü'=>'u','ñ'=>'n']);
  return preg_replace('/\p{M}/u','',$valor)??$valor;
 }

 private static function palabras(string $valor):array{
  return preg_split('/[^\p{L}\p{N}]+/u',self::plano($valor),-1,PREG_SPLIT_NO_EMPTY)?:[];
 }

 private static function ordenar(array $contactos,string $consulta,array $palabras,string $telefono):array{
  $busqueda=implode(' ',$palabras);
  $correo=self::plano($consulta);
  $buscarPorNombre=!str_contains($consulta,'@');
  $esUnaPalabra=!str_contains($consulta,' ');
  $rango=[];
  foreach($contactos as $contacto){
   $nombre=implode(' ',self::palabras((string)$contacto['nombre']));
   $email=self::plano((string)$contacto['correo']);
   $nivel=null;
   if($telefono!==''){
    $destino=preg_replace('/\D/','',(string)$contacto['telefono']);
    $numero=ltrim($telefono,'0');
    if($destino===$telefono)$nivel=0;
    elseif(strlen($numero)>=4&&str_contains($destino,$numero))$nivel=1;
    elseif(strlen($telefono)>=2&&str_contains($destino,$telefono))$nivel=2;
   }elseif($email===$correo||($buscarPorNombre&&$nombre===$busqueda)){
    $nivel=0;
   }elseif($buscarPorNombre&&str_starts_with($nombre,$busqueda.' ')){
    $nivel=1;
   }elseif($buscarPorNombre&&!array_filter($palabras,static fn($p)=>!str_contains($nombre,$p))){
    $nivel=2;
   }elseif($esUnaPalabra&&str_contains($email,$correo)){
    $nivel=3;
   }
   if($nivel!==null)$rango[]=[$nivel,$contacto];
  }
  usort($rango,static fn($a,$b)=>$a[0]<=>$b[0]);
  return array_column($rango,1);
 }
}
