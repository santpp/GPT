<?php
/* © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt. */
declare(strict_types=1);
final class GhlApiException extends RuntimeException {
    public function __construct(public readonly int $status,public readonly int $retryAfter=0,public readonly string $detail='',public readonly string $reasonCode='') {parent::__construct('GHL request failed: '.$status);}
}
final class GhlClient {
    public array $headers=[];
    public int $status=0;
    // An injected transport is for server-side tests only. Callers cannot set URLs.
    public function __construct(private readonly string $token,private readonly ?Closure $transport=null) {}
    public function checkLocation(string $id): void {
        $result=$this->get('/locations/'.rawurlencode($id),'2021-07-28');
        if(($result['location']['id'] ?? null)!==$id) throw new RuntimeException('Location mismatch');
    }
    public function conversations(string $location,int $limit=20,array $filters=[]):array {
        $query=['locationId'=>$location,'limit'=>$limit,'sort'=>'desc','sortBy'=>'last_message_date']+$filters;
        return $this->get('/conversations/search?'.http_build_query(array_filter($query,fn($v)=>$v!==null&&$v!=='')),'2021-04-15');
    }
    public function conversation(string $id):array {return $this->get('/conversations/'.rawurlencode($id),'2021-04-15');}
    public function markConversationRead(string $conversation,string $location):array {
        return $this->put('/conversations/'.rawurlencode($conversation),'2021-04-15',['locationId'=>$location,'unreadCount'=>0]);
    }
    public function conversationMessages(string $id,?string $cursor=null): array {
        return $this->get('/conversations/'.rawurlencode($id).'/messages?'.http_build_query(array_filter(['limit'=>20,'lastMessageId'=>$cursor],fn($v)=>$v!==null)),'2021-04-15');
    }
    public function contact(string $id): array {return $this->get('/contacts/'.rawurlencode($id),'2021-07-28');}
    public function customFieldById(string $id):array{return $this->get('/custom-fields/'.rawurlencode($id),'2021-07-28');}
    public function locationTags(string $location):array{return $this->get('/locations/'.rawurlencode($location).'/tags','2021-07-28');}
    public function contactFields(string $location):array{return $this->get('/locations/'.rawurlencode($location).'/customFields','2021-07-28');}
    public function locationUsers(string $location):array {return $this->get('/users/?'.http_build_query(['locationId'=>$location]),'2021-07-28');}
    // Agora New App 2.22.0 · Alta de personas desde Ágora con su rol y permisos en la cuenta (permiso users.write).
    public function location(string $id):array {return $this->get('/locations/'.rawurlencode($id),'2021-07-28');}
    public function createUser(array $payload):array {return $this->get('/users/','2021-07-28',$payload);}
    public function updateUser(string $id,array $payload):array {return $this->put('/users/'.rawurlencode($id),'2021-07-28',$payload);}
    public function user(string $id):array {return $this->get('/users/'.rawurlencode($id),'2021-07-28');}
    public function deleteUser(string $id):array {return $this->get('/users/'.rawurlencode($id),'2021-07-28',null,'DELETE');}
    /** Plantillas de WhatsApp aprobadas para un número (GET /locations/{id}/templates, type=whatsapp). */
    // Agora New App 2.26.0: originId es el identificador de la subcuenta (Location ID), no el número de WhatsApp (documentación de
    // locations/templates: originId obligatorio, su ejemplo es el mismo Location ID). $type vacío = todas (SMS, correo y WhatsApp).
    public function whatsappTemplates(string $location,string $origin,int $skip=0,string $type='whatsapp'):array {
        return $this->get('/locations/'.rawurlencode($location).'/templates?'.http_build_query(array_filter(['type'=>$type,'originId'=>$origin,'deleted'=>'false','skip'=>(string)$skip,'limit'=>'100'],fn($v)=>$v!=='')),'2021-07-28');
    }
    /** Abre una conversación con un contacto que aún no tenía (POST /conversations/). */
    public function createConversation(string $location,string $contact):array {return $this->get('/conversations/','2021-04-15',['locationId'=>$location,'contactId'=>$contact]);}
    /** Subida de un archivo a la conversación, en dos pasos: dirección firmada y confirmación. */
    public function sendMessage(array $payload):array {return $this->get('/conversations/messages','2021-04-15',$payload);}
    public function uploadConversationAttachment(string $location,string $conversation,string $contact,CURLFile $file):array {
        return $this->get('/conversations/messages/upload','v3',[
            'locationId'=>$location,'conversationId'=>$conversation,'contactId'=>$contact,'fileAttachment'=>$file,
        ],'POST',true);
    }
    /** Agora New App 2.50.11 · Archivos de más de 5 MB: dirección firmada, subida y confirmación. */
    public function iniciarSubida(array $datos):array {return $this->get('/conversations/messages/upload/initiate','v3',$datos);}
    public function terminarSubida(array $datos):array {return $this->get('/conversations/messages/upload/complete','v3',$datos);}
    public static function subirFirmado(string $url,string $mime,string $ruta,int $pesa):bool {
        $local=getenv('APP_ENV')==='development'&&preg_match('~^http://127\.0\.0\.1:\d+/~',$url);
        if(!$local&&parse_url($url,PHP_URL_SCHEME)!=='https')return false;
        $f=fopen($ruta,'rb');if(!$f)return false;
        try {
            $ch=curl_init($url);
            curl_setopt_array($ch,[CURLOPT_UPLOAD=>true,CURLOPT_INFILE=>$f,CURLOPT_INFILESIZE=>$pesa,CURLOPT_RETURNTRANSFER=>true,CURLOPT_FOLLOWLOCATION=>false,CURLOPT_CONNECTTIMEOUT=>10,CURLOPT_TIMEOUT=>280,CURLOPT_HTTPHEADER=>['Content-Type: '.$mime]]);
            curl_exec($ch);$estado=curl_getinfo($ch,CURLINFO_RESPONSE_CODE);curl_close($ch);
            return $estado>=200&&$estado<300;
        } finally {fclose($f);}
    }
    public function duplicateContact(string $location,string $email):array {
        return $this->get('/contacts/search/duplicate?'.http_build_query(['locationId'=>$location,'email'=>$email]),'2021-07-28');
    }
    public function upsertContact(array $payload):array {return $this->get('/contacts/upsert','2021-07-28',$payload);}
    public function addContactTags(string $id,array $tags):array {return $this->get('/contacts/'.rawurlencode($id).'/tags','2021-07-28',['tags'=>$tags]);}
    public function contactOpportunities(string $location,string $contact,int $limit=20):array {
        return $this->get('/opportunities/search?'.http_build_query(['location_id'=>$location,'contact_id'=>$contact,'status'=>'all','limit'=>$limit]),'2021-07-28');
    }
    public function pipelines(string $location):array {return $this->get('/opportunities/pipelines?'.http_build_query(['locationId'=>$location]),'2021-07-28');}
    public function locationContacts(string $location,?string $query,int $limit=50):array {
        return $this->get('/contacts/?'.http_build_query(array_filter(['locationId'=>$location,'query'=>$query,'limit'=>$limit],fn($v)=>$v!==null&&$v!=='')),'2021-07-28');
    }
    public function locationOpportunities(string $location,?string $pipeline,int $limit=100,?string $assignee=null):array {
        return $this->get('/opportunities/search?'.http_build_query(array_filter(['location_id'=>$location,'pipeline_id'=>$pipeline,'status'=>'open','assigned_to'=>$assignee,'limit'=>$limit],fn($v)=>$v!==null&&$v!=='')),'2021-07-28');
    }
    public function opportunity(string $id):array {return $this->get('/opportunities/'.rawurlencode($id),'2021-07-28');}
    public function createOpportunity(array $payload):array {return $this->get('/opportunities/','2021-07-28',$payload);}
    public function updateOpportunity(string $id,array $payload):array {return $this->put('/opportunities/'.rawurlencode($id),'2021-07-28',$payload);}
    public function updateOpportunityStatus(string $id,array $payload):array {return $this->put('/opportunities/'.rawurlencode($id).'/status','2021-07-28',$payload);}
    /** Closed business in a period: the published search carries a real total. */
    public function wonOpportunities(string $location,string $from,string $to,int $page=1,int $limit=100):array {
        return $this->get('/opportunities/search?'.http_build_query([
            'location_id'=>$location,'status'=>'won','date'=>$from,'endDate'=>$to,
            'page'=>$page,'limit'=>$limit,'order'=>'added_desc',
        ]),'2021-07-28');
    }
    /**
     * Lo gastado en anuncios de Meta en un periodo, según la cuenta publicitaria
     * conectada (INTEGRATION) o las campañas del gestor de anuncios (AD_MANAGER).
     */
    public function adReporting(string $location,string $from,string $to,string $type):array {
        return $this->get('/ad-publishing/facebook/reporting?'.http_build_query([
            'locationId'=>$location,'groupBy'=>'month','startDate'=>$from,'endDate'=>$to,'type'=>$type,
            'fields'=>'spend,conversions,cost_per_conversion,clicks,impressions',
        ]),'2021-07-28');
    }
    /** Agora New App 2.8.0 · lista de campañas (o conjuntos/anuncios) de Meta con sus cifras, del Ad Manager. */
    public function adReportingList(string $location,string $from,string $to,string $type,string $listType='campaigns',?string $campaign=null):array {
        return $this->get('/ad-publishing/facebook/reporting/list?'.http_build_query(['locationId'=>$location,'listType'=>$listType,'startDate'=>$from,'endDate'=>$to,'type'=>$type]+($campaign!==null?['campaignId'=>$campaign]:[])),'2021-07-28');
    }
    /** Agora New App 2.8.2 · diagnóstico de Campañas: integración de anuncios de Meta y cuentas publicitarias de la subcuenta. */
    public function adIntegration(string $location):array {return $this->get('/ad-publishing/facebook/integration?'.http_build_query(['locationId'=>$location]),'2021-07-28');}
    public function adAccounts(string $location):array {return $this->get('/ad-publishing/facebook/ad-accounts?'.http_build_query(['locationId'=>$location,'limit'=>25]),'2021-07-28');}
    /** One page of contacts, used only to read the total the search reports. */
    /** Búsqueda de contactos con filtros, página y orden (la que da el total real). */
    public function searchContacts(string $location,array $filters,int $page,int $limit,?string $query=null,?array $sort=null):array {
        return $this->get('/contacts/search','2021-07-28',['locationId'=>$location,'pageLimit'=>$limit,'page'=>$page]+($query!==null?['query'=>$query]:[])+($filters?['filters'=>$filters]:[])+($sort?['sort'=>$sort]:[]));
    }
    public function countContacts(string $location,array $filters=[]):array {
        return $this->get('/contacts/search','2021-07-28',['locationId'=>$location,'pageLimit'=>1,'page'=>1]+($filters?['filters'=>$filters]:[]));
    }
    public function contactTasks(string $contact):array {return $this->get('/contacts/'.rawurlencode($contact).'/tasks','2021-07-28');}
    public function contactNotes(string $contact):array {return $this->get('/contacts/'.rawurlencode($contact).'/notes','2021-07-28');}
    public function contactAppointments(string $contact):array {return $this->get('/contacts/'.rawurlencode($contact).'/appointments','2021-07-28');}
    public function createContactTask(string $contact,array $payload):array {return $this->get('/contacts/'.rawurlencode($contact).'/tasks','2021-07-28',$payload);}
    public function createContactNote(string $contact,array $payload):array {return $this->get('/contacts/'.rawurlencode($contact).'/notes','2021-07-28',$payload);}
    public function updateContact(string $contact,array $payload):array {return $this->put('/contacts/'.rawurlencode($contact),'2021-07-28',$payload);}
    public function removeContactTags(string $contact,array $tags):array {return $this->delete('/contacts/'.rawurlencode($contact).'/tags','2021-07-28',['tags'=>$tags]);}
    public function completeContactTask(string $contact,string $task,bool $completed):array {
        return $this->put('/contacts/'.rawurlencode($contact).'/tasks/'.rawurlencode($task).'/completed','2021-07-28',['completed'=>$completed]);
    }
    /** Agora New App 2.7.0 · Social Planner, solo lectura: cuentas, publicaciones y estadísticas (versión 2021-07-28). */
    public function socialAccounts(string $location):array {return $this->get('/social-media-posting/'.rawurlencode($location).'/accounts','2021-07-28');}
    /** Agora New App 2.8.2: la lista de publicaciones se pide primero con la versión «v3» (la que documenta las nativas) y, si falla, con 2021-07-28. */
    public function socialPosts(string $location,array $filter,string $version='v3'):array {return $this->get('/social-media-posting/'.rawurlencode($location).'/posts/list',$version,$filter);}
    public function socialStatistics(string $location,array $profiles,array $platforms=[]):array {return $this->get('/social-media-posting/statistics?locationId='.rawurlencode($location),'2021-07-28',['profileIds'=>array_values($profiles)]+($platforms?['platforms'=>array_values($platforms)]:[]));}
    /** Agora New App: crea un contacto nuevo en la cuenta (no modifica uno existente). */
    public function createContact(array $payload):array {return $this->get('/contacts/','2021-07-28',$payload);}
    /** Agora New App: corrige título, detalle o fecha de una tarea del contacto. */
    public function updateContactTask(string $contact,string $task,array $payload):array {
        return $this->put('/contacts/'.rawurlencode($contact).'/tasks/'.rawurlencode($task),'2021-07-28',$payload);
    }
    /** Agora New App 2.27.0 · Flujos de trabajo de la subcuenta (GET /workflows/, permiso workflows.readonly): id, nombre y estado. */
    public function workflows(string $location):array {return $this->get('/workflows/?'.http_build_query(['locationId'=>$location]),'2021-07-28');}
    /** Agora New App 2.27.0 · Mete al contacto en un flujo (POST /contacts/{id}/workflow/{workflowId}, permiso contacts.write). */
    public function addContactToWorkflow(string $contact,string $workflow):array {
        return $this->get('/contacts/'.rawurlencode($contact).'/workflow/'.rawurlencode($workflow),'2021-07-28',['eventStartTime'=>gmdate('Y-m-d\\TH:i:s\\Z')]);
    }
    private function put(string $path,string $version,array $payload):array {return $this->get($path,$version,$payload,'PUT');}
    private function delete(string $path,string $version,array $payload):array {return $this->get($path,$version,$payload,'DELETE');}
    /** Lo que la cuenta explica al rechazar una petición (sin contenido de mensajes ni marcas), para poder diagnosticar. */
    private function reason(array $data):string {
        $text=$data['message']??($data['error']??($data['msg']??''));
        if(is_array($text))$text=implode('; ',array_map(fn($v)=>is_scalar($v)?(string)$v:'',$text));
        if(!is_string($text))return '';
        $text=preg_replace('/\s+/u',' ',trim(strip_tags($text)));
        $text=preg_replace('/go\s?high\s?level|high\s?level|lead\s?connector|\bghl\b/i','la cuenta',$text);
        return mb_substr($text,0,200);
    }
    private function get(string $path,string $version,?array $payload=null,?string $verb=null,bool $multipart=false):array {
        if($this->token==='')throw new RuntimeException('GHL credential missing');
        $this->headers=[];$this->status=0;
        $method=$verb??($payload===null?'GET':'POST');
        if($this->transport) {
            $r=($this->transport)($path,$version,$method,$payload);$this->status=$r['status'];$this->headers=array_change_key_case($r['headers']??[]);$raw=$r['body'];
        } else {
            // Agora New App: solo en desarrollo se puede apuntar a una cuenta simulada (AGORA_GHL_FAKE); en producción, siempre la real.
            $base=getenv('APP_ENV')==='development'&&preg_match('~^http://127\.0\.0\.1:\d+$~',(string)getenv('AGORA_GHL_FAKE'))?getenv('AGORA_GHL_FAKE'):'https://services.leadconnectorhq.com';
            $ch=curl_init($base.$path);
            curl_setopt_array($ch,[CURLOPT_RETURNTRANSFER=>true,CURLOPT_CONNECTTIMEOUT=>5,CURLOPT_TIMEOUT=>15,CURLOPT_HTTPHEADER=>['Authorization: Bearer '.$this->token,'Version: '.$version,'Accept: application/json'],CURLOPT_HEADERFUNCTION=>function($ch,string $line):int {
                $parts=explode(':',$line,2);if(count($parts)===2)$this->headers[strtolower(trim($parts[0]))]=trim($parts[1]);return strlen($line);
            }]);
            if($verb!==null)curl_setopt($ch,CURLOPT_CUSTOMREQUEST,$method);
            if($multipart)curl_setopt_array($ch,[CURLOPT_POSTFIELDS=>$payload,CURLOPT_TIMEOUT=>60]);
            elseif($payload!==null)curl_setopt_array($ch,[CURLOPT_CUSTOMREQUEST=>$method,CURLOPT_POSTFIELDS=>json_encode($payload,JSON_THROW_ON_ERROR),CURLOPT_HTTPHEADER=>['Authorization: Bearer '.$this->token,'Version: '.$version,'Accept: application/json','Content-Type: application/json']]);
            // Agora New App 2.50.13 · Freno de lecturas con el servicio caído y tiempo de espera a la cuenta (Core/Freno.php y Core/Lentas.php).
            $lee=$method==='GET'&&class_exists('\\Agora\\Core\\Freno');
            if($lee&&!\Agora\Core\Freno::permite('cuenta')){curl_close($ch);$raw=false;}
            else {
                $t0=microtime(true);$raw=curl_exec($ch);$this->status=curl_getinfo($ch,CURLINFO_RESPONSE_CODE);curl_close($ch);
                if($lee){\Agora\Core\Lentas::$fuera+=microtime(true)-$t0;\Agora\Core\Freno::anota('cuenta',(int)$this->status);}
            }
        }
        if($raw===false || $this->status<200 || $this->status>=300) {
            $retry=$this->headers['retry-after']??'';
            $seconds=ctype_digit((string)$retry)?(int)$retry:max(0,(strtotime((string)$retry)?:time())-time());
            $error=is_string($raw)?json_decode($raw,true):null;
            $error=is_array($error)?$error:[];
            $code=$error['code']??null;
            throw new GhlApiException($this->status,min(86400,$seconds),$this->reason($error),
                is_string($code)&&preg_match('/^[A-Z_]{1,80}$/D',$code)?$code:'');
        }
        if(trim((string)$raw)==='')return []; // Agora New App 2.27.0: hay respuestas correctas sin cuerpo (meter un contacto en un flujo)
        $result=json_decode($raw,true,64,JSON_THROW_ON_ERROR);
        if(!is_array($result))throw new RuntimeException('Invalid GHL response');
        return $result;
    }
}
