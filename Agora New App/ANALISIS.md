# Agora New App · análisis del ERP 2.1.19

**2.50.15.** El Pipeline de 8 etapas guarda solo lo que la cuenta no tiene (llamada, notas, hitos e historial); valor, estado y responsable se leen siempre del espejo. Los hitos se dan por alcanzados según la etapa: una ganada cuenta como calificada, agendada y asistida.

**2.50.14.** Aprobaciones usa los estilos del Buzón (`.bz-*`) y el servidor recalcula el monto final; el de la pantalla es solo una vista previa.

**2.50.13.** `uso.js` envuelve `fetch` una vez y escucha en captura; no toca los módulos. Lo guardado con éxito deja de contar como pendiente.

**2.50.12.** `google.js` va antes de `gestion.js` en `orden.json`: `agenciaGooglePintar`, `meetPintar(caja, cuenta?)` y `googleTerminar` (al arrancar). `videollamada()` en `agora-modulos.js` pide la sala y nunca envía sola: escribe en `#live-reply`.

**2.50.11.** Archivos del chat. `assets/adjuntos.js` se carga al primer uso: `revisar` (dialog.adj), `crearLote`, `correr`, `descartar`, `loteMarkup`, `avanzar`. `agora-modulos.js` guarda los envíos sin terminar en `ENVIOS` (por conversación) y pinta el chat a la vista por `chatVivo`. Servidor: `servidor/motor/src/Adjuntos.php` y la ruta `workspace/adjunto` (trozos de 1,5 MB, `preparar=1`, DELETE). El navegador manda identificadores, nunca direcciones. Tabla `message_uploads`; temporales en `servidor/storage/adjuntos`.

**2.50.10.** Formularios. `agoraGanar` (paso 1) deja su ventana abierta hasta que `vgAbrir({sigue:true})` la sustituye. `vgFormulario` lleva los pasos 2 a 5 con `[data-paso]`, `[data-siguiente]`, `[data-atras]` y el riel `[data-vg-riel]`. `vfRecibo` dibuja el plan (única, cuotas o mensualidad sin fin). `agoraPerder` usa `[data-motivo]`; `recordatorioDialog` usa `data-rec-atajo="AAAA-MM-DD|HH:MM"` y apaga los atajos ya pasados. `convenioDesdeVenta` comparte la cabecera.

**2.50.9.** Conversaciones. `agora-modulos.js`: lista (`#live-filtros`, carga con `IntersectionObserver` sobre `#live-final`, tres tandas seguidas como máximo y luego botón), burbujas (`agruparFotos`, `COLA_BURBUJA`, `statusMarkup`), `VOZ` (un reproductor), `albumMarkup` (hasta 40 adjuntos por mensaje), `bindVoice` (modos permission, recording, paused, processing, ready; `requestData()` al pausar para escuchar lo que va), menús `data-cv-menu`, ficha por bloques (`fi-*`, «Más datos» de 8 en 8). Mensaje provisional `local-<uuid>` mientras se envía. Estilos en `conversaciones.css`; se quitaron de `agora-new.css` los bloques 2.50.1 y 2.50.6 del chat. Prueba `tests/fixes-25091.py`.

**2.50.7.** Suspensión de subcuentas. `Services/Suspension.php` concentra la regla y sale de `agora_tenants.status`: `de()` (persona no dueña con subcuenta no activa), `permite()` (rutas de acceso, `me`, salir y públicas), `alCambiar()` (cierra sesiones y vistas «Entrar como»; al reactivar mueve las marcas de avisos y pasa la cola a revisión). `public_html/api/index.php` corta antes de permisos, copias y motor. `me` y la entrada llevan `suspendida`; `nucleo-base.js` pinta `pantallaSuspendida()`. `agoraApi` lleva a la entrada ante un 401 de sesión. `Contracts::enlaceEnPausa()` cubre ver, PDF, firmar y copia firmada. `Notificaciones`, `Push`, `worker.php` y `Sweep` omiten las suspendidas. Migración 033: cierra las sesiones de las que ya estaban suspendidas. Una `pendiente` muestra «todavía no está activo» y conserva sus enlaces.

**2.50.6.** Conversaciones igual que la 2.52.7 del colega. `assets/pulido.js` (del colega, limitado a `.live-inbox-layout`) pone `.pf-fijo` y `--pf-alto`; sus reglas ya estaban en `pulido.css`. `agora-modulos.js`: sin `.live-sender-contact`; `quienMarkup` dentro de la burbuja; `.msg-por` dentro de `<time>`; `[data-chat-sender]` pasa a `.live-chat-identity` (abre la ficha con clic, Enter o Espacio); `#live-limit` solo acepta 25, 50 o 100. Estilos: bloque 2.50.6 al final de `agora-new.css`. `bienvenida.js`: `preparar` también con `click`, ignora `pointerdown` táctil, se rearma si `play()` es rechazado; límites de 9 s para arrancar y 18 s en total. Prueba `tests/fixes-2506.py` (simula la regla de sonido del iPhone).

**2.50.5.** Leads y motor de espera. `Notificaciones::leads` corre en cada pasada (`LEADS_CADA` = 10 s); sin responsable espera `ESPERA_SIN` = 20 s; más de `RESUMEN` = 3 para una persona → un aviso `leads:<t>:<uid>:<hora>` y los contactos van a `notif.leads.vistos` (contacto|persona, 25 min); página llena (`total` de la búsqueda > página) → `leads-lote:<t>:<bloque de 10 min>` a ADMIN (o SUPERVISOR). `MotorMobile::contactosNuevos(..., conTotal)`. `api/index.php` (`agoraError`): todo 429 que no sea un freno propio (`Demasiados intentos`, `Espera …`, `Comprobación en curso`) lleva `X-Agora-Espera: 1`. `diagnostico.js` (`conEspera`): repite esas respuestas tras `Retry-After` (≤ 45 s cada una, 120 s en total, respeta `signal`); si se agota, responde el mismo estado con `error` neutro y `espera: true`. Textos «Esperando turno de la cuenta», «respetar la cuota» y «la consulta está en espera» retirados de `agora-modulos.js`, `contratos.js`, `agencia.js` y `nucleo-puente.js`. Pruebas: `tests/fixes-2505.py` (nueva), `fixes-2330.py` y `fixes-24621.py` ajustadas.

**2.50.4.** Avisos y pruebas. `Notificaciones::mensajes` guarda `notif.mensajes.revisado` al terminar la pasada (antes, al empezar); `aRoles` anota en el registro el aviso que no se guarda. Pruebas: `biometria.py` mira solo `.bio-prompt:not(.push-prompt):not(.inst-prompt)`; `whatsapp-audio.py` acepta «En cola del canal» y el micrófono de 44 px. Bloque 2.50.4 al final de `agora-new.css`: `.tb-mid` con `justify-content: safe center`; con `.per` a la vista, sin `.tb-tasa-k` hasta 1360 px y sin `.tb-tasa` hasta 1200 px. Prueba nueva `tests/fixes-2504.py` (mide la barra a 1201, 1280 y 1440 px; quita un momento `agora_notif_conversaciones` para simular el fallo).

**2.50.3.** Inicio y marca del colega (2.49.0–2.52.4). Hojas `inicio-249.css` (portada y estilos de la tasa `.tb-tasa`, `.tasa-pop`), `inicio-2512.css` (`.home-2512`, `.home-mod-h`, `.agency-head-2512`), `marca-2522.css` y `marca-2522.js` (pone `data-marca` y `--module-color`/`--c` por fila y columna en `.mod-tiles`, `.launch-chips`, `.mi-*` y `.mdm-ic`; recalcula al cambiar pantalla, tamaño o tema). `nucleo-barra.js`: `TASA`, `TASA_F`, `tasaFuente`, `tasaDe`, `tasaCargar` (`workspace/fiscal/tasas`, 30 min; sin conexión, `localStorage agora.tasa.ultima`), `tasaChip` en `.tb-mid` (no en Agencia), `tasaPop`, `tasaCalc` (dos sentidos), `localStorage agora.tasa.fuente`. `V.centro` con `.home-249 .home-2512` y `.home-mod-h` (sin contador de módulos; se conserva la tarjeta de Comunicación interna «Próximamente»). `gestion.js`: Agencia con `.agency-head-2512` y sin la cabecera `operations-heading` (se conservan la lupa y los filtros avanzados del teléfono). Bloque 2.50.3 al final de `agora-new.css` (tarjetas del Inicio en el teléfono). Prueba `tests/fixes-2503.py`.

**2.50.2.** Entrada del colega (2.52.x). `public_html/assets/bienvenida.js` + `bienvenida.css` (`window.AgoraEntrada.mostrar('login'|'subcuenta')`; el video `assets/video/agora-horizontal|vertical.mp4` solo tras un toque reciente en «Continuar» o «Ir a subcuenta», con sonido o nada, a 1,5×; tope 11 s; saludo con `window.AgoraNombre()`; con `navigator.webdriver` no hay video salvo `localStorage agora.intro.forzar = 1`), `login-2514.css`, `login-2522.css`. `index.html`: `#ag-entrada.agb` (sin el SVG de 2.18.x). `personas.js`: `ATHENA_CONSEJOS` sin Ctrl K, Aprobaciones, Tasa ni ocho etapas; `athenaSaludo`, `ATHENA_AREAS`, `athenaEscena` v2; `lgPie()` del colega; «Recuérdame (30 días)»; sin la línea de soporte. `Auth::recordarSegundos()` = 30 días (7 y 14 guardados cuentan como 30). Pruebas `tests/fixes-2188.py` (reescrita), `tests/fixes-2502.py`.

**2.50.1.** Bandeja con la vista del colega (2.52.7). `agora-modulos.js`: cabecera `#live-back.con-tx`, `.live-chat-identity`, `#live-call`, `#live-won`/`#live-lost` (`.won-long`/`.won-short`), `#live-recordar.rec-button`, `#live-focus` («Ampliar»/«Reducir»), `#live-contact-toggle`; sin el menú «+» (`.live-chat-more`) ni `#live-tags-shortcut`/`#live-notes-shortcut`. Pie con solo `composer(c)`: `#live-channel-name`, `#live-template-toggle`, `#live-mic`, `#live-send` («Enviar»). Lista: `[data-live-filter="rec"]`, `#live-orden`, `.live-limit-foot #live-limit` (25 de fábrica), `workspace.filtroBandeja` (por defecto `waiting`), vacío `[data-vacio]` con `#live-abrir-antigua`; teléfono sin paginador. CSS: 50 reglas propias retiradas y bloque «2.50.1» al final de `agora-new.css` (cabecera en dos líneas ≤ 600 px, 44 px táctiles). Tutorial `cambiosChat` con clave `bandeja.chat.2.50.1`. Prueba `tests/fixes-2501.py`.

**2.50.0.** Finanzas y operaciones, portado de la 2.52.7 del colega. Pantalla `fuente/app/finanzas.js` (antes de `arranque.js`; grupo `finanzas` después de Facturación; 11 módulos `fin*`). Servidor `Controllers/Finanzas.php` (`workspace/finanzas`, `/config`, `/presupuesto`, `/{id}`, `/{id}/anular`, `/{id}/pagar`, `/{id}/adjuntos`, `/adjuntos/{id}`), tablas `agora_fin` y `agora_fin_adjuntos` (migración 032), adjuntos en `servidor/storage/finanzas/<subcuenta>/`. `Http::cuerpoMax()` sube el límite del cuerpo a 8,5 MB solo en la ruta de adjuntos. Permisos en `Modulos.php`: el dinero lo ven administración y supervisión; Pausas y Plan de acción, también Ventas. Prueba `tests/finanzas.py`.

**2.49.8.** `push/probar` admite un `pruebaId` para un equipo de la persona. El trabajador de servicio devuelve el resultado de `showNotification` al navegador. Si pasan 12 s tras la aceptación sin respuesta, la app informa que falta la confirmación. Los avisos normales conservan su entrega.

**2.49.7.** El sondeo activo identifica sus lecturas con `vivo=1`. `MessageFeed` comparte su caché y el bloqueo por conversación; el resto de lecturas conserva la caché normal.

**2.49.6.** El historial del chat activo se consulta cada 12 s más desfase y respeta las pausas de la cuenta. El pulso de la bandeja usa 10 s. El envío de texto conserva su identificador de reintento y separa cola de entrega. Una venta sin producto se guarda con identificador y nombre vacíos.

**2.49.5.** La ficha recibe el indicador de mensajes externos del historial. El aviso mantiene su estado al cargar los datos de la ficha. El panel de escritorio limita su altura al espacio disponible.

**2.49.4.** El catálogo sin productos activos usa el mismo formato de venta que las importadas con producto escrito. El monto y la fecha se conservan en su plan de cobros.

**2.49.3.** El indicador del encabezado se actualiza con el contador de avisos sin leer. El panel mantiene las acciones de lectura, activación y prueba.

**2.49.2.** La campana consulta la suscripción del navegador y localiza su equipo entre los registrados. La prueba a un equipo valida que pertenezca a la persona. El aviso de prueba se muestra sin tocar el contador.

**2.49.1.** `topbar()` (nucleo-barra.js) ya no pinta `.tb-notif-vistas` ni existe `notifVistas()`; el clic `[data-notif-vista]` salió de nucleo-sesion.js. `#b-buzon` usa `icon('megafono')`. En ≤760 px `.tb-ath` mide 40×40 con avatar de 32 px (bloque 2.49.1 al final de agora-new.css). Prueba: navegacion-vidrio.py.

**2.49.0.** Se cargan después de `agora-new.css`, en este orden: `criterio.css`, `patrones-base.css`, `patrones-capas.css`, `patrones-comercio.css`, `pulido.css`, `estandar.css` y `bordes.css`. No traen desenfoque y respetan la barra móvil, Tú, la campana y Funciones de Agencia. Las del colega que dependen de sus archivos JS, el video, Oportunidades, la paleta ⌘K y Aprobaciones no entran.

**2.48.5.** El menú móvil cubre la cabecera y el contenido de fondo, reserva el espacio de la barra y ajusta su altura al área visible cuando aparece el teclado.

**2.48.4.** El submódulo monta los dos formularios de conexiones con los permisos existentes. Los enlaces administrativos viven en los puntos de navegación de Agencia.

**2.48.3.** Funciones de Agencia tiene ruta propia, protegida como el resto de las vistas de Agencia. Los formularios de correo y conexión reutilizan sus controladores.

**2.48.2.** Tú conserva los controles de sesión y monta en la vista los eventos del antiguo menú de cuenta. El submenú de Agencia reutiliza las rutas y los formularios existentes.

**2.48.1.** La campana se coloca según el ancho y los accesos del carrusel comparten la acción de la lista de notificaciones. El panel del menú usa la altura libre entre el encabezado, la barra inferior y el teclado al usar Buscar.

**2.48.0.** Buzón (`Controllers/Buzon.php`) y Agenda (`Controllers/Agenda.php`) con migración 031; los destinatarios de un comunicado se fijan al publicar. Rutas con «ver» en `Modulos::RUTAS`: cada controlador decide crear, retirar y cancelar, para que lo propio siempre se pueda retirar o cancelar. Barra móvil de 5 columnas fijas con huecos si falta un módulo, así Inicio queda en el centro.

**2.47.4.** La barra conserva su contenedor entre rutas. El índice de la pestaña con `aria-current` mueve la cápsula por CSS, incluso cuando varía el número de accesos según el rol.

**2.47.3.** La edición de correo de la ficha ocurre antes de contactar al disparador o usar el envío por correo.

**2.47.2.** La validación del destinatario de la automatización distingue las causas de omisión mediante una lectura de la ficha vinculada.

**2.47.1 (14 dic 2026).** Se aplica la migración de bitácora sin modificar su checksum y se puede preparar el mapeo del flujo de firma con una muestra desde Agencia.

**2.47.0 (14 dic 2026).** Lo del colega, parte 1: entrada nueva con «Continuar con Google» (`Security/Acceso.php`, JWT RS256 contra las llaves de Google, solo usuarios existentes), páginas legales «En construcción», barra con «Buscar · Ctrl F» y Mensajes con contador, Centro de mando (`portadaInicio`, reloj, insignia «Nuevo»), Inicio de agencia y menú «Tú» (`.cu-*`). Comunicación interna a pantalla completa en el teléfono (`chatAjustar`), menú «⋯» por mensaje. Sin migraciones nuevas.

**2.46.63 (14 dic 2026).** Comunicación interna v1: migración 029 (`agora_chat_canales`, `agora_chat_miembros`, `agora_chat_mensajes`), `Controllers/Comunicacion.php` (rutas `workspace/chat/*`), módulo `comunicacion` en `Modulos` (opcional: `OPCIONALES` lo apaga en toda subcuenta hasta que la agencia lo enciende; `conoce` en `agencia.modulos`), pantalla `fuente/app/comunicacion.js`. Pruebas: `comunicacion-api.py` (55) y `comunicacion-ui.py` (34).

**2.46.62 (14 dic 2026).** Avisos: estado por conversación (migración 028), responsable del contacto (`MotorMobile::responsableContacto`), leads con margen de 10 min, push por equipo con reintentos y diagnóstico. Prueba `tests/fixes-24662.py`.

**2.46.61 (13 dic 2026).** Limpieza UI de la revisión del 2 dic: textos, tarjetas del Inicio en el ordenador, ventanas de aviso, sin vidrio (`--blur-*: none`, `--glass*` sólidos) y CSS sin uso. Lo que queda y su motivo, en `FIXES-PENDIENTES.txt` § Limpieza UI.

**2.46.60 (13 dic 2026).** El núcleo (`nucleo.js`, 4.000 líneas) se parte en ocho tramos seguidos (`nucleo-base`, `-barra`, `-sesion`, `-resumen`, `-comercial`, `-puente`, `-venta-ganada`, `-tablas`). Al unirlos, `agora-app.js` sale igual línea a línea que en 2.46.59 (solo cambia el comentario que lista los archivos). Ningún archivo de `fuente/app/` pasa de 1.500 líneas.

**2.46.59 (13 dic 2026).** Regresión al día: las 123 pruebas del ERP pasan con la cuenta simulada limpia por prueba. Arreglos del producto: «Entraron hoy» filtra por el inicio del período también los contactos creados desde Ágora, guardar costos o meta borra la copia de widgets de ese mes, el tutorial del teléfono no cuenta los pasos del menú de la cuenta y `/contactos/<id>` abre la ficha en una pestaña nueva. Las importaciones de módulos (paso 2 de la refactorización) quedan descartadas por ahora.

**2.46.58 (13 dic 2026).** La entrega de firma puede activar un flujo de la cuenta con el enlace de cada emisión. El disparador recibe los datos como parte de su ejecución. El envío por correo conserva su resultado independiente.

**2.46.57 (13 dic 2026).** El cierre conserva los datos confirmados de la venta para preparar el convenio y corrige el nombre de la ficha a través de la cuenta cuando la persona lo elige y tiene permiso. El compositor del chat usa el mismo formulario al enviar por teclado o por botón.

- **2.46.33 · Recordatorios.** La escritura valida la conversación en el motor y guarda la tarea en Ágora. La lectura del historial marca la tarea como hecha cuando aparece una respuesta posterior confirmada de una persona.

- **2.46.32 · Contacto y grabación.** La ficha completa el nombre del hilo. MediaRecorder captura audio, Web Audio muestra su intensidad y un worker local codifica los formatos del navegador a Ogg/Opus mono antes de subir.

- **2.46.31 · Tamaño de audio saliente.** Antes de cargar el adjunto se validan 512.000 bytes como máximo. La prueba simula M4A, Ogg mono grande y un archivo WebM que excede el tope incluso después de convertirlo.

- **2.46.30 · Notas de voz nativas.** La ruta de envío rechaza la carga multipart si la conexión es la integración actual, antes de cargar el archivo en la cuenta.

- **2.46.29 · Audio WhatsApp.** El archivo que sale de Ágora es Ogg/Opus mono. La prueba simula una grabación M4A fragmentada y un envío aceptado que posteriormente figura como fallido.

- **2.46.28 · Audio por WhatsApp.** Grabación local hasta 60 s. El servidor comprueba la ventana en vivo y sube por la API oficial. La clave de envío usa el hash de la grabación. El archivo convertido se borra al terminar la solicitud.

- **2.46.25 · Venta ganada.** Se valida la identidad del contacto y la asignación de la oportunidad en la respuesta de la cuenta.

- **2.46.24 · Baja de usuarios.** Se verifica el alcance de la cuenta en vivo y se asignan primero los leads opcionales. Se conserva el avance por baja hasta la confirmación de la cuenta conectada.

- **2.46.23 · Entrar como.** El ERP verifica el contexto de la pestaña en cada escritura. Aplica los permisos y el alcance de la persona representada y registra al dueño como autor.

**2.46.22 (9 dic 2026).** Las escrituras explícitas pasan por la cuenta. Las altas usan POST y las actualizaciones usan el PUT del proveedor. El ERP conserva sus registros de ventas y auditoría con los cambios confirmados.

**2.46.21 (9 dic 2026).** Las búsquedas de texto no leen ni escriben copias de resultados. El índice operativo de Bandeja se prepara al abrir un resultado. La lista general y las fichas mantienen sus flujos propios.

**2.46.20 (9 dic 2026).** `ContractContactSearch` ordena las coincidencias que devuelve el directorio autorizado. Se prueban resultados tardíos y errores del proveedor con la cuenta simulada.

**2.46.19 (9 dic 2026).** `ConvenioPdf` fija el recuadro de firma al pie de página 1 y reduce el área de texto de esa página. La prueba comprueba la posición con respecto a las cláusulas y al pie.

**2.46.18 (9 dic 2026).** Firma de portada de ASOCIM ubicada en `recursos/convenio/plantilla.html`. La prueba verifica la imagen en la primera página, las dos firmas restantes, el certificado y la huella.

**2.46.17 (9 dic 2026).** StreamingNet guarda los cambios administrativos en `streamingnetPosfirma`. El documento firmado, su certificado y su enlace siguen usando los datos firmados. El historial registra los campos editados.

**2.46.16 (9 dic 2026).** El botón del chat se habilita con la respuesta de la ficha y refleja cambios de teléfono o de «No contactar». El enlace entrega el número al sistema mediante `tel:`. La elección de SIM depende del dispositivo.

**2.46.15 (9 dic 2026).** Ganadas usa los filtros y permisos del mismo servicio. La pantalla pagina los resultados cargados y conserva el flujo de edición de montos.

**2.46.14 (9 dic 2026).** La ficha diferencia la respuesta de la escritura y la actualización de los datos visibles. Validado con lecturas fallidas de la cuenta simulada.

**2.46.13 (8 dic 2026):** edición de ficha con Nombre y Apellido y confirmación de la cuenta. Las lecturas en segundo plano conservan el formulario abierto.

**2.46.12 (8 dic 2026):** se reprodujo el error 520 en la búsqueda de contactos. El buscador repite una vez la consulta y conserva lo escrito si el servicio sigue sin responder.

**2.46.11 (8 dic 2026):** se reprodujeron dos rechazos 400 documentados al crear una oportunidad: duplicado en el embudo y responsable sin acceso. La prueba de Contactos verificó el aviso, la recuperación y la apertura del formulario de una venta nueva con la cuenta simulada.

**2.46.10 (8 dic 2026):** nuevas tarjetas para Inicio y submódulos en móvil. Las acciones comerciales se verifican en la cabecera y el historial sigue ocupando el centro de la conversación.

**2.46.9 (8 dic 2026):** el formulario consulta la ficha elegida antes de rellenar los datos del convenio. Se probó con un resultado de búsqueda desactualizado y con un representante asociado a un correo compartido.

**2.46.8 (8 dic 2026):** verificación del nombre actualizado en la ficha, la búsqueda de contactos, el contexto de la venta y el PDF de ASOCIM con una cuenta ficticia.

**2.46.7 (8 dic 2026):** rediseño móvil aplicado a Inicio, módulos, submódulos y Agencia con los datos, permisos e íconos del ERP.

**2.46.6 (8 dic 2026):** primera etapa del rediseño móvil del ERP aplicada a Bandeja y chat.

**2.46.5 (8 dic 2026):** los convenios de ASOCIM muestran el cuadro de observaciones en el PDF.

**2.46.4 (8 dic 2026):** se incorpora el contrato de servicios de StreamingNet dentro de Contratos, con los tres identificadores opcionales y manuales.

## Estado (2.14.0 · 20 de noviembre de 2026)

| | |
|---|---|
| Paquete de producción | `agora-new-app-2.14.0.zip` (+ `.sha256`), con `tools/package.py`. Sin modo pruebas, datos sintéticos, demos ni logos de clientes |
| Paquete de demostración | `agora-cyberpanel-2.1.19-demo.zip` (el original, con datos inventados). Solo para enseñar |
| Instalación | `INSTALAR-CYBERPANEL.md`, paso a paso. Cuentas de dueño solo por terminal (`servidor/bin/crear-dueno.php`) |
| Cuenta en vivo | Conexión por subcuenta (token cifrado, Location ID, «Probar conexión»). Con conexión, bandeja, mensajes, envío, asignación, contactos, oportunidades, embudos, ganadas y tablero los atiende el **motor de Ágora Mobile 1.10.14** (`servidor/motor/`, puente `app/src/Core/MotorMobile.php`) |
| Consumos | Agencia → Consumos (solo dueños): token de agencia y Company ID cifrados |
| Pruebas | `tests/ghl-conexion.php` (16), `tests/motor-puente.py` (18, con la cuenta simulada `tests/fake-ghl.py`), recorrido de los 27 módulos con dueña, administradora, ejecutivo y una subcuenta sin conexión, e instalación en limpio del paquete |
| Pendiente | Probar con un token real · actualizar la interfaz de la bandeja a la de Ágora Mobile 1.10.14 (el ERP trae una versión anterior empaquetada en `agora-modulos.js`) · avisos al teléfono · anuncios y redes |

Desarrollo local: `APP_ENV=development AGORA_GHL_FAKE=http://127.0.0.1:8099 AGORA_CONFIG=/ruta/config.php php -S 127.0.0.1:8090 -t "Agora New App/public_html" "Agora New App/dev-router.php"` y `python3 "Agora New App/tests/fake-ghl.py" 8099`.

---


Análisis del paquete `agora-cyberpanel-2.1.19.zip` (13 de noviembre de 2026). El código está tal cual llegó en `public_html/` y `servidor/`. No se ha modificado nada. Instalación: `INSTALAR-CYBERPANEL.md`.

## 1. Qué es

| Parte | Cómo está hecha |
|---|---|
| Servidor | PHP 8.3 sin framework, con espacios de nombres (`Agora\Controllers`, `Core`, `Security`, `Services`). Una sola entrada `public_html/api/index.php` y un enrutador (`Controllers/Api.php`). |
| Base de datos | MySQL 8 / MariaDB 10.11 (`utf8mb4`, InnoDB). Tres migraciones con control de checksum. Además, un **modo pruebas con SQLite** que arranca solo si no existe `config.php`. |
| Almacenamiento | Pocas tablas fijas (`agora_tenants`, `agora_users`, `agora_assignments`, `agora_sessions`, `agora_audit`, `agora_jobs`, `agora_signatures`, `agora_idempotency`). Casi todo lo demás vive en dos tablas genéricas con JSON: `agora_records` (tipo + id + datos) y `agora_settings`. |
| Interfaz | Sin framework ni compilación. `agora-app.js` (800 KB, 8.600 líneas) + `agora-modulos.js` (280 KB) + 5 hojas de estilo (~400 KB). Fuentes Author e Inter. Asistente visual «Athena». |
| Despliegue | CyberPanel + OpenLiteSpeed, sin Docker. `servidor/` va al lado de `public_html/`, nunca dentro. Cron cada minuto (`bin/worker.php`). |

**Organización:** una agencia con subcuentas. Roles: MASTER (dueño), SUPERADMIN, ADMIN, SUPERVISOR, EJECUTIVO y otros. Hay una matriz de permisos por acción (`Security/Auth.php`) y asignaciones explícitas de usuarios a subcuentas.

**Módulos (22):**
- **Ingresos:** Gestión Comercial (reporte del mes), Tablero comercial, Ventas, Facturación, Catálogo, Productos y servicios.
- **Clientes:** Bandeja de conversaciones, Contactos, Oportunidades, Tareas.
- **Gestión:** Equipo (ventas, cobranza, comisiones), Embudo y publicidad, Costos, Tendencias, Calidad de datos.
- **Contratos:** Contratos (convenios de pago, PDF, firma por enlace), Con convenio, Registro.
- **Administración:** Auditoría, Configuración mensual, Usuarios y roles, Ajustes, Personalizar, Migración (Excel y carga masiva), Ayuda.

## 2. Cómo está la conexión con GoHighLevel

Casi no existe:
- El **token** de cada subcuenta se escribe **en texto plano** en `servidor/config/config.php` (`ghl.tenants[ID]`).
- Solo **envía** mensajes, mediante una cola (`agora_jobs`) que procesa el cron. Antes de enviar comprueba que el contacto es de esa subcuenta, y si el resultado es dudoso pasa a revisión manual y no reenvía.
- **No sincroniza nada**: la bandeja, los contactos y las oportunidades se leen de la base local, cargada a mano por importación JSON o Excel. El propio manual lo dice: «La sincronización automática … no está implementada».
- Plantillas de WhatsApp, avisos al teléfono, huella (passkeys), entrada por código y webhooks responden «requiere configuración adicional».

Dato importante: **la API del ERP ya usa los mismos nombres de ruta que Ágora Mobile** para la bandeja (`workspace/inbox`, `workspace/messages`, `workspace/send`, `workspace/assign`, `workspace/pulse`, `workspace/won-alert`, `workspace/board`…). Su bandeja se copió del flujo de Ágora 1.x. Por eso el motor de Ágora Mobile puede ponerse detrás de esas rutas sin rehacer la interfaz.

## 3. Qué mantener, qué sustituir y qué quitar

### Mantener del ERP
- **Agencia → subcuentas**, asignaciones, roles y matriz de permisos.
- **Migraciones con checksum**, tabla de idempotencia (pulsar dos veces no repite la acción), auditoría y cola de trabajos con revisión manual.
- **Módulos de gestión** que no dependen de GoHighLevel: Gestión Comercial, Ventas, Costos, Tendencias, Calidad de datos, Configuración mensual, Equipo, Catálogo y Productos, Personalizar, tablas editables, Excel y Migración.
- **Contratos:** cálculo en centavos, PDF, firma por enlace con hash y caducidad, y revocación.
- **Diagnóstico de arranque** (`/api/status` dice qué falla) y la guía de instalación en CyberPanel.
- **Datos sintéticos de 48 meses**, solo para pruebas.

### Sustituir por el motor de Ágora Mobile (lo que ya funciona en nueva.agoradigital.app)

| Pieza de Ágora Mobile | Para qué |
|---|---|
| `TokenVault` | Tokens **cifrados** por subcuenta, escritos desde la pantalla y nunca mostrados (en vez de texto plano en `config.php`) |
| `GhlClient` + `GhlGateway` | Llamadas a la cuenta con control de cuota, esperas y reintentos |
| `InboxFeed`, `MessageFeed`, `MessageHistory`, `MessageSender`, `ConversationAssignment`, `ConversationNetworks`, `PushQueue`/`PushDelivery`, `Pulse`, `Sweep` | **Flujo completo de Conversaciones**: lista en vivo, filtros (Todas, No leídas, Sin respuesta, Mías), canal, búsqueda por nombre/teléfono/correo, historial, envío por el canal correcto, plantillas de WhatsApp, asignar, responsable visible, avisos al teléfono, recordatorios |
| `ContactProfile`, `ContactActions`, `ContactActivity`, `ContactDirectory`, `ContactFieldDirectory` | Ficha en vivo, edición, notas, tareas, citas, campos personalizados |
| `OpportunityBoard`, `OpportunityActions`, `OpportunityContext`, `PipelineDirectory`, `WonSales`, `Dashboard`, `Board` | Embudos, «Mover a…», ventas ganadas y su alerta, tablero |
| `AgencyWallet` | Consumos de la agencia |
| `Passkeys`, `DeviceSession`, `ExternalAuth`, `ViewAs` | Huella, sesiones por dispositivo, entrada por código, «Entrar como» |
| Reglas de asignación | Cada vendedor ve solo lo asignado, con las listas pedidas a la cuenta ya filtradas |

### Revisar o quitar antes de producción
- **Modo pruebas SQLite**: entra con `admin` / `123456789` y `/api/status` **devuelve esa clave**. Solo se activa sin `config.php`, pero un servidor que pierda ese archivo queda abierto. Propuesta: quitarlo del paquete de producción.
- **`demo.js` y `demo-capas.js`** (170 KB de datos inventados) se publican en `public_html/`.
- **Logos y nombres de clientes reales** (ASOCIM, StreamingNet) en los datos de prueba y en `assets/`.
- **Inter** (875 KB en TTF) junto a Author: la guía de diseño usa solo Author.
- **Un solo JS de 800 KB**: difícil de mantener. Conviene dividirlo por módulos, como en Ágora Mobile.
- **Cookie de sesión `SameSite=Lax`** (en Ágora Mobile es `Strict`).
- **Cabeceras de seguridad:** la guía ya explica que OpenLiteSpeed ignora `Header` en `.htaccess` y que van en el vHost. Encaja con lo previsto para la V2.1.

## 4. Qué datos puede dar GoHighLevel a cada módulo

Según la documentación local de la API v2 (alcances y webhooks). Antes de construir cada módulo hay que confirmarlo con el token real de una subcuenta.

| Módulo del ERP | Qué ofrece la cuenta | Alcances |
|---|---|---|
| Bandeja | Conversaciones y mensajes de todos los canales, envío, no leídos, asignación. Webhooks de mensaje entrante y saliente | `conversations.*`, `conversations/message.*` |
| Contactos | Contactos, campos personalizados, etiquetas, notas, tareas, citas, «no molestar» | `contacts.*`, `locations/tags.*`, `locations.readonly` |
| Oportunidades / Ventas | Embudos, etapas, oportunidades (estado, monto, responsable, fecha de cambio de estado) | `opportunities.*` |
| Tareas | Tareas por contacto y de la subcuenta | `contacts.*`, `locations/tasks.readonly` |
| Facturación / cobranza | Facturas, facturas recurrentes, pagos, órdenes, transacciones, suscripciones | `invoices.*`, `invoices/schedule.*`, `payments/*` |
| Catálogo / Productos | Productos y precios (cobro único o recurrente) | `products.*`, `products/prices.*` |
| Equipo | Usuarios de la subcuenta y su rol; ventas y conversaciones por responsable | `users.readonly` |
| Citas | Calendarios y eventos | `calendars.*`, `calendars/events.*` |
| Embudo de captación | Formularios, encuestas, fuente y atribución del contacto | `forms.readonly`, `surveys.readonly` |
| Consumos | Saldo y movimientos de la agencia (ya hecho en Ágora Mobile) | token de agencia |
| Objetos personalizados | Esquemas y registros propios de la subcuenta | `objects/*` |

**Corrección (13 de noviembre): anuncios y redes sí tienen API**
- **Ad Manager** (Facebook, Google y LinkedIn): rutas `ad-publishing/.../reporting` con métricas por cuenta y por campaña (impresiones, clics, gasto…). Requisito: la cuenta publicitaria conectada en el Ad Manager de esa subcuenta. Google solo cubre campañas de Búsqueda.
- **Social Planner**: `POST /social-media-posting/statistics` con estadísticas de las redes conectadas (LinkedIn solo páginas, TikTok solo cuentas Business).
- Los **widgets** del panel de la cuenta no se exponen como tales; sus datos salen de esas mismas rutas.
- Pendiente: confirmar con un token real las versiones de cabecera y los campos exactos. «Probar conexión» ya dice si el token puede leer redes y anuncios.
- `campaigns.readonly` son campañas de correo y SMS, no publicidad.
- **Costos, tendencias, configuración mensual y contratos**: son datos propios del ERP.

## 5. Plan propuesto

1. **Estructura** (hecho): `Agora Mobile/` (release 1.10.14) y `Agora New App/` (este ERP).
2. **Base**: arrancar el ERP en local con MySQL (sin SQLite) y medir su estado actual. Quitar el modo pruebas, las demos y los datos reales del paquete de producción.
3. **Motor de la cuenta**: traer `TokenVault`, `GhlClient` y `GhlGateway` al ERP. Token cifrado por subcuenta escrito desde Ajustes.
4. **Conversaciones**: poner el motor de Ágora Mobile detrás de las rutas `workspace/inbox|messages|send|assign|pulse|…` que ya usa el ERP, con el mismo flujo de Ágora Mobile.
5. **Contactos, Oportunidades, Ganadas y Tablero** en vivo, con las reglas de asignación.
6. **Facturación y Productos** desde facturas, pagos y productos de la cuenta.
7. **Avisos, huella, sesiones por dispositivo, «Entrar como» y Consumos**.
8. **Diseño**: aplicar `docs/DESIGN.md` (paleta, escala, toque de 44 px) a la interfaz del ERP.

### Dos caminos posibles

| | **A. Backend del ERP + motor de Ágora Mobile** (recomendado) | **B. Backend de Ágora Mobile + interfaz del ERP** |
|---|---|---|
| Base | El servidor del ERP (MySQL, roles, contratos, tablas, migración…) | El servidor de Ágora Mobile, ampliado con las rutas que pide la interfaz del ERP |
| Qué se trae | Las clases de GoHighLevel de Ágora Mobile (tabla del punto 3) | Los módulos de gestión y contratos del ERP |
| Ventaja | Conserva los 22 módulos del ERP; lo que se porta es pequeño y está probado | Ya existe trabajo hecho: la 1.11.x (commit `b98d8ae`, solo en el historial) añadió a Ágora Mobile rutas de esta misma interfaz (tareas, recordatorios, auditoría, resumen, día, eficacia, anuncios, usuarios, identidad) |
| Riesgo | Unir dos estilos de código | Rehacer en Ágora Mobile los módulos de gestión y contratos, que son lo más grande |

El trabajo de la 1.11.x sirve de referencia en cualquiera de los dos caminos.

### Decisiones pendientes
- Dominio y base de datos de la nueva app.
- Si la interfaz del ERP se queda tal cual o adopta el diseño de Ágora Mobile.
- Orden de los módulos tras Conversaciones.
- Si Athena se queda.
