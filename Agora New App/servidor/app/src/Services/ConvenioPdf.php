<?php
/* © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt. */
declare(strict_types=1);
namespace Agora\Services;
/**
 * 2.36.0 · Convenio de pago de ASOCIM en PDF, con el diseño del original (encabezado con logo, marca de agua,
 * pie con datos de contacto, cláusulas, cierre y firmas, anexo con el cronograma).
 * El texto sale de recursos/convenio/plantilla.html (la plantilla del motor inicial): se cambia allí, no aquí.
 * Variables: estudiante_nombre, estudiante_cedula, estudiante_telefono, meses, meses_texto, precio_curso, cuota_mensual,
 * inscripcion, mora, mora_palabras, descuento_primera, modalidad, staff_nombre, fecha_dia, fecha_mes, fecha_anio, cronograma[].
 * Firmas: la del cliente (PNG) va en los tres lugares de la plantilla; la de ASOCIM es la firma y el sello del jefe de ventas.
 * 2.39.1 · En el cronograma, la columna «Firma/Sello Admón.» es un solo cuadro por página con el sello de Administración,
 * la firma del Director de Finanzas y su nombre (como en el motor inicial). Los párrafos no dejan una línea sola al cambiar de página.
 */
final class ConvenioPdf {
 private const AZUL=[26,16,112],NARANJA=[232,85,43],GRIS=[242,242,242],TINTA=[17,17,17],BORDE=[34,34,34];
 private const L=44.6,ANCHO=522.8,ARRIBA=136.8,ABAJO=718.0,TAM=10.0,INTER=16.2;
 private const FIRMA_PORTADA_Y=695.0,FIRMA_ANCHO=151.2,FIRMA_ALTO=36.0;
 private PdfLienzo $c;private float $y=0,$limite=self::ABAJO;private array $img=[];private ?string $firma=null;private string $firmadoEl='';
 public static function dir():string{return dirname(__DIR__,2).'/recursos/convenio';}
 /** @param ?string $firmaPng imagen de la firma del cliente; $firmadoEl texto con la fecha de la firma. */
 public static function generar(array $v,?string $firmaPng=null,string $firmadoEl='',?string $logo=null,?array $cert=null):string{$x=new self();return $x->armar($v,$firmaPng,$firmadoEl,$logo,$cert);}
 private function armar(array $v,?string $firmaPng,string $firmadoEl,?string $logo=null,?array $cert=null):string{
  $this->c=new PdfLienzo();$this->firmadoEl=$firmadoEl;
  foreach(['logo','firma-jefe-ventas','sello-jefe-ventas','sello-administracion','firma-director-finanzas'] as $k)$this->img[$k]=$this->c->png((string)file_get_contents(self::dir()."/$k.png"));
  if($logo!==null&&$logo!=='')$this->img['logo']=$this->c->png($logo); // 2.37.0 · el logo de la subcuenta, si tiene
  if($firmaPng!==null&&$firmaPng!==''){[$this->firma,$fw,$fh]=$this->c->png($firmaPng);$this->medFirma=[$fw,$fh];}
  $this->nueva(true);
  foreach($this->bloques($v) as $b)$this->bloque($b,$v);
  $n=$this->c->total();for($i=0;$i<$n;$i++){$this->c->irA($i);$this->pie($i+1,$n);}
  if($cert!==null)CertificadoFirma::dibujar($this->c,$cert); // 2.38.0 · hoja final: certificado de firma
  return $this->c->salida(['Title'=>'Convenio de pago · '.($v['estudiante_nombre']??''),'Author'=>'ASOCIM']);
 }
 /* ---------- Plantilla → bloques ---------- */
 private function bloques(array $v):array{
  $html=(string)file_get_contents(self::dir().'/plantilla.html');
  $html=preg_replace('~\{\{#cronograma\}\}.*?\{\{/cronograma\}\}~s','',$html);
  $html=preg_replace_callback('~\{\{\s*([a-z_]+)\s*\}\}~',fn($m)=>htmlspecialchars((string)($v[$m[1]]??''),ENT_QUOTES,'UTF-8'),$html);
  $dom=new \DOMDocument();libxml_use_internal_errors(true);$dom->loadHTML('<?xml encoding="utf-8">'.$html);libxml_clear_errors();
  $out=[];foreach((new \DOMXPath($dom))->query('//section') as $sec)foreach($sec->childNodes as $n)$this->nodo($n,$out,false);
  // La plantilla HTML partía párrafos entre páginas: el que empieza en minúscula sigue al anterior.
  $j=[];foreach($out as $b){$p=end($j);
   if($b[0]==='p'&&$p&&$p[0]==='p'&&!$p['titulo']&&!$b['titulo']&&is_array($b[1][0]??null)&&preg_match('/^\s*\p{Ll}/u',$b[1][0][0])){$k=array_key_last($j);$j[$k][1][]=[' ',false];array_push($j[$k][1],...$b[1]);continue;}
   $j[]=$b;}
  return $j;
 }
 private static function clase(\DOMNode $n):string{return $n instanceof \DOMElement?' '.$n->getAttribute('class').' ':'';}
 private function nodo(\DOMNode $n,array &$out,bool $lista):void{
  if(!$n instanceof \DOMElement)return;$cl=self::clase($n);$tag=strtolower($n->tagName);
  if($tag==='img'||str_contains($cl,' encabezado ')||str_contains($cl,' pie '))return;
  if($tag==='div'&&str_contains($cl,' lista ')){foreach($n->childNodes as $h)$this->nodo($h,$out,true);return;}
  if($tag==='div'&&str_contains($cl,' firma ')){$out[]=['firma'];return;}
  if($tag==='table'){
   if(str_contains($cl,'cronograma')){$out[]=['cronograma',$this->filas($n)[0]??[]];return;}
   if($n->getElementsByTagName('div')->length){$out[]=['cierre'];return;}
   $out[]=['tabla',$this->filas($n)];return;
  }
  if($tag==='p'){$st=$n->getAttribute('style');$runs=[];$this->runs($n,false,$runs);
   $out[]=['p',$runs,'titulo'=>str_contains($cl,' c '),'centro'=>str_contains($st,'center'),'negrita'=>str_contains($st,'700'),'lista'=>$lista,'resumenPago'=>str_contains($cl,' resumen-pago '),'arriba'=>preg_match('/margin-top:\s*([\d.]+)in/',$st,$m)?(float)$m[1]*72:0];}
 }
 private function runs(\DOMNode $n,bool $neg,array &$runs):void{
  foreach($n->childNodes as $h){
   if($h instanceof \DOMText){$t=preg_replace('/\s+/u',' ',$h->wholeText);if($t!=='')$runs[]=[$t,$neg];}
   elseif($h instanceof \DOMElement){$t=strtolower($h->tagName);if($t==='br')$runs[]='BR';else $this->runs($h,$neg||$t==='b'||$t==='strong',$runs);}
  }
 }
 private function filas(\DOMElement $t):array{$f=[];foreach($t->getElementsByTagName('tr') as $tr){$r=[];foreach($tr->childNodes as $td)if($td instanceof \DOMElement)$r[]=['t'=>trim(preg_replace('/\s+/u',' ',$td->textContent)),'th'=>strtolower($td->tagName)==='th','span'=>max(1,(int)$td->getAttribute('colspan'))];$f[]=$r;}return $f;}
 /* ---------- Página ---------- */
 private function nueva(bool $primera=false):void{
  $this->c->pagina();[$k,$w,$h]=$this->img['logo'];
  $mw=331.2;$mh=$mw*$h/$w;$this->c->imagen($k,306-$mw/2,332.6-$mh/2,$mw,$mh,0.09);
  $lw=111.6;$lh=$lw*$h/$w;$this->c->imagen($k,self::L,39.6+(75.6-$lh)/2,$lw,$lh);
  if($primera){$this->c->texto(self::L+129.6,72,[['ACUERDO PRIVADO DE PRESTACIÓN DE SERVICIOS',true]],12.4);$this->c->texto(self::L+129.6,90,[['EDUCATIVOS (CONVENIO DE PAGO)',true]],12.4);}
  $this->c->linea(self::L,115.2,self::L+self::ANCHO,115.2,self::AZUL,2.2);
  $this->y=self::ARRIBA;
  $this->limite=$primera?self::FIRMA_PORTADA_Y-10:self::ABAJO;
 }
 private function pie(int $i,int $n):void{
  if($i===1)$this->dibujarCajaFirma(self::FIRMA_PORTADA_Y);
  $t1='ACADEMIC & SOCIOCULTURAL INSTITUTE OF MODERN LANGUAGES RIF: J-50207138-5';$t2='Av. Las Delicias, Qta. Nro. 02 urb. La Soledad, Maracay, Estado Aragua';
  foreach([[$t1,744.5],[$t2,753.0]] as [$t,$y])$this->c->texto(306-PdfLienzo::ancho($t,true,6.6)/2,$y,[[$t,true]],6.6,self::AZUL);
  $this->c->rect(0,760.3,612,31.7,self::NARANJA);$this->c->rect(460.8,760.3,151.2,31.7,self::AZUL);
  $this->c->texto(36,779,[['Contacto: +58 4243580404 · www.asocimidiomas.com · @asocim_',false]],7,[255,255,255]);
  $num="$i / $n";$this->c->texto(612-18-PdfLienzo::ancho($num,false,6.5),784,[[$num,false]],6.5,[255,255,255]);
 }
 private function cabe(float $alto):void{if($this->y+$alto>$this->limite)$this->nueva();}
 /* ---------- Bloques ---------- */
 private function bloque(array $b,array $v):void{
  switch($b[0]){
   case 'p':
    $txt=implode('',array_map(fn($r)=>is_array($r)?$r[0]:'',$b[1]));
    if(str_starts_with(trim($txt),'ANEXO')){$this->nueva();}
    if($b['titulo']){$this->y+=12;$this->cabe(self::INTER*4.5);} // 2.39.1 · el título va con al menos 3 líneas de su cláusula
    $this->y+=$b['arriba'];
    $runs=$b['negrita']||$b['titulo']?array_map(fn($r)=>is_array($r)?[$r[0],true]:$r,$b[1]):$b[1];
    if($b['resumenPago']&&($v['observaciones']??'')!==''){$this->resumenConObservaciones($runs,$v['observaciones']);break;}
    $this->parrafo($runs,$b['lista']?14.4:0,$b['centro']);$this->y+=$b['titulo']?1:5.8;break;
   case 'firma':
    $this->y+=8.6;$this->cabe(self::FIRMA_ALTO+8.6);
    $this->dibujarCajaFirma($this->y);$this->y+=self::FIRMA_ALTO+8.6;break;
   case 'tabla':$this->tabla($b[1]);break;
   case 'cierre':$this->cierre($v);break;
   case 'cronograma':$this->cronograma($b[1],$v['cronograma']??[]);break;
  }
 }
 private static function palabras(array $runs):array{
  $w=[];$cur=[];$flush=function()use(&$w,&$cur){if($cur){$w[]=$cur;$cur=[];}};
  foreach($runs as $r){if($r==='BR'){$flush();$w[]='BR';continue;}
   foreach(preg_split('/(\s+)/u',$r[0],-1,PREG_SPLIT_DELIM_CAPTURE|PREG_SPLIT_NO_EMPTY) as $p){if(trim($p)==='')$flush();else $cur[]=[$p,$r[1]];}}
  $flush();return $w;
 }
 private static function anchoPal(array $p,float $tam):float{$s=0;foreach($p as [$t,$n])$s+=PdfLienzo::ancho($t,$n,$tam);return $s;}
 /** Párrafo justificado (o centrado) con negritas y saltos de línea. */
 private function parrafo(array $runs,float $sangria=0,bool $centro=false,float $tam=self::TAM,float $inter=self::INTER,?float $x0=null,?float $ancho=null,bool $paginar=true):int{
  $x0??=self::L+$sangria;$ancho??=self::ANCHO-$sangria;$esp=PdfLienzo::ancho(' ',false,$tam);
  $lineas=[];$lin=[];$w=0;
  foreach(self::palabras($runs) as $p){
   if($p==='BR'){$lineas[]=[$lin,false];$lin=[];$w=0;continue;}
   $pw=self::anchoPal($p,$tam);
   if($lin&&$w+$esp+$pw>$ancho){$lineas[]=[$lin,true];$lin=[];$w=0;}
   $w+=($lin?$esp:0)+$pw;$lin[]=$p;
  }
  if($lin)$lineas[]=[$lin,false];
  // 2.39.1 · Sin líneas sueltas: si el párrafo no cabe entero, al menos dos líneas a cada lado del salto (o entero en la página nueva).
  $corte=-1;$n=count($lineas);
  if($paginar){$caben=(int)floor(($this->limite-$this->y)/$inter+1e-6);
   if($caben<$n&&$caben>0){if($caben<2||$n<=3)$corte=0;elseif($n-$caben<2)$corte=$n-2;}}
  foreach($lineas as $i=>[$l,$just]){
   if($i===$corte)$this->nueva();elseif($paginar)$this->cabe($inter);
   $nat=0;foreach($l as $i=>$p)$nat+=self::anchoPal($p,$tam)+($i?$esp:0);
   $extra=$just&&!$centro&&count($l)>1?($ancho-$nat)/(count($l)-1):0;
   $tr=[];foreach($l as $i=>$p)foreach($p as $j=>[$t,$n])$tr[]=[($i&&!$j?' ':'').$t,$n];
   $x=$centro?$x0+($ancho-$nat)/2:$x0;
   if($tr)$this->c->texto($x,$this->y+$tam,$tr,$tam,self::TINTA,$extra);
   $this->y+=$inter;
  }
  return count($lineas);
 }
 private function resumenConObservaciones(array $pago,string $texto):void{
  $w=300;$x=self::L+self::ANCHO-$w;$tam=9.4;$inter=13;$margen=9;$cabecera=23;
  $ancho=$w-2*$margen;$lineas=[];
  foreach(preg_split('/\R/u',$texto) as $parrafo){
   foreach($this->medirLineas($parrafo,false,$tam,$ancho) as $linea){
    $parte='';
    foreach(mb_str_split($linea) as $letra){
     if(PdfLienzo::ancho($parte.$letra,false,$tam)>$ancho){$lineas[]=$parte;$parte='';}
     $parte.=$letra;
    }
    $lineas[]=$parte;
   }
  }
  $maximo=(int)floor((self::ABAJO-self::ARRIBA-$cabecera-$margen)/$inter);
  foreach(array_chunk($lineas,$maximo) as $i=>$grupo){
   $alto=$cabecera+count($grupo)*$inter+$margen;
   $this->cabe(max($alto,3*self::INTER));
   $y=$this->y;$finPago=$y;
   if($i===0){
    $this->parrafo($pago,0,false,self::TAM,self::INTER,self::L,$x-self::L-12,false);
    $finPago=$this->y;
   }
   $this->c->rect($x,$y,$w,$alto,null,[187,187,187]);
   $this->c->texto($x+$margen,$y+15,[['OBSERVACIONES',true]],$tam);
   foreach($grupo as $j=>$linea)$this->c->texto($x+$margen,$y+$cabecera+$tam+$j*$inter,[[$linea,false]],$tam);
   $this->y=max($finPago,$y+$alto)+5.8;
  }
 }
 private function dibujarCajaFirma(float $y):void{
  $w=self::FIRMA_ANCHO;$h=self::FIRMA_ALTO;$x=self::L+self::ANCHO-$w;
  $this->c->rect($x,$y,$w,$h,[255,255,255],[187,187,187],0.75);
  $this->dibujarFirma($x,$y,$w,$h);
  $this->c->texto($x+$w-4-PdfLienzo::ancho('Firma',false,7),$y+$h-4,[['Firma',false]],7,[153,153,153]);
 }
 private array $medFirma=[];
 private function dibujarFirma(float $x,float $y,float $w,float $h):void{
  if(!$this->firma)return;
  [$iw,$ih]=$this->medFirma?:[1,1];$s=min(($w-8)/$iw,($h-6)/$ih);$fw=$iw*$s;$fh=$ih*$s;
  $this->c->imagen($this->firma,$x+($w-$fw)/2,$y+($h-$fh)/2,$fw,$fh);
 }
 private function tabla(array $filas,float $tam=8.4):void{
  $cols=5;$anchos=[0.17,0.25,0.16,0.24,0.18];
  foreach($filas as $fila){
   $celdas=[];$x=self::L;$i=0;$alto=0;
   foreach($fila as $c){$w=0;for($k=0;$k<$c['span'];$k++)$w+=self::ANCHO*($anchos[$i+$k]??0.2);$i+=$c['span'];
    $lin=$this->medirLineas($c['t'],$c['th'],$tam,$w-10);$celdas[]=[$x,$w,$c,$lin];$alto=max($alto,count($lin)*($tam+2.4)+10);$x+=$w;}
   $this->cabe($alto);
   foreach($celdas as [$x,$w,$c,$lin]){$this->c->rect($x,$this->y,$w,$alto,$c['th']?self::GRIS:null,self::BORDE,0.75);
    $yy=$this->y+($alto-count($lin)*($tam+2.4))/2+$tam;foreach($lin as $l){$this->c->texto($x+($w-PdfLienzo::ancho($l,$c['th'],$tam))/2,$yy,[[$l,$c['th']]],$tam);$yy+=$tam+2.4;}}
   $this->y+=$alto;
  }
  $this->y+=8;
 }
 private function medirLineas(string $t,bool $neg,float $tam,float $ancho):array{
  $out=[];$l='';foreach(preg_split('/\s+/u',trim($t)) as $p){$c=$l===''?$p:"$l $p";if($l!==''&&PdfLienzo::ancho($c,$neg,$tam)>$ancho){$out[]=$l;$l=$p;}else $l=$c;}
  if($l!=='')$out[]=$l;return $out?:[''];
 }
 private function cierre(array $v):void{
  $h1=20;$h2=124;$this->cabe($h1+$h2+10);$w=self::ANCHO/2;$x2=self::L+$w;
  foreach([[self::L,'ESTUDIANTE/REPRESENTANTE'],[$x2,'POR ASOCIM C.A']] as [$x,$t]){$this->c->rect($x,$this->y,$w,$h1,self::GRIS,self::BORDE);$this->c->texto($x+($w-PdfLienzo::ancho($t,true,9))/2,$this->y+13.5,[[$t,true]],9);}
  $y=$this->y+$h1;$this->c->rect(self::L,$y,$w,$h2,null,self::BORDE);$this->c->rect($x2,$y,$w,$h2,null,self::BORDE);
  $this->c->texto(self::L+8,$y+16,[[(string)($v['estudiante_nombre']??''),true]],9.2);
  $this->c->texto(self::L+8,$y+29,[[trim(($v['estudiante_cedula']??'').'   '.($v['estudiante_telefono']??'')),false]],9.2);
  $bx=self::L+8;$bw=$w-16;$by=$y+38;$bh=46;$this->c->rect($bx,$by,$bw,$bh,[255,255,255],[187,187,187]);$this->dibujarFirma($bx,$by,$bw,$bh);
  $this->c->texto($bx+$bw-4-PdfLienzo::ancho('Firma',false,7),$by+$bh-4,[['Firma',false]],7,[153,153,153]);
  if($this->firmadoEl!=='')$this->c->texto($bx,$by+$bh+11,[[$this->firmadoEl,false]],7.4,[51,51,51]);
  $this->c->texto($x2+8,$y+16,[[(string)($v['staff_nombre']??''),true]],9.2);
  $this->c->texto($x2+8,$y+29,[['Firma y Sello Dir. Ventas',false]],9.2);
  [$kf,$fw,$fh]=$this->img['firma-jefe-ventas'];[$ks,$sw,$sh]=$this->img['sello-jefe-ventas'];
  $alto=78;$this->c->imagen($ks,$x2+$w-12-$alto*$sw/$sh,$y+38,$alto*$sw/$sh,$alto);$a2=70;$this->c->imagen($kf,$x2+22,$y+44,$a2*$fw/$fh,$a2);
  $this->y=$y+$h2+10;
 }
 private function cronograma(array $cab,array $filas):void{
  $anchos=[0.10,0.24,0.14,0.28,0.24];$tam=9.4;$this->y+=10;
  $enc=function()use($cab,$anchos,$tam){$x=self::L;$lins=[];$alto=0;foreach($cab as $i=>$c){$w=self::ANCHO*$anchos[$i];$l=$this->medirLineas($c['t'],true,$tam,$w-10);$lins[]=[$x,$w,$l];$alto=max($alto,count($l)*($tam+2.4)+10);$x+=$w;}
   foreach($lins as [$x,$w,$l]){$this->c->rect($x,$this->y,$w,$alto,self::GRIS,self::BORDE);$yy=$this->y+($alto-count($l)*($tam+2.4))/2+$tam;foreach($l as $t){$this->c->texto($x+($w-PdfLienzo::ancho($t,true,$tam))/2,$yy,[[$t,true]],$tam);$yy+=$tam+2.4;}}
   $this->y+=$alto;};
  $xa=self::L+self::ANCHO*(1-$anchos[4]);$wa=self::ANCHO*$anchos[4];
  $hf=$filas?max(22,160/count($filas)):22; // 2.39.1 · con pocos meses, filas más altas para que quepan sello, firma y nombre
  $this->cabe(min(60+$hf*count($filas),self::ABAJO-self::ARRIBA));$enc();$ini=$this->y;
  foreach($filas as $f){
   if($this->y+$hf>$this->limite){$this->admon($xa,$wa,$ini,$this->y);$this->nueva();$enc();$ini=$this->y;}
   $x=self::L;foreach([[$f['n'],false],[$f['mes'],false],[$f['anio'],false],[$f['modalidad_mes'],true]] as $i=>[$t,$n]){$w=self::ANCHO*$anchos[$i];$this->c->rect($x,$this->y,$w,$hf,null,self::BORDE);$t=(string)$t;$this->c->texto($x+($w-PdfLienzo::ancho($t,$n,$tam))/2,$this->y+$hf/2+3.6,[[$t,$n]],$tam);$x+=$w;}
   $this->y+=$hf;
  }
  if($this->y>$ini)$this->admon($xa,$wa,$ini,$this->y);
 }
 /** 2.39.1 · Un solo cuadro «Firma/Sello Admón.» del alto de las filas de esta página: sello, firma y nombre, centrados. */
 private const ADMON=['MSc. Carlos E. Morgado Ramírez','Director de Finanzas y Administración ASOCIM'];
 private function admon(float $x,float $w,float $y0,float $y1):void{
  $this->c->rect($x,$y0,$w,$y1-$y0,null,self::BORDE);
  [$ks,$sw,$sh]=$this->img['sello-administracion'];[$kf,$fw,$fh]=$this->img['firma-director-finanzas'];
  $tam=7;$lin=[];foreach(self::ADMON as $i=>$t)foreach($this->medirLineas($t,$i===0,$tam,$w-8) as $l)$lin[]=[$l,$i===0];
  $hs=64;$hf=50;$ht=count($lin)*($tam+2)+4;$total=$hs+$hf+$ht;$k=min(1,($y1-$y0-12)/$total);
  $yy=$y0+($y1-$y0-$total*$k)/2;$cx=$x+$w/2;
  $a=$hs*$k;$this->c->imagen($ks,$cx-$a*$sw/$sh/2,$yy,$a*$sw/$sh,$a);$yy+=$a;
  $a=$hf*$k;$this->c->imagen($kf,$cx-$a*$fw/$fh/2,$yy,$a*$fw/$fh,$a);$yy+=$a+4*$k;
  $t=$tam*max(0.75,$k);foreach($lin as [$l,$neg]){$yy+=$t;$this->c->texto($cx-PdfLienzo::ancho($l,$neg,$t)/2,$yy,[[$l,$neg]],$t);$yy+=2*$k;}
 }
}
