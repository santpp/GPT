<?php
/* © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt. */
// Agora New App · configuración. Cópialo como config.php (paso 6 de INSTALAR-CYBERPANEL.md). Nunca lo subas a un repositorio.
return [
 'env' => 'production',
 'app_url' => 'https://tu-dominio.com',            // exactamente como se entra (con o sin www)
 // 'dominios' => ['https://nueva.agoradigital.app'], // 2.32.0 · opcional: otras direcciones que abren este mismo Ágora (ver INSTALAR-CYBERPANEL.md)
 // 'cuenta_correo_dominio' => 'sin-correo.agoradigital.app', // 2.44.0 · opcional: dominio SIN buzón para crear personas en la cuenta sin su correo de bienvenida
 // Genera cada clave con: /usr/local/lsws/lsphp83/bin/php -r 'echo bin2hex(random_bytes(32)), PHP_EOL;'
 'app_key' => 'REEMPLAZAR_POR_64_CARACTERES_HEXADECIMALES',
 'vault_key' => 'REEMPLAZAR_POR_OTROS_64_CARACTERES_HEXADECIMALES', // cifra los tokens de las cuentas. No la cambies después.
 'db' => ['host'=>'localhost','port'=>3306,'name'=>'u123_agora','user'=>'u123_agora','password'=>'CAMBIAR','persistent'=>true],
 'session_seconds'=>28800,     // sesión normal: 8 horas
 'remember_seconds'=>2592000,  // «Recuérdame en este equipo»: 30 días (sesión y equipo de confianza; 7 o 14 días se toman como 30)
 'lentas_ms'=>1500,  // 2.50.13 · Anota en storage/logs/lentas.log las peticiones que pasen de estos milisegundos (0 = apagado).
 'google_client_id'=>'',  // 2.47.0 · «Continuar con Google»: ID de cliente OAuth (tipo «Aplicación web») de Google Cloud. Vacío = botón oculto. Ver INSTALAR-CYBERPANEL.md
 'cookie_secure'=>true,
 'page_size'=>100,
 // Las conexiones con las cuentas se escriben en la app (Agencia → Editar datos) y se guardan cifradas.
 // Esto queda solo como respaldo para instalaciones antiguas: tenant ID => ['token'=>'...','location_id'=>'...']
 'ghl'=>['tenants'=>[]],
 // Firma por enlace: habilitar solamente después de aprobar el texto del convenio.
 'signing_enabled'=>false,
];
