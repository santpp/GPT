<?php
/* © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt. */
// Solo desarrollo local: imita las reglas del .htaccess con el servidor de PHP.
// php -S 127.0.0.1:8090 -t "Agora New App/public_html" "Agora New App/dev-router.php"
$path=parse_url($_SERVER['REQUEST_URI'],PHP_URL_PATH);
$root=__DIR__.'/public_html';
if(preg_match('~^/api(/|$)~',$path)){chdir($root.'/api');require $root.'/api/index.php';return true;}
if($path==='/assets/vendor/opus-recorder/encoder-8.0.5.min.js'){
 header('Content-Type: application/javascript');
 header("Content-Security-Policy: default-src 'none'; script-src 'wasm-unsafe-eval'");
 readfile($root.$path);return true;
}
if($path!=='/'&&is_file($root.$path))return false;
if(preg_match('~^/(gastos|inversion|caja|cuentas-por-pagar|matriz|rentabilidad|inversionistas|utilidades|comisiones|pausas|plan-de-accion|centro|modulos|inicio|comercial|bandeja|contactos|oportunidades|tareas|equipo|publicidad|ventas|facturacion|cobros|facturas|libro-ventas|datos-fiscales|tasas|costos|catalogo|tendencias|calidad|configuracion|contratos|con-convenio|registro|auditoria|usuarios|ajustes|ayuda|comunicacion|buzon|aprobaciones|agenda|agencia|perfil|tablero|personas|conexiones|consumos|entrar|conversations|migracion|productos|personalizar|redes)(/.*)?$~',$path)||$path==='/'){if(preg_match('/^Header always set Content-Security-Policy "([^"]+)"/m',(string)@file_get_contents($root.'/.htaccess'),$c))header('Content-Security-Policy: '.str_replace('; upgrade-insecure-requests','',$c[1]));readfile($root.'/index.html');return true;}
http_response_code(404);
