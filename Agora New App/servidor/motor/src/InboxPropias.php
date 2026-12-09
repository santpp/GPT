<?php
/* © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt. */
declare(strict_types=1);
require_once __DIR__.'/GhlGateway.php';

/**
 * Agora New App 2.46.0 · La Bandeja de quien solo ve lo suyo sigue al RESPONSABLE DEL CONTACTO.
 *
 * La cuenta marca cada conversación con un responsable, pero al reasignar un contacto que ya tenía
 * historial esa marca tarda en cambiar (a veces hasta que llega un mensaje nuevo). La lista pedida
 * con `assignedTo` dejaba fuera al nuevo responsable y se la seguía mostrando al anterior.
 * Aquí la verdad es el contacto:
 *  - se suman las conversaciones de los contactos asignados a la persona aunque la cuenta aún no las marque;
 *  - se quitan las que la cuenta todavía le marca pero cuyo contacto ya es de otra persona;
 *  - abrir una conversación (mensajes, ficha, enviar) se permite si el contacto es suyo.
 */
final class InboxPropias {
    private const TTL=180;         // segundos que vale la lista de contactos propios
    private const PEDIR=3;         // conversaciones que se piden a la cuenta por carga, como máximo
    private const FRESCO=1800;     // una conversación vista hace menos de esto no se vuelve a pedir

    public function __construct(private readonly GhlGateway $gateway=new GhlGateway()) {}

    /** Los contactos asignados a la persona (los 100 más recientes) y si la lista está completa. */
    public function mios(array $connection,string $yo,bool $enVivo=false,?string $consulta=null):array {
        $vacio=['ids'=>[],'completa'=>false];
        if(!preg_match('/^[A-Za-z0-9_-]{1,80}$/D',$yo))return $vacio;
        $id=(int)$connection['id'];$key='inbox-mios:'.substr(hash('sha256',$yo),0,40);
        $row=$enVivo?null:query('SELECT payload,UNIX_TIMESTAMP(fetched_at) AS at FROM directory_cache WHERE connection_id=? AND cache_key=?',[$id,$key])->fetch();
        if($row&&time()-(int)$row['at']<self::TTL){$d=json_decode((string)$row['payload'],true);if(is_array($d)&&isset($d['ids']))return $d;}
        $intentos=[
            [[['field'=>'assignedTo','operator'=>'eq','value'=>$yo]],[['field'=>'dateUpdated','direction'=>'desc']]],
            [[['field'=>'assignedTo','operator'=>'eq','value'=>$yo]],[['field'=>'dateAdded','direction'=>'desc']]],
            [[['field'=>'assignedTo','operator'=>'eq','value'=>$yo]],null],
            [[['field'=>'assignedTo','operator'=>'eq','value'=>[$yo]]],null],
        ];
        try {
            $r=$this->gateway->execute($connection,function(GhlClient $client)use($connection,$yo,$intentos,$consulta):?array {
                foreach($intentos as [$filtros,$orden]) {
                    try {$data=$client->searchContacts($connection['location_id'],$filtros,1,100,$consulta,$orden);}
                    catch(GhlApiException $e){if(in_array($e->status,[400,422],true))continue;throw $e;}
                    $lista=$data['contacts']??null;
                    if(!is_array($lista)||!array_is_list($lista))continue;
                    $ids=[];
                    foreach($lista as $c){
                        if(!is_array($c)||!is_string($c['id']??null))continue;
                        // Si la cuenta ignoró el filtro (trae contactos de otra persona), no sirve.
                        if(($c['assignedTo']??null)!==$yo)continue 2;
                        $ids[]=$c['id'];
                    }
                    $total=$data['total']??($data['meta']['total']??null);
                    return ['ids'=>$ids,'completa'=>is_numeric($total)&&(int)$total<=count($ids)];
                }
                return null;
            },false);
        } catch(Throwable $e) {if($enVivo)throw $e;$r=null;}
        if($r===null){if($enVivo)throw new RuntimeException('No se pudo comprobar el responsable de los contactos');return $vacio;}
        if(!$enVivo)query('INSERT INTO directory_cache(connection_id,cache_key,payload) VALUES(?,?,?) ON DUPLICATE KEY UPDATE payload=VALUES(payload),fetched_at=CURRENT_TIMESTAMP',[$id,$key,json_encode($r,JSON_THROW_ON_ERROR)]);
        return $r;
    }

    /**
     * Completa y corrige la primera página de la Bandeja de quien solo ve lo suyo.
     * $items es lo que dio la cuenta (ya filtrado por su `assignedTo`).
     */
    public function completar(array $connection,array $membership,array $items,array $filtros):array {
        $yo=(string)($membership['external_user_id']??'');
        $mios=$this->mios($connection,$yo);
        if($mios['ids']===[]&&!$mios['completa'])return $items;
        $set=array_flip($mios['ids']);
        // Quitar: la cuenta aún la marca como suya, pero el contacto ya es de otra persona.
        $items=array_values(array_filter($items,function($c)use($set,$mios,$connection,$yo):bool {
            $k=is_string($c['contactId']??null)?$c['contactId']:'';
            if(isset($set[$k]))return true;
            if($mios['completa'])return false;
            $dueno=self::duenoGuardado((int)$connection['id'],$k);
            return $dueno===null||$dueno===$yo;
        }));
        // Sumar: contactos suyos cuya conversación la cuenta todavía no le marca.
        $tiene=[];foreach($items as $c)if(is_string($c['contactId']??null))$tiene[$c['contactId']]=true;
        $faltan=array_values(array_filter($mios['ids'],fn($k)=>!isset($tiene[$k])));
        if($faltan===[])return $items;
        $id=(int)$connection['id'];$extra=[];$conocidos=[];
        foreach(array_chunk($faltan,50) as $grupo) {
            $marcas=implode(',',array_fill(0,count($grupo),'?'));
            $filas=query("SELECT payload,UNIX_TIMESTAMP(seen_at) AS visto FROM conversation_index WHERE connection_id=? AND JSON_UNQUOTE(JSON_EXTRACT(payload,'$.contactId')) IN ($marcas)",array_merge([$id],$grupo))->fetchAll();
            foreach($filas as $f){$p=json_decode((string)$f['payload'],true);if(is_array($p)&&is_string($p['contactId']??null)&&is_string($p['id']??null)){$conocidos[$p['contactId']][]=['p'=>$p,'visto'=>(int)$f['visto']];}}
        }
        $pedidas=0;
        foreach($faltan as $k) {
            $locales=$conocidos[$k]??[];
            $fresco=$locales!==[]&&max(array_column($locales,'visto'))>time()-self::FRESCO;
            if(!$fresco&&$pedidas<self::PEDIR) {
                $pedidas++;
                try {
                    $data=$this->gateway->execute($connection,fn(GhlClient $client)=>$client->conversations($connection['location_id'],5,['contactId'=>$k]),false);
                    $lista=[];
                    foreach((array)($data['conversations']??[]) as $c)
                        if(is_array($c)&&is_string($c['id']??null)&&($c['contactId']??null)===$k&&($c['locationId']??null)===$connection['location_id'])$lista[]=$c;
                    if($lista!==[]){InboxFeed::index($id,$lista);$locales=array_map(fn($p)=>['p'=>$p,'visto'=>time()],$lista);}
                    elseif($locales===[])continue; // sin conversación todavía: nada que mostrar en la Bandeja
                } catch(Throwable $e) {/* sin cuota o sin respuesta: queda lo guardado */}
            }
            foreach($locales as $l)$extra[]=$l['p'];
        }
        $agregar=[];
        foreach($extra as $c) {
            $c['assignedTo']=$yo; // el contacto es suyo: la conversación también
            if(!self::pasa($c,$filtros))continue;
            $agregar[$c['id']]=$c;
            self::marcar($id,$c['id'],$yo);
        }
        if($agregar===[])return $items;
        foreach($items as $c)unset($agregar[$c['id']]);
        $todo=array_merge($items,array_values($agregar));
        usort($todo,fn($a,$b)=>(int)(InboxFeed::sortValue($b['lastMessageDate']??null)??0)<=>(int)(InboxFeed::sortValue($a['lastMessageDate']??null)??0));
        return $todo;
    }

    /**
     * ¿Puede abrir esta conversación quien solo ve lo suyo? Sí si la cuenta se la marca o si el contacto es suyo
     * (se pregunta a la cuenta por el contacto; lo guardado de hace menos de 2 minutos sirve).
     */
    public static function puedeAbrir(array $connection,?array $record,array $membership):bool {
        if(!$record)return false;
        $yo=$membership['external_user_id']??null;$k=$record['contactId']??null;
        if(Actor::filterConversations([$record],$membership)){
            // La cuenta aún se la marca, pero si ya se sabe que el contacto pasó a otra persona, no.
            return !(($membership['capabilities']['assignedDataOnly']??false)===true&&is_string($yo)&&is_string($k)&&self::yaNoEsSuyo((int)$connection['id'],$yo,$k));
        }
        if(!is_string($yo)||$yo===''||!is_string($k)||!preg_match('/^[A-Za-z0-9_-]{1,80}$/D',$k))return false;
        $dueno=self::duenoGuardado((int)$connection['id'],$k,120);
        if($dueno===null){
            try{require_once __DIR__.'/ContactProfile.php';$dueno=(new ContactProfile())->get($connection,$k)['assignedTo']??null;}
            catch(Throwable $e){return false;}
        }
        if($dueno!==$yo)return false;
        if(is_string($record['id']??null))self::marcar((int)$connection['id'],$record['id'],$yo);
        return true;
    }

    /** Lo guardado dice que el contacto ya es de otra persona (ficha reciente o lista completa de sus contactos). */
    private static function yaNoEsSuyo(int $connection,string $yo,string $k):bool {
        $dueno=self::duenoGuardado($connection,$k,self::FRESCO);
        if($dueno!==null)return $dueno!==$yo;
        $row=query('SELECT payload,UNIX_TIMESTAMP(fetched_at) AS at FROM directory_cache WHERE connection_id=? AND cache_key=?',[$connection,'inbox-mios:'.substr(hash('sha256',$yo),0,40)])->fetch();
        if(!$row||time()-(int)$row['at']>self::FRESCO)return false;
        $d=json_decode((string)$row['payload'],true);
        return is_array($d)&&($d['completa']??false)===true&&is_array($d['ids']??null)&&!in_array($k,$d['ids'],true);
    }

    /** El responsable del contacto según la última ficha leída, si no es más vieja que $edad segundos. */
    private static function duenoGuardado(int $connection,string $contacto,int $edad=600):?string {
        if($contacto==='')return null;
        $row=query('SELECT payload,UNIX_TIMESTAMP(fetched_at) AS at FROM contact_profile_cache WHERE connection_id=? AND contact_id=?',[$connection,$contacto])->fetch();
        if(!$row||time()-(int)$row['at']>$edad)return null;
        $p=json_decode((string)$row['payload'],true);
        return is_array($p)&&is_string($p['assignedTo']??null)?$p['assignedTo']:null;
    }

    /** Deja anotado en el índice quién responde la conversación (para abrirla, avisos y cifras). */
    private static function marcar(int $connection,string $conversacion,string $yo):void {
        query("UPDATE conversation_index SET payload=JSON_SET(payload,'\$.assignedTo',?),assigned_to=? WHERE connection_id=? AND conversation_id=? AND (assigned_to IS NULL OR assigned_to<>?)",[$yo,$yo,$connection,$conversacion,$yo]);
    }

    /** Los mismos filtros de la Bandeja, aplicados aquí a lo que se suma. */
    private static function pasa(array $c,array $f):bool {
        if(($f['status']??null)==='unread'&&(int)($c['unreadCount']??0)<=0)return false;
        if(($f['status']??null)==='read'&&(int)($c['unreadCount']??0)>0)return false;
        if(($f['status']??null)==='starred'&&empty($c['starred']))return false;
        if(isset($f['lastMessageType'])&&($c['lastMessageType']??null)!==$f['lastMessageType'])return false;
        if(isset($f['lastMessageDirection'])&&($c['lastMessageDirection']??null)!==$f['lastMessageDirection'])return false;
        if(isset($f['query'])){
            $t=mb_strtolower(implode(' ',array_map('strval',array_filter([$c['contactName']??null,$c['fullName']??null,$c['email']??null,$c['phone']??null],'is_scalar'))));
            if(!str_contains($t,mb_strtolower((string)$f['query'])))return false;
        }
        return true;
    }
}
