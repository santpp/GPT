# Plan · Comunicación interna (mensajería del equipo)

Estado: **fase 1 hecha en ERP 2.46.63** (14 dic 2026). Se enciende por subcuenta en Agencia → Módulos; apagado sigue el «Próximamente» de 2.45.0–2.45.1. Decisiones aplicadas: directos privados para la administración; los dueños los leen en solo lectura con motivo y bitácora (pedido del usuario, 14 dic), nombre «Comunicación interna», retención 12 meses. Siguen las fases 2 a 4.

## Qué es

Un chat **del equipo**, dentro del ERP, para que la gente de una subcuenta y de la agencia hable entre sí sin salir de Ágora. No es la Bandeja: la Bandeja es con los clientes y vive en la cuenta. Esto es interno y vive **solo en nuestra base**: nada pasa por la cuenta.

- **Canales** de la subcuenta: «General» (se crea solo, están todos) y los que cree administración (ej.: «Ventas», «Cobranza»).
- **Mensajes directos** entre dos personas y grupos pequeños (hasta 8).
- **Canal con la agencia**: cada subcuenta tiene uno con los dueños («Agencia»), para avisos y dudas. Los dueños ven en su Inicio un solo lugar con los canales «Agencia» de todas sus subcuentas.
- Mencionar a alguien (`@Nombre`) y responder a un mensaje concreto.
- Contadores de no leídos en el menú, en la tarjeta del Inicio y en la barra del teléfono.
- Avisos en la campana y **push** al teléfono y al escritorio con lo que ya existe (`Notificaciones` + `Push`, 2.34.0).

**Fuera por ahora:** llamadas y videollamadas, mensajes de voz, compartir con clientes, conectar con apps externas de chat.

## Cómo encaja en lo que ya hay

| Pieza | Se reutiliza |
|---|---|
| Permisos | Módulo nuevo `comunicacion` en `Modulos::MODULOS`, `PLANTILLA` y `RUTAS`. En pantalla, `moduleAllowed('comunicacion')` |
| Encender o apagar | Agencia → Subcuenta → Módulos (2.35.0). Apagado, no existe para nadie en esa subcuenta |
| Avisos | `Notificaciones::crear` (campana) y `Push::entregar` (cron, ya corre cada minuto). Clave `chat:<canal>:<mensaje>` para no repetir |
| Burbujas, avatar | Las de la Bandeja (`.msg-*`, `contactAvatar`) para que se vea igual |
| «Entrar como» | Se puede **leer** como la persona, pero **no enviar** en su nombre (igual que biometría y dispositivos): 403 con motivo |
| Errores | Códigos `AG-COM-NNN` en `Errores.php`; rutas en `tests/rutas-api.json` |

**Entrega de mensajes:** sin servidor de tiempo real (OpenLiteSpeed + PHP no lo da sin piezas nuevas). Con el chat abierto, la pantalla pide lo nuevo cada 4 s (`?desde=<último id>`, respuesta vacía casi siempre). Con el chat cerrado, el contador va con la consulta de la campana (20 s) y el push cubre el resto. Es lo mismo que hace la Bandeja y aguanta bien el tamaño de las subcuentas actuales.

## Base de datos (migración nueva, idempotente, utf8mb4)

- `agora_chat_canales`: id, `tenant_id`, tipo (`canal`, `directo`, `agencia`), nombre, creado_por, archivado, fechas. Único por (`tenant_id`, nombre) en los canales.
- `agora_chat_miembros`: canal, persona, rol en el canal (`admin`, `miembro`), `ultimo_leido` (id de mensaje), silenciado. Único (canal, persona).
- `agora_chat_mensajes`: id, canal, autor, texto (máx. 4.000), `responde_a`, `editado_en`, `borrado_en`, `creado_en`. Índice (canal, id).
- `agora_chat_adjuntos` (fase 2): mensaje, nombre, tipo, tamaño, ruta dentro de `servidor/storage/chat/<subcuenta>/` (fuera de `public_html`; se descarga por una ruta con sesión).

## Rutas

- `workspace/chat/canales` GET (míos con no leídos) · POST (crear canal o directo).
- `workspace/chat/mensajes` GET `?canal=&desde=&antes=` · POST (enviar) · PUT (editar el propio, 15 min) · DELETE (borrar el propio; queda «Mensaje eliminado»).
- `workspace/chat/leido` POST `{canal, hasta}`.
- `workspace/chat/miembros` GET/POST/DELETE (administración del canal).
- `agency/chat` GET (los canales «Agencia» de todas las subcuentas, solo dueños).

**Reglas del servidor:** solo miembros leen y escriben; nunca se cruza de subcuenta; el texto se guarda tal cual y se muestra escapado; 30 mensajes por minuto por persona; una persona dada de baja sale de todos los canales (lo suma `UsuariosCuenta::baja`).

## Quién puede qué (plantilla de roles)

| | Ver y escribir | Crear canales | Archivar canales | Ver canales donde no está |
|---|---|---|---|---|
| Dueños (Master, Superadmin) | Sí | Sí | Sí | Solo «Agencia» (ver decisión 1) |
| Administración | Sí | Sí | Sí | No |
| Supervisor | Sí | Sí | No | No |
| Ejecutivo | Sí | No (sí directos) | No | No |
| Consulta | Leer y escribir | No | No | No |

## Pantalla

- Archivo nuevo `fuente/app/comunicacion.js` (en `orden.json`, antes de `arranque.js`); ruta `/comunicacion` en `.htaccess` y `dev-router.php`.
- Escritorio: lista de canales y directos a la izquierda, conversación a la derecha. Teléfono: lista y conversación en pantallas separadas, con Volver.
- Se quita el «Próximamente» del menú, el lateral y el Inicio cuando la subcuenta lo tenga encendido.
- Tutorial en `tutorial.js` (`PASOS.comunicacion`) y sección en el manual.

## Fases

1. **Mensajes (lo básico) · hecho en 2.46.63:** canales, directos, no leídos, campana y push, editar y borrar lo propio, móvil y escritorio. Encendido solo en una subcuenta piloto.
2. **Adjuntos y menciones:** imágenes y PDF (10 MB, tipos permitidos), `@Nombre` con aviso aunque el canal esté silenciado, responder a un mensaje.
3. **Canal con la agencia:** «Agencia» en cada subcuenta y la vista de dueños.
4. **Buscar y fijar:** búsqueda por texto en lo que la persona puede leer, mensajes fijados por canal, conservar o borrar mensajes viejos según la decisión 3.

## Pruebas

- `tests/comunicacion-api.py`: miembros sí y no, otra subcuenta (403), roles, «entrar como» (403 al enviar), HTML inyectado, límite por minuto, editar fuera de plazo, baja de una persona.
- `tests/comunicacion-ui.py`: 390 × 844 y 1280 × 800, enviar y recibir entre dos sesiones, contador de no leídos, sin desborde.
- Push: el método de `tests/fixes-2340.py` (descifra el aviso).
- Más `errores-cobertura.py`, `permisos-plantilla.py`, `fixes-2190.py` (cabecera) y `redundancias.py`.

## Decisiones que necesito de ti

1. **Privacidad:** ¿los dueños pueden leer canales y directos de las subcuentas? Mi recomendación: **no**. Solo leen el canal «Agencia» y los canales donde están. Los directos son privados.
2. **¿Con la agencia hablan todos o solo administración?** Recomiendo que en «Agencia» estén todos y que solo administración y dueños escriban. Los demás leen.
3. **¿Cuánto se guardan los mensajes?** Recomiendo 12 meses y los adjuntos 6 meses.
4. **Subcuenta piloto** para la fase 1.
5. **Nombre en pantalla:** «Comunicación interna» (como está) o algo más corto como «Equipo» o «Mensajes».
