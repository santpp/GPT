<?php
/* © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt. */
declare(strict_types=1);
namespace Agora\Services;
use Agora\Core\{DB,Http,MotorMobile};
/**
 * 2.22.0 · Personas de Ágora en la cuenta (pedido del usuario). Al invitar a alguien desde Usuarios y roles, Ágora la crea también
 * en la cuenta de la subcuenta con el rol y los permisos que corresponden a su rol de Ágora, y la deja enlazada. Si su correo ya
 * está en la cuenta, no se duplica: se enlaza y se le ajustan los permisos.
 * Al cambiar el rol se ajustan sus permisos. Al suspenderla se le quitan y al reactivarla se le devuelven.
 * La clave de la cuenta es al azar y no se guarda ni se muestra: si la persona necesita entrar a la cuenta, usa «olvidé mi clave» allí.
 * Nunca lanza por un fallo de la cuenta: devuelve ['ok'=>false,'mensaje'=>…] para que Ágora siga y la pantalla lo diga.
 * Necesita el permiso users.write en la integración de la subcuenta.
 */
final class UsuariosCuenta{
 /** Interruptores de la cuenta que maneja Ágora. Se mandan todos, encendidos o apagados, para que bajar de rol también quite. */
 public const CLAVES=['campaignsEnabled','campaignsReadOnly','contactsEnabled','workflowsEnabled','workflowsReadOnly','triggersEnabled','funnelsEnabled','websitesEnabled',
  'opportunitiesEnabled','dashboardStatsEnabled','bulkRequestsEnabled','appointmentsEnabled','reviewsEnabled','onlineListingsEnabled','phoneCallEnabled','conversationsEnabled',
  'assignedDataOnly','adwordsReportingEnabled','membershipEnabled','facebookAdsReportingEnabled','attributionsReportingEnabled','settingsEnabled','tagsEnabled','leadValueEnabled',
  'marketingEnabled','agentReportingEnabled','botService','socialPlanner','bloggingEnabled','invoiceEnabled','affiliateManagerEnabled','contentAiEnabled','refundsEnabled',
  'recordPaymentEnabled','cancelSubscriptionEnabled','paymentsEnabled','communitiesEnabled','exportPaymentsEnabled'];
 private const PAGOS=['settingsEnabled','paymentsEnabled','refundsEnabled','recordPaymentEnabled','cancelSubscriptionEnabled','exportPaymentsEnabled','invoiceEnabled','affiliateManagerEnabled','workflowsEnabled','triggersEnabled','bulkRequestsEnabled'];
 /** Reparto aprobado por el usuario (2.22.0). Devuelve [rol de la cuenta, permisos]. $activo=false: sin permisos (opción B). */
 public static function reparto(string $rol,bool $activo=true):array{
  $todo=array_fill_keys(self::CLAVES,false);
  if(!$activo)return ['user',['assignedDataOnly'=>true]+$todo];
  return match($rol){
   'ADMIN'=>['admin',array_fill_keys(self::CLAVES,true)+['assignedDataOnly'=>false,'campaignsReadOnly'=>false,'workflowsReadOnly'=>false]],
   'SUPERVISOR'=>['user',(function()use($todo){$p=array_fill_keys(self::CLAVES,true);foreach(self::PAGOS as $k)$p[$k]=false;$p['assignedDataOnly']=false;$p['campaignsReadOnly']=false;$p['workflowsReadOnly']=false;return $p;})()],
   'EJECUTIVO','REMITENTE'=>['user',['conversationsEnabled'=>true,'contactsEnabled'=>true,'opportunitiesEnabled'=>true,'appointmentsEnabled'=>true,'phoneCallEnabled'=>true,'assignedDataOnly'=>true]+$todo],
   default=>['user',['contactsEnabled'=>true,'opportunitiesEnabled'=>true,'assignedDataOnly'=>true]+$todo], // Consulta: lo mínimo, sin conversaciones (la cuenta no tiene «solo mirar»)
  };
 }
 public function __construct(private DB $db,private array $config){}
 private function conexion(int $tenant):?array{
  if(!MotorMobile::conectada($this->db,$tenant))return null;
  MotorMobile::instalar($this->db,$this->config);MotorMobile::arrancar($this->config);
  $c=\query('SELECT * FROM ghl_connections WHERE id=? AND tenant_id=?',[$tenant,MotorMobile::AGENCIA])->fetch();
  if(!$c){MotorMobile::sincronizar($this->db,$this->config,$tenant);$c=\query('SELECT * FROM ghl_connections WHERE id=? AND tenant_id=?',[$tenant,MotorMobile::AGENCIA])->fetch();}
  return $c?:null;
 }
 private function llamar(array $c,\Closure $f):array{
  // Suave: un rechazo (correo en uso, permisos) no pausa la conexión. Si la cuenta pide esperar pocos segundos (tope de llamadas), se espera y se reintenta una vez.
  try{return (new \GhlGateway())->execute($c,$f,false,true);}
  catch(\GhlCooldown $e){if($e->retryAfter>10)throw $e;sleep(max(1,$e->retryAfter));return (new \GhlGateway())->execute($c,$f,false,true);}
 }
 private function motivo(\Throwable $e,string $que):string{
  if($e instanceof \GhlCooldown)return "La cuenta pidió esperar un momento. $que no se hizo en la cuenta: vuelve a intentarlo.";
  if($e instanceof \GhlApiException)return match(true){
   in_array($e->status,[401,403],true)=>"La cuenta no dio permiso. Revisa que la conexión de la subcuenta tenga el permiso de escribir usuarios. $que no se hizo en la cuenta.",
   in_array($e->status,[400,409,422],true)=>"La cuenta no lo aceptó".($e->detail!==''?': '.$e->detail:'').". $que no se hizo en la cuenta.",
   default=>"La cuenta no respondió bien. $que no se hizo en la cuenta: vuelve a intentarlo."};
  return "No se pudo hablar con la cuenta. $que no se hizo en la cuenta.";
 }
 /** Company ID: el de la conexión; si no está, se pregunta a la cuenta y se guarda. */
 private function empresa(array $c,int $tenant):string{
  $id=(string)($this->db->one('SELECT company_id FROM agora_ghl_connections WHERE tenant_id=?',[$tenant])['company_id']??'');
  if($id!=='')return $id;
  $r=$this->llamar($c,fn(\GhlClient $cl):array=>$cl->location((string)$c['location_id']));
  $id=(string)($r['location']['companyId']??'');
  if(preg_match('/^[A-Za-z0-9_-]{1,64}$/D',$id))$this->db->run('UPDATE agora_ghl_connections SET company_id=? WHERE tenant_id=?',[$id,$tenant]);
  return $id;
 }
 private function enlazar(int $tenant,int $userId,string $externo):void{
  $this->db->run('DELETE FROM agora_user_links WHERE tenant_id=? AND (user_id=? OR external_user_id=?)',[$tenant,$userId,$externo]);
  $this->db->run('INSERT INTO agora_user_links(tenant_id,user_id,external_user_id) VALUES(?,?,?)',[$tenant,$userId,$externo]);
 }
 /** Vuelve a leer el equipo de la cuenta. Al hacerlo el motor vuelve a cifrar el token: hay que releer la conexión después (releer). */
 private function equipoAlDia(int $tenant):void{try{MotorMobile::sincronizar($this->db,$this->config,$tenant);}catch(\Throwable){}}
 private function releer(int $tenant):array{return \query('SELECT * FROM ghl_connections WHERE id=? AND tenant_id=?',[$tenant,MotorMobile::AGENCIA])->fetch()?:[];}
 /**
  * Crea (o enlaza si su correo ya está) a una persona de Ágora en la cuenta. $externo: la persona de la cuenta elegida a mano.
  * $sinCorreo (2.44.0, por defecto): la cuenta manda su correo de bienvenida a la dirección con que se crea el usuario y su API no
  * tiene forma de apagarlo (revisado en la documentación: el alta no lleva ningún campo para eso). Por eso se crea con una
  * dirección interna que no recibe correo (correoInterno) y se enlaza por id: la persona entra solo por Ágora.
  * Devuelve ['ok','accion'=>'creada'|'enlazada','mensaje'].
  */
 public function crear(int $tenant,array $u,?string $externo=null,bool $sinCorreo=true):array{
  $c=$this->conexion($tenant);if(!$c)return ['ok'=>false,'accion'=>null,'mensaje'=>'Esta subcuenta no está conectada con su cuenta: la persona se creó solo en Ágora.'];
  $links=new UserLinks($this->db);
  $buscar=function()use($links,$tenant,$u):?string{foreach($links->team($tenant) as $t)if($t['correo']!==''&&mb_strtolower($t['correo'])===mb_strtolower((string)$u['email']))return $t['id'];return null;};
  if(!$externo){$this->equipoAlDia($tenant);$c=$this->releer($tenant);$externo=$buscar();} // el equipo al día: así no se intenta crear a quien ya está en la cuenta
  [$rol,$permisos]=self::reparto((string)$u['role'],(bool)$u['active']);
  try{
   if($externo){
    try{$this->llamar($c,fn(\GhlClient $cl):array=>$cl->updateUser($externo,['role'=>$rol,'type'=>'account','permissions'=>$permisos]));
     $this->enlazar($tenant,(int)$u['id'],$externo);return ['ok'=>true,'accion'=>'enlazada','mensaje'=>'Ya estaba en la cuenta: quedó enlazada y con los permisos de su rol.'];}
    catch(\GhlApiException $e){if(!in_array($e->status,[400,404],true)||!preg_match('/not found|no existe/i',$e->detail))throw $e;} // el equipo guardado estaba viejo: se crea
   }
   $partes=preg_split('/\s+/u',trim((string)$u['name']));$nombre=array_shift($partes);$apellido=implode(' ',$partes);
   if($apellido==='')return ['ok'=>false,'accion'=>null,'mensaje'=>'La cuenta pide nombre y apellido. Cambia el nombre (por ejemplo «Ana Pérez») y usa «Crear en la cuenta».'];
   $empresa=$this->empresa($c,$tenant);if($empresa==='')return ['ok'=>false,'accion'=>null,'mensaje'=>'No se pudo saber a qué agencia pertenece la subcuenta. Revisa la conexión en Ajustes.'];
   $clave=self::claveAzar();
   try{$r=$this->llamar($c,fn(\GhlClient $cl):array=>$cl->createUser(['companyId'=>$empresa,'firstName'=>$nombre,'lastName'=>$apellido,'email'=>$sinCorreo?$this->correoInterno($tenant,$u):(string)$u['email'],'password'=>$clave,
    'type'=>'account','role'=>$rol,'locationIds'=>[(string)$c['location_id']],'permissions'=>$permisos,'platformLanguage'=>'es']+(!empty($u['phone'])?['phone'=>(string)$u['phone']]:[])));}
   catch(\GhlApiException $e){
    // La cuenta dice que el correo ya existe (otra subcuenta de la agencia o el equipo aún no se leyó): se enlaza en vez de fallar.
    if(!in_array($e->status,[400,409,422],true)||!preg_match('/email|correo/i',$e->detail))throw $e;
    $this->equipoAlDia($tenant);$c=$this->releer($tenant);$otro=$buscar();if(!$otro)return ['ok'=>false,'accion'=>null,'mensaje'=>'Ese correo ya tiene usuario en la cuenta, pero no en esta subcuenta. Agrégalo a la subcuenta desde la cuenta y pulsa «Actualizar equipo».'];
    $this->llamar($c,fn(\GhlClient $cl):array=>$cl->updateUser($otro,['role'=>$rol,'type'=>'account','permissions'=>$permisos]));
    $this->enlazar($tenant,(int)$u['id'],$otro);return ['ok'=>true,'accion'=>'enlazada','mensaje'=>'Ya estaba en la cuenta: quedó enlazada y con los permisos de su rol.'];
   }
   $id=(string)($r['id']??($r['user']['id']??''));
   if(!preg_match('/^[A-Za-z0-9_-]{1,80}$/D',$id))return ['ok'=>false,'accion'=>null,'mensaje'=>'La cuenta no confirmó la persona. Pulsa «Actualizar equipo» antes de repetirlo.'];
   $this->equipoAlDia($tenant);$this->enlazar($tenant,(int)$u['id'],$id);
   return ['ok'=>true,'accion'=>'creada','sinCorreo'=>$sinCorreo,'mensaje'=>$sinCorreo?'Creada en la cuenta con los permisos de su rol y enlazada, sin correo de bienvenida de la cuenta.':'Creada en la cuenta con los permisos de su rol y enlazada.'];
  }catch(\Throwable $e){return ['ok'=>false,'accion'=>null,'mensaje'=>$this->motivo($e,'El alta')];}
 }
 /** Ajusta en la cuenta los permisos de alguien ya enlazado. Sin enlace, no hace nada. */
 public function ajustar(int $tenant,array $u,?bool $activo=null,string $que='El cambio'):?array{
  $e=(new UserLinks($this->db))->forUser($tenant,$u);if(!$e)return null;
  $c=$this->conexion($tenant);if(!$c)return null;
  [$rol,$permisos]=self::reparto((string)$u['role'],$activo??(bool)$u['active']);
  try{$this->llamar($c,fn(\GhlClient $cl):array=>$cl->updateUser((string)$e['id'],['role'=>$rol,'type'=>'account','permissions'=>$permisos]));
   return ['ok'=>true,'mensaje'=>($activo??(bool)$u['active'])?'Permisos actualizados también en la cuenta.':'En la cuenta se le quitaron los permisos (sigue creada).'];}
  catch(\Throwable $x){return ['ok'=>false,'mensaje'=>$this->motivo($x,$que)];}
 }
 /** Ejecuta una tanda de la baja. Solo guarda el avance de la operación, sin copiar la lista de contactos. */
 public function baja(int $tenant,array $u,bool $reasignar,bool $esDueno):array{
  $id=(int)$u['id'];$llave='usuarios.baja.'.$id;$lock='agora-baja-usuario:'.$id;
  if(!(int)($this->db->one('SELECT GET_LOCK(?,0) AS ok',[$lock])['ok']??0))Http::fail('Ya se está procesando la baja de este usuario.',409);
  try{
   if(!$this->db->one('SELECT id FROM agora_users WHERE id=? AND local_tenant_id=?',[$id,$tenant]))Http::fail('El usuario ya fue eliminado.',404);
   $avance=$this->db->setting($tenant,$llave,null);
   $enlace=$this->db->one('SELECT external_user_id FROM agora_user_links WHERE tenant_id=? AND user_id=?',[$tenant,$id]);
   $c=$this->conexion($tenant);
   if(!$c){
    if($avance||$enlace||MotorMobile::conectada($this->db,$tenant)||(new UserLinks($this->db))->forUser($tenant,$u))
     Http::fail('La cuenta no está disponible. Restablece la conexión para completar la baja.',409);
    return $this->terminarBaja($tenant,$id,$llave,0,false);
   }
   if($avance&&$avance['reasignar']!==$reasignar){
    if($avance['total']||$avance['pendiente']||isset($avance['borrando']))Http::fail('La baja ya está en curso. Elige la misma opción de reasignación para continuar.',409);
    $avance['reasignar']=$reasignar;$this->db->saveSetting($tenant,$llave,$avance);
   }
   if($avance&&$avance['subcuenta']!==$c['location_id'])Http::fail('La conexión de la subcuenta cambió durante la baja.',409);
   if($avance&&$enlace&&$avance['externo']!==$enlace['external_user_id'])Http::fail('El enlace del usuario cambió durante la baja.',409);
   if(!$avance){
    $ext=$enlace['external_user_id']??null;
    if(!$ext){
     $r=$this->llamar($c,fn(\GhlClient $cl):array=>$cl->locationUsers($c['location_id']));
     if(!is_array($r['users']??null))Http::fail('La cuenta no confirmó la lista de usuarios.',424);
     $coinciden=array_values(array_filter($r['users'],fn($x)=>is_array($x)&&strcasecmp((string)($x['email']??''),(string)$u['email'])===0));
     if(count($coinciden)>1)Http::fail('Hay varias personas con ese correo. Verifica primero el enlace del usuario.',409);
     if(!$coinciden)return $this->terminarBaja($tenant,$id,$llave,0,false);
     $ext=$coinciden[0]['id']??null;
    }
    if(!is_string($ext)||!preg_match('/^[A-Za-z0-9_-]{1,80}$/D',$ext))Http::fail('La cuenta no confirmó la identidad de la persona.',424);
    if($this->db->one('SELECT 1 FROM agora_user_links WHERE external_user_id=? AND user_id<>?',[$ext,$id]))
     Http::fail('Esta persona también está enlazada a otro usuario de Ágora. Un dueño debe revisar sus accesos.',409);
    if(!$this->verificarBaja($c,$ext,$id,$esDueno))return $this->terminarBaja($tenant,$id,$llave,0,true);
    $avance=['externo'=>$ext,'subcuenta'=>$c['location_id'],'reasignar'=>$reasignar,'desde'=>time()-14*86400,'hasta'=>time()+1,'total'=>0,'pendiente'=>null];
    $this->db->saveSetting($tenant,$llave,$avance);
   }
   if($reasignar&&!isset($avance['borrando'])){
    if($this->repartirBaja($c,$tenant,$id,$llave,$avance))return ['ok'=>true,'pendiente'=>true,'reasignados'=>$avance['total']];
   }
   $ext=$avance['externo'];
   if($this->verificarBaja($c,$ext,$id,$esDueno)){
    $avance['borrando']=true;$this->db->saveSetting($tenant,$llave,$avance);
    $r=$this->llamar($c,fn(\GhlClient $cl):array=>$cl->deleteUser($ext));
    if($r!==[]&&($r['succeeded']??false)!==true)Http::fail('La cuenta no confirmó que se eliminó al usuario.',424);
   }elseif(!isset($avance['borrando']))Http::fail('El usuario dejó de aparecer en la cuenta durante la baja. Revisa sus asignaciones.',409);
   return $this->terminarBaja($tenant,$id,$llave,$avance['total'],true);
  }catch(\GhlCooldown $e){
   header('Retry-After: '.$e->retryAfter);Http::fail('La cuenta pidió una pausa. El avance se conserva.',429);
  }catch(\GhlApiException $e){
   if($e->status===429){header('Retry-After: '.max(30,$e->retryAfter));Http::fail('La cuenta pidió una pausa. El avance se conserva.',429);}
   Http::fail(in_array($e->status,[401,403],true)?'La cuenta rechazó la baja por permisos. Revisa la conexión.':'La cuenta detuvo la baja. Reintenta para continuar desde el último cambio confirmado.',424);
  }finally{$this->db->one('SELECT RELEASE_LOCK(?)',[$lock]);}
 }
 /** El borrado en la cuenta afecta al usuario completo. Comprueba en vivo que solo pertenezca a esta subcuenta. */
 private function verificarBaja(array $c,string $id,int $local,bool $esDueno):bool{
  try{$u=$this->llamar($c,fn(\GhlClient $cl):array=>$cl->user($id));}
  catch(\GhlApiException $e){if($e->status===404)return false;throw $e;}
  $roles=$u['roles']??[];
  if(($u['id']??null)!==$id||($roles['type']??null)!=='account'||($roles['locationIds']??null)!==[$c['location_id']])
   Http::fail('No se pudo confirmar que el usuario pertenezca únicamente a esta subcuenta. Un dueño debe revisar sus accesos.',409);
  if(!$esDueno&&($roles['role']??null)!=='user')Http::fail('Solo un dueño puede eliminar a alguien de Administración en la cuenta.',403);
  if(!empty($u['email'])&&$this->db->one('SELECT id FROM agora_users WHERE email=? AND id<>?',[$u['email'],$local]))
   Http::fail('Ese correo corresponde a otra persona en Ágora. Verifica el enlace antes de eliminar.',409);
  return true;
 }
 private function repartirBaja(array $c,int $tenant,int $id,string $llave,array &$avance):bool{
  $origen=$avance['externo'];
  if($avance['pendiente'])$this->confirmarReparto($c,$tenant,$llave,$avance);
  $f=[['field'=>'assignedTo','operator'=>'eq','value'=>$origen],
      ['field'=>'dateAdded','operator'=>'range','value'=>['gt'=>gmdate('Y-m-d\TH:i:s\Z',$avance['desde']-1),'lt'=>gmdate('Y-m-d\TH:i:s\Z',$avance['hasta'])]]];
  $r=$this->llamar($c,fn(\GhlClient $cl):array=>$cl->searchContacts($c['location_id'],$f,1,3,null,[['field'=>'dateAdded','direction'=>'desc']]));
  $contactos=$r['contacts']??null;
  if(!is_array($contactos)||count($contactos)>3||(!$contactos&&(int)($r['total']??0)>0))Http::fail('La cuenta no confirmó la búsqueda de leads.',424);
  if(!$contactos)return false;
  $equipo=$this->db->all("SELECT id,email FROM agora_users WHERE local_tenant_id=? AND id<>? AND active=1 AND role='EJECUTIVO' ORDER BY id",[$tenant,$id]);
  $enlaces=(new UserLinks($this->db))->forUsers($tenant,$equipo);
  $vivos=$this->llamar($c,fn(\GhlClient $cl):array=>$cl->locationUsers($c['location_id']));
  if(!is_array($vivos['users']??null))Http::fail('La cuenta no confirmó el equipo para el reparto.',424);
  $destinos=array_values(array_intersect(array_diff(array_unique(array_column($enlaces,'id')),[$origen]),array_column($vivos['users'],'id')));
  if(!$destinos)Http::fail('Hace falta al menos un ejecutivo activo y enlazado en esta subcuenta para repartir los leads.',409);
  foreach($contactos as $ct){
   $cid=$ct['id']??'';$fecha=strtotime((string)($ct['dateAdded']??''));
   if(!is_string($cid)||!preg_match('/^[A-Za-z0-9_-]{1,80}$/D',$cid)||($ct['locationId']??null)!==$c['location_id']
    ||($ct['assignedTo']??null)!==$origen||$fecha===false||$fecha<$avance['desde']||$fecha>=$avance['hasta'])
    Http::fail('La cuenta devolvió un lead fuera del reparto solicitado. Se detuvo la baja.',424);
   $destino=$destinos[$avance['total']%count($destinos)];
   $avance['pendiente']=['id'=>$cid,'destino'=>$destino];$this->db->saveSetting($tenant,$llave,$avance);
   $this->confirmarReparto($c,$tenant,$llave,$avance);
  }
  return true;
 }
 private function confirmarReparto(array $c,int $tenant,string $llave,array &$avance):void{
  ['id'=>$id,'destino'=>$destino]=$avance['pendiente'];
  $r=$this->llamar($c,fn(\GhlClient $cl):array=>$cl->contact($id));$ct=$r['contact']??[];
  if(($ct['id']??null)!==$id||($ct['locationId']??null)!==$c['location_id'])Http::fail('La cuenta no confirmó ese lead.',424);
  if(($ct['assignedTo']??null)===$avance['externo']){
   $r=$this->llamar($c,fn(\GhlClient $cl):array=>$cl->updateContact($id,['assignedTo'=>$destino]));$ct=$r['contact']??[];
   if(($ct['id']??null)!==$id||($ct['assignedTo']??null)!==$destino)Http::fail('La cuenta no confirmó la nueva asignación.',424);
  }
  if(($ct['assignedTo']??null)===$destino)$avance['total']++;
  $avance['pendiente']=null;$this->db->saveSetting($tenant,$llave,$avance);
 }
 private function terminarBaja(int $tenant,int $id,string $llave,int $total,bool $cuenta):array{
  $this->db->transaction(function()use($tenant,$id,$llave){
   (new Borrado($this->db))->usuario($tenant,$id);
   $this->db->run('DELETE FROM agora_settings WHERE tenant_id=? AND setting_key=?',[$tenant,$llave]);
  });
  return ['ok'=>true,'pendiente'=>false,'reasignados'=>$total,'eliminadoEnCuenta'=>$cuenta];
 }
 /**
  * 2.44.0 · Dirección con la que se crea a la persona en la cuenta para que no le llegue su correo de bienvenida.
  * Dominio: config['cuenta_correo_dominio'] (un dominio o subdominio SIN buzón; por defecto sin-correo.agoradigital.app).
  * Única por subcuenta y persona, y estable (repetir el alta da la misma).
  */
 public function correoInterno(int $tenant,array $u):string{
  $d=mb_strtolower(trim((string)($this->config['cuenta_correo_dominio']??'')));
  if(!preg_match('/^(?=.{3,120}$)([a-z0-9-]+\.)+[a-z]{2,}$/D',$d))$d='sin-correo.agoradigital.app';
  return 'agora-t'.$tenant.'-u'.(int)$u['id'].'@'.$d;
 }
 /** Clave fuerte al azar para la cuenta (nunca se guarda ni se muestra). */
 private static function claveAzar():string{$a='ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';$s='';for($i=0;$i<20;$i++)$s.=$a[random_int(0,strlen($a)-1)];return $s.'#'.random_int(10,99).'Aa';}
}
