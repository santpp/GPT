# Contexto para Claude · Proyecto Ágora

Resumen de cómo trabajamos. El detalle por módulo y las decisiones de cada versión están en **`docs/decisiones.md`**: antes de tocar un módulo, busca allí su nombre. Si algo choca con lo que pide el usuario, manda el usuario.

La versión 2.50.0 del ERP trae Finanzas y operaciones (gastos, caja, cuentas por pagar, inversionistas, utilidades, comisiones, pausas y plan de acción) desde la 2.52.7 del colega. La 2.50.1 copia su vista de Conversaciones (escritorio y teléfono) la 2.50.2 su entrada (pantalla para entrar, video de bienvenida, «Recuérdame» de 30 días) y la 2.50.3 su Inicio y marca (tasa del día con calculadora, colores del manual). La 2.50.4 arregla el motor de avisos y deja en verde las pruebas de biometría y audio. La 2.50.5 avisa cada lead a quien se le asignó (resumen si llegan muchos) y repite en silencio las esperas de la cuenta: nunca se muestra que hay cuota. La 2.50.6 iguala Conversaciones con la del colega y repite el video de bienvenida en cada entrada (la 2.50.8 lo aparta por ahora: queda solo el saludo). La 2.50.7 completa la suspensión de subcuentas (sesiones cerradas, solo ven el aviso, contratos en pausa).

## Quién y cómo

- **Ágora** (Ágora Digital): espacio de trabajo comercial en español sobre subcuentas de GoHighLevel (GHL). Lo usan agencias y sus clientes (ej.: ASOCIM, educación).
- Responde en **español**, claro, sin jerga técnica innecesaria.
- **Al final de cada respuesta, un roadmap corto** en este orden: hecho, de tu lado, siguiente (lo más urgente primero), después, en pausa, en espera, futuro lejano y, de último, **«Otros»**. Cada punto dice su producto. Desde el 2 dic 2026 todo es del **ERP**: «En pausa» (publicar/borrar publicaciones, conexión directa con Meta), «En espera» (agenda de citas) y «Futuro lejano» (inventario, que pasó de Mobile al ERP). **Mobile ya no lleva puntos:** su soporte terminó el 2 dic 2026 (gracias del usuario por la ayuda con eso). Quita de «De tu lado» lo ya confirmado.
- Decide tú lo técnico y de diseño y explícalo; pregunta solo lo que es del usuario (producto, prioridades, nombres, gastos).
- Haz y entrega (ZIP listo) en vez de describir. Muestra evidencia (pruebas, capturas revisadas). Si algo no se pudo probar (p. ej. con la cuenta real), dilo.
- **Ahorra tokens:** no leas archivos grandes enteros (busca con grep y lee trozos); corre las pruebas en segundo plano y muestra solo el resumen; pocas capturas, solo de lo que cambió.

## Reglas que nunca se rompen

- **El navegador nunca habla directo con GHL.** Todo pasa por nuestro servidor.
- **En pantalla nunca aparece** «GoHighLevel», «GHL», «HighLevel», «LeadConnector», endpoints ni nombres de permisos técnicos: se dice «la cuenta». (En guías de instalación para la agencia sí se pueden nombrar permisos.)
- **Nada de secretos en Git** (tokens, `config.php`, `config/local.php`, claves, `servidor/storage/`). Revisa el diff antes de cada commit.
- Tokens: se escriben en pantalla, se guardan **cifrados** y nunca se muestran completos (solo los 4 últimos caracteres).
- **No tocar el servidor de producción** (VPS de mi.agoradigital.app y nueva.agoradigital.app): los comandos los corre el usuario.
- **No mostrar a nadie los códigos de 6 dígitos** de inicio de sesión de otras personas.
- **No usar `pkill -f`**: `pgrep -f "…"` y `kill <pid>`.
- **Sin Docker.** Base de datos: MySQL/MariaDB. Migraciones **idempotentes y automáticas**. Toda tabla nueva declara `DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci` (el servidor real de Mobile tenía latin1 y falló con «→»).
- Verifica la API de GHL con la copia local: `/home/user/gohighlevel/highlevel-api-docs` (`apps/*.json`, `apps/v3/*.json`, `docs/oauth/Scopes.md`). No hay acceso a la web de GHL ni a la cuenta real.

- En el ERP, «Entrar como» permite a dueños operar con el rol, permisos y alcance de la persona de la subcuenta. Las escrituras conservan la identidad real del dueño en auditoría.

## Git y entregas

- Rama de trabajo `ccr-78b82221-4a0crl`. Sube los cambios probados con `git push -u origin ccr-78b82221-4a0crl`. Espera la autorización explícita del usuario antes de actualizar `main`.
- **Entrega ERP 2.50.27.** La rama de trabajo contiene esta entrega. `main` lleva la entrega autorizada 2.49.19 (producto en desplegable y unión de duplicados de StreamingNet, con el aspecto de esa versión). El paquete instalable está en `Agora New App/`. El estado de Git y el de cada instalación se comprueban por separado. El historial completo está en `docs/roadmap.md`.
- Los commits terminan con las líneas de atribución que indique el sistema. No pongas el nombre del modelo en código ni documentos.
- Cada versión se entrega como **ZIP + `.sha256`**, se borra del repo el ZIP anterior (`git rm`) y se envía con SendUserFile. El manual PDF va aparte.

## Dos productos, dos desarrollos

| | **Ágora Mobile** (raíz del repo) | **Agora New App · ERP** (`Agora New App/`) |
|---|---|---|
| Qué es | App del vendedor (bandeja, contactos, oportunidades, tablero), PWA y Android. **Soporte terminado el 2 dic 2026** | Gestión completa (ventas, facturación, reporte mensual, contratos, agencia). **El producto activo** |
| Dónde | Ya no sirve: nueva.agoradigital.app abre el ERP (`nueva.sh`; Mobile guardado en `public_html-mobile`) | Producción: mi.agoradigital.app y nueva.agoradigital.app (copia automática). Pruebas: tests.agoradigital.app (CyberPanel + OpenLiteSpeed) |
| Versión | **1.10.39** | **2.50.27** |
| Código | 23 módulos ES (`public/assets/*.js`), `src/` PHP 8.3 | `fuente/app/*.js` (un archivo por módulo desde 2.46.56; núcleo en ocho desde 2.46.60) unidos en `public_html/assets/agora-app.js` con `tools/unir-app.py`, `agora-modulos.js` (pantallas de Mobile empaquetadas), `servidor/` |
| Paquete | `python3 deploy/native/package.py "Agora Mobile/agora-update-X.zip" --update` + `deploy/native/UPDATE-X.md`; versión en `src/Installation.php`, pie de `public/index.html` y `tests/integration.php`; `.sha256` con `sha256sum` | `python3 tools/package.py` (revisa secretos, excluye config, storage, pruebas y demos) |
| Pruebas | `tests/*.php` y `tests/*-ui.py` (servidor :8080) | `Agora New App/tests/*.py` (API :8090) |

- **Mobile: soporte terminado (2 dic 2026).** No se desarrolla ni se refactoriza; solo se toca si el usuario lo pide expresamente. Su código queda en la raíz como referencia (el motor del ERP salió de ahí).
- **Se desarrollan por separado**: al trabajar en uno, no se toca el otro.
- El ERP lleva una **copia del motor de Mobile** (`servidor/motor/`, de 1.10.14). Sus cambios se marcan «Agora New App» y se anotan en `servidor/motor/LEEME.md`. Cambiar la copia no cambia Mobile, y al revés.
- Ideas que pasan de un producto al otro se deciden y entregan por separado (desde el fin de Mobile, todo lo nuevo va al ERP).
- `docs/roadmap.md`: historial de versiones de ambos.

## Revisión completa y fixes (metodología)

Cuando el usuario pide «prueba todo / no arregles nada»:
1. **Solo probar**; ni una línea de código hasta entregar el informe.
2. Probar: pruebas automáticas; API con cada rol; guardados (validaciones, conflictos de versión, registros ajenos, HTML inyectado); todas las pantallas con cada rol en ordenador y teléfono (errores, 4xx/5xx, «null/undefined», textos técnicos, desborde a 390 px); exportaciones y cargas por Excel; que las cifras coincidan entre módulos. Copia de la base antes de escribir y restaurarla al final. Guiones en el scratchpad (`qa/api-probe.py`, `qa/explora.py`, `qa/escrituras.py`).
3. Informe por gravedad (Graves · Medios · Menores), con lo que salió bien y lo que no se pudo probar.
4. El usuario decide punto por punto: «arreglar» o «al txt».
5. Lo arreglado va en una versión con su prueba `tests/fixes-XYZ.py` y se anota en NOVEDADES.md, ERRORES.md y docs/roadmap.md.
6. Lo demás va a **`Agora New App/FIXES-PENDIENTES.txt`** (qué pasa, por qué importa, cómo verlo, idea de arreglo); al arreglarlo se borra de ahí.

## ERP · lo esencial

- **Contexto e instrucciones de desarrollo del ERP: `Agora New App/CLAUDE.md`.** Incluye el mapa del código, los dos modos de cada módulo (con y sin reporte), el **criterio único de edición**, el lenguaje visual, los pasos para cambiar de versión y las pruebas locales.
- **ASOCIM desde 2.46.8.** El convenio toma los datos visibles del estudiante o representante. El nombre de la ficha se actualiza también en el buscador y el contexto de la venta. El nombre del usuario que lo tramita corresponde a la columna «Por ASOCIM C.A.».
- **ASOCIM desde 2.46.9.** Al abrir un convenio, el formulario consulta la ficha seleccionada por ID. Si se abre desde «Con convenio», usa el cliente del convenio que aparece en esa ficha.
- **ERP móvil desde 2.46.10.** Inicio presenta cifras y módulos como tarjetas independientes.
- **Contactos (2.46.45).** Seguimiento con columnas fijas en escritorio y «Ver más datos» en móvil. La lista del ejecutivo se limita a sus asignados y el tutorial cambia con el formato de pantalla.
- **Automatización de firma (2.46.58).** La agencia selecciona el flujo y guarda su disparador entrante por subcuenta. Cada emisión entrega el enlace como dato de la ejecución y registra su confirmación.
- **Piloto de Conversaciones y Venta ganada (2.46.57).** Enter envía, el nombre corregido se confirma en la cuenta y ASOCIM precarga la observación para el PDF y el plan compatible.
- **Cierres propios (2.46.52).** La venta registrada y la oportunidad ganada siguen al ejecutivo que registra el cierre autorizado. La migración 027 recupera la titularidad local de cierres históricos verificables.
- **Ventas (2.46.51).** La importación asigna al vendedor identificado por nombre completo o correo. La migración 026 recupera el acceso a ventas históricas inequívocas.
- **Barra móvil (2.46.49).** Ventas abre su submódulo. Más mantiene el acceso a Oportunidades y al resto de módulos.
- **Ventas y Conversaciones (2.46.48).** Ventas decide el alta manual y Migración conserva la carga masiva. El globo del chat mantiene el total del usuario al filtrar. Llamar sigue visible en la ficha y en el chat mientras se consultan los datos.
- **Navegación y chat (2.46.47).** La barra móvil abre Ganadas y Tú. Atenea agrupa el agente, el manual y los tutoriales. En Conversaciones, administración y dueños pueden filtrar por asesor. Las burbujas muestran el remitente y el avatar del contacto abre la ficha.
- **Conversaciones (2.46.46).** Chat y ficha tienen Llamar y Videollamada. La llamada consulta el número de la ficha y explica si falta. Atenea avisa cuando el historial identifica envíos externos y notifica una vez por conversación a los administradores de esa subcuenta.
- **Vidrio más fuerte (2.50.27, vigente).** Solo en el teléfono: chat y barra de abajo. `vidrio.js` suma la refracción donde el navegador la admite (no en iPhone).
- **Chat redondeado (2.50.26, vigente).** Botones, barra de escribir y globos redondeados, solo en Conversaciones. Videollamada y llamada (auricular clásico) siempre a la vista, también en el teléfono. Deroga eso de 2.50.9.
- **Unir productos duplicados (2.50.25, vigente).** Solo StreamingNet, con un botón en Agencia → Subcuenta. Une lo seguro solo, pregunta lo dudoso y se puede deshacer. El aviso de Productos y servicios se quita cuando el usuario avise.
- **Producto de la venta (2.50.24, vigente).** Siempre un desplegable con los productos creados; nunca texto libre. Lo que venga de Excel se une con uno creado.
- **Formulario de Venta ganada por subcuenta (2.50.21, vigente).** General (ASOCIM) o StreamingNet, en Agencia → Subcuenta → Módulos. La migración de clientes de StreamingNet está solo en Agencia → Subcuenta. La planilla real trae datos personales: nunca al repo.
- **Venta ganada (2.50.20, vigente).** Toma sola la oportunidad abierta del contacto; sin ninguna, la abre al registrar la venta. No preguntar por la oportunidad salvo para cambiarla.
- **Entrada (2.50.17, vigente).** Google y Acceso biométrico se ven siempre (pedido del usuario); si no se pueden usar, explican qué falta.
- **Mejoras de uso, segunda parte (2.50.16, vigente).** Deslizar para actualizar, avance de hoy en Tareas, cuánto falta para cada meta y por cuál empezar, contraste e idioma de la entrada (`idioma.js`; dentro sigue en español).
- **Pipeline de 8 etapas (2.50.15, vigente).** Función opcional de Oportunidades, apagada por defecto. La administración dice a cuál de las 8 equivale cada etapa; nunca se renombra ni se mueve nada. El aviso de «No asistió» también nace apagado. `Services/EtapasPipeline.php`, `etapas8.js`.
- **Aprobaciones (2.50.14, vigente).** Módulo opcional, apagado hasta que la agencia lo encienda. El equipo pide descuento, permiso o tarea; responde supervisión o administración. `Controllers/Aprobaciones.php`, `aprobaciones.js`.
- **Mejoras de uso (2.50.13, vigente).** `uso.js`: avance, sin conexión, cambios sin guardar, volver a la misma altura, deslizar para cerrar, errores por campo. `data-sin-uso` deja fuera un contenedor.
- **Google (2.50.12, vigente).** ID y secreto en Agencia → Centro de mando → Google (dueño Master); Google Meet por subcuenta (cuenta de Google o enlace fijo). `Services/GoogleCuenta.php` y `google.js`.
- **Fotos y archivos en el chat (2.50.11, vigente).** `adjuntos.js` y `servidor/motor/src/Adjuntos.php`; el navegador manda identificadores, nunca direcciones. Topes: 100 MB por WhatsApp, 5 MB en los demás.
- **Formularios (2.50.10, vigente).** Venta ganada, perdida, recordatorio y «¿Enviar el convenio?» usan `.vf` y `formularios.css`; mismos campos y pasos.
- **Conversaciones (2.50.9, vigente).** Diseño aprobado por el usuario; estilos en `conversaciones.css`. Cabecera: Volver, nombre (abre la ficha) y contactar; ganada, perdida, recordatorio, nota y etiquetas en «+». La lista carga sola. Deroga lo que sigue sobre cabecera, «Ampliar», «Mostrar de» y botones.
- **Conversaciones (2.50.1, vista del colega).** Cabecera: Volver, contacto, Llamar, ganada, perdida, Recordar, Ampliar (escritorio) y Ficha; en el teléfono va en dos líneas para que el nombre se lea con botones de 44 px. Sin menú «+»: etiquetas y notas desde Ficha. Abre en «Sin respuesta», recuerda el filtro y suma «Con recordatorio», orden y «Mostrar de» al pie.
- **Conversaciones (hasta 2.46.44).** Cabecera con Volver, Llamar, Etiquetas y Ficha. «Usar plantilla» va a la izquierda y «+» a la derecha. El tutorial de Bandeja señala ambos accesos. «Ampliar» va en escritorio y los seguimientos vencidos abren un modal en el chat. Se conserva el historial SMS y se retira el envío por ese canal. Bandeja, chat y Contactos comparten el avatar y usan la foto cuando la integración la entrega.
- **Agencia móvil.** Subcuentas alterna entre carrusel y lista. La lupa abre el buscador y conserva la consulta. Cada tarjeta muestra el monto del plan, el pago recurrente y la fecha de corte. El token y el correo se administran desde `/agencia/funciones`. Los accesos administrativos se abren desde el menú de Agencia. Ver la [guía de Agencia móvil](docs/DESIGN.md#agencia-móvil).
- **Venta ganada desde 2.46.11.** Al crear una oportunidad, se distinguen los rechazos por duplicado en un embudo y por acceso del responsable. Si se puede recuperar una única oportunidad abierta del mismo embudo, la pantalla permite seleccionarla para continuar.
- **Edición después de la firma (2.46.17).** Solo StreamingNet permite editar los tres identificadores opcionales. El PDF firmado conserva los valores que aceptó el cliente. La ficha y el PDF administrativo muestran los valores posteriores. ASOCIM, IESO y las demás plantillas mantienen el bloqueo tras la firma.
- **Contratos (2.46.4–2.46.5).** En StreamingNet, los números de contrato, factura o recibo y abonado parten vacíos y el ejecutivo puede llenarlos o borrarlos a mano. En ASOCIM, «Observaciones» sale con sus saltos de línea en el PDF cuando tiene texto. Para incorporar la nota a un convenio ya enviado, se emite una nueva versión. Ver el [contexto de Contratos](Agora%20New%20App/CLAUDE.md#contratos--streamingnet-y-asocim-24642465).
- Lo mínimo para no romper nada: la fuente del navegador está en `Agora New App/fuente/app/` (un archivo por módulo; `arranque.js` lleva el arranque con `render();`) y `agora-app.js` se arma con `python3 tools/unir-app.py`, nunca a mano; permisos con `moduleAllowed`; con la subcuenta conectada, lo de la cuenta se escribe en la cuenta.

## Pruebas en local

- **ERP · qué correr:** `python3 tools/pruebas.py` (solo lo afectado por lo cambiado; `--listar` para ver qué y por qué). La regresión completa (`--todas`) solo antes de actualizar `main`.
- **ERP:** `/tmp/claude-0/-home-user-GPT/47d2de27-7ad9-51d6-885f-20e6833c2033/scratchpad/up-erp.sh` (si no existe, recrearlo) levanta MariaDB (`/tmp/mdb`, socket `/tmp/mdb/run/mysql.sock`, base `agora_erp`), la cuenta simulada `tests/fake-ghl.py 8099` y la API en `:8090` (`APP_ENV=development AGORA_GHL_FAKE=http://127.0.0.1:8099`), copiando un `config.php` local. **Borra `servidor/config/config.php` y `tests/fake-ghl.log` antes de empaquetar y de hacer commit.**
- Cuentas: dueña `duena@example.test` / `Clave-Local-2026!`; ASOCIM `admin|supervisor|ejecutivo1|ejecutivo2|consulta.asocim@agora.test` / `Agora-Pruebas-2026!`.
- Orden (11 s de pausa y `delete from agora_rate_limits` entre una y otra): `motor-puente.py duena@example.test 'Clave-Local-2026!'` (deja ASOCIM conectada), `permisos.py` (mismos args), `enlaces.py`, `tareas.py`, `contactos.py`, `redes.py`, `campanas.py`, `tarjetas.py`, `ventas-importadas.py`, `estudiantes.py`, `venta-cuenta.py` (no repetible), `ui-estados.py`, `menu-principal.py`, `herramientas.py`, `fixes-296.py`, `graficos-gestion.py`, `atajos.py`, `fixes-2117.py`, `consumos-reparto.py`, `fixes-2120.py`, `fixes-2121.py`, `fixes-2123.py`, `ghl-conexion.php`.
- **Mobile:** `source /tmp/mdb/env.sh` (base `workspace`) y `cd public && php -S localhost:8080 router.php`; pruebas UI con `CHROMIUM_PATH=/opt/pw-browsers/chromium`; `php tests/integration.php` necesita ese servidor.
- Revisa la pantalla con Playwright (Chromium en `/opt/pw-browsers/chromium`, `--no-sandbox`) en teléfono (390×844) y escritorio (1280×800).

## Estado y decisiones vigentes (detalle en `docs/decisiones.md`)

- **Refactorización de `agora-app.js` (ERP): en curso desde el 12 dic 2026.** Paso 1 (fuente por módulo + `unir-app.py`) en 2.46.56; pruebas al día en 2.46.59; núcleo partido en 2.46.60; paso 2 (importaciones) descartado por ahora: el archivo unido basta y los módulos se importan en círculo (ver la bitácora). Bitácora: `Agora New App/tools/refactor/REFACTORIZACION.md`. La **limpieza UI** se hizo en 2.46.61; lo que queda, con su motivo, en `Agora New App/FIXES-PENDIENTES.txt` § Limpieza UI. Plan (Etapa 1): una herramienta lee el archivo y escribe los archivos; primero en orden sin importaciones, luego importaciones y router generados; se verifica con nombres sin definir, HTML idéntico antes y después y todas las pruebas. Mobile no entra.
- **ERP en espera:** módulo de agenda de citas (pedido del cliente).
- **ERP futuro lejano:** inventario (antes de Mobile; pasó al ERP el 2 dic 2026).
- **Por confirmar con la cuenta real:** escrituras (enviar, asignar, editar contacto, mover/crear oportunidad, marcar ganada, tareas, nuevo contacto), cifras de redes y Campañas de Meta.
- **No hacer por ahora:** publicar o borrar publicaciones desde Ágora, conexión directa con Meta. (Los avisos push al teléfono y al escritorio salieron de la pausa en ERP 2.34.0, pedido del usuario.)
- **No afirmes que algo no existe en la cuenta sin evidencia**; si el usuario muestra lo contrario, créele y corrige.
- Decisiones del usuario que aplican a todo el ERP:
  - Ventas desde el 1/1/2026.
  - «Nuevo convenio»: Contratos se hace dentro del ERP con el motor de ASOCIM (2.36.0); contratos.agoradigital.app la apaga el usuario. Cada subcuenta con Contratos usa su plantilla (ASOCIM, IESO, StreamingNet), elegida en Agencia → Subcuenta → Módulos (2.37.0).
  - **Módulos por subcuenta:** se encienden y apagan en Agencia → Subcuenta → Módulos (2.35.0); lo apagado no existe para nadie en esa subcuenta.
  - Estudiantes solo en subcuentas de educación.
  - No se fusionan ni esconden módulos.
  - **Personalizar (2.41.1):** solo los dueños encienden o apagan módulos; Administración cambia los nombres de módulos y grupos. «Fijar menú lateral» va en el menú de Usuario.
  - **Lo adoptado del colega (2.45.0):** menú Inicio (botón «Inicio» arriba, «Menú» en el teléfono; deroga el menú de módulos 2.41); sin Ctrl K ni tecla M; el tema claro/oscuro solo en el menú de Usuario; la agente se llama **Atenea**; íconos Inicio y Menú del colega; cifras de 28 px (24 en teléfono) peso 700 y tarjetas de máximo 3 por fila (4 = 2 + 2). Atención al cliente queda como la nuestra. **Comunicación interna** como «Próximamente» mientras la subcuenta no la tenga encendida (desde 2.46.63 es un módulo real que la agencia enciende por subcuenta) (menú Inicio, lateral y, desde 2.45.1, tarjeta en el Inicio); Atenea dentro del botón «Ayuda» de la barra de arriba, sin su cara (2.50.9) (Aprobaciones entró en 2.50.14, opcional).
  - **Bandeja (2.46.0):** para quien ve solo lo suyo manda el responsable del contacto (reasignaciones con historial aparecen al nuevo y salen del anterior). Las conexiones de la agencia (API y correo) están en Centro de mando; Inicio de agencia como el del colega.
  - **Nadie elimina contactos, solo los dueños** (MASTER/SUPERADMIN).  (2.34.8)
  - **Los gráficos van al final del módulo.**
  - Widgets editables «tan personalizables o más que la cuenta»: **en construcción ya, en archivos aparte** (`servidor/app/src/Widgets/`). Solo administración crea widgets y fórmulas. Plan y fases: `Agora New App/PLAN-WIDGETS.md`.
- Pendientes del ERP: `Agora New App/FIXES-PENDIENTES.txt`. Errores: `Agora New App/ERRORES.md`. Instalación: `Agora New App/INSTALAR-CYBERPANEL.md`.
