<?php
/* © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt. */
declare(strict_types=1);
require_once __DIR__.'/InboxSync.php';
require_once __DIR__.'/InboxFeed.php';
require_once __DIR__.'/InboxPropias.php';
require_once __DIR__.'/MessageHistory.php';
require_once __DIR__.'/MessageFeed.php';
// Agora New App: el ERP ya comprobó quién es y a qué subcuenta puede entrar (MotorMobile.php); aquí llegan hechos.
if(isset($GLOBALS['motorPuente'])){
    $id=(int)$GLOBALS['motorPuente']['connectionId'];
    $connection=query('SELECT * FROM ghl_connections WHERE id=? AND tenant_id=?',[$id,$u['tenant_id']])->fetch();
    if(!$connection)respond(['error'=>'Esta subcuenta todavía no está conectada con su cuenta.','code'=>'not_connected'],409);
    $membership=($GLOBALS['motorPuente']['membership'])($connection);
    if(!$membership||!($membership['capabilities']['viewConversations']??false))respond(['error'=>'No tienes permiso para consultar esta cuenta.'],403);
} else {
if(($u['identity_type']??'native')==='native'&&$u['role']!=='administrator')respond(['error'=>'Acceso restringido'],403);
if(in_array($path,['/api/workspace/connections','/api/ghl/connections'],true) && $method==='GET') {
    if(isset($u['view_as']))$items=query('SELECT id,name,location_id,status,currency FROM ghl_connections WHERE id=? AND tenant_id=?',[$u['view_as']['connection_id'],$u['tenant_id']])->fetchAll();
    elseif(($u['identity_type']??'native')==='native')$items=query('SELECT id,name,location_id,status,currency FROM ghl_connections WHERE tenant_id=? ORDER BY id',[$u['tenant_id']])->fetchAll();
    else $items=query('SELECT DISTINCT c.id,c.name,c.location_id,c.status,c.currency FROM ghl_connections c JOIN external_users eu ON eu.connection_id=c.id AND eu.active=TRUE JOIN external_identity_memberships m ON m.external_user_row_id=eu.id WHERE c.tenant_id=? AND m.identity_id=? ORDER BY c.id',[$u['tenant_id'],$u['id']])->fetchAll();
    $total=count($items);
    $items=array_values(array_filter($items,fn(array $item)=>(Actor::connectionMembership($u,(int)$item['id'])['capabilities']['viewConversations']??false)===true));
    // Si no queda ninguna, se dice por qué: sin subcuenta asociada, o sin permiso de conversaciones en ella.
    respond(['items'=>$items,'reason'=>$items?null:($total===0?'no_membership':'no_permission')]);
}
$id=filter_var($_GET['connectionId']??null,FILTER_VALIDATE_INT);
if(!$id)respond(['error'=>'Selecciona una subcuenta'],422);
$connection=query('SELECT * FROM ghl_connections WHERE id=? AND tenant_id=?',[$id,$u['tenant_id']])->fetch();
if(!$connection)respond(['error'=>'Subcuenta no encontrada'],404);
$membership=Actor::connectionMembership($u,(int)$id);
if(!$membership||!($membership['capabilities']['viewConversations']??false))respond(['error'=>'No tienes permiso para consultar esta cuenta.'],403);
}
// Quién es «yo» en la cuenta: el usuario sincronizado, o el del propietario si lo tiene enlazado.
$membership['self_id']=$membership['external_user_id']??((($u['identity_type']??'native')==='native'&&is_string($u['ghl_user_id']??null)&&$u['ghl_user_id']!=='')?$u['ghl_user_id']:null);
// El propietario puede haber elegido quién es entre los usuarios de la subcuenta.
if($membership['self_id']===null&&($u['identity_type']??'native')==='native'){
    $chosen=query('SELECT l.external_user_id FROM owner_links l JOIN external_users eu ON eu.connection_id=l.connection_id AND eu.external_user_id=l.external_user_id AND eu.active=TRUE WHERE l.user_id=? AND l.connection_id=?',[$u['id'],$id])->fetchColumn();
    if(is_string($chosen)&&$chosen!=='')$membership['self_id']=$chosen;
}
// El propietario sin enlace manual se reconoce por su correo entre los usuarios de la cuenta.
if($membership['self_id']===null&&($u['identity_type']??'native')==='native'&&is_string($u['email']??null)){
    $byMail=query('SELECT external_user_id FROM external_users WHERE connection_id=? AND active=TRUE AND LOWER(email)=LOWER(?) LIMIT 1',[$id,$u['email']])->fetchColumn();
    if(is_string($byMail)&&$byMail!=='')$membership['self_id']=$byMail;
}
// Quién es el propietario entre los usuarios de esta subcuenta: sólo él, y sólo para sus propias cifras.
if($path==='/api/workspace/self'&&in_array($method,['GET','PUT'],true)){
    if(($u['identity_type']??'native')!=='native'||($u['role']??null)!=='administrator')respond(['error'=>'Sólo quien administra Ágora puede elegir esto.'],403);
    if($method==='PUT'){
        $b=body();$pick=$b['externalUserId']??null;
        if($pick===null||$pick===''){query('DELETE FROM owner_links WHERE user_id=? AND connection_id=?',[$u['id'],$id]);}
        else{
            if(!is_string($pick)||!preg_match('/^[A-Za-z0-9_-]{1,80}$/D',$pick)||!query('SELECT 1 FROM external_users WHERE connection_id=? AND external_user_id=? AND active=TRUE',[$id,$pick])->fetchColumn())respond(['error'=>'Ese usuario no está en esta subcuenta.'],422);
            query('INSERT INTO owner_links(user_id,connection_id,external_user_id) VALUES(?,?,?) ON DUPLICATE KEY UPDATE external_user_id=VALUES(external_user_id)',[$u['id'],$id,$pick]);
        }
        query("DELETE FROM directory_cache WHERE connection_id=? AND cache_key LIKE 'board:%'",[$id]);
    }
    $current=query('SELECT external_user_id FROM owner_links WHERE user_id=? AND connection_id=?',[$u['id'],$id])->fetchColumn();
    $options=query('SELECT external_user_id AS id,display_name AS name,email FROM external_users WHERE connection_id=? AND active=TRUE ORDER BY display_name',[$id])->fetchAll();
    respond(['linked'=>is_string($current)?$current:null,'detected'=>$membership['self_id'],'options'=>$options]);
}
if($path==='/api/workspace/sync'&&$method==='POST'){
    $requested=filter_var($_GET['limit']??null,FILTER_VALIDATE_INT);
    if(!in_array($requested,[20,50,100],true))respond(['error'=>'Selecciona 20, 50 o 100 conversaciones'],422);
    try{$result=(new InboxSync())->sync($connection,$requested);respond(($u['identity_type']??'native')==='native'?['synced'=>$result]:['synced'=>true]);}
    catch(GhlCooldown $e){header('Retry-After: '.$e->retryAfter);respond(['error'=>'La actualización está en espera para respetar el intervalo.','retryAfter'=>$e->retryAfter],429);}
    catch(InvalidArgumentException $e){respond(['error'=>'Comprueba la conexión antes de actualizar.'],422);}
    catch(GhlApiException $e){respond(['error'=>'No se pudo actualizar la bandeja. Revisa los permisos de lectura.','code'=>'inbox_upstream_'.$e->status],424);}
    catch(Throwable $e){respond(['error'=>'La bandeja recibida no tiene el formato esperado.','code'=>'inbox_invalid_response'],424);}
}
$row=query('SELECT * FROM ghl_inbox_snapshots WHERE connection_id=?',[$id])->fetch();
if($path==='/api/workspace/contact'&&$method==='GET'){
    if(!($membership['capabilities']['viewContacts']??false))respond(['error'=>'Tu usuario no tiene permiso para consultar contactos.'],403);
    $conversation=$_GET['conversationId']??'';
    if(!is_string($conversation)||!preg_match('/^[A-Za-z0-9_-]{1,80}$/D',$conversation))respond(['error'=>'Conversación inválida'],422);
    $record=InboxFeed::known($id,$conversation);
    if(!$record||!InboxPropias::puedeAbrir($connection,$record,$membership))respond(['error'=>'Conversación no disponible en esta cuenta'],404);
    $known=[$record];$position=0;
    $contactId=$record['contactId']??'';if(!is_string($contactId)||!preg_match('/^[A-Za-z0-9_-]{1,80}$/D',$contactId))respond(['error'=>'La conversación no contiene un contacto válido'],422);
    require_once __DIR__.'/ContactProfile.php';
    require_once __DIR__.'/MessageSender.php';
    require_once __DIR__.'/ContactFieldDirectory.php';
    try{
        $profile=(new ContactProfile())->get($connection,$contactId,($_GET['refresh']??'')==='1');
        $canEdit=($membership['capabilities']['editContacts']??false)===true;
        $directory=new ContactFieldDirectory();
        $fieldDirectory=$directory->cached($connection);
        if($fieldDirectory===null) {
            // Costs one request an hour at most, and only a failure leaves it empty.
            try {$fieldDirectory=$directory->get($connection);}
            catch(Throwable $e){$fieldDirectory=[];}
        }
        respond([
            'contact'=>$profile,
            'channels'=>($membership['capabilities']['sendMessages']??false)?MessageSender::availableChannels($connection,$known[$position]):[],
            'canEdit'=>$canEdit,
            // The definitions come from the stored directory so the sheet costs no
            // extra request; the separate route refreshes it when it has expired.
            // Definitions must always reach the sheet: an empty directory would
            // hide every custom field the contact has not filled in yet.
            'fields'=>$fieldDirectory,
            'canAssign'=>($membership['can_assign']??false)===true,
            'assignees'=>($membership['can_assign']??false)===true?query('SELECT external_user_id AS id,display_name AS name FROM external_users WHERE connection_id=? AND active=TRUE ORDER BY display_name',[$connection['id']])->fetchAll():[],
        ]);
    }
    catch(GhlCooldown $e){header('Retry-After: '.$e->retryAfter);respond(['error'=>'La ficha tarda más de lo normal. Vuelve a intentarlo en un momento.','retryAfter'=>$e->retryAfter],429);}
    catch(GhlApiException $e){respond(['error'=>'No se pudo consultar la ficha. Revisa el permiso de contactos.','code'=>'contact_upstream_'.$e->status],424);}
    catch(Throwable $e){respond(['error'=>'La ficha recibida no tiene el formato esperado.','code'=>'contact_invalid_response'],424);}
}
// Agora New App 2.6.1 · Operación del día, eficacia de ventas e inversión en anuncios (de la línea 1.11 de Ágora Mobile).
if(in_array($path,['/api/workspace/dia','/api/workspace/eficacia','/api/workspace/ads'],true)&&$method==='GET'){
    require_once __DIR__.'/OperationsReport.php';
    $report=new OperationsReport();
    $day=OperationsReport::day($_GET['date']??null);
    $period=Board::period($_GET['period']??null);
    try{
        if($path==='/api/workspace/dia')respond($report->operationDay($connection,$membership,$day));
        if(!($membership['capabilities']['viewOpportunities']??false))respond(['error'=>'Tu usuario no tiene permiso para consultar oportunidades.'],403);
        if($path==='/api/workspace/eficacia'){
            $pipeline=is_string($_GET['pipelineId']??null)&&preg_match('/^[A-Za-z0-9_-]{0,80}$/D',$_GET['pipelineId'])?$_GET['pipelineId']:'';
            $person=is_string($_GET['userId']??null)&&preg_match('/^[A-Za-z0-9_-]{0,80}$/D',$_GET['userId'])?$_GET['userId']:'';
            respond($report->efficiency($connection,$membership,$period,$pipeline,$person));
        }
        // Lo invertido es de la empresa: quien sólo ve lo suyo no lo recibe.
        if(($membership['capabilities']['assignedDataOnly']??false)===true)respond(['estado'=>'permission']);
        respond($report->ads($connection,$period,$day));
    }
    catch(GhlCooldown $e){header('Retry-After: '.$e->retryAfter);respond(['error'=>'La consulta tarda más de lo normal. Vuelve a intentarlo en un momento.','retryAfter'=>$e->retryAfter],429);}
    catch(GhlApiException $e){respond(['error'=>'No se pudo leer la cuenta. Revisa los permisos.','code'=>'report_upstream_'.$e->status],424);}
    catch(Throwable $e){error_log('Report failure: '.get_class($e).' '.$e->getMessage());respond(['error'=>'La respuesta recibida no tiene el formato esperado.','code'=>'report_invalid_response'],424);}
}
if(preg_match('~^/api/workspace/activity(/note|/task|/task-state|/contact)?$~',$path,$activityMatch)&&in_array($method,['GET','POST'],true)){
    if(!($membership['capabilities']['viewContacts']??false))respond(['error'=>'Tu usuario no tiene permiso para consultar la ficha del contacto.'],403);
    // Agora New App 2.43.0: también por contacto (ficha de Contactos): leer la actividad y agregar observaciones sin abrir una
    // conversación. Quien solo ve lo suyo solo abre los contactos asignados a él (igual que workspace/record).
    if(isset($_GET['contactId'])&&!isset($_GET['conversationId'])){
        $contactId=$_GET['contactId'];if(!is_string($contactId)||!preg_match('/^[A-Za-z0-9_-]{1,80}$/D',$contactId))respond(['error'=>'Contacto inválido'],422);
        if(!in_array($activityMatch[1]??'',['','/note'],true))respond(['error'=>'Abre la conversación para esta acción.'],422);
        if(($membership['capabilities']['assignedDataOnly']??false)===true){
            require_once __DIR__.'/ContactProfile.php';
            try{$perfil=(new ContactProfile())->get($connection,$contactId);}
            catch(GhlCooldown $e){header('Retry-After: '.$e->retryAfter);respond(['error'=>'La ficha tarda más de lo normal. Vuelve a intentarlo en un momento.','retryAfter'=>$e->retryAfter],429);}
            catch(Throwable $e){respond(['error'=>'No se pudo abrir la ficha de ese contacto.','code'=>'record_upstream'],424);}
            if(($perfil['assignedTo']??null)!==($membership['external_user_id']??null))respond(['error'=>'Este contacto no está asignado a ti.'],403);
        }
        $record=['id'=>null,'contactId'=>$contactId];
    }else{
    $conversation=$_GET['conversationId']??'';
    if(!is_string($conversation)||!preg_match('/^[A-Za-z0-9_-]{1,80}$/D',$conversation))respond(['error'=>'Conversación inválida'],422);
    $record=InboxFeed::known($id,$conversation);
    if(!$record||!InboxPropias::puedeAbrir($connection,$record,$membership))respond(['error'=>'Conversación no disponible en esta cuenta'],404);
    $known=[$record];$position=0;
    $contactId=$record['contactId']??'';if(!is_string($contactId)||!preg_match('/^[A-Za-z0-9_-]{1,80}$/D',$contactId))respond(['error'=>'La conversación no contiene un contacto válido'],422);
    }
    require_once __DIR__.'/ContactActivity.php';
    $action=$activityMatch[1]??'';
    if($action!==''&&$method==='POST'){
        require_once __DIR__.'/ContactActions.php';
        $actions=new ContactActions();$input=body();
        try {
            $resultado=match($action){
                '/note'=>$actions->note($connection,$contactId,$membership,$input),
                '/task'=>$actions->task($connection,$contactId,$membership,$input),
                '/task-state'=>$actions->completeTask($connection,$contactId,$membership,$input),
                '/contact'=>$actions->contact($connection,$contactId,$membership,$input),
            };
            // Agora New App: la app anfitriona anota la tarea en su módulo Tareas (una sola tarea, en los dos sitios).
            if(isset($GLOBALS['motorPuente']['alActuar'])){try{($GLOBALS['motorPuente']['alActuar'])($action,$contactId,$input,$resultado,$record);}catch(Throwable $e){error_log('Agora motor: gancho de actividad '.get_class($e));}}
            respond($resultado);
        } catch(ActionProblem $e){if($e->retryAfter)header('Retry-After: '.$e->retryAfter);respond(['error'=>$e->getMessage(),'code'=>$e->reason,'retryAfter'=>$e->retryAfter],$e->httpStatus);}
    }
    if($action!==''||$method!=='GET')respond(['error'=>'Not found'],404);
    try{respond((new ContactActivity())->get($connection,$contactId,$membership,($_GET['refresh']??'')==='1'));}
    catch(GhlCooldown $e){header('Retry-After: '.$e->retryAfter);respond(['error'=>'La actividad tarda más de lo normal. Vuelve a intentarlo en un momento.','retryAfter'=>$e->retryAfter],429);}
    catch(GhlApiException $e){respond(['error'=>'No se pudo consultar la actividad del contacto. Revisa el permiso de contactos.','code'=>'activity_upstream_'.$e->status],424);}
    catch(Throwable $e){respond(['error'=>'La actividad recibida no tiene el formato esperado.','code'=>'activity_invalid_response'],424);}
}
// Opportunities: open one for a contact, edit it, move its stage, change its
// status or reassign it. Each route names its own subject, never a conversation.
if(preg_match('~^/api/workspace/opportunity/(new|edit|status)$~',$path,$opportunityMatch)&&$method==='POST'){
    if(!($membership['capabilities']['viewOpportunities']??false))respond(['error'=>'Tu usuario no tiene permiso para consultar oportunidades.'],403);
    require_once __DIR__.'/OpportunityActions.php';
    $actions=new OpportunityActions();$input=body();
    try {
        if($opportunityMatch[1]==='new'){
            $contactId=$_GET['contactId']??'';
            if(!is_string($contactId)||!preg_match('/^[A-Za-z0-9_-]{1,80}$/D',$contactId))respond(['error'=>'Contacto inválido'],422);
            // The contact must exist in this very account before anything is opened for it.
            require_once __DIR__.'/ContactProfile.php';
            $owner=(new ContactProfile())->get($connection,$contactId,($input['status']??null)==='won');
            if(($membership['capabilities']['assignedDataOnly']??false)===true&&$owner['assignedTo']!==($membership['external_user_id']??null))
                respond(['error'=>'Este contacto no está asignado a ti.'],403);
            respond($actions->create($connection,$contactId,$membership,$input,$owner));
        }
        $opportunityId=$_GET['opportunityId']??'';
        if(!is_string($opportunityId)||!preg_match('/^[A-Za-z0-9_-]{1,80}$/D',$opportunityId))respond(['error'=>'Oportunidad inválida'],422);
        respond($opportunityMatch[1]==='edit'
            ?$actions->update($connection,$opportunityId,$membership,$input)
            :$actions->status($connection,$opportunityId,$membership,$input));
    }
    catch(ActionProblem $e){if($e->retryAfter)header('Retry-After: '.$e->retryAfter);respond(['error'=>$e->getMessage(),'code'=>$e->reason,'retryAfter'=>$e->retryAfter],$e->httpStatus);}
    catch(GhlCooldown $e){header('Retry-After: '.$e->retryAfter);respond(['error'=>'La acción tarda más de lo normal. Vuelve a intentarlo en un momento.','retryAfter'=>$e->retryAfter],429);}
    catch(GhlApiException $e){respond(['error'=>'No se pudo completar la acción sobre la oportunidad.','code'=>'opportunity_upstream_'.$e->status],424);}
    catch(Throwable $e){respond(['error'=>'La respuesta recibida no tiene el formato esperado.','code'=>'opportunity_invalid_response'],424);}
}
// The pipelines and stages a write may name, with the team that may be made
// responsible: the form offers only what the account really publishes.
if($path==='/api/workspace/pipelines'&&$method==='GET'){
    if(!($membership['capabilities']['viewOpportunities']??false))respond(['error'=>'Tu usuario no tiene permiso para consultar oportunidades.'],403);
    require_once __DIR__.'/PipelineDirectory.php';
    try{
        $names=(new PipelineDirectory())->get($connection);
        respond([
            'pipelines'=>array_values(array_map(fn(string $id):array=>[
                'id'=>$id,
                'name'=>$names[$id]['name'],
                'stages'=>array_values(array_map(fn(string $stage):array=>['id'=>$stage,'name'=>$names[$id]['stages'][$stage]],array_keys($names[$id]['stages']))),
            ],array_keys($names))),
            'assignees'=>($membership['capabilities']['editOpportunities']??false)&&($membership['can_assign']??false)===true?query('SELECT external_user_id AS id,display_name AS name FROM external_users WHERE connection_id=? AND active=TRUE ORDER BY display_name',[$connection['id']])->fetchAll():[],
            'canEdit'=>($membership['capabilities']['editOpportunities']??false)===true,
        ]);
    }
    catch(GhlCooldown $e){header('Retry-After: '.$e->retryAfter);respond(['error'=>'Los embudos tardan más de lo normal. Vuelve a intentarlo en un momento.','retryAfter'=>$e->retryAfter],429);}
    catch(GhlApiException $e){respond(['error'=>'No se pudieron consultar los embudos. Revisa el permiso de oportunidades.','code'=>'pipelines_upstream_'.$e->status],424);}
    catch(Throwable $e){respond(['error'=>'Los embudos recibidos no tienen el formato esperado.','code'=>'pipelines_invalid_response'],424);}
}
// La rentabilidad del mes y el desempeño del equipo. Lo cerrado sale de la
// cuenta; lo invertido, los costos y las metas los escribe el propietario.
if($path==='/api/workspace/board-month'&&in_array($method,['GET','POST'],true)){
    if(!($membership['capabilities']['viewOpportunities']??false))respond(['error'=>'Tu usuario no tiene permiso para consultar oportunidades.'],403);
    require_once __DIR__.'/Board.php';
    $period=Board::period($_GET['period']??null);
    if($method==='POST'){
        // Sólo quien administra las conexiones fija las cifras del negocio.
        if(($u['identity_type']??'native')!=='native'||($u['role']??null)!=='administrator')respond(['error'=>'Sólo el administrador puede fijar las cifras del mes.'],403);
        respond(['settings'=>Board::save($id,$period,body()),'period'=>$period]);
    }
    try{respond((new Board())->month($connection,$period,$membership)+['canEdit'=>($u['identity_type']??'native')==='native'&&($u['role']??null)==='administrator']);}
    catch(GhlCooldown $e){header('Retry-After: '.$e->retryAfter);respond(['error'=>'El resumen del mes tarda más de lo normal. Vuelve a intentarlo en un momento.','retryAfter'=>$e->retryAfter],429);}
    catch(GhlApiException $e){respond(['error'=>'No se pudo leer lo cerrado del mes. Revisa el permiso de oportunidades.','code'=>'board_upstream_'.$e->status],424);}
    catch(Throwable $e){respond(['error'=>'El resumen del mes recibido no tiene el formato esperado.','code'=>'board_invalid_response'],424);}
}
// Ventas ganadas: la lista del mes y la alerta de las que están sin monto.
if(in_array($path,['/api/workspace/won','/api/workspace/won-alert'],true)&&$method==='GET'){
    if(!($membership['capabilities']['viewOpportunities']??false))respond(['error'=>'Tu usuario no tiene permiso para consultar oportunidades.'],403);
    require_once __DIR__.'/WonSales.php';
    try{
        $won=new WonSales();
        if($path==='/api/workspace/won-alert')respond($won->alert($connection,$membership));
        $period=is_string($_GET['period']??null)&&preg_match('/^\d{4}-(0[1-9]|1[0-2])$/D',$_GET['period'])?$_GET['period']:gmdate('Y-m');
        $seller=is_string($_GET['seller']??null)&&preg_match('/^(none|[A-Za-z0-9_-]{1,80})$/D',$_GET['seller'])?$_GET['seller']:null;
        respond($won->listing($connection,$period,$membership,$seller)+['canEdit'=>($membership['capabilities']['editOpportunities']??false)===true]);
    }
    catch(GhlCooldown $e){header('Retry-After: '.$e->retryAfter);respond(['error'=>'Las ventas tardan más de lo normal. Vuelve a intentarlo en un momento.','retryAfter'=>$e->retryAfter],429);}
    catch(GhlApiException $e){respond(['error'=>'No se pudieron leer las ventas ganadas. Revisa los permisos de la cuenta.','code'=>'won_upstream_'.$e->status],424);}
    catch(Throwable $e){respond(['error'=>'Las ventas recibidas no tienen el formato esperado.','code'=>'won_invalid_response'],424);}
}
if($path==='/api/workspace/dashboard'&&$method==='GET'){
    require_once __DIR__.'/Dashboard.php';
    $zone=is_string($_GET['tz']??null)&&in_array($_GET['tz'],DateTimeZone::listIdentifiers(),true)?$_GET['tz']:'UTC';
    // Periodo de los leads: dos fechas (día de la zona del dispositivo), como máximo un año y sin ir más allá de mañana.
    $range=null;
    $day=fn($v)=>is_string($v)&&preg_match('/^\d{4}-\d{2}-\d{2}$/D',$v)&&($d=DateTime::createFromFormat('!Y-m-d',$v))&&$d->format('Y-m-d')===$v?$v:null;
    $from=$day($_GET['from']??null);$to=$day($_GET['to']??null);
    if($from!==null&&$to!==null){
        $a=new DateTimeImmutable($from);$b=new DateTimeImmutable($to);
        if($a>$b||$a->diff($b)->days>366||$b>new DateTimeImmutable('+2 days'))respond(['error'=>'El periodo no es válido.'],422);
        $range=['from'=>$from,'to'=>$to];
    }
    try{respond((new Dashboard())->get($connection,$membership,$zone,$range,($_GET['includeUnassigned']??null)==='1'));}
    catch(GhlCooldown $e){header('Retry-After: '.$e->retryAfter);respond(['error'=>'El tablero tarda más de lo normal. Vuelve a intentarlo en un momento.','retryAfter'=>$e->retryAfter],429);}
    catch(GhlApiException $e){respond(['error'=>'No se pudo leer el tablero. Revisa los permisos de la cuenta.','code'=>'dashboard_upstream_'.$e->status],424);}
    catch(Throwable $e){respond(['error'=>'El tablero recibido no tiene el formato esperado.','code'=>'dashboard_invalid_response'],424);}
}
// The contacts screen opens a record directly, without going through a chat.
if($path==='/api/workspace/record'&&in_array($method,['GET','POST'],true)){
    if(!($membership['capabilities']['viewContacts']??false))respond(['error'=>'Tu usuario no tiene permiso para consultar contactos.'],403);
    $contactId=$_GET['contactId']??'';
    if(!is_string($contactId)||!preg_match('/^[A-Za-z0-9_-]{1,80}$/D',$contactId))respond(['error'=>'Contacto inválido'],422);
    require_once __DIR__.'/ContactProfile.php';
    require_once __DIR__.'/ContactFieldDirectory.php';
    if($method==='POST'){
        require_once __DIR__.'/ContactActions.php';
        try{
            // The record is read first so the edit can never touch another account,
            // nor a contact that is not this member's to edit.
            $current=(new ContactProfile())->get($connection,$contactId);
            if(($membership['capabilities']['assignedDataOnly']??false)===true&&$current['assignedTo']!==($membership['external_user_id']??null))
                respond(['error'=>'Este contacto no está asignado a ti.'],403);
            respond((new ContactActions())->contact($connection,$contactId,$membership,body()));
        }
        catch(ActionProblem $e){if($e->retryAfter)header('Retry-After: '.$e->retryAfter);respond(['error'=>$e->getMessage(),'code'=>$e->reason,'retryAfter'=>$e->retryAfter],$e->httpStatus);}
        catch(GhlCooldown $e){header('Retry-After: '.$e->retryAfter);respond(['error'=>'La ficha tarda más de lo normal. Vuelve a intentarlo en un momento.','retryAfter'=>$e->retryAfter],429);}
        catch(GhlApiException $e){respond(['error'=>'No se pudo abrir la ficha de ese contacto.','code'=>'record_upstream_'.$e->status],424);}
        catch(Throwable $e){respond(['error'=>'La ficha recibida no tiene el formato esperado.','code'=>'record_invalid_response'],424);}
    }
    try{
        $profile=(new ContactProfile())->get($connection,$contactId,($_GET['refresh']??'')==='1');
        // A member restricted to assigned data only opens their own contacts.
        if(($membership['capabilities']['assignedDataOnly']??false)===true&&$profile['assignedTo']!==($membership['external_user_id']??null))
            respond(['error'=>'Este contacto no está asignado a ti.'],403);
        $canEdit=($membership['capabilities']['editContacts']??false)===true;
        $directory=new ContactFieldDirectory();
        $fields=$directory->cached($connection);
        if($fields===null){try{$fields=$directory->get($connection);}catch(Throwable $e){$fields=[];}}
        respond([
            'contact'=>$profile,
            'canEdit'=>$canEdit,
            'fields'=>$fields,
            'canAssign'=>($membership['can_assign']??false)===true,
            'assignees'=>($membership['can_assign']??false)===true?query('SELECT external_user_id AS id,display_name AS name FROM external_users WHERE connection_id=? AND active=TRUE ORDER BY display_name',[$connection['id']])->fetchAll():[],
        ]);
    }
    catch(GhlCooldown $e){header('Retry-After: '.$e->retryAfter);respond(['error'=>'La ficha tarda más de lo normal. Vuelve a intentarlo en un momento.','retryAfter'=>$e->retryAfter],429);}
    catch(GhlApiException $e){respond(['error'=>'No se pudo abrir la ficha de ese contacto.','code'=>'record_upstream_'.$e->status],424);}
    catch(Throwable $e){respond(['error'=>'La ficha recibida no tiene el formato esperado.','code'=>'record_invalid_response'],424);}
}
// Escribir a un contacto desde su ficha: su conversación, la que ya tenga o una nueva.
if($path==='/api/workspace/contact-conversation'&&$method==='POST'){
    if(!($membership['capabilities']['viewConversations']??false)||!($membership['capabilities']['sendMessages']??false))respond(['error'=>'Tu usuario no tiene permiso para escribir a los contactos.'],403);
    $contactId=body()['contactId']??null;
    if(!is_string($contactId)||!preg_match('/^[A-Za-z0-9_-]{1,80}$/D',$contactId))respond(['error'=>'Contacto no válido.'],422);
    try{$found=(new InboxFeed())->forContact($connection,$contactId,$membership);}
    catch(DomainException $e){respond(['error'=>'Este contacto está asignado a otra persona.','code'=>'conversation_not_assigned'],403);}
    catch(GhlCooldown $e){header('Retry-After: '.$e->retryAfter);respond(['error'=>'La cuenta tarda más de lo normal. Vuelve a intentarlo en un momento.','retryAfter'=>$e->retryAfter],429);}
    catch(GhlApiException $e){respond(['error'=>in_array($e->status,[401,403],true)?'La clave de la cuenta no permite abrir conversaciones nuevas.':'No se pudo abrir la conversación con este contacto.','code'=>'conversation_upstream_'.$e->status],424);}
    catch(Throwable $e){respond(['error'=>'No se pudo abrir la conversación con este contacto.','code'=>'conversation_failed'],424);}
    if(!InboxPropias::puedeAbrir($connection,$found,$membership))respond(['error'=>'La conversación de este contacto está asignada a otra persona.','code'=>'conversation_not_assigned'],403);
    respond(['conversation'=>$found]);
}
if($path==='/api/workspace/contacts'&&$method==='GET'){
    if(!($membership['capabilities']['viewContacts']??false))respond(['error'=>'Tu usuario no tiene permiso para consultar contactos.'],403);
    require_once __DIR__.'/ContactDirectory.php';
    $search=$_GET['query']??null;
    if($search!==null&&(!is_string($search)||mb_strlen($search)>100))respond(['error'=>'Búsqueda demasiado larga'],422);
    $page=filter_var($_GET['page']??1,FILTER_VALIDATE_INT,['options'=>['min_range'=>1,'max_range'=>40]])?:1;
    // Agora New App 2.8.17: «Entraron» hoy / 7 días / 30 días (fecha de alta en la cuenta, en la zona del dispositivo).
    $since=in_array($_GET['since']??'',['hoy','7d','30d'],true)?$_GET['since']:null;
    $zone=is_string($_GET['tz']??null)&&in_array($_GET['tz'],DateTimeZone::listIdentifiers(),true)?$_GET['tz']:'UTC';
    try{$dir=new ContactDirectory();$r=$since?$dir->recientes($connection,$search,$membership,$since,$zone,$page):$dir->get($connection,$search,$membership,($_GET['refresh']??'')==='1',$page);
        // Agora New App 2.46.2: los recién creados aparecen aunque la búsqueda de la cuenta todavía no los traiga.
        if(trim((string)$search)===''){try{$r=$dir->conCreados($connection,$r,$membership,null,$since?ContactDirectory::inicioPeriodo($since,$zone)->getTimestamp():null);}catch(Throwable $e){}}
        $r['items']=ContactProfile::completarFotos((int)$id,$r['items'],'id');
        if(($_GET['seguimiento']??'')==='1'){
            $ids=array_column($r['items'],'id');
            $viewer=$membership['external_user_id']??null;
            $r['canFilterMine']=is_string($viewer)&&$viewer!=='';
            $r['canViewUnassigned']=($r['restricted']??true)===false;
            $reminders=isset($GLOBALS['motorPuente']['recordatoriosContactos'])?$GLOBALS['motorPuente']['recordatoriosContactos']($ids):[];
            $stages=[];
            $r['seguimiento']='ok';
            if($GLOBALS['motorPuente']['verEtapasContactos']??($membership['capabilities']['viewOpportunities']??false)){
                require_once __DIR__.'/OpportunityContext.php';
                try{$overview=(new OpportunityContext())->etapasContactos($connection,$ids,$membership);$stages=$overview['items'];if($overview['partial'])$r['seguimiento']='parcial';}
                catch(Throwable $e){$r['seguimiento']='sin-etapas';}
            }
            foreach($r['items'] as &$contact){
                $contact['mine']=$r['canFilterMine']&&($contact['assignedTo']??null)===$viewer;
                $contact['reminderAt']=$reminders[$contact['id']]??null;
                $contact['stageName']=$stages[$contact['id']]['stageName']??null;
            }
            unset($contact);
        }
        respond($r);}
    catch(GhlCooldown $e){header('Retry-After: '.$e->retryAfter);respond(['error'=>'La lista tarda más de lo normal. Vuelve a intentarlo en un momento.','retryAfter'=>$e->retryAfter],429);}
    catch(InvalidArgumentException $e){respond(['error'=>'Escribe un nombre, correo o teléfono válido.'],422);}
    catch(GhlApiException $e){if($e->status===429){$espera=max(30,$e->retryAfter);header('Retry-After: '.$espera);respond(['error'=>'Esperando turno para buscar en la cuenta.','retryAfter'=>$espera],429);}respond(['error'=>'No se pudo consultar la lista de contactos. Revisa el permiso de contactos.','code'=>'contacts_upstream_'.$e->status],424);}
    catch(Throwable $e){respond(['error'=>'La lista recibida no tiene el formato esperado.','code'=>'contacts_invalid_response'],424);}
}
if($path==='/api/workspace/board'&&$method==='GET'){
    if(!($membership['capabilities']['viewOpportunities']??false))respond(['error'=>'Tu usuario no tiene permiso para consultar oportunidades.'],403);
    require_once __DIR__.'/OpportunityBoard.php';
    $pipeline=$_GET['pipelineId']??null;
    if($pipeline!==null&&(!is_string($pipeline)||!preg_match('/^[A-Za-z0-9_-]{0,80}$/D',$pipeline)))respond(['error'=>'Pipeline inválido'],422);
    try{respond((new OpportunityBoard())->get($connection,$pipeline!==null&&$pipeline!==''?$pipeline:null,$membership,($_GET['refresh']??'')==='1'));}
    catch(GhlCooldown $e){header('Retry-After: '.$e->retryAfter);respond(['error'=>'El tablero tarda más de lo normal. Vuelve a intentarlo en un momento.','retryAfter'=>$e->retryAfter],429);}
    catch(GhlApiException $e){respond(['error'=>'No se pudo consultar el tablero. Revisa el permiso de oportunidades.','code'=>'board_upstream_'.$e->status],424);}
    catch(Throwable $e){respond(['error'=>'El tablero recibido no tiene el formato esperado.','code'=>'board_invalid_response'],424);}
}
if($path==='/api/workspace/opportunities'&&$method==='GET'){
    if(!($membership['capabilities']['viewOpportunities']??false))respond(['error'=>'Tu usuario no tiene permiso para consultar oportunidades.'],403);
    // Agora New App 2.42.0: también por contacto (ficha de Contactos), sin abrir una conversación. Pide ver contactos;
    // quien solo ve lo suyo recibe solo sus oportunidades (OpportunityContext filtra por responsable).
    if(isset($_GET['contactId'])&&!isset($_GET['conversationId'])){
        if(!($membership['capabilities']['viewContacts']??false))respond(['error'=>'Tu usuario no tiene permiso para consultar contactos.'],403);
        $contactId=$_GET['contactId'];if(!is_string($contactId)||!preg_match('/^[A-Za-z0-9_-]{1,80}$/D',$contactId))respond(['error'=>'Contacto inválido'],422);
    }else{
    $conversation=$_GET['conversationId']??'';
    if(!is_string($conversation)||!preg_match('/^[A-Za-z0-9_-]{1,80}$/D',$conversation))respond(['error'=>'Conversación inválida'],422);
    $record=InboxFeed::known($id,$conversation);
    if(!$record||!InboxPropias::puedeAbrir($connection,$record,$membership))respond(['error'=>'Conversación no disponible en esta cuenta'],404);
    $known=[$record];$position=0;
    $contactId=$record['contactId']??'';if(!is_string($contactId)||!preg_match('/^[A-Za-z0-9_-]{1,80}$/D',$contactId))respond(['error'=>'La conversación no contiene un contacto válido'],422);
    }
    require_once __DIR__.'/OpportunityContext.php';
    try{
        $paraGanar=false;
        if(($_GET['paraGanar']??'')==='1'&&($membership['capabilities']['editOpportunities']??false)&&($membership['capabilities']['assignedDataOnly']??false)){
            require_once __DIR__.'/ContactProfile.php';
            $contact=(new ContactProfile())->get($connection,$contactId,true);
            $paraGanar=!empty($membership['external_user_id'])&&$contact['assignedTo']===$membership['external_user_id'];
        }
        respond((new OpportunityContext())->get($connection,$contactId,$membership,($_GET['refresh']??'')==='1',$paraGanar));
    }
    catch(GhlCooldown $e){header('Retry-After: '.$e->retryAfter);respond(['error'=>'Las oportunidades tardan más de lo normal. Vuelve a intentarlo en un momento.','retryAfter'=>$e->retryAfter],429);}
    catch(GhlApiException $e){respond(['error'=>'No se pudieron consultar las oportunidades. Revisa el permiso de oportunidades.','code'=>'opportunities_upstream_'.$e->status],424);}
    catch(Throwable $e){respond(['error'=>'Las oportunidades recibidas no tienen el formato esperado.','code'=>'opportunities_invalid_response'],424);}
}
// Las etiquetas que ya existen en la cuenta, para elegirlas al editar un contacto.
if($path==='/api/workspace/tags'&&$method==='GET'){
    if(!($membership['capabilities']['viewContacts']??false))respond(['error'=>'Tu usuario no tiene permiso para consultar contactos.'],403);
    require_once __DIR__.'/GhlGateway.php';
    $key='tags:'.$id;
    try{$stored=query('SELECT value FROM app_state WHERE name=?',[$key])->fetchColumn();}catch(PDOException $e){$stored=false;}
    $stored=is_string($stored)?json_decode($stored,true):null;
    if(is_array($stored)&&is_array($stored['names']??null)&&time()-(int)($stored['at']??0)<600)respond(['items'=>$stored['names']]);
    try{
        $data=(new GhlGateway())->execute($connection,fn(GhlClient $client)=>$client->locationTags($connection['location_id']),false);
        $names=[];
        foreach(is_array($data['tags']??null)?array_slice($data['tags'],0,2000):[] as $tag){
            $name=is_array($tag)?($tag['name']??null):$tag;
            if(is_string($name)&&trim($name)!==''&&mb_strlen(trim($name))<=100)$names[mb_strtolower(trim($name))]=trim($name);
        }
        $names=array_values($names);usort($names,fn($a,$b)=>strcasecmp($a,$b));
        try{query('INSERT INTO app_state(name,value) VALUES(?,?) ON DUPLICATE KEY UPDATE value=VALUES(value)',[$key,json_encode(['at'=>time(),'names'=>$names],JSON_UNESCAPED_UNICODE)]);}catch(PDOException $e){}
        respond(['items'=>$names]);
    }
    catch(GhlCooldown $e){header('Retry-After: '.$e->retryAfter);respond(['error'=>'Las etiquetas tardan más de lo normal. Vuelve a intentarlo en un momento.','retryAfter'=>$e->retryAfter],429);}
    catch(GhlApiException $e){respond(['error'=>'No se pudieron consultar las etiquetas. Código del canal: '.$e->status.'.','code'=>'tags_upstream_'.$e->status],424);}
    catch(Throwable $e){respond(['error'=>'Las etiquetas recibidas no tienen el formato esperado.','code'=>'tags_invalid_response'],424);}
}
if($path==='/api/workspace/contact-fields'&&$method==='GET'){
    if(!($membership['capabilities']['viewContacts']??false))respond(['error'=>'Tu usuario no tiene permiso para consultar contactos.'],403);
    require_once __DIR__.'/ContactFieldDirectory.php';
    try{respond(['items'=>(new ContactFieldDirectory())->get($connection)]);}
    catch(GhlCooldown $e){header('Retry-After: '.$e->retryAfter);respond(['error'=>'Los campos tardan más de lo normal. Vuelve a intentarlo en un momento.','retryAfter'=>$e->retryAfter],429);}
    catch(GhlApiException $e){respond(['error'=>'No se pudieron consultar los nombres de los campos.','code'=>'contact_fields_upstream_'.$e->status],424);}
    catch(Throwable $e){respond(['error'=>'Los campos recibidos no tienen el formato esperado.','code'=>'contact_fields_invalid_response'],424);}
}
if(in_array($path,['/api/workspace/inbox','/api/ghl/inbox'],true) && $method==='GET') {
    session_write_close();
    $puedeFiltrarAsesor=($GLOBALS['motorPuente']['filtrarAsesor']??false)===true
        &&($membership['capabilities']['assignedDataOnly']??false)!==true;
    $advisor=$_GET['advisor']??null;
    if($advisor!==null){
        if(!$puedeFiltrarAsesor)respond(['error'=>'El filtro por asesor está disponible para administración.'],403);
        if(!is_string($advisor)||!preg_match('/^[A-Za-z0-9_-]{1,80}$/D',$advisor)
            ||!query('SELECT 1 FROM external_users WHERE connection_id=? AND active=TRUE AND external_user_id=?',[$id,$advisor])->fetchColumn()){
            respond(['error'=>'Ese asesor no está en el equipo activo de la subcuenta.'],422);
        }
    }
    $state=query('SELECT last_success_at,last_error,next_sync_at,request_not_before,enabled,requests_today,quota FROM ghl_sync_state WHERE connection_id=?',[$id])->fetch();
    $requested=filter_var($_GET['limit']??null,FILTER_VALIDATE_INT);
    $limit=in_array($requested,[20,50,100],true)?$requested:(int)(query('SELECT inbox_limit FROM connection_preferences WHERE connection_id=?',[$id])->fetchColumn()?:20);
    if(!in_array($limit,[20,50,100],true))$limit=20;
    if(!isset($_GET['query']))query('INSERT INTO connection_preferences(connection_id,inbox_limit) VALUES(?,?) ON DUPLICATE KEY UPDATE inbox_limit=VALUES(inbox_limit)',[$id,$limit]);
    ['filters'=>$filters]=InboxFeed::readFilters($_GET,$membership);
    if($advisor!==null)$filters['assignedTo']=$advisor;
    if(isset($_GET['query'])&&!isset($filters['query']))respond(['error'=>'Escribe un término de búsqueda válido.'],422);
    // The position to continue from is the one the previous page handed back.
    $cursor=$_GET['startAfter']??null;
    if($cursor!==null&&(!is_string($cursor)||!preg_match('/^[0-9]{1,16}$/D',$cursor)))respond(['error'=>'Referencia de página inválida'],422);
    try{
        $feed=(new InboxFeed())->load($connection,$limit,$filters,$membership,$cursor!==null?$cursor:null);
        require_once __DIR__.'/ContactProfile.php';
        $feed['items']=ContactProfile::completarFotos((int)$id,$feed['items'],'contactId',true);
        // Quien ve toda la subcuenta ve también de quién es cada conversación: se envían los nombres del equipo.
        $team=($membership['capabilities']['assignedDataOnly']??false)===true?null:query('SELECT external_user_id AS id,display_name AS name FROM external_users WHERE connection_id=? AND active=TRUE',[$id])->fetchAll(PDO::FETCH_KEY_PAIR);
        if(isset($GLOBALS['motorPuente']['recordatorios']))$feed['reminders']=($GLOBALS['motorPuente']['recordatorios'])();
        respond($feed+['syncIntervalSeconds'=>max(60,(int)$connection['sync_interval_seconds']),'limit'=>$limit,'state'=>$state?:null,'team'=>$team,'canFilterAdvisor'=>$puedeFiltrarAsesor,'unreadBadge'=>InboxFeed::unreadBadge((int)$id,$membership),'unreadConversations'=>InboxFeed::unreadConversations((int)$id,$membership)]);
    }
    catch(GhlCooldown $e){header('Retry-After: '.$e->retryAfter);respond(['error'=>'Esperando turno para buscar en la cuenta.','retryAfter'=>$e->retryAfter],429);}
    catch(GhlApiException $e){if($e->status===429){$espera=max(30,$e->retryAfter);header('Retry-After: '.$espera);respond(['error'=>'Esperando turno para buscar en la cuenta.','retryAfter'=>$espera],429);}respond(['error'=>'No se pudo consultar la bandeja. Revisa los permisos de lectura.','code'=>'inbox_upstream_'.$e->status],424);}
    catch(InvalidArgumentException $e){respond(['error'=>'Comprueba la conexión antes de consultar la bandeja.'],422);}
    catch(Throwable $e){respond(['error'=>'La bandeja recibida no tiene el formato esperado.','code'=>'inbox_invalid_response'],424);}
}
// Near-live updates: the browser asks Ágora, never the account. The answer is a
// token that only changes when the conversations changed, and the account itself
// is read by one shared pass per connection however many people are looking.
if($path==='/api/workspace/pulse'&&$method==='GET'){
    session_write_close();
    require_once __DIR__.'/Pulse.php';
    try{
        $beat=(new Pulse())->read($connection,$membership,($_GET['refresh']??'1')!=='0');
        // Si hay avisos esperando, quien tenga una pantalla abierta los hace salir
        // en el acto, una vez respondido: no depende de que el cron corra.
        $waiting=(int)query("SELECT COUNT(*) FROM push_queue WHERE connection_id=? AND state='pending' AND not_before<=UNIX_TIMESTAMP()",[$id])->fetchColumn();
        if($waiting>0){require_once __DIR__.'/PushDelivery.php';respondThen($beat,fn()=>PushDelivery::deliverPending(5));}
        respond($beat);
    }
    catch(Throwable $e){respond(['error'=>'No se pudo comprobar si hay novedades.','code'=>'pulse_failed'],424);}
}
if($path==='/api/workspace/read'&&$method==='POST'){
    $conversation=$_GET['conversationId']??'';
    if(!is_string($conversation)||!preg_match('/^[A-Za-z0-9_-]{1,80}$/D',$conversation))respond(['error'=>'Conversación inválida'],422);
    $known=InboxFeed::known($id,$conversation);
    if(!$known||!InboxPropias::puedeAbrir($connection,$known,$membership))respond(['error'=>'Conversación no disponible en esta cuenta'],404);
    try{(new InboxFeed())->markRead($connection,$known);respond(['read'=>true,'unreadBadge'=>InboxFeed::unreadBadge((int)$id,$membership)]);}
    catch(GhlCooldown $e){header('Retry-After: '.$e->retryAfter);respond(['error'=>'La marca de leído está en espera.','retryAfter'=>$e->retryAfter],429);}
    catch(GhlApiException $e){respond(['error'=>'No se pudo marcar como leída. Revisa el permiso de escritura de conversaciones.','code'=>'read_upstream_'.$e->status],424);}
    catch(Throwable $e){respond(['error'=>'No se pudo marcar como leída.','code'=>'read_failed'],424);}
}
// Plantillas aprobadas de WhatsApp de esta cuenta, para escribir pasadas las 24 horas.
if($path==='/api/workspace/templates'&&$method==='GET') {
    if(!($membership['capabilities']['sendMessages']??false))respond(['error'=>'Tu usuario no tiene permiso para responder.'],403);
    // Agora New App 2.27.0: las plantillas son los flujos de trabajo que el dueño eligió en Agencia (la cuenta no entrega las de Meta).
    require_once __DIR__.'/WhatsappFlows.php';
    try {$items=WhatsappFlows::forInbox((int)$id);respond(['items'=>$items,'configured'=>(bool)$items,'flows'=>true]);}
    catch(Throwable $e){respond(['error'=>'No se pudieron leer las plantillas de esta subcuenta.','code'=>'templates_failed'],424);}
}
// Asignar una conversación: pasa a ser responsable el compañero elegido, tanto del
// contacto como de sus oportunidades abiertas. Sólo administradores de la subcuenta.
if($path==='/api/workspace/assign'&&$method==='POST'){
    $conversation=$_GET['conversationId']??'';
    if(!is_string($conversation)||!preg_match('/^[A-Za-z0-9_-]{1,80}$/D',$conversation))respond(['error'=>'Conversación inválida'],422);
    $record=InboxFeed::known($id,$conversation);
    if(!$record||!InboxPropias::puedeAbrir($connection,$record,$membership))respond(['error'=>'Conversación no disponible en esta subcuenta'],404);
    require_once __DIR__.'/ConversationAssignment.php';
    try{respond((new ConversationAssignment())->assign($connection,$record,$membership,body()));}
    catch(ActionProblem $e){if($e->retryAfter)header('Retry-After: '.$e->retryAfter);respond(['error'=>$e->getMessage(),'code'=>$e->reason,'retryAfter'=>$e->retryAfter],$e->httpStatus);}
}
// Una conversación concreta, para abrirla desde un aviso aunque no esté entre las últimas.
if($path==='/api/workspace/conversation'&&$method==='GET'){
    $conversation=$_GET['conversationId']??'';
    if(!is_string($conversation)||!preg_match('/^[A-Za-z0-9_-]{1,80}$/D',$conversation))respond(['error'=>'Conversación inválida'],422);
    if(isset($_GET['contactId'])){
        $contactId=$_GET['contactId'];
        if(!is_string($contactId)||!preg_match('/^[A-Za-z0-9_-]{1,80}$/D',$contactId))respond(['error'=>'Contacto inválido'],422);
        try{$record=(new InboxFeed())->abrirResultado($connection,$conversation,$contactId,$membership);}
        catch(GhlCooldown $e){header('Retry-After: '.$e->retryAfter);respond(['error'=>'Esperando turno para abrir la conversación.','retryAfter'=>$e->retryAfter],429);}
        catch(GhlApiException $e){respond(['error'=>'No se pudo abrir la conversación en la cuenta.'],424);}
        catch(Throwable $e){respond(['error'=>'No se pudo abrir la conversación en la cuenta.'],424);}
        if(!$record)respond(['error'=>'Esa conversación ya no está disponible.'],404);
        respond(['conversation'=>$record]);
    }
    $record=InboxFeed::known($id,$conversation);
    if(!$record||!InboxPropias::puedeAbrir($connection,$record,$membership))respond(['error'=>'Esa conversación ya no está disponible.','code'=>'conversation_unavailable'],404);
    respond(['conversation'=>$record]);
}
// Agora New App 2.40.0 · Nombres de las automatizaciones (flujos de trabajo) de la cuenta, para el recorrido de cada
// conversación en la Bandeja (comentario → automatización → DM → respuesta). Solo id y nombre; se guardan 15 minutos.
// Sin el permiso de lectura de flujos responde una lista vacía: la Bandeja dice «Automatización» sin nombre.
if($path==='/api/workspace/automatizaciones'&&$method==='GET'){
    require_once __DIR__.'/GhlGateway.php';
    $clave='flujos:'.(int)$id;$hay=null;
    try{$raw=query('SELECT value,UNIX_TIMESTAMP(updated_at) AS t FROM app_state WHERE name=?',[$clave])->fetch();if($raw&&time()-(int)$raw['t']<900)$hay=json_decode((string)$raw['value'],true);}catch(Throwable){$hay=null;}
    if(!is_array($hay)){
        $hay=[];
        try{$data=(new GhlGateway())->execute($connection,fn(GhlClient $c)=>$c->workflows((string)$connection['location_id']),false,true);
            foreach((is_array($data['workflows']??null)?$data['workflows']:[]) as $w){
                if(!is_array($w))continue;$wid=(string)($w['id']??'');$nom=trim((string)($w['name']??''));
                if(preg_match('/^[A-Za-z0-9_-]{1,80}$/D',$wid)&&$nom!==''&&count($hay)<500)$hay[$wid]=mb_substr($nom,0,160);
            }
            try{query('INSERT INTO app_state(name,value) VALUES(?,?) ON DUPLICATE KEY UPDATE value=VALUES(value),updated_at=CURRENT_TIMESTAMP',[$clave,json_encode((object)$hay,JSON_THROW_ON_ERROR|JSON_UNESCAPED_UNICODE)]);}catch(Throwable){}
        }catch(Throwable){$hay=[];}
    }
    respond(['nombres'=>(object)$hay]);
}
if((in_array($path,['/api/workspace/messages','/api/ghl/messages'],true) && $method==='GET')||($path==='/api/workspace/send'&&$method==='POST')||($path==='/api/workspace/adjunto'&&in_array($method,['POST','DELETE'],true))
    ||($path==='/api/workspace/reminders'&&isset($GLOBALS['motorPuente']['guardarRecordatorio'])&&in_array($method,['POST','DELETE'],true))) {
    $conversation=$_GET['conversationId']??'';
    if(!is_string($conversation)||!preg_match('/^[A-Za-z0-9_-]{1,80}$/D',$conversation))respond(['error'=>'Conversación inválida'],422);
    $record=InboxFeed::known($id,$conversation);
    if(!$record||!InboxPropias::puedeAbrir($connection,$record,$membership))respond(['error'=>'Conversación no disponible en esta subcuenta'],404);
    if($path==='/api/workspace/reminders')respond(($GLOBALS['motorPuente']['guardarRecordatorio'])($conversation,$method,body(),$record));
    // Agora New App 2.50.11: fotos y archivos por trozos (Adjuntos.php).
    if($path==='/api/workspace/adjunto'){
        if(!($membership['capabilities']['sendMessages']??false))respond(['error'=>'Tu usuario tiene acceso de lectura, pero no permiso para responder.'],403);
        if(session_status()===PHP_SESSION_ACTIVE)session_write_close();
        require_once __DIR__.'/Adjuntos.php';
        try{respond((new Adjuntos())->atender($connection,$record,$method,$_GET,$_FILES['trozo']??null,(int)($GLOBALS['motorPuente']['autor']['id']??0)));}
        catch(SendProblem $e){if($e->retryAfter)header('Retry-After: '.$e->retryAfter);respond(['error'=>$e->getMessage(),'code'=>$e->reason,'retryAfter'=>$e->retryAfter],$e->httpStatus);}
    }
    $known=[$record];
    if($path==='/api/workspace/send'){
        if(!($membership['capabilities']['sendMessages']??false))respond(['error'=>'Tu usuario tiene acceso de lectura, pero no permiso para responder.'],403);
        require_once __DIR__.'/MessageSender.php';
        $contact=$record;
        // Agora New App 2.19.1: se anota quién de Ágora envió el mensaje (la cuenta no guarda el usuario de un envío por integración).
        $isAudio=str_starts_with(strtolower($_SERVER['CONTENT_TYPE']??''),'multipart/form-data');
        $entrada=$isAudio?['channel'=>'WhatsApp','requestId'=>$_POST['requestId']??null]:body();
        $tpl=is_array($entrada['template']??null)?(string)($entrada['template']['id']??''):'';
        if(str_starts_with($tpl,'flujo:')){
            // Agora New App 2.27.0: plantilla por flujo. Solo por WhatsApp y con el contacto de esta conversación.
            require_once __DIR__.'/WhatsappFlows.php';
            $req=$entrada['requestId']??null;$wf=substr($tpl,6);
            if(!is_string($req)||!preg_match('/^[A-Za-z0-9_-]{16,64}$/D',$req)||!preg_match('/^[A-Za-z0-9_-]{1,80}$/D',$wf))respond(['error'=>'Pedido inválido.','code'=>'invalid_message'],422);
            if(($entrada['channel']??'')!=='WhatsApp'||!in_array('WhatsApp',array_column(array_filter(MessageSender::availableChannels($connection,$contact),fn($c)=>$c['available']),'type'),true))respond(['error'=>'Este contacto no tiene WhatsApp disponible.','code'=>'unsupported_channel'],422);
            if(!preg_match('/^[A-Za-z0-9_-]{1,80}$/D',(string)($contact['contactId']??''))||($contact['locationId']??null)!==$connection['location_id'])respond(['error'=>'Actualiza la conversación antes de responder.','code'=>'invalid_contact'],422);
            $autor=$GLOBALS['motorPuente']['autor']??null;
            try{respond((new WhatsappFlows())->send($connection,$contact,$wf,$req,is_array($autor)?['nombre'=>(string)($autor['nombre']??''),'externo'=>$membership['self_id']??null]:null));}
            catch(FlowProblem $e){if($e->retryAfter)header('Retry-After: '.$e->retryAfter);respond(['error'=>$e->getMessage(),'code'=>$e->reason,'retryAfter'=>$e->retryAfter],$e->httpStatus);}
        }
        try {$enviado=(new MessageSender())->send($connection,$contact,$entrada,$isAudio?($_FILES['audio']??[]):null,isset($GLOBALS['motorPuente']['autor']['id'])?(int)$GLOBALS['motorPuente']['autor']['id']:null);
            // Agora New App 2.46.2: quien responde ya leyó: la conversación deja de salir en «No leídas» (en Ágora al instante y en la cuenta justo después).
            try{query('UPDATE conversation_index SET payload=JSON_SET(payload,\'$.unreadCount\',0),unread_count=0 WHERE connection_id=? AND conversation_id=?',[$id,$record['id']]);}catch(Throwable $e){}
            $leer=$record;register_shutdown_function(function()use($connection,$leer){
                if(function_exists('litespeed_finish_request'))@litespeed_finish_request();elseif(function_exists('fastcgi_finish_request'))@fastcgi_finish_request();
                try{(new InboxFeed())->markRead($connection,$leer);}catch(Throwable $e){}
            });
            $mid=$enviado['messageId']??null;$autor=$GLOBALS['motorPuente']['autor']??null;
            if(is_string($mid)&&$mid!==''&&is_array($autor)&&$autor['nombre']!==''){try{query('INSERT IGNORE INTO message_authors(connection_id,message_id,author_name,external_user_id,erp_user_id) VALUES(?,?,?,?,?)',[$id,$mid,mb_substr($autor['nombre'],0,120),$membership['self_id']??null,$autor['id']]);}catch(Throwable $e){error_log('Agora autores: '.get_class($e));}}
            respond($enviado);}
        catch(SendProblem $e){respond(['error'=>$e->getMessage(),'code'=>$e->reason,'retryAfter'=>$e->retryAfter],$e->httpStatus);}
    }
    try {$cursor=MessageHistory::cursor($_GET['lastMessageId']??null);}
    catch(InvalidArgumentException $e){respond(['error'=>'Referencia de historial inválida'],422);}
    try {
        $feed=new MessageFeed();
        $page=$cursor?$feed->older($connection,$conversation,$cursor):$feed->recent($connection,$conversation,($_GET['refresh']??'')==='1',($_GET['vivo']??'')==='1');
        // Las redes por las que escribió el contacto se recuerdan, y los canales posibles vuelven con el historial.
        require_once __DIR__.'/ConversationNetworks.php';
        ConversationNetworks::remember((int)$id,$conversation,$page['items']??[]);
        // Agora New App 2.50.11: nombre y peso de los archivos enviados desde Ágora (la cuenta solo guarda su dirección).
        try{require_once __DIR__.'/Adjuntos.php';$page['archivos']=(object)Adjuntos::nombres((int)$id,$page['items']??[]);}catch(Throwable){}
        // Agora New App 2.27.0: plantillas pedidas por flujo en esta conversación: las que ya salieron y las que aún no aparecen.
        if(!$cursor){try{require_once __DIR__.'/WhatsappFlows.php';$page['plantillas']=WhatsappFlows::track((int)$id,$conversation,$page['items']??[]);}catch(Throwable){$page['plantillas']=['vistas'=>[],'pendientes'=>[]];}}
        // Agora New App 2.19.1: quién envió cada mensaje saliente. «autores»: los enviados desde Ágora; «equipo»: nombres de los
        // usuarios de la cuenta, para los que la cuenta sí anota con su usuario. Solo nombres, nada más.
        $autoresConfirmados=false;
        try{$ids=array_values(array_filter(array_map(fn($m)=>is_array($m)&&($m['direction']??'')==='outbound'?($m['id']??null):null,$page['items']??[]),'is_string'));
            $page['autores']=[];if($ids){$ph=implode(',',array_fill(0,count($ids),'?'));foreach(query("SELECT message_id,author_name FROM message_authors WHERE connection_id=? AND message_id IN ($ph)",array_merge([$id],$ids))->fetchAll() as $a)$page['autores'][$a['message_id']]=$a['author_name'];}
            $page['equipo']=[];foreach(query('SELECT external_user_id AS id,display_name AS name FROM external_users WHERE connection_id=? LIMIT 300',[$id])->fetchAll() as $eu)$page['equipo'][$eu['id']]=$eu['name'];
            $autoresConfirmados=true;
        }catch(Throwable $e){$page['autores']=$page['autores']??[];$page['equipo']=$page['equipo']??[];}
        if(isset($GLOBALS['motorPuente']['avisoChatExterno'])){
            try{
                require_once __DIR__.'/ExternalChatMessages.php';
                $externo=$autoresConfirmados&&ExternalChatMessages::hasConfirmed((int)$id,$page['items']??[],$page['autores']);
                $page['avisoChatExterno']=$externo;
                $page['avisoChatExterno']=($GLOBALS['motorPuente']['avisoChatExterno'])($conversation,$externo);
            }catch(Throwable $e){error_log('Agora aviso de chat externo: '.get_class($e));}
        }
        if(!$cursor&&isset($GLOBALS['motorPuente']['recordatorioEnChat'])){
            try{$page['reminder']=($GLOBALS['motorPuente']['recordatorioEnChat'])($conversation,$page['items'],$page['autores']);}
            catch(Throwable $e){error_log('Agora recordatorio: '.get_class($e));}
        }
        if(($membership['capabilities']['sendMessages']??false)===true){
            require_once __DIR__.'/MessageSender.php';
            $page['channels']=MessageSender::availableChannels($connection,$record);
        }
        respond($page);
    } catch(GhlCooldown $e) {header('Retry-After: '.$e->retryAfter);respond(['error'=>'La cuenta tarda en responder. Vuelve a intentarlo en un momento.','retryAfter'=>$e->retryAfter],429);}
    catch(GhlApiException $e){respond(['error'=>'No se pudieron leer los mensajes. Código del canal: '.$e->status.'. Revisa los permisos de lectura.','code'=>'messages_upstream_'.$e->status],424);}
    catch(HistoryFormatException $e) {respond(['error'=>'El historial recibido no tiene el formato esperado. Código: messages_'.$e->reason.'.','code'=>'messages_'.$e->reason],424);}
    catch(Throwable $e) {respond(['error'=>'El historial recibido no tiene el formato esperado. Código: messages_invalid_response.','code'=>'messages_invalid_response'],424);}
}
respond(['error'=>'Not found'],404);
