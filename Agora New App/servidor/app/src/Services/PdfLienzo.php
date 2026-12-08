<?php
/* © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt. */
declare(strict_types=1);
namespace Agora\Services;
/**
 * 2.36.0 · Lienzo PDF mínimo en PHP puro (sin librerías ni Python en el servidor).
 * Página carta (612 x 792 pt), coordenadas desde la esquina superior izquierda, Helvetica y Helvetica-Bold
 * (WinAnsi: acentos, ñ, ª, º, «»), imágenes PNG con transparencia (GD) y opacidad (marca de agua).
 */
final class PdfLienzo {
 public const W=612.0,H=792.0;
 private const ANCHOS=[
'Helvetica'=>[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584,761,556,0,222,556,333,1000,556,556,333,1000,667,333,1000,0,611,0,0,222,222,333,333,350,556,1000,333,1000,500,333,944,0,500,667,278,333,556,556,556,556,260,556,333,737,370,556,584,333,737,333,400,584,333,333,333,556,537,278,333,333,365,556,834,834,834,611,667,667,667,667,667,667,1000,722,667,667,667,667,278,278,278,278,722,722,778,778,778,778,778,584,778,722,722,722,722,667,667,611,556,556,556,556,556,556,889,500,556,556,556,556,278,278,278,278,556,556,556,556,556,556,556,584,611,556,556,556,556,500,556,500],
'Helvetica-Bold'=>[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,278,333,474,556,556,889,722,238,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,333,333,584,584,584,611,975,722,722,722,722,667,611,778,722,278,556,722,611,833,722,778,667,778,722,667,611,722,667,944,667,667,611,333,278,333,584,556,333,556,611,556,611,556,333,611,611,278,278,556,278,889,611,611,611,611,389,556,333,611,556,778,556,556,500,389,280,389,584,761,556,0,278,556,500,1000,556,556,333,1000,667,333,1000,0,611,0,0,278,278,500,500,350,556,1000,333,1000,556,333,944,0,500,667,278,333,556,556,556,556,280,556,333,737,370,556,584,333,737,333,400,584,333,333,333,611,556,278,333,333,365,556,834,834,834,611,722,722,722,722,722,722,1000,722,667,667,667,667,278,278,278,278,722,722,778,778,778,778,778,584,778,722,722,722,722,667,667,611,556,556,556,556,556,556,889,556,556,556,556,556,278,278,278,278,611,611,611,611,611,611,611,584,611,611,611,611,611,556,611,556],
 ];
 private array $fondos=[];private array $referenciasFondos=[];
 private array $paginas=[];private int $actual=-1;private array $imagenes=[];private array $opacidades=[];
 public function pagina():int{$this->paginas[]='';return $this->actual=count($this->paginas)-1;}
 public function irA(int $n):void{$this->actual=$n;}
 public function total():int{return count($this->paginas);}
 private function op(string $s):void{$this->paginas[$this->actual].=$s."\n";}
 public static function win(string $s):string{$r=@iconv('UTF-8','Windows-1252//TRANSLIT',$s);return $r===false?preg_replace('/[^\x20-\x7e]/','?',$s):$r;}
 public static function ancho(string $s,bool $negrita,float $tam):float{$t=self::ANCHOS[$negrita?'Helvetica-Bold':'Helvetica'];$w=0;$b=self::win($s);for($i=0,$n=strlen($b);$i<$n;$i++)$w+=$t[ord($b[$i])];return $w*$tam/1000;}
 private static function esc(string $b):string{return str_replace(['\\','(',')',"\r"],['\\\\','\\(','\\)',''],$b);}
 private static function col(array $c):string{return sprintf('%.3F %.3F %.3F',$c[0]/255,$c[1]/255,$c[2]/255);}
 /** Texto en una línea. $x,$y: inicio de la línea base. $espacio: separación extra entre palabras (justificar). */
 public function texto(float $x,float $y,array $tramos,float $tam,array $color=[17,17,17],float $espacio=0):void{
  $s='BT '.self::col($color).' rg '.sprintf('%.3F Tw %.2F %.2F Td',$espacio,$x,self::H-$y).' ';
  foreach($tramos as [$t,$neg])$s.=sprintf('/%s %.2F Tf (%s) Tj ',$neg?'F2':'F1',$tam,self::esc(self::win($t)));
  $this->op($s.'ET');
 }
 public function rect(float $x,float $y,float $w,float $h,?array $relleno=null,?array $borde=null,float $grosor=0.75):void{
  $s='q ';if($relleno)$s.=self::col($relleno).' rg ';if($borde)$s.=self::col($borde).sprintf(' RG %.2F w ',$grosor);
  $s.=sprintf('%.2F %.2F %.2F %.2F re ',$x,self::H-$y-$h,$w,$h).($relleno&&$borde?'B':($relleno?'f':'S')).' Q';$this->op($s);
 }
 public function linea(float $x1,float $y1,float $x2,float $y2,array $color,float $grosor):void{$this->op('q '.self::col($color).sprintf(' RG %.2F w %.2F %.2F m %.2F %.2F l S Q',$grosor,$x1,self::H-$y1,$x2,self::H-$y2));}
 /** Registra un PNG (archivo o bytes) y devuelve su nombre interno. Lee la transparencia con GD. */
 public function png(string $bytes):array{
  $k='I'.substr(sha1($bytes),0,10);if(isset($this->imagenes[$k]))return [$k,$this->imagenes[$k]['w'],$this->imagenes[$k]['h']];
  $im=@imagecreatefromstring($bytes);if(!$im)throw new \RuntimeException('Imagen no válida.');
  if(!imageistruecolor($im))imagepalettetotruecolor($im);$w=imagesx($im);$h=imagesy($im);$rgb='';$alfa='';$hayAlfa=false;
  for($y=0;$y<$h;$y++)for($x=0;$x<$w;$x++){$c=imagecolorat($im,$x,$y);
   $a=($c>>24)&0x7f;$rgb.=chr(($c>>16)&255).chr(($c>>8)&255).chr($c&255);$av=(int)round(255-$a*255/127);$alfa.=chr($av);if($av<255)$hayAlfa=true;}
  imagedestroy($im);
  $this->imagenes[$k]=['w'=>$w,'h'=>$h,'rgb'=>gzcompress($rgb,6),'alfa'=>$hayAlfa?gzcompress($alfa,6):null];return [$k,$w,$h];
 }
 public function imagen(string $k,float $x,float $y,float $w,float $h,float $opacidad=1.0):void{
  $g='';if($opacidad<1){$g=sprintf('GS%d',(int)round($opacidad*100));$this->opacidades[$g]=$opacidad;$g="/$g gs ";}
  $this->op('q '.$g.sprintf('%.2F 0 0 %.2F %.2F %.2F cm /%s Do Q',$w,$h,$x,self::H-$y-$h,$k));
 }
 /** Formularios vectoriales de una plantilla carta preparada fuera del servidor. */
 public function registrarFondos(array $objetos):void{$this->fondos=$objetos;}
 public function fondo(int $ref):void{
  $this->referenciasFondos[$ref]="/Plantilla$ref $ref 0 R";
  $this->op("q /Plantilla$ref Do Q");
 }
 public function salida(array $info=[]):string{
  $obj=[];
  foreach($this->fondos as $id=>[$dic,$stream]){
   $obj[$id]=$dic.($stream!==null?"\nstream\n".base64_decode($stream,true)."\nendstream":'');
  }
  $n=$obj?max(array_keys($obj))+1:3;$fuentes=['F1'=>$n++,'F2'=>$n++];$obj[$fuentes['F1']]='<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>';$obj[$fuentes['F2']]='<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>';
  $xo=$this->referenciasFondos;foreach($this->imagenes as $k=>$i){$sm='';if($i['alfa']!==null){$a=$n++;$obj[$a]="<< /Type /XObject /Subtype /Image /Width {$i['w']} /Height {$i['h']} /ColorSpace /DeviceGray /BitsPerComponent 8 /Filter /FlateDecode /Length ".strlen($i['alfa'])." >>\nstream\n".$i['alfa']."\nendstream";$sm=" /SMask $a 0 R";}
   $id=$n++;$obj[$id]="<< /Type /XObject /Subtype /Image /Width {$i['w']} /Height {$i['h']} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /FlateDecode$sm /Length ".strlen($i['rgb'])." >>\nstream\n".$i['rgb']."\nendstream";$xo[]="/$k $id 0 R";}
  $gs=[];foreach($this->opacidades as $g=>$v){$id=$n++;$obj[$id]=sprintf('<< /Type /ExtGState /ca %.2F /CA %.2F >>',$v,$v);$gs[]="/$g $id 0 R";}
  $rec='<< /Font << /F1 '.$fuentes['F1'].' 0 R /F2 '.$fuentes['F2'].' 0 R >>'.($xo?' /XObject << '.implode(' ',$xo).' >>':'').($gs?' /ExtGState << '.implode(' ',$gs).' >>':'').' >>';
  $kids=[];foreach($this->paginas as $c){$z=gzcompress($c,6);$cs=$n++;$obj[$cs]="<< /Filter /FlateDecode /Length ".strlen($z)." >>\nstream\n$z\nendstream";$p=$n++;$obj[$p]="<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources $rec /Contents $cs 0 R >>";$kids[]="$p 0 R";}
  $obj[1]='<< /Type /Catalog /Pages 2 0 R >>';$obj[2]='<< /Type /Pages /Count '.count($kids).' /Kids ['.implode(' ',$kids).'] >>';
  $inf=$n++;$d='';foreach($info as $k=>$v)$d.="/$k (".self::esc(self::win((string)$v)).') ';$obj[$inf]="<< $d/Producer (Agora) >>";
  ksort($obj);$pdf="%PDF-1.4\n%\xe2\xe3\xcf\xd3\n";$off=[];foreach($obj as $i=>$o){$off[$i]=strlen($pdf);$pdf.="$i 0 obj\n$o\nendobj\n";}
  $x=strlen($pdf);$pdf.="xref\n0 ".($n)."\n0000000000 65535 f \n";for($i=1;$i<$n;$i++)$pdf.=(isset($off[$i])?sprintf("%010d 00000 n \n",$off[$i]):"0000000000 00000 f \n");
  return $pdf."trailer\n<< /Size $n /Root 1 0 R /Info $inf 0 R >>\nstartxref\n$x\n%%EOF\n";
 }
}
