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

## Estándar vigente del ERP 2.49.7

### Interfaz

- Consulta `docs/DESIGN.md` para los tamaños, colores y patrones. `public_html/index.html` carga `criterio`, `patrones-base`, `patrones-capas`, `patrones-comercio`, `pulido`, `estandar` y `bordes` en ese orden después de `agora-new.css`. En una corrección de Ágora, ajusta la regla de `agora-new.css` con la especificidad necesaria. La incorporación de las hojas está registrada en `docs/decisiones.md`.
- Usa los SVG y componentes existentes. La tipografía Author, las variantes clara y oscura, los objetivos táctiles y el foco visible son parte del patrón. Las tarjetas de cifras conservan el relieve de sus líneas y el botón «Editar».
- La barra móvil de subcuenta reúne Conversaciones y Ventas a la izquierda, Inicio en el centro y Tú y Más a la derecha. Al abrir Más o Menú de Agencia, la barra inferior sigue disponible y el teclado aparece cuando se toca Buscar. El vidrio se concentra en la barra y atiende la preferencia de transparencia reducida.
- Campana arriba a la izquierda en móvil. «Notificación nueva» aparece junto a ella mientras haya avisos sin leer. En el panel solo se desplaza la lista y «Probar notificación» siempre aparece. Se habilita cuando los avisos están activos en ese navegador. Desde 2.49.8, la prueba espera la confirmación del equipo actual y muestra si no llega.
- La ficha de una conversación muestra el aviso de Atenea por mensajes enviados fuera de Ágora como un detalle plegable con un icono rojo. El historial visible consulta aproximadamente cada 3–4 s y atiende las pausas de la cuenta.
- «Tú» abre `/perfil`. Funciones de Agencia (`/agencia/funciones`) reúne la conexión y el correo. En Venta ganada se puede dejar el producto en blanco, con o sin catálogo.

### Comprobaciones

- Para la interfaz usa Chromium, con datos de prueba, a 390×844 y 1280×800 en claro y oscuro.
- Ejecuta `python3 tools/pruebas.py` para los cambios afectados. Antes de actualizar `main`, usa `--todas` y registra el alcance y las limitaciones de la comprobación de la entrega.
- Para los cambios de 2.49.7, las pruebas específicas son `tests/conversaciones-respuesta-activa.py`, `tests/notificaciones-panel.py` y `tests/venta-sin-catalogo.py`. `tests/navegacion-vidrio.py` comprueba la barra y el menú móviles.
