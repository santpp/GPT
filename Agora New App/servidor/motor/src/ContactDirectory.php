<?php
/* © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt. */
declare(strict_types=1);
require_once __DIR__.'/GhlGateway.php';
require_once __DIR__.'/ContactProfile.php';

/**
 * The contacts screen of one account. An assigned-only member sees only the
 * contacts assigned to them, so the screen reports that the list is restricted
 * instead of presenting a short list as if it were the whole account.
 */
final class ContactDirectory {
    private const TTL=60;
    private const LIMIT=50;
    private const MAX_PAGE=40;

    public function __construct(private readonly GhlGateway $gateway=new GhlGateway()) {}

    /** Agora New App 2.46.2 · Un contacto recién creado desde Ágora (la búsqueda de la cuenta tarda en incluirlo). 2.46.3: 48 horas. */
    public static function recordarCreado(int $connection,array $contacto):void {
        $k='creados:'.$connection;$raw=query('SELECT value FROM app_state WHERE name=?',[$k])->fetchColumn();
        $lista=is_string($raw)?(json_decode($raw,true)?:[]):[];$ahora=time();
        $lista=array_values(array_filter($lista,fn($c)=>is_array($c)&&($c['_t']??0)>$ahora-172800&&($c['id']??'')!==$contacto['id']));
        array_unshift($lista,$contacto+['_t'=>$ahora]);
        query('INSERT INTO app_state(name,value) VALUES(?,?) ON DUPLICATE KEY UPDATE value=VALUES(value)',[$k,json_encode(array_slice($lista,0,200),JSON_THROW_ON_ERROR)]);
    }

    /** ¿La búsqueda encuentra a este contacto? Sin acentos ni mayúsculas, por palabras, y el teléfono por sus dígitos (0414… = +58414…). */
    private static function coincide(array $c,string $q):bool {
        $plano=fn(string $t):string=>strtr(mb_strtolower($t),['á'=>'a','é'=>'e','í'=>'i','ó'=>'o','ú'=>'u','ü'=>'u','ñ'=>'n']);
        $texto=$plano(implode(' ',array_map('strval',array_filter([$c['name']??'',$c['email']??'',$c['phone']??'']))));
        $palabras=array_filter(preg_split('/\s+/u',$plano($q))?:[]);
        if($palabras!==[]&&array_reduce($palabras,fn($ok,$p)=>$ok&&str_contains($texto,$p),true))return true;
        $dq=ltrim(preg_replace('/\D/','',$q),'0');$dt=preg_replace('/\D/','',(string)($c['phone']??''));
        return strlen($dq)>=4&&$dt!==''&&str_contains($dt,$dq);
    }

    /** Suma arriba de la primera página los creados en las últimas 48 horas que la cuenta todavía no devuelve. */
    /** Agora New App 2.46.59 · Inicio (UTC) de «Entraron hoy / 7 / 30 días» en la zona del dispositivo. */
    public static function inicioPeriodo(string $since,string $zone):DateTimeImmutable {
        return (new DateTimeImmutable('today',new DateTimeZone($zone)))->modify(['hoy'=>'+0 days','7d'=>'-6 days','30d'=>'-29 days'][$since]??'+0 days')->setTimezone(new DateTimeZone('UTC'));
    }

    /** 2.46.59: con $desde (lista «Entraron…») solo suma los creados dentro del período; antes «hoy» mostraba también los de ayer. */
    public function conCreados(array $connection,array $r,array $membership,?string $search,?int $desde=null):array {
        if((int)($r['page']??1)!==1||!is_array($r['items']??null))return $r;
        $raw=query('SELECT value FROM app_state WHERE name=?',['creados:'.(int)$connection['id']])->fetchColumn();
        $lista=is_string($raw)?(json_decode($raw,true)?:[]):[];if($lista===[])return $r;
        $restringido=($membership['capabilities']['assignedDataOnly']??false)===true;$yo=$membership['external_user_id']??null;
        $hay=array_flip(array_column($r['items'],'id'));$q=mb_strtolower(trim((string)$search));$suma=[];
        foreach($lista as $c){
            if(!is_array($c)||!is_string($c['id']??null)||isset($hay[$c['id']])||($c['_t']??0)<time()-172800)continue;
            if($restringido&&($c['assignedTo']??null)!==$yo)continue;
            if($q!==''&&!self::coincide($c,$q))continue;
            if($desde!==null&&(($t=strtotime((string)($c['dateAdded']??'')))===false||$t<$desde))continue;
            unset($c['_t']);$suma[]=$c+['companyName'=>null,'assignedName'=>$this->member($connection,$c['assignedTo']??null)];
        }
        if($suma===[])return $r;
        $r['items']=array_merge($suma,$r['items']);
        if(is_numeric($r['total']??null))$r['total']=(int)$r['total']+count($suma);
        return $r;
    }

    public function get(array $connection,?string $search,array $membership,bool $refresh=false,int $page=1):array {
        $query=self::search($search);
        if($query===null&&trim((string)$search)!=='')throw new InvalidArgumentException('Búsqueda inválida');
        $page=max(1,min(self::MAX_PAGE,$page));
        $restricted=($membership['capabilities']['assignedDataOnly']??false)===true;
        $assignee=$membership['external_user_id']??null;
        if($restricted)return $this->mine($connection,$query,is_string($assignee)?$assignee:'',$page);
        $key='contacts:'.substr(hash('sha256',(string)$query),0,40);
        try {
            $records=$this->fetch($connection,$query);
            if($query===null)$this->store($connection,$key,$records);
        }
        catch(GhlCooldown $e) {
            if($query!==null)throw $e;
            // Solo la lista general puede abrir con la última lectura durante la pausa.
            $records=$this->cached($connection,$key,false);
            if($records===null)throw $e;
        }
        return [
            'items'=>array_map(fn(array $row):array=>$row+['assignedName'=>$this->member($connection,$row['assignedTo'])],$records),
            'total'=>count($records),
            'query'=>$query,
            'restricted'=>false,
            'partial'=>count($records)>=self::LIMIT,
            'page'=>1,'hasMore'=>false,'exact'=>false,
        ];
    }

    /**
     * Los contactos de quien sólo ve lo suyo, pedidos a la cuenta ya filtrados por
     * su usuario: la lista son de verdad los suyos, con el total real y por páginas.
     * La forma del filtro y del orden no está publicada, así que se prueban las
     * variantes conocidas; una respuesta que trae contactos de otra persona se
     * descarta (la cuenta ignoró el filtro). Si ninguna sirve, se cae a lo de
     * antes (los suyos entre los más recientes de la cuenta) y la pantalla lo dice.
     */
    private function mine(array $connection,?string $query,string $assignee,int $page):array {
        $base=['items'=>[],'total'=>0,'query'=>$query,'restricted'=>true,'partial'=>false,'page'=>$page,'hasMore'=>false,'exact'=>true];
        if(!preg_match('/^[A-Za-z0-9_-]{1,80}$/D',$assignee))return $base;
        $key='contacts-mine:'.substr(hash('sha256',$assignee.'|'.$query.'|'.$page),0,40);
        $sort=[['field'=>'dateAdded','direction'=>'desc']];
        $attempts=[
            [[['field'=>'assignedTo','operator'=>'eq','value'=>$assignee]],$sort],
            [[['field'=>'assignedTo','operator'=>'eq','value'=>$assignee]],null],
            [[['field'=>'assignedTo','operator'=>'eq','value'=>[$assignee]]],null],
        ];
        try {
            $found=$this->gateway->execute($connection,function(GhlClient $client)use($connection,$query,$assignee,$page,$attempts):array {
                foreach($attempts as [$filters,$order]) {
                    try {$data=$client->searchContacts($connection['location_id'],$filters,$page,self::LIMIT,$query,$order);}
                    catch(GhlApiException $e){if(in_array($e->status,[400,422],true))continue;throw $e;}
                    $contacts=$data['contacts']??null;
                    if(!is_array($contacts)||!array_is_list($contacts))continue;
                    $items=$this->normalize($connection,$contacts);
                    foreach($items as $row)if($row['assignedTo']!==$assignee)continue 2;
                    $total=$data['total']??($data['meta']['total']??null);
                    return ['items'=>$items,'total'=>is_numeric($total)&&$total>=count($items)?(int)$total:null];
                }
                return ['unsupported'=>true];
            },false);
            if(isset($found['unsupported']))$found=null;elseif($query===null)$this->store($connection,$key,$found);
        } catch(GhlCooldown $e) {
            if($query!==null)throw $e;
            $found=$this->cached($connection,$key,false);
            if($found===null)throw $e;
        }
        if($found===null) {
            // La cuenta no aceptó el filtro: los suyos entre los más recientes, como antes.
            $records=$this->fetch($connection,$query);
            $visible=array_values(array_filter($records,fn(array $row):bool=>$row['assignedTo']===$assignee));
            return ['items'=>array_map(fn(array $row):array=>$row+['assignedName'=>$this->member($connection,$row['assignedTo'])],$visible),
                'total'=>count($visible),'partial'=>count($records)>=self::LIMIT,'exact'=>false,'page'=>1,'hasMore'=>false]+$base;
        }
        $items=$found['items'];
        $total=$found['total']??(($page-1)*self::LIMIT+count($items));
        return [
            'items'=>array_map(fn(array $row):array=>$row+['assignedName'=>$this->member($connection,$row['assignedTo'])],$items),
            'total'=>$total,
            'partial'=>$total>$page*self::LIMIT,
            'hasMore'=>$page<self::MAX_PAGE&&($found['total']!==null?$total>$page*self::LIMIT:count($items)>=self::LIMIT),
        ]+$base;
    }

    /**
     * Agora New App 2.8.17 · Los contactos que entraron en un periodo (hoy, 7 o 30 días), por fecha de alta en la cuenta,
     * del más nuevo al más viejo. Quien sólo ve lo suyo recibe solo los suyos (si la cuenta ignora el filtro, se descartan los ajenos).
     */
    public function recientes(array $connection,?string $search,array $membership,string $since,string $zone,int $page=1):array {
        $query=self::search($search);
        if($query===null&&trim((string)$search)!=='')throw new InvalidArgumentException('Búsqueda inválida');
        $page=max(1,min(self::MAX_PAGE,$page));
        $restricted=($membership['capabilities']['assignedDataOnly']??false)===true;
        $assignee=$restricted&&is_string($membership['external_user_id']??null)?$membership['external_user_id']:null;
        $tz=new DateTimeZone($zone);
        $start=self::inicioPeriodo($since,$zone);$end=(new DateTimeImmutable('tomorrow',$tz))->setTimezone(new DateTimeZone('UTC'));
        $filters=[['field'=>'dateAdded','operator'=>'range','value'=>['gt'=>$start->format('Y-m-d\TH:i:s\Z'),'lt'=>$end->format('Y-m-d\TH:i:s\Z')]]];
        if($restricted){if($assignee===null)return ['items'=>[],'total'=>0,'query'=>$query,'restricted'=>true,'partial'=>false,'page'=>$page,'hasMore'=>false,'exact'=>true,'since'=>$since];$filters[]=['field'=>'assignedTo','operator'=>'eq','value'=>$assignee];}
        $sort=[['field'=>'dateAdded','direction'=>'desc']];
        $data=$this->gateway->execute($connection,function(GhlClient $client)use($connection,$filters,$page,$query,$sort):array{
            try {return $client->searchContacts($connection['location_id'],$filters,$page,self::LIMIT,$query,$sort);}
            catch(GhlApiException $e){if(in_array($e->status,[400,422],true))return $client->searchContacts($connection['location_id'],$filters,$page,self::LIMIT,$query,null);throw $e;}
        },false);
        $contacts=$data['contacts']??null;
        if(!is_array($contacts)||!array_is_list($contacts))throw new RuntimeException('Invalid contacts response');
        $items=$this->normalize($connection,$contacts);
        $desde=$start->getTimestamp();
        $items=array_values(array_filter($items,fn(array $r):bool=>($assignee===null||$r['assignedTo']===$assignee)&&(!is_string($r['dateAdded'])||strtotime($r['dateAdded'])===false||strtotime($r['dateAdded'])>=$desde)));
        $total=$data['total']??($data['meta']['total']??null);$total=is_numeric($total)?(int)$total:(($page-1)*self::LIMIT+count($items));
        return ['items'=>array_map(fn(array $row):array=>$row+['assignedName'=>$this->member($connection,$row['assignedTo'])],$items),
            'total'=>$total,'query'=>$query,'restricted'=>$restricted,'partial'=>$total>$page*self::LIMIT,'page'=>$page,
            'hasMore'=>$page<self::MAX_PAGE&&$total>$page*self::LIMIT,'exact'=>true,'since'=>$since];
    }

    private function fetch(array $connection,?string $query):array {
        $data=$this->gateway->execute($connection,fn(GhlClient $client)=>$client->locationContacts($connection['location_id'],$query,self::LIMIT),false);
        $contacts=$data['contacts']??null;
        if(!is_array($contacts)||!array_is_list($contacts))throw new RuntimeException('Invalid contacts response');
        return $this->normalize($connection,$contacts);
    }

    private function normalize(array $connection,array $contacts):array {
        $items=[];
        foreach(array_slice($contacts,0,self::LIMIT) as $contact) {
            if(!is_array($contact))continue;
            $id=self::identifier($contact['id']??null);
            if($id===null)continue;
            if(isset($contact['locationId'])&&$contact['locationId']!==$connection['location_id'])continue;
            $name=ContactProfile::nombre($contact);
            $tags=[];
            if(is_array($contact['tags']??null))foreach(array_slice($contact['tags'],0,20) as $tag){$tag=self::text($tag,100);if($tag!==null)$tags[]=$tag;}
            $items[]=[
                'id'=>$id,
                'name'=>$name!==''?$name:'Contacto sin nombre',
                'profilePhoto'=>ContactProfile::foto($contact),
                'email'=>self::text($contact['email']??null,190),
                'phone'=>self::text($contact['phone']??null,60),
                'companyName'=>self::text($contact['companyName']??null,190),
                'assignedTo'=>self::identifier($contact['assignedTo']??null),
                'dateAdded'=>self::text($contact['dateAdded']??null,80),
                'tags'=>array_values(array_unique($tags)),
            ];
        }
        return $items;
    }

    private function cached(array $connection,string $key,bool $refresh):?array {
        $row=query('SELECT payload,UNIX_TIMESTAMP(fetched_at) AS fetched FROM directory_cache WHERE connection_id=? AND cache_key=?',[$connection['id'],$key])->fetch();
        if(!$row)return null;
        $value=json_decode($row['payload'],true);
        return is_array($value)?$value:null;
    }

    private function store(array $connection,string $key,array $records):array {
        query('INSERT INTO directory_cache(connection_id,cache_key,payload) VALUES(?,?,?) ON DUPLICATE KEY UPDATE payload=VALUES(payload),fetched_at=CURRENT_TIMESTAMP',[$connection['id'],$key,json_encode($records,JSON_THROW_ON_ERROR|JSON_UNESCAPED_UNICODE)]);
        return $records;
    }

    private function member(array $connection,?string $externalId):?string {
        if($externalId===null)return null;
        $name=query('SELECT display_name FROM external_users WHERE connection_id=? AND external_user_id=? ORDER BY active DESC LIMIT 1',[$connection['id'],$externalId])->fetchColumn();
        return is_string($name)?$name:null;
    }

    private static function search(?string $value):?string {
        if($value===null)return null;
        $value=trim($value);
        if($value===''||mb_strlen($value)>100)return null;
        if(preg_match('/^\+?[0-9\s().-]+$/D',$value)&&preg_match('/[0-9]/',$value)){
            return (str_starts_with($value,'+')?'+':'').preg_replace('/\D/','',$value);
        }
        // Only a plain term reaches the account; no operator is forwarded.
        return preg_replace('/[^\p{L}\p{N}@._+\- ]/u','',$value)?:null;
    }
    private static function identifier(mixed $value):?string {
        return is_string($value)&&preg_match('/^[A-Za-z0-9_-]{1,80}$/D',$value)?$value:null;
    }
    private static function text(mixed $value,int $max):?string {
        if(!is_scalar($value))return null;
        $value=trim((string)$value);
        return $value!==''&&mb_strlen($value)<=$max?$value:null;
    }
}
