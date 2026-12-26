# Motor de Ágora Mobile dentro de Agora New App

- **Agora New App 2.50.11.** `Adjuntos.php` (nuevo): recibe archivos por trozos, comprueba el tipo, ajusta videos y los sube a la cuenta (directo hasta 5 MB; firmado si pesan más, solo WhatsApp). `GhlClient`: `iniciarSubida`, `terminarSubida`, `subirFirmado`. `MessageSender::send` acepta `attachments` (identificadores propios). Ruta `workspace/adjunto` y `archivos` en la respuesta de mensajes.

- **Agora New App 2.50.9.** `InboxFeed::unreadConversations()` y su dato en `live-inbox.php`: cuántas conversaciones tienen mensajes sin leer, con el mismo alcance que el globo.

- **Agora New App 2.50.7.** `GhlGateway`: la espera propia tras un fallo no pasa de 30 s, `soltarEsperas()` quita las heredadas (cron) y las de una subcuenta reactivada, y un envío correcto la termina. Un 429 o la cuota diaria agotada se respetan.

- **Agora New App 2.49.7.** `MessageFeed.php` conserva el historial reciente 2 s para solicitudes del chat activo (`vivo=1`) y 8 s para las demás.

- **Agora New App 2.49.6.** `MessageSender.php` conserva el estado de envío que devolvió el canal. `agora-modulos.js` refresca el historial con el chat visible y separa el envío en curso, la cola y la entrega.

- **Agora New App 2.49.5.** `agora-modulos.js` muestra el aviso de mensajes externos como texto desplegable en la ficha de Conversaciones. La detección y los avisos a administración conservan su entrega.

- Agora New App 2.46.55. `GhlGateway::execute` con `$urgente` (enviar, marcar leído) ignora el tope de ráfaga y la pausa tras fallos propios; solo respeta la espera cuando el último error fue un 429 de la cuenta.

- Agora New App 2.46.52. El cierre autorizado de un ejecutivo usa su identidad enlazada para asignar la oportunidad ganada antes de abrir el formulario de Ventas.

- Agora New App 2.46.48. El listado de Bandeja y la confirmación de lectura devuelven el total no leído del índice en el alcance del usuario. El filtro afecta solo a las filas, y el pulso usa el mismo alcance.

- Agora New App 2.46.47. Bandeja filtra por asesor activo de la subcuenta con autorización del puente ERP y conserva la combinación con búsqueda y canal.

- Agora New App 2.46.46. `ExternalChatMessages` identifica orígenes manuales en los salientes confirmados del historial y contrasta sus IDs con envíos de Ágora. `live-inbox.php` entrega el resultado al puente del ERP.

- Agora New App 2.46.22: un 429 del proveedor en una escritura simple de ficha u oportunidad se devuelve como pausa con Retry-After. Las operaciones que pudieron aplicarse parcialmente mantienen el bloqueo de repeticiones inciertas.

- Agora New App 2.46.21: las búsquedas de texto de Contactos y Bandeja no alimentan ni consultan copias de resultados. Los resultados de chat se registran para operar al abrirlos. En pausa se devuelve 429 con Retry-After.

Copia del servidor de Ágora Mobile **1.10.14** (`src/` y `database/` de la raíz del repositorio).
Agora New App lo usa, a través de `app/src/Core/MotorMobile.php`, para todo lo que habla en vivo con la cuenta
cuando una subcuenta tiene su conexión guardada: bandeja, mensajes, envío, asignación, contactos,
oportunidades, embudos, ventas ganadas, tablero y consumos de la agencia.

- Las tablas del motor (`tenants`, `ghl_connections`, `ghl_sync_state`, `conversation_index`, cachés…) viven en la
  **misma base MySQL** que el ERP; no chocan con las del ERP (que empiezan por `agora_`).
- Todas las subcuentas del ERP son conexiones de un único «tenant» del motor (id 1, la agencia).
  El id de cada conexión es el id de la subcuenta del ERP.
- Cambios respecto al original (buscar «Agora New App» en el código): `src/live-inbox.php` acepta la subcuenta,
  la persona y sus permisos que le pasa el puente, en lugar de calcularlos con las tablas de Ágora Mobile.
- 2.46.11: `GhlClient` conserva el código de error estructurado. `OpportunityActions` reconoce duplicados en el embudo y restricciones al responsable. `GhlGateway` omite la pausa adicional en esos rechazos y sigue respetando la cuota.
- 2.46.8: `ContactActions` sincroniza nombre y apellido al editar el nombre completo. `ContactProfile::nombre` comparte la lectura del nombre entre la ficha, el directorio y el formulario de Ventas en el ERP.
- Para actualizar el motor: copiar de nuevo `src/` y `database/` desde Ágora Mobile y volver a aplicar ese cambio.
- 2.4.0: `src/live-inbox.php` avisa al puente cuando se crea o completa una tarea desde la ficha (gancho `alActuar`),
  y `src/GhlClient.php` tiene `updateContactTask` para corregir una tarea. Al actualizar el motor, volver a aplicar los dos.
- 2.6.0: `src/GhlClient.php` tiene `createContact` (crea un contacto nuevo sin tocar los existentes). Volver a aplicarlo al actualizar el motor.
- 2.6.1: `src/OperationsReport.php` (de la línea 1.11 de Ágora Mobile) y su bloque de rutas `workspace/dia|eficacia|ads` en `src/live-inbox.php`. La tabla `daily_metrics` la crea el puente al instalar el motor.
- 2.7.0–2.7.1: `src/GhlClient.php` tiene los métodos `social*` de solo lectura (cuentas, publicaciones y cifras) y `src/GhlGateway.php::execute` acepta `$soft` (un 4xx de una lectura opcional no pausa la subcuenta). Volver a aplicarlos al actualizar el motor.
- 2.8.0: `src/GhlClient.php` tiene `adReportingList` (lista de campañas de Meta del administrador de anuncios). Volver a aplicarlo al actualizar el motor.
- 2.8.17 · `ContactDirectory::recientes()` y parámetro `since`/`tz` en `GET /api/workspace/contacts` (live-inbox.php): contactos dados de alta hoy, en 7 o en 30 días (filtro `dateAdded` range de la búsqueda de contactos).
- 2.9.0 · `src/bootstrap.php`: `respond()` y `respondThen()` llaman a `motorEspejo($body,$status)`, que pasa cada respuesta correcta al puente (`$GLOBALS['motorPuente']['alResponder']`) para guardar el espejo de contactos y oportunidades. Volver a aplicarlo al actualizar el motor.
- 2.9.6 · `src/bootstrap.php`: `respond()` pasa la respuesta por `$GLOBALS['motorPuente']['transformar']` si existe (el ERP fija `canEdit` de las cifras del mes con sus roles). `src/Board.php::team()`: quien administra la cuenta sale en el equipo del mes solo si cerró algo ese mes (así coincide con «Por ejecutivo»). Volver a aplicar ambos al actualizar el motor.
- 2.11.8 · `src/AgencyWallet.php`: `flat()`, `label()`, `normalize($tx, $known)` (busca el identificador de una subcuenta conectada en cualquier dato del movimiento, separa «ref:» de la descripción y guarda `campos` de lo que no tiene subcuenta), `applyRules()` y `hints()`. `src/consumption-routes.php`: rutas `admin/consumption/reglas` (GET, POST, DELETE) y el informe devuelve `pistas`, `porRegla` y `reglas`. Volver a aplicarlo al actualizar el motor.
- 2.11.8 (después del paquete) · `AgencyWallet::label()`: «whatsapp conversation» se leía con doble espacio; ahora «WhatsApp · conversation». Va en el próximo paquete del ERP.

- Agora New App 2.12.13 (pantallas en `public_html/assets/agora-modulos.js`): «¿Venta ganada?» de la Bandeja y de la ficha del contacto llaman a `window.agoraGanar` (mismo paso, luego el formulario de venta del ERP); sin la ventana y la franja de «venta ganada sin monto» cuando existe `window.agoraVentaGanada`.

- Agora New App 2.13.0: `AccessChannel::sendMail()` (correo general por la subcuenta elegida como canal; `deliver(..., onlyChannel)`). Lo usa `MotorMobile::correo()`.
- Agora New App 2.14.0: `respond()` con `$GLOBALS['motorCaptura']` lanza `MotorCaptura` (respuesta capturable) para que los widgets del ERP lean las rutas del motor sin cortar la petición.
- 2.18.3/2.18.4 (Agora New App): agora-modulos.js · «Leads asignados a mí» lleva su nota también como ayuda (title); la nota sigue visible. El filtro del Dashboard (2.18.2) quedó en Ayer, Hoy y Otro periodo.
- 2.18.5 (Agora New App): agora-modulos.js · sin la nota «Los que tienes a tu nombre en la cuenta» bajo «Leads asignados a mí» (pedido del usuario).
- 2.18.6 (Agora New App): agora-modulos.js · «Leads asignados a mí» pasa a ser su propia tarjeta (metric) en el Dashboard; la tarjeta grande muestra solo «Leads de hoy».

- **2.18.11 · `OperationsReport::operationDay()`:** la caché `dia-leads` guarda también `id` y `name` de cada contacto; para quien ve todo el equipo, `sinLeerPorAsesor`, `leadsPorFuente` y `leadsPorUsuario` traen `detalle` (hasta 50 por grupo). A quien solo ve lo suyo (`assignedDataOnly`) no se le manda.

- **2.18.14 · `AccessChannel::template()`:** plantilla nueva de los correos: logo PNG (`public_html/assets/correo/agora-logo-correo.png`, dirección https pública que pasa `MotorMobile::correo()` desde `app_url`; sin https se escribe «Ágora» en texto), texto oculto de vista previa con el código, «Tu código de acceso es» justo antes del código y el código en un bloque que se selecciona entero con un toque. `sendMail()` recibe `$logo` opcional.

- **2.19.1 · Quién envió cada mensaje:** tabla `message_authors` (la crea `MotorMobile::instalar`, versión `motor-1.10.14-dia-autores`). `live-inbox.php` la llena al enviar desde Ágora (`workspace/send`) con el nombre de la persona (de `motorPuente['autor']`) y, al leer `workspace/messages`, devuelve `autores` (id del mensaje → nombre) y `equipo` (usuario de la cuenta → nombre).

- **2.19.2 · Errores con código:** `respond()` pasa todo error (≥ 400 con `error`) por `$GLOBALS['agoraError']` del ERP: agrega `codigo` (diccionario) y `requestId` y lo anota en la bitácora (no en modo captura). `body()` acepta `{}` como sin datos y responde 400 «Los datos enviados no son válidos.» a un JSON roto o una lista, en vez de lanzar una excepción (500).

- **2.20.0 · Correo a clientes:** `AccessChannel::enviarDocumento()` (convenios y facturas): por la conexión indicada, busca o crea el contacto del cliente (etiqueta `agora-documentos`) y envía con la plantilla, ahora con botón opcional (`template(..., $boton)`). El ERP corre `Sweep::run('cron-erp')` desde `servidor/bin/cron.php`.

- **2.22.0 · Personas en la cuenta:** `GhlClient::location()`, `createUser()` y `updateUser()` (permiso `users.write`); `AccessChannel::sendMail()` acepta un botón opcional (`[texto, url]`) para la invitación. Las usa `app/src/Services/UsuariosCuenta.php` con `GhlGateway::execute(..., soft: true)`.

- **2.24.0 · Ficha del contacto:** `agora-modulos.js` (Agora New App): cabecera de la ficha de la Bandeja con avatar y nombre (`.lp-quien`, sin «Contexto del contacto»), «Correo» en vez de «Email», «Embudo» en vez de «Pipeline», campos vacíos «Sin campos con valor» en Contactos. El estilo, en `agora-new.css`.

- **2.25.0 · Ayuda y WhatsApp:** `agora-modulos.js` (Agora New App): `renderHelp` lee `manual/erp.html` (el manual del ERP) en vez de `manual/vendedores.html` y sin fila de botones propia. Las plantillas de WhatsApp se guardan y comprueban desde el ERP con `MotorMobile::whatsapp()` (usa `WhatsappTemplates` del motor sin cambios).

- **2.26.0 · Plantillas de WhatsApp:** `GhlClient::whatsappTemplates()` usa `originId` = Location ID (antes el número; la cuenta real no devolvía nada) y admite `type` vacío; `WhatsappTemplates::list()` ya no exige el número, guarda en caché por Location ID y, si no llega ninguna, cuenta las plantillas sin filtro (`otras`); `payload()` agrega `templateId` y `fromNumberId` solo si hay número; `MessageSender` ya no exige el número. Distinto de Mobile.
- **2.27.0 · Plantillas de WhatsApp por flujos (Agora New App):** `WhatsappFlows.php` (nuevo), migración `032-whatsapp-flows.sql` (en la lista de `Installation::applyMigrations`), `GhlClient::workflows()` y `addContactToWorkflow()`; `GhlClient::get()` acepta una respuesta correcta sin cuerpo. `live-inbox.php`: `workspace/templates` devuelve los flujos elegidos, `workspace/send` con `template.id = flujo:<id>` mete al contacto en el flujo, `workspace/messages` trae `plantillas`. `WhatsappTemplates.php` queda sin uso.
- **2.34.0 · Avisos push del ERP (Agora New App):** `WebPush::sendPayload()` (nuevo) envía un aviso ya armado; `send()` lo usa por dentro sin cambiar lo que manda. El endpoint admite puerto (solo para la prueba local).
- **2.34.4 · Bandeja en el teléfono (Agora New App):** `agora-modulos.js` hace `history.pushState({agChat:1})` al abrir una conversación con ≤1000 px y expone `window.agoraChatAtras()`; la «‹» usa `history.back()` si hay ese estado. El resto es CSS en `agora-new.css` (bloque 2.34.4).
- **2.38.2 · Adjuntos en correos (Agora New App):** `AccessChannel::sendMail()` y `enviarDocumento()` aceptan `$adjuntos` (direcciones públicas de PDF) y los mandan como `attachments` del mensaje de correo; `deliver()` y `post()` los pasan. Sin adjuntos, el mensaje es igual que antes.
- Agora New App 2.40.0: `live-inbox.php` · ruta `/api/workspace/automatizaciones` (nombres de los flujos de la cuenta, `app_state` «flujos:<id>», 15 min) para el recorrido de la conversación en la Bandeja.
- Agora New App 2.42.0: `live-inbox.php` · `/api/workspace/opportunities` acepta `contactId` (sin `conversationId`) para la ficha de Contactos; pide ver contactos y quien solo ve lo suyo recibe solo sus oportunidades.
- Agora New App 2.43.0: `live-inbox.php` · `/api/workspace/activity` (GET) y `/activity/note` (POST) aceptan `contactId` sin `conversationId` (ficha de Contactos); con «solo lo suyo» se comprueba que el contacto esté asignado a quien pide.
- Agora New App 2.46.0: nuevo `InboxPropias.php` (Bandeja de quien ve solo lo suyo según el responsable del contacto: suma y quita conversaciones tras reasignar). `InboxFeed::load()` lo llama en la primera página para `assignedDataOnly`; `live-inbox.php` usa `InboxPropias::puedeAbrir()` en las 8 comprobaciones de acceso a una conversación.
- Agora New App 2.46.2: `GhlGateway::execute(..., $urgente)` sin candado para enviar y marcar leído; `live-inbox.php` marca leída la conversación tras enviar y suma los contactos recién creados (`ContactDirectory::conCreados`, `recordarCreado`); `InboxPropias` con menos consultas.
- Agora New App 2.46.3: `ContactDirectory::coincide()` (búsqueda de los recién creados sin acentos, por palabras y por dígitos del teléfono) y 48 horas de memoria.
- Agora New App 2.46.59: `agora-modulos.js` · Contactos devuelve la ficha pendiente (`pendingContact`) si su pantalla se descarta en los 4 s siguientes a tomarla: al entrar por `/contactos/<id>` en una pestaña nueva la pantalla se monta dos veces y la primera se llevaba la ficha.
- 2.46.59 · `ContactDirectory::conCreados` recibe el inicio del período (`inicioPeriodo`): «Entraron hoy / 7 / 30 días» ya no suma los contactos creados desde Ágora fuera de ese período (antes salían los de ayer en «hoy»). Agora New App.
- 2.46.59 · Aviso de Atenea en el chat (`avisoChatExterno`): con `navigator.webdriver` no se abre solo salvo `localStorage agora.atenea.auto = '1'` (como el tutorial y los avisos; tapaba el chat en las pruebas). El aviso a la administración no cambia. Agora New App.
- Agora New App 2.50.7: `Sweep.php` no consulta las subcuentas suspendidas (`agora_tenants.status='inactiva'`); al reactivarlas, la pasada siguiente las pone al día.
- Agora New App 2.50.13: `GhlClient::get` pasa las lecturas por `Core/Freno.php` (tras 5 fallos seguidos del servicio no se insiste durante 30 s) y suma el tiempo de espera a `Core/Lentas.php`. Los envíos no cambian.
- Agora New App 2.50.20: `OpportunityActions` (perdida con el mismo criterio de responsable que ganada), intentos sin respuesta vencen a los 5 min (`OpportunityActions`, `ContactActions`, `MessageSender`), «Sin asignar» manda nulo, meses de `WonSales` y `Board` en hora de Caracas, `ContactActivity` solo quita etiquetas reales. `agora-modulos.js`: los formularios mandan solo lo cambiado (`alAbrir`).

- 2.50.20 · `live-inbox.php`, `integrations.php`, `OpportunityActions.php` y `ContactActions.php`: los mensajes de espera ya no mencionan la cuota (regla del usuario).
