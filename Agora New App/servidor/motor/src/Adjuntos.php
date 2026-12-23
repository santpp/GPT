<?php
/* © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt. */
declare(strict_types=1);
require_once __DIR__.'/GhlGateway.php';
require_once __DIR__.'/MessageSender.php';
/**
 * Agora New App 2.50.11 · Fotos, videos y archivos que se envían desde el chat.
 *
 * El navegador manda el archivo por trozos (así no depende de los topes de PHP del servidor) y al terminar pide prepararlo:
 * se comprueba su contenido, se ajusta el video si hace falta y se sube a la cuenta. La dirección que devuelve la cuenta queda
 * en `message_uploads`; para enviar, el navegador solo dice el identificador. Nadie puede mandar una dirección escrita a mano.
 */
final class Adjuntos {
    private const MB=1048576;
    public const TROZO=1600000;
    public const POR_ENVIO=10;
    /** Lo que una persona puede tener a medio subir en una subcuenta. */
    private const SIN_ENVIAR=400*self::MB;
    /** Hasta aquí, subida directa a la cuenta. Más grande, en dos pasos (solo WhatsApp). */
    private const DIRECTA=5*self::MB;
    private const WORD='application/vnd.openxmlformats-officedocument.wordprocessingml.document';
    /** extensión => [clase, tipo con el que se envía, tipos reales que puede traer] */
    private const TIPOS=[
        'jpg'=>['foto','image/jpeg',['image/jpeg']],'jpeg'=>['foto','image/jpeg',['image/jpeg']],'png'=>['foto','image/png',['image/png']],
        'mp4'=>['video','video/mp4',['video/mp4','application/mp4','video/x-m4v','video/quicktime']],
        'mov'=>['video','video/mp4',['video/quicktime','video/mp4']],'m4v'=>['video','video/mp4',['video/mp4','video/x-m4v']],
        'pdf'=>['archivo','application/pdf',['application/pdf']],
        'doc'=>['archivo','application/msword',['application/msword','application/vnd.ms-office','application/x-ole-storage','application/CDFV2']],
        'docx'=>['archivo',self::WORD,[self::WORD,'application/zip','application/octet-stream']],
        'txt'=>['archivo','text/plain',['text/plain']],
        'mp3'=>['audio','audio/mpeg',['audio/mpeg','audio/mp3']],'wav'=>['audio','audio/wav',['audio/wav','audio/x-wav','audio/wave']],
        'zip'=>['archivo','application/zip',['application/zip','application/x-zip-compressed']],
        'rar'=>['archivo','application/vnd.rar',['application/x-rar','application/vnd.rar','application/x-rar-compressed']],
    ];
    public const SIRVEN='Sirven fotos, videos, PDF, Word, texto, audio (MP3 o WAV) y comprimidos (ZIP o RAR).';

    public function __construct(private readonly GhlGateway $gateway=new GhlGateway()){}

    /** Atiende workspace/adjunto: un trozo, «preparar» o borrar. */
    public function atender(array $connection,array $conversation,string $method,array $datos,?array $archivo,int $usuario):array {
        $id=$datos['id']??null;
        if(!is_string($id)||!preg_match('/^[a-f0-9]{32}$/D',$id))throw new SendProblem('invalid_attachments',422,'No se reconoció el archivo. Vuelve a elegirlo.');
        $con=(int)$connection['id'];$fila=$this->fila($con,$id);
        if($fila&&($fila['conversation_id']!==$conversation['id']||(int)$fila['user_id']!==$usuario))throw new SendProblem('invalid_attachments',404,'Ese archivo ya no está disponible. Vuelve a elegirlo.');
        if($method==='DELETE'){if($fila&&!$fila['sent'])$this->borrar($con,$id);return ['ok'=>true];}
        if(($datos['preparar']??'')==='1'){
            if(!$fila)throw new SendProblem('invalid_attachments',404,'Ese archivo ya no está disponible. Vuelve a elegirlo.');
            return $this->preparar($connection,$conversation,$fila);
        }
        return $this->trozo($con,$conversation['id'],$id,$fila,$datos,$archivo,$usuario);
    }

    private function trozo(int $con,string $conversacion,string $id,?array $fila,array $d,?array $archivo,int $usuario):array {
        $desde=filter_var($d['desde']??null,FILTER_VALIDATE_INT);$total=filter_var($d['total']??null,FILTER_VALIDATE_INT);
        $ruta=$archivo['tmp_name']??null;
        if($desde===false||$total===false||$desde<0||$total<1||($archivo['error']??null)!==UPLOAD_ERR_OK||!is_string($ruta)||!is_uploaded_file($ruta))
            throw new SendProblem('upload_failed',422,'El archivo no llegó completo. Vuelve a intentarlo.');
        $pesa=(int)filesize($ruta);
        if($pesa<1||$pesa>self::TROZO||$desde+$pesa>$total)throw new SendProblem('upload_failed',422,'El archivo no llegó completo. Vuelve a intentarlo.');
        if(!$fila) {
            if($desde!==0)throw new SendProblem('invalid_attachments',404,'Ese archivo ya no está disponible. Vuelve a elegirlo.');
            $nombre=self::nombre((string)($d['nombre']??''));$canal=(string)($d['canal']??'');
            [$clase]=self::tipo($nombre);self::cabe($clase,$total,$canal,false);
            $this->limpiar();
            $medio=(int)query('SELECT COALESCE(SUM(total),0) FROM message_uploads WHERE connection_id=? AND user_id=? AND url IS NULL',[$con,$usuario])->fetchColumn();
            if($medio+$total>self::SIN_ENVIAR)throw new SendProblem('file_too_large',413,'Hay muchos archivos a medio enviar. Espera a que terminen.');
            query('INSERT INTO message_uploads(connection_id,id,conversation_id,user_id,name,kind,channel,total) VALUES(?,?,?,?,?,?,?,?)',[$con,$id,$conversacion,$usuario,$nombre,$clase,$canal,$total]);
            $fila=['received'=>0,'total'=>$total];
        }
        if((int)$fila['total']!==$total)throw new SendProblem('invalid_attachments',409,'El archivo cambió mientras se enviaba. Vuelve a elegirlo.');
        // Un trozo repetido (la respuesta anterior se perdió por la red) no se escribe otra vez: se dice por dónde seguir.
        if($desde!==(int)$fila['received'])return ['recibido'=>(int)$fila['received']];
        $destino=$this->ruta($con,$id);
        $f=fopen($destino,'c+b');$o=fopen($ruta,'rb');
        if(!$f||!$o)throw new SendProblem('upload_failed',503,'El servidor no pudo guardar el archivo. Avisa a tu administrador.');
        try {
            if(!flock($f,LOCK_EX|LOCK_NB))throw new SendProblem('send_busy',409,'Ese archivo ya se está enviando.',2);
            fseek($f,$desde);$escrito=stream_copy_to_stream($o,$f);fflush($f);
            if($escrito!==$pesa)throw new SendProblem('upload_failed',503,'El servidor se quedó sin espacio para el archivo. Avisa a tu administrador.');
        } finally {fclose($f);fclose($o);}
        query('UPDATE message_uploads SET received=? WHERE connection_id=? AND id=? AND received=?',[$desde+$pesa,$con,$id,$desde]);
        return ['recibido'=>$desde+$pesa];
    }

    /** Comprueba el archivo completo y lo sube a la cuenta. Se puede repetir: si ya subió, responde lo mismo. */
    private function preparar(array $connection,array $conversation,array $fila):array {
        $con=(int)$connection['id'];$id=$fila['id'];
        if($fila['url']!==null)return self::listo($fila);
        if((int)$fila['received']!==(int)$fila['total'])return ['recibido'=>(int)$fila['received']];
        $contacto=$conversation['contactId']??null;
        if(!is_string($contacto)||!preg_match('/^[A-Za-z0-9_-]{1,80}$/D',$contacto)||($conversation['locationId']??null)!==$connection['location_id'])throw new SendProblem('invalid_contact',422,'Actualiza la conversación antes de enviar.');
        $llave='agora-adjunto:'.$con.':'.$id;
        if((int)query('SELECT GET_LOCK(?,0)',[$llave])->fetchColumn()!==1)throw new SendProblem('send_busy',409,'Ese archivo ya se está enviando.',2);
        $ruta=$this->ruta($con,$id);$arreglado=null;
        try {
            if(($listo=$this->fila($con,$id))&&$listo['url']!==null)return self::listo($listo);
            if(!is_file($ruta)||filesize($ruta)!==(int)$fila['total'])throw new SendProblem('upload_failed',422,'El archivo no llegó completo. Vuelve a elegirlo.');
            [$clase,$mime,$valen,$ext]=self::tipo($fila['name']);
            $real=(new finfo(FILEINFO_MIME_TYPE))->file($ruta)?:'';$ini=(string)file_get_contents($ruta,false,null,0,65536);
            // Un .txt puede parecer otra cosa según sus palabras: vale si es texto de verdad.
            $bien=$ext==='txt'?!str_contains($ini,"\0"):in_array($real,$valen,true)&&($ext!=='docx'||str_starts_with($ini,"PK\x03\x04"));
            if(!$bien)throw new SendProblem('file_mismatch',422,'El archivo está dañado o su contenido no corresponde a su nombre. Guárdalo de nuevo y vuelve a intentarlo.');
            $nombre=$fila['name'];$pesa=(int)$fila['total'];
            if($clase==='video') {
                $arreglado=$this->video($ruta,$ext,$fila['channel']==='WhatsApp'?16*self::MB:5*self::MB);
                if($arreglado!==null){$ruta=$arreglado;$pesa=(int)filesize($ruta);}
                $nombre=preg_replace('/\.[^.]+$/','',$nombre).'.mp4';
            }
            self::cabe($clase,$pesa,$fila['channel'],true);
            $url=$this->subir($connection,$conversation['id'],$contacto,$ruta,$nombre,$mime,$pesa);
            query('UPDATE message_uploads SET url=?,url_hash=?,name=?,total=? WHERE connection_id=? AND id=?',[$url,hash('sha256',$url),$nombre,$pesa,$con,$id]);
            @unlink($this->ruta($con,$id));
            return self::listo(['id'=>$id,'url'=>$url,'name'=>$nombre,'kind'=>$clase,'total'=>$pesa]);
        } catch(GhlCooldown $e) {
            throw new SendProblem('send_paused',429,'El archivo sigue aquí. Vuelve a intentarlo en un momento.',$e->retryAfter);
        } catch(GhlApiException $e) {
            if($e->status===413)throw new SendProblem('file_too_large',413,'La cuenta no aceptó el archivo por su tamaño.');
            if(in_array($e->status,[401,403],true))throw new SendProblem('upload_forbidden',424,'La cuenta no permite enviar archivos todavía. Avisa a tu administrador.');
            if($e->status===429)throw new SendProblem('send_paused',429,'El archivo sigue aquí. Vuelve a intentarlo en un momento.',max(2,$e->retryAfter));
            throw new SendProblem('upload_failed',424,'La cuenta no aceptó el archivo. Vuelve a intentarlo.');
        } finally {
            if($arreglado!==null)@unlink($arreglado);
            query('SELECT RELEASE_LOCK(?)',[$llave]);
        }
    }

    private function subir(array $connection,string $conversacion,string $contacto,string $ruta,string $nombre,string $mime,int $pesa):string {
        $loc=$connection['location_id'];
        @set_time_limit(300);
        if($pesa<=self::DIRECTA) {
            $file=new CURLFile($ruta,$mime,$nombre);
            $r=$this->gateway->execute($connection,fn(GhlClient $c)=>$c->uploadConversationAttachment($loc,$conversacion,$contacto,$file),false,true,true);
        } else {
            $ini=$this->gateway->execute($connection,fn(GhlClient $c)=>$c->iniciarSubida(['locationId'=>$loc,'conversationId'=>$conversacion,'filename'=>$nombre,'contentType'=>$mime,'fileSize'=>$pesa,'channel'=>'WHATSAPP']),false,true,true);
            foreach(['uploadUrl','uploadId','filePath'] as $k)if(!is_string($ini[$k]??null)||$ini[$k]==='')throw new SendProblem('upload_failed',502,'La cuenta no pudo recibir el archivo. Vuelve a intentarlo.');
            if(!GhlClient::subirFirmado($ini['uploadUrl'],$mime,$ruta,$pesa))throw new SendProblem('upload_failed',502,'El archivo no terminó de subir a la cuenta. Vuelve a intentarlo.');
            $r=$this->gateway->execute($connection,fn(GhlClient $c)=>$c->terminarSubida(['uploadId'=>$ini['uploadId'],'filePath'=>$ini['filePath'],'locationId'=>$loc,'conversationId'=>$conversacion,'filename'=>$nombre]),false,true,true);
        }
        $files=$r['uploadedFiles']??null;$e=is_array($files)?($files[$nombre]??reset($files)):null;
        $url=is_array($e)?($e['url']??null):$e;
        if(!is_string($url)||strlen($url)>2000||!filter_var(str_replace(' ','%20',$url),FILTER_VALIDATE_URL)||parse_url($url,PHP_URL_SCHEME)!=='https')
            throw new SendProblem('upload_failed',502,'La cuenta no confirmó el archivo. Vuelve a intentarlo.');
        return $url;
    }

    /**
     * WhatsApp solo muestra MP4 con video H.264. Lo que ya cumple y cabe se deja igual (null). Lo demás (los .mov del iPhone, los que
     * pesan de más) se convierte con el mismo programa que las notas de voz.
     */
    private function video(string $ruta,string $ext,int $tope):?string {
        $hay=function_exists('proc_open')&&is_executable('/usr/bin/ffmpeg')&&is_executable('/usr/bin/ffprobe');
        $pesa=(int)filesize($ruta);
        if(!$hay) {
            if($ext==='mp4'&&$pesa<=$tope)return null;
            throw new SendProblem('file_type',422,$ext==='mp4'?'El video pesa demasiado. Recórtalo y vuelve a intentarlo.':'Este video tiene un formato que no se puede enviar. Guárdalo como MP4.');
        }
        $info=json_decode($this->corre(['/usr/bin/ffprobe','-v','error','-protocol_whitelist','file','-show_entries','stream=codec_type,codec_name,pix_fmt:format=duration,format_name','-of','json',$ruta],20)??'',true)?:[];
        $v=$a=null;foreach($info['streams']??[] as $s){if(($s['codec_type']??'')==='video')$v??=$s;if(($s['codec_type']??'')==='audio')$a??=$s;}
        $dura=(float)($info['format']['duration']??0);
        if(!$v||$dura<=0)throw new SendProblem('file_mismatch',422,'No se pudo leer el video. Guárdalo de nuevo y vuelve a intentarlo.');
        $compatible=($v['codec_name']??'')==='h264'&&($v['pix_fmt']??'')==='yuv420p'&&(!$a||($a['codec_name']??'')==='aac');
        if($compatible&&$ext==='mp4'&&$pesa<=$tope)return null;
        $sale=$this->temporal();
        $base=['/usr/bin/ffmpeg','-nostdin','-loglevel','error','-y','-protocol_whitelist','file','-i',$ruta,'-map','0:v:0','-map','0:a:0?','-map_metadata','-1','-movflags','+faststart'];
        try {
            if($compatible&&$pesa<=$tope)$ok=$this->corre([...$base,'-c','copy','-f','mp4',$sale],60);
            else {
                if($dura>300)throw new SendProblem('file_too_large',413,'El video es muy largo. Envía uno de hasta 5 minutos.');
                // Los kbps que caben en el tope, con un margen; nunca más de 2,5 Mbps.
                $kbps=(int)min(2500,($tope*8/1000/$dura)*.88-96);
                if($kbps<250)throw new SendProblem('file_too_large',413,'El video es muy largo para este canal. Recórtalo y vuelve a intentarlo.');
                $ok=$this->corre([...$base,'-vf',"scale='min(1280,iw)':'min(1280,ih)':force_original_aspect_ratio=decrease:force_divisible_by=2,format=yuv420p",'-c:v','libx264','-preset','veryfast',
                    '-b:v',$kbps.'k','-maxrate',$kbps.'k','-bufsize',($kbps*2).'k','-c:a','aac','-b:a','96k','-ac','2','-f','mp4',$sale],240);
            }
            clearstatcache(true,$sale);
            if($ok===null||filesize($sale)<1)throw new SendProblem('file_too_large',413,'No se pudo preparar el video. Envía uno más corto.');
            return $sale;
        } catch(Throwable $e) {@unlink($sale);throw $e;}
    }
    /** Corre un programa con tope de segundos; null si falla. Todo va como lista: nada pasa por una consola. */
    private function corre(array $orden,int $segundos):?string {
        @set_time_limit($segundos+60);
        $p=proc_open($orden,[0=>['file','/dev/null','r'],1=>['pipe','w'],2=>['file','/dev/null','w']],$t);
        if(!is_resource($p))return null;
        stream_set_blocking($t[1],false);$sale='';$fin=microtime(true)+$segundos;$codigo=-1;
        while(true) {
            $sale.=(string)stream_get_contents($t[1]);$e=proc_get_status($p);
            if(!$e['running']){$codigo=$e['exitcode'];break;}
            if(microtime(true)>$fin){proc_terminate($p,9);break;}
            usleep(50000);
        }
        $sale.=(string)stream_get_contents($t[1]);fclose($t[1]);proc_close($p);
        return $codigo===0?$sale:null;
    }

    /** Los archivos de un envío, ya subidos por esta persona en esta conversación. */
    public static function paraEnviar(int $con,string $conversacion,mixed $ids,?int $usuario):array {
        if($ids===null||$ids===[])return [];
        if(!is_array($ids)||!array_is_list($ids)||count($ids)>self::POR_ENVIO)throw new SendProblem('invalid_attachments',422,'Se pueden enviar hasta '.self::POR_ENVIO.' archivos a la vez.');
        $salen=[];
        foreach($ids as $id) {
            $f=is_string($id)&&preg_match('/^[a-f0-9]{32}$/D',$id)?query('SELECT * FROM message_uploads WHERE connection_id=? AND id=? AND conversation_id=? AND url IS NOT NULL',[$con,$id,$conversacion])->fetch():null;
            if(!$f||($usuario!==null&&(int)$f['user_id']!==$usuario))throw new SendProblem('invalid_attachments',422,'Un archivo ya no está disponible. Quítalo y vuelve a elegirlo.');
            $salen[$id]=$f;
        }
        return array_values($salen);
    }
    public static function enviados(int $con,array $filas):void {
        foreach($filas as $f)query('UPDATE message_uploads SET sent=1 WHERE connection_id=? AND id=?',[$con,$f['id']]);
    }
    /** Nombre y peso de los archivos que salieron de Ágora: la cuenta solo guarda su dirección. */
    public static function nombres(int $con,array $mensajes):array {
        $urls=[];
        foreach($mensajes as $m)foreach(is_array($m['attachments']??null)?$m['attachments']:[] as $a){$u=is_string($a)?$a:(is_array($a)?($a['url']??null):null);if(is_string($u))$urls[hash('sha256',$u)]=$u;}
        if(!$urls)return [];
        $sale=[];$claves=array_slice(array_keys($urls),0,300);
        foreach(query('SELECT url_hash,name,total FROM message_uploads WHERE connection_id=? AND url_hash IN ('.implode(',',array_fill(0,count($claves),'?')).')',[$con,...$claves])->fetchAll() as $f)$sale[$urls[$f['url_hash']]]=['name'=>$f['name'],'size'=>(int)$f['total']];
        return $sale;
    }
    public static function listo(array $f):array {return ['listo'=>true,'id'=>$f['id'],'url'=>$f['url'],'name'=>$f['name'],'kind'=>$f['kind'],'size'=>(int)$f['total']];}

    private static function tipo(string $nombre):array {
        $ext=strtolower(pathinfo($nombre,PATHINFO_EXTENSION));
        if(!isset(self::TIPOS[$ext]))throw new SendProblem('file_type',422,(in_array($ext,['xls','xlsx','ppt','pptx','csv'],true)?'Guárdalo como PDF para enviarlo. ':'Ese tipo de archivo no se puede enviar. ').self::SIRVEN);
        return [...self::TIPOS[$ext],$ext];
    }
    /** Topes del canal. Un video de WhatsApp puede llegar hasta 100 MB: antes de salir se ajusta a 16. */
    private static function cabe(string $clase,int $pesa,string $canal,bool $final):void {
        if(!isset(MessageSender::LABELS[$canal]))throw new SendProblem('unsupported_channel',422,'Ese canal no está disponible para este contacto.');
        $wa=$canal==='WhatsApp';
        $mb=$wa?match(true){$clase==='foto'=>5,$clase==='audio'||($clase==='video'&&$final)=>16,default=>100}:($clase==='video'&&!$final?100:5);
        if($pesa>$mb*self::MB)throw new SendProblem('file_too_large',413,'Por '.($canal==='Email'?'correo':MessageSender::LABELS[$canal]).' se envían '.($clase==='foto'?'fotos de ':($clase==='audio'?'audios de ':($clase==='video'?'videos de ':''))).'hasta '.$mb.' MB.');
    }
    private static function nombre(string $n):string {
        $n=preg_replace('/[^\p{L}\p{N}._ ()-]+/u','_',basename(str_replace('\\','/',$n)))??'';
        $n=trim(preg_replace('/\s+/u',' ',$n)??'',' .');$ext=pathinfo($n,PATHINFO_EXTENSION);
        return mb_substr(pathinfo($n,PATHINFO_FILENAME)?:'archivo',0,110).($ext!==''?'.'.mb_substr($ext,0,8):'');
    }
    private function fila(int $con,string $id):?array {return query('SELECT * FROM message_uploads WHERE connection_id=? AND id=?',[$con,$id])->fetch()?:null;}
    private static function carpeta():string {
        $d=dirname(__DIR__,2).'/storage/adjuntos';
        if(!is_dir($d)&&!@mkdir($d,0770,true)&&!is_dir($d))throw new SendProblem('upload_failed',503,'El servidor no pudo guardar el archivo. Avisa a tu administrador.');
        return $d;
    }
    private function ruta(int $con,string $id):string {return self::carpeta().'/'.$con.'-'.$id.'.parte';}
    private function temporal():string {return self::carpeta().'/'.bin2hex(random_bytes(12)).'.parte';}
    private function borrar(int $con,string $id):void {@unlink($this->ruta($con,$id));query('DELETE FROM message_uploads WHERE connection_id=? AND id=? AND sent=0',[$con,$id]);}
    /** Lo que nadie terminó de enviar en un día se borra (fila y archivo). */
    private function limpiar():void {
        query('DELETE FROM message_uploads WHERE sent=0 AND created_at<NOW()-INTERVAL 1 DAY');
        foreach(glob(self::carpeta().'/*.parte')?:[] as $f)if(time()-(int)@filemtime($f)>86400)@unlink($f);
    }
}
