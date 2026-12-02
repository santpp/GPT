<?php
/* © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt. */
declare(strict_types=1);
namespace Agora\Security;
use Agora\Core\{DB,Http};

/**
 * Agora New App 2.32.0 · Acceso biométrico (llaves de acceso del equipo, estándar WebAuthn).
 *
 * - El teléfono guarda una llave privada que solo se usa tras reconocer a la persona (huella, rostro o PIN del equipo). Ágora guarda la llave pública:
 *   los datos biométricos nunca salen del equipo y nunca llegan al servidor.
 * - Se activa con la sesión abierta (clave + código si corresponde). Desde ahí, ese equipo entra sin clave ni código:
 *   la llave ya es «algo que tienes» (el teléfono) + «algo que eres» (biometría).
 * - Cada reto es aleatorio, se usa una vez y vence en 5 minutos. Se exige presencia y verificación de la persona (UP y UV),
 *   el origen de Ágora y el contador del equipo (una copia clonada se rechaza).
 * - Cambiar o restablecer la clave sube auth_version: las llaves de antes dejan de servir.
 * - Sin bibliotecas: la llave pública la entrega el navegador en formato estándar (SPKI) y la firma se comprueba con OpenSSL.
 */
final class Biometria {
 private const ALGS=[-7=>'EC',-257=>'RSA']; // ES256 (casi todos los teléfonos) y RS256 (Windows Hello)
 private const MAX_POR_PERSONA=10;
 public function __construct(private DB $db,private Auth $a,private array $config){}

 public static function b64d(string $s):string{if($s===''||!preg_match('/^[A-Za-z0-9_-]+={0,2}$/D',$s))Http::fail('Datos de la llave inválidos.');$r=base64_decode(strtr(rtrim($s,'='),'-_','+/'),true);if($r===false)Http::fail('Datos de la llave inválidos.');return $r;}
 public static function b64e(string $s):string{return rtrim(strtr(base64_encode($s),'+/','-_'),'=');}

 /** El dominio de Ágora (rpId) y su origen: el de la dirección por la que se entró, si es una de las permitidas (app_url o 'dominios');
     si no, app_url. En desarrollo con una IP se usa «localhost» (los navegadores no aceptan IPs). Cada dirección tiene sus propias llaves. */
 private function rp():array{
  $origen=$this->a->origenes()[0];$host=strtolower(preg_replace('/:\d+$/','',(string)($_SERVER['HTTP_HOST']??'')));
  foreach($this->a->origenes() as $o)if($host!==''&&strtolower((string)parse_url($o,PHP_URL_HOST))===$host){$origen=$o;break;}
  $u=parse_url($origen);$h=strtolower((string)($u['host']??''));$scheme=(string)($u['scheme']??'https');$port=isset($u['port'])?':'.$u['port']:'';
  if(filter_var($h,FILTER_VALIDATE_IP))$h='localhost';
  return [$h,$scheme.'://'.$h.$port];
 }
 private function reto(string $uso,?int $userId):string{
  $r=random_bytes(32);
  $this->db->run('DELETE FROM agora_passkey_retos WHERE expires_at<UTC_TIMESTAMP()');
  $this->db->run('INSERT INTO agora_passkey_retos(reto_hash,uso,user_id,expires_at) VALUES(?,?,?,UTC_TIMESTAMP()+INTERVAL 5 MINUTE)',[hash('sha256',$r),$uso,$userId]);
  return self::b64e($r);
 }
 /** Comprueba clientDataJSON (tipo, reto de un solo uso y origen) y devuelve sus bytes. */
 private function cliente(array $b,string $tipo,string $uso,?int $userId):string{
  $raw=self::b64d(Http::text($b,'clientDataJSON',4000));$c=json_decode($raw,true);
  if(!is_array($c)||($c['type']??'')!==$tipo)Http::fail('La respuesta del equipo no es válida.',401);
  $reto=self::b64d((string)($c['challenge']??''));$h=hash('sha256',$reto);
  $row=$this->db->one('SELECT * FROM agora_passkey_retos WHERE reto_hash=? AND uso=? AND expires_at>UTC_TIMESTAMP()',[$h,$uso]);
  $this->db->run('DELETE FROM agora_passkey_retos WHERE reto_hash=?',[$h]);
  if(!$row||($userId!==null&&(int)$row['user_id']!==$userId))Http::fail('El pedido venció. Vuelve a intentarlo.',401);
  if(rtrim((string)($c['origin']??''),'/')!==$this->rp()[1])Http::fail('La llave no es de esta dirección de Ágora.',401);
  return $raw;
 }
 /** authenticatorData: dominio correcto, persona presente (UP) y verificada con huella, rostro o PIN (UV). */
 private function datosEquipo(string $ad):array{
  if(strlen($ad)<37||!hash_equals(hash('sha256',$this->rp()[0],true),substr($ad,0,32)))Http::fail('La llave no es de esta dirección de Ágora.',401);
  $f=ord($ad[32]);if(($f&0x01)===0||($f&0x04)===0)Http::fail('El equipo no confirmó que eres tú.',401);
  return ['flags'=>$f,'contador'=>unpack('N',substr($ad,33,4))[1]];
 }
 private static function pem(string $der):string{return "-----BEGIN PUBLIC KEY-----\n".chunk_split(base64_encode($der),64,"\n")."-----END PUBLIC KEY-----\n";}
 private function userHandle(array $u):string{return self::b64e(substr(hash_hmac('sha256','passkey|'.$u['id'],(string)$this->config['app_key'],true),0,16));}

 /** Opciones para activar el acceso biométrico en este equipo (con sesión). */
 public function opcionesRegistro():array{
  $u=$this->a->requireUser();if($this->a->viewer)Http::fail('Mientras miras como otra persona no se puede activar el acceso biométrico.',403);
  [$rpId]=$this->rp();
  $ya=$this->db->all('SELECT credential_id FROM agora_passkeys WHERE user_id=? AND auth_version=?',[$u['id'],$u['auth_version']]);
  return ['challenge'=>$this->reto('registro',(int)$u['id']),'rp'=>['id'=>$rpId,'name'=>'Ágora'],
   'user'=>['id'=>$this->userHandle($u),'name'=>$u['email'],'displayName'=>$u['name']],
   'pubKeyCredParams'=>[['type'=>'public-key','alg'=>-7],['type'=>'public-key','alg'=>-257]],
   'authenticatorSelection'=>['authenticatorAttachment'=>'platform','residentKey'=>'required','requireResidentKey'=>true,'userVerification'=>'required'],
   'excludeCredentials'=>array_map(fn($r)=>['type'=>'public-key','id'=>$r['credential_id']],$ya),'timeout'=>60000,'attestation'=>'none'];
 }
 /** Guarda la llave pública del equipo. */
 public function registrar(array $b):array{
  $u=$this->a->requireUser();if($this->a->viewer)Http::fail('Mientras miras como otra persona no se puede activar el acceso biométrico.',403);
  $this->a->rate('passkey-reg:'.$u['id'],10,3600);
  $id=Http::text($b,'id',255);self::b64d($id);
  $alg=(int)($b['alg']??0);if(!isset(self::ALGS[$alg]))Http::fail('Este equipo usa un tipo de llave que Ágora no acepta.');
  $this->cliente($b,'webauthn.create','registro',(int)$u['id']);
  $ad=self::b64d(Http::text($b,'authenticatorData',4000));$this->datosEquipo($ad);
  // La llave que el equipo dice haber creado tiene que ser la misma que viene en sus datos.
  if(strlen($ad)<55)Http::fail('La respuesta del equipo no es válida.',401);$n=unpack('n',substr($ad,53,2))[1];
  if(!hash_equals(substr($ad,55,$n),self::b64d($id)))Http::fail('La respuesta del equipo no es válida.',401);
  $der=self::b64d(Http::text($b,'publicKey',2000));$pem=self::pem($der);$k=openssl_pkey_get_public($pem);
  if(!$k)Http::fail('La llave del equipo no es válida.');$t=openssl_pkey_get_details($k)['type']??-1;
  if(($alg===-7&&$t!==OPENSSL_KEYTYPE_EC)||($alg===-257&&$t!==OPENSSL_KEYTYPE_RSA))Http::fail('La llave del equipo no es válida.');
  $cuantas=(int)($this->db->one('SELECT COUNT(*) n FROM agora_passkeys WHERE user_id=?',[$u['id']])['n']??0);
  if($cuantas>=self::MAX_POR_PERSONA)Http::fail('Ya tienes '.self::MAX_POR_PERSONA.' equipos con acceso biométrico. Quita uno antes de agregar otro.');
  if($this->db->one('SELECT 1 ok FROM agora_passkeys WHERE credential_id=?',[$id]))Http::fail('Este equipo ya tiene el acceso biométrico activado.',409);
  $nombre=mb_substr(trim(preg_replace('/[^\p{L}\p{N} .,·()\/_-]/u','',(string)($b['nombre']??''))),0,80)?:'Este equipo';
  $this->db->run('INSERT INTO agora_passkeys(user_id,credential_id,public_key,alg,sign_count,auth_version,nombre) VALUES(?,?,?,?,?,?,?)',[$u['id'],$id,$pem,$alg,$this->datosEquipo($ad)['contador'],$u['auth_version'],$nombre]);
  $this->a->audit('biometria.activada','sesion',(string)$u['id'],['equipo'=>$nombre]);
  return ['ok'=>true,'equipos'=>$this->lista()['equipos']];
 }
 /** Opciones para entrar (sin sesión): el teléfono ofrece las llaves de Ágora que tiene. */
 public function opcionesEntrar():array{
  $this->a->rate('passkey-op:'.Auth::ipCliente(),60,900);
  return ['challenge'=>$this->reto('entrar',null),'rpId'=>$this->rp()[0],'userVerification'=>'required','timeout'=>60000];
 }
 public function entrar(array $b):array{
  $this->a->rate('passkey-in:'.Auth::ipCliente(),30,900);
  $id=Http::text($b,'id',255);self::b64d($id);
  $raw=$this->cliente($b,'webauthn.get','entrar',null);
  $ad=self::b64d(Http::text($b,'authenticatorData',4000));$d=$this->datosEquipo($ad);
  $sig=self::b64d(Http::text($b,'signature',2000));
  $k=$this->db->one('SELECT * FROM agora_passkeys WHERE credential_id=?',[$id]);
  $u=$k?$this->db->one('SELECT * FROM agora_users WHERE id=?',[$k['user_id']]):null;
  $mal='Este equipo ya no tiene el acceso biométrico activado en Ágora. Entra con tu clave y vuelve a activarlo.';
  if(!$k||!$u)Http::fail($mal,401);
  if(!($u['active']??false))Http::fail('Correo o contraseña incorrectos.',401);
  if((int)$k['auth_version']!==(int)$u['auth_version']){$this->db->run('DELETE FROM agora_passkeys WHERE id=?',[$k['id']]);Http::fail($mal,401);}
  if(openssl_verify($ad.hash('sha256',$raw,true),$sig,$k['public_key'],OPENSSL_ALGO_SHA256)!==1){$this->a->registroAcceso('incorrecto','huella',$u);Http::fail('No se pudo comprobar tu acceso biométrico. Entra con tu clave.',401);}
  // Contador: si el equipo lleva la cuenta y no avanzó, la llave pudo copiarse. Se rechaza y se quita.
  if(($d['contador']>0||(int)$k['sign_count']>0)&&$d['contador']<=(int)$k['sign_count']){$this->db->run('DELETE FROM agora_passkeys WHERE id=?',[$k['id']]);$this->a->audit('biometria.clonada','sesion',(string)$u['id']);Http::fail($mal,401);}
  $this->db->run('UPDATE agora_passkeys SET sign_count=?,last_used_at=UTC_TIMESTAMP() WHERE id=?',[$d['contador'],$k['id']]);
  $this->a->registroAcceso('correcto','huella',$u);
  return $this->a->abrirSesion($u,($b['recordar']??true)!==false,false);
 }
 public function lista():array{
  $u=$this->a->requireUser();
  $this->db->run('DELETE FROM agora_passkeys WHERE user_id=? AND auth_version<>?',[$u['id'],$u['auth_version']]);
  return ['equipos'=>array_map(fn($r)=>['id'=>(int)$r['id'],'nombre'=>$r['nombre'],'creado'=>$r['created_at'],'usado'=>$r['last_used_at'],'credencial'=>substr($r['credential_id'],-12)],
   $this->db->all('SELECT id,nombre,created_at,last_used_at,credential_id FROM agora_passkeys WHERE user_id=? ORDER BY id DESC',[$u['id']]))];
 }
 public function borrar(array $b):array{
  $u=$this->a->requireUser();if($this->a->viewer)Http::fail('Mientras miras como otra persona no se puede cambiar nada.',403);
  $id=Http::integer($b['id']??0,1,PHP_INT_MAX);
  $this->db->run('DELETE FROM agora_passkeys WHERE id=? AND user_id=?',[$id,$u['id']]);
  $this->a->audit('biometria.quitada','sesion',(string)$u['id']);
  return ['ok'=>true,'equipos'=>$this->lista()['equipos']];
 }
}
