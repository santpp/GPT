<?php
/* © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt. */
declare(strict_types=1);
namespace Agora\Services;
/**
 * 2.37.0 · Contrato de afiliación de IESO en PDF (diseño del original: logo arriba al centro, nombre y RIF en morado,
 * dirección abajo). El texto sale de recursos/contratos/ieso/plantilla.txt: se cambia allí, no aquí.
 * Variables: numero, plan, registro_fecha, registro_numero, registro_tomo, titular_nombre, titular_cedula, afiliados[],
 * monto_total, afiliacion_texto, fecha_dia, fecha_mes, fecha_anio. La firma y el sello de IESO todavía no existen.
 */
final class IesoPdf {
 private const MORADO=[112,48,160],TINTA=[17,17,17],ROJO=[179,38,30],GRIS=[120,120,120];
 private const L=64.0,ANCHO=484.0,ARRIBA=112.0,ABAJO=724.0,TAM=10.4,INTER=14.6;
 private const PIE=['Av. Intercomunal Santiago Mariño c/c Av. Universidad. Sector la Providencia. Zona Postal 2115.','Municipio Santiago Mariño, Turmero. Edo. Aragua. Venezuela.','Email- IESOturmero@gmail.com'];
 private PdfLienzo $c;private float $y=0;private array $logo;private ?string $firma=null;private array $medFirma=[1,1];private string $firmadoEl='';
 public static function dir():string{return dirname(__DIR__,2).'/recursos/contratos/ieso';}
 public static function generar(array $v,?string $firmaPng=null,string $firmadoEl='',?string $logo=null,?array $cert=null):string{$x=new self();return $x->armar($v,$firmaPng,$firmadoEl,$logo,$cert);}
 private function armar(array $v,?string $firmaPng,string $firmadoEl,?string $logo,?array $cert=null):string{
  $this->c=new PdfLienzo();$this->firmadoEl=$firmadoEl;
  $this->logo=$this->c->png($logo!==null&&$logo!==''?$logo:(string)file_get_contents(self::dir().'/logo.png'));
  if($firmaPng!==null&&$firmaPng!==''){[$this->firma,$fw,$fh]=$this->c->png($firmaPng);$this->medFirma=[$fw,$fh];}
  $this->nueva();
  foreach($this->bloques($v) as $b)$this->bloque($b,$v);
  $n=$this->c->total();for($i=0;$i<$n;$i++){$this->c->irA($i);$this->pie($i+1,$n);}
  if($cert!==null)CertificadoFirma::dibujar($this->c,$cert); // 2.38.0 · hoja final: certificado de firma
  return $this->c->salida(['Title'=>'Contrato de afiliación · '.($v['titular_nombre']??''),'Author'=>'IESO']);
 }
 /** Plantilla → bloques: [tipo, texto]. Párrafos separados por línea en blanco. */
 private function bloques(array $v):array{
  $txt=(string)file_get_contents(self::dir().'/plantilla.txt');
  $txt=preg_replace_callback('~\{\{\s*([a-z_]+)\s*\}\}~',fn($m)=>is_scalar($v[$m[1]]??null)?(string)$v[$m[1]]:'',$txt);
  $out=[];foreach(preg_split('/\n\s*\n/u',$txt) as $p){
   $p=trim(implode("\n",array_filter(explode("\n",$p),fn($l)=>!str_starts_with(ltrim($l),'//'))));if($p==='')continue;
   if(preg_match('/^\[([a-z]+)\]$/',$p,$m))$out[]=[$m[1],''];
   elseif(str_starts_with($p,'## '))$out[]=['sub',substr($p,3)];
   elseif(str_starts_with($p,'# '))$out[]=['titulo',substr($p,2)];
   else $out[]=['p',preg_replace('/\s+/u',' ',$p)];
  }
  return $out;
 }
 private static function runs(string $t):array{$r=[];$neg=false;foreach(preg_split('/(\*\*)/',$t,-1,PREG_SPLIT_DELIM_CAPTURE) as $x){if($x==='**'){$neg=!$neg;continue;}if($x!=='')$r[]=[$x,$neg];}return $r;}
 /* ---------- Página ---------- */
 private function nueva():void{
  $this->c->pagina();[$k,$w,$h]=$this->logo;
  $lh=34.0;$lw=$lh*$w/$h;if($lw>150){$lw=150;$lh=$lw*$h/$w;}$this->c->imagen($k,306-$lw/2,26+(34-$lh)/2,$lw,$lh);
  foreach([['Instituto de Investigación y Especialidades en Servicios Odontológicos.',72],['Rif: J-507131629',84]] as [$t,$y])$this->c->texto(306-PdfLienzo::ancho($t,true,9)/2,$y,[[$t,true]],9,self::MORADO);
  $this->y=self::ARRIBA;
 }
 private function pie(int $i,int $n):void{
  foreach(self::PIE as $j=>$t)$this->c->texto(306-PdfLienzo::ancho($t,false,7)/2,750+$j*9,[[$t,false]],7,[60,60,60]);
  $num="$i / $n";$this->c->texto(612-40-PdfLienzo::ancho($num,false,7),768,[[$num,false]],7,self::GRIS);
 }
 private function cabe(float $alto):void{if($this->y+$alto>self::ABAJO)$this->nueva();}
 /* ---------- Bloques ---------- */
 private function bloque(array $b,array $v):void{
  switch($b[0]){
   case 'p':$this->parrafo(self::runs($b[1]));$this->y+=7;break;
   case 'titulo':$this->y+=6;$n=$this->parrafo([[$b[1],true]],0,true,11);$this->y+=8;break;
   case 'sub':$this->y+=8;$this->cabe(self::INTER*4);$this->parrafo([[$b[1],true]],0,true);$this->y+=6;break;
   case 'pagina':$this->nueva();break;
   case 'numero':$t='CONTRATO N° '.(($v['numero']??'')!==''?$v['numero']:'________');$this->c->texto(self::L+self::ANCHO-PdfLienzo::ancho($t,true,10.4),$this->y+10,[[$t,true]],10.4);$this->y+=24;break;
   case 'plan':
    foreach(['familiar'=>'Plan Familiar','individual'=>'Plan Individual'] as $k=>$t){$this->c->texto(self::L,$this->y+11,[[$t,true]],10.4);$bx=self::L+92;$this->c->rect($bx,$this->y,15,15,null,self::TINTA,0.9);
     if(($v['plan']??'')===$k){$this->c->linea($bx+3,$this->y+3,$bx+12,$this->y+12,self::TINTA,1.4);$this->c->linea($bx+12,$this->y+3,$bx+3,$this->y+12,self::TINTA,1.4);}$this->y+=21;}
    $this->y+=6;break;
   case 'partes':
    $filas=[['Titular:',$v['titular_nombre']??'',$v['titular_cedula']??'']];foreach(($v['afiliados']??[]) as $i=>$a)$filas[]=['Afiliado '.($i+1).':',$a['nombre']??'',$a['cedula']??''];
    foreach($filas as [$r,$n,$ci]){$this->cabe(self::INTER);$this->c->texto(self::L,$this->y+self::TAM,[[$r,true]],self::TAM);
     $this->c->texto(self::L+64,$this->y+self::TAM,[[(string)$n,false]],self::TAM);$this->c->linea(self::L+62,$this->y+self::TAM+2.5,self::L+330,$this->y+self::TAM+2.5,[90,90,90],0.5);
     $this->c->texto(self::L+342,$this->y+self::TAM,[['C.I.',true]],self::TAM);$this->c->texto(self::L+366,$this->y+self::TAM,[[(string)$ci,false]],self::TAM);$this->c->linea(self::L+364,$this->y+self::TAM+2.5,self::L+self::ANCHO,$this->y+self::TAM+2.5,[90,90,90],0.5);
     $this->y+=self::INTER+2;}
    $this->y+=2;break;
   case 'falta':
    $t='Falta el texto de la página 2 del contrato original (después de la cláusula 2.f). Completar en la plantilla antes de usar este contrato.';
    $this->cabe(40);$this->c->rect(self::L,$this->y,self::ANCHO,34,[253,236,234],self::ROJO,0.8);$yy=$this->y;$this->y+=7;$this->parrafo([[$t,true]],8,false,9.4,12,self::L+8,self::ANCHO-16,false,self::ROJO);$this->y=$yy+34+9;break;
   case 'lugar':$this->cabe(self::INTER);$this->parrafo([['San Joaquín de Turmero, '.($v['fecha_dia']??'____').' de '.($v['fecha_mes']??'__________').' del '.($v['fecha_anio']??'______').'.',false]]);$this->y+=10;break;
   case 'firmas':$this->firmas();break;
  }
 }
 private function firmas():void{
  $h=70;$this->cabe($h+50);$w=190;$x1=self::L;$x2=self::L+self::ANCHO-$w;$base=$this->y+$h;
  if($this->firma){[$iw,$ih]=$this->medFirma;$s=min(($w-10)/$iw,($h-6)/$ih);$fw=$iw*$s;$fh=$ih*$s;$this->c->imagen($this->firma,$x2+($w-$fw)/2,$base-$fh-2,$fw,$fh);}
  foreach([[$x1,'Por IESO'],[$x2,'Por el afiliado']] as [$x,$t]){$this->c->linea($x,$base,$x+$w,$base,self::TINTA,0.8);$this->c->texto($x+($w-PdfLienzo::ancho($t,true,10.4))/2,$base+15,[[$t,true]],10.4);}
  if($this->firmadoEl!==''){$this->y=$base+26;$this->parrafo([[$this->firmadoEl,false]],0,true,7.4,9.6,$x2-20,$w+20,false,[51,51,51]);}
  $this->y=$base+48;
 }
 private static function palabras(array $runs):array{
  $w=[];$cur=[];foreach($runs as [$t,$n])foreach(preg_split('/(\s+)/u',$t,-1,PREG_SPLIT_DELIM_CAPTURE|PREG_SPLIT_NO_EMPTY) as $p){if(trim($p)===''){if($cur){$w[]=$cur;$cur=[];}}else $cur[]=[$p,$n];}
  if($cur)$w[]=$cur;return $w;
 }
 private static function anchoPal(array $p,float $tam):float{$s=0;foreach($p as [$t,$n])$s+=PdfLienzo::ancho($t,$n,$tam);return $s;}
 /** Párrafo justificado (o centrado) con negritas. */
 private function parrafo(array $runs,float $sangria=0,bool $centro=false,float $tam=self::TAM,float $inter=self::INTER,?float $x0=null,?float $ancho=null,bool $paginar=true,array $color=self::TINTA):int{
  $x0??=self::L+$sangria;$ancho??=self::ANCHO-$sangria;$esp=PdfLienzo::ancho(' ',false,$tam);
  $lineas=[];$lin=[];$w=0;
  foreach(self::palabras($runs) as $p){$pw=self::anchoPal($p,$tam);if($lin&&$w+$esp+$pw>$ancho){$lineas[]=[$lin,true];$lin=[];$w=0;}$w+=($lin?$esp:0)+$pw;$lin[]=$p;}
  if($lin)$lineas[]=[$lin,false];
  foreach($lineas as [$l,$just]){
   if($paginar)$this->cabe($inter);
   $nat=0;foreach($l as $i=>$p)$nat+=self::anchoPal($p,$tam)+($i?$esp:0);
   $extra=$just&&!$centro&&count($l)>1?($ancho-$nat)/(count($l)-1):0;
   $tr=[];foreach($l as $i=>$p)foreach($p as $j=>[$t,$n])$tr[]=[($i&&!$j?' ':'').$t,$n];
   $this->c->texto($centro?$x0+($ancho-$nat)/2:$x0,$this->y+$tam,$tr,$tam,$color,$extra);$this->y+=$inter;
  }
  return count($lineas);
 }
}
