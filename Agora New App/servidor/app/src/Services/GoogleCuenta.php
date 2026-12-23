<?php
/* © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt. */
declare(strict_types=1);
namespace Agora\Services;
use Agora\Core\{DB,Http,HttpError};use Agora\Security\Auth;

/**
 * Agora New App 2.50.12 · Google configurado desde la app (pedido del usuario).
 *
 * - Agencia (solo el dueño Master): ID de cliente y secreto de Google, una vez para toda la instalación. Con el ID funciona «Continuar con
 *   Google» en la entrada; con el secreto, además, las subcuentas pueden conectar Google Meet. El google_client_id de config.php sigue valiendo
 *   mientras no se escriba uno aquí. Se guarda en agora_settings(0,'google.app').
 * - Cada subcuenta (dueños desde Agencia, o su administración en Ajustes): su cuenta de Google (una sala nueva por videollamada) o un enlace
 *   fijo de Meet. Se guarda en agora_settings(subcuenta,'google.meet').
 * - El secreto y el permiso de cada cuenta se guardan cifrados (TokenVault) y nunca vuelven al navegador: del secreto, solo los 4 últimos.
 * - Permiso pedido a Google: saber el correo y crear salas (meetings.space.created). No se lee el calendario ni el contenido de las reuniones.
 */
final class GoogleCuenta {
 private const PERMISO='https://www.googleapis.com/auth/meetings.space.created';
 public const VUELTA='/google.html';
 public function __construct(private DB $db,private Auth $a,private array $config){}

 // ---------- Agencia: la aplicación de Google ----------
 public static function app(DB $db,array $config):array{
  $g=$db->setting(0,'google.app',null);$g=is_array($g)?$g:[];
  $propio=is_string($g['id']??null)&&$g['id']!=='';$deArchivo=is_string($config['google_client_id']??null)?trim($config['google_client_id']):'';
  return ['id'=>$propio?$g['id']:$deArchivo,'secreto'=>$propio&&is_string($g['secreto']??null)?$g['secreto']:'','final'=>(string)($g['final']??''),'entrada'=>($g['entrada']??true)!==false,'archivo'=>!$propio&&$deArchivo!==''];
 }
 public function agencia(string $m,array $b):array{
  $this->a->master();$ya=self::app($this->db,$this->config);
  if($m==='PUT'){
   if(($b['quitar']??false)===true){$this->db->run("DELETE FROM agora_settings WHERE tenant_id=0 AND setting_key='google.app'");$this->a->audit('google.quitado','agencia');return $this->agencia('GET',[]);}
   $id=trim(Http::text($b,'id',200,false));$sec=trim(Http::text($b,'secreto',200,false));$entrada=($b['entrada']??true)!==false;
   if(!preg_match('/^\d{6,20}-[a-z0-9]{10,60}\.apps\.googleusercontent\.com$/D',$id))Http::fail('El ID de cliente no es válido. Termina en «.apps.googleusercontent.com»: cópialo completo de Google.');
   if($sec!==''&&!preg_match('/^[A-Za-z0-9_-]{16,100}$/D',$sec))Http::fail('El secreto no es válido. Cópialo completo de Google.');
   // Sin escribir otro secreto se conserva el guardado, si el ID es el mismo.
   $cifrado=$sec!==''?$this->boveda()->seal($sec,0,'google.app'):($id===$ya['id']?$ya['secreto']:'');$final=$sec!==''?substr($sec,-4):($cifrado!==''?$ya['final']:'');
   $aviso=$this->comprobarApp($id,$sec!==''?$sec:($cifrado!==''?$this->boveda()->open($cifrado,0,'google.app'):''));
   $this->db->saveSetting(0,'google.app',['id'=>$id,'secreto'=>$cifrado,'final'=>$final,'entrada'=>$entrada]);
   $this->a->audit('google.app','agencia','',['entrada'=>$entrada,'meet'=>$cifrado!=='']);
   return $this->agencia('GET',[])+['aviso'=>$aviso];
  }
  $origenes=$this->a->origenes();
  return ['id'=>$ya['id'],'final'=>$ya['secreto']!==''?$ya['final']:'','entrada'=>$ya['id']!==''&&$ya['entrada'],'meet'=>$ya['secreto']!=='','archivo'=>$ya['archivo'],
   'origenes'=>$origenes,'vueltas'=>array_map(fn($o)=>$o.self::VUELTA,$origenes)];
 }
 /** Google dice si no conoce el ID o el secreto aunque el código sea inventado. Si no hay salida a internet, se guarda igual y se avisa. */
 private function comprobarApp(string $id,string $secreto):?string{
  $r=$this->http('POST','oauth2','/token',['grant_type'=>'authorization_code','code'=>'comprobacion','client_id'=>$id,'client_secret'=>$secreto,'redirect_uri'=>$this->origen().self::VUELTA]);
  if($r['status']===0)return 'Guardado, pero el servidor no pudo comprobarlo con Google. Revisa que tenga salida a internet.';
  $e=(string)($r['json']['error']??'');$d=(string)($r['json']['error_description']??'');
  if($e==='invalid_client'&&($secreto!==''||stripos($d,'not found')!==false))Http::fail(stripos($d,'not found')!==false?'Google no reconoce ese ID de cliente. Revisa que esté completo.':'Google no acepta ese secreto con ese ID de cliente. Copia los dos del mismo cliente.');
  if($e==='redirect_uri_mismatch')return 'Guardado. Falta agregar en Google la dirección de regreso que aparece aquí.';
  return null;
 }

 // ---------- Subcuenta: su Google Meet ----------
 private function meet(int $t):array{$m=$this->db->setting($t,'google.meet',null);return is_array($m)?$m:[];}
 public function subcuenta(int $t,string $m,array $b,string $vuelve):array{
  $g=$this->meet($t);
  if($m==='PUT')switch($b['accion']??''){
   case 'conectar':
    $app=self::app($this->db,$this->config);if($app['id']===''||$app['secreto']==='')Http::fail('Falta un paso de la agencia: guardar los datos de Google en Agencia → Centro de mando → Google.',409);
    $p=self::b64(DB::json(['t'=>$t,'u'=>(int)$this->a->user['id'],'v'=>$vuelve,'e'=>time()+900,'n'=>bin2hex(random_bytes(8))]));
    $q=['client_id'=>$app['id'],'redirect_uri'=>$this->origen().self::VUELTA,'response_type'=>'code','scope'=>'openid email '.self::PERMISO,'access_type'=>'offline','prompt'=>'consent select_account','state'=>$p.'.'.$this->firma($p)];
    return ['ir'=>'https://accounts.google.com/o/oauth2/v2/auth?'.http_build_query($q,'','&',PHP_QUERY_RFC3986)];
   case 'fijo':
    $u=strtolower(trim(Http::text($b,'enlace',200)));if(!preg_match('~^(?:https://)?meet\.google\.com/([a-z]{3}-[a-z]{4}-[a-z]{3})(?:\?.*)?$~D',$u,$x))Http::fail('Ese enlace no es de Google Meet. Tiene esta forma: meet.google.com/abc-defg-hij');
    $this->revocar($t,$g);$this->db->saveSetting($t,'google.meet',['modo'=>'fijo','enlace'=>'https://meet.google.com/'.$x[1]]);$this->a->audit('meet.fijo','ajuste',(string)$t);break;
   case 'quitar':
    $this->revocar($t,$g);$this->db->run("DELETE FROM agora_settings WHERE tenant_id=? AND setting_key='google.meet'",[$t]);$this->a->audit('meet.quitado','ajuste',(string)$t);break;
   default:Http::fail('Acción no válida.');
  }
  $g=$this->meet($t);$app=self::app($this->db,$this->config);
  return ['modo'=>$g['modo']??null,'correo'=>$g['correo']??null,'enlace'=>$g['enlace']??null,'vencida'=>($g['vencida']??false)===true,'disponible'=>$app['secreto']!=='','agencia'=>($this->a->user['role']??'')==='MASTER'];
 }
 /** Regreso de Google: el navegador entrega el código dentro de la sesión de quien empezó. */
 public function conectar(array $b):array{
  $mal='El permiso de Google venció o no es válido. Vuelve a pulsar «Conectar con Google».';
  $s=explode('.',(string)($b['state']??''));$c=(string)($b['code']??'');
  if(count($s)!==2||!hash_equals($this->firma($s[0]),$s[1]))Http::fail($mal,409);
  $e=json_decode((string)base64_decode(strtr($s[0],'-_','+/')),true);
  if(!is_array($e)||(int)($e['e']??0)<time()||(int)($e['u']??0)!==(int)$this->a->user['id'])Http::fail($mal,409);
  $t=(int)$e['t'];$this->a->authorizeTenant($t);$this->a->rate('google-conectar:'.$this->a->user['id'],20,900);
  if(!in_array($this->a->user['role'],['MASTER','SUPERADMIN'],true)){$this->a->workspace()===$t||Http::fail($mal,409);$this->a->permit('ajustes.editar');}
  if($c===''||strlen($c)>1024)Http::fail('No se dio el permiso en Google. La videollamada sigue como estaba.',409);
  $app=self::app($this->db,$this->config);if($app['secreto']==='')Http::fail($mal,409);
  $r=$this->http('POST','oauth2','/token',['grant_type'=>'authorization_code','code'=>$c,'client_id'=>$app['id'],'client_secret'=>$this->boveda()->open($app['secreto'],0,'google.app'),'redirect_uri'=>$this->origen().self::VUELTA]);
  $j=$r['json'];if($r['status']!==200||!is_string($j['refresh_token']??null))Http::fail(($j['error']??'')==='invalid_grant'?$mal:'Google no completó la conexión. Vuelve a intentarlo en unos minutos.',409);
  if(!in_array(self::PERMISO,explode(' ',(string)($j['scope']??'')),true))Http::fail('Falta marcar el permiso para crear videollamadas. Vuelve a conectar y márcalo.',409);
  $id=json_decode((string)base64_decode(strtr(explode('.',(string)($j['id_token']??''))[1]??'','-_','+/')),true);$correo=is_array($id)&&is_string($id['email']??null)?mb_substr($id['email'],0,254):'';
  $this->db->saveSetting($t,'google.meet',['modo'=>'google','correo'=>$correo,'permiso'=>$this->boveda()->seal($j['refresh_token'],$t,'google.meet')]);
  $this->a->audit('meet.conectado','ajuste',(string)$t);
  return ['ok'=>true,'correo'=>$correo,'vuelve'=>(string)$e['v'],'cuenta'=>$t];
 }
 /** El enlace para una videollamada: el fijo, o una sala nueva creada con la cuenta de Google de la subcuenta. */
 public function sala(int $t):array{
  $this->a->rate('meet-sala:'.$this->a->user['id'],20,600);$g=$this->meet($t);
  if(($g['modo']??'')==='fijo')return ['enlace'=>$g['enlace'],'nueva'=>false];
  if(($g['modo']??'')!=='google')Http::fail('Esta empresa todavía no tiene Google Meet. Administración lo conecta en Ajustes → Videollamadas.',409);
  $vencida='La conexión con Google Meet venció. Administración la renueva en Ajustes → Videollamadas.';
  if(($g['vencida']??false)===true)return ['vencida'=>true,'error'=>$vencida];
  $app=self::app($this->db,$this->config);if($app['secreto']==='')Http::fail('Faltan los datos de Google de la agencia. Avisa a tu agencia.',409);
  $r=$this->http('POST','oauth2','/token',['grant_type'=>'refresh_token','refresh_token'=>$this->boveda()->open((string)$g['permiso'],$t,'google.meet'),'client_id'=>$app['id'],'client_secret'=>$this->boveda()->open($app['secreto'],0,'google.app')]);
  if(($r['json']['error']??'')==='invalid_grant'){$this->db->saveSetting($t,'google.meet',['vencida'=>true]+$g);return ['vencida'=>true,'error'=>$vencida];}
  $ficha=$r['json']['access_token']??null;if(!is_string($ficha))Http::fail('Google no respondió. Vuelve a intentarlo en un momento.',424);
  // «OPEN»: el cliente entra con el enlace sin esperar a que lo admitan. Si su empresa no lo permite, se crea con el acceso que tenga por defecto.
  $r=$this->http('POST','meet','/v2/spaces',['config'=>['accessType'=>'OPEN']],$ficha);
  if(in_array($r['status'],[400,403],true))$r=$this->http('POST','meet','/v2/spaces',new \stdClass(),$ficha);
  $u=$r['json']['meetingUri']??null;
  if(!is_string($u)||!preg_match('~^https://meet\.google\.com/[a-z-]{3,128}$~D',$u))Http::fail($r['status']===403?'Google no dejó crear la sala. En Google Cloud debe estar activada «Google Meet REST API».':'Google no pudo crear la sala. Vuelve a intentarlo en un momento.',424);
  return ['enlace'=>$u,'nueva'=>true];
 }
 private function revocar(int $t,array $g):void{if(($g['modo']??'')!=='google'||!is_string($g['permiso']??null))return;try{$this->http('POST','oauth2','/revoke',['token'=>$this->boveda()->open($g['permiso'],$t,'google.meet')]);}catch(\Throwable){}}

 // ---------- piezas ----------
 private function boveda():TokenVault{return new TokenVault($this->config);}
 private function firma(string $p):string{return hash_hmac('sha256','google-meet|'.$p,(string)$this->config['app_key']);}
 private static function b64(string $s):string{return rtrim(strtr(base64_encode($s),'+/','-_'),'=');}
 /** La dirección por la que entró la persona, solo si es una de las de esta instalación. */
 private function origen():string{$o=$this->a->origenes();$h=strtolower((string)($_SERVER['HTTP_HOST']??''));foreach($o as $x)if((string)preg_replace('~^https?://~','',$x)===$h)return $x;return $o[0];}
 /** @return array{status:int,json:array<string,mixed>} */
 private function http(string $m,string $sitio,string $ruta,array|object $datos,?string $ficha=null):array{
  $prueba=($this->config['env']??'')==='development'?(string)getenv('AGORA_GHL_FAKE'):''; // solo pruebas locales
  $h=curl_init(($prueba!==''?$prueba.'/google-'.$sitio:"https://$sitio.googleapis.com").$ruta);
  curl_setopt_array($h,[CURLOPT_RETURNTRANSFER=>true,CURLOPT_TIMEOUT=>10,CURLOPT_CONNECTTIMEOUT=>5,CURLOPT_CUSTOMREQUEST=>$m,CURLOPT_PROTOCOLS=>$prueba!==''?CURLPROTO_HTTP:CURLPROTO_HTTPS,
   CURLOPT_HTTPHEADER=>$ficha!==null?['Authorization: Bearer '.$ficha,'Content-Type: application/json','Accept: application/json']:['Accept: application/json'],CURLOPT_POSTFIELDS=>$ficha!==null?json_encode($datos):http_build_query((array)$datos)]);
  $raw=curl_exec($h);$s=(int)curl_getinfo($h,CURLINFO_RESPONSE_CODE);curl_close($h);$j=is_string($raw)?json_decode($raw,true):null;
  return ['status'=>$s,'json'=>is_array($j)?$j:[]];
 }
}
