<?php
/* © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt. */
declare(strict_types=1);
require_once __DIR__.'/GhlClient.php';
require_once __DIR__.'/TokenVault.php';
final class GhlCooldown extends RuntimeException {
    public function __construct(public readonly int $retryAfter) {parent::__construct('API cooldown');}
}
final class GhlGateway {
    // A safety cap against a runaway loop, not the account's quota: the published
    // limit is 200,000 a day per sub-account, and the response headers are obeyed
    // well before this. The check every 10 seconds alone is about 8,640 a day, so
    // the old cap of 5,000 stopped every read by mid-morning in New York.
    public const DAILY_BUDGET=50000;
    // The published OAuth burst limit is 100 requests per 10 seconds per resource.
    // A fifth of that leaves room for anything else using the same credential,
    // while letting one screen make its handful of reads without waiting.
    private const BURST=20;
    private const WINDOW=10;
    private const LOCK_WAIT=6;
    public function __construct(private readonly ?Closure $factory=null) {}
    /** Agora New App 2.7.1 · $soft: una lectura opcional (redes) que la cuenta rechaza con 4xx no pausa la subcuenta ni cuenta como fallo. */
    public function execute(array $connection,Closure $operation,bool $disableOnForbidden=true,bool $soft=false,bool $urgente=false):array {
        $id=(int)$connection['id'];$key='agora-api:'.$id;
        // Screens read several things at once; waiting our turn beats refusing.
        // Agora New App 2.46.2: lo urgente (enviar un mensaje, marcar leído) no hace fila detrás de las lecturas de todo el equipo.
        if(!$urgente&&(int)query('SELECT GET_LOCK(?,?)',[$key,self::LOCK_WAIT])->fetchColumn()!==1)throw new GhlCooldown(2);
        try {
            $fresh=query('SELECT * FROM ghl_connections WHERE id=? AND tenant_id=?',[$id,$connection['tenant_id']])->fetch();
            if(!$fresh || !hash_equals($fresh['token_ciphertext'],$connection['token_ciphertext']))throw new GhlCooldown(2);
            query('INSERT IGNORE INTO ghl_sync_state(connection_id) VALUES(?)',[$id]);
            $state=query('SELECT * FROM ghl_sync_state WHERE connection_id=?',[$id])->fetch();$now=time();$day=gmdate('Y-m-d');
            // Agora New App 2.46.55: lo urgente (enviar, marcar leído) solo espera si la cuenta de verdad pidió esperar (429), no por nuestras pausas tras un fallo de lectura ni por el tope de ráfaga.
            if((int)$state['request_not_before']>$now&&(!$urgente||($state['last_error']??'')==='rate_limited'))throw new GhlCooldown((int)$state['request_not_before']-$now);
            $used=$state['budget_day']===$day?(int)$state['requests_today']:0;
            if($used>=self::DAILY_BUDGET)throw new GhlCooldown(strtotime('tomorrow UTC')-$now);
            $windowStart=(int)($state['rate_window_start']??0);$windowCount=(int)($state['rate_window_count']??0);
            if($now-$windowStart>=self::WINDOW){$windowStart=$now;$windowCount=0;}
            if(!$urgente&&$windowCount>=self::BURST)throw new GhlCooldown(max(1,$windowStart+self::WINDOW-$now));
            query('UPDATE ghl_sync_state SET budget_day=?,requests_today=?,rate_window_start=?,rate_window_count=? WHERE connection_id=?',[$day,$used+1,$windowStart,$windowCount+1,$id]);
            $client=$this->factory ? ($this->factory)($connection) : new GhlClient(TokenVault::fromEnvironment()->open($connection['token_ciphertext'],(int)$connection['tenant_id'],$connection['location_id']));
            try {
                $result=$operation($client);
                $quota=$this->quota($client);$pause=$this->quotaPause($quota,$now);
                query('UPDATE ghl_sync_state SET last_http_status=?,quota=?,request_not_before=GREATEST(request_not_before,?),last_error=NULL,failures=0 WHERE connection_id=?',[$client->status,json_encode($quota,JSON_THROW_ON_ERROR),$pause,$id]);
                return $result;
            } catch(Throwable $error) {
                $status=$error instanceof GhlApiException?$error->status:$client->status;
                // Agora New App · Las reglas del embudo rechazan esta acción sin que la conexión haya fallado.
                if($status===400&&$error instanceof GhlApiException&&in_array($error->reasonCode,['OPPORTUNITY_NO_DUPLICATE','OPPORTUNITY_NO_OWNER_PERMISSION'],true)) {
                    $quota=$this->quota($client);
                    query('UPDATE ghl_sync_state SET last_http_status=?,quota=?,request_not_before=GREATEST(request_not_before,?) WHERE connection_id=?',
                        [$status,json_encode($quota,JSON_THROW_ON_ERROR),$this->quotaPause($quota,$now),$id]);
                    throw $error;
                }
                if($soft&&$status>=400&&$status<500&&$status!==429){query('UPDATE ghl_sync_state SET last_http_status=? WHERE connection_id=?',[$status,$id]);throw $error;}
                $wait=$error instanceof GhlApiException && $status===429 ? max(30,$error->retryAfter) : min(3600,15*(2**min(8,(int)$state['failures'])));
                $quota=$this->quota($client);$pause=max($now+$wait,$this->quotaPause($quota,$now));
                $code=in_array($status,[401,403],true)?'authentication_or_scope':($status===429?'rate_limited':'upstream_error');
                query('UPDATE ghl_sync_state SET request_not_before=?,last_http_status=?,last_error=?,quota=?,failures=failures+1,enabled=IF(?,FALSE,enabled) WHERE connection_id=?',[$pause,$status,$code,json_encode($quota,JSON_THROW_ON_ERROR),(int)($status===401||($status===403&&$disableOnForbidden)),$id]);
                throw $error;
            }
        } finally {if(!$urgente)query('SELECT RELEASE_LOCK(?)',[$key]);}
    }
    private function quota(GhlClient $client):array {
        $out=[];
        foreach(['x-ratelimit-limit-daily','x-ratelimit-daily-remaining','x-ratelimit-interval-milliseconds','x-ratelimit-max','x-ratelimit-remaining'] as $name) {
            $v=$client->headers[$name]??null;if(is_scalar($v)&&ctype_digit((string)$v))$out[$name]=(int)$v;
        }
        return $out;
    }
    private function quotaPause(array $quota,int $now):int {
        if(($quota['x-ratelimit-daily-remaining']??1)===0)return strtotime('tomorrow UTC');
        if(($quota['x-ratelimit-remaining']??1)===0)return $now+max(1,(int)ceil(($quota['x-ratelimit-interval-milliseconds']??10000)/1000));
        return $now;
    }
}
