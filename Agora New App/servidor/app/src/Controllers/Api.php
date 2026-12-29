<?php
/* © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt. */
declare(strict_types=1);
namespace Agora\Controllers;
use Agora\Core\{DB,Http};use Agora\Security\Auth;use Agora\Services\{Records,Metrics};
final class Api {
 public Auth $a;public Users $u;public Agency $ag;public Workspace $w;public Contracts $c;public Records $r;public Metrics $metrics;public Personalizar $per;
 public function __construct(public DB $db,public array $config){$this->a=new Auth($db,$config);$this->u=new Users($db,$this->a);$this->ag=new Agency($db,$this->a);$this->w=new Workspace($db,$this->a);$this->c=new Contracts($db,$this->a);$this->r=$this->w->records;$this->metrics=new Metrics($db,$this->a);$this->per=new Personalizar($db,$this->a);}
 public function dispatch(string $p,string $m,array $b):mixed{
  if($m==='GET'&&$p==='health')return ['status'=>'ok','version'=>'2.50.25'];
  if($m==='GET'&&$p==='session/csrf')return ['csrf'=>$this->a->csrf()];
  if($m==='GET'&&$p==='status')return ['maintenance'=>false];
  if($m==='POST'&&$p==='login')return $this->a->login($b);
  // 2.14.0 · Código por correo al entrar y «¿Olvidaste tu clave?» (sin sesión).
  if($m==='POST'&&$p==='login/codigo')return $this->a->loginCodigo($b);
  if($m==='POST'&&$p==='login/reenviar')return $this->a->loginReenviar($b);
  // 2.47.0 · Entrar con Google (solo usuarios ya creados; se activa con google_client_id en config.php).
  if($m==='GET'&&$p==='login/opciones')return (new \Agora\Security\Acceso($this->db,$this->a,$this->config))->opciones();
  if($m==='POST'&&$p==='login/google')return (new \Agora\Security\Acceso($this->db,$this->a,$this->config))->google($b);
  if($m==='POST'&&$p==='clave/olvido')return $this->a->olvido($b);
  if($m==='POST'&&$p==='clave/restablecer')return $this->a->restablecer($b);
  // 2.32.0 · Entrar con huella o rostro (sin sesión): reto y comprobación de la firma del equipo.
  if($m==='POST'&&$p==='biometria/opciones-entrar')return (new \Agora\Security\Biometria($this->db,$this->a,$this->config))->opcionesEntrar();
  if($m==='POST'&&$p==='biometria/entrar')return (new \Agora\Security\Biometria($this->db,$this->a,$this->config))->entrar($b);
  if(($p==='sign/pdf'||preg_match('~^sign/pdf/[a-z0-9-]{1,60}\.pdf$~D',$p))&&$m==='GET')$this->c->publicPdf(); // 2.38.7 · también con nombre de archivo (adjuntos) // 2.36.0 · el PDF del convenio desde el enlace del cliente
  if($p==='sign'&&in_array($m,['GET','POST']))return $this->c->publicSign($m,$b);
  if($p==='factura-publica'&&$m==='GET'){$this->a->rate('factura-publica:'.Auth::ipCliente(),60,600);return (new Facturacion($this->db,$this->a,$this->config))->publica((string)($_GET['t']??''));} // 2.20.0
  $this->a->requireUser();
  if($m==='POST'&&$p==='logout')return $this->a->logout();
  // 2.32.0 · Activar, ver y quitar la huella de mis equipos (con sesión; cada quien solo las suyas).
  if($p==='biometria'||$p==='biometria/opciones'){$bio=new \Agora\Security\Biometria($this->db,$this->a,$this->config);
   if($m==='GET'&&$p==='biometria')return $bio->lista();if($m==='POST'&&$p==='biometria/opciones')return $bio->opcionesRegistro();
   if($m==='POST'&&$p==='biometria')return $bio->registrar($b);if($m==='DELETE'&&$p==='biometria')return $bio->borrar($b);}
  // 2.34.0 · Avisos push (teléfono y escritorio): cada quien sus equipos.
  if($p==='push/clave'&&$m==='GET'){$this->a->requireUser();return ['clave'=>\Agora\Services\Push::clavePublica($this->config)];}
  if($p==='push'){$this->a->requireUser();
   if($m==='GET')return ['equipos'=>\Agora\Services\Push::lista($this->db,(int)$this->a->user['id'])];
   if($m==='POST')return \Agora\Services\Push::suscribir($this->db,$this->a->user,$b);
   if($m==='DELETE')return \Agora\Services\Push::quitar($this->db,$this->a->user,$b);}
  if($p==='push/probar'&&$m==='POST'){
   $this->a->requireUser();$this->a->rate('push-probar:'.$this->a->user['id'],5,600);
   $equipoId=isset($b['equipoId'])?Http::integer($b['equipoId'],1,PHP_INT_MAX):null;
   $pruebaId=$b['pruebaId']??null;
   if($pruebaId!==null&&($equipoId===null||!is_string($pruebaId)||!preg_match('/\A[a-f0-9]{32}\z/',$pruebaId)))Http::fail('Prueba de aviso inválida.',422);
   return \Agora\Services\Push::probar($this->db,$this->config,$this->a->user,$equipoId,$pruebaId);
  }
  // 2.31.0 · «Entrar como» (solo dueños)
  if($p==='agency/entrar-como'&&$m==='GET')return $this->a->entrarComo('lista',[]);
  if($p==='agency/entrar-como'&&$m==='POST')return $this->a->entrarComo('iniciar',$b);
  if($p==='entrar-como/salir'&&$m==='POST')return $this->a->entrarComo('salir',[]);
  if($m==='GET'&&$p==='yo')return ['usuario'=>$this->a->publicUser($this->a->user)];
  if($m==='GET'&&$p==='me')return $this->a->me();
  if($m==='POST'&&$p==='clave')return $this->u->password($b);
  if($m==='POST'&&$p==='clave/temporal')return $this->u->claveTemporal($b); // 2.39.0 · crear la clave propia al entrar con una temporal
  if($p==='profile'&&in_array($m,['GET','PUT']))return $this->u->profile($m,$b);
  if($p==='ui/texts'&&in_array($m,['GET','PUT','DELETE']))return $this->ag->texts($m,$b);
  if($p==='workspace/connections'&&$m==='GET')return ['items'=>array_map(fn($t)=>['id'=>(int)$t['id'],'name'=>$t['subaccount'],'currency'=>$t['currency']],$this->a->tenants()),'reason'=>null];
  if($p==='workspace/active'&&$m==='POST'){$id=Http::integer($b['connectionId']??0,1,PHP_INT_MAX);$this->a->authorizeTenant($id);if(!$this->a->viewer)$this->db->run('UPDATE agora_sessions SET active_tenant_id=? WHERE token_hash=?',[$id,$this->a->session['token_hash']]);return ['ok'=>true,'accountId'=>$id];}
  // 2.14.0 · Correo de Ágora: por qué subcuenta salen los correos del ERP. Solo el dueño (Master).
  if($p==='agency/correo'&&in_array($m,['GET','PUT'],true))return $this->ag->correo($m,$b);
  if($p==='agency/correo/probar'&&$m==='POST')return $this->ag->correoProbar();
  // 2.50.12 · Google: datos de la aplicación (dueño Master) y Google Meet de cada subcuenta.
  if(in_array($p,['agency/google','agency/accounts/meet','workspace/meet'],true)&&!in_array($m,['GET','PUT'],true))Http::fail('Método no permitido.',405);
  if($p==='agency/google'||$p==='agency/accounts/meet'||$p==='workspace/meet'||$p==='workspace/meet/sala'||$p==='google/conectar'){
   $goo=new \Agora\Services\GoogleCuenta($this->db,$this->a,$this->config);
   if($p==='agency/google')return $goo->agencia($m,$b);
   if($p==='agency/accounts/meet'){$this->a->agency();$id=Http::integer($b['id']??$_GET['id']??0,1,PHP_INT_MAX);$this->a->authorizeTenant($id,true);return $goo->subcuenta($id,$m,$b,'/agencia/subcuenta/'.$id);}
   if($p==='workspace/meet'){$id=$this->a->workspace();$this->a->manage();return $goo->subcuenta($id,$m,$b,'/ajustes');}
   if($m!=='POST')Http::fail('Método no permitido.',405);
   if($p==='google/conectar')return $goo->conectar($b);
   $id=$this->a->workspace();$this->a->permit('conversaciones.atender');return $goo->sala($id);
  }
  // 2.17.0 · Borrar una subcuenta (solo el dueño Master): primero se pide una operación aritmética firmada y luego se borra todo lo suyo.
  if($p==='agency/accounts/borrar/desafio'&&$m==='POST'){$this->a->master();$id=Http::integer($b['id']??0,1,PHP_INT_MAX);$t=$this->a->authorizeTenant($id,true);return \Agora\Security\Desafio::crear((string)$this->a->config['app_key'],'borrar-subcuenta',(string)$id,(int)$this->a->user['id'])+['nombre'=>$t['name']??''];}
  if($p==='agency/accounts'&&$m==='DELETE'){
   $this->a->master();$id=Http::integer($b['id']??0,1,PHP_INT_MAX);$this->a->authorizeTenant($id,true);
   \Agora\Security\Desafio::comprobar((string)$this->a->config['app_key'],'borrar-subcuenta',(string)$id,(int)$this->a->user['id'],$b['token']??null,$b['respuesta']??null);
   $r=(new \Agora\Services\Borrado($this->db))->subcuenta($id);$this->a->tenant=null;
   $this->a->audit('subcuenta.borrada','agencia',(string)$id,['detalle'=>'Se borró la subcuenta «'.$r['nombre'].'» y todos sus datos','filas'=>array_sum($r['filas'])]);
   return ['ok'=>true,'id'=>$id,'nombre'=>$r['nombre']];
  }
  if($p==='agency/accounts/flujo-firma'&&in_array($m,['GET','PUT','POST'],true)){
   $this->a->agency();$id=Http::integer($b['id']??$_GET['id']??0,1,PHP_INT_MAX);$this->a->authorizeTenant($id,true);
   $firma=new \Agora\Services\FlujoFirma($this->db,$this->a);
   return $m==='POST'?$firma->enviarMuestra($id,$b):$firma->configurar($id,$m,$b);
  }
  // 2.35.0 · Interruptor de módulos por subcuenta (solo dueños). PUT {id, apagados:[ids]}.
  if($p==='agency/accounts/modulos'&&in_array($m,['GET','PUT'],true)){$this->a->agency();$id=Http::integer($b['id']??$_GET['id']??0,1,PHP_INT_MAX);$this->a->authorizeTenant($id,true);
   if($m==='GET')return ['id'=>$id,'apagados'=>\Agora\Security\Modulos::deAgencia($this->db,$id),'fijos'=>\Agora\Security\Modulos::FIJOS,'plantilla'=>\Agora\Services\Plantillas::de($this->db,$id),'plantillas'=>\Agora\Services\Plantillas::opciones(),'formatoVenta'=>\Agora\Services\FormatosVenta::id($this->db,$id),'formatosVenta'=>\Agora\Services\FormatosVenta::opciones()];
   // 2.37.0 · Con Contratos encendido, la subcuenta necesita su plantilla de contrato.
   $pl=array_key_exists('plantilla',$b)?\Agora\Services\Plantillas::limpiar($b['plantilla']):\Agora\Services\Plantillas::de($this->db,$id);
   if(is_array($b['apagados']??null)&&!in_array('convenios',$b['apagados'],true)&&!$pl)Http::fail('Elige la plantilla de contrato que usará esta subcuenta.',422);
   $antes=\Agora\Security\Modulos::deAgencia($this->db,$id);$l=\Agora\Security\Modulos::guardarAgencia($this->db,$id,$b['apagados']??null);
   if(array_key_exists('plantilla',$b)){$this->db->saveSetting($id,'contratos.plantilla',$pl);}
   if(array_key_exists('formatoVenta',$b))$this->db->saveSetting($id,\Agora\Services\FormatosVenta::AJUSTE,\Agora\Services\FormatosVenta::limpiar($b['formatoVenta'])); // 2.50.21
   $this->db->run('UPDATE agora_tenants SET revision=revision+1 WHERE id=?',[$id]);$this->a->tenant=$id;
   $this->a->audit('agencia.modulos','agencia',(string)$id,['apagados'=>array_values(array_diff($l,$antes)),'encendidos'=>array_values(array_diff($antes,$l))]);
   return ['ok'=>true,'id'=>$id,'apagados'=>$l,'plantilla'=>\Agora\Services\Plantillas::de($this->db,$id),'formatoVenta'=>\Agora\Services\FormatosVenta::id($this->db,$id)];}
  // 2.50.21 · Clientes de StreamingNet desde su planilla: solo dueños y solo en la subcuenta con ese formulario de venta.
  if($p==='agency/accounts/clientes-streamingnet'&&in_array($m,['GET','POST'],true)){$this->a->agency();$id=Http::integer($b['id']??$_GET['id']??0,1,PHP_INT_MAX);$this->a->authorizeTenant($id,true);$this->a->tenant=$id;
   return (new MigracionStreamingNet($this->db,$this->a,$this->r))->route($m,$b);}
  // 2.50.25 · Une productos duplicados de StreamingNet: solo dueños, desde Agencia.
  if($p==='agency/accounts/productos-streamingnet'&&$m==='POST'){$this->a->agency();$id=Http::integer($b['id']??0,1,PHP_INT_MAX);$this->a->authorizeTenant($id,true);$this->a->tenant=$id;
   return (new \Agora\Services\UnirProductos($this->db,$this->a,$this->r))->route($b);}
  if($p==='agency/accounts'&&in_array($m,['GET','POST','PUT']))return $this->ag->accounts($m,$b);
  if($p==='agency/billing'&&$m==='PUT')return $this->ag->billing($b);
  if($p==='agency/accounts/conexion/probar'&&$m==='POST')return $this->ag->ghlTest($b);
  if($p==='agency/team'&&in_array($m,['GET','POST','PUT']))return $m==='GET'?$this->u->listing(true):$this->u->save($b,true,$m==='PUT');
  if($p==='agency/activity'&&$m==='GET')return $this->ag->audit(true);
  if($p==='agency/accesos'&&$m==='GET')return $this->ag->accesos(); // 2.18.15: accesos con código (solo dueños)
  // 2.20.0 · Notificaciones de cada persona (la campana de arriba). GET ?desde=id trae las nuevas; POST notificaciones/leidas las marca.
  if($p==='notificaciones'&&$m==='GET'){$u=$this->a->requireUser();$desde=max(0,(int)($_GET['desde']??0));
   $rows=$this->db->all('SELECT id,tipo,titulo,texto,enlace,tenant_id,created_at,leida_at FROM agora_notifications WHERE user_id=? AND id>? ORDER BY id DESC LIMIT 30',[$u['id'],$desde]);
   // 2.50.22 · Un lead o un mensaje sin leer no se pierde debajo de otros avisos: se suman aunque no estén entre los 30 últimos (primero los leads).
   if(count($rows)===30){$rows=array_merge($rows,$this->db->all("SELECT id,tipo,titulo,texto,enlace,tenant_id,created_at,leida_at FROM agora_notifications WHERE user_id=? AND id>? AND id<? AND leida_at IS NULL AND tipo<>'tarea' ORDER BY (tipo='lead') DESC,id DESC LIMIT 20",[$u['id'],$desde,(int)$rows[29]['id']]));usort($rows,fn($x,$y)=>(int)$y['id']<=>(int)$x['id']);}
   $n=(int)($this->db->one('SELECT COUNT(*) n FROM agora_notifications WHERE user_id=? AND leida_at IS NULL',[$u['id']])['n']??0);
   return ['items'=>array_map(fn($r)=>['id'=>(int)$r['id'],'tipo'=>$r['tipo'],'titulo'=>$r['titulo'],'texto'=>$r['texto'],'enlace'=>$r['enlace'],'subcuenta'=>$r['tenant_id']?(int)$r['tenant_id']:null,'fecha'=>gmdate('c',strtotime($r['created_at'].' UTC')),'leida'=>$r['leida_at']!==null],$rows),'noLeidas'=>$n];}
  if($p==='notificaciones/leidas'&&$m==='POST'){$u=$this->a->requireUser();
   $ids=array_values(array_filter(array_map('intval',is_array($b['ids']??null)?array_slice($b['ids'],0,200):[]),fn($x)=>$x>0));
   if(($b['todas']??false)===true)$this->db->run('UPDATE agora_notifications SET leida_at=UTC_TIMESTAMP() WHERE user_id=? AND leida_at IS NULL',[$u['id']]);
   elseif($ids){$ph=implode(',',array_fill(0,count($ids),'?'));$this->db->run("UPDATE agora_notifications SET leida_at=UTC_TIMESTAMP() WHERE user_id=? AND leida_at IS NULL AND id IN ($ph)",array_merge([$u['id']],$ids));}
   else Http::fail('Indica qué notificaciones marcar como leídas.',422);
   return ['ok'=>true];}
  // 2.19.0 · Bitácora de errores: cualquiera con sesión reporta; solo los dueños ven y marcan.
  // 2.50.13 · Fallos de la pantalla: quedan en Agencia → Errores y reportes, como los del servidor.
  if($p==='diagnostico/errores'){if($m!=='POST')Http::fail('Método no permitido.',405);return (new Bitacora($this->db,$this->a))->pantalla($b);}
  if($p==='reportes'&&$m==='POST')return (new Bitacora($this->db,$this->a))->reportar($b);
  if($p==='agency/errores'&&$m==='GET')return (new Bitacora($this->db,$this->a))->listar();
  if($p==='agency/errores/reporte'&&$m==='PUT')return (new Bitacora($this->db,$this->a))->estado($b);
  if($p==='agency/errores/diccionario'&&$m==='GET')return (new Bitacora($this->db,$this->a))->diccionario();
  if($p==='agency/consolidado'&&$m==='GET')return \Agora\Widgets\Widgets::consolidado($this); // 2.18.0
  // 2.1.17 · gestión unificada de usuarios (Master y Superadmin editan a cualquiera a su alcance)
  if(str_starts_with($p,'agency/usuarios'))return (new UsuariosAgencia($this->db,$this->a))->route($p,$m,$b);
  // 2.17.0 · Desde Agencia: borrar un usuario de una subcuenta (con la operación aritmética firmada).
  if(in_array($p,['agency/users/borrar/desafio','agency/users/borrar'],true)&&$m==='POST'){
   $this->a->agency();$id=Http::integer($b['accountId']??0,1,PHP_INT_MAX);$this->a->authorizeTenant($id,true);$this->a->tenant=$id;$u=$this->usuarioBorrable(Http::integer($b['userId']??0,1,PHP_INT_MAX));$key=(string)$this->a->config['app_key'];
   if(str_ends_with($p,'desafio'))return \Agora\Security\Desafio::crear($key,'borrar-usuario',(string)$u['id'],(int)$this->a->user['id'])+['nombre'=>$u['name']];
   \Agora\Security\Desafio::comprobar($key,'borrar-usuario',(string)$u['id'],(int)$this->a->user['id'],$b['token']??null,$b['respuesta']??null);
   return $this->retirarUsuario($u,$b);
  }
  if($p==='agency/users'){$this->a->agency();$id=Http::integer($b['accountId']??$_GET['accountId']??0,1,PHP_INT_MAX);$this->a->authorizeTenant($id,true);$this->a->tenant=$id;if($m==='GET')return $this->u->listing(false);if($m==='POST')return $this->invitarPersona($b);/* 2.24.0: desde Agencia también por invitación, sin clave */if($m==='DELETE')return $this->u->revoke(Http::integer($b['userId']??$_GET['userId']??0,1,PHP_INT_MAX));}
  // 2.25.0 · Agencia → subcuenta: plantillas de WhatsApp (ver, guardar el número y comprobar con la cuenta).
  if($p==='agency/accounts/whatsapp'){$this->a->agency();$id=Http::integer($b['accountId']??$_GET['accountId']??0,1,PHP_INT_MAX);$this->a->authorizeTenant($id,true);
   // 2.27.0: GET = flujos elegidos; POST {buscar} = flujos de la cuenta; PUT {flujos:[{id,nombre,texto}]} = guardar la elección.
   if($m==='GET')return \Agora\Core\MotorMobile::whatsapp($this->db,$this->config,$id,'ver');
   if($m==='POST')return \Agora\Core\MotorMobile::whatsapp($this->db,$this->config,$id,'buscar',$b);
   if($m==='PUT'){$r=\Agora\Core\MotorMobile::whatsapp($this->db,$this->config,$id,'guardar',$b);$this->a->tenant=$id;$this->a->audit('whatsapp.flujos','agencia',(string)$id,['flujos'=>count($r['flujos'])]);return $r;}
   Http::fail('Método no permitido.',405);}
  if($p==='agency/studio'){$this->a->agency();$id=Http::integer($b['tenantId']??$_GET['tenantId']??$_SERVER['HTTP_X_WORKSPACE_ID']??0,1,PHP_INT_MAX);$this->a->authorizeTenant($id);$this->a->tenant=$id;if($m==='GET')return ['configured'=>false,'items'=>$this->r->page('draft')['items'],'audit'=>[]];if($m==='POST'){$prompt=Http::text($b,'prompt',8000);$uid=bin2hex(random_bytes(12));$d=['id'=>$uid,'prompt'=>$prompt,'state'=>'draft','created_at'=>gmdate('c')];$this->r->save('draft',$uid,$d,'Solicitud IA','draft');return ['ok'=>true,'item'=>$d,'executed'=>false];}}
  // Every tenant endpoint must carry a per-tab workspace identifier, including reads.
  if(preg_match('~^contratos/[a-f0-9]{24}/pdf/(previa|enviado|firmado|original|administrativo)$~D',$p)&&$m==='GET'&&!isset($_SERVER['HTTP_X_WORKSPACE_ID']))$_SERVER['HTTP_X_WORKSPACE_ID']=(string)($_GET['workspace']??'');
  $this->a->workspace(in_array($p,['workspace/branding','admin/maintenance'],true));
  if($p==='workspace/finanzas'||str_starts_with($p,'workspace/finanzas/'))return (new Finanzas($this->db,$this->a))->route($p,$m,$b); // 2.50.0 · Finanzas y operaciones (del colega)
  if($p==='workspace/buzon'||$p==='workspace/buzon/leido')return (new Buzon($this->db,$this->a))->route($p,$m,$b); // 2.48.0 · Buzón de comunicados
  if(str_starts_with($p,'workspace/etapas/'))return (new Etapas($this->db,$this->a,$this->config))->route($p,$m,$b); // 2.50.15
  if($p==='workspace/aprobaciones')return (new Aprobaciones($this->db,$this->a,new \Agora\Services\Records($this->db,$this->a)))->route($m,$b); // 2.50.14
  if($p==='workspace/agenda'||$p==='workspace/agenda/respuesta')return (new Agenda($this->db,$this->a))->route($p,$m,$b); // 2.48.0 · Agenda del equipo
  if(str_starts_with($p,'workspace/chat/'))return (new Comunicacion($this->db,$this->a))->route($p,$m,$b); // 2.46.63 · Comunicación interna (permisos: Modulos::exigir)
  $permission='datos.consultar';
  if($p==='workspace/preferencias')$permission='datos.consultar';
  elseif(str_starts_with($p,'workspace/usuarios')||$p==='usuarios'||str_starts_with($p,'usuarios/')||$p==='workspace/permisos')$permission='usuarios.administrar';
  elseif(str_starts_with($p,'admin/')||in_array($p,['workspace/import','workspace/config-mensual','workspace/sync']))$permission='ajustes.editar';
  elseif(str_starts_with($p,'workspace/finanzas'))$permission='datos.consultar'; // 2.50.0 · Finanzas revisa el permiso de cada módulo adentro (Controllers/Finanzas.php)
  elseif($p==='workspace/branding'&&$m!=='GET')$permission='ajustes.editar';
  elseif(in_array($p,['workspace/productos','workspace/personalizar','workspace/etiquetas'],true)&&$m!=='GET')$permission='ajustes.editar';
  // 2.14.0 · [11]: registrar una descarga lo puede cualquiera que consulta datos; ver la auditoría sigue siendo de quien tiene «auditoria.ver».
  elseif($p==='workspace/auditoria'&&$m==='POST'&&str_starts_with((string)($b['accion']??''),'descargo.'))$permission='datos.consultar';
  elseif(in_array($p,['workspace/auditoria','registro']))$permission='auditoria.ver';
  elseif(in_array($p,['workspace/reporte','workspace/observaciones']))$permission='equipo.metricas';
  elseif($p==='workspace/resumen')$permission='resumen.ver';
  elseif($p==='workspace/assign')$permission='conversaciones.reasignar';
  elseif($m!=='GET'&&str_starts_with($p,'contratos'))$permission='convenios.enviar';
  elseif(preg_match('~^workspace/(formulas|variables|tableros)(/|$)~',$p)&&$m!=='GET')$permission='widgets.editar';
  elseif(preg_match('~^workspace/plantillas(/|$)~',$p)&&$m!=='GET')$permission='datos.consultar'; // 2.18.0: quién crea o aplica se revisa en Plantillas.php // 2.14.0
  // 2.34.6 · Si la ruta ya la aprobó el permiso de su módulo (Contactos → Crear, Oportunidades → Editar, Tareas…), no se exige además
  // «Responder» o «Contactos → Editar»: antes, quien solo tenía el permiso del módulo no podía guardar.
  elseif($m!=='GET'&&!\Agora\Security\Modulos::$ruta)$permission='conversaciones.atender';
  $ventasAutorizadas=\Agora\Security\Modulos::$ruta
   &&($p==='workspace/ventas'||str_starts_with($p,'workspace/ventas/')||\Agora\Security\Modulos::reglaVentaManual($p,$m,$b)!==null);
  if(!$ventasAutorizadas)$this->a->permit($permission);
  if(preg_match('~^workspace/(metricas|formulas|variables|tableros|alertas|plantillas|consultas)(/|$)~',$p))return (new \Agora\Widgets\Widgets($this))->route($p,$m,$b); // 2.14.0 · widgets
  if($p==='workspace/permisos'||$p==='workspace/usuarios/permisos')return $this->u->permissions($p,$m,$b);
  if($p==='workspace/branding'&&in_array($m,['GET','POST']))return $this->ag->branding($m,$b);
  // 2.9.5 · Tarjetas que cada persona elige ver en una vista (como editar los widgets de un tablero). La administración puede fijar la vista por defecto del equipo.
  if($p==='workspace/preferencias'){
   $vista=(string)($_GET['vista']??$b['vista']??'');if(!preg_match('/^[a-z_]{2,30}$/D',$vista))Http::fail('Vista no válida.');
   $uid=(int)$this->a->requireUser()['id'];$t=(int)$this->a->tenant;$kMia='prefs.'.$vista.'.u'.$uid;$kEq='prefs.'.$vista.'.equipo';
   if($m==='GET')return ['mia'=>$this->db->setting($t,$kMia,null),'equipo'=>$this->db->setting($t,$kEq,null)];
   if($m!=='PUT')Http::fail('Método no permitido.',405);
   $ids=$b['tarjetas']??null;
   if($ids!==null&&(!is_array($ids)||count($ids)>40||array_filter($ids,fn($x)=>!is_string($x)||!preg_match('/^[a-zA-Z]{2,30}$/D',$x))))Http::fail('Tarjetas no válidas.');
   $ids=$ids===null?null:array_values(array_unique($ids));
   if(!empty($b['equipo'])){$this->a->permit('ajustes.editar');$this->db->saveSetting($t,$kEq,$ids===null?null:['tarjetas'=>$ids]);$this->a->audit('vista.equipo','ajuste',$vista);}
   else $this->db->saveSetting($t,$kMia,$ids===null?null:['tarjetas'=>$ids]);
   return ['ok'=>true,'mia'=>$this->db->setting($t,$kMia,null),'equipo'=>$this->db->setting($t,$kEq,null)];
  }
  if($p==='admin/maintenance'&&$m==='POST'){$this->a->agency(); // 2.50.8 · solo la agencia: antes la administración de una subcuenta suspendida podía reactivarla
   $antes=(string)$this->db->one('SELECT status FROM agora_tenants WHERE id=? FOR UPDATE',[$this->a->tenant])['status'];$nuevo=($b['on']??false)?'inactiva':'activa';
   $this->db->run('UPDATE agora_tenants SET status=?,revision=revision+1 WHERE id=?',[$nuevo,$this->a->tenant]);\Agora\Services\Suspension::alCambiar($this->db,(int)$this->a->tenant,$antes,$nuevo);$this->a->audit('estado.actualizado','ajuste',(string)$this->a->tenant);return ['maintenance'=>(bool)($b['on']??false)];}
  // 2.8.0 · Campañas de Meta (Ad Manager de la cuenta), solo lectura. Son cifras de la empresa: administración y supervisión.
  if($p==='workspace/campanas'&&$m==='GET'){$this->a->financial();if($this->a->assignedOnly())Http::fail('Las campañas son de toda la empresa: tu rol no las ve.',403);return (new \Agora\Services\Campanas($this->db,$this->config,$this->a))->mes($_GET['mes']??null);}
  // 2.7.0 · Redes sociales (Social Planner de la cuenta conectada), solo lectura. Es de toda la empresa: quien solo ve lo suyo no entra.
  if($p==='workspace/redes'||str_starts_with($p,'workspace/redes/')){
   if($this->a->assignedOnly())Http::fail('Las redes sociales son de toda la empresa: tu rol no las ve.',403);
   $redes=new \Agora\Services\Redes($this->db,$this->config,$this->a);
   if($p==='workspace/redes'&&$m==='GET')return $redes->resumen();
   if($p==='workspace/redes/publicaciones'&&$m==='GET')return $redes->publicaciones($_GET);
   Http::fail('Ruta no disponible.',404);
  }
  // 2.6.0 · «Nuevo contacto» escribe en la cuenta conectada.
  if($p==='workspace/contactos/nuevo'&&$m==='POST'){$this->a->write();if(!\Agora\Core\MotorMobile::conectada($this->db,(int)$this->a->tenant))Http::fail('Esta subcuenta todavía no está conectada con su cuenta.',409);return \Agora\Core\MotorMobile::contactoNuevo($this->db,$this->config,$this->a,$b);}
  // 2.4.0 · equipo de la cuenta conectada y enlace de cada persona con su usuario de la cuenta.
  if($p==='workspace/usuarios/equipo'){
   $this->a->manage();$t=(int)$this->a->tenant;$conectada=\Agora\Core\MotorMobile::conectada($this->db,$t);
   if($m==='POST'){if(!$conectada)Http::fail('Esta subcuenta todavía no está conectada con su cuenta.',409);\Agora\Core\MotorMobile::sincronizar($this->db,$this->config,$t);$this->a->audit('equipo.actualizado','usuario',(string)$t);}
   $items=(new \Agora\Services\UserLinks($this->db))->team($t);
   return ['conectada'=>$conectada,'items'=>$items,'sincronizado'=>$items?max(array_column($items,'sincronizado')):null];
  }
  if($p==='workspace/usuarios/enlace'&&$m==='POST'){
   $this->a->manage();$id=Http::integer($b['id']??0,1,PHP_INT_MAX);$this->a->puedeCon($this->db->one('SELECT role FROM agora_users WHERE id=? AND local_tenant_id=? AND id<>?',[$id,(int)$this->a->tenant,(int)$this->a->user['id']]));$ext=trim((string)($b['enlace']??''));
   $e=(new \Agora\Services\UserLinks($this->db))->set((int)$this->a->tenant,$id,$ext);
   $this->a->audit('usuario.enlace','usuario',(string)$id,['conUsuarioDeLaCuenta'=>$ext!=='']);return ['ok'=>true,'enlace'=>$e];
  }
  // 2.22.0 · Invitar a una persona (pedido del usuario): se crea sin clave, le llega una invitación por correo y crea su clave al entrar
  // la primera vez con un código. Si la subcuenta está conectada y se pide, también se crea en la cuenta con los permisos de su rol.
  if($p==='workspace/usuarios/invitar'&&$m==='POST'){$this->a->manage();return $this->invitarPersona($b);}
  if($p==='workspace/usuarios/clave-temporal'&&$m==='POST'){ // 2.39.0
   $this->a->manage();$u=$this->db->one('SELECT * FROM agora_users WHERE id=? AND local_tenant_id=?',[Http::integer($b['id']??0,1,PHP_INT_MAX),(int)$this->a->tenant]);
   if(!$u)Http::fail('Usuario no encontrado en esta subcuenta.',404);
   if((int)$u['id']===(int)$this->a->user['id'])Http::fail('Tu propia clave se cambia en Mi perfil.',403);
   $this->a->puedeCon($u,null,true);
   if($this->a->user['role']==='ADMIN'&&$u['role']==='ADMIN')Http::fail('Solo los dueños pueden crear una clave temporal para alguien de Administración.',403);
   $this->a->rate('clave-temporal:'.$this->a->user['id'],20,3600);
   $c=\Agora\Services\ClaveTemporal::poner($this->db,$u);$this->a->audit('usuario.clave_temporal','usuario',(string)$u['id']);return ['ok'=>true,'clave'=>$c];}
  if($p==='workspace/usuarios/invitacion'&&$m==='POST'){
   $this->a->manage();$u=$this->db->one('SELECT * FROM agora_users WHERE id=? AND local_tenant_id=?',[Http::integer($b['id']??0,1,PHP_INT_MAX),(int)$this->a->tenant]);
   if(!$u)Http::fail('Usuario no encontrado en esta subcuenta.',404);
   if(in_array($u['role'],['MASTER','SUPERADMIN'],true))Http::fail('La clave de una cuenta de dueño se cambia solo desde la terminal del servidor.',403);
   if((int)$u['id']!==(int)$this->a->user['id'])$this->a->puedeCon($u);
   if(!(int)$u['active'])Http::fail('Esta persona está suspendida. Reactívala primero.',409);
   // 2.24.0 · Sin clave todavía: se reenvía la invitación. Con clave: se le manda el enlace para crear una nueva (no se le genera ninguna).
   $this->a->rate('invitacion:'.$u['id'],5,3600);$tipo=$u['password_hash']===self::INVITACION?'invitacion':'clave';
   return ['ok'=>true,'tipo'=>$tipo,'invitacion'=>$this->invitar($u,$tipo)];
  }
  if($p==='workspace/usuarios/cuenta'&&$m==='POST'){
   $this->a->manage();$t=(int)$this->a->tenant;$u=$this->db->one('SELECT * FROM agora_users WHERE id=? AND local_tenant_id=?',[Http::integer($b['id']??0,1,PHP_INT_MAX),$t]);
   if(!$u)Http::fail('Usuario no encontrado en esta subcuenta.',404);
   if((int)$u['id']!==(int)$this->a->user['id'])$this->a->puedeCon($u);
   if(!\Agora\Core\MotorMobile::conectada($this->db,$t))Http::fail('Esta subcuenta todavía no está conectada con su cuenta.',409);
   $r=(new \Agora\Services\UsuariosCuenta($this->db,$this->config))->crear($t,$u,null,($b['sinCorreo']??true)!==false);
   if(!$r['ok'])Http::fail($r['mensaje'],422);
   $this->a->audit('usuario.cuenta','usuario',(string)$u['id'],['accion'=>$r['accion']]);return $r;
  }
  // 2.17.0 · Borrar un usuario de la subcuenta: con la operación aritmética firmada. Suspender es «estado: inactivo».
  if($p==='workspace/usuarios/borrar/desafio'&&$m==='POST'){$this->a->manage();$u=$this->usuarioBorrable(Http::integer($b['id']??0,1,PHP_INT_MAX));return \Agora\Security\Desafio::crear((string)$this->a->config['app_key'],'borrar-usuario',(string)$u['id'],(int)$this->a->user['id'])+['nombre'=>$u['name']];}
  if($p==='workspace/usuarios'&&$m==='DELETE'){
   $this->a->manage();$u=$this->usuarioBorrable(Http::integer($b['id']??0,1,PHP_INT_MAX));
   \Agora\Security\Desafio::comprobar((string)$this->a->config['app_key'],'borrar-usuario',(string)$u['id'],(int)$this->a->user['id'],$b['token']??null,$b['respuesta']??null);
   return $this->retirarUsuario($u,$b);
  }
  if(in_array($p,['workspace/usuarios','usuarios'])&&in_array($m,['GET','POST']))return $m==='GET'?$this->u->listing(false):$this->u->save($b,false);
  if(preg_match('~^(workspace/usuarios/(rol|estado|nombre|clave)|usuarios/(rol|clave|activar|desactivar))$~D',$p)&&$m==='POST'){if(str_ends_with($p,'activar'))$b['activo']=!str_ends_with($p,'desactivar');$r=$this->u->save($b,false,true);
   // 2.22.0 · Cambió el rol o el estado: se ajustan sus permisos en la cuenta (suspendida = sin permisos, opción B; reactivada = los de su rol).
   if(isset($b['rol'])||isset($b['estado'])||isset($b['activo'])){$u=$this->db->one('SELECT * FROM agora_users WHERE id=?',[(int)$r['id']]);if($u)$r['cuenta']=(new \Agora\Services\UsuariosCuenta($this->db,$this->config))->ajustar((int)$this->a->tenant,$u,null);}
   return $r;}
  // 2.1.19 · tablas editables: columnas, filas agregadas a mano y carga masiva de cada tabla
  if(preg_match('~^workspace/tablas(/|$)~',$p))return (new Tablas($this->db,$this->a))->route($p,$m,$b);
  // 2.1.17 · campos personalizados y migración masiva
  if(preg_match('~^workspace/(campos|migracion)(/|$)~',$p))return (new Migracion($this->db,$this->a,$this->r))->route($p,$m,$b);
  // ---
  // 2.1.17 · venta ganada
  if(preg_match('~^workspace/ventas(/|$)~',$p))return (new Ventas($this->db,$this->a,$this->r))->route($p,$m,$b);
  if(preg_match('~^workspace/(fiscal|facturas|libro-ventas)(/|$)~',$p))return (new Facturacion($this->db,$this->a,$this->config))->route($p,$m,$b);
  // ---
  // 2.1.17 · embudos e indicadores (KPI)
  if(preg_match('~^workspace/(embudos|capi|indicadores)(/|$)~',$p))return (new Embudos($this->db,$this->a,$this->r))->route($p,$m,$b);
  // ---
  // 2.1.17 · equipo experiencia: edición de tareas
  if(preg_match('~^workspace/tareas/[a-z0-9_]{1,80}$~D',$p)&&$m==='PUT')return (new Experiencia($this->db,$this->a,$this->r))->route($p,$m,$b);
  // ---
  if($p==='workspace/productos'&&in_array($m,['GET','PUT']))return $this->per->productos($m,$b);
  if($p==='workspace/personalizar'&&in_array($m,['GET','PUT']))return $this->per->personal($m,$b);
  if($p==='workspace/etiquetas'&&$m==='PUT')return $this->per->etiquetas($b);
  if($p==='workspace/tareas'&&in_array($m,['GET','POST']))return $this->w->tasks($m,$b);
  if(preg_match('~^workspace/tareas/([a-z0-9_]+)/estado$~D',$p,$match)&&$m==='POST')return $this->w->tasks($m,$b,$match[1]);
  if($p==='workspace/reporte'&&$m==='GET')return $this->w->reports();
  if($p==='workspace/import'&&$m==='POST')return $this->w->import($b);
  if($p==='workspace/config-mensual'&&$m==='PUT')return $this->w->configuration($b);
  if($p==='workspace/observaciones'&&$m==='POST')return $this->w->observation($b);
  if(in_array($p,['workspace/auditoria','registro'])&&$m==='GET')return $this->ag->audit(false,$p==='registro'?'contratos':null);
  if($p==='workspace/auditoria'&&$m==='POST'){$this->a->audit('cliente:'.Http::text($b,'accion',90),'interfaz','',['detalle'=>Http::text($b,'detalle',1000,false)]);return ['ok'=>true];}
  if($p==='contratos'&&$m==='GET')return $this->c->listing();
  if($p==='contratos'&&$m==='POST')return $this->c->create($b);
  if($p==='contratos/calculo'&&$m==='POST')return Contracts::calculate($b);
  if(preg_match('~^contratos/([a-f0-9]{24})(?:/(enviar|enlace|revocar|editar|cliente|observacion))?$~D',$p,$match)){if($m==='GET'&&!isset($match[2]))return $this->c->detail($match[1]);if($m==='DELETE'&&!isset($match[2]))return $this->c->mutate($match[1],'delete',$b);if($m==='POST'&&isset($match[2]))return $this->c->mutate($match[1],$match[2],$b);}
  if(preg_match('~^contratos/([a-f0-9]{24})/pdf/(previa|enviado|firmado|original|administrativo)$~D',$p,$match)&&$m==='GET')$this->c->pdfDe($match[1],$match[2]); // 2.36.0
  if($p==='ghl/contactos/buscar'&&$m==='POST')return $this->buscarContactosContrato($b);
  if($p==='workspace/contacts'&&$m==='GET'){if(trim((string)($_GET['query']??''))!=='')Http::fail('Conecta la subcuenta para buscar contactos.',409);return $this->r->page('contact');}
  // Si el puente no atendió la escritura, esta subcuenta no puede confirmar cambios en el CRM.
  if($m==='POST'&&!defined('AGORA_MODO_PRUEBAS')&&preg_match('~^workspace/(record|assign|activity/contact|opportunity/(new|edit|status))$~D',$p))
   Http::fail('Conecta la subcuenta para guardar este cambio en la cuenta.',409);
  if($p==='workspace/record'&&in_array($m,['GET','POST']))return $this->w->contacts($m,$b);
  if($p==='workspace/pipelines'&&$m==='GET')return ['pipelines'=>$this->r->page('pipeline')['items'],'assignees'=>$this->w->assignees()];
  if($p==='workspace/board'&&$m==='GET')return $this->w->board();
  if($p==='workspace/opportunities'&&$m==='GET')return $this->r->page('opportunity')+['pipelines'=>$this->r->page('pipeline')['items'],'assignees'=>$this->w->assignees()];
  if(preg_match('~^workspace/opportunity/(new|edit|status)$~D',$p,$match)&&$m==='POST')return $this->w->opportunity($b,$match[1]);
  if($p==='workspace/won'&&$m==='GET')return $this->metrics->won();
  // 2.37.0 · Filtro general por ejecutivo del Dashboard: el equipo activo de la cuenta (solo para quien ve a todo el equipo).
  if($p==='workspace/dashboard/asesores'&&$m==='GET'){if($this->a->assignedOnly())return ['puede'=>false,'asesores'=>[]];
   return ['puede'=>true,'asesores'=>array_map(fn($r)=>['id'=>$r['external_user_id'],'nombre'=>$r['display_name']?:$r['email']],$this->db->all('SELECT external_user_id,display_name,email FROM external_users WHERE connection_id=? AND active=TRUE ORDER BY display_name LIMIT 300',[(int)$this->a->tenant]))];}
  if($p==='workspace/dashboard'&&$m==='GET')return $this->metrics->dashboard();
  if($p==='workspace/board-month'){if($m==='GET')return $this->metrics->month();if($m==='POST'){$this->a->manage();if(!array_diff(array_keys($b),['period','requestId']))Http::fail('No llegaron cifras para guardar: no se cambió nada.',422); /* 2.20.0: un guardado vacío borraba las metas y costos del mes */ $period=Http::period($_GET['period']??$b['period']??gmdate('Y-m'));if(strlen(DB::json($b))>10000)Http::fail('Configuración demasiado grande.');if(!array_key_exists('costItems',$b)){$ya=$this->db->setting($this->a->tenant,'board.'.$period,[])['costItems']??null;if(is_array($ya))$b['costItems']=$ya;} /* 2.50.20: guardar la meta no borra el desglose de costos */ foreach(['otherAds','fixedCosts','teamGoal','goal'] as $k)if(isset($b[$k])&&is_numeric($b[$k])&&(float)$b[$k]<0)Http::fail('Los montos del mes no pueden ser negativos.'); $b=self::costosMes($b);$this->db->saveSetting($this->a->tenant,'board.'.$period,$b);/* 2.46.59: los widgets guardan las cifras del mes hasta 10 min; al cambiar costos o metas se ven al momento */try{$this->db->run('DELETE FROM agora_widget_cache WHERE tenant_id=? AND clave=?',[$this->a->tenant,'mes|'.$period]);}catch(\Throwable){}$this->a->audit('metas.actualizadas','ajuste',$period);return ['saved'=>true];}}
  if($p==='workspace/resumen'&&$m==='GET')return ['mrr'=>null,'mrrAnterior'=>null,'clientesActivos'=>null,'recaudado'=>null,'arr'=>null,'caja'=>null,'churn'=>null,'churnPct'=>null,'egresos'=>null,'inversion'=>null,'serie'=>[],'espacios'=>[$this->ag->branding('GET',[])],'superadmins'=>[],'porVencer'=>[]];
  if($p==='workspace/ads'&&$m==='GET')return ['estado'=>'not_connected'];
  if($p==='workspace/dia'&&$m==='GET'){$d=$this->metrics->dashboard();return ['conversacionesDia'=>null,'atendidas'=>null,'sinLeer'=>$d['conversations']['unread'],'sinLeerPorAsesor'=>[],'slaIncumplido'=>null,'slaPromedio'=>'Sin medición','slaPromedioSeg'=>null,'slaMetaTexto'=>'Sin configurar','peorRespuesta'=>'Sin medición','leads'=>null,'leadsPorFuente'=>[],'leadsPorUsuario'=>[]];}
  if($p==='workspace/eficacia'&&$m==='GET')return ['pipelines'=>$this->r->page('pipeline')['items'],'usuarios'=>$this->w->assignees(),'porUsuario'=>[],'duracionPromedioDias'=>null,'duracionTexto'=>'Sin medición','valorTotal'=>null,'cerradas'=>null,'ticket'=>null,'velocidad'=>null,'tasaCierre'=>null];
  return $this->other($p,$m,$b);
 }
 private function other(string $p,string $m,array $b):mixed{
  if($m==='GET'&&$p==='workspace/pulse'){$d=$this->metrics->dashboard();return ['token'=>(string)$this->db->one('SELECT revision FROM agora_tenants WHERE id=?',[$this->a->tenant])['revision'],'unread'=>$d['conversations']['unread'],'reason'=>null,'retryAfter'=>60];}
  if($m==='GET'&&$p==='workspace/inbox'&&isset($_GET['query']))Http::fail('Conecta la subcuenta para buscar conversaciones.',409);
  if($m==='GET'&&$p==='workspace/inbox')return $this->r->page('conversation')+['unread'=>$this->metrics->dashboard()['conversations']['unread'],'channels'=>['TYPE_WHATSAPP'=>'WhatsApp','TYPE_SMS'=>'SMS','TYPE_EMAIL'=>'Email'],'reminders'=>(new Messaging($this->db,$this->a))->reminders(),'syncIntervalSeconds'=>300,'syncedAt'=>$this->db->setting($this->a->tenant,'ghl.synced',null),'state'=>[]];
  if($m==='GET'&&$p==='workspace/automatizaciones')return ['nombres'=>new \stdClass()]; // 2.40.0 · sin la cuenta conectada no hay automatizaciones
  if($m==='GET'&&$p==='workspace/conversation')return ['conversation'=>$this->r->payload($this->r->get('conversation',(string)($_GET['conversationId']??'')))];
  if(in_array($p,['workspace/messages','workspace/contact','workspace/activity','workspace/assign','workspace/read','workspace/send','workspace/adjunto','workspace/reminders'])||str_starts_with($p,'workspace/activity/'))return (new Messaging($this->db,$this->a))->handle($p,$m,$b);
  if($p==='workspace/won-alert'&&$m==='GET'){$w=$this->metrics->won();return ['count'=>$w['totals']['missing'],'escalate'=>false,'canEdit'=>$w['canEdit'],'team'=>['missing'=>$w['totals']['missing'],'bySeller'=>[]]];}
  if($p==='workspace/self'&&$m==='GET')return ['options'=>$this->w->assignees(),'linked'=>(string)$this->a->user['id'],'detected'=>(string)$this->a->user['id']];
  if($p==='workspace/self'&&$m==='PUT'){if((string)($b['userId']??$b['id']??'')!==(string)$this->a->user['id'])Http::fail('La vinculación debe configurarse por administración.',403);return ['ok'=>true];}
  if($m==='GET'&&$p==='workspace/tags')return ['items'=>$this->db->setting($this->a->tenant,'tags',[])];
  if($m==='GET'&&$p==='workspace/contact-fields')return ['items'=>[],'folders'=>[]];
  if($m==='GET'&&$p==='workspace/templates')return ['configured'=>false,'items'=>[],'error'=>'Plantillas externas no configuradas.'];
  if($p==='workspace/sync')Http::fail('La sincronización externa no está habilitada. Importa los datos desde Ajustes.',503);
  if($m==='GET'&&$p==='admin/diagnostics'){$this->a->manage();return ['ready'=>true,'database'=>'connected','ghlConfigured'=>(new \Agora\Services\GhlConnection($this->db,$this->config))->status((int)$this->a->tenant)['configurada']];}
  // 2.1.19 · Ajustes → Cuentas conectadas: preferencias que se guardan y mensajes claros donde falta la conexión externa
  if(preg_match('~^admin/(integrations/\d+(/.*)?|integrations|access-channel(/test)?|cron-url|installation/encryption)$~D',$p)&&!($m==='GET'&&$p==='admin/integrations'))return (new Integraciones($this->db,$this->a,$this->config))->route($p,$m,$b);
  if($m==='GET'&&$p==='admin/integrations'){$this->a->manage();return ['items'=>[['id'=>$this->a->tenant,'name'=>$this->ag->branding('GET',[])['nombre'],'status'=>(new \Agora\Services\GhlConnection($this->db,$this->config))->status((int)$this->a->tenant)['configurada']?'configured':'not_connected','currency_code'=>(string)($this->db->one('SELECT currency FROM agora_tenants WHERE id=?',[$this->a->tenant])['currency']??'USD'),'currency'=>(string)($this->db->one('SELECT currency FROM agora_tenants WHERE id=?',[$this->a->tenant])['currency']??'USD'),'sync_interval_seconds'=>300]+Integraciones::extra($this->db,(int)$this->a->tenant)],'settings'=>[]];}
  if(preg_match('~^admin/integrations/\d+/commission$~D',$p)&&$m==='GET'){$this->a->manage();return ['current'=>null,'history'=>[]];}
  if($p==='admin/announcements'){$this->a->manage();if($m==='GET')return $this->r->page('announcement');if($m==='POST'){$id=bin2hex(random_bytes(12));$d=['id'=>$id,'title'=>Http::text($b,'title',190),'body'=>Http::text($b,'body',4000,false),'at'=>gmdate('c'),'seen'=>0];$this->r->save('announcement',$id,$d,$d['title']);return ['id'=>$id];}}
  if(preg_match('~^admin/announcements/([a-z0-9]+)$~D',$p,$x)&&$m==='DELETE'){$this->a->manage();$this->r->delete('announcement',$x[1]);return ['ok'=>true];}
  if($m==='GET'&&$p==='devices')return ['items'=>[],'configured'=>false,'vapidPublicKey'=>null];
  if($p==='devices/test'||str_starts_with($p,'passkeys')||str_starts_with($p,'team-login'))Http::fail('Esta integración requiere configuración adicional. Usa acceso por contraseña.',503);
  Http::fail('Ruta o método no implementado: '.$p,404);
 }

 /** 2.11.5 · Costos del mes por concepto (Costos): lista limpia; fixedCosts y otherAds salen de ella. */
 private static function costosMes(array $b):array{
  if(!array_key_exists('costItems',$b))return $b;
  if($b['costItems']===null){unset($b['costItems']);return $b;}
  if(!is_array($b['costItems'])||!array_is_list($b['costItems'])||count($b['costItems'])>60)Http::fail('Hasta 60 conceptos de costo por mes.');
  $l=[];$fijo=0.0;$pub=0.0;$hayOp=false;$hayPub=false;
  foreach($b['costItems'] as $x){
   if(!is_array($x))Http::fail('Un concepto de costo no es válido.');
   $c=trim(preg_replace('/\s+/u',' ',(string)($x['concepto']??'')));
   if($c===''||mb_strlen($c)>80)Http::fail('Cada costo necesita un concepto de hasta 80 caracteres.');
   $t=(string)($x['tipo']??'');if(!in_array($t,['fijo','variable','publicidad'],true))Http::fail("El tipo de «{$c}» no es válido.");
   $m=$x['monto']??null;if(!is_numeric($m)||(float)$m<0||(float)$m>1000000000)Http::fail("El monto de «{$c}» no es válido.");
   $m=round((float)$m,2);$l[]=['concepto'=>$c,'tipo'=>$t,'monto'=>$m];
   if($t==='publicidad'){$pub+=$m;$hayPub=true;}else{$fijo+=$m;$hayOp=true;}
  }
  $b['costItems']=$l;$b['fixedCosts']=$hayOp?round($fijo,2):null;$b['otherAds']=$hayPub?round($pub,2):null;
  return $b;
 }
 /** 2.17.0 · Quién se puede borrar: alguien de esta subcuenta, que no sea uno mismo; la Administración no borra a otra Administración. */
 /** 2.22.0 · Marca de «invitación pendiente» en password_hash: ningún password_verify la acepta; la persona crea su clave con un código. */
 public const INVITACION='!invitacion';
 /** Manda (o reenvía) la invitación por el Correo de Ágora. Nunca lanza: dice si salió o por qué no. */
 /** 2.22.0 · Invitar a una persona a la subcuenta activa ($this->a->tenant): sin clave, con invitación por correo y, si se pide, en la cuenta. */
 private function invitarPersona(array $b):array{
   $t=(int)$this->a->tenant;
   $rol=(string)($b['rol']??'EJECUTIVO');if(!in_array($rol,['ADMIN','SUPERVISOR','EJECUTIVO','REMITENTE','USUARIO','CONSULTA','VISOR'],true))Http::fail('Rol no asignable.',403);$this->a->puedeCon(null,$rol);
   $nombre=Http::text($b,'nombre',120);$correo=mb_strtolower(Http::email($b));
   if($this->db->one('SELECT id FROM agora_users WHERE email=?',[$correo]))Http::fail('Ya hay una persona con ese correo en Ágora.',409);
   $externo=trim((string)($b['enlace']??''));if($externo!==''&&!preg_match('/^[A-Za-z0-9_-]{1,80}$/D',$externo))Http::fail('Usuario de la cuenta inválido.');
   $this->db->run('INSERT INTO agora_users(name,email,role,active,password_hash,local_tenant_id) VALUES(?,?,?,1,?,?)',[$nombre,$correo,$rol,self::INVITACION,$t]);
   $id=(int)$this->db->pdo->lastInsertId();$u=$this->db->one('SELECT * FROM agora_users WHERE id=?',[$id]);
   $this->a->audit('usuario.invitado','usuario',(string)$id,['rol'=>$rol]);
   $cuenta=null;
   if(($b['enCuenta']??false)===true)$cuenta=(new \Agora\Services\UsuariosCuenta($this->db,$this->config))->crear($t,$u,$externo!==''?$externo:null,($b['sinCorreo']??true)!==false);
   elseif($externo!=='')(new \Agora\Services\UserLinks($this->db))->set($t,$id,$externo);
   if($cuenta&&$cuenta['ok'])$this->a->audit('usuario.cuenta','usuario',(string)$id,['accion'=>$cuenta['accion']]);
   if(($b['acceso']??'invitacion')==='clave'){ // 2.39.0 · clave temporal para copiar y enviar (sin correo)
    $clave=\Agora\Services\ClaveTemporal::poner($this->db,$u);$this->a->audit('usuario.clave_temporal','usuario',(string)$id);
    return ['ok'=>true,'id'=>$id,'clave'=>$clave,'invitacion'=>null,'cuenta'=>$cuenta];}
   return ['ok'=>true,'id'=>$id,'invitacion'=>$this->invitar($u),'cuenta'=>$cuenta];
 }
 /** Manda (o reenvía) la invitación o el enlace para una clave nueva (Services/Invitaciones). Nunca lanza. */
 private function invitar(array $u,string $tipo='invitacion'):array{
  $r=\Agora\Services\Invitaciones::enviar($this->db,$this->config,$u,$tipo);
  if($r['enviada'])$this->a->audit($tipo==='clave'?'usuario.enlace_clave':'usuario.invitacion','usuario',(string)$u['id']);return $r;
 }
 private function usuarioBorrable(int $id):array{
  if(!in_array($this->a->user['role'],['MASTER','SUPERADMIN','ADMIN'],true))Http::fail('Solo Administración puede eliminar usuarios.',403);
  $u=$this->db->one('SELECT id,name,email,role FROM agora_users WHERE id=? AND local_tenant_id=?',[$id,(int)$this->a->tenant]);
  if(!$u)Http::fail('Usuario no encontrado en esta subcuenta.',404);
  if((int)$u['id']===(int)$this->a->user['id'])Http::fail('No puedes borrar tu propio usuario.',403);
  if($this->a->user['role']==='ADMIN'&&$u['role']==='ADMIN')Http::fail('Solo los dueños pueden borrar a alguien de Administración.',403);
  return $u;
 }
 private function retirarUsuario(array $u,array $b):array{
  $reasignar=$b['reasignar']??false;
  if(!is_bool($reasignar))Http::fail('Elige si deseas reasignar los leads.');
  $esDueno=in_array($this->a->user['role'],['MASTER','SUPERADMIN'],true);
  $r=(new \Agora\Services\UsuariosCuenta($this->db,$this->config))->baja((int)$this->a->tenant,$u,$reasignar,$esDueno);
  if(!$r['pendiente'])$this->a->audit('usuario.borrado','usuario',(string)$u['id'],[
   'detalle'=>'Se eliminó a '.$u['name'].($r['eliminadoEnCuenta']?' de Ágora y de la cuenta':' de Ágora').'. Leads reasignados: '.$r['reasignados'],
   'reasignados'=>$r['reasignados'],'eliminadoEnCuenta'=>$r['eliminadoEnCuenta']]);
  return $r+['id'=>(int)$u['id']];
 }
 private function buscarContactosContrato(array $b):array{
  $q=Http::text(['consulta'=>$b['consulta']??$b['q']??$b['query']??$b['busqueda']??''],'consulta',100,false);
  if(mb_strlen($q)<2)Http::fail('Escribe al menos dos letras.');
  $respuesta=\Agora\Core\MotorMobile::capturar($this->db,$this->config,$this->a,'workspace/contacts',['query'=>$q]);
  if(!$respuesta)Http::fail('Conecta la subcuenta para buscar contactos.',409);
  $estado=$respuesta['status'];$datos=$respuesta['body'];
  if($estado>=400){
   $codigo=(string)($datos['code']??'');
   if(preg_match('/^contacts_upstream_(?:5\d\d|408)$/D',$codigo))$estado=503;
   Http::fail((string)($datos['error']??'No se pudo buscar en la cuenta.'),$estado);
  }
  if(!is_array($datos['items']??null))Http::fail('La cuenta no devolvió una lista de contactos válida.',424);
  return ['contactos'=>array_map(static fn($c)=>['id'=>(string)$c['id'],'nombre'=>(string)($c['name']??''),
   'correo'=>(string)($c['email']??''),'telefono'=>(string)($c['phone']??''),'cedula'=>''],$datos['items'])];
 }
}
