<?php
/* © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt. */
declare(strict_types=1);
require_once __DIR__.'/GhlGateway.php';

final class ContactProfile {
    public function __construct(private readonly GhlGateway $gateway=new GhlGateway()){}

    public function get(array $connection,string $contactId,bool $refresh=false):array {
        if(!preg_match('/^[A-Za-z0-9_-]{1,80}$/D',$contactId))throw new InvalidArgumentException('Invalid contact id');
        $cached=query('SELECT payload,UNIX_TIMESTAMP(fetched_at) AS fetched FROM contact_profile_cache WHERE connection_id=? AND contact_id=?',[$connection['id'],$contactId])->fetch();
        // The account is asked every time; the stored copy only rescues a pause.
        try {$response=$this->gateway->execute($connection,fn(GhlClient $client)=>$client->contact($contactId),false);}
        catch(GhlCooldown $e) {
            if(!$refresh&&$cached){$value=json_decode($cached['payload'],true);if(is_array($value))return $value;}
            throw $e;
        }
        return $this->guardar($connection,$contactId,$response['contact']??null);
    }

    public function guardar(array $connection,string $contactId,mixed $contact):array {
        $profile=$this->normalize($contact,$connection,$contactId);
        query('INSERT INTO contact_profile_cache(connection_id,contact_id,payload) VALUES(?,?,?) ON DUPLICATE KEY UPDATE payload=VALUES(payload),fetched_at=CURRENT_TIMESTAMP',[$connection['id'],$contactId,json_encode($profile,JSON_THROW_ON_ERROR|JSON_UNESCAPED_UNICODE)]);
        return $profile;
    }

    private function normalize(mixed $contact,array $connection,string $expectedId):array {
        if(!is_array($contact)||($contact['id']??null)!==$expectedId||($contact['locationId']??null)!==$connection['location_id'])throw new RuntimeException('Contact mismatch');
        $assigned=self::text($contact['assignedTo']??null,80);
        $assignedName=$assigned?query('SELECT display_name FROM external_users WHERE connection_id=? AND external_user_id=? ORDER BY active DESC LIMIT 1',[$connection['id'],$assigned])->fetchColumn():false;
        $tags=[];if(is_array($contact['tags']??null))foreach(array_slice($contact['tags'],0,100) as $tag){$tag=self::text($tag,100);if($tag!==null)$tags[]=$tag;}
        // Every value the account holds is kept, including the empty ones, so the
        // panel can show a defined field that nobody has filled in yet.
        $fields=[];if(is_array($contact['customFields']??null))foreach(array_slice($contact['customFields'],0,200) as $field){
            if(!is_array($field)||!preg_match('/^[A-Za-z0-9_-]{1,80}$/D',(string)($field['id']??'')))continue;
            $raw=$field['value']??$field['field_value']??null;
            if(is_array($raw)){
                $clean=[];foreach(array_slice($raw,0,50) as $item){$item=self::text($item,300);if($item!==null)$clean[]=$item;}
                $fields[]=['id'=>$field['id'],'label'=>'Campo personalizado','value'=>implode(', ',$clean),'values'=>$clean];
                continue;
            }
            if(is_bool($raw)){$fields[]=['id'=>$field['id'],'label'=>'Campo personalizado','value'=>$raw?'Sí':'No','checked'=>$raw];continue;}
            $value=self::text($raw,1000);
            $fields[]=['id'=>$field['id'],'label'=>'Campo personalizado','value'=>$value??''];
        }
        $name=self::nombre($contact);
        return [
            'id'=>$expectedId,'name'=>$name!==''?$name:'Contacto','firstName'=>self::text($contact['firstName']??null,90),'lastName'=>self::text($contact['lastName']??null,90),
            'email'=>self::text($contact['email']??null,190),'phone'=>self::text($contact['phone']??null,60),'companyName'=>self::text($contact['companyName']??null,190),
            'profilePhoto'=>self::foto($contact),'source'=>self::text($contact['source']??null,190),'assignedTo'=>$assigned,'assignedName'=>is_string($assignedName)?$assignedName:null,
            'lastActivity'=>self::text($contact['lastActivity']??$contact['dateUpdated']??null,80),'dateAdded'=>self::text($contact['dateAdded']??null,80),
            'timezone'=>self::text($contact['timezone']??null,80),
            // Each part of the address travels on its own so it can be edited;
            // the joined line stays for reading.
            'address1'=>self::text($contact['address1']??null,190),'city'=>self::text($contact['city']??null,120),
            'state'=>self::text($contact['state']??null,120),'postalCode'=>self::text($contact['postalCode']??null,40),
            'country'=>self::text($contact['country']??null,80),'website'=>self::text($contact['website']??null,250),
            'dateOfBirth'=>$this->birthday($contact['dateOfBirth']??null),
            'dnd'=>($contact['dnd']??null)===true,
            'address'=>$this->address($contact),'tags'=>array_values(array_unique($tags)),'customFields'=>$fields,
        ];
    }
    public static function foto(array $contact):?string {
        foreach(['profilePhoto','profilePicture','contactPhoto'] as $key){
            $url=$contact[$key]??null;
            if(is_string($url)&&strlen($url)<=2048&&str_starts_with($url,'https://')&&filter_var($url,FILTER_VALIDATE_URL))return $url;
        }
        return null;
    }

    /** Completa las fotos y, en la Bandeja, los nombres de las fichas ya leídas en esta conexión. */
    public static function completarFotos(int $connectionId,array $items,string $idKey,bool $conNombres=false):array {
        $missing=[];
        foreach($items as $item){
            $id=$item[$idKey]??null;
            if(is_string($id)&&$id!==''&&($conNombres||self::foto($item)===null))$missing[$id]=$id;
        }
        if(!$missing)return $items;
        $slots=implode(',',array_fill(0,count($missing),'?'));
        $profiles=query("SELECT contact_id,payload FROM contact_profile_cache
            WHERE connection_id=? AND contact_id IN ($slots)",[$connectionId,...array_values($missing)])->fetchAll(PDO::FETCH_KEY_PAIR);
        foreach($items as &$item){
            $id=$item[$idKey]??null;
            $profile=is_string($id)&&isset($profiles[$id])?json_decode($profiles[$id],true):null;
            if(!is_array($profile))continue;
            if(self::foto($item)===null&&($photo=self::foto($profile))!==null)$item['profilePhoto']=$photo;
            if($conNombres&&($profile['firstName']??$profile['lastName']??null)){
                $item['contactName']=$profile['name'];
            }
        }
        unset($item);
        return $items;
    }

    /** Birthdays arrive in several published formats; only a plain date is kept. */
    private function birthday(mixed $value):?string {
        $value=self::text($value,40);
        if($value===null)return null;
        if(preg_match('/^(\d{4})-(\d{2})-(\d{2})/',$value,$m))return $m[1].'-'.$m[2].'-'.$m[3];
        return null;
    }
    private function address(array $contact):?string {
        $parts=[];foreach(['address1','city','state','postalCode','country'] as $key){$value=self::text($contact[$key]??null,190);if($value!==null)$parts[]=$value;}return $parts?implode(', ',$parts):null;
    }
    /** Agora New App · El alias de la búsqueda puede tardar en reflejar un cambio de nombre en la ficha. */
    public static function nombre(array $contact):string {
        $nombre=trim((self::text($contact['firstName']??null,90)??'').' '.(self::text($contact['lastName']??null,90)??''));
        return $nombre!==''?$nombre:(self::text($contact['name']??null,190)??self::text($contact['fullName']??null,190)??self::text($contact['contactName']??null,190)??'');
    }
    private static function text(mixed $value,int $max):?string {
        if(!is_scalar($value))return null;$value=trim((string)$value);return $value!==''&&mb_strlen($value)<=$max?$value:null;
    }
}
