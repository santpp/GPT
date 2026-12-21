# Agora New App · lista de errores

- **2.50.4 · Notificaciones.** La revisión de mensajes nuevos guardaba «revisado hasta ahora» antes de procesar la pasada: si algo fallaba a mitad (por ejemplo, la base un momento ocupada), los mensajes que faltaban no se avisaban nunca. Ahora la marca se guarda al terminar y la clave de cada aviso evita repetirlo. Un aviso a roles que no se podía guardar se perdía sin dejar rastro: ahora queda en el registro de errores. **P-2500a resuelto: no era el producto.** `biometria.py` miraba la clase `.bio-prompt`, que desde 2.49.2 también usa la invitación «Activa los avisos»: tras «Ahora no» del acceso biométrico salía la de avisos, como corresponde. `whatsapp-audio.py` esperaba «Enviando…» (desde 2.49.6 el audio pasa a «En cola del canal» al aceptarlo la cuenta) y un micrófono de 48 px (desde 2.50.1 los botones del chat miden 44 px).
- **2.50.3 · Inicio.** Sin errores corregidos: cambio de diseño. En el teléfono, la hoja del colega ponía el ícono al lado del nombre y cortaba palabras («Facturació-n»): se mantiene el ícono arriba y el nombre debajo. «Acceso reciente», junto a «Módulos», cortaba «Bandeja de conversaciones»: en el teléfono baja a su propia línea y sus accesos conservan los 64 px de 2.46.26.
- **2.50.2 · Entrada.** Sin errores corregidos: cambio de diseño. La sesión con «Recuérdame» pasa de 14 a 30 días; una instalación con 7 o 14 días guardados en `remember_seconds` toma los 30 sin tocar la configuración.

- **2.50.1 · Bandeja.** Sin errores corregidos: cambio de diseño. En teléfonos de 360 px el nombre del contacto quedaba sin espacio con los botones de 44 px: la cabecera pasa a dos líneas en el teléfono (arriba Volver y el contacto; abajo Llamar y las acciones).

- **2.50.0 · Finanzas.** Sin errores corregidos: versión de funciones nuevas. El servidor revisa que el archivo adjunto sea lo que dice ser, rechaza pagos con fecha anterior al registro y no paga dos veces lo mismo.

- **2.49.8 · Probar notificación.** La aceptación por el servicio ya no se muestra como prueba recibida. La interfaz indica si el equipo confirmó la prueba o si la entrega sigue sin confirmación.

- **2.49.7 · Chat activo.** Acorta el intervalo del historial que seguía retrasando la llegada de mensajes con la conversación abierta.

- **2.49.6.** El historial ya se actualiza mientras se envía un mensaje. Un mensaje aceptado que sigue pendiente aparece en cola del canal. El producto dejó de ser obligatorio en Venta ganada.

- **2.49.5 · Conversaciones.** Los mensajes externos ya no abren una ventana que interrumpa el chat.

- **2.49.4 · Producto y cobro.** El formulario ofrece un campo de producto cuando el catálogo no tiene opciones y enfoca el primer dato que falta.

- **2.49.3 · Panel de avisos móvil.** El panel usa el ancho disponible y la lista se desplaza sin mover el título ni los ajustes.

- **2.49.2 · Prueba de notificaciones.** El aviso de prueba aparece también con Ágora al frente. La prueba de la campana llega solo a este equipo.

- **2.49.1 · Cabecera del teléfono.** La cara de Atenea se veía recortada (26 px) porque la franja de títulos ocupaba casi todo el ancho; ahora mide 40 px. El Buzón usaba un ícono de bandeja parecido al de Mensajes; ahora es un megáfono. Con las hojas de 2.49.0, las tarjetas de módulos de los Centros salían de una en una en el teléfono (pulido.css) y el número del primer rubro en Productos se corría 16 px; ambas cosas quedan como antes.
- **2.49.0 · Hojas del colega.** Con ellas, el botón «Editar» de las cifras del Inicio quedaba como un círculo en el teléfono; conserva su forma rectangular de siempre.

- **2.48.5 · Menú móvil.** La cabecera, el contenido de fondo y los avisos se ocultan al abrir el menú desde la barra inferior.

- **2.48.4 · Funciones de Agencia.** Se retira el listado de herramientas administrativas que se mostraba debajo del token y del correo.

- **2.48.3 · Funciones de Agencia.** Los enlaces del desplegable anterior se redirigen a la pantalla propia.

- **2.48.2 · Menú de cuenta.** Se elimina el panel lateral duplicado de Opciones. El perfil reúne sus acciones en una sola página.

- **2.48.1 · Menú móvil.** Al abrir Más o Menú se enfoca el panel. El teclado aparece cuando la persona toca Buscar. El borde inferior del panel queda encima de la barra flotante.

- **2.48.0 · Entrada con Google sin configurar.** Respondía con un error del servidor (501) en vez de un aviso normal; ahora es 409 con el mismo texto. La prueba de cobertura de errores lo detectó.

- **2.48.0 · Pruebas al día.** `navegacion-chat.py` abría el tema del menú «Tú» como antes de 2.47.0; ahora lo despliega desde su fila.

- **2.47.3 · Automatización de firma.** Una ficha vinculada con correo vacío ya puede recibir el enlace por el flujo después de guardar y verificar el correo del firmante.

- **2.47.2 · Automatización de firma.** Se reemplaza el aviso genérico de correo por el motivo de la omisión. El correo del convenio conserva su estado por separado.

- **2.47.1 · Migración 030 y firma.** El separador SQL ya no interpreta el punto y coma de un comentario como fin de sentencia. La comprobación de salud informa de fallos de migración. El disparador de firma recibe una muestra ficticia desde el formulario de Agencia.

- **2.47.0 · Sin errores nuevos.** Detalles vistos al probar: el inicio con Google no validaba la firma en las pruebas locales porque el cliente HTTP del ERP solo acepta https (en desarrollo se lee la lista de llaves con `file_get_contents`); en el menú «Tú», «Fijar menú lateral» heredaba un centrado de su estilo anterior.

- **2.46.63 · Sin errores nuevos.** Módulo nuevo. Detalle visto al probar: los botones «Editar» y «Eliminar» de cada mensaje se escondían para quien no tiene «Editar» o «Eliminar» del módulo (el vigilante de permisos los juzga por su texto); el chat queda fuera de ese vigilante (`data-pm-no`) porque el servidor decide.

- **2.46.62 · Avisos que a veces no salían (usuario, 14 dic).** (1) Mensaje contestado por una automatización antes de la revisión: se exigía que el último mensaje fuera del cliente. (2) Mensaje que la cuenta listaba tarde con fecha anterior a otro ya avisado: una sola marca por subcuenta lo dejaba atrás. (3) Contacto reasignado: el aviso iba a quien la conversación aún marcaba. (4) Una subcuenta con error cortaba la revisión de las siguientes. (5) Lead que la búsqueda de la cuenta mostraba tarde. (6) Push: se marcaba como enviado antes de mandarlo y un fallo pasajero lo perdía; 20 fallos seguidos borraban el equipo; Safari da de baja la suscripción si un aviso no se muestra; el cambio de suscripción del navegador no se atendía y en el teléfono el equipo no se volvía a anotar si antes salía otra ventana. (7) Un aviso que no se podía guardar se perdía sin dejar rastro. Arreglo: estado por conversación (`agora_notif_conversaciones`), responsable del contacto, revisión por subcuenta, margen de 10 min en leads, entregas por equipo con reintentos (`agora_push_entregas`), `pushsubscriptionchange` y `pushRenovar`. Prueba: `tests/fixes-24662.py`.

- **2.46.61 · Sin errores nuevos.** Limpieza de textos y estilos; se quitaron estilos que ninguna pantalla usaba (`agency-hero`, `lg-halo`).

- **2.46.60 · Sin errores nuevos.** Reorganización interna del núcleo; el archivo que recibe el navegador es el mismo de 2.46.59.

- **2.46.59 · Ficha que no abría desde un aviso.** `/contactos/<id>` en una pestaña nueva montaba la pantalla dos veces y la primera, descartada, se llevaba la ficha pendiente. **«Entraron hoy» con contactos de ayer:** los creados desde Ágora en las últimas 48 horas se sumaban sin mirar el período. **Widgets con costos viejos:** la copia de 10 minutos de las cifras de un mes pasado no se borraba al guardar costos o metas. **Tutorial en el teléfono:** contaba los pasos del menú de la cuenta, que no existe en el teléfono desde 2.46.47, y terminaba antes de lo anunciado, sin «Terminar». **Dashboard:** pedía dos veces sus cifras a la cuenta (las tarjetas sin «sin asignar»). **«Editar Dashboard»** cambiaba de lugar según qué dato llegaba primero.

- **2.46.58 · Envío de enlaces de firma.** El flujo de la subcuenta recibe el enlace cuando el firmante coincide con una ficha vinculada y autorizada. El estado muestra aceptación, omisión, rechazo o falta de confirmación del disparo.

- **2.46.57 · Piloto de Conversaciones y Venta ganada.** Enter envía el mensaje, el nombre corregido se confirma en la cuenta, y el convenio de ASOCIM recibe su observación y fecha de inicio. El flujo automático de entrega del enlace queda pendiente.

- **2.46.55 · «Envío pausado… Espera N» al responder.** El envío esperaba por el tope interno de ráfaga y por la pausa tras un fallo de lectura. Ahora enviar y marcar leído solo esperan si la cuenta respondió que hay que esperar. **Fotos de contacto:** el navegador cargaba fotos alojadas en la cuenta; ahora solo acepta las de WhatsApp, Facebook e Instagram y las demás muestran iniciales. **Prueba de licencias:** `fixes-2190.py` excluye `assets/vendor` (código de terceros con su licencia).

- **2.46.33 · Recordatorios de chats conectados.** El formulario valida la conversación en la cuenta conectada y el botón «Cambiar» usa el permiso de edición de Tareas.

- **2.46.32 · Mensajes de voz en servidores sin FFmpeg.** El navegador puede convertir la grabación a Ogg/Opus mono antes de enviarla. Si falla la preparación, la vista previa sigue disponible.

- **2.46.31 · Audio por WhatsApp.** Las grabaciones que exceden 512 KB después de comprimir se rechazan antes de subir a la cuenta. La Bandeja conserva el estado de envío que informa el canal.

- **2.46.30 · Audio de WhatsApp aparecía como archivo.** El grabador ya no utiliza adjuntos. Bandeja informa que la nota de voz necesita una conexión compatible.

- **2.46.29 · Audio aceptado y rechazado después.** El estado de la burbuja sigue la respuesta de WhatsApp. El grabador convierte el M4A de iPhone a Ogg/Opus mono antes de subirlo.

- **2.46.28 · Audio por WhatsApp.** Bandeja explica si falta permiso del micrófono, se cerró la ventana de respuesta, la cuenta rechazó el envío o el resultado sigue sin confirmar.

- **2.46.25 · Oportunidades ganadas con otro responsable.** El cierre conserva al ejecutivo del lead aunque la oportunidad estuviera asignada a otra persona.

- **2.46.24 · Usuarios externos tras una baja.** Agencia y Usuarios y roles ahora usan el mismo flujo de eliminación en la cuenta conectada. Si la cuenta rechaza la operación, la baja local queda pendiente.

- **2.46.23 · Entrar como impedía guardar.** Las operaciones permitidas por el rol representado se guardan desde la vista delegada. Si vence la sesión o cambia en otra pestaña, el ERP pide recargar antes de guardar.

- **2.46.22 · Contactos y Oportunidades.** Las escrituras del CRM requieren conexión en producción. Si la cuenta rechaza el monto, el ERP conserva el importe anterior y no confirma la venta nueva.

- **2.46.21 · Búsquedas.** Una consulta de texto no usa ni guarda copias locales de resultados. La cuenta determina las coincidencias y el orden. Si está en pausa, Ágora respeta la espera indicada.

- **2.46.20 · Contratos.** Descarta contactos irrelevantes y prioriza coincidencias exactas. Si una búsqueda por varias palabras no encuentra a nadie, se consulta de nuevo por la palabra más larga y se vuelve a aplicar el término completo.

- **2.46.19 · PDF de ASOCIM.** La firma breve queda anclada encima del pie de la primera página y el texto deja espacio para el recuadro.

- **2.46.18 · PDF de ASOCIM.** El recuadro de firma breve se coloca antes del primer párrafo para que aparezca en la primera página del PDF.

- **2.46.17 · StreamingNet.** El estado firmado permite editar los tres identificadores opcionales. Se conserva el bloqueo de los campos firmados y de la edición en ASOCIM e IESO.

- **2.46.15 · Ganadas.** Los controles, cifras y datos de cada venta tienen estilos propios del panel. Se elimina el nombre del contacto repetido cuando ya forma parte del título automático.

- **2.46.14 · Fichas.** Elimina el paso manual de verificación. Si la escritura se acepta y la lectura se demora, se consulta de nuevo y se muestran los cambios aceptados. Los rechazos conservan la edición.

- **2.46.13 · Contactos y Bandeja:** se quita el tercer campo de nombre y se confirma el guardado. Si la lectura se retrasa, «Verificar ficha» consulta los cambios sin volver a escribir.

- **2.46.12 · Nuevo convenio:** el 520 dejaba un aviso técnico. La búsqueda intenta recuperarse una vez y muestra un mensaje en español si vuelve a fallar. Prueba `tests/fixes-24612.py`.

- **2.46.11 · Nueva venta:** un error 400 genérico ocultaba las reglas de duplicados y permisos del embudo y aplicaba una pausa a la cuenta. Los códigos conocidos ahora se explican en español y no generan una pausa adicional a la de cuota.

- **2.46.10 · Chat móvil:** las acciones comerciales quedan visibles en la cabecera mientras se desplaza el historial o se escribe la respuesta.

- **2.46.9 · Contratos:** el formulario podía mostrar el nombre anterior de un resultado de búsqueda o llevar a otra ficha del mismo correo. Ahora lee la ficha elegida por su identificador.
- **2.46.8 · ASOCIM:** guardar solo «Nombre completo» en la ficha podía dejar los componentes anteriores en la cuenta y trasladar ese nombre al convenio. Se sincroniza el nombre y al crear el convenio se toman los datos visibles del formulario.
- **2.46.7 · Vista móvil:** se reduce el desborde lateral y la altura de tablas y tarjetas. El nombre y «Ficha» vuelven a la cabecera del chat a pantalla completa.

- **2.46.6 · Bandeja móvil:** el historial recupera espacio cuando se abre una conversación. El cuadro de respuesta acompaña al teclado y sus campos usan 16 px para evitar el zoom automático de iOS.

- **2.46.5 · ASOCIM:** el convenio guardaba las observaciones, pero el PDF no las imprimía. Se incorporan al documento y a la huella al emitir una versión nueva. Los envíos previos conservan su PDF y su huella.

- **2.46.4 · StreamingNet:** su contrato se puede crear y firmar con los tres identificadores en blanco. La plantilla no toma números de la venta ni de la serie de contratos de otras subcuentas.

- **2.46.3 · Buscar un contacto recién creado no siempre lo encontraba** (pedido del usuario: «tiene que incluir al contacto en la búsqueda de inmediato»): `conCreados` comparaba el texto tal cual (con acentos y el teléfono con su formato) y solo 30 minutos. Ahora `ContactDirectory::coincide()` compara sin acentos, por palabras y por dígitos del teléfono, durante 48 horas. Entregado sin pruebas automáticas, a pedido del usuario (se comprobó la comparación con ejemplos).

- **2.46.2 · Reporte del equipo (ASOCIM):** (1) enviar tardaba 10 a 15 s: `GhlGateway::execute` toma un candado por subcuenta (hasta 6 s de espera) y los envíos hacían fila detrás de las lecturas de todo el equipo; ahora `MessageSender` y `markRead` usan `$urgente` (sin candado) y `InboxPropias` pide menos (TTL 180 s, máx. 3 conversaciones, 30 min de frescura). (2-4) el contacto creado desde Ágora no salía en Contactos: la búsqueda de la cuenta tarda en indexarlo; `ContactDirectory::recordarCreado/conCreados` lo muestra 30 min desde `app_state`. (6) responder no quitaba «No leídas»: tras enviar se marca leída en el índice y en la cuenta (después de responder al navegador). (5) ya cubierto por 2.46.0. Entregado sin pruebas, a pedido del usuario.

- **2.46.1 · La pantalla de mantenimiento no se quitaba después de reiniciar el servidor** (reporte del usuario): `/api/status` pasaba por las migraciones automáticas y por armar la sesión (`new Api` → `Auth`); un error ahí (que no fuera de la base) lo hacía fallar y la pantalla nunca veía «arriba». Arreglo: `public_html/api/index.php` responde `/api/status` justo después de comprobar la base; las migraciones automáticas atrapan cualquier error y lo anotan en el log; `agora-modulos.js` (`probe`) prueba primero `/api/health` y luego `/api/status`, sin caché. Entregado sin pruebas, a pedido del usuario.

- **2.46.0 · Leads reasignados no aparecían en la Bandeja del ejecutivo** (reporte del usuario: «Lo de los leads que no aparecen es en MENSAJES, en la bandeja»): la Bandeja de quien ve solo lo suyo se pedía a la cuenta filtrando por el responsable de la *conversación*, y la cuenta no lo cambia al reasignar el *contacto* (lo actualiza tarde). Las comprobaciones para abrir, leer y escribir usaban el mismo dato. Arreglo: `servidor/motor/src/InboxPropias.php` suma las conversaciones de los contactos suyos (lista de sus contactos, 60 s; conversación desde el índice o pidiéndola a la cuenta, máx. 8 por carga), quita las de contactos que ya son de otra persona y decide la apertura por el responsable del contacto. Prueba: `tests/fixes-2460.py`.

- **2.45.1 · Atenea no se veía en la barra en pantallas medianas y en el teléfono; Comunicación interna no estaba en el Inicio** (reporte del usuario): `modulos.css` escondía `.tb-ath` bajo 760 px y `sistema.css` le quitaba el nombre desde 1180 px; ahora el nombre se ve hasta 900 px y debajo queda su cara. La pestaña «Próximamente» de 2.45.0 solo vivía en el menú Inicio y en el lateral; ahora también es una tarjeta (`moduloProximo`, `.mod-tile-prox`) en el Inicio de la subcuenta. Prueba: `tests/fixes-2451.py`.

- **2.45.0 · (sin errores nuevos del producto)** Al adoptar el menú Inicio del colega se corrigieron dos detalles suyos: Esc no cerraba el menú si el foco había quedado fuera del panel (tras quitar un anclado) y las cifras perdían los números tabulares porque una regla anterior usaba `font:` con `!important` (que reinicia `font-variant-numeric`). De su paquete no se tomaron Mensajes, Aprobaciones ni Agenda (les faltaban las rutas en `.htaccess` y en `Modulos::RUTAS`, y no traían pruebas). Prueba: `tests/fixes-2450.py`.

- **2.44.0 · Ejecutivos con permisos correctos no veían sus contactos** (reporte del usuario): `MotorMobile::atender` armaba las capacidades de quien ve solo lo suyo con `PermissionPolicy::capabilities()` sobre los `permissions`/`scopes` de su usuario de la cuenta. La cuenta pone los de «solo lo asignado» en `scopesAssignedToOnly` y no tiene `contacts.readonly`, así que con `scopes` llenos y sin contactos, `viewContacts` daba falso → 403 «Tu usuario no tiene permiso para consultar contactos». Ahora deciden los permisos de Ágora y la cuenta solo marca lo asignado. **Contratos:** `POST contratos/<id>/editar|cliente|revocar` se validaba como «crear»; ahora como «editar». Prueba: `tests/fixes-2440.py`.

- **2.41.0 · Morado en el foco (motor de redundancias y revisión de color):** `--focus` en `sistema.css` mezclaba la marca con azul (`color-mix(... #0071E3)`) y daba un anillo morado en botones y campos; ahora es `var(--brand)`. Redundancias quitadas: `gcGrafDefecto` con reporte agregaba otra «Tendencia del año» al final de Gestión Comercial (ahora ninguna por defecto); `p.hx-label` repetía la cabecera; el panel «Resumen de costos» repetía las tarjetas; el panel de rentabilidad repetía el título de su sección; subtítulos iguales al título en Costos y Cobros. **«Enviar reporte» duplicado:** `rpPoner` solo miraba dentro del elemento; con el aviso y su contenedor vigilados a la vez, ponía dos botones. Ahora uno por error y por zona. Prueba: `tests/fixes-2410.py`.

- **2.40.1 · (sin errores nuevos del producto)** Los nombres de las automatizaciones solo avisaban al primero que los pedía (`hiloNombres`); ahora avisan al chat y a la ventana. Prueba: `tests/fixes-2400.py` (64 comprobaciones).

- **2.40.0 · (sin errores nuevos del producto)** Recorrido de la conversación en la Bandeja: `hiloMarkup` en `agora-modulos.js` lee los mensajes que ya llegan de la cuenta (`messageType`, `source`, `meta`, `userId`); ruta nueva `workspace/automatizaciones` (nombres de los flujos, copia de 15 min en `app_state`). Se quitó el aviso «Comentario en una publicación» que se repetía arriba del chat (queda «Este contacto también comentó…»). Prueba: `tests/fixes-2400.py`.

- **2.39.1 · Convenio (reporte del usuario):** `ConvenioPdf::parrafo` partía párrafos dejando una línea sola en la página siguiente; ahora deja al menos dos a cada lado o pasa el párrafo entero (y el título exige 4,5 líneas). La columna «Firma/Sello Admón.» iba vacía: se trajo `sello-administracion.png` y `firma-director-finanzas.png` del motor inicial (`admon()`). La vista previa usaba un `<iframe>` con el PDF, que el iPhone no muestra (botón «Open»): ahora `<agora-pdf>` con pdf.js 4.10.38 en `assets/pdfjs/`. En `.acts` del panel, el `<a>` y el `<button>` quedaban desalineados (sin flex): `.pdf-acts`. **Rubros:** `.prod-rub small` con `nowrap` dentro de una columna flex (sin `min-width:0` en `li`/rejilla) ensanchaba el panel y la página; ahora dos líneas con `line-clamp`. Prueba: `tests/fixes-2391.py`.
- **2.39.0 · (sin errores nuevos del producto)** Columna `agora_users.clave_temporal` (migración 023). Mientras está en 1, `api/index.php` responde 403 a todo lo que no sea GET salvo `clave/temporal`, `logout`, `session/csrf`, `push`, `biometria` y `reportes`. Restablecer por correo y «Cambiar clave» la ponen en 0. Prueba: `tests/fixes-2390.py`.
- **2.38.7 · (sin errores nuevos)** Las clases de «botón enlace» (`lnk-btn`, `link-btn`, `lnk`, `link-button`, `pz-link`, `acc-ipb`, `wg-det-btn`…) se ven como `.btn.btn-sm` desde un solo bloque de `agora-new.css`.
- **2.38.6 · «Nuevo convenio» no encontraba contactos** (reporte del usuario): `ghl/contactos/buscar` leía `agora_records` (copia local) aunque la subcuenta estuviera conectada. Ahora usa la búsqueda de contactos de la cuenta (`MotorMobile::capturar` sobre `workspace/contacts`). Prueba: `tests/fixes-2385.py`.
- **2.38.4 · (sin errores nuevos)** IESO sin el aviso rojo en el PDF.
- **2.38.3 · (sin errores nuevos del producto)** La ventana comparte con «Nuevo convenio» la misma validación (`ctCuerpo`).
- **2.38.2 · (sin errores nuevos del producto)** Prueba: con el Correo de Ágora configurado, el inicio de sesión pide código; la prueba lo configura con `codigoAlEntrar:false` y lo deja como estaba.
- **2.38.0 · (sin errores nuevos del producto)** El número de contrato se calculaba leyendo y guardando el contador sin bloquearlo (dos contratos a la vez podían repetir número): ahora `Contracts::siguienteNumero` bloquea la fila del contador dentro de la transacción. Sin datos de registro, la plantilla se guardaba como `[]` en vez de `{}`: `Plantillas::limpiar/de` devuelven un objeto vacío.
- **2.37.0 · (sin errores nuevos del producto)** Al hacer el filtro por ejecutivo: una capa propia sobre `fetch` se perdía porque `installMaintenance()` del paquete cambia `window.fetch` al final del arranque. El cambio de dirección (`dashAsesorUrl`) va ahora dentro de la capa de `vgInterceptar`, que ya se vuelve a poner encima. En el PDF de IESO, «Firmado electrónicamente por…» salía justificado con espacios estirados: ahora va centrado.
- **2.36.0 · La firma del cliente no se podía enviar (arreglado).** `firmar.html`/`sign.js` hacían `POST /api/sign` sin `X-CSRF-Token` y `api/index.php` exige CSRF en todo POST: respondía 419. Ahora la página pide `session/csrf` antes de firmar. También: el resumen de «Nuevo convenio» decía «NaN cuotas» (el cálculo devuelve la lista, no el número) y el PDF salía con texto simple; ahora `Services/ConvenioPdf` (sobre `PdfLienzo`, PHP puro) arma el convenio de ASOCIM desde `servidor/app/recursos/convenio/plantilla.html`. Prueba: `tests/fixes-2360.py`.
- **2.35.0 · (sin errores nuevos)** Interruptor de módulos por subcuenta: el aviso «no está activo en esta subcuenta» va antes del de permisos, porque `moduleAllowed` dejaba pasar a los dueños sin mirar nada.
- **2.34.9 · «La cuenta no aceptó la operación (código 400)» al reportar la venta (arreglado).** `MotorMobile::ganarEnCuenta` siempre pedía `PUT /opportunities/{id}/status` con `won`, también para oportunidades ya ganadas (las de «ventas por completar»); la cuenta responde 400 a ese cambio repetido y la venta no se guardaba. Ahora recibe la oportunidad leída y salta el cambio si ya es `won`; el monto (`PUT /opportunities/{id}`) ya no frena la venta (aviso en `aviso`); `falla()` agrega el motivo de la cuenta. La cuenta simulada responde 400 a «ganada» repetida, como la real. Prueba: `tests/fixes-2349.py`.
- **2.34.7 · Reglas de solo «ver» aprobaban escrituras (arreglado).** `Modulos::exigir` ponía `$ruta=true` también en PUT/POST de reglas con acción fija `'ver'`, y `manage()` se daba por cumplido: `PUT workspace/indicadores` lo aceptaba cualquiera con Gestión comercial → ver (consulta incluida). Ahora una regla de solo «ver» no aprueba escrituras; indicadores y embudos escriben con Personalizar → Editar; `workspace/campos` queda en Migración → Crear; `canEdit` de Productos, Embudos, Indicadores y Migración con `Auth::modulo()`. Prueba: `tests/fixes-2347.py`.
- **2.34.6 · Permisos de escritura atados a «Responder» (arreglado).** (1) `Api.php` y `api/index.php` (ruta del motor) pedían `conversaciones.atender` (Bandeja → Responder o Contactos → Editar) en todo POST aunque `Modulos::exigir` ya hubiera aprobado la ruta con el permiso del módulo: Contactos → Crear u Oportunidades → Editar solos no bastaban. Ahora se omite si `Modulos::$ruta`. (2) `MotorMobile` daba `sendMessages`, `editContacts` y `editOpportunities` con el mismo `conversaciones.atender`; ahora cada una con su módulo (bandeja.crear, contactos.editar, oportunidades.editar). (3) «Nuevo contacto» dependía del rol (`tePuedeEscribir`), ahora de `puedeMod('contactos','crear')`. Prueba: `tests/fixes-2346.py`.
- **2.34.5 · Ejecutivos sin «Editar» en la ficha del contacto de la Bandeja (arreglado).** `accionesAplicar()` escondía los botones por texto con los permisos del módulo abierto: en la Bandeja, «Editar» (y «Editar oportunidad») caía en `bandeja.editar` = Reasignar, que la plantilla de Ejecutivo no trae. Ahora `modDe(b)` decide el módulo por la acción dentro de la ficha. El servidor ya dejaba guardar (`conversaciones.atender` incluye Contactos → Editar); se agrega la regla `workspace/activity/contact` → Contactos/editar. Prueba: `tests/fixes-2345.py`.

- **2.34.4 · Bandeja en el teléfono: la conversación se desplazaba con toda la página (arreglado).** La cabecera con ‹ y la respuesta se iban de la pantalla al leer (vídeo del usuario). La conversación abierta pasa a `position: fixed` a pantalla completa (≤1000 px), con los mensajes desplazándose dentro; `#view` tenía un `transform` de la animación de entrada que pegaba lo «fijo» a `#view`, así que se anula mientras está abierta. «Atrás» del teléfono la cierra (`history.pushState` + `window.agoraChatAtras`). Prueba: `tests/fixes-2344.py`.

- **2.34.2 · «Último acceso» decía «Nunca» a personas activas (arreglado).** La lista de usuarios de la subcuenta (`workspace/usuarios`) no enviaba el dato, y `last_login_at` solo se anotaba al escribir la clave. Ahora `last_seen_at` (migración 020) se anota con el uso (cada 5 min como mucho) y `Auth::ultimaSesion` da la más reciente de las dos. Prueba: `tests/fixes-2342.py`.

- **2.34.1 · nueva.agoradigital.app con 403 tras `nueva.sh activar` (arreglado).** La copia ponía la carpeta pública como `usuario:usuario` 750 (permisos copiados de mi), pero el servidor web de CyberPanel entra por el grupo `nobody`: no podía leerla. Ahora `sincronizar` le pone el grupo de `public_html` de mi. Visto en el servidor real con `stat`. Prueba: `tests/nueva-sh.py`.

- **2.33.0 · Avisos de mensajes sin asignar a toda la supervisión (cambiado).** Una conversación sin responsable avisaba a ADMIN y SUPERVISOR. Por pedido del usuario («solo a sus responsables») ahora va solo a administración y marcada «Sin responsable». Prueba: `tests/fixes-2330.py`.

- **2.32.0 · La entrada no se iba en «Acceso restringido» (arreglado).** La pantalla de «Tu acceso no incluye esta pantalla» y la de «no se pudo cargar» usan `[data-placeholder]`, y la entrada espera a que no quede ninguno: se quedaba encima hasta el tope de 20 s. Esos dos mensajes llevan ahora `data-final` y la entrada los ignora. Prueba: `tests/fixes-2320.py`.

- **2.29.0 · Ejecutivos sin conversaciones ni leads (arreglado).** Quien solo ve lo suyo necesita estar enlazado con su usuario de la cuenta (`UserLinks`: elegido a mano o por el mismo correo). Si su usuario se creó en la cuenta después de conectarla, el equipo guardado no lo tenía y no se enlazaba; y sin enlace el motor respondía «No tienes permiso para consultar esta cuenta». Ahora `MotorMobile::atender` relee el equipo (cada 10 min como mucho), enlaza por correo y, si no hay coincidencia, responde con un mensaje claro y avisa a la administración. Prueba: `tests/fixes-2290.py`.

- **2.27.0 · Plantillas de WhatsApp: la cuenta no devuelve las de Meta (resuelto por otro camino).** Con el permiso activo, `GET /locations/{id}/templates` no devolvió nada (ni SMS ni correo). La documentación lo describe como «GET all or email/sms templates» y su respuesta solo tiene forma de SMS y correo: son los textos rápidos de la subcuenta, no las plantillas aprobadas por Meta. Ahora cada plantilla se envía con un flujo de trabajo de la cuenta (`WhatsappFlows`).

- **2.26.0 · «Activar protección» de facturación respondía 500 (arreglado).** `workspace/fiscal/proteccion` crea disparadores (DDL) dentro de la transacción de `api/index.php`; MySQL/MariaDB confirma solo y al cerrarla daba «There is no active transaction» (500), aunque la protección quedaba instalada. Encontrado por `errores-cobertura.py` cuando faltaba un disparador. La ruta va fuera de la transacción. Prueba: `tests/fixes-2260.py`.

- **2.26.0 · Plantillas de WhatsApp: la cuenta no devolvía ninguna (arreglado).** `GhlClient::whatsappTemplates()` mandaba `originId` = identificador del número (o de la cuenta de WhatsApp Business); la documentación de `GET /locations/{id}/templates` pide `originId` = Location ID. Visto por el usuario con la cuenta real (2.25.0). Ahora `originId` = Location ID, el número es opcional y el envío lleva `templateId`. Prueba: `tests/fixes-2260.py`.

- **2.23.1 · Tablas en latin1 en una instalación nueva (arreglado).** CyberPanel crea la base con latin1 por defecto y `agora_schema` (Installer), `agora_assignments`, `agora_sessions`, `agora_rate_limits`, `agora_signatures` y `agora_idempotency` (migraciones 001 a 003) no declaraban su juego de caracteres. Visto en el diagnóstico de mi.agoradigital.app. Migración 016 + `Installer::utf8mb4()`. Prueba: `tests/fixes-2231.py`.

- **2.19.2 · 500 con datos vacíos en el motor (arreglado).** `motor/src/bootstrap.php::body()` lanzaba una excepción con `{}` o JSON roto: crear, editar y cambiar estado de oportunidad, contacto de conversación, reglas y ajustes de Consumos respondían 500. Ahora `{}` es «sin datos» y el JSON roto un 400. **Guardados vacíos que borraban:** `POST workspace/board-month` y `PUT workspace/productos` sin datos reemplazaban la configuración del mes y el catálogo; ahora 422. Prueba: `tests/errores-cobertura.py`.

- **2.18.15 · Códigos de acceso sin tope de intentos (grave, arreglado).** `public_html/api/index.php` corre toda escritura dentro de una transacción y la deshace si la respuesta es un error. En `login/codigo`, `login/reenviar`, `clave/olvido` y `clave/restablecer` eso deshacía el `attempts+1` del código y los `rate()` por IP y correo, así que el tope de 5 intentos y los límites nunca contaban. Ahora esas rutas van fuera de la transacción (como `login`). Prueba: `tests/fixes-21815.py`.

Errores vistos al instalar y probar en `tests.agoradigital.app` (13 y 14 de noviembre de 2026), con su causa y su estado. Se actualiza en cada versión.

**Estados:** Corregido (ya está en el paquete) · Por confirmar (falta verlo en el servidor) · Pendiente (no hecho todavía).

## Errores de la instalación en tests

| N.º | Qué se vio | Por qué pasó | Qué se hizo | Estado |
|---|---|---|---|---|
| 1 | Al entrar: «Origen no autorizado». | `app_url` de `config.php` no era igual a la dirección del navegador. La app compara las dos para que nadie inicie sesión desde otra página. No era un fallo del código. | El aviso ahora dice la causa: «la dirección de esta página no coincide con app_url en config.php». La guía ya lo traía en la tabla de fallos. | Corregido en 2.3.1 |
| 2 | La ventana «Nueva subcuenta» sin estilo: opciones como círculos del navegador, botones grises, colores a todo el ancho, «GuardarActiva» pegado, otra letra. | El navegador pintó la ventana nueva con hojas de estilo de una versión anterior. En local, con los archivos del mismo ZIP, la ventana sale bien (también imitando la tablet). Al bloquear las hojas nuevas se reproduce la captura. La app guardaba sus archivos para funcionar sin conexión y servía primero lo guardado; además, la versión nueva esperaba a que se cerraran todas las pestañas. | Cada hoja de estilo y cada programa se piden con su versión (`?v=2.3.1`). El guardado sin conexión ahora busca primero en la red y la versión nueva toma el control al instalarse. | Corregido en 2.3.1. Por confirmar en tests |
| 3 | No había dónde poner el token de agencia. | Sí existía, pero escondido dentro de Agencia → Consumos. En la ventana de la subcuenta solo había un «Company ID (opcional)» que no explicaba nada. | Tarjeta «Conexión de la agencia» arriba en Agencia → Subcuentas, con Company ID, token de agencia y «Guardar y probar». | Corregido en 2.3.1 |
| 4 | El Company ID se pedía en cada subcuenta. | Diseño equivocado: el Company ID es de la agencia, no de la subcuenta. | Se quitó de la subcuenta. Se escribe una sola vez en la conexión de la agencia. | Corregido en 2.3.1 |
| 5 | Al conectar la agencia no se sabía si el token servía hasta abrir un informe. | No había prueba de conexión para la agencia. | «Guardar y probar» consulta la billetera y explica el fallo: token rechazado, sin permiso o Company ID equivocado. | Corregido en 2.3.1 |
| 6 | Guardar o quitar el token de agencia no dejaba rastro. | Esas acciones las atendía el motor de Ágora Mobile, que no escribe en el registro del ERP. | Guardar, probar y quitar quedan en el Registro de actividad (sin el token). | Corregido en 2.3.1 |
| 7 | La ventana de la subcuenta era larga y la conexión quedaba al final. | Se había agregado como último recuadro. | La conexión va justo después de los datos de la empresa, con Location ID y token lado a lado. | Corregido en 2.3.1 |
| 15 | Al crear una subcuenta y pulsar «Ir a subcuenta»: «La subcuenta no está autorizada. Actualiza Agencia e inténtalo de nuevo». | La app lee una sola vez, al iniciar sesión, la lista de subcuentas a las que llegas. La subcuenta recién creada no estaba en esa lista hasta recargar la página. El servidor sí la autorizaba. | La lista se vuelve a pedir al servidor al cargar Agencia y antes de entrar a una subcuenta. El aviso ahora distingue el caso de un Superadmin sin esa subcuenta asignada. | Corregido en 2.3.2 |
| 16 | En la Bandeja, el botón de la ficha del contacto (icono de persona) no hacía nada. | El programa de la bandeja activa un estado con un nombre (`contact-open`) y la hoja de estilos esperaba otro (`open`). La ficha se cargaba, pero nunca se mostraba. Venía así en el código recibido; no se había probado ese botón. | Estilo para ese estado: en escritorio la ficha sale al lado; en el teléfono reemplaza al chat y se cierra con la ×. | Corregido en 2.3.3 |
| 17 | Otros estados de la bandeja sin estilo, por la misma causa: modo plantilla de WhatsApp (no ocultaba la caja de texto), campo modificado en el editor de ficha, imagen adjunta cargando, venta ganada recién guardada. | Igual que el 16. Se encontraron al revisar todos los estados del programa contra las hojas. | Estilos añadidos. Comprobación automática nueva: `tests/ui-estados.py` falla si un estado del programa no tiene estilo. | Corregido en 2.3.3 |
| 18 | El buscador de la Bandeja mostraba dos bordes al tocarlo. | Se sumaban el borde del recuadro y el del campo de texto. | Un solo borde. | Corregido en 2.3.3 |
| 19 | En la ficha, la oportunidad salía con letras gigantes y el editor con recuadros sin estilo; «No contactar» era una casilla suelta. | Estilos incompletos en el código recibido. | Filas dato · valor, recuadros por grupo e interruptor. | Corregido en 2.3.3 |
| 20 | El ejecutivo veía los 24 módulos y en 8 le salía «No se pudo cargar · Tu rol no permite esta función». | La pantalla no conocía los permisos reales; el servidor sí los aplicaba. | El servidor envía los permisos efectivos y el menú muestra solo lo permitido. | Corregido en 2.4.0 |
| 21 | Un ejecutivo cuyo correo no coincidía con el de la cuenta no veía nada, sin explicación. | El cruce era solo por correo e invisible. | Enlace explícito en Usuarios y roles, con el correo como sugerencia, y aviso al ejecutivo sin enlace. | Corregido en 2.4.0 |
| 22 | Las tareas de Ágora y las de la cuenta eran dos listas distintas. | El módulo Tareas guardaba solo en la base de Ágora. | Cada tarea se escribe en la cuenta y se guarda una sola vez con el mismo identificador. | Corregido en 2.4.0 |
| 23 | «Agregar manual» y «Excel» en Contactos y Oportunidades guardaban en la base de Ágora mientras la lista se leía de la cuenta. | Dos orígenes de datos para la misma pantalla. | Con la subcuenta conectada esos botones no existen y el servidor rechaza la carga. | Corregido en 2.4.0 |
| 24 | Ajustes nombraba al proveedor y decía que la sincronización «aún no está habilitada»; Ayuda decía «Versión 1.4.3» y hablaba de la demo. | Textos del código recibido, sin actualizar. | Reescritos. | Corregido en 2.4.0 |
| 25 | Auditoría y Registro mostraban códigos (`subcuenta.cobros`, `invoice`, `sesion`). | No usaban la tabla de textos legibles. | La usan, con las acciones que faltaban. | Corregido en 2.4.0 |
| 26 | En el tablero, «Sin leer por asesor», «Fuente de los leads» y «Operación del día» decían «Sin datos todavía» o «—» con la subcuenta conectada. | Esas tarjetas venían en el código recibido llamando a rutas del servidor que devolvían vacío, y nunca se conectaron con la cuenta. | El motor las calcula con la cuenta (Operación del día, Eficacia, Anuncios). | Corregido en 2.6.1 |
| 27 | La tarjeta «Así va tu cuenta» de Inicio se veía poco seria (icono de color y flecha). | Diseño. | «Resumen de hoy» con tres cifras reales y un enlace sobrio al tablero. | Corregido en 2.6.1 |
| 28 | «ARP Comercial»: nadie sabía qué significaba «ARP». | Nombre heredado del código recibido, sin definir en ningún archivo. | Se llama «Tablero comercial». | Corregido en 2.6.2 |
| 29 | Tablas anchas en el teléfono (había que deslizar a los lados). | Tablas de escritorio sin versión para pantalla angosta. | Se leen como fichas. | Corregido en 2.6.2 |
| 30 | Redes sociales: «La cuenta no dio las cifras de las redes». | Se pedían las cifras con el `id` de cada red en lugar del `profileId` que pide la documentación. | Se manda el `profileId` y solo de las redes que la cuenta puede medir. | Corregido en 2.7.1. Por confirmar con la cuenta real |
| 31 | Redes sociales: «La cuenta pidió esperar un momento» en la lista de publicaciones. | El rechazo anterior hacía que la pasarela pausara toda la subcuenta 15 segundos o más, también la bandeja. | Las lecturas de redes son «suaves»: un rechazo no pausa la subcuenta. | Corregido en 2.7.1 |
| 32 | Redes sociales: no se veían las publicaciones. | La pantalla abría en «Programadas» y solo miraba 30 días atrás. Además, la cuenta solo informa lo publicado desde su planificador. | Abre en «Publicadas», mira 90 días, agrupa y filtra por red, y explica lo del planificador. | Resuelto en 2.7.3: se quitó la lista (las publicaciones se hacen en Meta Business Suite y la cuenta no las informa) |
| 33 | Las imágenes de las publicaciones no se mostrarían. | La regla de seguridad del sitio (`img-src`) solo permitía imágenes propias. | Se permitieron en 2.7.2; en 2.7.3, sin lista de publicaciones, se vuelve a permitir solo imágenes propias. | Ya no aplica |
| 34 | Se quitó la lista de publicaciones creyendo que la cuenta no informa lo hecho en Meta Business Suite. | Error de interpretación: la cuenta sincroniza las publicaciones nativas («Native post») si la red tiene activada la sincronización; ASOCIM tiene 231. | La lista vuelve, con la marca «Hecha en Meta». | Corregido en 2.8.1. Por confirmar con la cuenta real |
| 35 | Redes y anuncios: la lista de publicaciones salía vacía en la cuenta real, aunque la cuenta tiene 231 publicadas (nativas de Meta). | Se pedía con la versión 2021-07-28; la documentación de la versión «v3» es la que describe esta lista. No se pudo comprobar contra la cuenta real. | 2.8.2: se pide con «v3» y, si falla, con la vieja; si «Publicadas» viene vacía, se prueba «Todas» y se filtra; lectura sin suponer el anidado; detalle técnico para dueños. | Por confirmar en tests |
| 36 | Campañas de Meta: «No hay una cuenta publicitaria… (código 404)». | La cuenta respondió 404 a la lista de campañas. Lo más probable: la cuenta publicitaria de Meta no está conectada en el administrador de anuncios de la cuenta (es distinto de conectar Facebook e Instagram para publicar). | 2.8.2: Ágora pregunta si hay integración de anuncios y cuentas publicitarias, intenta los totales del mes y da un aviso preciso; detalle técnico para dueños. | Por confirmar en tests |
| 37 | Campañas de Meta en ASOCIM: 422 «Access Token not found» (fuente Meta) y 404 «connect a page first» (Ad Manager). | La autorización de Meta de la cuenta publicitaria venció o se perdió en la cuenta; no es un fallo de Ágora. | 2.8.3: aviso «Hay que volver a conectar la cuenta publicitaria de Meta» con pasos. | Lo resuelve la agencia reconectando en la cuenta |
| 38 | Publicaciones: la cuenta responde 0 con «v3» y con 2021-07-28, tipo «todas». | La lectura pública de la cuenta no devuelve las publicaciones nativas de ASOCIM (sí las cuenta en las cifras). | 2.8.3: último intento con todas las redes y 365 días; si sigue en 0, se explica en pantalla. | Por confirmar en tests |
| 39 | Teléfono: filtros de «Eficacia de ventas» con sangría; icono del estado vacío encima del texto y línea sobre «Crear producto»; «Indicadores (KPI)». | Reglas de diseño de escritorio aplicadas en pantallas angostas; las tablas en tarjetas trataban la fila vacía como una ficha. | 2.8.3: corregido en `agora-new.css` y textos. | Arreglado |
| 40 | «Registro» de convenios no se podía abrir desde el menú ni desde Auditoría, y repetía toda la bitácora. | En 2.4.0 se sacó del menú «porque estaba en Auditoría», pero nunca se puso el enlace; la ruta del servidor devolvía la auditoría completa. | 2.8.5: vuelve al menú de Contratos y muestra solo movimientos de convenios. | Arreglado |
| 41 | Dueña de Ágora: «Gestión Comercial · Acceso restringido» en ASOCIM TESTS, y a veces el módulo no salía en la lista. | La 2.8.6 cambió la regla del menú, pero la apertura de pantalla y otros cuatro sitios seguían usando el permiso del rol (sin reporte cargado, sin acceso). La prueba local no lo vio porque ASOCIM local tiene reporte. | 2.8.7: una sola regla en todo el sistema; probado como dueña en una subcuenta con reporte y otra sin reporte, abriendo los 26 módulos. | Arreglado |
| 42 | Gestión Comercial vacía («todavía no tiene reportes») con 71 ventas registradas en ASOCIM TESTS. | Gestión Comercial solo leía el reporte mensual importado; las ventas registradas en Ágora son otra fuente. | 2.8.8: sin reporte, se arma con las ventas registradas (tarjetas, por vendedor, por forma de cobro y por producto). | Arreglado |
| 43 | Equipo y Costos vacíos («todavía no tiene reportes») en ASOCIM TESTS. | Igual que el 42: solo leían el reporte mensual. | 2.8.9: sin reporte se arman con las ventas registradas, la cuenta y las campañas de Meta; aparecen en el menú sin reporte. | Arreglado |
| 44 | Facturación vacía («todavía no tiene reportes») en ASOCIM TESTS. | Solo leía el reporte mensual. | 2.8.11: sin reporte se arma con el plan de cobros de las ventas registradas. | Arreglado |
| 45 | Catálogo, Tendencias, Calidad de datos y Configuración mensual decían «todavía no tiene reportes». | Solo leían el reporte mensual. | 2.8.12: versión sin reporte con ventas registradas, catálogo y configuración del mes. | Arreglado |
| 46 | «Editar venta · No se pudo abrir el formulario · Falta la oportunidad» en ventas de ASOCIM TESTS. | Las 71 ventas entraron por Excel (Migración): sin oportunidad, con producto y vendedor escritos y sin plan de cobros; el formulario exigía oportunidad, producto del catálogo y vendedor usuario. | 2.8.14: se editan sin oportunidad, con producto y vendedor escritos; al guardar se arma el plan de cobros. | Arreglado |
| 47 | Ventas importadas por Excel con «Cobrado» y «Por cobrar» en US$ 0 y Facturación vacía. | La importación no armaba el plan de cobros. | 2.8.15: plan automático (pasado = pagado, decisión del usuario), para las existentes y las nuevas. | Arreglado |
| 48 | Al editar una venta importada, el vendedor cambiaba a quien la importó. | La venta queda a nombre de quien importa y el formulario tomaba ese usuario como vendedor. | 2.8.15: se conserva el vendedor escrito si no se elige otro. Lo encontró la prueba nueva. | Arreglado |
| 49 | «Venta ganada» en una oportunidad de una subcuenta conectada fallaba (la oportunidad no existía en Ágora), y la venta podía quedar sin marcar ganada en la cuenta o repetirse. | La venta buscaba la oportunidad en la copia local de Ágora; con la cuenta conectada, las oportunidades viven en la cuenta. | «Venta ganada» marca la oportunidad como ganada en la cuenta (con el monto) y guarda la venta en Ágora enlazada por el identificador de la oportunidad y del contacto de la cuenta. Una segunda venta para la misma oportunidad se rechaza y se ofrece editar la existente. | Corregido en 2.9.0. Por confirmar con la cuenta real |
| 50 | La meta y las «ganadas sin venta» del mes se calculaban con copias locales viejas. | Leían la tabla local de oportunidades, que con la cuenta conectada no se actualiza. | Se leen de la cuenta y se guardan en el espejo (se sobreescriben en cada lectura). | Corregido en 2.9.0 |
| 51 | El ícono de la pestaña del navegador no era el de Ágora. | El `favicon.ico` del ERP venía de los archivos originales con un ícono ajeno, y el navegador lo usa antes que los PNG. | Se usa el de Ágora Mobile, en `assets/` y en la raíz. | Corregido en 2.9.3 |
| 52 | Costos (sin reporte): «No me deja editar» y las tarjetas en «—». | Los costos solo se podían escribir en Configuración mensual, otro módulo que el cliente no relacionaba. Las tarjetas por defecto dependían de la inversión en Meta, que una subcuenta sin conexión no tiene. | «Cargar costos» por concepto dentro de Costos; tarjetas por defecto Costo total, Inversión, Costos fijos y Margen; Configuración mensual muestra los totales bloqueados y lleva a Costos; el servidor valida los conceptos. | Corregido en 2.10.3 |
| 53 | Bandeja: «falta la opción de editar contactos y agregar observaciones». | Existían, pero la ficha se abría con un ícono de persona sin texto que nadie reconocía. | Botón «Ficha» con texto; «Notas» pasa a «Observaciones». | Corregido en 2.10.3 |
| 54 | Los botones para quitar una fila (costos, servicios de agencia) salían vacíos, sin la «x». | El ícono «x» no existía en el juego de íconos. | Se agregó el ícono. | Corregido en 2.11.0 |
| 55 | Las tarjetas del Tablero comercial no llevaban a ningún lado, mientras que las de «Resumen de hoy» sí. | Cada pantalla resolvía los atajos por su cuenta, y el Tablero, que viene de las pantallas de Mobile, no tenía ninguno. | Un solo criterio para todo el ERP: la tarjeta cuyo dato vive en otro módulo lleva a él, con chevron y con el filtro puesto. | Corregido en 2.11.6 |
| 56 | «Leads de hoy» daba una cifra distinta en el ERP y en Mobile con la misma subcuenta. | El ERP pedía el tablero de la cuenta sin la zona horaria, y el servidor contaba «hoy» en hora universal. Mobile manda la zona del teléfono. | El ERP manda la zona y el día de quien mira. | Corregido en 2.11.7 |
| 57 | El menú de la agencia «parece mucho IA» y no se parecía al de las subcuentas. | Venía del diseño original: fondo oscuro, mayúsculas espaciadas, franja dorada y un aviso «Próximamente» con destellos. | Mismo lenguaje que el menú de las subcuentas. | Corregido en 2.11.7 |
| 58 | «Seguridad de la agencia» mostraba «entro». | El código interno de la acción se mostraba tal cual. | Se traduce («Entró», «Salió»…). | Corregido en 2.11.7 |
| 59 | Consumos: todo el gasto de WhatsApp quedaba en «Agencia · movimientos propios», sin saber de qué subcuenta era. | La cuenta no pone el identificador de la subcuenta en esos cargos, y Ágora solo lo buscaba en cinco campos fijos. | Búsqueda en todos los datos del cargo, pistas y reglas «este dato → esta subcuenta». Hay que confirmar con la cuenta real qué dato trae cada cargo. | Por confirmar (2.11.8) |
| 60 | Al cambiar el período del Tablero comercial salía un error en la consola. | Un manejador general suponía que todo botón de período estaba dentro de un selector antiguo. | Solo actúa sobre ese selector; el Tablero maneja el suyo. | Corregido en 2.12.0 |
| 61 | Factura en US$: «el precio y el monto calculado al final no cuadran». | El resumen multiplicaba el total en US$ por la tasa redondeada a 2 decimales, mientras que la factura convierte cada línea con la tasa completa. | El resumen muestra base + IVA en Bs (que suma el total) y la tasa completa; cada línea muestra su equivalente. | Corregido en 2.12.1 |
| 62 | «Sigue el carnaval de colores» y cifras en tarjetas sueltas en varios módulos. | Los íconos de módulos usaban oro, verde y azul grisáceo, y los gráficos metían el oro; la caja única solo se había aplicado a Gestión Comercial, Inicio y Tablero. | Dos familias de color (vino y azul profundo) en toda la app y la caja única en todos los grupos de cifras. | Corregido en 2.12.3 |
| 63 | «No tiene armonía jerárquica»: cajas, letras y espacios variaban entre módulos. | Cada pantalla traía sus radios (14 a 22 px), rellenos y márgenes. | Un solo ritmo (bloque 2.12.4 de `agora-new.css`): radio 16, panel 20 × 24, 16 px entre cajas, 32/12 en los encabezados de sección. | Corregido en 2.12.4 |
| 64 | En el teléfono no se cumplían las medidas de la 2.12.4. | Solo se había medido en el ordenador; las fichas, los recuadros de módulos, las tarjetas de Oportunidades, Contratos y Herramientas tenían sus propios radios y rellenos. | La misma regla en el teléfono; la prueba mide los dos anchos. | Corregido en 2.12.5 |
| 65 | Con 3 cifras en una caja de 4 columnas quedaba un hueco o una cifra el doble de ancha; y en celdas angostas del teléfono el rótulo quedaba bajo el botón. | La rejilla era fija y el rótulo largo no podía partirse. | `cajaRellenar` reparte en partes iguales si hay menos cifras que columnas; en el teléfono se deja solo el lápiz. (2.12.6) |
| 66 | El dueño con una subcuenta abierta veía el menú de módulos con los colores viejos. | El color por categoría se aplicaba al final del arranque, y ese camino del dueño sale antes. | Se aplica antes del arranque, para todos. (2.12.10) |
| 67 | «Editar Dashboard» y «Dashboard» desalineados en el teléfono. | Distinto alto de línea y relleno inferior heredado del enlace subrayado. | Mismo alto, relleno y línea en los dos. (2.12.10) |
| 68 | «¿Venta ganada?» con «+ Nueva venta» no abría el formulario de venta. | Al crear la oportunidad la cuenta responde `{state, id}` y la capa que abre el formulario solo buscaba `opportunity.id`. | `vgGanada` también lee `id`. (2.12.13) |
| 69 | «Buscar en la cartera» devolvía siempre los mismos contactos. | La ruta leía `q/query/busqueda` y la pantalla manda `consulta`. | La ruta también lee `consulta`. (2.12.14) |
| 70 | Una oportunidad borrada en la cuenta pausaba la subcuenta ~15 s. | La lectura de la oportunidad no era «suave»: un 404 contaba como fallo de la pasarela. | `oportunidadCuenta` lee con `soft: true` y responde 404 claro. (2.12.15) |
| 71 | Las descargas de ejecutivos no quedaban en Auditoría. | Registrar y ver la auditoría usaban el mismo permiso. | Registrar una descarga (`descargo.*`) pide `datos.consultar`. (2.12.15) |

## Errores encontrados al revisar (no los vio el usuario)

| N.º | Qué era | Riesgo | Qué se hizo | Estado |
|---|---|---|---|---|
| — | El tutorial de un módulo se cerraba al cambiar de pestaña dentro del mismo módulo. | El tutorial de Personalizar terminaba en el paso 2 al abrir la pestaña Módulos. | `paint()` solo cierra el tutorial si cambió el módulo (`AgoraTutorial.modulo()`). | Corregido en 2.41.1 |
| 8 | `servidor/config/config.php` de Agora New App no estaba en `.gitignore`. | Alguien podía subir las claves al repositorio por descuido. No llegó a pasar. | Añadido a `.gitignore` (junto con `servidor/storage/`). | Corregido |
| 9 | La pantalla de Consumos nombraba el permiso técnico del token. | Texto técnico en pantalla. | Ahora lo dice en palabras; el nombre exacto del permiso queda en la guía de instalación. | Corregido en 2.3.1 |
| 10 | Una contraseña de dueño quedó visible en una captura de pantalla. | Quien vea la captura la conoce. | Cambiarla desde Perfil. No es un fallo de la app. | Pendiente (lo hace el dueño) |
| — | La base se actualizaba sola solo hasta la migración 005: una migración nueva no se aplicaba al abrir la app. | El arranque comparaba con un nombre de archivo fijo. | Ahora mira la última migración que haya. | Corregido en 2.9.0 |
| 50 | Revisión completa de la 2.9.5 (18 nov): «Cargar desde Excel» en Tareas abría Migración en Productos; ventas importadas antiguas imposibles de editar y sin cobros futuros; editar una mensualidad borraba cobros pagados después del 12; el buscador de «Nuevo convenio» ignoraba lo escrito; «40.50» en un convenio daba 4050; el Tablero comercial se contradecía (inversión, campañas, equipo, «null ganados»); Excel leía «0.750» como 750 y «2026» como 1905. | Se encontraron probando todas las pantallas con cada rol, la API y los guardados. | Arreglados en 2.9.6 (ver NOVEDADES). Lo que quedó para después, en FIXES-PENDIENTES.txt. | Corregido en 2.9.6 |
| 51 | Conversaciones con «scroll infinito» en el ordenador: una zona en blanco enorme debajo del chat. | El texto oculto de «sin leer» de cada conversación tiene posición absoluta y la lista no lo contenía: se salía y alargaba la página. Con pocas conversaciones de prueba no se notaba. | La lista (y las de Contactos y Oportunidades) contiene a esos elementos. | Corregido en 2.9.8 |

## Sin probar o pendiente

| N.º | Qué falta | Por qué importa |
|---|---|---|
| 11 | Probar las escrituras con la cuenta real: enviar un mensaje, asignar una conversación, editar un contacto, mover y crear una oportunidad, marcar ganada, crear, corregir y completar una tarea, crear un contacto nuevo, abrir Redes y anuncios y ver sus cifras, y ver las campañas de Meta del mes. | Las atiende el mismo código de Ágora Mobile 1.10.14, pero en esta app solo se probaron contra una cuenta simulada; desde el entorno de desarrollo no hay salida a la cuenta real. |
| 12 | Confirmar el error 2 en tests después de subir la 2.10.2. | La causa se dedujo sin acceso al servidor. Si la ventana sigue sin estilo tras recargar, hay que mirar si `public_html/assets/diseno.css` y `agora-new.css` del servidor son los del ZIP. |
| 13 | Cabeceras de seguridad en OpenLiteSpeed. | OpenLiteSpeed no aplica las líneas `Header` del `.htaccess`; van en el vHost (paso 9 de la guía). |
| 14 | (Resuelto en 2.5.0) La bandeja usaba el código de una versión anterior de Ágora Mobile. | Bandeja, Contactos y Embudos ya llevan lo de la 1.10.14. |

## Cómo comprobar la versión instalada

- `https://TU-DOMINIO/api/health` debe decir `"version":"2.10.2"`.
- `https://TU-DOMINIO/version.json` debe decir lo mismo.
- Si una pantalla se ve rara tras actualizar: recarga una vez. Si sigue, en Chrome toca el icono a la izquierda de la dirección → Configuración del sitio → Borrar datos, y vuelve a entrar.

## Límites conocidos (2.4.0 a 2.6.0)

- Las tareas creadas directamente en la cuenta (fuera de Ágora) se ven en la ficha del contacto, pero no en el módulo Tareas.
- Una tarea necesita un contacto cuando la subcuenta está conectada, porque en la cuenta toda tarea pertenece a un contacto.
- El responsable de la tarea en Ágora no se envía a la cuenta como «asignado a».
- La hora de la tarea se envía con la zona horaria del navegador de quien la crea.
- Cuando la cuenta rechaza un contacto duplicado, esa subcuenta espera unos segundos antes de la siguiente consulta (la misma protección de cuota de siempre).
- «Nuevo contacto» pide nombre, apellido, teléfono y correo; etiquetas y campos personalizados se completan después en «Editar ficha».
- Redes y anuncios es solo lectura: se publica y se conecta en la cuenta, no en Ágora. Las publicaciones de Meta Business Suite aparecen solo si la red tiene activada la sincronización de publicaciones en la cuenta.
- Campañas de Meta: la documentación de la cuenta no describe la forma de la respuesta ni si el campo de campaña es obligatorio para la lista; Ágora lo intenta de las dos maneras y busca cada cifra por su nombre. La primera prueba con la cuenta real de ASOCIM confirma que los números coinciden con los del Administrador de anuncios.
