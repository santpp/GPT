<?php
/* © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt. */
declare(strict_types=1);
namespace Agora\Services;
use Agora\Controllers\Migracion;
use Agora\Core\{DB,Http};
use Agora\Security\Auth;

/**
 * 2.50.25 · «Unir productos duplicados» (pedido del usuario): solo StreamingNet y solo desde Agencia.
 * Se dispara con un botón y trabaja solo. Une lo seguro: nombres de ventas que son un producto creado escrito de otra forma
 * y productos creados dos veces. Lo dudoso no se toca: se devuelve para que lo decida una persona. Cada pasada se puede deshacer.
 * Nunca cambia el monto, el cobro ni el plan de pagos de una venta.
 */
final class UnirProductos {
 private const COPIAS='productos.uniones',GUARDAR=5;
 /** Palabras que no distinguen un producto de otro. «Fibra», «hogar» o «empresa» sí distinguen. */
 private const RELLENO=['internet','plan','planes','servicio','de','del','el','la','con','y','velocidad','mb','mbs','mbps','mbp','mega','megas','megabit','megabits','m'];
 private int $t;private array $cat;private array $ventas=[];
 public function __construct(private DB $db,private Auth $auth,private Records $records){$this->t=(int)$auth->tenant;}

 public function route(array $b):array{
  if(FormatosVenta::id($this->db,$this->t)!=='streamingnet')Http::fail('Esta función es solo para la subcuenta de StreamingNet.',403);
  $modo=$b['modo']??'';if(!in_array($modo,['unir','elegidas','deshacer'],true))Http::fail('Modo inválido.');
  return $this->db->transaction(function()use($modo,$b){
   // La lista se bloquea: nadie la cambia mientras se une.
   $this->db->one('SELECT setting_key FROM agora_settings WHERE tenant_id=? AND setting_key=?'.($this->db->driver==='sqlite'?'':' FOR UPDATE'),[$this->t,'catalogo.productos']);
   $this->cat=$this->db->setting($this->t,'catalogo.productos',[]);$this->cat['rubros']??=[];$this->cat['productos']??=[];$this->leerVentas();
   if($modo==='deshacer')$hecho=$this->deshacer();
   else{[$nombres,$pares]=$modo==='unir'?$this->seguros():$this->elegidos($b);$hecho=$this->unir($nombres,$pares);}
   return $hecho+$this->dudas()+['deshacer'=>(bool)$this->db->setting($this->t,self::COPIAS,[])];
  });
 }

 /* ---------- Parecido ---------- */
 /** Firma de un nombre: sus números (1 giga = 1000) y las palabras que distinguen. */
 public static function firma(string $s):array{
  $s=mb_strtolower(strtr($s,['Á'=>'a','É'=>'e','Í'=>'i','Ó'=>'o','Ú'=>'u','á'=>'a','é'=>'e','í'=>'i','ó'=>'o','ú'=>'u','ü'=>'u','Ü'=>'u','Ñ'=>'ñ']));
  $s=preg_replace_callback('/(\d+)\s*(?:gbps|gigas?|gb|g)\b/u',fn($m)=>((int)$m[1]*1000).' ',$s)??$s;
  preg_match_all('/\d+|\p{L}+/u',$s,$m);$num=$pal=[];
  foreach($m[0] as $x){if(ctype_digit($x))$num[]=ltrim($x,'0')?:'0';elseif(!in_array($x,self::RELLENO,true))$pal[]=$x;}
  sort($num);sort($pal);return [implode('-',$num),implode(' ',array_unique($pal))];
 }
 private static function mismo(string $a,string $b):bool{
  if(Migracion::norm($a)===Migracion::norm($b))return true;$x=self::firma($a);return $x===self::firma($b)&&$x!==['',''];
 }
 private static function activo(array $p):bool{return ($p['activo']??true)!==false;}
 private function producto(string $id):?array{foreach($this->cat['productos'] as $p)if(($p['id']??'')===$id)return $p;return null;}
 private function leerVentas():void{
  foreach($this->db->all("SELECT uid,data,label,status,period FROM agora_records WHERE tenant_id=? AND kind='venta' ORDER BY seq".($this->db->driver==='sqlite'?'':' FOR UPDATE'),[$this->t]) as $r){$v=json_decode((string)$r['data'],true);if(is_array($v))$this->ventas[(string)$r['uid']]=[$r,$v];}
 }
 /** Nombres escritos en ventas que no son de ningún producto creado: nombre normalizado => [nombre, ventas, montos]. */
 private function sueltos():array{
  $o=[];foreach($this->ventas as [,$v]){$n=trim((string)($v['producto']??''));if($n===''||ProductosVenta::de((string)($v['productoId']??''),$n,$this->cat))continue;
   $k=Migracion::norm($n)?:$n;$o[$k]??=['nombre'=>$n,'ventas'=>0,'montos'=>[]];$o[$k]['ventas']++;$o[$k]['montos'][]=(string)round((float)($v['monto']??0),2);}
  return $o;
 }
 /** [producto, ¿es seguro?] para un nombre suelto. */
 private function para(array $s):array{
  $activos=array_values(array_filter($this->cat['productos'],self::activo(...)));
  $c=array_values(array_filter($activos,fn($p)=>self::mismo((string)$p['nombre'],$s['nombre'])));
  if(count($c)===1)return [$c[0],true];
  if($c)return [null,false]; // dos productos iguales: primero se unen entre ellos
  // Otro nombre, pero la única con esa velocidad: es segura solo si además coincide lo que pagan esos clientes.
  $n=self::firma($s['nombre'])[0];if($n==='')return [null,false];
  $c=array_values(array_filter($activos,fn($p)=>self::firma((string)$p['nombre'])[0]===$n));if(count($c)!==1)return [null,false];
  $precio=(string)round((float)($c[0]['precio']??0),2);return [$c[0],$precio!=='0'&&array_unique($s['montos'])===[$precio]];
 }
 private static function igualCobro(array $a,array $b):bool{foreach(['cobro','moneda','frecuencia','duracion','iva'] as $k)if(($a[$k]??null)!=($b[$k]??null))return false;return round((float)($a['precio']??0),2)===round((float)($b['precio']??0),2)&&self::activo($a)===self::activo($b);}
 private function usos(string $id):int{$p=$this->producto($id);$n=0;foreach($this->ventas as [,$v])if(($v['productoId']??'')===$id||(($v['productoId']??'')===''&&$p&&Migracion::norm((string)($v['producto']??''))===Migracion::norm((string)$p['nombre'])))$n++;return $n;}
 /** Pares [se conserva, sobra] de la lista. Se conserva el que se eligió en más ventas; si empatan, el que tiene código o el primero. */
 private function repetidos(bool $seguros):array{
  $o=[];$l=array_values(array_filter($this->cat['productos'],fn($p)=>($p['stock']??null)===null));$ya=[]; // con existencia no: se perdería la cuenta
  foreach($l as $i=>$a){
   if(isset($ya[$a['id']]))continue;$grupo=[$a];
   foreach(array_slice($l,$i+1) as $x)if(!isset($ya[$x['id']])&&self::mismo((string)$a['nombre'],(string)$x['nombre'])&&($seguros?self::igualCobro($a,$x):!self::igualCobro($a,$x)))$grupo[]=$x;
   if(count($grupo)<2)continue;
   $elegidas=fn($id)=>count(array_filter($this->ventas,fn($x)=>($x[1]['productoId']??'')===$id)); // las elegidas de la lista, no los nombres que trajo la planilla
   $orden=array_keys($grupo);usort($orden,fn($p,$q)=>[$elegidas($grupo[$q]['id']),($grupo[$q]['codigo']??'')!=='',$p]<=>[$elegidas($grupo[$p]['id']),($grupo[$p]['codigo']??'')!=='',$q]);
   $queda=$grupo[$orden[0]];foreach($grupo as $g)if($g['id']!==$queda['id']){$o[]=[$queda['id'],$g['id']];$ya[$g['id']]=1;}
  }
  return $o;
 }

 /* ---------- Qué se une ---------- */
 private function seguros():array{
  $pares=$this->repetidos(true);$fuera=array_column($pares,1);$todo=$this->cat['productos'];
  $this->cat['productos']=array_values(array_filter($todo,fn($p)=>!in_array($p['id'],$fuera,true))); // ya sin repetidos, cada nombre tiene un solo dueño
  $nombres=[];foreach($this->sueltos() as $k=>$s){[$p,$si]=$this->para($s);if($p&&$si)$nombres[$k]=$p['id'];}
  $this->cat['productos']=$todo;return [$nombres,$pares];
 }
 private function elegidos(array $b):array{
  $nombres=array_map(fn($p)=>$p['id'],ProductosVenta::elegidos($b['uniones']??null,$this->cat));
  $l=$b['pares']??[];if(!is_array($l)||!array_is_list($l)||count($l)>200)Http::fail('Lista de productos inválida.',422);
  $pares=[];$sobran=[];foreach($l as $x){if(!is_array($x))Http::fail('Lista de productos inválida.',422);$q=Http::text($x,'queda',40);$s=Http::text($x,'sobra',40);$pq=$this->producto($q);$ps=$this->producto($s);
   if(!$pq||!$ps||$q===$s||!self::mismo((string)$pq['nombre'],(string)$ps['nombre']))Http::fail('La lista de productos cambió. Vuelve a buscar.',409);$pares[]=[$q,$s];$sobran[$s]=1;}
  foreach($pares as [$q])if(isset($sobran[$q]))Http::fail('Un mismo producto no puede quedar y quitarse a la vez.',422);
  foreach($nombres as $id)if(isset($sobran[$id]))Http::fail('Elegiste un producto que también se quita. Une primero los repetidos.',422);
  if(!$nombres&&!$pares)Http::fail('Elige al menos uno.',422);return [$nombres,$pares];
 }

 /* ---------- Unir y deshacer ---------- */
 private function unir(array $nombres,array $pares):array{
  $a=[];$quitados=[];foreach($pares as [$q,$s]){$a[$s]=$q;foreach($this->cat['productos'] as $i=>$p)if($p['id']===$s)$quitados[]=['lugar'=>$i,'producto'=>$p];}
  $copia=[];$cuenta=[];$listaNorm=[];foreach($quitados as $x)$listaNorm[Migracion::norm((string)$x['producto']['nombre'])]??=$a[$x['producto']['id']];
  foreach($this->ventas as $uid=>[$r,$v]){
   $id=(string)($v['productoId']??'');$n=trim((string)($v['producto']??''));$k=Migracion::norm($n)?:$n;$destino=null;
   if($id!==''&&isset($a[$id]))$destino=$a[$id];
   elseif(isset($nombres[$k])&&!ProductosVenta::de($id,$n,$this->cat))$destino=$nombres[$k];
   elseif($id===''&&isset($listaNorm[$k]))$destino=$listaNorm[$k];
   if($destino===null)continue;
   $p=$this->producto($destino);$copia[$uid]=['antes'=>array_intersect_key($v,['productoId'=>1,'producto'=>1,'codigo'=>1,'rubro'=>1]),'nombre'=>(string)$r['label'],'a'=>$destino];
   $nv=ProductosVenta::unir($v,$p,$this->cat);$c=is_array($v['cliente']??null)?(string)($v['cliente']['nombre']??''):(string)($v['cliente']??'');
   $this->guardarVenta($uid,$r,$nv,mb_substr($c.' · '.$p['nombre'],0,190));
   $kk=$n.'|'.$destino;$cuenta[$kk]??=['de'=>$n,'a'=>(string)$p['nombre'],'ventas'=>0];$cuenta[$kk]['ventas']++;
  }
  foreach($quitados as $x){$p=$x['producto'];$q=(string)$this->producto($a[$p['id']])['nombre'];$kk=$p['nombre'].'|'.$a[$p['id']];$cuenta[$kk]??=['de'=>(string)$p['nombre'],'a'=>$q,'ventas'=>0];$cuenta[$kk]['lista']=true;}
  if($quitados)$this->guardarLista(array_values(array_filter($this->cat['productos'],fn($p)=>!isset($a[$p['id']]))));
  if($copia||$quitados){
   $h=(array)$this->db->setting($this->t,self::COPIAS,[]);$h[]=['fecha'=>gmdate('c'),'por'=>$this->auth->user['name']??'','ventas'=>$copia,'productos'=>$quitados];
   $this->db->saveSetting($this->t,self::COPIAS,array_slice($h,-self::GUARDAR));
   $this->auth->audit('ventas.productos.unidos','ventas','',['ventas'=>count($copia),'productos'=>count($quitados)]);
  }
  return ['ok'=>true,'ventas'=>count($copia),'productos'=>count($quitados),'hecho'=>array_values(array_filter($cuenta,fn($x)=>$x['de']!==$x['a']||!empty($x['lista'])))];
 }
 private function deshacer():array{
  $h=(array)$this->db->setting($this->t,self::COPIAS,[]);$u=array_pop($h);if(!$u)Http::fail('No hay nada que deshacer.',409);
  $l=$this->cat['productos'];$ids=array_column($l,'id');$p=0;
  foreach($u['productos'] as $x)if(!in_array($x['producto']['id'],$ids,true)){array_splice($l,min((int)$x['lugar'],count($l)),0,[$x['producto']]);$p++;}
  if($p)$this->guardarLista($l);
  $n=0;foreach($u['ventas'] as $uid=>$x){
   if(!isset($this->ventas[$uid]))continue;[$r,$v]=$this->ventas[$uid];if(($v['productoId']??'')!==$x['a'])continue; // si alguien la cambió después, se respeta
   foreach(['productoId','producto','codigo','rubro'] as $k){if(array_key_exists($k,$x['antes']))$v[$k]=$x['antes'][$k];else unset($v[$k]);}
   $this->guardarVenta((string)$uid,$r,$v,(string)$x['nombre']);$n++;
  }
  $this->db->saveSetting($this->t,self::COPIAS,$h);$this->auth->audit('ventas.productos.separados','ventas','',['ventas'=>$n,'productos'=>$p]);
  return ['ok'=>true,'ventas'=>$n,'productos'=>$p,'deshecho'=>true];
 }
 private function guardarVenta(string $uid,array $r,array $v,string $nombre):void{unset($v['version']);$this->records->save('venta',$uid,$v,$nombre,(string)$r['status'],(string)$r['period']);$this->ventas[$uid]=[['label'=>$nombre]+$r,$v];}
 private function guardarLista(array $l):void{$this->cat['productos']=$l;$this->cat['actualizado']=gmdate('c');$this->db->saveSetting($this->t,'catalogo.productos',$this->cat);}

 /** Lo que debe decidir una persona. */
 private function dudas():array{
  $n=[];foreach($this->sueltos() as $s){[$p]=$this->para($s);$n[]=['nombre'=>$s['nombre'],'ventas'=>$s['ventas'],'sugerido'=>$p['id']??''];}
  usort($n,fn($a,$b)=>$b['ventas']<=>$a['ventas']);
  $ver=function(string $id):array{$p=$this->producto($id);return ['id'=>$id,'nombre'=>$p['nombre'],'precio'=>(float)($p['precio']??0),'moneda'=>$p['moneda']??'USD','activo'=>self::activo($p),'ventas'=>$this->usos($id)];};
  return ['dudas'=>$n,'repetidos'=>array_map(fn($x)=>[$ver($x[0]),$ver($x[1])],$this->repetidos(false)),'lista'=>ProductosVenta::opciones($this->cat)];
 }
}
