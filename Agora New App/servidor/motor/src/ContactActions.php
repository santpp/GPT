<?php
/* © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt. */
declare(strict_types=1);
require_once __DIR__.'/GhlGateway.php';
require_once __DIR__.'/ContactActivity.php';

final class ActionProblem extends RuntimeException {
    public function __construct(public readonly string $reason,public readonly int $httpStatus,string $message,public readonly int $retryAfter=0) {
        parent::__construct($message);
    }
}

/**
 * Quick actions on the contact of an open conversation: create a note, create a
 * task, complete or reopen a task. Creating is not idempotent upstream, so each
 * attempt is recorded under a browser-supplied key and identical content is
 * never sent twice, the same way message sending works.
 */
final class ContactActions {
    public function __construct(private readonly GhlGateway $gateway=new GhlGateway()) {}

    public function note(array $connection,string $contactId,array $membership,array $input):array {
        $body=self::text($input['body']??null,5000);
        if($body===null)throw new ActionProblem('invalid_note',422,'Escribe una nota de hasta 5.000 caracteres.');
        return $this->run($connection,$contactId,$membership,$input,'note',['body'=>$body],
            fn(GhlClient $client):array=>$client->createContactNote($contactId,['body'=>$body]),'note');
    }

    public function task(array $connection,string $contactId,array $membership,array $input):array {
        $title=self::text($input['title']??null,190);
        if($title===null)throw new ActionProblem('invalid_task',422,'Escribe un título de hasta 190 caracteres.');
        $due=self::due($input['dueDate']??null);
        if($due===null)throw new ActionProblem('invalid_due_date',422,'Indica una fecha de vencimiento válida.');
        $note=self::text($input['body']??null,2000);
        // The published contract marks title, dueDate and completed as required.
        $payload=['title'=>$title,'dueDate'=>$due,'completed'=>false]+($note!==null?['body'=>$note]:[]);
        return $this->run($connection,$contactId,$membership,$input,'task',$payload,
            fn(GhlClient $client):array=>$client->createContactTask($contactId,$payload),'task');
    }

    public function completeTask(array $connection,string $contactId,array $membership,array $input):array {
        $task=$input['taskId']??null;
        if(!is_string($task)||!preg_match('/^[A-Za-z0-9_-]{1,80}$/D',$task))throw new ActionProblem('invalid_task_id',422,'Selecciona una tarea válida.');
        $completed=$input['completed']??null;
        if(!is_bool($completed))throw new ActionProblem('invalid_task_state',422,'Indica si la tarea queda completada.');
        return $this->run($connection,$contactId,$membership,$input,'task-state',['taskId'=>$task,'completed'=>$completed],
            fn(GhlClient $client):array=>$client->completeContactTask($contactId,$task,$completed),'task');
    }

    /** Fields the panel may edit, each written only when the person changed it. */
    private const FIELDS=[
        'firstName'=>90,'lastName'=>90,'name'=>190,'email'=>190,'phone'=>60,'companyName'=>190,
        'address1'=>190,'city'=>120,'state'=>120,'postalCode'=>40,'country'=>80,'website'=>250,'source'=>190,'timezone'=>80,
    ];

    /**
     * Edits the contact record and its tags. Tags travel through the dedicated
     * add and remove endpoints, never through the update field, whose own
     * documentation says it overwrites every tag the contact has.
     */
    public function contact(array $connection,string $contactId,array $membership,array $input):array {
        $fields=$input['fields']??[];
        if(!is_array($fields)||($fields!==[]&&array_is_list($fields)))throw new ActionProblem('invalid_contact_fields',422,'Revisa los datos de la ficha.');
        $payload=[];
        foreach(self::FIELDS as $field=>$max) {
            if(!array_key_exists($field,$fields))continue;
            $value=$fields[$field];
            if($value===null||(is_string($value)&&trim($value)===''))  {$payload[$field]='';continue;}
            if(!is_string($value)||mb_strlen(trim($value))>$max)throw new ActionProblem('invalid_contact_fields',422,'Revisa los datos de la ficha: hay un campo demasiado largo o con un formato inesperado.');
            $payload[$field]=trim($value);
        }
        // Agora New App · La ficha permite corregir el nombre completo. La cuenta actualiza la identidad a partir de nombre y apellido.
        if(($payload['name']??'')!==''&&!isset($payload['firstName'],$payload['lastName'])) {
            [$nombre,$apellido]=preg_split('/\s+/u',$payload['name'],2)+[1=>''];
            $payload+=['firstName'=>$nombre,'lastName'=>$apellido];
            if(mb_strlen($payload['firstName'])>self::FIELDS['firstName']||mb_strlen($payload['lastName'])>self::FIELDS['lastName'])
                throw new ActionProblem('invalid_contact_fields',422,'Escribe el nombre y el apellido en sus campos separados.');
        }
        unset($payload['name']); // La edición usa nombre y apellido, sin enviar una tercera versión del nombre.
        if(($payload['email']??'')!==''&&!filter_var($payload['email'],FILTER_VALIDATE_EMAIL))throw new ActionProblem('invalid_contact_email',422,'El correo no tiene un formato válido.');
        if(($payload['phone']??'')!==''&&!preg_match('/^\+?[0-9 ()\-.]{5,60}$/D',$payload['phone']))throw new ActionProblem('invalid_contact_phone',422,'El teléfono sólo puede tener números y los signos + ( ) - . y espacios.');
        // The account publishes no birth-date format for writing, so only a plain
        // calendar date is accepted and it is sent exactly as the schema lists it.
        if(array_key_exists('dateOfBirth',$fields)) {
            $birth=$fields['dateOfBirth'];
            if($birth===null||$birth==='')$payload['dateOfBirth']='';
            elseif(is_string($birth)&&preg_match('/^\d{4}-\d{2}-\d{2}$/D',$birth)&&checkdate((int)substr($birth,5,2),(int)substr($birth,8,2),(int)substr($birth,0,4)))$payload['dateOfBirth']=$birth;
            else throw new ActionProblem('invalid_birth_date',422,'La fecha de nacimiento debe ser una fecha real en formato AAAA-MM-DD.');
        }
        if(array_key_exists('dnd',$fields)) {
            if(!is_bool($fields['dnd']))throw new ActionProblem('invalid_contact_fields',422,'El indicador de no contactar debe ser sí o no.');
            $payload['dnd']=$fields['dnd'];
        }
        // Only a member imported from this very account may be made responsible.
        if(array_key_exists('assignedTo',$fields)) {
            if(($membership['can_assign']??false)!==true)throw new ActionProblem('assign_forbidden',403,'Sólo los administradores de esta subcuenta pueden cambiar el responsable.');
            $assignee=$fields['assignedTo'];
            if($assignee===null||$assignee==='')$payload['assignedTo']=null; // Agora New App 2.50.20 (como Mobile 1.10.31): el texto vacío se ignoraba
            elseif(is_string($assignee)&&preg_match('/^[A-Za-z0-9_-]{1,80}$/D',$assignee)
                &&query('SELECT 1 FROM external_users WHERE connection_id=? AND external_user_id=? AND active=TRUE LIMIT 1',[$connection['id'],$assignee])->fetchColumn())$payload['assignedTo']=$assignee;
            else throw new ActionProblem('unknown_assignee',422,'Ese responsable no pertenece al equipo importado de esta cuenta.');
        }
        $custom=[];
        foreach(is_array($fields['customFields']??null)?array_slice($fields['customFields'],0,200):[] as $field) {
            if(!is_array($field)||!is_string($field['id']??null)||!preg_match('/^[A-Za-z0-9_-]{1,80}$/D',$field['id']))continue;
            $value=$field['value']??'';
            if(is_array($value)) {
                // A multiple-choice field answers with the chosen options.
                $choices=[];
                foreach(array_slice($value,0,50) as $choice) {
                    if(!is_scalar($choice))throw new ActionProblem('invalid_contact_fields',422,'Una opción de un campo personalizado no tiene un formato válido.');
                    $choice=trim((string)$choice);
                    if($choice!==''&&mb_strlen($choice)<=300)$choices[]=$choice;
                }
                $custom[]=['id'=>$field['id'],'field_value'=>array_values(array_unique($choices))];
                continue;
            }
            if(is_bool($value)){$custom[]=['id'=>$field['id'],'field_value'=>$value];continue;}
            if(!is_scalar($value)||mb_strlen((string)$value)>5000)throw new ActionProblem('invalid_contact_fields',422,'Un campo personalizado supera el tamaño admitido.');
            // The account reads custom values as "value" but writes them as "field_value".
            $custom[]=['id'=>$field['id'],'field_value'=>is_int($value)||is_float($value)?$value:(string)$value];
        }
        if($custom)$payload['customFields']=$custom;
        $add=self::tagList($input['addTags']??[]);
        $remove=self::tagList($input['removeTags']??[]);
        if($payload===[]&&$add===[]&&$remove===[])throw new ActionProblem('nothing_to_change',422,'No has cambiado nada en la ficha.');
        return $this->run($connection,$contactId,$membership,$input,'contact',['fields'=>$payload,'add'=>$add,'remove'=>$remove],
            function(GhlClient $client)use($contactId,$payload,$add,$remove):array {
                $response=$payload!==[]?$client->updateContact($contactId,$payload):['contact'=>['id'=>$contactId]];
                if($add)$client->addContactTags($contactId,$add);
                if($remove)$client->removeContactTags($contactId,$remove);
                return $response;
            },'contact');
    }

    /** @return list<string> */
    private static function tagList(mixed $value):array {
        if(!is_array($value)||!array_is_list($value))return [];
        $tags=[];
        foreach(array_slice($value,0,25) as $tag) {
            if(!is_string($tag))continue;
            $tag=trim($tag);
            if($tag!==''&&mb_strlen($tag)<=100)$tags[]=$tag;
        }
        return array_values(array_unique($tags));
    }

    /**
     * Shared guard: permission, one attempt per key, no identical repeat while a
     * previous one is unresolved, and the stored activity invalidated on success.
     */
    private function run(array $connection,string $contactId,array $membership,array $input,string $action,array $payload,Closure $operation,string $resultKey):array {
        if(!preg_match('/^[A-Za-z0-9_-]{1,80}$/D',$contactId))throw new ActionProblem('invalid_contact',422,'Actualiza la conversación antes de continuar.');
        if(($membership['capabilities']['editContacts']??false)!==true)throw new ActionProblem('action_forbidden',403,'Tu usuario puede consultar, pero no modificar la ficha del contacto.');
        if($connection['status']!=='connected')throw new ActionProblem('connection_unverified',422,'Comprueba la conexión antes de continuar.');
        $request=$input['requestId']??null;
        if(!is_string($request)||!preg_match('/^[A-Za-z0-9_-]{16,64}$/D',$request))throw new ActionProblem('invalid_request_key',422,'Vuelve a cargar la conversación antes de repetir la acción.');
        $id=(int)$connection['id'];
        $hash=hash('sha256',json_encode([$action,$contactId,$payload],JSON_THROW_ON_ERROR));
        $lock='agora-action:'.$id.':'.substr(hash('sha256',$contactId),0,32);
        if((int)query('SELECT GET_LOCK(?,0)',[$lock])->fetchColumn()!==1)throw new ActionProblem('action_busy',409,'Hay una acción en curso sobre este contacto. Espera antes de repetir.',2);
        try {
            // Agora New App 2.50.20: un intento sin confirmar deja de bloquear a los 5 minutos (antes, para siempre).
            query("DELETE FROM contact_action_attempts WHERE connection_id=? AND contact_id=? AND request_hash=? AND state IN ('running','unknown') AND created_at<CURRENT_TIMESTAMP-INTERVAL 5 MINUTE",[$id,$contactId,$hash]);
            $attempt=query('SELECT * FROM contact_action_attempts WHERE connection_id=? AND request_id=?',[$id,$request])->fetch();
            if($attempt) {
                if(!hash_equals($attempt['request_hash'],$hash))throw new ActionProblem('request_conflict',409,'Este identificador corresponde a otra acción.');
                if($attempt['state']==='accepted')return ['state'=>'accepted','id'=>$attempt['result_id'],'requestId'=>$request];
                if(in_array($attempt['state'],['running','unknown'],true))throw $this->unknown();
                if($attempt['state']==='rejected')throw new ActionProblem('action_rejected',422,'La acción anterior fue rechazada. Revisa los datos y los permisos antes de repetirla.');
            }
            // A new browser key must not repeat identical content with an uncertain result.
            if(query("SELECT request_id FROM contact_action_attempts WHERE connection_id=? AND contact_id=? AND request_hash=? AND state IN ('running','unknown') LIMIT 1",[$id,$contactId,$hash])->fetchColumn())throw $this->unknown();
            query("INSERT INTO contact_action_attempts(connection_id,request_id,contact_id,action,request_hash,state) VALUES(?,?,?,?,?,'running')",[$id,$request,$contactId,$action,$hash]);
            try {
                $response=$this->gateway->execute($connection,$operation,false);
                $result=self::identifier($response[$resultKey]['id']??null);
                query("UPDATE contact_action_attempts SET state='accepted',result_id=?,error_code=NULL WHERE connection_id=? AND request_id=?",[$result,$id,$request]);
                // The panel must show the new state, not the window cached a moment ago.
                ContactActivity::forget($id,$contactId);
                if($action==='contact')query('DELETE FROM contact_profile_cache WHERE connection_id=? AND contact_id=?',[$id,$contactId]);
                $out=['state'=>'accepted','id'=>$result,'requestId'=>$request];
                $fields=$payload['fields']??[];
                $contact=$response['contact']??null;
                if($action==='contact'&&$fields&&!array_diff_key($fields,['firstName'=>true,'lastName'=>true])
                    &&!$payload['add']&&!$payload['remove']&&$result===$contactId
                    &&($contact['locationId']??null)===$connection['location_id']
                    &&array_key_exists('firstName',$contact)&&array_key_exists('lastName',$contact)){
                    $names=['firstName'=>trim((string)$contact['firstName']),'lastName'=>trim((string)$contact['lastName'])];
                    if(!array_diff_assoc($fields,$names))$out['confirmedName']=$names;
                }
                return $out;
            } catch(GhlCooldown $e) {
                query('DELETE FROM contact_action_attempts WHERE connection_id=? AND request_id=?',[$id,$request]);
                throw new ActionProblem('action_paused',429,'La cuenta tarda en responder. El cambio todavía no se aplicó: vuelve a intentarlo en un momento.',$e->retryAfter);
            } catch(GhlApiException $e) {
                if($e->status===429&&$action==='contact'&&empty($payload['add'])&&empty($payload['remove'])){
                    query('DELETE FROM contact_action_attempts WHERE connection_id=? AND request_id=?',[$id,$request]);
                    throw new ActionProblem('action_paused',429,'La cuenta pidió esperar. La ficha todavía no se actualizó.',max(30,$e->retryAfter));
                }
                if(in_array($e->status,[400,401,403,404,422],true)) {
                    query("UPDATE contact_action_attempts SET state='rejected',error_code=? WHERE connection_id=? AND request_id=?",['http_'.$e->status,$id,$request]);
                    throw new ActionProblem('action_rejected',422,in_array($e->status,[401,403],true)
                        ?'La cuenta rechazó la acción por permisos. Revisa el permiso de escritura de contactos.'
                        :'La cuenta rechazó la acción (código '.$e->status.'). Revisa los datos antes de repetirla.');
                }
                $this->markUnknown($id,$request);throw $this->unknown();
            } catch(Throwable $e) {$this->markUnknown($id,$request);throw $this->unknown();}
        } finally {query('SELECT RELEASE_LOCK(?)',[$lock]);}
    }

    private function markUnknown(int $id,string $request):void {
        query("UPDATE contact_action_attempts SET state='unknown',error_code='unconfirmed' WHERE connection_id=? AND request_id=?",[$id,$request]);
    }
    private function unknown():ActionProblem {
        return new ActionProblem('action_unconfirmed',409,'No se pudo confirmar la acción. Actualiza la ficha para ver si quedó hecha. Si no, podrás repetirla en unos minutos.');
    }

    private static function identifier(mixed $value):?string {
        return is_string($value)&&preg_match('/^[A-Za-z0-9_-]{1,100}$/D',$value)?$value:null;
    }
    private static function text(mixed $value,int $max):?string {
        if(!is_string($value))return null;
        $value=trim($value);
        return $value!==''&&mb_strlen($value)<=$max?$value:null;
    }
    /** Accepts a calendar date or a full timestamp and normalizes to ISO-8601 UTC. */
    private static function due(mixed $value):?string {
        if(!is_string($value)||!preg_match('/^\d{4}-\d{2}-\d{2}(?:[T ]\d{2}:\d{2}(?::\d{2})?(?:Z|[+-]\d{2}:?\d{2})?)?$/D',trim($value)))return null;
        $value=trim($value);
        try {$date=new DateTimeImmutable(strlen($value)===10?$value.'T12:00:00Z':$value,new DateTimeZone('UTC'));}
        catch(Exception $e){return null;}
        $year=(int)$date->format('Y');
        return $year>=2000&&$year<=2100?$date->setTimezone(new DateTimeZone('UTC'))->format('Y-m-d\TH:i:s\Z'):null;
    }
}
