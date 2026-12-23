<?php
/* © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt. */
declare(strict_types=1);
namespace Agora\Security;
use Agora\Core\{DB,Http};
use Agora\Fiscal\Base\HttpClient;

/**
 * Agora New App 2.47.0 · Entrar con Google (tomado de la versión 2.51.0 del colega; sin Apple ni llave de acceso, decisión del usuario).
 *
 * - SOLO para personas que ya tienen usuario en Ágora: no se crean cuentas nuevas.
 * - El navegador entrega el «id_token» firmado por Google. Aquí se comprueba la firma (llaves públicas de Google, RS256),
 *   el emisor, la audiencia (el ID de cliente guardado en Agencia o en config.php), la vigencia y que el correo esté verificado.
 * - Después va igual que la clave: código por correo si toca (Auth::pasoCodigo) y sesión (Auth::abrirSesion).
 * - opciones() es público: solo dice si Google está activo y con qué client ID (no es un secreto).
 */
final class Acceso {
 private const JWKS='https://www.googleapis.com/oauth2/v3/certs';
 private const ISS=['https://accounts.google.com','accounts.google.com'];
 public function __construct(private DB $db,private Auth $a,private array $config){}

 /** 2.50.12 · El ID se guarda desde Agencia → Centro de mando → Google; el de config.php vale mientras no haya uno ahí. */
 private function clienteId():string{$g=\Agora\Services\GoogleCuenta::app($this->db,$this->config);return $g['entrada']?$g['id']:'';}

 public function opciones():array{return ['google'=>$this->clienteId()?:null];}

 public function google(array $b):array{
  $this->a->rate('google-ip:'.Auth::ipCliente(),40,900);
  $aud=$this->clienteId();if($aud==='')Http::fail('El acceso con Google todavía no está activo. Entra con tu correo y clave.',409); // 2.48.0: 409 y no 501 (un 5xx es un error nuestro, no una opción apagada)
  $tok=$b['token']??'';if(!is_string($tok)||strlen($tok)>8192||substr_count($tok,'.')!==2)Http::fail('La respuesta de Google no es válida.',401);
  $c=$this->verificar($tok,$aud);
  $correo=strtolower(trim((string)($c['email']??'')));$ok=$c['email_verified']??false;
  if($correo===''||!($ok===true||$ok==='true'))Http::fail('Tu cuenta de Google no comparte un correo verificado. Entra con tu correo y clave.',401);
  $this->a->rate('login-email:'.$correo,15,900);
  $u=$this->db->one('SELECT * FROM agora_users WHERE email=?',[$correo]);
  if(!$u||!($u['active']??false)||($u['password_hash']??'')==='!invitacion'){$this->a->registroAcceso('invalido','google',null,$correo);Http::fail('Ese correo no tiene acceso a Ágora. Pide a quien administra tu empresa que te invite con ese mismo correo.',401);}
  $this->a->registroAcceso('correcto','google',$u);
  $rec=($b['recordar']??false)===true;
  return $this->a->pasoCodigo($u,$rec)??$this->a->abrirSesion($u,$rec,false);
 }

 /** Comprueba un JWT RS256 de Google. @return array<string,mixed> */
 private function verificar(string $jwt,string $aud):array{
  [$h64,$c64,$s64]=explode('.',$jwt);
  $h=json_decode(self::b64($h64),true);$c=json_decode(self::b64($c64),true);$sig=self::b64($s64);
  $mal='La respuesta de Google no es válida. Vuelve a intentarlo.';
  if(!is_array($h)||!is_array($c)||($h['alg']??'')!=='RS256'||!is_string($h['kid']??null))Http::fail($mal,401);
  $k=$this->llave($h['kid']);if(!$k)Http::fail($mal,401);
  if(openssl_verify($h64.'.'.$c64,$sig,$k,OPENSSL_ALGO_SHA256)!==1)Http::fail($mal,401);
  if(!in_array($c['iss']??'',self::ISS,true))Http::fail($mal,401);
  $a=$c['aud']??null;if(!(is_string($a)&&hash_equals($aud,$a))&&!(is_array($a)&&in_array($aud,$a,true)))Http::fail($mal,401);
  $now=time();if((int)($c['exp']??0)<$now-60||(int)($c['iat']??0)>$now+300)Http::fail('El acceso venció. Vuelve a intentarlo.',401);
  return $c;
 }
 private static function b64(string $s):string{$r=base64_decode(strtr($s,'-_','+/').str_repeat('=',(4-strlen($s)%4)%4),true);return $r===false?'':$r;}

 /** Llave pública (PEM) por kid. Se guardan 6 horas en storage; un kid nuevo se vuelve a pedir, como mucho una vez cada 5 minutos. */
 private function llave(string $kid):?string{
  $dir=dirname(__DIR__,3).'/storage/cache-vivo';@mkdir($dir,0770,true);$f=$dir.'/jwks-google.json';
  $d=is_readable($f)?json_decode((string)file_get_contents($f),true):null;$d=is_array($d)?$d:null;
  $buscar=function(?array $d)use($kid){foreach(($d['keys']??[]) as $k)if(($k['kid']??'')===$kid&&($k['kty']??'')==='RSA')return $k;return null;};
  $k=$d&&(int)($d['t']??0)>time()-21600?$buscar($d):null;
  if(!$k&&!($d&&(int)($d['t']??0)>time()-300)){
   $prueba=is_string($this->config['google_jwks']??null)&&getenv('APP_ENV')==='development'?$this->config['google_jwks']:''; // solo pruebas locales (http)
   $r=$prueba!==''?['status'=>200,'json'=>json_decode((string)@file_get_contents($prueba,false,stream_context_create(['http'=>['timeout'=>5]])),true)]:HttpClient::json('GET',self::JWKS,null,[],8);
   if($r['status']===200&&is_array($r['json']['keys']??null)){$d=['t'=>time(),'keys'=>$r['json']['keys']];@file_put_contents($f,json_encode($d),LOCK_EX);$k=$buscar($d);}
  }
  return $k?self::pemRsa(self::b64((string)$k['n']),self::b64((string)$k['e'])):null;
 }
 private static function der(int $tag,string $v):string{$n=strlen($v);$l=$n<128?chr($n):($n<256?"\x81".chr($n):"\x82".pack('n',$n));return chr($tag).$l.$v;}
 private static function entero(string $x):string{$x=ltrim($x,"\x00");if($x===''||ord($x[0])>127)$x="\x00".$x;return self::der(0x02,$x);}
 public static function pemRsa(string $n,string $e):?string{
  if($n===''||$e==='')return null;
  $rsa=self::der(0x30,self::entero($n).self::entero($e));
  $alg=self::der(0x30,"\x06\x09\x2a\x86\x48\x86\xf7\x0d\x01\x01\x01\x05\x00");
  $spki=self::der(0x30,$alg.self::der(0x03,"\x00".$rsa));
  return "-----BEGIN PUBLIC KEY-----\n".chunk_split(base64_encode($spki),64,"\n")."-----END PUBLIC KEY-----\n";
 }
}
