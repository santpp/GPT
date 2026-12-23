<?php
/* © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt. */
declare(strict_types=1);
require_once __DIR__.'/GhlGateway.php';

/**
 * The inbox as the account has it right now. Every load asks the account; the
 * stored copy is only a fallback for a paused budget or a failed read, and it
 * is reported as such instead of passing for current.
 *
 * Filtering happens in the account, not here, so "unread" means every unread
 * conversation it holds and not merely the unread ones inside a window.
 */
final class InboxFeed {
    public const CHANNELS=['TYPE_SMS'=>'SMS','TYPE_WHATSAPP'=>'WhatsApp','TYPE_INSTAGRAM'=>'Instagram','TYPE_FACEBOOK'=>'Messenger','TYPE_EMAIL'=>'Email','TYPE_WEBCHAT'=>'Chat web','TYPE_CALL'=>'Llamada'];
    private const STATUSES=['all','unread','starred','recents'];
    private const KEEP=400;

    public function __construct(private readonly GhlGateway $gateway=new GhlGateway()) {}

    /** @return array{filters:array<string,string>,query:?string} */
    public static function readFilters(array $input,array $membership):array {
        $filters=[];
        $status=$input['status']??null;
        if(is_string($status)&&in_array($status,self::STATUSES,true)&&$status!=='all')$filters['status']=$status;
        $channel=$input['channel']??null;
        if(is_string($channel)&&isset(self::CHANNELS[$channel]))$filters['lastMessageType']=$channel;
        $direction=$input['direction']??null;
        if(is_string($direction)&&in_array($direction,['inbound','outbound'],true))$filters['lastMessageDirection']=$direction;
        // Quien sólo ve lo suyo pide a la cuenta sólo lo suyo: así cada página llega completa y no casi vacía.
        if(($membership['capabilities']['assignedDataOnly']??false)===true&&is_string($membership['external_user_id']??null))$filters['assignedTo']=$membership['external_user_id'];
        // "Mine" can only ever mean the member's own imported identity.
        if(($input['mine']??null)==='1'&&is_string($membership['external_user_id']??null))$filters['assignedTo']=$membership['external_user_id'];
        $query=$input['query']??null;
        $query=is_string($query)?trim($query):'';
        $query=$query!==''&&mb_strlen($query)<=100?preg_replace('/[^\p{L}\p{N}@._+\- ]/u','',$query):null;
        if($query!==null&&$query!=='')$filters['query']=$query;
        return ['filters'=>$filters,'query'=>$filters['query']??null];
    }

    /**
     * One page of the inbox. Without a cursor it is the newest conversations;
     * with one it continues after the position the account itself gave for the
     * last conversation of the previous page, so the list is not confined to a
     * window of 20, 50 or 100.
     */
    public function load(array $connection,int $limit,array $filters,array $membership,?string $cursor=null):array {
        if(!in_array($limit,[20,50,100],true))$limit=20;
        $id=(int)$connection['id'];
        $busqueda=isset($filters['query']);
        if($connection['status']!=='connected'){
            if($busqueda)throw new InvalidArgumentException('Conexión sin verificar');
            return $this->answer($connection,[],0,$membership,true,'unverified')+['syncedAt'=>null,'retryAfter'=>0,'nextCursor'=>null,'hasMore'=>false];
        }
        if($cursor!==null)$filters['startAfterDate']=$cursor;
        $restringido=($membership['capabilities']['assignedDataOnly']??false)===true;
        if($busqueda&&$restringido)unset($filters['assignedTo']); // El responsable del contacto puede diferir del de la conversación.
        try {
            $data=$this->gateway->execute($connection,fn(GhlClient $client)=>$client->conversations($connection['location_id'],$limit,$filters));
            $items=$this->normalize($data,$connection,$limit);
            if($busqueda){
                $posicion=$this->position($items,$limit);$parcial=false;
                if($restringido&&$items){
                    require_once __DIR__.'/InboxPropias.php';
                    $yo=(string)($membership['external_user_id']??'');
                    $propias=new InboxPropias($this->gateway);
                    $mios=$propias->mios($connection,$yo,true);
                    $ids=array_fill_keys($mios['ids'],true);
                    if(!$mios['completa']&&array_diff(array_column($items,'contactId'),$mios['ids'])){
                        // Buscar por el término amplía la comprobación a contactos propios más antiguos.
                        $coincidentes=$propias->mios($connection,$yo,true,$filters['query']);
                        $ids+=array_fill_keys($coincidentes['ids'],true);
                    }
                    $items=array_values(array_filter($items,fn($c)=>isset($ids[$c['contactId']??''])));
                    foreach($items as &$c)$c['assignedTo']=$yo;
                    unset($c);
                    $parcial=!$mios['completa'];
                }
                $r=$this->answer($connection,$items,(int)$data['total'],$membership,false,null)+$posicion;
                $r['partial']=$r['partial']||$parcial;
                return $r;
            }
            // Only the first page may replace the fallback list; a continuation adds.
            $this->remember($id,$items,$data,$filters===[]&&$cursor===null);
            // Agora New App 2.46.0: quien solo ve lo suyo ve las conversaciones de SUS contactos, aunque la cuenta
            // todavía tenga marcada la conversación con el responsable anterior (reasignaciones con historial).
            if($cursor===null&&($membership['capabilities']['assignedDataOnly']??false)===true){
                require_once __DIR__.'/InboxPropias.php';
                try{$items=(new InboxPropias($this->gateway))->completar($connection,$membership,$items,$filters);}
                catch(Throwable $e){error_log('Inbox propias: '.get_class($e));}
            }
            return $this->answer($connection,$items,(int)$data['total'],$membership,false,null)+$this->position($items,$limit);
        } catch(GhlCooldown $e) {
            if($busqueda)throw $e;
            return $this->fallback($connection,$membership,'paused',$e->retryAfter);
        } catch(Throwable $e) {
            if($busqueda)throw $e;
            $stored=$this->fallback($connection,$membership,'stale',0);
            if($stored['items']!==[]||$stored['syncedAt']!==null)return $stored;
            throw $e;
        }
    }

    /** The last list the account gave, clearly marked as not current. */
    private function fallback(array $connection,array $membership,string $reason,int $retryAfter):array {
        $row=query('SELECT payload,total,synced_at FROM ghl_inbox_snapshots WHERE connection_id=?',[$connection['id']])->fetch();
        $items=$row?json_decode($row['payload'],true):[];
        if(!is_array($items))$items=[];
        $answer=$this->answer($connection,$items,$row?(int)$row['total']:0,$membership,true,$reason);
        $answer['syncedAt']=$row['synced_at']??null;
        $answer['retryAfter']=$retryAfter;
        // A stored copy is one page and carries no position to continue from.
        $answer['nextCursor']=null;$answer['hasMore']=false;
        return $answer;
    }

    private function answer(array $connection,array $items,int $total,array $membership,bool $stale,?string $reason):array {
        $visible=Actor::filterConversations($items,$membership);
        $restricted=(bool)($membership['capabilities']['assignedDataOnly']??false);
        return [
            'items'=>$visible,
            'restricted'=>$restricted,
            'total'=>$restricted?count($visible):$total,
            'partial'=>$total>count($items),
            'stale'=>$stale,
            'reason'=>$reason,
            'syncedAt'=>$stale?null:gmdate('c'),
            'unread'=>array_sum(array_map(fn(array $c):int=>max(0,(int)($c['unreadCount']??0)),$visible)),
            'channels'=>self::CHANNELS,
        ];
    }

    /**
     * The position to continue from, which is the sort value of the last
     * conversation. `lastMessageDate` is what the account sorts by, and it does
     * not appear in the published conversation schema: when it is missing there
     * is no documented way to continue, so no continuation is offered.
     *
     * @return array{nextCursor:?string,hasMore:bool}
     */
    private function position(array $items,int $limit):array {
        $last=$items===[]?null:end($items);
        $cursor=self::sortValue($last['lastMessageDate']??null);
        return ['nextCursor'=>$cursor,'hasMore'=>$cursor!==null&&count($items)>=$limit];
    }

    /** Accepts the epoch in milliseconds or a date, and answers milliseconds. */
    public static function sortValue(mixed $value):?string {
        if(is_int($value)||is_float($value))return $value>0?(string)(int)$value:null;
        if(!is_string($value)||trim($value)==='')return null;
        $value=trim($value);
        if(preg_match('/^[0-9]{1,16}$/D',$value))return (int)$value>0?$value:null;
        $time=strtotime($value);
        return $time!==false&&$time>0?(string)($time*1000):null;
    }

    private function normalize(array $data,array $connection,int $limit):array {
        $items=$data['conversations']??null;
        if(!is_array($items)||!array_is_list($items)||count($items)>$limit||!is_numeric($data['total']??null)||$data['total']<0)throw new RuntimeException('Invalid inbox response');
        foreach($items as $conversation)
            if(!is_array($conversation)||!is_string($conversation['id']??null)||($conversation['locationId']??null)!==$connection['location_id'])throw new RuntimeException('Inbox location mismatch');
        return $items;
    }

    /**
     * Keeps the last list for the fallback, and records every conversation seen
     * so a filter can never make an already open one unreachable.
     */
    private function remember(int $id,array $items,array $data,bool $replaceFallback):void {
        db()->beginTransaction();
        try {
            // Only an unfiltered first page may replace the fallback list.
            if($replaceFallback)query('INSERT INTO ghl_inbox_snapshots(connection_id,payload,total) VALUES(?,?,?) ON DUPLICATE KEY UPDATE payload=VALUES(payload),total=VALUES(total),synced_at=CURRENT_TIMESTAMP',[$id,json_encode($items,JSON_THROW_ON_ERROR),(int)$data['total']]);
            self::index($id,$items);
            query('UPDATE ghl_sync_state SET last_success_at=CURRENT_TIMESTAMP,last_error=NULL WHERE connection_id=?',[$id]);
            db()->commit();
        } catch(Throwable $e) {if(db()->inTransaction())db()->rollBack();throw $e;}
        // Bounded so a busy account cannot grow the index without end.
        query('DELETE FROM conversation_index WHERE connection_id=? AND conversation_id NOT IN (SELECT conversation_id FROM (SELECT conversation_id FROM conversation_index WHERE connection_id=? ORDER BY seen_at DESC LIMIT '.self::KEEP.') AS keep)',[$id,$id]);
    }

    /**
     * Records every conversation the account showed, with the fingerprint of
     * what it showed. `content_changed_at` only moves when that fingerprint
     * changes, so a pulse can tell a real change from a refresh that found
     * nothing new, and a screen is never reloaded for nothing.
     */
    public static function index(int $connectionId,array $items):void {
        // Lo que había antes de escribir, para que cualquier lectura que descubra
        // un mensaje nuevo deje preparado su aviso. Si sólo lo hiciera el pase
        // compartido, una búsqueda en otro dispositivo podía registrar el mensaje
        // antes que él, y el teléfono nunca se enteraba.
        require_once __DIR__.'/PushQueue.php';
        $before=PushQueue::before($connectionId);
        $assignedBefore=PushQueue::beforeAssigned($connectionId);
        foreach($items as $conversation) {
            if(!is_array($conversation)||!is_string($conversation['id']??null))continue;
            $unread=max(0,(int)($conversation['unreadCount']??0));
            require_once __DIR__.'/ConversationNetworks.php';
            ConversationNetworks::fromListing($connectionId,$conversation);
            $assigned=is_string($conversation['assignedTo']??null)?substr($conversation['assignedTo'],0,80):null;
            $hash=md5(json_encode([
                $conversation['lastMessageDate']??null,
                $conversation['lastMessageBody']??null,
                $conversation['lastMessageType']??null,
                $unread,$assigned,
            ],JSON_THROW_ON_ERROR));
            query('INSERT INTO conversation_index(connection_id,conversation_id,payload,content_hash,unread_count,assigned_to) VALUES(?,?,?,?,?,?)
                ON DUPLICATE KEY UPDATE payload=VALUES(payload),seen_at=CURRENT_TIMESTAMP,unread_count=VALUES(unread_count),assigned_to=VALUES(assigned_to),
                content_changed_at=IF(content_hash IS NULL OR content_hash<>VALUES(content_hash),CURRENT_TIMESTAMP(3),content_changed_at),
                content_hash=VALUES(content_hash)',
                [$connectionId,$conversation['id'],json_encode($conversation,JSON_THROW_ON_ERROR),$hash,$unread,$assigned]);
        }
        PushQueue::queue(['id'=>$connectionId],$items,$before,$assignedBefore);
    }

    /**
     * La conversación de un contacto, para escribirle desde su ficha. Se busca
     * la que ya tiene; si no tiene ninguna, se abre una. Queda registrada para
     * que el chat pueda leerla y responder como a cualquier otra.
     */
    public function forContact(array $connection,string $contact,?array $membership=null):array {
        if(!preg_match('/^[A-Za-z0-9_-]{1,80}$/D',$contact))throw new InvalidArgumentException('contact');
        // Quien sólo ve lo suyo no abre (ni crea en la cuenta) la conversación de un contacto que no tiene asignado.
        if(($membership['capabilities']['assignedDataOnly']??false)===true){
            require_once __DIR__.'/ContactProfile.php';
            $owner=(new ContactProfile($this->gateway))->get($connection,$contact,false)['assignedTo']??null;
            if($owner===null||$owner!==($membership['external_user_id']??null))throw new DomainException('conversation_not_assigned');
        }
        $data=$this->gateway->execute($connection,fn(GhlClient $client)=>$client->conversations($connection['location_id'],5,['contactId'=>$contact]),false);
        $found=null;
        foreach((array)($data['conversations']??[]) as $item)
            if(is_array($item)&&is_string($item['id']??null)&&($item['contactId']??null)===$contact&&($item['locationId']??null)===$connection['location_id']){$found=$item;break;}
        if(!$found) {
            $created=$this->gateway->execute($connection,fn(GhlClient $client)=>$client->createConversation($connection['location_id'],$contact),false);
            $conversation=is_array($created['conversation']??null)?$created['conversation']:[];
            if(!is_string($conversation['id']??null)||!preg_match('/^[A-Za-z0-9_-]{1,80}$/D',$conversation['id'])||($conversation['contactId']??$contact)!==$contact||($conversation['locationId']??$connection['location_id'])!==$connection['location_id'])throw new RuntimeException('Unconfirmed conversation');
            $profile=query('SELECT payload FROM contact_profile_cache WHERE connection_id=? AND contact_id=?',[$connection['id'],$contact])->fetchColumn();
            $profile=is_string($profile)?json_decode($profile,true):[];
            $found=['id'=>$conversation['id'],'contactId'=>$contact,'locationId'=>$connection['location_id'],'unreadCount'=>0,
                'contactName'=>is_array($profile)?($profile['name']??null):null,'fullName'=>is_array($profile)?($profile['name']??null):null,
                'phone'=>is_array($profile)?($profile['phone']??null):null,'email'=>is_array($profile)?($profile['email']??null):null,
                'assignedTo'=>$conversation['assignedTo']??null,'lastMessageType'=>null,'type'=>$conversation['type']??null];
            $found=array_filter($found,fn($v)=>$v!==null);
        }
        $this->registrarApertura($connection,$found);
        return $found;
    }

    /** Abre por identificador una conversación que el buscador devolvió sin guardarla. */
    public function abrirResultado(array $connection,string $id,string $contactId,array $membership):?array {
        $data=$this->gateway->execute($connection,fn(GhlClient $client)=>$client->conversation($id),false,true);
        $c=$data['conversation']??$data;
        if(($c['id']??null)!==$id||($c['locationId']??null)!==$connection['location_id']||($c['contactId']??null)!==$contactId)return null;
        if(($membership['capabilities']['assignedDataOnly']??false)===true){
            require_once __DIR__.'/ContactProfile.php';
            $perfil=(new ContactProfile($this->gateway))->get($connection,$contactId,true);
            $yo=$membership['external_user_id']??null;
            if($yo===null||$perfil['assignedTo']!==$yo)return null;
            $c['assignedTo']=$yo;
        }
        $this->registrarApertura($connection,$c);
        return $c;
    }

    private function registrarApertura(array $connection,array $found):void{
        // Se registra sin tocar la huella de contenido: abrirla no es un mensaje nuevo
        // y no debe disparar un aviso.
        query('INSERT INTO conversation_index(connection_id,conversation_id,payload,unread_count,assigned_to) VALUES(?,?,?,?,?)
            ON DUPLICATE KEY UPDATE payload=VALUES(payload),seen_at=CURRENT_TIMESTAMP',
            [$connection['id'],$found['id'],json_encode($found,JSON_THROW_ON_ERROR),max(0,(int)($found['unreadCount']??0)),is_string($found['assignedTo']??null)?substr($found['assignedTo'],0,80):null]);
    }

    /** The conversation as the account last showed it, for authorization. */
    public static function known(int $connectionId,string $conversationId):?array {
        $payload=query('SELECT payload FROM conversation_index WHERE connection_id=? AND conversation_id=?',[$connectionId,$conversationId])->fetchColumn();
        if(!is_string($payload))return null;
        $value=json_decode($payload,true);
        return is_array($value)?$value:null;
    }

    /** The badge uses all known conversations inside the member's scope. */
    public static function unreadBadge(int $id,array $membership):int {
        $scope=($membership['capabilities']['assignedDataOnly']??false)===true;
        $where=$scope?' AND assigned_to=?':'';
        $args=$scope?[$id,(string)($membership['external_user_id']??'')]:[$id];
        return (int)query('SELECT COALESCE(SUM(unread_count),0) FROM conversation_index WHERE connection_id=?'.$where,$args)->fetchColumn();
    }

    /** Agora New App 2.50.9 · cuántas conversaciones tienen mensajes sin leer (el globo cuenta mensajes). */
    public static function unreadConversations(int $id,array $membership):int {
        $scope=($membership['capabilities']['assignedDataOnly']??false)===true;
        $args=$scope?[$id,(string)($membership['external_user_id']??'')]:[$id];
        return (int)query('SELECT COUNT(*) FROM conversation_index WHERE connection_id=? AND unread_count>0'.($scope?' AND assigned_to=?':''),$args)->fetchColumn();
    }

    public function markRead(array $connection,array $conversation):void {
        $this->gateway->execute($connection,fn(GhlClient $client)=>$client->markConversationRead($conversation['id'],$connection['location_id']),false,false,true);
        query('UPDATE conversation_index SET payload=JSON_SET(payload,\'$.unreadCount\',0),unread_count=0,content_hash=NULL,content_changed_at=CURRENT_TIMESTAMP(3) WHERE connection_id=? AND conversation_id=?',[$connection['id'],$conversation['id']]);
    }
}
