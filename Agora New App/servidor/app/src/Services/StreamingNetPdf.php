<?php
/* © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt. */
declare(strict_types=1);
namespace Agora\Services;

final class StreamingNetPdf {
 public const PLANTILLA=__DIR__.'/../../recursos/contratos/streamingnet/v3.json';

 public static function generar(array $d,?string $firma,?array $certificado,bool $administrativo=false):string{
  $c=new PdfLienzo();
  $plantilla=json_decode(file_get_contents(self::PLANTILLA),true,512,JSON_THROW_ON_ERROR);
  $c->registrarFondos($plantilla['objetos']);
  foreach($plantilla['paginas'] as $fondo){
   $c->pagina();
   $c->fondo($fondo);
   if($administrativo){
    $c->rect(0,0,PdfLienzo::W,21,[255,255,255]);
    $c->texto(32,14,[['Copia administrativa sin firma',true]],8,[122,11,42]);
   }
  }
  $c->irA(0);
  $x=$d['streamingnet'];$cliente=$d['cliente'];
  $datos=[
   [134,145,129,$x['numero']],[174,165,126,$x['factura']],[416,165,145,$x['abonado']],
   [235,206,326,$cliente['nombre']],[235,227,326,$cliente['cedula']],[235,249,326,$x['representante']],
   [235,270,326,$cliente['correo']],[235,357,326,$x['direccion']],[235,381,326,$x['gps']],
   [244,424,79,$x['instalacion']],[244,449,79,$x['mensualidad']],[244,475,79,$x['puntos']],
   [141,722,148,$cliente['nombre']],[95,740,194,$cliente['cedula']],
  ];
  if($x['fecha']!==''){
   $c->rect(490,135,75,14,[245,239,247]);
   $datos[]=[495,145,67,implode('/',array_reverse(explode('-',$x['fecha'])))];
  }
  if($x['ont']!=='')$datos[]=[237,$x['ont']==='si'?493:504,7,'X'];
  if($firma!==null){
   [$k,$w,$h]=$c->png($firma);
   $proporcion=min(166/$w,36/$h);
   $c->imagen($k,55,689-$h*$proporcion,$w*$proporcion,$h*$proporcion);
  }
  foreach($datos as [$izq,$base,$ancho,$valor])self::texto($c,$izq,$base,$ancho,$valor);
  if($certificado)CertificadoFirma::dibujar($c,$certificado);
  return $c->salida(['Title'=>'Contrato de servicios · StreamingNet']);
 }

 private static function texto(PdfLienzo $c,float $x,float $y,float $ancho,string $s):void{
  if($s==='')return;
  $s=preg_replace('/\s+/u',' ',$s);
  $tam=8.5;
  if(PdfLienzo::ancho($s,false,$tam)>$ancho)$tam=max(6.5,$tam*$ancho/PdfLienzo::ancho($s,false,$tam));
  if(PdfLienzo::ancho($s,false,$tam)>$ancho){
   while(PdfLienzo::ancho($s.'…',false,$tam)>$ancho)$s=mb_substr($s,0,-1);
   $s.='…';
  }
  $c->texto($x,$y,[[$s,false]],$tam);
 }
}
