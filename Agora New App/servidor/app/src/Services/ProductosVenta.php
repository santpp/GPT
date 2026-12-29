<?php
/* © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt. */
declare(strict_types=1);
namespace Agora\Services;
use Agora\Controllers\Migracion;
use Agora\Core\{DB,Http};
use Agora\Security\Auth;

/**
 * 2.49.18 · El producto de una venta es siempre uno de los creados en Productos y servicios (pedido del usuario).
 * Las ventas que traen un nombre escrito (cargas de Excel, ventas viejas) se unen aquí con su producto. Unir cambia solo el
 * producto de la venta: el monto, el cobro y el plan de pagos quedan como estaban.
 */
final class ProductosVenta {
 public static function catalogo(DB $db,int $t):array{$c=$db->setting($t,'catalogo.productos',[]);return ['rubros'=>(array)($c['rubros']??[]),'productos'=>(array)($c['productos']??[])];}
 /** El producto creado de una venta: por su identificador o, si no lo tiene, por el mismo nombre. */
 public static function de(string $id,string $nombre,array $cat):?array{
  if($id!=='')foreach($cat['productos'] as $p)if(($p['id']??'')===$id)return $p;
  $n=Migracion::norm($nombre);if($n!=='')foreach($cat['productos'] as $p)if(Migracion::norm((string)($p['nombre']??''))===$n)return $p;
  return null;
 }
 /** A cuál se parece: el mismo nombre o, si es el único, el que lleva los mismos números («INTERNET 300 Mbps» → «Plan 300 megas»). Solo se sugiere. */
 public static function sugerir(string $nombre,array $cat):string{
  if($p=self::de('',$nombre,$cat))return (string)$p['id'];
  $n=UnirProductos::firma($nombre);if($n===['',''])return '';$act=array_filter($cat['productos'],fn($p)=>($p['activo']??true)!==false);
  $c=array_values(array_filter($act,fn($p)=>UnirProductos::firma((string)($p['nombre']??''))===$n));if($c||$n[0]==='')return count($c)===1?(string)$c[0]['id']:'';
  $c=array_values(array_filter($act,fn($p)=>UnirProductos::firma((string)($p['nombre']??''))[0]===$n[0]));
  return count($c)===1?(string)$c[0]['id']:'';
 }
 public static function unir(array $v,array $p,array $cat):array{
  $r='';foreach($cat['rubros'] as $x)if(($x['id']??'')===($p['rubroId']??''))$r=(string)$x['nombre'];
  return ['productoId'=>(string)$p['id'],'producto'=>(string)$p['nombre'],'codigo'=>(string)($p['codigo']??''),'rubro'=>$r]+$v;
 }
 /** Nombre para filtrar: el del producto creado. Sin productos creados no hay lista con la que comparar. */
 public static function enLista(array $v,array $cat):array{
  if(!$cat['productos'])return $v;
  $p=self::de((string)($v['productoId']??''),(string)($v['producto']??''),$cat);
  $v['productoLista']=$p?(string)$p['nombre']:(trim((string)($v['producto']??''))!==''?'Fuera de la lista':'');return $v;
 }
 /** Para elegir en pantalla. */
 public static function opciones(array $cat):array{return array_values(array_map(fn($p)=>['id'=>(string)$p['id'],'nombre'=>$p['nombre'].(($p['activo']??true)===false?' (pausado)':'')],$cat['productos']));}

 /** GET: nombres escritos en ventas que no son de ningún producto. POST {uniones:[{nombre,productoId}]}: los une. */
 public static function route(DB $db,Auth $auth,string $m,array $b):array{
  if($auth->assignedOnly())Http::fail('Solo quien ve todas las ventas puede unir sus productos.',403);
  $t=(int)$auth->tenant;$cat=self::catalogo($db,$t);
  $sueltas=function(bool $bloquear=false)use($db,$t,$cat):array{
   $o=[];foreach($db->all("SELECT uid,data,label,status,period FROM agora_records WHERE tenant_id=? AND kind='venta' ORDER BY seq".($bloquear?' FOR UPDATE':''),[$t]) as $r){
    $v=json_decode((string)$r['data'],true);if(!is_array($v))continue;$n=trim((string)($v['producto']??''));
    if($n!==''&&!self::de((string)($v['productoId']??''),$n,$cat))$o[Migracion::norm($n)?:$n][]=[$r,$v,$n];}
   return $o;};
  if($m==='GET'){$f=[];foreach($sueltas() as $l)$f[]=['nombre'=>$l[0][2],'ventas'=>count($l),'sugerido'=>self::sugerir($l[0][2],$cat)];usort($f,fn($a,$c)=>$c['ventas']<=>$a['ventas']);return ['fuera'=>$f,'productos'=>self::opciones($cat)];}
  $u=self::elegidos($b['uniones']??null,$cat);if(!$u)Http::fail('Elige al menos un producto.',422);
  return $db->transaction(function()use($db,$auth,$sueltas,$u,$cat){
   $n=0;$rec=new Records($db,$auth);
   foreach($sueltas(true) as $k=>$l){if(!isset($u[$k]))continue;
    foreach($l as [$r,$v]){unset($v['version']);$v=self::unir($v,$u[$k],$cat);$c=is_array($v['cliente']??null)?(string)($v['cliente']['nombre']??''):(string)($v['cliente']??'');
     $rec->save('venta',(string)$r['uid'],$v,mb_substr($c.' · '.$v['producto'],0,190),(string)$r['status'],(string)$r['period']);$n++;}}
   $auth->audit('ventas.productos.unidos','ventas','',['ventas'=>$n,'nombres'=>count($u)]);
   return ['ok'=>true,'ventas'=>$n];
  });
 }
 /** [{nombre,productoId}] → nombre normalizado => producto. */
 public static function elegidos(mixed $l,array $cat):array{
  if($l===null)return [];if(!is_array($l)||!array_is_list($l)||count($l)>500)Http::fail('Lista de productos inválida.',422);
  $o=[];foreach($l as $x){if(!is_array($x))Http::fail('Lista de productos inválida.',422);$n=Http::text($x,'nombre',190);$id=Http::text($x,'productoId',40);
   $p=null;foreach($cat['productos'] as $y)if(($y['id']??'')===$id)$p=$y;if(!$p)Http::fail('Ese producto ya no está en la lista. Vuelve a abrir esta pantalla.',422);$o[Migracion::norm($n)?:$n]=$p;}
  return $o;
 }
}
