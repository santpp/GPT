<?php
/* © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt. */
declare(strict_types=1);
require_once __DIR__.'/GhlGateway.php';
require_once __DIR__.'/PipelineDirectory.php';
require_once __DIR__.'/ContactActions.php';
require_once __DIR__.'/ContactProfile.php';

/**
 * Creating an opportunity, editing it, moving it to another stage, changing its
 * status and reassigning it. Writing is not idempotent upstream, so every
 * attempt is recorded under the key the browser generates and an identical
 * repeat with an unresolved result is refused instead of opening a second one.
 *
 * Every write names a pipeline and a stage the account really publishes, and a
 * responsible the account really has, so the browser cannot invent either.
 */
final class OpportunityActions {
    public const STATUSES=['open','won','lost','abandoned'];

    public function __construct(private readonly GhlGateway $gateway=new GhlGateway(),private readonly ?PipelineDirectory $pipelines=null) {}

    /** Opens an opportunity for a contact the member is already allowed to see. */
    public function create(array $connection,string $contactId,array $membership,array $input,array $contact=[]):array {
        if(!preg_match('/^[A-Za-z0-9_-]{1,80}$/D',$contactId))throw new ActionProblem('invalid_contact',422,'Actualiza la ficha antes de continuar.');
        $name=self::text($input['name']??null,190);
        if($name===null)throw new ActionProblem('invalid_opportunity_name',422,'Escribe un nombre de hasta 190 caracteres para la oportunidad.');
        $names=$this->directory($connection);
        [$pipeline,$stage]=$this->place($names,$input['pipelineId']??null,$input['pipelineStageId']??null);
        $payload=[
            'locationId'=>$connection['location_id'],
            'contactId'=>$contactId,
            'pipelineId'=>$pipeline,
            'pipelineStageId'=>$stage,
            'name'=>$name,
            'status'=>self::state($input['status']??'open'),
        ];
        if(array_key_exists('monetaryValue',$input)) {
            $value=self::money($input['monetaryValue']);
            if($value===null)throw new ActionProblem('invalid_opportunity_value',422,'El valor debe ser un número de 0 a 999.999.999.');
            $payload['monetaryValue']=$value;
        }
        $assignee=$this->assignee($connection,$input,$membership,true);
        if(($membership['can_assign']??false)!==true&&$assignee!==''&&$assignee!==null&&$assignee!==($membership['self_id']??$membership['external_user_id']??null))throw new ActionProblem('assign_forbidden',403,'Sólo los administradores de esta subcuenta pueden elegir otro responsable.');
        if($assignee!==null&&$assignee!=='')$payload['assignedTo']=$assignee;
        if($payload['status']==='won')$payload['assignedTo']=self::responsableDelCierre($contact['assignedTo']??null,$payload['assignedTo']??null,$membership);
        $result=$this->run($connection,$contactId,$membership,$input,'create',$payload,
            fn(GhlClient $client):array=>$client->createOpportunity($payload),$contactId);
        if(is_string($result['id']??null))self::remember($connection,$result['id'],$payload['status'],(float)($payload['monetaryValue']??0),$payload['assignedTo']??null,true);
        return $result;
    }

    /**
     * Edits an opportunity: name, pipeline, stage, value, responsible, status.
     * The record is read first, so an identifier from another account simply
     * does not exist for this key and a member limited to their own data cannot
     * touch an opportunity that is not theirs.
     */
    public function update(array $connection,string $opportunityId,array $membership,array $input):array {
        $ganada=($input['status']??null)==='won';
        $cierre=$ganada||($input['status']??null)==='lost'; // Agora New App 2.50.20: perdida con el mismo criterio que ganada
        $soloCierre=$cierre&&!array_intersect(['name','pipelineId','pipelineStageId','assignedTo'],array_keys($input));
        $current=$this->record($connection,$opportunityId);
        $contactId=$current['contactId']??($current['contact']['id']??null);
        $contacto=$cierre&&self::identifier($contactId)!==null?(new ContactProfile($this->gateway))->get($connection,$contactId,true):[];
        $yo=$membership['external_user_id']??null;
        if(($membership['capabilities']['assignedDataOnly']??false)===true
            &&(!$yo||($current['assignedTo']??null)!==$yo)&&!($yo&&$soloCierre&&($current['status']??null)==='open'&&($contacto['assignedTo']??null)===$yo))
            throw new ActionProblem('opportunity_not_assigned',403,'Esa oportunidad no está asignada a ti.');
        $payload=[];
        if(array_key_exists('name',$input)) {
            $name=self::text($input['name'],190);
            if($name===null)throw new ActionProblem('invalid_opportunity_name',422,'El nombre de la oportunidad no puede quedar vacío.');
            if($name!==($current['name']??null))$payload['name']=$name;
        }
        if(array_key_exists('pipelineId',$input)||array_key_exists('pipelineStageId',$input)) {
            $names=$this->directory($connection);
            [$pipeline,$stage]=$this->place($names,$input['pipelineId']??($current['pipelineId']??null),$input['pipelineStageId']??null);
            if($pipeline!==($current['pipelineId']??null))$payload['pipelineId']=$pipeline;
            if($stage!==($current['pipelineStageId']??null))$payload['pipelineStageId']=$stage;
        }
        if(array_key_exists('monetaryValue',$input)) {
            $value=self::money($input['monetaryValue']);
            if($value===null)throw new ActionProblem('invalid_opportunity_value',422,'El valor debe ser un número de 0 a 999.999.999.');
            if($value!==(float)($current['monetaryValue']??0))$payload['monetaryValue']=$value;
        }
        if(array_key_exists('assignedTo',$input)) {
            $assignee=$this->assignee($connection,$input,$membership,false);
            if($assignee!==($current['assignedTo']??'')){
                if(($membership['can_assign']??false)!==true)throw new ActionProblem('assign_forbidden',403,'Sólo los administradores de esta subcuenta pueden cambiar el responsable.');
                $payload['assignedTo']=$assignee;
            }
        }
        if(array_key_exists('status',$input)) {
            $status=self::state($input['status']);
            if($status!==($current['status']??null))$payload['status']=$status;
        }
        if($ganada)$payload['assignedTo']=self::responsableDelCierre($contacto['assignedTo']??null,$payload['assignedTo']??($current['assignedTo']??null),$membership);
        if($payload===[])throw new ActionProblem('nothing_to_change',422,'No has cambiado nada en la oportunidad.');
        $result=$this->run($connection,$opportunityId,$membership,$input,'update',$payload,
            fn(GhlClient $client):array=>$client->updateOpportunity($opportunityId,$payload),$contactId,$ganada);
        self::remember($connection,$opportunityId,$payload['status']??($current['status']??null),
            (float)($payload['monetaryValue']??($current['monetaryValue']??0)),$payload['assignedTo']??($current['assignedTo']??null),isset($payload['status']));
        return $result;
    }

    private static function responsableDelCierre(mixed $lead,mixed $oportunidad,array $membership):string {
        $quienCierra=$membership['self_id']??null;
        if(($membership['close_as_self']??false)===true){
            return self::identifier($quienCierra)
                ??throw new ActionProblem('won_without_assignee',422,'Enlaza tu usuario con la cuenta antes de cerrar la oportunidad.');
        }
        return self::responsableGanada($lead,$oportunidad,$quienCierra);
    }

    public static function responsableGanada(mixed $lead,mixed $oportunidad,mixed $quienCierra):string {
        return self::identifier($lead)??self::identifier($oportunidad)??self::identifier($quienCierra)
            ??throw new ActionProblem('won_without_assignee',422,'Asigna el lead a un ejecutivo antes de marcar la oportunidad como ganada.');
    }

    /**
     * Anota una venta ganada desde Ágora con su fecha, o la retira si deja de
     * estar ganada. Un cambio de valor o de responsable sin cambio de estado
     * actualiza la anotación sin mover su fecha.
     */
    private static function remember(array $connection,string $opportunityId,?string $status,float $value,?string $assignee,bool $statusChanged):void {
        try {
            if($status==='won') {
                if($statusChanged)query('INSERT INTO won_sales(connection_id,opportunity_id,assigned_to,value,won_at) VALUES(?,?,?,?,CURRENT_TIMESTAMP) ON DUPLICATE KEY UPDATE assigned_to=VALUES(assigned_to),value=VALUES(value),won_at=CURRENT_TIMESTAMP',[$connection['id'],$opportunityId,$assignee,$value]);
                else query('UPDATE won_sales SET assigned_to=?,value=? WHERE connection_id=? AND opportunity_id=?',[$assignee,$value,$connection['id'],$opportunityId]);
            } elseif($statusChanged) query('DELETE FROM won_sales WHERE connection_id=? AND opportunity_id=?',[$connection['id'],$opportunityId]);
        } catch(PDOException $e) {}
    }

    /** A win updates the opportunity and its owner together. Other statuses use the status endpoint. */
    public function status(array $connection,string $opportunityId,array $membership,array $input):array {
        $status=self::state($input['status']??null);
        if($status==='won')return $this->update($connection,$opportunityId,$membership,['status'=>'won','requestId'=>$input['requestId']??null]);
        $current=$this->record($connection,$opportunityId,$membership);
        if($status===($current['status']??null))throw new ActionProblem('nothing_to_change',422,'La oportunidad ya está en ese estado.');
        $payload=['status'=>$status];
        $result=$this->run($connection,$opportunityId,$membership,$input,'status',$payload,
            fn(GhlClient $client):array=>$client->updateOpportunityStatus($opportunityId,$payload),$current['contactId']??null);
        self::remember($connection,$opportunityId,$status,(float)($current['monetaryValue']??0),$current['assignedTo']??null,true);
        return $result;
    }

    /** The opportunity as the account has it, checked against this connection. */
    private function record(array $connection,string $opportunityId,array $membership=[]):array {
        if(!preg_match('/^[A-Za-z0-9_-]{1,80}$/D',$opportunityId))throw new ActionProblem('invalid_opportunity',422,'Selecciona una oportunidad válida.');
        try {$response=$this->gateway->execute($connection,fn(GhlClient $client)=>$client->opportunity($opportunityId),false);}
        catch(GhlCooldown $e){throw new ActionProblem('action_paused',429,'La cuenta tarda en responder. El cambio todavía no se aplicó: vuelve a intentarlo en un momento.',$e->retryAfter);}
        catch(GhlApiException $e){throw new ActionProblem('unknown_opportunity',404,'Esa oportunidad no está disponible en esta cuenta.');}
        $record=$response['opportunity']??null;
        if(!is_array($record)||!is_string($record['id']??null)||$record['id']!==$opportunityId)throw new ActionProblem('invalid_opportunity_response',424,'La oportunidad recibida no tiene el formato esperado.');
        if(isset($record['locationId'])&&$record['locationId']!==$connection['location_id'])throw new ActionProblem('unknown_opportunity',404,'Esa oportunidad no está disponible en esta cuenta.');
        if(($membership['capabilities']['assignedDataOnly']??false)===true&&($record['assignedTo']??null)!==($membership['external_user_id']??null))
            throw new ActionProblem('opportunity_not_assigned',403,'Esa oportunidad no está asignada a ti.');
        return $record;
    }

    private function directory(array $connection):array {
        $directory=$this->pipelines??new PipelineDirectory();
        try {$names=$directory->get($connection);}
        catch(GhlCooldown $e){throw new ActionProblem('action_paused',429,'La cuenta tarda en responder. El cambio todavía no se aplicó: vuelve a intentarlo en un momento.',$e->retryAfter);}
        catch(Throwable $e){throw new ActionProblem('pipelines_unavailable',424,'No se pudieron leer los embudos de la cuenta. Inténtalo de nuevo.');}
        if($names===[])throw new ActionProblem('pipelines_unavailable',424,'Esta cuenta no tiene embudos disponibles.');
        return $names;
    }

    /** @return array{0:string,1:string} a pipeline and a stage the account publishes */
    private function place(array $names,mixed $pipelineId,mixed $stageId):array {
        if(!is_string($pipelineId)||!isset($names[$pipelineId]))throw new ActionProblem('unknown_pipeline',422,'Elige un embudo de los que tiene la cuenta.');
        $stages=$names[$pipelineId]['stages']??[];
        if($stages===[])throw new ActionProblem('unknown_stage',422,'Ese embudo no tiene etapas disponibles.');
        if($stageId===null||$stageId==='')return [$pipelineId,(string)array_key_first($stages)];
        if(!is_string($stageId)||!isset($stages[$stageId]))throw new ActionProblem('unknown_stage',422,'Elige una etapa de las que tiene ese embudo.');
        return [$pipelineId,$stageId];
    }

    /** Only a member imported from this very account may be made responsible. */
    private function assignee(array $connection,array $input,array $membership,bool $creating):?string {
        $assignee=$input['assignedTo']??null;
        if($assignee===null||$assignee==='')
            // A member limited to their own data would lose sight of what they open.
            return ($membership['capabilities']['assignedDataOnly']??false)===true&&$creating?(string)($membership['external_user_id']??''):'';
        if(!is_string($assignee)||!preg_match('/^[A-Za-z0-9_-]{1,80}$/D',$assignee)
            ||!query('SELECT 1 FROM external_users WHERE connection_id=? AND external_user_id=? AND active=TRUE LIMIT 1',[$connection['id'],$assignee])->fetchColumn())
            throw new ActionProblem('unknown_assignee',422,'Ese responsable no pertenece al equipo importado de esta cuenta.');
        if(($membership['capabilities']['assignedDataOnly']??false)===true&&$assignee!==($membership['external_user_id']??null))
            throw new ActionProblem('assignee_forbidden',403,'Tu usuario sólo puede asignarse a sí mismo.');
        return $assignee;
    }

    /**
     * Shared guard: permission, one attempt per key, no identical repeat while a
     * previous one is unresolved, and the stored context dropped on success.
     */
    private function run(array $connection,string $subject,array $membership,array $input,string $action,array $payload,Closure $operation,?string $contactId,bool $confirmarGanada=false):array {
        if(($membership['capabilities']['editOpportunities']??false)!==true)throw new ActionProblem('action_forbidden',403,'Tu usuario puede consultar oportunidades, pero no modificarlas.');
        if($connection['status']!=='connected')throw new ActionProblem('connection_unverified',422,'Comprueba la conexión antes de continuar.');
        $request=$input['requestId']??null;
        if(!is_string($request)||!preg_match('/^[A-Za-z0-9_-]{16,64}$/D',$request))throw new ActionProblem('invalid_request_key',422,'Vuelve a cargar la pantalla antes de repetir la acción.');
        $id=(int)$connection['id'];
        $hash=hash('sha256',json_encode([$action,$subject,$payload],JSON_THROW_ON_ERROR));
        $lock='agora-opportunity:'.$id.':'.substr(hash('sha256',$subject),0,32);
        if((int)query('SELECT GET_LOCK(?,0)',[$lock])->fetchColumn()!==1)throw new ActionProblem('action_busy',409,'Hay una acción en curso sobre esta oportunidad. Espera antes de repetir.',2);
        try {
            // Agora New App 2.50.20: un intento sin confirmar deja de bloquear a los 5 minutos (antes, para siempre).
            query("DELETE FROM opportunity_action_attempts WHERE connection_id=? AND subject_id=? AND request_hash=? AND state IN ('running','unknown') AND created_at<CURRENT_TIMESTAMP-INTERVAL 5 MINUTE",[$id,$subject,$hash]);
            $attempt=query('SELECT * FROM opportunity_action_attempts WHERE connection_id=? AND request_id=?',[$id,$request])->fetch();
            if($attempt) {
                if(!hash_equals($attempt['request_hash'],$hash))throw new ActionProblem('request_conflict',409,'Este identificador corresponde a otra acción.');
                if($attempt['state']==='accepted')return ['state'=>'accepted','id'=>$attempt['result_id'],'requestId'=>$request];
                if(in_array($attempt['state'],['running','unknown'],true))throw $this->unknown();
                throw self::businessRejection((string)$attempt['error_code'])
                    ??new ActionProblem('action_rejected',422,'La acción anterior fue rechazada. Revisa los datos y los permisos antes de repetirla.');
            }
            if(query("SELECT request_id FROM opportunity_action_attempts WHERE connection_id=? AND subject_id=? AND request_hash=? AND state IN ('running','unknown') LIMIT 1",[$id,$subject,$hash])->fetchColumn())throw $this->unknown();
            query("INSERT INTO opportunity_action_attempts(connection_id,request_id,subject_id,action,request_hash,state) VALUES(?,?,?,?,?,'running')",[$id,$request,$subject,$action,$hash]);
            try {
                $response=$this->gateway->execute($connection,$operation,false);
                if($confirmarGanada||($payload['status']??null)==='won'){
                    $saved=$response['opportunity']??[];
                    if(self::identifier($saved['id']??null)===null||($action!=='create'&&$saved['id']!==$subject)
                        ||($saved['status']??null)!=='won'||($saved['assignedTo']??null)!==$payload['assignedTo'])throw $this->unknown();
                }
                $result=self::identifier($response['opportunity']['id']??null)??($action==='create'?null:$subject);
                query("UPDATE opportunity_action_attempts SET state='accepted',result_id=?,error_code=NULL WHERE connection_id=? AND request_id=?",[$result,$id,$request]);
                // The panel and the board must show the new state, not what was stored.
                if($contactId!==null&&preg_match('/^[A-Za-z0-9_-]{1,80}$/D',$contactId))query('DELETE FROM opportunity_cache WHERE connection_id=? AND contact_id=?',[$id,$contactId]);
                query('DELETE FROM directory_cache WHERE connection_id=? AND cache_key LIKE ?',[$id,'board:%']);
                query('DELETE FROM directory_cache WHERE connection_id=? AND cache_key LIKE ?',[$id,'won:%']);
                return ['state'=>'accepted','id'=>$result,'requestId'=>$request];
            } catch(GhlCooldown $e) {
                query('DELETE FROM opportunity_action_attempts WHERE connection_id=? AND request_id=?',[$id,$request]);
                throw new ActionProblem('action_paused',429,'La cuenta tarda en responder. El cambio todavía no se aplicó: vuelve a intentarlo en un momento.',$e->retryAfter);
            } catch(GhlApiException $e) {
                if($e->status===429){
                    query('DELETE FROM opportunity_action_attempts WHERE connection_id=? AND request_id=?',[$id,$request]);
                    throw new ActionProblem('action_paused',429,'La cuenta pidió esperar. El cambio todavía no se aplicó.',max(30,$e->retryAfter));
                }
                if(in_array($e->status,[400,401,403,404,422],true)) {
                    $rechazo=$e->status===400?self::businessRejection($e->reasonCode):null;
                    query("UPDATE opportunity_action_attempts SET state='rejected',error_code=? WHERE connection_id=? AND request_id=?",[$rechazo?$e->reasonCode:'http_'.$e->status,$id,$request]);
                    throw $rechazo??new ActionProblem('action_rejected',422,in_array($e->status,[401,403],true)
                        ?'La cuenta rechazó la acción por permisos. Revisa el permiso de escritura de oportunidades.'
                        :'La cuenta rechazó la acción (código '.$e->status.'). Revisa los datos antes de repetirla.');
                }
                $this->markUnknown($id,$request);throw $this->unknown();
            } catch(Throwable $e) {$this->markUnknown($id,$request);throw $this->unknown();}
        } finally {query('SELECT RELEASE_LOCK(?)',[$lock]);}
    }

    /** Agora New App · Motivos documentados por la cuenta, sin reenviar el mensaje ni los identificadores del proveedor. */
    private static function businessRejection(string $code):?ActionProblem {
        return match($code) {
            'OPPORTUNITY_NO_DUPLICATE'=>new ActionProblem('opportunity_duplicate',422,'El contacto ya tiene una oportunidad en este embudo. Revisa la oportunidad existente o elige otro embudo.'),
            'OPPORTUNITY_NO_OWNER_PERMISSION'=>new ActionProblem('opportunity_owner_forbidden',422,'El responsable no tiene acceso a este embudo. Elige otro embudo o pide a la administración que revise el acceso.'),
            default=>null,
        };
    }

    private function markUnknown(int $id,string $request):void {
        query("UPDATE opportunity_action_attempts SET state='unknown',error_code='unconfirmed' WHERE connection_id=? AND request_id=?",[$id,$request]);
    }
    private function unknown():ActionProblem {
        return new ActionProblem('action_unconfirmed',409,'No se pudo confirmar la acción. Actualiza la pantalla para ver si quedó hecha. Si no, podrás repetirla en unos minutos.');
    }

    private static function state(mixed $value):string {
        if(!is_string($value)||!in_array($value,self::STATUSES,true))throw new ActionProblem('invalid_status',422,'El estado debe ser abierta, ganada, perdida o abandonada.');
        return $value;
    }
    private static function money(mixed $value):?float {
        if($value===null||$value==='')return 0.0;
        if(is_bool($value))return null;
        if(is_string($value))$value=str_replace(',','.',trim($value));
        if(!is_numeric($value))return null;
        $value=(float)$value;
        return $value>=0&&$value<=999999999?round($value,2):null;
    }
    private static function identifier(mixed $value):?string {
        return is_string($value)&&preg_match('/^[A-Za-z0-9_-]{1,100}$/D',$value)?$value:null;
    }
    private static function text(mixed $value,int $max):?string {
        if(!is_string($value))return null;
        $value=trim($value);
        return $value!==''&&mb_strlen($value)<=$max?$value:null;
    }
}
