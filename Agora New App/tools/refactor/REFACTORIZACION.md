# Refactorización de `agora-app.js` · bitácora

© 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados.

Qué se hizo, qué sirve, qué no sirvió y qué falta. Se actualiza en cada paso.

## Punto de partida (2.46.55, 12 dic 2026)

- `public_html/assets/agora-app.js`: **12.539 líneas** en un solo archivo, todo dentro de una función que se llama sola
  (`(() => { … })();`), más dos bloques sueltos al final (tablas como fichas en el teléfono y el visor `<agora-pdf>`).
- 1.093 sentencias de primer nivel, 965 nombres propios, 133 secciones con rótulo.
- Se carga como script clásico con `defer` en `index.html`, después de `agora-modulos.js` y antes de `widgets.js` y `menu-inicio.js`.
- Herramientas preparadas en 2.41.0 (sin aplicar): `mapa.js`, `verificar.js`, `html-igual.py`, `plan.json`.

## Herramientas

| Herramienta | Qué hace | Estado |
|---|---|---|
| `node tools/refactor/mapa.js` | Lee el archivo con el analizador de TypeScript y escribe `salida/PLAN.md`: módulos, estado compartido, pantallas envueltas, riesgos de orden | **Sirve** |
| `mapa.js --trozos` | Parte el archivo en orden (50 trozos) y comprueba que unidos dan el original byte a byte | Sirve como prueba del corte; **no se usa** para publicar (50 trozos intercalados no ayudan a mantener) |
| `mapa.js --modulos` | Módulos ES con `import`/`export`, setters y router | **No sirve todavía** (ver «Lo que no funcionó») |
| `mapa.js --clasicos` | **Paso 1 (2.46.56).** Un archivo por módulo en orden; lo que al cargar necesita algo de un archivo posterior pasa a `arranque.js`. Deja `salida/clasicos/MOVIDOS.md` con cada sentencia movida y su razón | **Sirve, aplicado** |
| `mapa.js --nombres` | Lista de nombres propios (para buscar choques con `window` y otros scripts) | Sirve |
| `tools/unir-app.py` | Une `fuente/app/*.js` en `public_html/assets/agora-app.js`; `--check` avisa si no corresponden | **Sirve, en uso** |
| `verificar.js` | Sintaxis, nombres sin definir, imports sobrantes, escrituras sobre imports | Sirve |
| `html-igual.py` | HTML de todas las pantallas con 3 roles × ordenador/teléfono, antes y después | Sirve |

## Paso 1 · aplicado en 2.46.56

**Cómo queda**

- La fuente del navegador vive en **`fuente/app/`**: `nucleo.js`, `agencia.js`, `contratos.js`, `personas.js`, `tablero.js`,
  `ventas.js`, `estudio.js`, `descargas.js`, `gestion.js`, `costos.js` y `arranque.js` (orden en `fuente/app/orden.json`).
- Cada archivo empieza con 3 líneas fijas: derechos, `"use strict";` y qué es.
- `public_html/assets/agora-app.js` **ya no se edita a mano**: lo arma `python3 tools/unir-app.py`, que pone los archivos en ese
  orden dentro de la misma función de siempre. `index.html`, `sw.js` y el servidor no cambian.
- `tools/package.py` se niega a empaquetar si `agora-app.js` no corresponde a la fuente.
- `arranque.js` lleva lo que necesita todos los módulos cargados, el arranque con `render();` y, después, los dos bloques
  que siempre corrieron al final (tablas como fichas y el visor `<agora-pdf>`). Lo nuevo va en su módulo, nunca después del arranque.

**Cómo se trabaja ahora**

1. Editar el archivo del módulo en `fuente/app/`.
2. `python3 tools/unir-app.py`.
3. Probar como siempre. Al cambiar de versión, el `?v=` de `consumption.js` está en `fuente/app/` (luego se une).

**Reglas del reparto**

- Cada sentencia va al módulo que dice `plan.json` según el rótulo de su sección y conserva su orden dentro del módulo.
- Si al cargar usa algo de un archivo posterior (directo, o dentro de una función que llama en ese momento, o en el callback de
  un `forEach`/`map`), se mueve a `arranque.js`.
- **Pantallas (`V.x`):** toda sentencia que al cargar lee o escribe `V.x` o algo suyo (`V.x.render = …`,
  `const r = V.x.mounted`) conserva su orden respecto a las demás que tocan `V.x`. Se mira con el analizador (lo de adentro de
  una función que no corre al cargar no cuenta). Las pantallas con nombre calculado (`V[tbVista(id)]`, crea las `tc_*`) se
  declaran en `plan.json` → `vistasCalculadas`; una `V[…]` no declarada conserva su orden respecto a todas.
- Lo que estaba fuera de la función principal (tablas como fichas, visor `<agora-pdf>`) va al final de `arranque.js`.
- El comentario al final de una línea se queda con su sentencia.

**Resultado del reparto (12 dic 2026, sobre 2.46.55)**

| Archivo | Líneas |
|---|---:|
| nucleo.js | 4.101 |
| agencia.js | 1.393 |
| contratos.js | 862 |
| personas.js | 1.335 |
| tablero.js | 1.138 |
| ventas.js | 847 |
| estudio.js | 637 |
| descargas.js | 328 |
| gestion.js | 1.338 |
| costos.js | 490 |
| arranque.js | 237 |

14 sentencias pasaron a `arranque.js` (lista y razón de cada una en `salida/clasicos/MOVIDOS.md` al regenerar): el arranque
(`let R = route()…`, instalación de la cuenta, `bootContratos/bootAgora` con `render()`), la vigilancia de `ws`, `rpVigilar`,
`vgInterceptar`, `TB_VIVO`, tres `AgoraTabla.alPintar`, la envoltura de `V.usuarios` y los dos bloques del final.

**Comprobaciones hechas**

1. **Ninguna línea perdida ni repetida:** las líneas del `agora-app.js` unido son exactamente las del original más la cabecera
   nueva (comparación de multiconjuntos de líneas: faltan 0, sobran 2 = cabecera y una línea en blanco).
2. **Sintaxis:** `node --check` sobre el archivo unido.
3. **`tests/fixes-24656.py`:** fuente y archivo corresponden, cabeceras, orden, arranque al final; dueña, administración y
   ejecutivo entran sin errores en ordenador y teléfono.
4. **HTML antes y después (`html-igual.py`):** 118 pantallas (3 roles × ordenador y teléfono × cada pantalla que el rol abre).
   Quedan 6 diferencias y ninguna es de la refactorización: «Última sesión» en Usuarios (las propias pruebas entran), una
   cifra en vivo de Comercial (comprobado: el original también da 0 % ahora), y dos carreras de tiempo que ya existían
   (en Productos y en la animación de Oportunidades la diferencia aparece en un sentido en una persona y en el otro en otra).
5. **Regresión completa:** ninguna falla nueva (detalle en «Regresión»).

## Regresión (12 dic 2026)

Se corrieron todas las pruebas de `tests/` con el archivo unido (2.46.56). Las que fallaron se repitieron con el
`agora-app.js` original de 2.46.55, en la misma base y con el mismo navegador, para separar lo nuevo de lo que ya fallaba.

- **Pasan con los dos archivos (20):** motor-puente (26), permisos (44), enlaces (13), tareas (15), redes, campanas,
  tarjetas, ventas-importadas, estudiantes, ui-estados, fixes-296 (26), facturacion (36), fixes-2117, consumos-reparto (24),
  fixes-2120 (40), fixes-2123 (23), fixes-2440 (37), fixes-24656 (22), botones-movil y entrar-como.
- **Fallan igual con los dos (18), en la misma comprobación y con el mismo mensaje:** contactos («Entraron hoy»),
  menu-principal, herramientas, graficos-gestion, costos-editar, facturacion-ui, fixes-2111, tipografia, atajos,
  fixes-2121, fixes-2190, fixes-2411, fixes-2450, fixes-2451, fixes-2460, agencia-movil, fixes-24610 y fixes-2466.
  Son pruebas que quedaron atrás de cambios de pantalla de versiones anteriores (barra móvil 2.46.47–2.46.49, Atenea,
  Inicio de agencia) o de los datos locales. Van a `FIXES-PENDIENTES.txt` (P-24656).
- **Fallas nuevas por la refactorización: ninguna.**

Cómo repetirlo: `scratchpad/qa/regresion.sh <pruebas…>` (11 s y `delete from agora_rate_limits` entre una y otra;
`CHROMIUM_PATH=/opt/pw-browsers/chromium` para las que lo piden). Para comparar con el original, copiarlo encima de
`public_html/assets/agora-app.js`, correr y después `python3 tools/unir-app.py` (el `--check` avisa si quedó el viejo).

## Pruebas al día y arreglos (2.46.59, 13 dic 2026)

Pedido del usuario: «Arregla tus pruebas. Arregla lo que no sirve (usa imports si ves necesario)». Se corrió cada prueba
aislada y, por cada falla, se buscó si era del producto o de la prueba.

**Fallas del producto que aparecieron (arregladas):**
- `/contactos/<id>` en una pestaña nueva no abría la ficha: la pantalla se monta dos veces y la primera, descartada, se
  llevaba la ficha pendiente (`agora-modulos.js`). Lo usan los avisos push de leads.
- «Entraron hoy» sumaba los contactos creados desde Ágora en las últimas 48 horas aunque fueran de ayer (`ContactDirectory`).
- Las fórmulas y widgets de un mes pasado mostraban los costos y la meta viejos hasta 10 minutos después de guardarlos
  (`agora_widget_cache`).
- Tutoriales en el teléfono: contaban los pasos del menú de la cuenta (no existe en el teléfono desde 2.46.47) y terminaban
  antes de lo anunciado, sin «Terminar» (`tutorial.js`, `siHay`).
- Carreras de la refactorización: el Dashboard pedía sus cifras dos veces, «Editar Dashboard» cambiaba de lugar y la entrada
  escalonada dependía de qué dato llegaba primero (diferencias que mostraba `html-igual.py`).
- Con un navegador automatizado se abrían solas las ventanas de biometría y avisos y tapaban las pruebas (como ya hacía el
  tutorial, ahora necesitan `localStorage agora.avisos.auto = '1'`).

**Fallas de las pruebas (puestas al día):**
- Pantallas que cambiaron después de escribirlas: barra móvil sin `#b-acct` (2.46.47; ayuda `tests/menu_cuenta.py`),
  «Venta ganada» en el menú «+» (2.46.41), cabecera `.live-chat-header`, tutorial desde Atenea, tablas por páginas en el
  teléfono, secciones plegadas de Agencia (2.46.35), cifras de 28 px y 3 tarjetas por fila (2.45.0), búsqueda vacía
  (2.46.21), monto rechazado por la cuenta (2.46.22), firma dibujada obligatoria (2.36.0).
- Base local: la subcuenta 1 es ASOCIM y la 2 StreamingNet (las pruebas viejas suponían ASOCIM = 2 y «Prueba SA» = 1).
  Widgets y reportes con datos de noviembre: las pruebas fijan `agora_periodo` y siembran costos o meta del mes y los
  devuelven al salir.
- Estado que se arrastraba entre pruebas: la cuenta simulada guarda todo en memoria y sus fechas salen del momento en que
  arranca. `scratchpad/qa/regresion2.sh` la reinicia antes de cada prueba (`REINICIAR_FAKE=cada`), con las variables de
  `tests/escenarios-fake.json` cuando la prueba necesita un escenario, y borra `app_state creados:*` (contactos «recién
  creados» que la cuenta nueva ya no tiene: su ficha no abría y arrastraba a Contactos, tutoriales y Venta ganada).
- Pruebas que no se podían repetir (nombres fijos, fórmulas que dejaba una corrida cortada) y valores por defecto de otro
  entorno (puerto 8091, ruta de la base, Chromium).

**Importaciones (paso 2): no se aplican por ahora.** El archivo unido funciona, `unir-app.py --check` y `package.py`
garantizan que corresponde a la fuente, y ninguna de las fallas de arriba venía de que fuera un solo archivo. Los módulos ES
exigen deshacer antes los círculos entre el núcleo y los módulos (ver «Lo que no funcionó», 1) y reordenar el arranque: mucho
riesgo sin beneficio para el usuario. Se retoma si un módulo necesita cargarse aparte o el núcleo se parte.

**Resultado final:** las 123 pruebas pasan. Corrida completa con `REINICIAR_FAKE=cada`: 115 en verde y 8 rojas, todas de
la prueba (avisos de Atenea que quedaban en la base, tablas por páginas, un tablero de widgets que dejaba otra prueba, texto
del tema, margen y neto sin los costos sembrados, botón de borrar equivocado). Repetidas tras arreglarlas, junto con las del
chat (por el cambio del aviso de Atenea con un navegador automatizado), quedaron en verde; dos ajustes más en esa repetición:
`fixes-2210` buscaba «Asignar» en toda la página y no solo en la cabecera, y `widgets-p7` no ponía meta al mes en curso (el
Inicio siempre avisa del mes en curso).

Al unir la rama con las 2.46.57 y 2.46.58 del colega (piloto de chat y venta ganada, enlace de firma al flujo) lo de esta
sesión pasó a 2.46.59 y se repitió la corrida completa: 125 pruebas (las 123 y sus dos nuevas) en verde; solo `fixes-2349`
buscaba el texto exacto de una línea que el colega reescribió.

## Núcleo partido (2.46.60, 13 dic 2026)

Pedido del usuario: «El núcleo es grande…». `nucleo.js` (4.006 líneas) pasa a ocho archivos, cortados por sus propias
secciones y **en el mismo orden**: nada cambia de lugar.

| Archivo | Líneas | Qué tiene |
|---|---|---|
| `nucleo-base.js` | 449 | utilidades, formatos, datos en memoria, rutas, lista de módulos, componentes comunes y capas |
| `nucleo-barra.js` | 563 | vistas, barra de arriba, cuenta y tema, menú de módulos, historial y campana |
| `nucleo-sesion.js` | 477 | Atenea, puentes de eventos con los módulos, arranque de la sesión y del espacio |
| `nucleo-resumen.js` | 286 | Resumen, Tareas y Auditoría |
| `nucleo-comercial.js` | 687 | tablero comercial heredado y Configuración mensual |
| `nucleo-puente.js` | 772 | puente con la agencia: textos, consumos, accesos, errores y reportes, Estudio, estado y borrado de subcuentas |
| `nucleo-venta-ganada.js` | 599 | detección del cierre, formulario de venta, vista de documentos |
| `nucleo-tablas.js` | 201 | menú de columna, «Agregar manual», arranque de sesiones y `AgoraHost` |

**Cómo se comprobó:** al unir, `agora-app.js` es idéntico al de 2.46.59 salvo la línea 3 (el comentario que lista los
archivos), así que el navegador ejecuta exactamente el mismo código. `node --check`, `unir-app.py --check` y
`tests/fixes-24656.py` (orden de carga y tope de 1.500 líneas por archivo) en verde.

**Por qué no se movieron funciones a los módulos:** fuera de su orden, una variable `const`/`let` del núcleo podría usarse
antes de existir (el mismo problema que impidió las importaciones). Cortar sin reordenar no tiene ese riesgo.

## Lo que no funcionó (y por qué)

1. **Módulos ES directos (`--modulos`).** Pasan la revisión estática (0 nombres sin definir), pero en el navegador la app no
   arranca: «Cannot access 'MODS' before initialization». Los módulos se importan en círculo (el núcleo usa tablas con
   pantallas de todos los módulos y los módulos usan el núcleo) y, con `import`, el navegador evalúa primero las hojas. Hace
   falta antes deshacer esos círculos (paso 2).
2. **Publicar 11 scripts separados en `index.html`.** El análisis dio pocos choques de nombres (8, todos inofensivos:
   `AgoraExcel`, `AgoraTabla`, `TablaEd`, `camposDe`, `AGORA_API`, `CONTRATOS_API` ya salen a `window` a propósito; `toast` es el
   id de un elemento; `when` es un método nuevo de los navegadores), pero entre un script y el siguiente el navegador puede
   ejecutar temporizadores, respuestas de red y promesas. En un teléfono lento, algo registrado por el núcleo podría correr antes
   de que exista lo de `arranque.js`. Por eso se descartó: un solo archivo unido no tiene ese riesgo.
3. **Los 50 trozos en orden (`--trozos`).** Correctos, pero los módulos quedan intercalados (el núcleo aparece en 11 tramos):
   no mejoran el mantenimiento.

4. **Analizar el archivo ya unido.** Después de aplicar, `mapa.js` volvió a leer `public_html/assets/agora-app.js`, que ya era
   el unido y reordenado: el análisis daba por bueno el orden nuevo y la app no arrancaba («Cannot read properties of undefined
   (reading 'render')»). Arreglo: `mapa.js` se niega a partir un archivo que diga «GENERADO por tools/unir-app.py»; para
   repetir el corte hay que darle el original de 2.46.55 (`git show`).
5. **Reconocer envolturas por texto.** La primera regla buscaba `V.x.render =` con una expresión regular y con una clave por
   propiedad: no vio que un bloque del núcleo envolvía `V.usuarios` (que se crea en personas.js). Se cambió por el analizador
   y una clave por pantalla.
6. **Juntar cualquier `V[…]` calculado con todas las pantallas.** Seguro pero excesivo: movía 31 sentencias a `arranque.js`
   (pantallas de Agencia incluidas). Se declaró el único caso (`V[tbVista(…)]` → `tc_*`) en `plan.json` y bajó a 14.
7. **Dejar los bloques del final en su módulo.** Tablas como fichas pasó a correr antes que `AgoraTabla` y cambió el orden de
   las clases de las tablas (`t-fichas xt-t`): sin efecto visible, pero distinto. Ahora van al final de `arranque.js`.

## Lo que falta

- **Paso 2 · importaciones (en pausa desde 2.46.59, ver arriba).** Deshacer los círculos (sacar del núcleo las tablas que nombran pantallas de los módulos, p. ej.
  `MODS` y el router), pasar a `import`/`export` con los setters del estado compartido (34 variables) y cargar como módulo.
  Entonces `unir-app.py` deja de hacer falta.
- ~~**Partir el núcleo**~~: hecho en 2.46.60 (ocho tramos seguidos, ver arriba). Mover funciones de un tramo a otro o a los
  módulos queda para cuando haya importaciones.
- ~~**Limpieza UI**~~: hecha en 2.46.61 (lo que queda, con su motivo, en `FIXES-PENDIENTES.txt` § Limpieza UI).
