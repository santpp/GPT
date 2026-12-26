<?php
/* © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt. */
declare(strict_types=1);
namespace Agora\Security;
use Agora\Core\{DB,Http,HttpError};
final class Auth {
 public ?array $user=null; public ?array $session=null; public ?int $tenant=null;
 /** 2.31.0 · El dueño que está «entrando como» (el usuario real) y la fila de agora_view_as; null si no. */
 public ?array $viewer=null;public ?array $viendo=null;
 public function __construct(public DB $db,public array $config){
  $token=$_COOKIE['agora_session']??'';
  if(is_string($token)&&preg_match('/^[a-f0-9]{64}$/D',$token)){
   $s=$db->one('SELECT s.*,u.auth_version AS current_version,u.active FROM agora_sessions s JOIN agora_users u ON u.id=s.user_id WHERE s.token_hash=? AND s.expires_at>UTC_TIMESTAMP()',[hash('sha256',$token)]);
   if($s&&$s['active']&&(int)$s['auth_version']===(int)$s['current_version']){$this->session=$s;$this->user=$db->one('SELECT * FROM agora_users WHERE id=?',[$s['user_id']]);
    // «Entrar como»: la sesión sigue siendo del dueño y los permisos son los de la persona representada.
    if($this->user&&in_array($this->user['role'],['MASTER','SUPERADMIN'],true)){try{$v=$db->one('SELECT * FROM agora_view_as WHERE token_hash=? AND owner_id=? AND expires_at>UTC_TIMESTAMP()',[$s['token_hash'],$this->user['id']]);
     $t=$v?$db->one("SELECT * FROM agora_users WHERE id=? AND local_tenant_id=? AND active=1 AND role NOT IN ('MASTER','SUPERADMIN')",[$v['user_id'],$v['tenant_id']]):null;
     if($t&&($this->user['role']==='MASTER'||$db->one('SELECT 1 FROM agora_assignments WHERE user_id=? AND tenant_id=?',[$this->user['id'],$v['tenant_id']]))){
      $this->viewer=$this->user;$this->user=$t;$this->viendo=$v;
     }}catch(\PDOException){}}
    // 2.34.2 · Última sesión: se anota el uso (no solo la entrada con clave), como mucho cada 5 minutos. Con «Entrar como», cuenta el dueño.
    $quien=$this->viewer??$this->user;
    if($quien&&(empty($quien['last_seen_at'])||strtotime($quien['last_seen_at'].' UTC')<time()-300)){try{$db->run('UPDATE agora_users SET last_seen_at=UTC_TIMESTAMP() WHERE id=?',[$quien['id']]);}catch(\PDOException){}}
   }
  }
 }
 public function cookie(string $name,string $value,int $expires=0):void{setcookie($name,$value,['expires'=>$expires,'path'=>'/','secure'=>(bool)$this->config['cookie_secure'],'httponly'=>true,'samesite'=>'Lax']);}
 public function csrf():string{$v=$_COOKIE['agora_csrf']??'';if(!is_string($v)||!$this->validCsrf($v)){$nonce=bin2hex(random_bytes(24));$v=$nonce.'.'.hash_hmac('sha256',$nonce,$this->config['app_key']);$this->cookie('agora_csrf',$v);$_COOKIE['agora_csrf']=$v;}return $v;}
 private function validCsrf(string $s):bool{$p=explode('.',$s);return count($p)===2&&strlen($p[0])===48&&hash_equals(hash_hmac('sha256',$p[0],$this->config['app_key']),$p[1]);}
 public function assertCsrf():void{$cookie=$_COOKIE['agora_csrf']??'';$header=$_SERVER['HTTP_X_CSRF_TOKEN']??'';if(!is_string($cookie)||!$this->validCsrf($cookie)||!hash_equals($cookie,$header))Http::fail('Actualiza la página y vuelve a intentarlo (CSRF).',419);$origin=$_SERVER['HTTP_ORIGIN']??'';if($origin!==''&&!in_array(rtrim($origin,'/'),$this->origenes(),true))Http::fail('Origen no autorizado: la dirección de esta página no coincide con app_url en config.php del servidor.',403);}
 /** 2.32.0 · Direcciones desde las que se puede usar Ágora: app_url y, si se configuran, otras (config 'dominios', p. ej. la dirección
     de Ágora Mobile para que su app instalada abra el ERP sin la barra del navegador). Siempre con esquema, sin barra final. */
 public function origenes():array{$o=[rtrim((string)$this->config['app_url'],'/')];$extra=(array)($this->config['dominios']??[]);/* 2.33.1 · también config/dominios.txt (una por línea; lo escribe bin/nueva.sh) */$f=dirname(__DIR__,3).'/config/dominios.txt';if(is_readable($f))$extra=array_merge($extra,preg_split('/\s+/',trim((string)file_get_contents($f)))?:[]);foreach($extra as $d)if(is_string($d)&&preg_match('~^https://[a-z0-9.-]+(:\d+)?/?$~i',$d))$o[]=strtolower(rtrim($d,'/'));return array_values(array_unique($o));}
 public function rate(string $key,int $limit,int $seconds):void{
  $bucket=hash_hmac('sha256',$key,$this->config['app_key']);
  $this->db->run('INSERT INTO agora_rate_limits(bucket,hits,expires_at) VALUES(?,1,DATE_ADD(UTC_TIMESTAMP(),INTERVAL ? SECOND)) ON DUPLICATE KEY UPDATE hits=IF(expires_at<UTC_TIMESTAMP(),1,hits+1),expires_at=IF(expires_at<UTC_TIMESTAMP(),VALUES(expires_at),expires_at)',[$bucket,$seconds]);
  if((int)$this->db->one('SELECT hits FROM agora_rate_limits WHERE bucket=?',[$bucket])['hits']>$limit){header('Retry-After: '.$seconds);Http::fail('Demasiados intentos. Intenta más tarde.',429);}
 }
 public function requireUser():array{if(!$this->user)Http::fail('Debes iniciar sesión.',401);return $this->user;}
 public function agency():void{$u=$this->requireUser();if(!in_array($u['role'],['MASTER','SUPERADMIN'],true))Http::fail('Acceso exclusivo de agencia.',403);}
 /* 2.50.20 · Una sola puerta para tocar a otra persona. Los dueños pueden con todos; los demás, con quien tenga su rol o uno
    menor. La clave, el correo y la baja de alguien con el mismo rol las decide quien está por encima. */
 private const NIVEL=['MASTER'=>9,'SUPERADMIN'=>8,'ADMIN'=>5,'SUPERVISOR'=>3];
 public static function nivel(string $rol):int{return self::NIVEL[$rol]??1;}
 public function puedeCon(?array $u,?string $rolNuevo=null,bool $acceso=false):void{
  $yo=$this->requireUser();$mio=self::nivel($yo['role']);if($mio>=8)return;
  if($rolNuevo!==null&&self::nivel($rolNuevo)>$mio)Http::fail('No puedes dar un rol por encima del tuyo.',403);
  if(!$u)return;$suyo=self::nivel($u['role']);
  if($suyo>$mio)Http::fail('No puedes administrar a alguien con un rol por encima del tuyo.',403);
  if($acceso&&$suyo===$mio)Http::fail($mio===5?'Solo los dueños pueden cambiar el acceso de alguien de Administración.':'El acceso de alguien con tu mismo rol lo cambia Administración.',403);
 }
 public function master():void{if($this->requireUser()['role']!=='MASTER')Http::fail('Solo el dueño Master.',403);}
 public function manage():void{if(Modulos::$ruta&&$this->user)return; /* 2.30.0: la ruta ya la permitieron los permisos de la persona */if(!in_array($this->requireUser()['role'],['MASTER','SUPERADMIN','ADMIN'],true))Http::fail('Requiere administración.',403);}
 public function write():void{if(Modulos::$ruta&&$this->user)return;if(in_array($this->requireUser()['role'],['USUARIO','CONSULTA','VISOR'],true))Http::fail('Tu rol es de consulta.',403);}
 public function financial():void{if(Modulos::$ruta&&$this->user)return;if(!in_array($this->requireUser()['role'],['MASTER','SUPERADMIN','ADMIN','SUPERVISOR'],true))Http::fail('No tienes acceso a información financiera global.',403);}
 /** 2.30.0 · Ver solo lo asignado: por plantilla según el rol, y se puede cambiar por persona («alcance»). */
 public function assignedOnly():bool{$u=$this->requireUser();$t=(int)($this->tenant??($_SERVER['HTTP_X_WORKSPACE_ID']??0));return Modulos::soloPropio($u['role'],$t>0?$this->db->setting($t,'permissions.user.'.$u['id'],[]):[]);}
 public const POLICY=[
  'widgets.editar'=>['MASTER','SUPERADMIN','ADMIN','SUPERVISOR'], // 2.14.0 · crear fórmulas, variables y tableros (decisión del usuario: solo administración)
  'resumen.ver'=>['MASTER','SUPERADMIN'], 'espacios.administrar'=>['MASTER','SUPERADMIN'],
  'usuarios.administrar'=>['MASTER','SUPERADMIN','ADMIN'], 'ajustes.editar'=>['MASTER','SUPERADMIN','ADMIN'],
  'auditoria.ver'=>['MASTER','SUPERADMIN','ADMIN','SUPERVISOR'], 'equipo.metricas'=>['MASTER','SUPERADMIN','ADMIN','SUPERVISOR'],
  'conversaciones.reasignar'=>['MASTER','SUPERADMIN','ADMIN','SUPERVISOR'],
  'conversaciones.atender'=>['MASTER','SUPERADMIN','ADMIN','SUPERVISOR','EJECUTIVO','REMITENTE'],
  'convenios.enviar'=>['MASTER','SUPERADMIN','ADMIN','SUPERVISOR','EJECUTIVO','REMITENTE'],
  'datos.consultar'=>['MASTER','SUPERADMIN','ADMIN','SUPERVISOR','EJECUTIVO','REMITENTE','CONSULTA','USUARIO','VISOR'],
  'subcuentas.cambiar'=>['MASTER','SUPERADMIN'],
  // 2.11.0 · Facturación. Facturan también vendedores y usuarios (decisión del usuario); anular y notas, administración y supervisión.
  'facturas.ver'=>['MASTER','SUPERADMIN','ADMIN','SUPERVISOR','EJECUTIVO','REMITENTE','CONSULTA','USUARIO'],
  'facturas.emitir'=>['MASTER','SUPERADMIN','ADMIN','SUPERVISOR','EJECUTIVO','REMITENTE','USUARIO'],
  'facturas.anular'=>['MASTER','SUPERADMIN','ADMIN','SUPERVISOR'],
  'fiscal.configurar'=>['MASTER','SUPERADMIN','ADMIN'],
  'libro.ventas'=>['MASTER','SUPERADMIN','ADMIN','SUPERVISOR']
 ];
 /** 2.34.7 · ¿Tiene la persona esta acción de este módulo? (dueños: siempre). Para lo que la pantalla muestra como editable. */
 public function modulo(string $m,string $acc):bool{$u=$this->user;if(!$u)return false;if(in_array($u['role'],['MASTER','SUPERADMIN'],true))return true;$t=(int)($this->tenant??($_SERVER['HTTP_X_WORKSPACE_ID']??0));return (Modulos::de($this->db,$u,$t)[$m][$acc]??false)===true;}
 public function can(string $key):bool{return $this->user!==null&&in_array($this->user['role'],self::POLICY[$key]??[],true);}
 public function permit(string $key):void{
  $role=$this->requireUser()['role'];if(in_array($role,['MASTER','SUPERADMIN'],true))return;
  // 2.30.0 · El rol es una plantilla: los permisos que salen de un módulo se deciden con los permisos de la persona.
  $t=(int)($this->tenant??($_SERVER['HTTP_X_WORKSPACE_ID']??0));$m=Modulos::clave($this->db,$this->user,$t,$key);
  if($m!==null){if(!$m)Http::fail('Tu acceso no incluye esta función. Si la necesitas, pídela a la administración.',403);return;}
  if(!in_array($role,self::POLICY[$key]??[],true))Http::fail('Tu rol no permite esta función.',403);
  $roles=$this->db->setting($this->tenant,'permissions.roles',[]);$user=$this->db->setting($this->tenant,'permissions.user.'.$this->user['id'],[]);
  if(($user[$key]??$roles[$role][$key]??true)===false)Http::fail('Esta función está restringida para tu acceso.',403);
 }
 /** Agora New App · lo que esta persona puede hacer en la subcuenta activa (rol + ajustes de permisos). La pantalla lo usa para mostrar solo sus módulos; el servidor sigue comprobando cada petición. */
 public function effective():array{
  $out=[];foreach(array_keys(self::POLICY) as $k){try{$this->permit($k);$out[$k]=true;}catch(HttpError){$out[$k]=false;}}
  $out['finanzas']=in_array($this->requireUser()['role'],['MASTER','SUPERADMIN','ADMIN','SUPERVISOR'],true);
  $out['administra']=in_array($this->requireUser()['role'],['MASTER','SUPERADMIN','ADMIN'],true);
  $out['soloAsignado']=$this->assignedOnly();
  $out['mods']=Modulos::de($this->db,$this->user,(int)$this->tenant); // 2.30.0: lo que tiene en cada módulo
  $out['modulos']=(object)(in_array($this->user['role'],['MASTER','SUPERADMIN'],true)||!$this->tenant?[]:Modulos::apagados($this->db,(int)$this->tenant,(int)$this->user['id'])); // 2.29.0
  return $out;
 }
 public function authorizeTenant(int $id,bool $allowPaused=false):array{
  $u=$this->requireUser();$t=$this->db->one('SELECT * FROM agora_tenants WHERE id=?',[$id]);if(!$t)Http::fail('Subcuenta no disponible.',404);
  $ok=$u['role']==='MASTER'||($u['role']==='SUPERADMIN'&&$this->db->one('SELECT user_id FROM agora_assignments WHERE user_id=? AND tenant_id=?',[$u['id'],$id]))||((int)$u['local_tenant_id']===$id);
  if(!$ok)Http::fail('Subcuenta no autorizada.',403);
  if(!$allowPaused&&$t['status']!=='activa')Http::fail('Esta subcuenta está suspendida o pendiente.',403);
  return $t;
 }
 public function workspace(bool $allowPaused=false):int{
  $id=Http::integer($_SERVER['HTTP_X_WORKSPACE_ID']??0,1,PHP_INT_MAX);$this->authorizeTenant($id,$allowPaused);
  if(isset($_GET['connectionId'])&&(string)$_GET['connectionId']!==(string)$id)Http::fail('La subcuenta cambió. Recarga la pantalla.',409);
  return $this->tenant=$id;
 }
 public function tenants():array{$u=$this->requireUser();if($u['role']==='MASTER')return $this->db->all('SELECT * FROM agora_tenants ORDER BY id LIMIT 1000');if($u['role']==='SUPERADMIN')return $this->db->all('SELECT t.* FROM agora_tenants t JOIN agora_assignments a ON a.tenant_id=t.id WHERE a.user_id=? ORDER BY t.id LIMIT 1000',[$u['id']]);return $this->db->all('SELECT * FROM agora_tenants WHERE id=?',[$u['local_tenant_id']]);}
 /** 2.34.2 · La última vez que la persona usó Ágora (entrada con clave o uso con la sesión abierta), en UTC. */
 public static function ultimaSesion(array $u):?string{$a=$u['last_seen_at']??null;$b=$u['last_login_at']??null;return ($a&&$b)?max((string)$a,(string)$b):(($a?:$b)?:null);}
 public function publicUser(array $u,?array $permissions=null):array{
  $ids=$u['role']==='SUPERADMIN'?array_column($this->db->all('SELECT tenant_id FROM agora_assignments WHERE user_id=?',[$u['id']]),'tenant_id'):($u['local_tenant_id']?[$u['local_tenant_id']]:[]);
  return ['id'=>(int)$u['id'],'nombre'=>$u['name'],'correo'=>$u['email'],'telefono'=>$u['phone'],'foto'=>$u['avatar'],'rol'=>$u['role'],'claveTemporal'=>(bool)($u['clave_temporal']??false),'suspendida'=>$this->user&&(int)$this->user['id']===(int)$u['id']?\Agora\Services\Suspension::de($this->db,$u):null,'activo'=>(bool)$u['active'],'estado'=>$u['active']?'activo':'inactivo','tenants'=>array_map('intval',$ids),'permisos'=>$perm=($permissions??($u['local_tenant_id']?$this->db->setting((int)$u['local_tenant_id'],'permissions.user.'.$u['id'],[]):[])),'efectivos'=>Modulos::efectivos($u['role'],$perm),'plantilla'=>Modulos::plantilla($u['role']),'soloPropio'=>Modulos::soloPropio($u['role'],$perm),'soloPropioPlantilla'=>Modulos::soloPropio($u['role'],[]),'invitacion'=>($u['password_hash']??'')==='!invitacion','origen'=>'sistema','yo'=>(int)$u['id']===(int)($this->user['id']??0)];
 }
 public function me():array{$u=$this->requireUser();$p=$this->publicUser($u);return $p+['viendoComo'=>$this->viendoComo(),'csrf'=>$this->csrf(),'activeTenantId'=>$u['local_tenant_id']?(int)$u['local_tenant_id']:null,'user'=>['id'=>(int)$u['id'],'name'=>$u['name'],'email'=>$u['email'],'role'=>in_array($u['role'],['MASTER','SUPERADMIN','ADMIN'])?'administrator':'member','capabilities'=>['viewConversations'=>true,'sendMessages'=>!in_array($u['role'],['USUARIO','CONSULTA','VISOR']),'assignedDataOnly'=>$this->assignedOnly()]]];}
 public function viendoComo():?array{
  if(!$this->viewer)return null;$t=$this->db->one('SELECT name,subaccount FROM agora_tenants WHERE id=?',[(int)$this->viendo['tenant_id']]);
  return ['dueno'=>$this->viewer['name'],'nombre'=>$this->user['name'],'correo'=>$this->user['email'],'rol'=>$this->user['role'],'subcuenta'=>$t['subaccount']??$t['name']??'','hasta'=>gmdate('c',strtotime($this->viendo['expires_at'].' UTC')),'contexto'=>$this->contextoActuacion($this->viendo)];
 }
 private function contextoActuacion(array $v):string{
  return hash_hmac('sha256',implode('|',[$this->session['token_hash'],$v['tenant_id'],$v['user_id'],$v['contexto']??$v['started_at'],$v['expires_at']]),$this->config['app_key']);
 }
 /** Vincula la escritura a la vista que la inició, incluso si vence o se cambia en otra pestaña. */
 public function exigirContextoActuacion(string $path,array $b):void{
  $recibido=$_SERVER['HTTP_X_AGORA_ACTUACION']??'';
  if(!$this->viewer){if($recibido!=='')Http::fail('Esta sesión de «Entrar como» terminó. Recarga antes de guardar.',409);return;}
  if(!hash_equals($this->contextoActuacion($this->viendo),$recibido))Http::fail('La vista de «Entrar como» cambió. Recarga antes de guardar.',409);
  if(preg_match('~^(login|clave|biometria|passkeys|push|devices|team-login)(/|$)~',$path)
   ||$path==='workspace/usuarios/clave-temporal'||$path==='usuarios/clave'||$path==='workspace/usuarios/clave'
   ||(preg_match('~^(workspace/)?usuarios(/|$)~',$path)&&(isset($b['clave'])||($b['acceso']??'')==='clave'))
   ||($path==='profile'&&array_key_exists('correo',$b)&&$b['correo']!==$this->user['email']))
   Http::fail('Vuelve a tu cuenta para gestionar el acceso o los dispositivos.',403);
 }
 public function auditarActuacion(string $path,string $method,int $status,string $referencia):void{
  if(!$this->viewer)return;
  // El motor puede responder directamente sin pasar por la auditoría de un controlador del ERP.
  $this->audit('entrar_como.accion','usuario',(string)$this->user['id'],
   ['detalle'=>$status<400?'Acción confirmada con los permisos de la persona representada':'La operación devolvió un error',
    'ruta'=>$path,'metodo'=>$method,'estado'=>$status,'referencia'=>$referencia]);
 }

 /** 2.31.0 · «Entrar como» (solo dueños): las personas de una subcuenta, empezar y salir. Siempre queda anotado. */
 public function entrarComo(string $accion,array $b):array{
  if($accion==='salir'){
   if(!$this->viewer)return ['ok'=>true];
   $quien=$this->user;$this->db->run('DELETE FROM agora_view_as WHERE token_hash=?',[$this->session['token_hash']]);
   $this->user=$this->viewer;$this->viewer=null;$this->tenant=(int)$this->viendo['tenant_id'];$this->viendo=null;
   $this->audit('entrar_como.fin','usuario',(string)$quien['id'],['detalle'=>'Dejó de actuar como '.$quien['name']]);return ['ok'=>true];
  }
  if($this->viewer)Http::fail('Ya estás viendo Ágora como otra persona. Sal primero.',409);
  $this->agency();$tid=Http::integer($b['tenantId']??$_GET['tenantId']??0,1,PHP_INT_MAX);$this->authorizeTenant($tid,true);
  if($accion==='lista')return ['items'=>array_map(fn($r)=>['id'=>(int)$r['id'],'nombre'=>$r['name'],'correo'=>$r['email'],'rol'=>$r['role']],
   $this->db->all("SELECT id,name,email,role FROM agora_users WHERE local_tenant_id=? AND active=1 AND role NOT IN ('MASTER','SUPERADMIN') ORDER BY name",[$tid]))];
  $uid=Http::integer($b['userId']??0,1,PHP_INT_MAX);
  $t=$this->db->one("SELECT id,name FROM agora_users WHERE id=? AND local_tenant_id=? AND active=1 AND role NOT IN ('MASTER','SUPERADMIN')",[$uid,$tid]);
  if(!$t)Http::fail('Esa persona no está activa en esta subcuenta (o es un dueño).',404);
  $v=['user_id'=>$uid,'tenant_id'=>$tid,'expires_at'=>gmdate('Y-m-d H:i:s',time()+7200),'contexto'=>bin2hex(random_bytes(16))];
  $this->db->run('INSERT INTO agora_view_as(token_hash,owner_id,user_id,tenant_id,expires_at,contexto) VALUES(?,?,?,?,?,?) ON DUPLICATE KEY UPDATE user_id=VALUES(user_id),tenant_id=VALUES(tenant_id),expires_at=VALUES(expires_at),started_at=UTC_TIMESTAMP(),contexto=VALUES(contexto)',
   [$this->session['token_hash'],$this->user['id'],$uid,$tid,$v['expires_at'],$v['contexto']]);
  $this->tenant=$tid;$this->audit('entrar_como.inicio','usuario',(string)$uid,['detalle'=>'Empezó a actuar como '.$t['name']]);
  return ['ok'=>true,'tenantId'=>$tid,'contextoActuacion'=>$this->contextoActuacion($v)];
 }
 public function login(array $b):array{
  if(defined('AGORA_MODO_PRUEBAS')&&is_string($b['correo']??null)&&!str_contains($b['correo'],'@'))$b['correo']=trim($b['correo']).'@agora.test'; // modo pruebas: «admin» = admin@agora.test
  $email=Http::email($b);$pw=(string)($b['clave']??'');if(strlen($pw)>72)Http::fail('Credenciales inválidas.',401);
  $this->rate('login-ip:'.($_SERVER['REMOTE_ADDR']??''),40,900);$this->rate('login-email:'.$email,15,900);
  $u=$this->db->one('SELECT * FROM agora_users WHERE email=?',[$email]);$dummy='$2y$12$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2uheWG/igi.';
  if(!password_verify($pw,$u['password_hash']??$dummy)||!($u['active']??false))Http::fail('Correo o contraseña incorrectos.',401);
  $remember=($b['recordar']??false)===true;
  return $this->pasoCodigo($u,$remember)??$this->abrirSesion($u,$remember,false);
 }
 /** 2.13.0 · Código por correo al entrar (si el dueño eligió el correo de Ágora). Un equipo de confianza no lo vuelve a pedir.
  *  2.47.0 · Lo comparten la clave y Google (Security/Acceso.php). */
 public function pasoCodigo(array $u,bool $remember):?array{
  if(!$this->otpActivo()||$this->equipoConfiable((int)$u['id'],(int)$u['auth_version']))return null;
  [$desafio]=$this->codigoNuevo($u,'login',600);
  $this->audit('codigo.enviado','sesion',(string)$u['id']);
  return ['codigo'=>true,'desafio'=>$desafio,'destino'=>self::ocultarCorreo($u['email']),'recordar'=>$remember];
 }
 /** Crea la sesión (30 días si «Recuérdame»; si no, la duración normal) y, si se pide, marca el equipo como de confianza. */
 private function recordarSegundos():int{$v=(int)($this->config['remember_seconds']??0);return $v>0&&!in_array($v,[604800,1209600],true)?$v:2592000;} // 2.50.2 · como el colega: 30 días (7 y 14 días, los valores por omisión de antes, pasan a 30). 2.13.0: 14 días
 public function abrirSesion(array $u,bool $remember,bool $confiar):array{
  $token=bin2hex(random_bytes(32));$expiry=time()+($remember?$this->recordarSegundos():(int)$this->config['session_seconds']);
  $this->db->transaction(function()use($u,$token,$expiry){if($this->session)$this->db->run('DELETE FROM agora_sessions WHERE token_hash=?',[$this->session['token_hash']]);$this->db->run('INSERT INTO agora_sessions(token_hash,user_id,auth_version,active_tenant_id,expires_at) VALUES(?,?,?,?,?)',[hash('sha256',$token),$u['id'],$u['auth_version'],$u['local_tenant_id'],gmdate('Y-m-d H:i:s',$expiry)]);$this->db->run('UPDATE agora_users SET last_login_at=UTC_TIMESTAMP() WHERE id=?',[$u['id']]);});
  $this->cookie('agora_session',$token,$remember?$expiry:0);
  if($confiar&&$remember)$this->confiarEquipo($u);
  $this->user=$u;$this->audit('entro','sesion',(string)$u['id'],$remember?['recordar'=>true]:[]);return ['usuario'=>$this->publicUser($u),'csrf'=>$this->csrf(),'activeTenantId'=>$u['local_tenant_id']?(int)$u['local_tenant_id']:null];
 }
 /* ---------- 2.13.0 · Códigos de acceso por correo, equipos de confianza y «¿Olvidaste tu clave?» ----------
    El código nunca se guarda ni se muestra: solo su huella (HMAC con app_key). Caduca, tiene 5 intentos y se usa una vez.
    El equipo de confianza es una cookie aleatoria propia del navegador (no la IP, que cambia con CGNAT y redes móviles). */
 public function otpActivo():bool{if(defined('AGORA_MODO_PRUEBAS'))return false;$c=$this->db->setting(0,'correo.canal',null);if(!is_array($c)||(int)($c['connectionId']??0)<=0||($c['codigoAlEntrar']??true)===false)return false;
  // Si la subcuenta que envía se desconectó, se entra solo con la clave (nadie queda fuera por un correo que no puede salir).
  return (bool)$this->db->one("SELECT 1 ok FROM agora_ghl_connections WHERE tenant_id=? AND status='conectada'",[(int)$c['connectionId']]);}
 /* 2.18.15 · Registro de accesos con código: qué se pidió o usó, de quién, de qué subcuenta, desde qué IP y navegador. Nunca el código.
    Si el registro falla, el acceso sigue (no se deja a nadie fuera por esto). Se conservan 6 meses. */
 public static function ipCliente():string{$ip=(string)($_SERVER['REMOTE_ADDR']??'');return filter_var($ip,FILTER_VALIDATE_IP)?$ip:'';}
 public function registroAcceso(string $evento,string $uso,?array $u,string $correo=''):void{
  try{
   $ua=mb_substr(preg_replace('/[^\p{L}\p{N} .,;:()\/_+-]/u','',(string)($_SERVER['HTTP_USER_AGENT']??'')),0,160);
   $this->db->run('INSERT INTO agora_access_log(evento,uso,user_id,correo,tenant_id,ip,navegador) VALUES(?,?,?,?,?,?,?)',
    [$evento,$uso,$u?(int)$u['id']:null,mb_substr($u['email']??$correo,0,190),$u&&$u['local_tenant_id']?(int)$u['local_tenant_id']:null,self::ipCliente(),$ua]);
   if(random_int(1,50)===1)$this->db->run('DELETE FROM agora_access_log WHERE created_at<UTC_TIMESTAMP()-INTERVAL 183 DAY');
   // 2.20.0 · Aviso a los dueños: 5 o más códigos equivocados desde la misma IP en 15 minutos (una vez por hora y por IP).
   if(in_array($evento,['incorrecto','invalido'],true)&&($ip=self::ipCliente())!==''&&(int)($this->db->one("SELECT COUNT(*) n FROM agora_access_log WHERE ip=? AND evento IN ('incorrecto','invalido') AND created_at>=UTC_TIMESTAMP()-INTERVAL 15 MINUTE",[$ip])['n']??0)>=5)
    \Agora\Services\Notificaciones::aDuenos($this->db,'acceso.sospechoso','Muchos códigos equivocados desde '.$ip,'Revisa «Accesos con código».','/agencia/accesos','acc-ip:'.$ip.':'.gmdate('YmdH'));
  }catch(\Throwable){}
 }
 private function huella(string $desafio,string $codigo):string{return hash_hmac('sha256',$desafio.'|'.$codigo,(string)$this->config['app_key']);}
 private static function ocultarCorreo(string $e):string{[$a,$d]=array_pad(explode('@',$e,2),2,'');return mb_substr($a,0,1).str_repeat('•',max(2,min(6,mb_strlen($a)-1))).'@'.$d;}
 private function codigoNuevo(array $u,string $uso,int $segundos,?string $desafio=null,bool $reenvio=false):array{
  $desafio??=bin2hex(random_bytes(24));$codigo=str_pad((string)random_int(0,999999),6,'0',STR_PAD_LEFT);
  $this->db->run('UPDATE agora_access_codes SET used_at=UTC_TIMESTAMP() WHERE user_id=? AND purpose=? AND used_at IS NULL AND challenge_hash<>?',[$u['id'],$uso,hash('sha256',$desafio)]);
  $this->db->run('INSERT INTO agora_access_codes(challenge_hash,user_id,purpose,code_hash,expires_at) VALUES(?,?,?,?,?) ON DUPLICATE KEY UPDATE code_hash=VALUES(code_hash),attempts=0,expires_at=VALUES(expires_at),sent_at=UTC_TIMESTAMP(),used_at=NULL',
   [hash('sha256',$desafio),$u['id'],$uso,$this->huella($desafio,$codigo),gmdate('Y-m-d H:i:s',time()+$segundos)]);
  $min=intdiv($segundos,60);
  // 2.18.14: el código va también en el asunto y al principio del texto, como lo reconocen Gmail y los avisos del teléfono para ofrecer «Copiar código».
  [$asunto,$titulo,$intro]=$uso==='reset'?["$codigo es tu código para cambiar tu clave de Ágora",'Cambia tu clave','Escribe este código en Ágora para elegir una clave nueva.']:["$codigo es tu código de acceso a Ágora",'Termina de entrar a Ágora','Escribe este código en Ágora para terminar de entrar.'];
  try{\Agora\Core\MotorMobile::correo($this->db,$this->config,$u['email'],$asunto,$titulo,$intro,$codigo,"Caduca en $min minutos y se usa una sola vez. Si no fuiste tú, ignora este correo y avisa a quien administra tu empresa.","Tu código de acceso es $codigo\n\n$intro Caduca en $min minutos y se usa una sola vez.\n");}
  catch(\Throwable $e){$this->registroAcceso('no_enviado',$uso,$u);Http::fail('No pudimos enviar el código por correo. Inténtalo de nuevo en unos minutos o avisa a quien administra Ágora.',503);}
  $this->registroAcceso($reenvio?'reenviado':'enviado',$uso,$u);
  return [$desafio];
 }
 /** Comprueba un código: 5 intentos, sin caducar y una sola vez. Devuelve la fila o falla con un mensaje común. */
 private function codigoValido(string $desafio,string $codigo,string $uso,?int $userId=null):array{
  $r=$this->db->one('SELECT * FROM agora_access_codes WHERE challenge_hash=? AND purpose=?'.($userId?' AND user_id='.(int)$userId:''),[hash('sha256',$desafio),$uso]);
  $malo='El código no es válido o ya venció. Pide uno nuevo.';
  $quien=fn()=>$r?$this->db->one('SELECT * FROM agora_users WHERE id=?',[$r['user_id']]):null;
  if(!$r||$r['used_at']!==null||strtotime($r['expires_at'].' UTC')<time()||(int)$r['attempts']>=5){$this->registroAcceso($r?'vencido':'invalido',$uso,$quien());Http::fail($malo,401);}
  $this->db->run('UPDATE agora_access_codes SET attempts=attempts+1 WHERE id=?',[$r['id']]);
  if(!preg_match('/^\d{6}$/D',$codigo)||!hash_equals($r['code_hash'],$this->huella($desafio,$codigo))){$this->registroAcceso('incorrecto',$uso,$quien());Http::fail((int)$r['attempts']>=4?$malo:'El código no coincide. Revisa el correo e inténtalo de nuevo.',401);}
  $this->db->run('UPDATE agora_access_codes SET used_at=UTC_TIMESTAMP() WHERE id=?',[$r['id']]);
  $this->registroAcceso('correcto',$uso,$quien());
  return $r;
 }
 public function loginCodigo(array $b):array{
  $this->rate('login-codigo:'.($_SERVER['REMOTE_ADDR']??''),30,900);
  $desafio=(string)($b['desafio']??'');if(!preg_match('/^[a-f0-9]{48}$/D',$desafio))Http::fail('El código no es válido o ya venció. Pide uno nuevo.',401);
  $r=$this->codigoValido($desafio,trim((string)($b['codigo']??'')),'login');
  $u=$this->db->one('SELECT * FROM agora_users WHERE id=? AND active=1',[$r['user_id']]);if(!$u)Http::fail('Correo o contraseña incorrectos.',401);
  return $this->abrirSesion($u,($b['recordar']??false)===true,true);
 }
 public function loginReenviar(array $b):array{
  $desafio=(string)($b['desafio']??'');if(!preg_match('/^[a-f0-9]{48}$/D',$desafio))Http::fail('Vuelve a escribir tu clave para pedir otro código.',401);
  $r=$this->db->one('SELECT * FROM agora_access_codes WHERE challenge_hash=? AND purpose=\'login\' AND used_at IS NULL',[hash('sha256',$desafio)]);
  if(!$r||strtotime($r['created_at'].' UTC')<time()-1800)Http::fail('Vuelve a escribir tu clave para pedir otro código.',401);
  if(strtotime($r['sent_at'].' UTC')>time()-60)Http::fail('Espera un minuto antes de pedir otro código.',429);
  $this->rate('login-reenviar:'.$r['user_id'],5,900);
  $u=$this->db->one('SELECT * FROM agora_users WHERE id=? AND active=1',[$r['user_id']]);if(!$u)Http::fail('Vuelve a escribir tu clave para pedir otro código.',401);
  $this->codigoNuevo($u,'login',600,$desafio,true);return ['ok'=>true];
 }
 private function equipoConfiable(int $userId,int $version):bool{
  $t=$_COOKIE['agora_device']??'';if(!is_string($t)||!preg_match('/^[a-f0-9]{64}$/D',$t))return false;
  $r=$this->db->one('SELECT token_hash FROM agora_trusted_devices WHERE token_hash=? AND user_id=? AND auth_version=? AND expires_at>UTC_TIMESTAMP()',[hash('sha256',$t),$userId,$version]);
  if($r)$this->db->run('UPDATE agora_trusted_devices SET last_used_at=UTC_TIMESTAMP() WHERE token_hash=?',[$r['token_hash']]);
  return (bool)$r;
 }
 private function confiarEquipo(array $u):void{
  $t=bin2hex(random_bytes(32));$exp=time()+$this->recordarSegundos();
  $ua=mb_substr(preg_replace('/[^\p{L}\p{N} .,;:()\/_-]/u','',(string)($_SERVER['HTTP_USER_AGENT']??'')),0,120);
  $this->db->run('INSERT INTO agora_trusted_devices(token_hash,user_id,auth_version,label,expires_at) VALUES(?,?,?,?,?)',[hash('sha256',$t),$u['id'],$u['auth_version'],$ua,gmdate('Y-m-d H:i:s',$exp)]);
  $this->db->run('DELETE FROM agora_trusted_devices WHERE expires_at<UTC_TIMESTAMP()');
  $this->cookie('agora_device',$t,$exp);
 }
 /** «¿Olvidaste tu clave?» · Siempre responde lo mismo, exista o no el correo (no revela quién tiene cuenta). */
 public function olvido(array $b):array{
  $email=Http::email($b);$this->rate('olvido-ip:'.($_SERVER['REMOTE_ADDR']??''),10,900);$this->rate('olvido-email:'.$email,3,900);
  $c=$this->db->setting(0,'correo.canal',null);if(defined('AGORA_MODO_PRUEBAS')||!is_array($c)||!(int)($c['connectionId']??0))return ['ok'=>true,'disponible'=>false];
  $u=$this->db->one('SELECT * FROM agora_users WHERE email=? AND active=1',[$email]);
  if(!$u)$this->registroAcceso('sin_cuenta','reset',null,$email); // 2.18.15: alguien pidió cambiar la clave de un correo que no tiene cuenta
  elseif(in_array($u['role'],['MASTER','SUPERADMIN'],true))$this->registroAcceso('dueno_bloqueado','reset',$u); // y si era la de un dueño (no se manda código)
  if($u&&in_array($u['role'],['MASTER','SUPERADMIN'],true))$u=null; // 2.13.1 · la clave de un dueño solo se cambia por terminal (misma respuesta)
  if($u){try{[$d]=$this->codigoNuevo($u,'reset',900,$this->desafioReset($u,$email));$this->audit('clave.codigo','sesion',(string)$u['id']);}catch(\Throwable){/* misma respuesta */}}
  return ['ok'=>true,'disponible'=>true];
 }
 private function desafioReset(array $u,string $email):string{return substr(hash_hmac('sha256','reset|'.$u['id'].'|'.$email,(string)$this->config['app_key']),0,48);}
 public function restablecer(array $b):array{
  $email=Http::email($b);$this->rate('restablecer-email:'.$email,10,900);$this->rate('restablecer-ip:'.($_SERVER['REMOTE_ADDR']??''),30,900);
  $nueva=Http::password($b['clave']??'');
  $u=$this->db->one('SELECT * FROM agora_users WHERE email=? AND active=1',[$email]);
  if(!$u||in_array($u['role'],['MASTER','SUPERADMIN'],true))Http::fail('El código no es válido o ya venció. Pide uno nuevo.',401);
  $desafio=$this->desafioReset($u,$email);
  $this->codigoValido($desafio,trim((string)($b['codigo']??'')),'reset',(int)$u['id']);
  $this->db->transaction(function()use($u,$nueva){
   $this->db->run('UPDATE agora_users SET password_hash=?,clave_temporal=0,auth_version=auth_version+1 WHERE id=?',[password_hash($nueva,PASSWORD_DEFAULT),$u['id']]);
   $this->db->run('DELETE FROM agora_sessions WHERE user_id=?',[$u['id']]);$this->db->run('DELETE FROM agora_trusted_devices WHERE user_id=?',[$u['id']]);});
  $this->user=$u;$this->audit('clave.restablecida','sesion',(string)$u['id']);$this->user=null;
  return ['ok'=>true];
 }
 public function logout():array{if($this->viewer)$this->entrarComo('salir',[]);if($this->session)$this->db->run('DELETE FROM agora_sessions WHERE token_hash=?',[$this->session['token_hash']]);$this->cookie('agora_session','',time()-3600);return ['ok'=>true];}
 public function audit(string $action,string $module,string $target='',array $detail=[]):void{
  $actor=$this->viewer??$this->user;
  if($this->viewer)$detail['actuandoComo']=['id'=>(int)$this->user['id'],'nombre'=>$this->user['name'],'rol'=>$this->user['role']];
  $this->db->run('INSERT INTO agora_audit(tenant_id,actor_id,actor_name,action,module,target,details,ip) VALUES(?,?,?,?,?,?,?,?)',
   [$this->tenant??($this->viendo?(int)$this->viendo['tenant_id']:null),$actor['id']??null,$actor['name']??'Sistema',$action,$module,$target,DB::json($detail),substr($_SERVER['REMOTE_ADDR']??'CLI',0,45)]);
 }
}
