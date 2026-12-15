# Contexto para Codex · Proyecto Ágora

Las reglas completas están en dos archivos. **Léelos antes de cambiar nada**:

- **`CLAUDE.md`**, en la raíz: reglas generales, Git, entregas y roadmap.
- **`Agora New App/CLAUDE.md`**: mapa del código del ERP, criterio de edición, lenguaje visual y pruebas.

Si algo de aquí choca con lo que pide el usuario, manda el usuario. Responde en español.

Lo esencial, por si solo lees esto:

- **El producto activo es el ERP** (`Agora New App/`). Mobile (la raíz) tiene el soporte terminado: no se toca.
- **El navegador nunca habla directo con la cuenta.** En pantalla nunca aparecen el nombre del proveedor, endpoints ni permisos técnicos.
- **Nada de secretos en Git.** No se suben `config.php`, `servidor/storage/`, tokens ni `tests/fake-ghl.log`.
- **La fuente de pantalla va en `fuente/app/`.** `public_html/assets/agora-app.js` no se edita a mano: se arma con `python3 tools/unir-app.py`.
- **Pruebas: `python3 tools/pruebas.py`.** Corre solo lo afectado por lo cambiado. `--todas` se usa solo antes de actualizar `main`.
- **Cada versión lleva:**
  - El número en todos los lugares que lista `Agora New App/CLAUDE.md`, paso 5.
  - Su línea en NOVEDADES, ERRORES, ANALISIS y `docs/roadmap.md`.
  - El ZIP con su `.sha256`; el anterior se borra con `git rm`.
- **Rama de trabajo: `ccr-78b82221-4a0crl`.** `main` solo se actualiza con la autorización del usuario.

## Hojas de estilo del colega · ERP 2.49.0 (aplicadas el 15 dic 2026)

**Ya están aplicadas.** Lo que sigue queda como referencia de cómo se hizo. Regla vigente: sus hojas dan el estilo pero no deciden qué partes existen. Las tres líneas de `criterio.css` que escondían el menú lateral, «Acceso reciente» y la línea de cada cifra están comentadas con «2.49.0 · Ágora: no aplica». Lo nuestro que sus reglas pisaban se recupera al final de `agora-new.css` (bloque 2.49.0), sin editar sus reglas de estilo.

**La decisión.** El usuario la tomó el 14 dic 2026, en el punto 9 de la revisión de la versión 2.51.0 del colega: «copiar sus hojas de estilo». Está anotada en `docs/decisiones.md` («ERP 2.47.0 · Lo del colega, parte 1»).

**Estado: aplicado en 2.49.0.** La carpeta de preparación (`tools/estilos-colega/`) se borró: las hojas viven en `Agora New App/public_html/assets/`. Lo que sigue describe cómo eran:

| Archivo | Qué es |
|---|---|
| `criterio.css` | Criterio visual unificado (2.40.0): una escala de texto, cifras, espacios y tarjetas para Agencia, subcuentas y módulos |
| `patrones-base.css` | Botones, insignias, chips, avatar, esqueleto, interruptor, control segmentado y estado vacío |
| `patrones-capas.css` | Ventana, hoja inferior, popup, tooltip, popover y aviso |
| `patrones-comercio.css` | Precio en cuotas, carrusel, comparar, confianza, pasos e insignia «Nuevo» |
| `pulido.css` | Máximo 3 tarjetas por fila y nunca una sola al final (4 = 2 + 2). Listas largas con «Ver más» |
| `estandar.css` | Tokens 8 pt (`--e-*`) que apuntan a las variables de marca. No cambia la paleta |
| `bordes.css` | Una sola línea por lado en cada caja, sin doble borde. Va de última y manda |
| `ecosistema-colega.css` | Solo referencia, no se carga. `aplicar.py` toma de aquí las flechas de orden de las tablas |
| `aplicar.py` | Copia las 7 hojas a `public_html/assets/`, las enlaza y aplica los ajustes de abajo |

Todas llevan ya la cabecera de derechos de autor.

**Cómo aplicarlo.** Desde `Agora New App/`, corre `python3 tools/estilos-colega/aplicar.py`. Ya se probó sobre una copia y aplica todo sin avisos. El guion hace esto:

1. **Copia y enlaza las 7 hojas.** En `index.html` las pone justo después de `agora-new.css`, en este orden: criterio, patrones-base, patrones-capas, patrones-comercio, pulido, estandar, bordes. Las enlaza con el mismo `?v=` y las suma al `SHELL` de `sw.js`.
2. **Hace tres ajustes chicos en nuestras hojas base:**
   - Algunas rejillas pasan de `repeat(auto-fit` a `repeat(auto-fill`:
     - en `diseno.css`: `.ag-tools-grid`, `.pf-links`, `.pal-row`;
     - en `ecosistema.css`: `.mg-mods`, `.mg-cards`, `.mg-modos`;
     - en `modulos.css`: `.sk-tiles`, `#integration-cards`, `.device-list`, `.esp-grid`.
   - Los íconos de `#view.ag` pasan a trazo 2.
   - Las flechas de orden y la lupa de las tablas quedan como las del colega.

Si `aplicar.py` imprime «NO ESTÁ», una regla de origen cambió desde que se preparó. Revisa esa línea antes de seguir.

**Lo que no se copia, y por qué:**

| Hoja del colega | Motivo |
|---|---|
| `bienvenida.css` | Es la entrada con video. El usuario dijo «NADA DE VIDEO» (punto 1) |
| `login-250.css` | La entrada ya tiene la suya, `assets/entrada.css` (2.47.0) |
| `cuenta.css`, `inicio-249.css` | Ya están al final de `agora-new.css`: menú «Tú» y Centro de mando (2.47.0) |
| `interno.css` | Buzón y Agenda tienen estilos propios (2.48.0). Aprobaciones no entra todavía (punto 7) |
| `oportunidades8.css` | Oportunidades no cambia por ahora (punto 8) |
| `patrones-nav.css` | Trae la paleta ⌘K y la hamburguesa. Ctrl K fue rechazado (hoy es Ctrl F) y la barra móvil es la nuestra |
| `experiencia-global.css`, `estandar-formularios.css`, `estandar-vistas.css`, `estandar-diseno.css`, `estandar-controles.css` | Dependen de archivos JS del colega que el ERP no tiene. `estandar-diseno.css` además usa desenfoque |

**Cuidado al aplicarlas.** Las 7 hojas se cargan después de `agora-new.css`, así que ganan en caso de choque. Comprueba que no pisen lo siguiente:

- **Barra móvil (2.48.0).** El usuario fijó el orden Conversaciones, Ventas, **Inicio al centro**, Tú, Más. Revisa `.tabbar`, `.tab-inicio`, `.tab-hueco` y el vidrio. El bloque del vidrio está al final de `agora-new.css`, con `prefers-reduced-transparency` → fondo sólido. Fuera de esa barra no hay desenfoque: la limpieza 2.46.61 lo quitó a propósito.
- **Lo de 2.48.1–2.48.3:**
  - la campana móvil arriba a la izquierda;
  - el menú Más sobre la barra;
  - `/perfil` como entrada única de Tú;
  - `/agencia/funciones`.
- **La escala de texto.** Hay dos reglas en juego:
  - la escala 2.11.5 de `agora-new.css`, que vigila `tests/tipografia.py`;
  - las cifras del colega adoptadas en 2.45.0: 28 px (24 en el teléfono), peso 700, máximo 3 por fila.

  `criterio.css` trae su propia escala. Si choca, manda lo que ya está decidido en `Agora New App/CLAUDE.md`, «Lenguaje visual».
- **Las tarjetas de cifras** siguen el estilo 2.12.8–2.13.1:
  - línea azul arriba que se vuelve roja al pasar el puntero;
  - botón «Editar» solo con la palabra;
  - sin íconos ni degradados.

  Lo revisan `tests/fixes-2126.py` y `tests/fixes-2123.py`.

**Cómo probarlo:**

1. Corre `python3 tools/pruebas.py`. Al cambiar un CSS entra el grupo «estilos».
2. Corre también `tipografia.py`, `fixes-2123.py`, `fixes-2126.py`, `fixes-2450.py` y `navegacion-vidrio.py`. Las pruebas de pantalla llevan `CHROMIUM_PATH=/opt/pw-browsers/chromium`.
3. Toma pocas capturas, solo de lo que cambió: Inicio, un módulo con tarjetas, una tabla, una ventana y la barra móvil. Revisa a 390×844 y a 1280×800, en tema claro y oscuro.

**Para cerrar la versión:**

1. Sube la versión a 2.49.0.
2. Anota en `docs/DESIGN.md` qué hojas se cargan y en qué orden.
3. Borra `tools/estilos-colega/` con `git rm`, porque las hojas ya viven en `public_html/assets/`.
4. Marca el punto 9 como hecho en `docs/decisiones.md`.
