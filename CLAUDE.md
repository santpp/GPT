# Contexto para Claude · Proyecto Ágora

Resumen de cómo trabajamos. El detalle por módulo y las decisiones de cada versión están en **`docs/decisiones.md`**: antes de tocar un módulo, busca allí su nombre. Si algo choca con lo que pide el usuario, manda el usuario.

La versión 2.49.4 del ERP permite registrar la venta con un producto escrito cuando el catálogo no tiene productos activos. La campana muestra «Probar notificación».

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
- **Versiones al 15 dic 2026.** ERP 2.49.1 deja la cabecera del teléfono como la captura del usuario (campana a la izquierda; Mensajes, Buzón con megáfono y Atenea a la derecha). ERP 2.49.0 aplica las hojas de estilo del colega (siete hojas después de `agora-new.css`). ERP 2.48.5 lleva Más y Menú de Agencia a pantalla completa. ERP 2.48.4 limita Funciones de Agencia al token y al correo. ERP 2.48.3 abre Funciones de Agencia como submódulo. ERP 2.48.2 reúne la configuración en Tú y agrupa las funciones de Agencia. ERP 2.48.1 pone la campana a la izquierda en móvil y deja visible la barra al abrir Más. ERP 2.48.0 trae el Buzón de comunicados y la Agenda del equipo (módulos opcionales de Comunicación interna) y la barra del teléfono con Inicio al centro y vidrio más fino. ERP 2.47.4 introduce la barra móvil flotante de vidrio en subcuentas y Agencia. ERP 2.47.3 completa el correo vacío de la ficha cuando se envía un contrato con flujo de firma. ERP 2.47.2 distingue los motivos por los que se omite el flujo de firma. ERP 2.47.1 corrige la migración de bitácora y añade la muestra para mapear el flujo de firma. Se basa en 2.47.0 (lo del colega, parte 1: entrada con Google, Ctrl F, Centro de mando, menú «Tú», chat interno más claro) sobre 2.46.63 (Comunicación interna v1), 2.46.62 (avisos que no se pierden), 2.46.61 (limpieza UI), 2.46.60 (núcleo partido en ocho archivos, sin cambios en pantalla), 2.46.59 (regresión al día: las 125 pruebas en verde), 2.46.58 (automatización de firma) y 2.46.57 (piloto de chat y venta ganada). `main` está en 2.46.63 (autorizado por el usuario el 14 dic 2026); 2.47.0 espera su autorización. La instalación y la verificación en producción están pendientes.
- Los commits terminan con las líneas de atribución que indique el sistema. No pongas el nombre del modelo en código ni documentos.
- Cada versión se entrega como **ZIP + `.sha256`**, se borra del repo el ZIP anterior (`git rm`) y se envía con SendUserFile. El manual PDF va aparte.

## Dos productos, dos desarrollos

| | **Ágora Mobile** (raíz del repo) | **Agora New App · ERP** (`Agora New App/`) |
|---|---|---|
| Qué es | App del vendedor (bandeja, contactos, oportunidades, tablero), PWA y Android. **Soporte terminado el 2 dic 2026** | Gestión completa (ventas, facturación, reporte mensual, contratos, agencia). **El producto activo** |
| Dónde | Ya no sirve: nueva.agoradigital.app abre el ERP (`nueva.sh`; Mobile guardado en `public_html-mobile`) | Producción: mi.agoradigital.app y nueva.agoradigital.app (copia automática). Pruebas: tests.agoradigital.app (CyberPanel + OpenLiteSpeed) |
| Versión | **1.10.39** | **2.49.4** |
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
- **Conversaciones (hasta 2.46.44).** Cabecera con Volver, Llamar, Etiquetas y Ficha. «Usar plantilla» va a la izquierda y «+» a la derecha. El tutorial de Bandeja señala ambos accesos. «Ampliar» va en escritorio y los seguimientos vencidos abren un modal en el chat. Se conserva el historial SMS y se retira el envío por ese canal. Bandeja, chat y Contactos comparten el avatar y usan la foto cuando la integración la entrega.
- **Agencia móvil (2.46.35–2.46.45).** Subcuentas alterna entre carrusel y lista con la animación existente de Ágora. La lupa despliega el buscador y conserva la consulta al cerrarlo. La franja bajo el nombre de cada subcuenta muestra el importe guardado del plan, el pago recurrente y la fecha de corte. Correo, token y herramientas quedan debajo de las tarjetas, con accesos más grandes en móvil. Ver la [guía de Agencia móvil](docs/DESIGN.md#agencia-móvil) y las notas del ERP en `Agora New App/CLAUDE.md`.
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
  - **Lo adoptado del colega (2.45.0):** menú Inicio (botón «Inicio» arriba, «Menú» en el teléfono; deroga el menú de módulos 2.41); sin Ctrl K ni tecla M; el tema claro/oscuro solo en el menú de Usuario; la agente se llama **Atenea**; íconos Inicio y Menú del colega; cifras de 28 px (24 en teléfono) peso 700 y tarjetas de máximo 3 por fila (4 = 2 + 2). Atención al cliente queda como la nuestra. **Comunicación interna** como «Próximamente» mientras la subcuenta no la tenga encendida (desde 2.46.63 es un módulo real que la agencia enciende por subcuenta) (menú Inicio, lateral y, desde 2.45.1, tarjeta en el Inicio); Atenea siempre en la barra de arriba (2.45.1) (Mensajes, Aprobaciones y Agenda del colega no entran hasta que el usuario lo decida).
  - **Bandeja (2.46.0):** para quien ve solo lo suyo manda el responsable del contacto (reasignaciones con historial aparecen al nuevo y salen del anterior). Las conexiones de la agencia (API y correo) están en Centro de mando; Inicio de agencia como el del colega.
  - **Nadie elimina contactos, solo los dueños** (MASTER/SUPERADMIN).  (2.34.8)
  - **Los gráficos van al final del módulo.**
  - Widgets editables «tan personalizables o más que la cuenta»: **en construcción ya, en archivos aparte** (`servidor/app/src/Widgets/`). Solo administración crea widgets y fórmulas. Plan y fases: `Agora New App/PLAN-WIDGETS.md`.
- Pendientes del ERP: `Agora New App/FIXES-PENDIENTES.txt`. Errores: `Agora New App/ERRORES.md`. Instalación: `Agora New App/INSTALAR-CYBERPANEL.md`.
