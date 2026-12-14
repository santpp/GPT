<?php
/* © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt. */
declare(strict_types=1);
namespace Agora\Services;

use Agora\Core\{DB,Http,MotorMobile};
use Agora\Security\Auth;

/** El disparador recibe el enlace de esta emisión, sin escribirlo en un campo compartido del contacto. */
final class FlujoFirma {
 private const SETTING='contratos.flujoFirma';
 private const HOST='https://services.leadconnectorhq.com';

 public function __construct(private DB $db,private Auth $auth){}

 private function configurado(int $tenant):?array{
  $d=$this->db->setting($tenant,self::SETTING,null);
  return is_array($d)?$d:null;
 }

 public function activo(int $tenant):bool{return $this->configurado($tenant)!==null;}

 private static function ruta(string $url,string $location):?string{
  $prefix=self::HOST.'/hooks/'.$location.'/webhook-trigger/';
  if(!preg_match('/^[A-Za-z0-9_-]{1,80}$/D',$location)||!str_starts_with($url,$prefix)
   ||!preg_match('/^[A-Za-z0-9_-]{16,120}$/D',substr($url,strlen($prefix))))return null;
  return substr($url,strlen(self::HOST));
 }

 private function flujos(array $connection):array{
  require_once dirname(__DIR__,3).'/motor/src/WhatsappFlows.php';
  try{$rows=(new \WhatsappFlows())->account($connection);}
  catch(\FlowProblem $e){if($e->retryAfter)header('Retry-After: '.$e->retryAfter);Http::fail($e->getMessage(),$e->httpStatus);}
  return array_values(array_filter($rows,fn($row)=>$row['estado']==='publicado'));
 }

 public function configurar(int $tenant,string $method,array $body):array{
  $actual=$this->configurado($tenant);
  if($method==='GET'){
   $connection=MotorMobile::conexion($this->db,$this->auth->config,$tenant);
   return ['flujo'=>$actual['flujo']??null,'nombre'=>$actual['nombre']??null,'flujos'=>$this->flujos($connection)];
  }
  $id=Http::text($body,'flujo',80,false);
  $config=null;
  if($id!==''){
   $connection=MotorMobile::conexion($this->db,$this->auth->config,$tenant);
   $location=(string)$connection['location_id'];
   $lista=array_column($this->flujos($connection),'nombre','id');
   if(!isset($lista[$id]))Http::fail('Elige un flujo publicado de esta subcuenta.',422);
   $url=Http::text($body,'disparador',350,false);
   if($url===''){
    if(($actual['flujo']??null)!==$id||($actual['location']??null)!==$location)Http::fail('Pega la dirección del disparador entrante del flujo elegido.',422);
    $cifrado=$actual['cifrado'];
   }else{
    if(self::ruta($url,$location)===null)Http::fail('Usa la dirección del disparador entrante de esta subcuenta.',422);
    $cifrado=(new TokenVault($this->auth->config))->seal($url,$tenant,'firma:'.$location);
   }
   $config=['flujo'=>$id,'nombre'=>$lista[$id],'location'=>$location,'cifrado'=>$cifrado];
  }
  $this->db->saveSetting($tenant,self::SETTING,$config);
  $this->auth->tenant=$tenant;
  $this->auth->audit('agencia.flujo_firma','agencia',(string)$tenant,['flujo'=>$config['flujo']??null]);
  return ['flujo'=>$config['flujo']??null,'nombre'=>$config['nombre']??null];
 }

 /** Envía la estructura del evento al editor del flujo con valores ficticios. */
 public function enviarMuestra(int $tenant,array $body):array{
  $url=Http::text($body,'disparador',350);
  $connection=MotorMobile::conexion($this->db,$this->auth->config,$tenant);
  $ruta=self::ruta($url,(string)$connection['location_id']);
  if($ruta===null)Http::fail('Usa la dirección del disparador entrante de esta subcuenta.',422);
  $this->auth->rate('flujo-firma-muestra:'.$tenant,5,60);
  $resultado=$this->enviar($ruta,self::evento(
   'muestra-'.bin2hex(random_bytes(8)),'contrato-de-muestra',1,'convenio','contacto-de-muestra',
   'muestra-firma@example.invalid','https://example.invalid/firmar',gmdate('Y-m-d H:i:s',time()+7*86400)
  ));
  if($resultado['estado']!=='aceptado')Http::fail($resultado['estado']==='rechazado'
   ?'El disparador rechazó la muestra. Abre el disparador en el editor, copia su dirección y vuelve a intentar.'
   :'No pudimos confirmar la muestra. Busca una solicitud nueva en el disparador antes de repetir.',424);
  $this->auth->tenant=$tenant;
  $this->auth->audit('agencia.flujo_firma_muestra','agencia',(string)$tenant);
  return ['ok'=>true];
 }

 private static function evento(string $evento,string $contrato,int $version,string $tipo,string $contacto,string $correo,string $enlace,string $vence):array{
  return ['eventoId'=>$evento,'contratoId'=>$contrato,'version'=>$version,'tipo'=>$tipo,'contactoId'=>$contacto,
   'correo'=>$correo,'enlace'=>$enlace,'vence'=>$vence];
 }

 public function solicitar(int $tenant,array $contrato,string $enlace,string $vence,string $evento,string $tipo):?array{
  $cfg=$this->configurado($tenant);
  if(!$cfg)return null;
  $cliente=$contrato['cliente'];
  $id=$cliente['contact_id']??'';
  if(!is_string($id)||!preg_match('/^[A-Za-z0-9_-]{1,80}$/D',$id))return ['estado'=>'omitido','motivo'=>'El documento no está vinculado a un contacto de la cuenta.'];
  try{
   $connection=MotorMobile::conexion($this->db,$this->auth->config,$tenant);
   $location=(string)$connection['location_id'];
   if($cfg['location']!==$location||$connection['status']!=='connected')return ['estado'=>'omitido','motivo'=>'Revisa el flujo de firma de esta subcuenta.'];
   $url=(new TokenVault($this->auth->config))->open($cfg['cifrado'],$tenant,'firma:'.$location);
   $ruta=self::ruta($url,$location);
   if($ruta===null)return ['estado'=>'omitido','motivo'=>'Revisa el disparador del flujo de firma.'];
   // El flujo busca por correo. Solo puede recibir el enlace si la cuenta devuelve una coincidencia inequívoca.
   $gateway=new \GhlGateway();
   $filtros=[['field'=>'email','operator'=>'eq','value'=>$cliente['correo']]];
   $r=$gateway->execute($connection,fn(\GhlClient $client)=>$client->searchContacts($location,$filtros,1,2),false,true);
   $items=$r['contacts']??null;
   if(!is_array($items)||!array_is_list($items))return ['estado'=>'omitido','motivo'=>'La cuenta no devolvió resultados de contacto que se pudieran verificar.'];
   $ct=$items[0]??[];
   $varias=count($items)>1||(int)($r['total']??$r['meta']['total']??0)>1;
   if($varias||($ct['id']??null)!==$id||($ct['locationId']??$location)!==$location
    ||strcasecmp(trim((string)($ct['email']??'')),$cliente['correo'])!==0){
    // Cuando no hay una coincidencia clara, la ficha por ID permite distinguir un correo cambiado de una búsqueda incompleta.
    try{$ct=$gateway->execute($connection,fn(\GhlClient $client)=>$client->contact($id),false,true)['contact']??[];}
    catch(\GhlApiException $e){if($e->status!==404)throw $e;$ct=[];}
    if(($ct['id']??null)!==$id||($ct['locationId']??null)!==$location)
     return ['estado'=>'omitido','motivo'=>'La ficha vinculada ya no está disponible en esta subcuenta.'];
    $motivo=$this->verificarFicha($tenant,$ct,$cliente['correo']);
    if($motivo)return ['estado'=>'omitido','motivo'=>$motivo];
    return ['estado'=>'omitido','motivo'=>$varias
     ?'Hay varias fichas con el correo del firmante. Revisa los duplicados en Contactos.'
     :'El correo coincide con la ficha, pero la búsqueda de la cuenta no confirmó que sea la única coincidencia.'];
   }
   $motivo=$this->verificarFicha($tenant,$ct,$cliente['correo']);
   if($motivo)return ['estado'=>'omitido','motivo'=>$motivo];
  }catch(\Throwable){return ['estado'=>'omitido','motivo'=>'No se pudo confirmar la conexión o la ficha para el flujo de firma.'];}

  return $this->enviar($ruta,self::evento($evento,$contrato['uid'],$contrato['contractVersion'],$tipo,$id,$cliente['correo'],$enlace,$vence));
 }

 private function verificarFicha(int $tenant,array $contacto,string $correo):?string{
  if($this->auth->assignedOnly()){
   $yo=(new UserLinks($this->db))->forUser($tenant,$this->auth->user)['id']??null;
   if(!$yo||($contacto['assignedTo']??null)!==$yo)return 'La ficha vinculada está fuera de tu alcance para el envío automático.';
  }
  $guardado=trim((string)($contacto['email']??''));
  if($guardado==='')return 'La ficha vinculada no tiene un correo principal. Agrégalo en Contactos para usar el envío automático.';
  if(strcasecmp($guardado,$correo)!==0)return 'El correo principal de la ficha vinculada es distinto del correo del firmante. Revisa los datos en Contactos.';
  return null;
 }

 private function enviar(string $ruta,array $evento):array{
  $base=self::HOST;
  $fake=getenv('AGORA_GHL_FAKE');
  if(getenv('APP_ENV')==='development'&&preg_match('~^http://127\.0\.0\.1:\d+$~D',(string)$fake))$base=$fake;
  try{
   $json=json_encode($evento,JSON_THROW_ON_ERROR);
   $ch=curl_init($base.$ruta);
   curl_setopt_array($ch,[CURLOPT_POST=>true,CURLOPT_POSTFIELDS=>$json,CURLOPT_HTTPHEADER=>['Content-Type: application/json'],
    CURLOPT_FOLLOWLOCATION=>false,CURLOPT_CONNECTTIMEOUT=>4,CURLOPT_TIMEOUT=>8,
    CURLOPT_WRITEFUNCTION=>static fn($ch,string $data):int=>strlen($data)]);
   $ok=curl_exec($ch);
   $status=(int)curl_getinfo($ch,CURLINFO_RESPONSE_CODE);
   curl_close($ch);
  }catch(\Throwable){$ok=false;$status=0;}
  if($ok&&$status>=200&&$status<300)return ['estado'=>'aceptado'];
  if($status>=300&&$status<500)return ['estado'=>'rechazado','motivo'=>'La cuenta no aceptó el disparo. Revisa el flujo publicado y su configuración.'];
  return ['estado'=>'incierto','motivo'=>'No se pudo confirmar el disparo. Revisa el historial de la automatización antes de volver a enviar.'];
 }
}
