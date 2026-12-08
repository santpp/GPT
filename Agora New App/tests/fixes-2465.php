<?php
/* © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt. */
declare(strict_types=1);

use Agora\Controllers\Contracts;

require dirname(__DIR__).'/servidor/bootstrap.php';

function comprobar(bool $condicion,string $mensaje):void{
 if(!$condicion)throw new RuntimeException($mensaje);
}

function textoPdf(string $pdf):string{
 $archivo=tempnam(sys_get_temp_dir(),'asocim-pdf-');
 try{
  file_put_contents($archivo,$pdf);
  $lineas=[];
  exec('pdftotext -layout '.escapeshellarg($archivo).' -',$lineas,$estado);
  comprobar($estado===0,'No se pudo leer el PDF.');
  return implode("\n",$lineas);
 }finally{unlink($archivo);}
}

$nota="ALUMNA: TITULAR DE PRUEBA\nPROGRAMA: INGLÉS\nPAGO: 75 USD\nINSCRIPCIÓN EXONERADA\nCONVENIO MATUTINO";
$d=[
 'uid'=>'convenio-prueba','contractVersion'=>1,'formato'=>'asocim','estado'=>'BORRADOR',
 'cliente'=>['nombre'=>'Titular de Prueba','cedula'=>'V-10000000','correo'=>'titular@example.test'],
 'calculo'=>Contracts::calculate(['cuota'=>'100','meses'=>3,'anio'=>2027,'mes'=>1,'cuotas_por_mes'=>1]),
 'observaciones'=>$nota,
];
$borrador=Contracts::pdf($d);
$texto=textoPdf($borrador);
comprobar(preg_match('/OBSERVACIONES[^\n]*\n(?:[^\n]*\n)?[^\n]*ALUMNA: TITULAR DE PRUEBA[^\n]*\n[^\n]*PROGRAMA: INGLÉS/u',$texto)===1,'La nota conserva sus líneas.');
comprobar(strpos($texto,'OBSERVACIONES')<strpos($texto,'CIERRE Y FIRMAS'),'La nota aparece antes del cierre.');
comprobar(!str_contains(textoPdf(Contracts::pdf(array_replace($d,['observaciones'=>'']))),'OBSERVACIONES'),'La nota vacía no pinta un cuadro.');
$enviado=array_replace($d,['estado'=>'ENVIADO','envio'=>['fecha'=>'2026-12-08','staff'=>'Asesor de Prueba']]);
$anterior=Contracts::huella($enviado);
comprobar($anterior===Contracts::huella(array_diff_key($enviado,['observaciones'=>1])),'La huella de un envío previo sigue siendo válida.');
comprobar(!str_contains(textoPdf(Contracts::pdf($enviado)),'OBSERVACIONES'),'El PDF previo al cambio conserva su contenido.');
$enviado['observacionesEnPdf']=true;
$huella=Contracts::huella($enviado);
comprobar($huella!==$anterior&&$huella!==Contracts::huella(array_replace($enviado,['observaciones'=>'Otra nota'])),'La huella protege la nota nueva.');
$enviado['estado']='FIRMADO';
$enviado['signature']=['name'=>'Titular de Prueba','at'=>'2026-12-08T17:00:00Z','documentHash'=>$huella];
$firmado=textoPdf(Contracts::pdf($enviado,true,'',null,'ASOCIM'));
comprobar(str_contains($firmado,'INSCRIPCIÓN EXONERADA')&&str_contains($firmado,'Certificado de firma electrónica'),'La copia firmada conserva las observaciones y el certificado.');
comprobar(Contracts::huella($enviado)===$huella,'Firmar no cambia la huella.');
$larga=textoPdf(Contracts::pdf(array_replace($d,['observaciones'=>str_repeat('W',499).'X'])));
preg_match_all('/W{2,}X?/',$larga,$fragmentos);
comprobar(implode('',$fragmentos[0])===str_repeat('W',499).'X','La nota larga se ajusta al ancho sin perder texto.');
if(isset($argv[1]))file_put_contents($argv[1],$borrador);
echo "PASS ASOCIM: observaciones, saltos, ajuste, PDF firmado y compatibilidad con enlaces anteriores.\n";
