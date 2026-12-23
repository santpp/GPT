<?php
/* © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt. */
declare(strict_types=1);
namespace Agora\Services;
/**
 * 2.38.0 · Hoja final del PDF firmado: certificado de firma electrónica (documento, firmante, recorrido y huella SHA-256)
 * con «Powered by Ágora Digital». Es la misma para todas las plantillas; se dibuja en una página nueva del lienzo
 * después de numerar las del contrato (no lleva el pie del contrato).
 */
final class CertificadoFirma {
 private const VINO=[173,16,60],AZUL=[40,46,73],GRIS=[107,112,144],LINEA=[217,219,226],FONDO=[247,247,250],TINTA=[17,17,17];
 private const L=56.0,R=556.0;
 public static function dibujar(PdfLienzo $c,array $d):void{
  if(($d['notas']??'')!=='')self::notas($c,$d);
  $c->irA($c->pagina());$W=self::R-self::L;
  // Franja de marca arriba
  $c->rect(0,0,612,8,self::VINO);$c->rect(0,8,612,3,self::AZUL);
  $c->texto(self::L,64,[['Certificado de firma electrónica',true]],20,self::AZUL);
  $c->texto(self::L,84,[[$d['titulo'].($d['empresa']!==''?' · '.$d['empresa']:''),false]],10.5,self::GRIS);
  $y=106.0;
  // Documento
  $y=self::seccion($c,$y,'Documento',[
   ['Documento',$d['titulo']],['Emitido por',$d['empresa']?:'—'],
   ...($d['numero']!==''?[['N.º de contrato',$d['numero']]]:[]),
   ['Referencia',$d['referencia']],['Versión firmada',$d['version']],
  ]);
  $y=self::huella($c,$y,$d['huella']);
  // Firmante
  $filas=[['Nombre',$d['firmante']],['Cédula',$d['cedula']?:'—'],['Correo',$d['correo']?:'—'],['Dirección IP',$d['ip']?:'—'],['Navegador',$d['navegador']?:'—']];
  $y=self::seccion($c,$y,'Firmante',$filas)-12;
  if(!empty($d['firma'])){try{[$k,$iw,$ih]=$c->png($d['firma']);$bw=190;$bh=72;$bx=self::L+120;$by=$y+6;
   $c->linea(self::L,$y,self::R,$y,self::LINEA,0.6);$c->texto(self::L,$y+19,[['Firma',false]],8.5,self::GRIS);
   $c->rect($bx,$by,$bw,$bh,[255,255,255],self::LINEA,0.8);$s=min(($bw-16)/$iw,($bh-16)/$ih);$c->imagen($k,$bx+($bw-$iw*$s)/2,$by+($bh-$ih*$s)/2,$iw*$s,$ih*$s);
   $y=$by+$bh+8;}catch(\Throwable){}}
  $y+=12;
  // Recorrido
  $y+=6;$c->texto(self::L,$y+11,[['Recorrido',true]],11,self::VINO);$y+=22;
  foreach($d['eventos'] as $i=>[$que,$cuando,$detalle]){
   $c->rect(self::L+2,$y+2,8,8,$i===count($d['eventos'])-1?self::VINO:self::AZUL);
   if($i<count($d['eventos'])-1)$c->linea(self::L+6,$y+12,self::L+6,$y+34,self::LINEA,1);
   $c->texto(self::L+20,$y+9.5,[[$que,true],['   '.$cuando,false]],9.5,self::TINTA);
   if($detalle!=='')$c->texto(self::L+20,$y+22,[[self::corta($detalle,$W-24,8.5),false]],8.5,self::GRIS);$y+=36;
  }
  // Nota legal
  $y+=4;$nota=['Este certificado forma parte del documento. La huella SHA-256 identifica el texto exacto que se firmó: cualquier cambio posterior',
   'produce otra huella. Las horas están en hora de Venezuela (UTC-4).'];
  if(!empty($d['agregadas']))$nota[]='Las observaciones marcadas «Agregada después de la firma» no forman parte de lo que firmó el cliente.';
  foreach($nota as $j=>$t)$c->texto(self::L,$y+$j*11,[[$t,false]],7.8,self::GRIS);
  // Powered by
  $c->linea(self::L,700,self::R,700,self::LINEA,0.8);
  $logo=(string)@file_get_contents(dirname(__DIR__,2).'/recursos/contratos/agora/logo.png');
  $t='Powered by';$tw=PdfLienzo::ancho($t,false,8.5);$lh=22.0;$lw=0;
  if($logo!==''){try{[$k,$iw,$ih]=$c->png($logo);$lw=$lh*$iw/$ih;}catch(\Throwable){$logo='';}}
  if($logo!==''){$x=306-($tw+8+$lw)/2;$c->texto($x,724,[[$t,false]],8.5,self::GRIS);$c->imagen($k,$x+$tw+8,709,$lw,$lh);}
  else{$t='Powered by Ágora Digital';$c->texto(306-PdfLienzo::ancho($t,true,9)/2,724,[[$t,true]],9,self::AZUL);}
  $u='agoradigital.app';$c->texto(306-PdfLienzo::ancho($u,false,7.5)/2,746,[[$u,false]],7.5,self::GRIS);
 }
 /** Observaciones agregadas después de la firma, en su propia hoja (o las que hagan falta). */
 private static function notas(PdfLienzo $c,array $d):void{
  $tam=10.0;$W=self::R-self::L;$y=9999.0;
  foreach(explode("\n",$d['notas']) as $parrafo){
   $lineas=[];$l='';
   foreach(preg_split('/(?<= )/u',$parrafo) as $pal){
    if($l!==''&&PdfLienzo::ancho($l.$pal,false,$tam)>$W){$lineas[]=$l;$l='';}
    foreach(mb_str_split($pal) as $x){if(PdfLienzo::ancho($l.$x,false,$tam)>$W){$lineas[]=$l;$l='';}$l.=$x;}
   }
   foreach([...$lineas,$l] as $t){
    if($y>720){$c->irA($c->pagina());$c->texto(self::L,64,[['Observaciones',true]],20,self::AZUL);$c->texto(self::L,84,[[$d['titulo'].' · '.$d['referencia'],false]],10.5,self::GRIS);$y=114.0;}
    $m=str_starts_with($parrafo,'Agregada después de la firma');$c->texto(self::L,$y,[[$t,$m]],$tam,$m?self::AZUL:self::TINTA);$y+=15;
   }
  }
 }
 /** Tabla de dos columnas (etiqueta · valor). $ancho limita el valor (para dejar sitio a la firma). */
 private static function seccion(PdfLienzo $c,float $y,string $titulo,array $filas):float{$ancho=null;
  $c->texto(self::L,$y+11,[[$titulo,true]],11,self::VINO);$y+=20;$ancho??=self::R-self::L-120;
  foreach($filas as [$k,$v]){$c->linea(self::L,$y,self::L+120+$ancho,$y,self::LINEA,0.6);
   $c->texto(self::L,$y+13,[[$k,false]],8.5,self::GRIS);$c->texto(self::L+120,$y+13,[[self::corta((string)$v,$ancho-6,9.5,true),true]],9.5,self::TINTA);$y+=19;}
  return $y+12;
 }
 private static function huella(PdfLienzo $c,float $y,string $h):float{
  if($h==='')return $y;$c->rect(self::L,$y,self::R-self::L,34,self::FONDO,self::LINEA,0.6);
  $c->texto(self::L+10,$y+13,[['Huella SHA-256 del documento firmado',false]],7.8,self::GRIS);$c->texto(self::L+10,$y+26,[[$h,true]],8.6,self::AZUL);return $y+48;
 }
 private static function corta(string $s,float $w,float $tam,bool $neg=false):string{if(PdfLienzo::ancho($s,$neg,$tam)<=$w)return $s;while($s!==''&&PdfLienzo::ancho($s.'…',$neg,$tam)>$w)$s=mb_substr($s,0,-1);return $s.'…';}
}
