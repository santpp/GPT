<?php
/* © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt. */
declare(strict_types=1);
require_once __DIR__.'/MessageHistory.php';

final class WhatsappAudio {
    private const MAX_UPLOAD_BYTES=512_000;

    public function __construct(private readonly GhlGateway $gateway) {}

    public static function validate(array $upload):array {
        $path=$upload['tmp_name']??null;
        if(($upload['error']??null)!==UPLOAD_ERR_OK||!is_string($path)||!is_uploaded_file($path))
            throw new SendProblem('invalid_audio',422,'No se recibió la grabación. Vuelve a grabarla.');
        $size=filesize($path);
        if(!$size||$size>1500000)throw new SendProblem('invalid_audio',422,'El audio debe pesar menos de 1,5 MB.');
        $header=file_get_contents($path,false,null,0,4096);
        $mime=(new finfo(FILEINFO_MIME_TYPE))->file($path);
        $format=match(true) {
            $mime==='audio/ogg'&&str_starts_with($header,'OggS')&&str_contains($header,'OpusHead')=>'ogg',
            in_array($mime,['audio/mp4','audio/x-m4a','video/mp4'],true)&&substr($header,4,4)==='ftyp'=>'m4a',
            in_array($mime,['audio/webm','video/webm'],true)&&str_starts_with($header,"\x1A\x45\xDF\xA3")=>'webm',
            default=>null,
        };
        if($format===null)throw new SendProblem('invalid_audio',422,'El formato de la grabación no es compatible.');
        $opus=$format==='ogg'?strpos($header,'OpusHead'):false;
        $mono=$opus!==false&&substr($header,$opus+9,1)==="\x01";
        return ['path'=>$path,'format'=>$format,'mono'=>$mono,'hash'=>hash_file('sha256',$path)];
    }

    public function upload(array $connection,string $conversation,string $contact,array $audio):array {
        $temporary=null;
        try {
            $expiry=$this->replyUntil($connection,$conversation);
            $path=$audio['path'];$format=$audio['format'];
            if(!$audio['mono']||filesize($path)>self::MAX_UPLOAD_BYTES) {
                $temporary=$this->toOgg($path,$format);
                $path=$temporary;
            }
            $size=filesize($path);
            if(!$size||$size>self::MAX_UPLOAD_BYTES)
                throw new SendProblem('audio_too_large',422,'La grabación supera los 512 KB después de comprimirla. Graba un mensaje más corto.');
            $name='Mensaje de Voz del Ejecutivo.ogg';
            $file=new CURLFile($path,'audio/ogg',$name);
            $location=$connection['location_id'];
            $response=$this->gateway->execute($connection,fn(GhlClient $client)=>$client->uploadConversationAttachment($location,$conversation,$contact,$file),false,true,true);
            $files=$response['uploadedFiles']??[];
            $entry=is_array($files)?reset($files):null;
            $url=is_string($entry)?$entry:(is_array($entry)?($entry['url']??null):null);
            if(!is_string($url)||strlen($url)>2048||!filter_var($url,FILTER_VALIDATE_URL)||parse_url($url,PHP_URL_SCHEME)!=='https')
                throw new SendProblem('audio_upload_failed',502,'La cuenta no devolvió el archivo de audio. Puedes reintentar.');
            if($expiry<=time())throw self::closed();
            return ['url'=>$url,'name'=>$name,'type'=>'audio'];
        }catch(GhlCooldown|SendProblem $e){throw $e;}
        catch(GhlApiException $e){
            if($e->status===429)throw new GhlCooldown(max(30,$e->retryAfter));
            throw new SendProblem('audio_upload_failed',422,'No se pudo preparar el audio en la cuenta. Reintenta o avisa a tu administrador si persiste.');
        }catch(Throwable $e){
            throw new SendProblem('audio_upload_failed',502,'No se pudo preparar el audio. Puedes reintentar.');
        }finally{if($temporary!==null)unlink($temporary);}
    }

    private function replyUntil(array $connection,string $conversation):int {
        $cursor=null;$cutoff=time()-86400;
        for($pageNumber=0;$pageNumber<5;$pageNumber++) {
            $data=$this->gateway->execute($connection,fn(GhlClient $client)=>$client->conversationMessages($conversation,$cursor),true,false,true);
            $page=MessageHistory::page($data,$conversation,$connection['location_id'],$cursor);
            foreach($page['items'] as $message) {
                $stamp=strtotime((string)($message['dateAdded']??''));
                if($stamp<=$cutoff||$stamp>time())continue;
                if(($message['direction']??null)==='inbound'&&in_array($message['messageType']??$message['type']??null,['TYPE_WHATSAPP','WhatsApp'],true))
                    return $stamp+86400;
            }
            if(!$page['hasMore'])break;
            $cursor=$page['lastMessageId'];
        }
        throw self::closed();
    }

    private static function closed():SendProblem {
        return new SendProblem('audio_window_closed',422,'Para enviar audio, el contacto debe haberte escrito por WhatsApp en las últimas 24 horas.');
    }

    private function toOgg(string $path,string $format):string {
        if(!function_exists('proc_open')||!is_executable('/usr/bin/ffmpeg'))
            throw new SendProblem('audio_format_unavailable',422,'Este servidor aún no puede procesar el formato de tu navegador. Avisa a tu administrador.');
        $output=tempnam(sys_get_temp_dir(),'ag-audio-');
        if($output===false)throw new RuntimeException('Audio temporary file unavailable');
        $demuxer=['webm'=>'matroska','m4a'=>'mov','ogg'=>'ogg'][$format];
        try {
            // FFmpeg se detiene por encima del límite de envío. La validación posterior descarta cualquier archivo que alcance ese tope.
            $process=proc_open(['/usr/bin/ffmpeg','-nostdin','-loglevel','error','-y','-protocol_whitelist','file','-f',$demuxer,'-i',$path,
                '-map','0:a:0','-vn','-sn','-dn','-map_metadata','-1','-ac','1','-c:a','libopus','-application','voip','-b:a','32k','-vbr','off',
                '-fs',(string)(self::MAX_UPLOAD_BYTES+1024),'-f','ogg',$output],
                [0=>['file','/dev/null','r'],1=>['file','/dev/null','w'],2=>['file','/dev/null','w']],$pipes);
            if(is_resource($process)&&proc_close($process)===0&&filesize($output)>0)return $output;
            throw new SendProblem('invalid_audio',422,'No se pudo leer la grabación. Vuelve a grabarla.');
        }catch(Throwable $e){
            unlink($output);
            throw $e;
        }
    }
}
