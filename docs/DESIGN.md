# Guía de diseño de Ágora

Punto de partida para cualquier persona o IA que vaya a tocar la interfaz. Explica **dónde está cada cosa**, **qué reglas hay que respetar** y **cómo comprobar** que un cambio no rompe nada. Si algo de aquí choca con el código, manda el código; actualiza esta guía en el mismo cambio.

Estado: Ágora Mobile 1.10.39 (soporte terminado el 2 dic 2026; su sistema lo vigila `tests/design-tokens.py`). Agora New App (ERP) 2.49.7 (15 dic 2026). Ver las secciones 4 bis, 4 ter y 4 quater.

**Cabecera del teléfono (2.49.1).** Campana a la izquierda (44 px); a la derecha Mensajes (`#b-msj`), Buzón con megáfono (`#b-buzon`) y Atenea (`#b-ath`, círculo de 40 px con avatar de 32). Sin franja de títulos.

**Hojas de estilo (2.49.0).** Orden de carga en `index.html`: `sistema`, `modulos`, `marca`, `diseno`, `ecosistema`, `agora-new`, luego las del colega `criterio`, `patrones-base`, `patrones-capas`, `patrones-comercio`, `pulido`, `estandar` y `bordes` (la última manda: una sola línea por lado), y al final `entrada` y `menu-inicio`. Un estilo nuevo va en `agora-new.css`; si una hoja del colega lo pisa, se sube la especificidad en el bloque de `agora-new.css`, no se edita su hoja. Excepción conocida: el «Editar» de las cifras conserva su forma 2.12.8.

**Menú móvil (2.48.5).** Más y Menú de Agencia abren una superficie opaca de borde a borde. La barra flotante permanece visible y operativa. El cuerpo del menú se desplaza y el buscador recibe el foco al tocarlo.

**Campana (2.49.3).** «Notificación nueva» aparece a la derecha del icono si hay avisos sin leer. El panel aprovecha el ancho del teléfono. En escritorio mide hasta 490 px, junta las acciones en la cabecera y mantiene los ajustes al pie. Solo se desplaza la lista. Cada fila tiene icono, título, extracto y fecha. Los ajustes del equipo quedan abajo. «Probar notificación» siempre se ve y se habilita al activar los avisos en el equipo. La prueba nativa aparece también con la ventana enfocada. El resultado de la prueba se lee en el mismo panel, debajo de las acciones del equipo.

**Botones, no enlaces (2.50.12).** Ninguna acción va subrayada: `.btn`, o `.btn-frase` si va dentro de una frase. Solo los textos legales de la entrada siguen como enlace.

**Fotos y archivos en el chat (2.50.11).** Revisión a pantalla completa en el teléfono y ventana de 660 px en el ordenador. Los archivos se muestran solo con texto (nombre, tipo y peso) y un botón «Abrir», sin ícono de documento. El avance usa ámbar: aro en las fotos, línea en los archivos. El «+» abierto se pone vino con ×.

**Formularios de venta y recordatorio (2.50.10).** Clase `.vf`, fondo sólido, sin tarjetas de color. Teléfono: venta a pantalla completa con avance arriba; las ventanas cortas suben desde abajo. Escritorio: 960×690 con los pasos a la izquierda; las cortas miden 540 px. Un botón principal vino por pantalla. El plan de cobros es un recibo de una columna con cifras alineadas. Los errores van junto al campo.

**Conversaciones (2.50.9, vigente).** Fondo liso (claro `#E9EDF5`, oscuro `#0E1424`), burbuja propia en azul profundo, vino para enviar y filtro activo, oro para lo no leído y lo visto. Radios: burbuja 11, foto 7, pieza de escribir 12, cabecera 13. Vidrio solo en las piezas que flotan sobre mensajes en el teléfono. El círculo del canal toma el color del fondo, nunca blanco en oscuro. Menús al instante; solo el mensaje enviado se anima. Sin reacciones ni dibujos de fondo.

**Conversaciones y Venta ganada (2.49.7).** Los mensajes externos se señalan en la ficha con un icono rojo y texto desplegable. El historial del chat activo consulta cada 3–4 s en condiciones normales. La venta admite un producto del catálogo, un nombre escrito o el producto en blanco.

---

## 1. Qué es Ágora y para quién

- Espacio de trabajo comercial en español sobre subcuentas de una plataforma de CRM. Lo usan **vendedores** (sobre todo en el **teléfono**, a veces personas mayores) y **la propietaria** (administración).
- Prioridades de diseño, en este orden: **que se lea**, **que se toque bien con el dedo**, **que no haya dudas** sobre qué hace cada botón. La estética va después.
- El cliente **nunca** ve el nombre de la plataforma de origen (ni marcas, endpoints, alcances o tokens). Se dice «la cuenta», «la subcuenta».

## 2. Mapa de archivos

En el ERP, las pantallas se editan en `Agora New App/fuente/app/`. `orden.json` carga los ocho tramos del núcleo primero, luego los módulos y al final `arranque.js`. Ejecuta `python3 tools/unir-app.py` para regenerar `public_html/assets/agora-app.js`. El paquete comprueba que coincida con la fuente. `public_html/assets/agora-modulos.js` contiene las pantallas empaquetadas de origen Mobile como Conversaciones y Contactos. Los estilos del ERP viven en `public_html/assets/`, con `agora-new.css` como capa del ERP y `entrada.css` para el inicio de sesión.

### Referencia de Ágora Mobile (1.10.39)

| Qué | Dónde | Notas |
|---|---|---|
| Página única (shell) | `public/index.html` | Barra lateral/inferior, barra superior, diálogos. Sin scripts en línea. |
| Pantallas | `public/assets/*.js` (módulos ES, sin framework) | `app.js` registra las pantallas en `VIEWS` y las muestra con `show()`. Una pantalla = un archivo: `dashboard.js` (Tablero), `live-inbox.js` (Conversaciones), `contacts.js` (Contactos), `board.js` (Oportunidades › Embudos), `won.js` (Ganadas), `consumption.js` (Consumos), `integrations.js` (Conexiones), `help.js` (Ayuda). |
| Estado compartido | `public/assets/workspace.js` | Subcuenta actual, perfil, filtros pendientes entre pantallas. |
| Estilos base | `public/assets/app.css` | Variables de color (`:root`), botones, tipografía. |
| Estilos por pantalla | `public/assets/layout.css` | Se añade **al final**, en bloques comentados por versión (`/* 1.10.9 · … */`). |
| Modo oscuro | `public/assets/dark.css` | **Generado**: `python3 tools/make-dark.py`. No editar a mano. |
| Tamaño de letra y «Texto grande» | `public/assets/text.css` | **Generado**: `python3 tools/make-large.py`. No editar a mano. |
| Tema y texto grande (antes de pintar) | `public/assets/theme.js` | Evita el destello blanco. |
| Esqueletos de carga | `public/assets/skeleton.js` | `skeleton('list'|'lines'|…, n)`. |
| Formatos (dinero, búsqueda) | `public/assets/format.js` | `money()`, `searchText()`. |
| Iconos | SVG en línea dentro de cada JS / `index.html` | No hay librería de iconos. |
| Tipografía | `public/assets/fonts/` | Author Variable (Fontshare). **No viaja en el paquete**: se sube a mano (ver `LEEME.txt`). Sin ella, letra del sistema. |
| Marca | `docs/brand.md`, `public/assets/agora-logo.*`, `icon.svg` | Colores y logo oficiales. |
| Manual de vendedores | `public/assets/manual/vendedores.html` + `manual/img/` | Capturas y PDF: `python3 tools/make-manual.py`. El PDF se sube aparte a `public_html/assets/manual-vendedores.pdf`. |
| Service worker | `public/sw.js` | Lista `SHELL`: si añades un JS o CSS nuevo, añádelo ahí. |

**Después de tocar `app.css` o `layout.css`, ejecuta siempre** `python3 tools/make-dark.py && python3 tools/make-large.py`.

## 3. Marca y color

Colores oficiales (`docs/brand.md`): vino `#AD103C`, azul profundo `#282E49`, oro `#FABD4B`, blanco de marca `#EFEFEF`, negro.

### Paleta (1.10.12)

Todo color sólido de `app.css` y `layout.css` es uno de estos 18 (más los tres de canal). `tests/design-tokens.py` falla si aparece otro. Las variables están en `:root` de `app.css`.

| Grupo | Variable | Claro | Oscuro (automático) | Uso |
|---|---|---|---|---|
| Texto | `--ink` | `#0b0b10` | `#e6e8f0` | Texto principal |
| | `--muted` | `#30343c` | `#9aa0b4` | Texto secundario (12,5:1) |
| | `--subtle` | `#5d6370` | convertido | Texto terciario, iconos, metadatos (6:1 sobre blanco) |
| Marca | `--green` | `#ad103c` | `#d13c63` | **Rojo de marca** (nombre histórico). Acción principal, activo, montos, foco |
| | `--brand-soft` | `#f7e9ee` | convertido | Fondos suaves de marca (avatares, franja de instalar) |
| | `--navy` | `#282e49` | — | Azul profundo de marca (barra del sistema, detalles) |
| | `--accent` | `#fabd4b` | — | Oro: **solo fondos o detalles**, nunca texto ni contornos (1,7:1) |
| | `--gold-soft` | `#fff4d5` | convertido | Fondo de avisos |
| | `--gold-ink` | `#7a5c18` | convertido | Texto sobre fondo dorado o de aviso |
| Estado | `--success` | `#2f7a52` | convertido | Hecho, enviado, conectado |
| | `--success-soft` | `#eaf7ef` | convertido | Fondo de éxito |
| | `--info` | `#0a57d0` | convertido | Información, enlaces neutros |
| | `--info-soft` | `#e9f1ff` | convertido | Fondo de información |
| Superficie | `--paper` | `#fff` | `#1b1f2c` | Tarjetas y paneles |
| | `--bg` | `#f7f7fa` | `#12151f` | Fondo de página |
| | `--surface` | `#f1f1f5` | convertido | Campos de búsqueda, zonas hundidas |
| | `--line` | `#e5e4e9` | `#2f3445` | Bordes y separadores |
| | `--line-strong` | `#d8dde6` | convertido | Bordes de botones y campos |
| Canales | — | `#1faf54`, `#c13584`, `#0866ff` | — | WhatsApp, Instagram, Facebook (colores de esas marcas) |

Las transparencias (`#rrggbbaa`) se permiten para sombras, fondos oscurecidos y anillos de foco.

«Convertido»: `tools/make-dark.py` genera el tono oscuro de cada color que aparece en una regla. Las variables principales tienen además un valor oscuro fijo.

Reglas:
- **Error = rojo de marca.** No hay un rojo de error aparte.
- Rojo de marca = acción o estado activo. No lo uses para decorar.
- El texto solo usa colores de texto (`--ink`, `--muted`, `--subtle`, marca o estado), nunca de línea ni de fondo.
- Modo oscuro: nunca negro puro.
- Un color nuevo solo con motivo: se añade a esta tabla, a `:root` y a `tests/design-tokens.py` en el mismo cambio.

## 4. Tipografía

- Familia: `var(--sans)` = Author Variable → letra del sistema.
- **Escala** (lo escrito en CSS → lo que se ve, ×1,2 con mínimo 11,5): 10→12 · 11→13,2 · 12→14,4 · 13→15,6 · 14→16,8 · 16→19,2 · 18→21,6 · 22→26,4 · 26→31,2 · 32→38,4 px. No se usan otros tamaños (lo vigila `tests/design-tokens.py`).
- Pesos: 400 normal, 600 títulos de tarjeta y etiquetas, 700 cifras y títulos de pantalla. «Texto grande» pone todo en 700.
- **Los tamaños en `layout.css` no son los que se ven**: `make-large.py` los multiplica por **1,2** (mínimo 11,5 px) y, con «Texto grande», por 1,4 en negrita. Si quieres que algo se vea a 16 px, escribe ~13,4 px.
- Mensajes del chat y cuadro de respuesta: 17 px fijos (bloque `FINAL` de `make-large.py`).
- En el teléfono, los `input` y `textarea` deben medir ≥16 px reales para que iOS no haga zoom.

## 4 bis. Agora New App (ERP): medidas y atajos

Lo de arriba es de Ágora Mobile. El ERP (`Agora New App/`) **no** pasa por `make-large.py`: los tamaños escritos en CSS son los que se ven. Las medidas salen de la pantalla (2.11.6) y las vigilan `tests/tipografia.py` y `tests/atajos.py`. La escala está al final de `Agora New App/public_html/assets/agora-new.css` (bloque 2.11.5); no pongas tamaños propios en una pantalla.

**Letra:** Author (`Author-Variable.woff2`, en el repositorio y en el paquete del ERP). Solo los códigos usan letra de ancho fijo.

| Elemento | Escritorio (1280 px) | Teléfono (390 px) |
|---|---|---|
| Título del módulo (`h1`) | 28 px, 700, interlínea 1,15 | 24 px |
| Bajada del título | 13 px, 600 | igual |
| Título de sección (`secH`, `.t-sec`) | 20 px, 700 | 18 px |
| Título de panel | 16,5 px, 700 | igual |
| Texto normal | 14,5 px, interlínea 1,45 | igual |
| Celdas de tabla | 14 px | se leen como fichas |
| Botones de cabecera (`.btn`, «Descargar», «Editar Dashboard») | 13,5 px, 600; alto 36 px; relleno 7 × 16 px; píldora (radio 99 px); ícono y texto separados 7 px | igual |

**Tarjetas de cifras** (`.ag-resumen`, como «Resumen de hoy»):

| | Escritorio | Teléfono |
|---|---|---|
| Rejilla | 4 columnas, separación 14 px (en todos los tableros, también el Tablero comercial y «Resumen de hoy»; 2 entre 601 y 900 px) | 2 columnas, separación 10 px |
| Caja | relleno 18 · 18 · 16 px, radio 20 px | relleno 14 px |
| Rótulo y enunciado | 14 px, 650, a la izquierda (2.16.1; el resultado va centrado) | 13 px, a la izquierda |
| Descripción bajo el rótulo | 12,5 px, gris | 12 px |
| Cifra | 26 px, 700 | 22 px (20 px en la caja de Gestión Comercial) |
| Nota | 12,5 px, 400 | igual |
| Ícono | ninguno (2.12.8) | ninguno |
| Línea superior de cada cifra | 3 px azul `--ag-2`; al pasar, roja (`--ag-1`) con brillo (2.13.1) | igual (al tocar) |
| Botón «Editar» en cada cifra | solo la palabra, 26 px de alto, 12 px, gris oscuro sobre blanco con borde gris, radio 7; al pasar fondo rojo y letra blanca (2.13.1); arriba a la derecha | debajo de la cifra, centrado |

**Paneles (2.12.4):** relleno 20 × 24 px (16 en el teléfono) y radio 16 px, igual que todas las cajas. **Ritmo:** 16 px entre cajas seguidas; encabezado de sección con 32 px arriba y 12 px hasta su caja; 20 px del título del módulo a la primera caja. **Área de trabajo:** relleno 28 px (20 × 16 en el teléfono).

**Colores (2.12.3, reemplaza a 2.12.0):** solo vino y azul profundo con sus tonos (sin oro en gráficos ni íconos de módulos; verde y ámbar solo para estados).

**Colores (2.12.0):** solo la escala de Ágora del manual. Sin selectores de color en Apariencia ni por subcuenta. Las series de gráficos (asesores, fuentes, etapas) usan `--ag-1` a `--ag-7`: vino `#AD103C`, azul profundo `#282E49`, oro `#FABD4B`, vino claro `#D9708C`, azul medio `#6B7090`, vino oscuro `#7A0B2A` y gris `#B9BCC8` (en oscuro se aclaran).

**Selectores de período (2.12.0):** todos con la barra del Inicio (`.per`): fondo gris, opción elegida en blanco con sombra, punto verde (`pt-curso`) si incluye hoy, flecha y casita para volver. El Tablero comercial (Hoy, Ayer, 7 días…) y el mes de Rentabilidad ya la usan.

**Atajos en las tarjetas (criterio único, 2.11.6):**
- Si el dato de una tarjeta vive en otro módulo, la tarjeta lleva a ese módulo. El rótulo termina en un chevron («›», 14 px, que se mueve 2 px al pasar el cursor) y se toca la tarjeta entera.
- Si el módulo admite filtro, se abre con el filtro puesto. Por ejemplo, «Sin leer» abre la bandeja en «Sin leer» y «Ganadas» abre la pestaña de ganadas.
- Las tarjetas del propio módulo no llevan a ningún lado: no hay un chevron que no lleve a nada.
- Solo hay atajo si la persona puede abrir el módulo (`moduleAllowed`).
- Dónde se definen los destinos:
  - En los catálogos de «Editar Dashboard», con `ir: {mod, filtro, pestana, since, ayuda}`.
  - En el Tablero comercial, que viene de Mobile, con `TB_ATAJOS` (por rótulo).
  - La navegación es una sola función: `tarjIr`.

**Errores, reportes y depuración (ERP 2.19.0):**
- **Todo error que ve una persona tiene un código** `AG-ÁREA-NNN[letra]` del diccionario (`servidor/app/src/Core/Errores.php`) con su razón y «qué hacer». En pantalla se sigue mostrando el mensaje en lenguaje normal; el código va en «Reportar un problema» y en Agencia.
- **«Reportar un problema»** está en el menú de la cuenta (avatar), para todas las personas. Ventana: «¿Qué pasó?» y la lista de errores que se adjuntan (código en vino, mensaje, hora y referencia). Botón «Enviar reporte» con ícono de enviar. Confirmación con `toast` corto («Reporte enviado (R-12). Gracias.»).
- **Agencia → «Errores y reportes»** (solo dueños, ícono `warn`, también en el menú lateral de Agencia y en el Panel de control): resumen en 4 cifras (`agency-kpis`, sin «Editar Dashboard»), pestañas en píldora («Reportes del equipo», «Errores», «Diccionario»), filtros como en «Accesos con código». Cada reporte es un panel con su estado (Nuevo, Revisado, Resuelto), su texto y sus errores; cada error muestra el código en una etiqueta vino suave (`.er-cod`), la razón en negrita y «Qué hacer»; si coincide con un error guardado en el servidor, lo dice en verde y abre el «Detalle técnico» plegado.
- **Panel de depuración** (`?debug=1`, solo dueños; `?debug=0` o la × lo apagan): caja oscura flotante abajo a la derecha, letra monoespaciada de 12 px, con las últimas 12 consultas (tiempo en ámbar desde 1 s y en rojo desde 3 s o con error) y el último error. Es una herramienta, no parte de la interfaz: no sigue la escala tipográfica.
- **Copyright:** solo en el código (cabeceras y `LICENSE.txt`), nunca en pantalla.
- **Campana de notificaciones (2.20.0):** ícono `bell` en la barra de arriba, junto al historial, con un contador vino (`--ag-1`, 17 px, letra blanca de 10,5 px). Panel de hasta 380 px: «Notificaciones» y «Marcar todas como leídas»; cada aviso con título (13,5 px, más claro si ya se leyó), una o dos líneas de texto y la hora; un punto vino a la izquierda marca lo no leído. Lo nuevo también sale como `toast` corto.
- **Tutorial de bienvenida (2.21.0, ERP):** fondo oscuro `rgba(15,18,30,.58)` con un hueco de radio 12 alrededor de lo que se explica, borde vino de 2 px; tarjeta blanca de 360 px (radio 16, sombra suave) con «Paso X de N» (12 px, gris), título de 17 px, texto de 14 px y botones «Saltar» (texto gris), «Atrás» (borde) y «Siguiente»/«Terminar» (vino). En el teléfono la tarjeta va abajo a lo ancho, con 16 px de margen. Sin animación con «reducir movimiento».
- **«Lead perdido» (2.21.0, ERP):** botón rojo suave junto al verde de «¿Venta ganada?» (`--bad-bg` / `--bad`, al pasar el cursor rojo lleno con letra blanca), con «✕». La ventana usa el botón `btn-danger` «Dar por perdido» y «Cancelar».
- **Correos a clientes (2.20.0):** misma plantilla que los códigos (logo, caja blanca, radio 16) con un botón vino en píldora («Revisar y firmar el convenio», «Ver la factura») y el enlace escrito debajo por si el botón no abre. **Página pública de la factura** (`factura.html`): logo, «Factura N.º …» y la empresa, botón vino «Imprimir o guardar en PDF», y la factura en una caja con borde y radio 16; al imprimir sale solo la factura.
- **Quién envió (Bandeja, 2.19.1):** en cada burbuja saliente, abajo a la izquierda, un círculo de 22 px: iniciales en blanco sobre azul profundo (`--ag-2`) para una persona; ícono de automatización (dos nodos unidos y un rayo) en vino sobre vino suave para flujos, campañas, envíos masivos e integraciones; ícono de persona en gris si no se sabe quién. El nombre o el tipo va en el `title`.

### Navegación y perfil

- **Funciones de Agencia (2.48.4).** Una fila en Subcuentas abre el submódulo con el token y el correo de Ágora. La pantalla incluye el botón Volver a Agencia.

- **Tú y Agencia (2.48.2).** Tú presenta Cuenta, Preferencias, Accesos, Soporte y Estado del espacio en la misma página. Los datos personales se despliegan dentro de Cuenta. En Agencia, una fila cerrada por defecto agrupa las funciones de administración y carga correo y conexión al abrirse.

- **Cabecera y menú móvil (2.48.1).** La campana existente va al primer puesto y el encabezado prescinde de la marca en móvil. Hasta cuatro títulos pendientes se muestran en un carrusel manual. Más y Menú abren el panel sobre la barra flotante, con desplazamiento interno y búsqueda bajo demanda. Inicio usa la casa existente.

- **Barra móvil (2.48.0).** Orden del usuario: Conversaciones, Ventas, Inicio en el centro, Tú y Más (5 columnas fijas; hueco vacío si falta un módulo). Vidrio con desenfoque de 26 px, brillo en el borde superior, doble filo y lente con degradado de marca.
- **Barra móvil flotante (2.47.4).** Hasta 760 px, se separa de los bordes y respeta el área segura. Mantiene una altura mínima táctil de 48 px por destino y reserva espacio inferior para la página y sus avisos. Vidrio en ambos temas con desenfoque, saturación, reflejos de borde y una cápsula que sigue el destino activo. Usa fondo sólido cuando el navegador carece de filtro o el sistema pide reducir la transparencia. Sigue la preferencia de movimiento reducido. Conserva los SVG, etiquetas, permisos y destinos de subcuenta y Agencia.

- En móvil, Inicio, Conversaciones, Ventas, Tú y Más forman la barra inferior de la subcuenta. Ventas abre su submódulo y Más abre el menú de módulos, incluido Oportunidades. Las herramientas de Agencia conservan sus propios accesos.
- La cabecera muestra Ágora Digital App. En móvil, la campana y Atenea quedan separadas por 16 px. Atenea abre un menú con el agente, el manual y los tutoriales. En móvil, el perfil se abre desde Tú abajo. En escritorio, Tú aparece como acceso de texto.
- El menú «Tú» muestra una tarjeta con foto o iniciales, nombre y correo, y agrupa Cuenta, Preferencias, Accesos, Soporte y Estado del espacio. El tema y la opción de fijar el menú lateral están en Preferencias.

### Conversaciones

- **Cabecera.** En móvil y escritorio, Volver e identidad van antes de Llamar, Videollamada, Etiquetas y Ficha. La cabecera del chat y las listas de conversaciones y contactos usan el mismo avatar circular. Si hay una foto compatible, se muestra. Si falta o no carga, se muestran las iniciales. «Ampliar la conversación» aparece solo en la cabecera de escritorio.
- **Llamadas y avisos.** Llamar y Videollamada comparten los SVG del ERP y aparecen en chat y ficha. El icono sigue visible mientras se carga la ficha y si la consulta falla. Si falta teléfono se explica en el modal de Ágora. Videollamada muestra «Próximamente con integración Google Meet». El aviso de Atenea también usa ese modal y espera a que se cierre la ficha, otro diálogo o el tutorial. La ficha conserva sus transiciones y el indicador de carga.
- **Movimiento y contadores.** El chat anima sus secciones al entrar y los menús animan su apertura con las transiciones existentes. Se respeta Reducir movimiento. Los globos ajustan su ancho al número y lo centran. En Conversaciones, el número corresponde al alcance del usuario y se conserva al filtrar. El aviso con botón de reporte usa una tarjeta que cabe en móvil.
- **Mensajes.** Se usa una burbuja alineada al lado de cada participante. El círculo del remitente saliente queda a la derecha. El avatar entrante abre la ficha. El compositor usa el SVG de envío con el nombre accesible «Enviar mensaje». El filtro por asesor aparece a administración y dueños con acceso a toda la subcuenta.
- **Compositor.** Enter envía desde el cuadro de respuesta y Mayús + Enter inserta un salto de línea. El teclado móvil muestra la acción de envío si la admite. «Usar plantilla» va a la izquierda cuando el canal es WhatsApp. Le siguen el selector de canal, que mide al menos 44 px en móvil, y «+» a la derecha. El tutorial de Bandeja señala sus posiciones. El menú da acceso a notas, venta ganada, lead perdido y recordatorio. El recordatorio vencido se muestra en un modal del chat con «Reprogramar» y «Volver al chat». El aviso de las 24 horas indica el canal cuyo plazo venció y cómo continuar. Los SMS históricos se consultan desde Todas.

### Contactos

- **Escritorio.** La lista muestra Contacto, Etapa, Próximo recordatorio y Responsable en columnas fijas. Los filtros de seguimiento se aplican a los contactos cargados. El ejecutivo recibe sus contactos asignados y el filtro «Sin asignar» se reserva a quienes tienen ese permiso. Las etiquetas y las etapas usan fondos neutros.
- **Móvil.** La fila muestra el avatar, el nombre y el dato de contacto principal. «Ver más datos» revela el teléfono secundario, la empresa, el responsable y las etiquetas. «Volver» recupera los filtros, el modo y la posición en la lista.
- **Tutorial.** Contactos destaca los filtros de seguimiento o el interruptor de datos según el ancho de pantalla.

### Agencia móvil

- **Subcuentas.** Usa tarjetas blancas con los bordes, colores y SVG de Ágora. La franja de fondo neutro bajo el nombre muestra el importe guardado del plan, el pago recurrente equivalente al mes y la fecha de corte. El recuento de usuarios va debajo de la franja. El carrusel deja asomar la siguiente tarjeta y concentra el desplazamiento horizontal. Las flechas muestran la posición. «Ver lista» apila las mismas tarjetas y «Ver tarjetas» vuelve al carrusel. En ambos sentidos se ejecuta la animación existente `launch-in` durante 350 ms. Con «Reducir movimiento», el cambio es inmediato.
- **Búsqueda y filtros.** La lupa despliega el buscador y enfoca el campo. Al plegarlo se conserva la consulta y la lupa indica que sigue activa. Los filtros de estado quedan a la vista.
- **Funciones de Agencia.** Bajo las tarjetas hay un enlace al submódulo de token y correo. Las herramientas administrativas tienen sus propios accesos en el menú de Agencia.

## 4 ter. Agora New App (ERP): menú Inicio, nombres propios y sin repeticiones (2.41–2.45)

**Menú Inicio (2.45.0, adoptado de la versión del colega; reemplaza al menú de módulos .wm-* de 2.41.0).** Botón `#b-start` («Inicio», ícono `inicio`: cuadro de radio 4 dividido) a la derecha de la marca; en el teléfono, «Menú» (ícono `menu`, tres líneas) en la barra de abajo. Panel `#mi-panel` bajo el botón (`menu-inicio.js` / `menu-inicio.css`), ancho hasta 760 px, radio 16, sombra suave; en el teléfono ocupa el ancho con 8 px de margen.
- Arriba, el buscador en píldora (`#mi-q`): filtra por nombre, descripción y grupo; Enter abre el primero; flecha abajo pasa a la lista; Esc cierra.
- Cuerpo en recuadros (`.mi-box`): **Anclado** (cuadrícula de íconos con su nombre; «Editar anclados» para quitar, ordenar o anclar; se guarda por persona en `menu-anclado:<contexto>`), **Recientes** (dos columnas) y **Todo** (una caja por grupo con línea superior de 3 px de su color, el total de submódulos y «Ver los N»; se despliega al tocarla).
- **Comunicación interna** muestra «Próximamente» mientras esté apagada en esa subcuenta. Una vez activada se abre desde Inicio o desde Mensajes en la cabecera.
- Al pie, la persona (avatar, nombre, rol y subcuenta) y botones en píldora: «Volver a la agencia» (dueños con subcuenta abierta) y «Cerrar sesión» (rojo).
- **Ubicación (2.45.0):** texto plano a la derecha del botón: grupo (gris, enlace a su pantalla) / módulo (negro). El grupo no se muestra si se llama igual que el módulo; en el Inicio no hay ubicación. A 420 px o menos se oculta.
- **Inicio de agencia (2.46.0, del colega):** sin riel lateral, marco de 1400 px, tarjetas sin «Entrar», chips de estado con punto, «Descargar informe»; las conexiones (API de agencia y correo) en Centro de mando → «Conexiones de la agencia».
- **Cabecera (2.47.0).** «Buscar · Ctrl F» aparece en escritorio. Ctrl F o ⌘ F abre el buscador de Ágora. Al pulsarlo de nuevo, se cierra y se permite la búsqueda del navegador. «Mensajes» muestra el contador de Comunicación interna cuando el módulo está activo. La campana sigue mostrando los avisos generales.
- **Centro de mando de la subcuenta (2.47.0).** La portada vino lleva el isotipo, el resumen del día y la hora en vivo. Las tarjetas muestran el nombre, la descripción y el número de submódulos. Una novedad lleva su indicador durante 30 días o hasta que se abra.
- **Comunicación interna en móvil (2.47.0).** El chat abierto ocupa el espacio entre las barras y mantiene el compositor a la vista con el teclado. El pie de la aplicación queda oculto en la conversación. La hora y el estado de edición van al lado del mensaje. Las acciones de edición y borrado están en «⋯».
- **Entrada (2.47.0).** La tarjeta «Hola de nuevo» conserva correo, clave y acceso biométrico cuando está activo. «Continuar con Google» aparece cuando se configura su cliente. Los enlaces legales llevan a páginas públicas en construcción.
- **Agencia (2.47.0).** La cuadrícula ajusta cuántas tarjetas de subcuenta caben por fila. La guía de bienvenida permite marcar «No volver a mostrar».

**Cifras y tarjetas (2.45.0, del colega).** Cifra de tarjeta: 28 px (24 en el teléfono), peso 700, interlineado 1,1, tracking −0,015 em, números tabulares; rótulo 13 px peso 650; contexto 12 px gris. Cuadrícula: máximo 3 por fila (4 tarjetas = 2 + 2; la última fila se reparte el ancho), una sola caja con borde de 1 px, línea de 4 px arriba y abajo en azul profundo (`--ag-2`) y separaciones internas de 1 px; en el teléfono, una columna.

**«Fijar menú lateral» (2.41.1).** Interruptor en el menú de Usuario (avatar), justo debajo de los datos de la persona: fila `.ap-fijar` con ícono `sidebar`, el texto «Fijar menú lateral» y una línea gris de 12 px que explica el estado («Los módulos quedan a la izquierda.» / «Los módulos se abren desde el botón Inicio.»). El interruptor es el de Personalizar (`.pz-sw`): verde encendido, gris apagado. Cambia en el acto, sin recargar; se recuerda en ese equipo (`agora_menuModo`).

**Nombres propios (2.41.0) y quién apaga módulos (2.41.1).** Personalizar → Módulos:
- Cada grupo y cada módulo con un campo de texto encima del nombre (`.pz-nom`, máx. 40) y, debajo en gris, «En Ágora: …» con el nombre original. «Volver a los nombres de Ágora» como botón secundario.
- **Solo los dueños** ven el interruptor de cada módulo. A los demás, si está apagado, una etiqueta gris en píldora «Apagado» (`.pz-apagado`, 12 px, borde gris) y el texto de arriba lo explica: «Para encender o apagar un módulo, pídeselo a la agencia».
- El nombre propio se ve en el menú, arriba y en el Inicio; el código siempre usa `nombreOriginal()` cuando necesita el de Ágora.

**Sin morado (2.41.0):** el anillo de foco es `--focus: var(--brand)` (vino). Ningún morado en estados, gráficos ni íconos.

**Sin repeticiones (2.41.0):** una pantalla no dice dos veces lo mismo: ni un título igual al de la sección justo arriba, ni un subtítulo que repite el título, ni un panel que repite las tarjetas de arriba, ni dos botones iguales en la misma zona. Lo vigila `Agora New App/tests/redundancias.py` (todas las pantallas, cada rol, ordenador y teléfono); lo aceptado a propósito se anota en `tests/redundancias-permitidas.json`.

**Etapa en la ficha (2.42.0):** en la tarjeta de una oportunidad abierta (Bandeja y Contactos), la fila «Etapa» lleva una lista a la derecha (borde gris, radio 10, 13 px seminegrita, borde vino al pasar) en lugar del texto: la etapa nunca sale dos veces. Al guardar, «Etapa cambiada.» en gris bajo la ficha; un error en rojo bajo la tarjeta. En Contactos, la sección «Oportunidades» va debajo de los datos, con cada oportunidad en su caja (borde, radio 14).

**Observaciones en Contactos (2.43.0):** al final de la ficha, título «Observaciones», campo de texto a lo ancho (3 líneas, radio 12, borde vino al enfocar) y «Guardar observación» (botón principal, a la derecha, apagado sin texto). Debajo, cada observación en su caja (borde, radio 14) con el texto respetando los saltos de línea y la fecha en gris de 12,5 px; la más nueva arriba.

**Ventana «Instala Ágora» (2.44.0):** la misma forma que las de acceso biométrico y avisos (`.bio-prompt`): título, bajada de una línea, lista corta de ventajas (`.inst-ventajas`, 14,5 px) y pie con «Ahora no», «No volver a preguntar» (enlace gris subrayado, `.btn-link`) y «Instalar» (botón principal con ícono de descarga). En el teléfono el pie se parte en dos líneas si no cabe. **Opción dependiente** en formularios: `.fld-chk.fld-sub` (sangría de 28 px bajo la casilla de la que depende, 13,5 px; se esconde si la de arriba está desmarcada).

**Tutoriales (2.41.1):** Personalizar tiene el suyo. Todos terminan con «Tu cuenta», «Fijar menú lateral», «Acceso biométrico» y «Avisos en este equipo» (los que no aplican se saltan). El aspecto de la tarjeta es el de 2.21.0 (sección 4 bis).

## 4 quater. Agora New App (ERP) · Contratos y PDF

- **Automatización de firma.** En Agencia → Subcuentas → Administrar → Módulos, «Automatización de firma» abre un formulario con los flujos publicados de la subcuenta y un campo privado para la dirección del disparador. El detalle del documento indica si el correo salió y si la automatización recibió el enlace. Cuando se omite el disparo, indica qué dato de la ficha requiere revisión. Si se completó el correo principal, el resultado lo indica junto al estado de la automatización. «Enviar muestra para mapeo» está junto al campo de dirección y deja el resultado visible dentro de la ventana.

- **Desde Venta ganada.** La ficha se puede renombrar con la casilla de Cliente. «Observación para el convenio» indica que el texto aparecerá en el PDF de ASOCIM y queda visible para revisarlo al preparar el convenio.

- **StreamingNet.** En «Nuevo contrato de servicios» y «Editar contrato», los números de contrato, de factura o recibo y de abonado van bajo «Identificadores opcionales». Los campos se presentan vacíos inicialmente y muestran el valor guardado al editarlos. En el PDF se dejan en blanco las líneas del original si siguen vacíos. En la pantalla de firma solo aparecen los identificadores informados. Se conservan las ocho páginas del contrato y, al firmar, el certificado va en una hoja adicional.
- **Después de la firma (2.46.17).** Solo StreamingNet presenta «Editar identificadores» al ejecutivo con permiso de edición. El formulario tiene los tres datos opcionales. El PDF firmado sigue siendo la vista previa. Cuando los valores difieren, se ofrece «PDF administrativo sin firma» junto al PDF firmado y se señala su carácter administrativo en cada página.
- **ASOCIM.** El campo opcional «Observaciones» indica que el texto aparece en el PDF del convenio. El cuadro «OBSERVACIONES» va a la derecha del resumen de pago y antes de «CIERRE Y FIRMAS». Si la nota está vacía, se omite el cuadro. Se mantienen los saltos de línea, el texto largo se ajusta al ancho y el cuadro puede continuar en otra página para respetar el pie y las firmas.
- **Firma en ASOCIM (2.46.19).** El recuadro breve se alinea a la derecha, justo encima del pie de la primera página. Las firmas de la cláusula 9 y del cierre permanecen en sus respectivas secciones. El certificado se agrega al final.
- **Nombre en ASOCIM (2.46.8).** El formulario identifica al «estudiante o representante». Su nombre va en la cláusula inicial y en la columna «Estudiante/Representante». La columna «Por ASOCIM C.A.» identifica al ejecutivo.
- **Al abrir el formulario (2.46.9).** El nombre y los demás datos se rellenan desde la ficha seleccionada. El formulario permite corregirlos antes de crear el convenio.
- **Buscar contacto (2.46.21).** Mantener la animación mientras se consulta la cuenta o se espera turno. Mostrar las coincidencias que devuelve la cuenta. Si la lectura falla, conservar el término y el acceso a la carga manual en Contratos.
- **Leads entrantes sin asignar (2.46.34).** La tarjeta del Dashboard sigue el diseño de las cifras existentes. Se activa desde Editar Dashboard y queda oculta de fábrica.
- **Mensaje de Voz del Ejecutivo (2.46.32).** La cabecera del chat toma el nombre de la ficha del contacto. Durante la grabación, Bandeja muestra una onda vinotinto que responde al micrófono y un cronómetro. Después, la vista previa muestra el nombre de la grabación y los botones para descartarla o enviarla. La confirmación distingue la espera, la entrega y el rechazo.
- **Resumen y Bandeja en móvil (2.46.27).** El resumen usa el panel de la web con fondo blanco, bordes superior e inferior azules, filas separadas y valores centrados. Cada fila conserva su acción Editar. Los filtros de estado de Bandeja comparten un fondo blanco y el filtro seleccionado se distingue por un contorno vino.
- **Áreas táctiles en móvil (2.46.26).** En Inicio, Acceso reciente usa enlaces de 64 px de alto con la etiqueta completa y los SVG de la web. En Nuevo convenio, Oportunidades y Bandeja los controles principales tienen al menos 48 px y Buscar o Guardar tienen 52 px. La navegación y los módulos conservan su estructura.
- **Cambios de CRM (2.46.22).** El botón envía el cambio al confirmar y espera la respuesta. Si la cuenta pide esperar o rechaza el cambio, el formulario conserva los datos y muestra el motivo.
- **Venta ganada (2.46.25).** Al confirmar, la oportunidad toma el responsable del lead y queda ganada en la cuenta. El ejecutivo puede elegir una oportunidad abierta de un lead suyo desde el diálogo de cierre. El formulario muestra el vendedor correspondiente.
- **Eliminar usuario (2.46.24).** El diálogo pide elegir si se reasignan los leads creados en los últimos 14 días y luego resolver la operación de confirmación. Si se elige el reparto, muestra el total confirmado y las pausas de la cuenta. La baja termina después de la confirmación de la cuenta conectada. Los textos de la interfaz dicen «la cuenta» o «cuenta conectada».
- **Verificación.** Comprueba StreamingNet con los tres campos vacíos y con números escritos a mano, en escritorio y teléfono. En ASOCIM, compara el PDF con una nota de varias líneas y con el campo vacío. Verifica la vista previa, el PDF del enlace y el PDF firmado.

**Bandeja móvil (2.46.10).** Ocho conversaciones por página. Se distinguen las no leídas en vino y «Por responder» en ámbar. Desde 2.46.41, la cabecera compacta y el menú «+» siguen las reglas de la sección Conversaciones. Los mensajes ocupan el espacio central con sus fechas y desplazamiento propio. Los campos miden al menos 16 px y el chat se adapta al alto del área visible. Se conservan los SVG del ERP.

**Inicio, módulos y Agencia en el teléfono (2.46.7).** Los módulos se abren desde botones compactos de dos columnas con los SVG existentes. Los datos destacados toman el color de su sección, las descripciones y valores secundarios siguen visibles y los listados largos usan páginas. «Volver» tiene una zona táctil de 44 px. Los cambios se aplican hasta 600 px de ancho.

**Tarjetas móviles (2.46.10).** La cifra principal de Inicio ocupa una fila completa con fondo azul y vino. Las cifras secundarias y accesos aparecen en dos columnas de tarjetas independientes con la iconografía de Ágora. Los accesos a módulos y submódulos muestran su acento y una flecha, y los accesos recientes ocupan una cuadrícula compacta.

**Venta ganada (2.46.11).** El primer paso muestra debajo de los campos si hay una oportunidad duplicada o falta acceso al embudo. «Usar oportunidad existente» cambia la selección cuando hay una sola oportunidad abierta visible para ese embudo. «Continuar con la venta» confirma la selección.

**Editar ficha (2.46.14).** Nombre y Apellido son los campos editables. El estado aparece junto a la acción y la confirmación queda visible en la ficha. Al abrir o cerrar la ficha hay un desplazamiento breve con fundido. La edición y el retorno a la ficha usan una transición corta. La preferencia de movimiento reducido desactiva estas transiciones.

**Oportunidades → Ganadas (2.46.15).** El monto vendido tiene una tarjeta granate sobre las cifras secundarias en móvil. Cada venta separa título, responsable, fecha y monto. Los casos sin monto usan el color de advertencia. La lista muestra hasta ocho ventas por página.

**Llamar a un contacto (2.46.16).** Ícono de teléfono junto a las acciones comerciales del chat y en la cabecera de la ficha. El área táctil en móvil mide 44 px. Cuando la ficha no permite contactar o no tiene un número válido, el ícono se oculta.

## 5. Forma, espacio y toque

Valores con nombre (bloque «1.10.11 · Sistema de diseño» en `layout.css`):

| Variable | Valor | Uso |
|---|---|---|
| `--r-sm` | 8 px | Botones, campos, desplegables |
| `--r-md` | 12 px | Tarjetas |
| `--r-lg` | 16 px | Paneles (p. ej. «Más») |
| `--r-pill` | 999 px | Píldoras, chips |
| `--tap` | 44 px | **Toque mínimo** de todo lo que se pulsa (Apple 44, WCAG 2.2 pide 24) |
| `--ease` | `cubic-bezier(.22,.61,.36,1)` | Curva de todas las animaciones |
| `--shadow-sm` | `0 1px 3px #12151f1f` | Elementos pegados al fondo (chips, tarjetas elevadas) |
| `--shadow-md` | `0 8px 24px #12151f1f` | Menús desplegables, tarjetas flotantes |
| `--shadow-lg` | `0 16px 40px #12151f26` | Diálogos y paneles («Más») |

Las tarjetas normales no llevan sombra: borde `--line` y esquina `--r-md`.

Puntos de corte: **600 px** (teléfono: barra inferior, una columna), 850 px (barra lateral estrecha), 1200 px (paneles laterales). Se prueba a **360, 372, 390 y 412 px**.

## 6. Componentes y patrones

| Patrón | Cómo | Dónde verlo |
|---|---|---|
| Botón principal | `.primary` (fondo `--green`, texto blanco) | Enviar, Guardar |
| Botón secundario | `.secondary` (borde `--line`) | Editar ficha |
| Enlace de acción | `.link-button` (subrayado, rojo) | «Ahora no», «Ver la lista» |
| Barra de filtros | `.live-toolbar` con `<label>Nombre<select>` | Embudos (Embudo · Responsable · Etapa) |
| Desplegables | `<select>` nativo **siempre dentro de un `<label>` visible** con estilo `.live-toolbar select`. Nunca un `select` suelto sin estilo | Embudos, bandeja |
| Buscador | `<label class="search">⌕<input type="search">` | Conversaciones, Contactos, Oportunidades |
| Tarjeta | `.board-card2`: toda la tarjeta abre la edición; acciones en `.board-ic` (icono + texto) | Embudos |
| Lista | `.record-row` / `.conversation-item` con avatar de iniciales | Contactos, bandeja |
| Panel inferior | `#more-sheet`: fondo oscurecido + panel que sube | «Más» |
| Franja de aviso | `.push-banner` (avisos) / `.push-banner.install-banner` (instalar) | Arriba del contenido |
| Diálogos | `<dialog id="action-dialog">` con `#dialog-content` | Mi cuenta, novedades |
| Carga | `skeleton()` | Todas las listas |
| Vacío | Una frase que diga **qué pasa y qué hacer** («Todavía no tienes contactos asignados.») | — |

Navegación:
- Ordenador: barra lateral con todas las pantallas.
- Teléfono: barra inferior **fija, nunca se desliza**: Tablero, Conversaciones, Contactos, Oportunidades y, **solo para la propietaria**, «Más» (⋯) con Consumos, Conexiones y Ayuda. Pantallas nuevas de administración van a «Más».
- «Mi cuenta» está en el círculo de iniciales de arriba.

Iconos: SVG en línea, `viewBox="0 0 24 24"`, `stroke="currentColor"`, `stroke-width="1.7"`, extremos redondeados, `aria-hidden="true"`. Sin emojis como iconos.

## 7. Movimiento

Animaciones existentes (reutiliza antes de crear):

| Nombre | Efecto | Uso |
|---|---|---|
| `fade-up` | Sube 8–14 px y aparece | Bloques, diálogos, ficha en pantalla grande |
| `sk-in` | Igual, escalonado con `--i` | Listas y esqueletos |
| `slide-in-right` / `slide-in-left` | Entra de lado | Chat, ficha (teléfono) |
| `sheet-up` + `sheet-fade` | Panel desde abajo y fondo | «Más» (se invierten al cerrar) |
| `att-shimmer` | Brillo de carga | Esqueletos, imágenes |

Duraciones: 0,25–0,45 s con `var(--ease)`. **Toda animación nueva debe apagarse** en `@media(prefers-reduced-motion:reduce)`.

## 8. Texto (microcopia)

- Español neutro, tuteo, frases cortas. Verbos concretos («Enviar mensaje», «Mover a…», «Volver a mi cuenta»).
- Los errores dicen **qué pasó y qué hacer**, sin códigos técnicos ni nombres de servicios.
- Cifras con el formato de `format.js` (`1.730,50 $`).
- Nada de «Oops» salvo la pantalla de mantenimiento (ya existente).

## 9. Accesibilidad (obligatorio)

- Contraste de texto ≥ 4,5:1 (≥ 3:1 en texto grande y contornos de foco), en **claro y oscuro**.
- Toque ≥ `--tap` (44 px).
- Foco visible con teclado (contorno rojo de marca, no oro).
- `lang="es"`, cada campo con etiqueta, botones de solo icono con `aria-label`.
- Movimiento reducido respetado.
- Nada se sale del ancho de 360 px.

## 9 bis. Estados de interacción

| Estado | Cómo se ve | Regla |
|---|---|---|
| Reposo | Borde `--line-strong`, texto `--ink` | — |
| Encima (ratón) | Borde o texto en rojo de marca | Solo como ayuda: en el teléfono no existe |
| Pulsado | Se encoge al 97 % (`button:active`) | Se apaga con movimiento reducido |
| Foco (teclado) | Contorno de 2 px en rojo de marca, separado 2 px | Nunca quitar `outline` sin poner otro |
| Desactivado | Opacidad 50 % y cursor de espera | Los botones que envían algo se desactivan mientras esperan y vuelven si falla |
| Cargando | Esqueleto (`skeleton()`) o el texto del botón cambia («Cargando…», «Moviendo…») | Nunca una pantalla en blanco |
| Activo / elegido | Rojo de marca (texto o línea inferior de la pestaña) | Uno solo por grupo |

## 9 ter. Formularios y acciones

- Cada campo tiene una etiqueta visible encima. El texto de ejemplo no sustituye a la etiqueta.
- El tipo de campo ayuda al teclado del teléfono: `type="search"`, `type="email"`, `inputmode="numeric"` para montos.
- Las acciones que escriben en la cuenta llevan un identificador de petición (`requestId`): si se pulsa dos veces, solo se hace una vez. Mientras tanto, el botón se desactiva.
- Confirmar solo lo que no se puede deshacer o lo que descarta trabajo («Salir sin guardar»). Nunca preguntar «¿Seguro?» en acciones normales.
- Después de una acción, una confirmación breve: aviso flotante (`agora:toast`) o la línea de estado de la pantalla («Reserva sábado pasó a «Propuesta enviada»»).

## 9 quater. Listas, totales y vacíos

- La línea de estado bajo los filtros dice **cuántos hay y qué se muestra**: «120 contactos asignados a ti · se muestran 50, los más recientes primero».
- Si la lista está cortada, se dice («las más recientes») y se ofrece **Ver más** cuando se puede.
- Quien solo ve lo suyo lo lee en la propia línea («asignados a ti»), sin avisos aparte.
- Los vacíos distinguen entre «no hay nada» («Todavía no tienes contactos asignados.») y «no coincide» («Ningún contacto coincide con esa búsqueda.»).
- Un dato que la cuenta no dio se dice («La cuenta no devolvió este dato»). Nunca se muestra un 0 que parezca real.

## 9 quinquies. Roles: quién ve qué

| | Vendedor | Administrador de subcuenta | Propietaria |
|---|---|---|---|
| Pantallas | Tablero, Conversaciones, Contactos, Oportunidades | Igual | Igual + Consumos, Conexiones (en «Más» en el teléfono) |
| Datos | Solo lo asignado | Toda la subcuenta | Todas las subcuentas |
| Asignar, «Entrar como», mantenimiento | No | Asignar | Todo |

Al diseñar una pantalla, comprueba las tres vistas. En el ERP, «Entrar como» permite al dueño ver y usar los módulos de la persona elegida con su rol, permisos y alcance. La franja superior identifica a la persona y ofrece «Volver a mi cuenta». La auditoría muestra al dueño como autor e indica a quién representaba.

## 9 sexies. Pantallas y rutas

| Ruta | Pantalla | Archivo |
|---|---|---|
| `/tablero` | Tablero | `dashboard.js` |
| `/bandeja` | Conversaciones | `live-inbox.js` |
| `/contactos` | Contactos | `contacts.js` |
| `/oportunidades` | Oportunidades (Embudos · Ganadas) | `board.js`, `won.js` |
| `/ayuda` | Manual | `help.js` |
| `/consumos` | Consumos (propietaria) | `consumption.js` |
| `/conexiones` | Conexiones (propietaria) | `integrations.js` |
| `/conversations/<id>` | Abre una conversación (desde avisos) | `live-inbox.js` |

Las novedades pueden enlazar a cualquiera de las siete primeras.

## 9 septies. Imagen de antes y después

Antes de un cambio visual grande se muestra una imagen. El método usado hasta ahora:
- Playwright a 390 × 844 con datos inventados (los mismos de `tools/make-manual.py`).
- El cambio se aplica solo en la captura, sirviendo un CSS modificado con `page.route('**/assets/<archivo>.css', …)` o inyectando estilos con `page.add_style_tag`.
- La imagen pone «Hoy» y «Propuesta» lado a lado, en claro y en oscuro.

El repositorio no se toca hasta que se aprueba.

## 9 octies. Lista de comprobación antes de entregar

- [ ] `make-dark.py` y `make-large.py` ejecutados.
- [ ] `tests/design-tokens.py` en verde (paleta, escala y sombras).
- [ ] Claro, oscuro y «Texto grande» revisados.
- [ ] 360 y 412 px sin nada fuera del ancho (`tests/phone-fit-ui.py`).
- [ ] Toques ≥ 44 px, foco visible, movimiento reducido.
- [ ] Vendedor, administrador y propietaria revisados (o «Entrar como»).
- [ ] Textos en español, sin nombres técnicos ni de la plataforma; palabras del glosario (§13) y textos de referencia (§14).
- [ ] Si se ve en el manual: capturas y PDF regenerados.
- [ ] Versión, nota de actualización y roadmap.

## 10. Decisiones y pendientes

- **Hecho (1.10.11)**: esquinas y toque con nombre; monto en rojo de marca.
- **Hecho (1.10.12)**: sistema completo. 154 colores pasan a 18 de paleta (más los de canal), 28 tamaños de letra a una escala de 10 y 20 sombras a 3 niveles. Lo vigila `tests/design-tokens.py`.
- **Pendiente técnico**: las reglas usan los valores de la paleta escritos tal cual, no `var(--…)`, porque `make-dark.py` convierte colores literales. Pasar a `var()` exige que el modo oscuro defina cada variable; se puede hacer más adelante sin cambio visible.
- **Descartado**: animación «física» con muelles, grano/textura, asimetría decorativa, tira de chips de etapas, filtro «Sin monto» en Embudos.
- **Cabeceras de seguridad** (CSP, HSTS, frame-ancestors…): previstas en V2.1; la app no usa scripts en línea ni de terceros, así que la CSP puede ser estricta (permitiendo `style` en línea).

## 11. Cómo comprobar un cambio de interfaz

1. `python3 tools/make-dark.py && python3 tools/make-large.py`
2. Servidor y base de pruebas: `bash /tmp/mdb/up.sh` y `. /tmp/mdb/env.sh` (entorno de desarrollo).
3. `python3 tests/design-tokens.py` (paleta, escala de letra y sombras).
4. Pruebas de pantalla (Playwright, con datos simulados): `CHROMIUM_PATH=/opt/pw-browsers/chromium python3 tests/<nombre>-ui.py`. Imprescindibles tras tocar estilos: `phone-fit-ui.py` (ancho del teléfono y barra inferior), `mobile-ui.py`, `readability-ui.py`, `open-motion-ui.py`, `embudos-ui.py`.
5. Si cambia algo que sale en el manual: `python3 tools/make-manual.py` y revisar las capturas.
6. Versión nueva: `src/Installation.php` (VERSION), pie en `public/index.html`, `tests/integration.php`, nota en `deploy/native/UPDATE-x.y.z.md` y `docs/roadmap.md`.

## 12. Otros documentos

- `docs/roadmap.md` — estado, versiones y decisiones.
- `docs/brand.md` — identidad de marca.
- `docs/architecture.md` — arquitectura (servidor PHP, base de datos, sincronización).
- `deploy/native/UPDATE-*.md` — qué cambió en cada versión.

---

## 13. Glosario: una palabra para cada cosa

Usa siempre la palabra de la izquierda. Si un texto usa otra, se corrige.

| Palabra | Qué es | No digas |
|---|---|---|
| **Cuenta** / **subcuenta** | Cada negocio conectado (ASOCIM, UBA Line…). En pantalla, «subcuenta» cuando hay que distinguirla de la agencia | El nombre de la plataforma de origen, «location», «ubicación» |
| **Contacto** | La persona del cliente en la lista y la ficha | «Lead» (salvo en las cifras de leads), «registro», «cliente» como nombre de pantalla |
| **Lead** | Contacto **nuevo** en un periodo («Leads de hoy», «Mis leads de hoy») | Usarlo para cualquier contacto |
| **Conversación** | El hilo de mensajes con un contacto | «Chat» en textos (sí en el código) |
| **Oportunidad** | Una posible venta abierta | «Deal», «negocio» |
| **Embudo** | El recorrido de ventas con sus etapas | «Pipeline» |
| **Etapa** | Cada paso del embudo | «Fase», «columna», «stage» |
| **Ganada** / **venta ganada** | Oportunidad cerrada con éxito | «Cerrada», «won» |
| **Monto** | Lo que vale una venta | «Valor», «importe» (salvo en tablas de Consumos) |
| **Responsable** | La persona del equipo a quien está asignado algo | «Dueño», «owner», «agente» |
| **Asignado a ti** | Lo que es tuyo | «Asignado a tu usuario» (corregido en 1.10.13) |
| **Ficha** | La pantalla con los datos de un contacto | «Perfil» (el perfil es «Mi cuenta») |
| **Mi cuenta** | Ajustes personales (tema, texto grande, huella, sesiones) | «Perfil», «Ajustes» |
| **Avisos** | Notificaciones al teléfono | «Notificaciones push» |
| **Novedades** | Mensajes de la propietaria a todo el equipo | «Anuncios», «noticias» |
| **Propietaria** / **quien administra** | La administradora de Ágora | «Admin», «superusuario» |
| **Vendedor** / **equipo** | Las personas que usan Ágora para vender | «Agente», «usuario final» |

Nota: el manual dice «tus personas» en la introducción de Contactos. Es un uso expresivo aceptado solo ahí; en botones, estados y listas se dice siempre «contacto».

Las cabeceras de pantalla de `public/index.html` (rótulo, frase y subtítulo, `#page-title`) **están ocultas siempre** (`layout.css`: `.page-heading{display:none!important}`); el título visible es el de la barra de arriba.

## 14. Textos de referencia

Reutiliza estos textos tal cual. Si necesitas uno nuevo, sigue el mismo tono y añádelo aquí.

| Situación | Texto |
|---|---|
| Acción principal de enviar | **Enviar** · **Enviar mensaje** · **Enviar plantilla** |
| Editar | **Editar ficha** (contacto) · tocar la tarjeta (oportunidad) |
| Mover de etapa | **Mover a…** → «*Nombre* pasó a «*Etapa*».» |
| Cargar más | **Ver más** → mientras carga, «Cargando…» |
| Quitar filtros | **Quitar filtros** |
| Aplazar un aviso | **Ahora no** |
| Volver | **Volver a mi cuenta** («Entrar como») · flecha ← (atrás) |
| Cargando | «Cargando…» · «Cargando mensajes anteriores…» · «Moviendo…» · «Abriendo la ficha…» |
| Lista vacía (no hay nada) | «Todavía no tienes contactos asignados.» · «Esta cuenta todavía no tiene conversaciones.» |
| Lista vacía (no coincide) | «Ningún contacto coincide con esa búsqueda.» · «Nada coincide» (dentro de una etapa) |
| Total de una lista | «120 contactos asignados a ti · se muestran 50, los más recientes primero» |
| Dato que la cuenta no dio | «La cuenta no devolvió este dato» |
| Sin cambios al guardar | «No has cambiado nada todavía.» |
| Pausa por cuota | «*La lista* está en espera para respetar la cuota.» + reintentar solo |
| Sin permiso | «Tu usuario no tiene permiso para *consultar oportunidades*.» |
| Asignado a otra persona | «Este contacto está asignado a otra persona.» |
| Actuación («Entrar como») | «Estás actuando como [nombre]» · rol y subcuenta · «Volver a mi cuenta» |
| Responsable en la bandeja (solo quien ve toda la subcuenta) | «Responsable: Ana Ventas» · «Sin asignar» (rojo) · «Responsable: otra persona del equipo» |
| Hora de actualización | «Actualizado a las 10:00» (vendedor) · «Cifras de la cuenta · actualizado a las 10:00» (propietaria) |
| Instalar la app | «**Ágora no está instalada en este teléfono.** Instálala para abrirla con un toque y recibir un aviso cada vez que te escribe un cliente.» |

Botones: verbo en infinitivo y sin punto. Mensajes de estado: frase completa con punto.

## 15. Qué no hacer (y por qué)

| No | Por qué | Se hace así |
|---|---|---|
| Tiras de chips o barras que se deslizan de lado | Lo que no se ve no existe; en el teléfono se pierde | Desplegable con etiqueta (Etapa) o panel «Más» |
| `<select>` suelto, sin etiqueta ni estilo | Parece roto y distinto al resto | `<label>Nombre<select>` dentro de `.live-toolbar` |
| Barra de abajo con más de 5 botones o deslizable | Etiquetas pisadas, se pierde la pestaña activa | 4 pestañas + «Más» (solo propietaria) |
| Filtros que no sirven para la tarea de esa pantalla | Distraen | Ej.: «Sin monto» va en Ganadas, no en Embudos |
| Emojis como iconos | Cambian según el teléfono y abaratan | SVG de línea (§16) |
| Colores nuevos «parecidos» | Así se llegó a 154 | La paleta (§3); `tests/design-tokens.py` lo impide |
| Oro (`#fabd4b`) para texto o contornos | 1,7:1 sobre blanco, no se lee | Oro solo de fondo; texto en `--gold-ink` |
| Un 0 cuando falta el dato | Parece real y engaña | «La cuenta no devolvió este dato» |
| Contar «lo tuyo» filtrando entre los últimos de la cuenta | Salen menos de los que hay | Pedir a la cuenta ya filtrado por responsable |
| Nombres técnicos o de la plataforma en pantalla | Rompe la marca y confunde | Glosario (§13) |
| Mostrar códigos de acceso, tokens o claves a otra persona | Seguridad: permitiría entrar como otro | Gestionar el acceso y los dispositivos desde la cuenta propia |
| Animaciones sin versión «movimiento reducido» | Marean a algunas personas | `@media(prefers-reduced-motion:reduce)` |
| Muelles, grano, texturas, asimetrías decorativas | Herramienta de trabajo: prima leer rápido | Descartado expresamente |
| Pantallas en blanco mientras carga | Parece colgado | Esqueleto (`skeleton()`) |

## 16. Iconos existentes

Todos: SVG en línea, 24 × 24, trazo `currentColor` de 1,7–1,9, extremos redondeados, `aria-hidden="true"`. Copia el que exista antes de dibujar otro.

| Icono | Para qué | Dónde está |
|---|---|---|
| Tablero, Conversaciones, Contactos, Oportunidades, Consumos, Conexiones | Navegación | `public/index.html` (barra lateral) |
| Tres puntos (`DOTS`) | «Más» | `app.js` |
| Ayuda (`HELP_ICON`) | Ayuda en «Más» | `app.js` |
| Campana / campana tachada (`BELL`, `BELL_OFF`) | Avisos activos o no | `app.js` |
| Conversación, persona, flecha, chevron (`ICONS.chat/person/move/chevron`) | Acciones de tarjeta y plegar etapa | `board.js` |
| Calendario, flecha abajo | Selector de periodo | `dashboard.js` |
| WhatsApp, Instagram, Facebook, SMS, correo | Canal de cada conversación | `live-inbox.js` (`channelMarks`) |
| Chevron (`CHEVRON`) | Menú de canal | `live-inbox.js` |
| Atrás, ampliar, reducir, contacto (`UI_ICONS`) | Cabecera del chat | `message-view.js` |
| PDF, archivo (`ICONS`) | Adjuntos | `message-view.js` |
| Logo y marca | Cabecera, iconos de app | `public/assets/agora-logo.*`, `agora-mark.*`, `icon.svg`, `icons/` |

Pendiente: reunirlos en un solo archivo (`icons.js`) para no duplicarlos.

## 17. Capturas de referencia: así debe verse

Se regeneran con `python3 tools/make-manual.py` en cada versión que cambie algo visible (teléfono de 390 px, datos inventados). Si una pantalla tuya no se parece a esto, algo se ha roto.

| Pantalla | Captura |
|---|---|
| Conversaciones | `public/assets/manual/img/01-conversaciones.png` |
| Menú de canal | `public/assets/manual/img/02-canal.png` |
| Sin respuesta | `public/assets/manual/img/03-sin-respuesta.png` |
| Ficha de contacto | `public/assets/manual/img/04-ficha.png` |
| Ganadas | `public/assets/manual/img/05-ganadas.png` |
| Ventas sin monto (alerta) | `public/assets/manual/img/06-alerta.png` |
| Tablero | `public/assets/manual/img/07-tablero.png` |
| Tutorial (logo = ayuda) | `public/assets/manual/img/08-ayuda.png` |
| Mi cuenta | `public/assets/manual/img/09-perfil.png` |
| Embudos | `public/assets/manual/img/10-embudos.png` |

Faltan (no salen en el manual de vendedores): Consumos, Conexiones, «Más», «Entrar como» y modo oscuro.

## 18. Plantilla para proponer un cambio de interfaz

Copia esto en la conversación, la tarea o el PR:

```
### Problema
Qué falla o molesta, con captura si es posible. Quién lo sufre (vendedor / administrador / propietaria).

### Propuesta
Qué cambia, en una o dos frases. Qué se quita.

### Imagen
«Hoy» y «Propuesta» lado a lado (§9 septies). En claro y, si cambian colores, en oscuro.

### Impacto
- Roles: qué ve cada uno después del cambio.
- Teléfono 360–412 px: ¿cabe?
- Oscuro y texto grande: ¿revisado?
- Accesibilidad: contraste, toque de 44 px, movimiento reducido.
- Textos: ¿siguen el glosario (§13) y los textos de referencia (§14)?
- Manual: ¿hay que cambiar texto o capturas?
- Pruebas: cuáles cambian y cuál nueva lo vigila.

### Fuera de alcance
Lo que se deja para otro momento.
```

## 19. Datos de prueba

- **Nunca datos reales** de clientes en capturas, manual, pruebas ni imágenes de propuesta.
- Datos inventados para capturas y manual: `tools/make-manual.py` (personas, conversaciones, oportunidades, ventas, tablero). Reutilízalos para imágenes de antes y después.
- Pruebas de pantalla: cada `tests/*-ui.py` simula la cuenta con `page.route('**/api/**', …)`; no llaman a la plataforma de origen.
- Pruebas del servidor: `tests/*.php` contra una base MariaDB de pruebas, con la cuenta simulada (`GhlClient` con transporte falso). Crean y borran sus propios datos.
- Los correos de prueba terminan en `@example.test`; los teléfonos son de ejemplo.

- **Tarjetas (2.18.2):** contenido arriba (sin centrar en vertical); solo el resultado centrado, 28–36 px (26 px en teléfono). Línea superior de 4 px pegada al borde en todas las filas y línea de 4 px que cierra la caja abajo. Filtro del Dashboard: Ayer · Hoy · Otro periodo (selector de fechas).
- **Cifras (2.18.4):** el resultado llena la tarjeta: ocupa el alto libre, centrado; tamaño `clamp(30px, 100cqi·0,86 / (largo·0,54), 84px)` (teléfono 24–56 px). `--wgn` = largo de la cifra, lo pone widgets.js.
- **Filas (2.18.6):** si la última fila de una caja tiene menos tarjetas, se reparten el ancho por igual (la caja pasa a columnas×resto). Títulos y enunciados dejan 76 px al botón «Editar».
- **Cuadrícula (2.18.7):** las cajas de tarjetas van siempre a 4 columnas (2 en teléfono ≤700 px); los gráficos no.
- **Entrada (2.18.8):** `#ag-entrada` en `index.html` (estilo en `<head>`, marcado y guion al abrir `<body>`): fondo de la app, aro → estrella → letras (70 ms entre letras), línea fina; sale al estar lista la pantalla (0,9–7 s) con las dos mitades hacia los lados (0,72 s). `AgoraEntrada.mostrar()` la usa el inicio de sesión. Con reducir movimiento, solo se desvanece.
- **Entrada (2.18.9):** salida por piezas: cada `path/polygon` del logo grande vuela (WAAPI, 0,72 s, 35 ms entre piezas) a la misma pieza del logo visible (`#lg` al entrar; `#tb .brand` en la app). Fondo: se desvanece al entrar; en la app se recoge en círculo hacia el logo.
