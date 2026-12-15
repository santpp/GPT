# Plan · Soporte (mesa de ayuda con casos)

Estado: **plan, sin código** (14 dic 2026). Nombre de trabajo: **«Soporte»**. Cada solicitud se llama **«caso»**. Los nombres los decides tú (ver al final).

## Canales para una fase futura

- **Primero, WhatsApp a través de GHL.** Reutilizar el canal de Conversaciones y permitir crear o enlazar un caso desde el menú «+». Usar la seguridad y las plantillas aprobadas del envío existente. Las notas internas se guardan en Ágora.
- **Después, widget web.** Evaluar el widget de GHL incrustado en el dominio de cada subcuenta y conectar su conversación con la misma cola de casos. Ágora ya reconoce «Chat web» al leer el historial. Queda por implementar y probar el envío de respuestas por ese canal. Un widget nativo queda como alternativa si la integración no cubre el piloto.

## Qué es

Un módulo para recibir, ordenar y resolver las solicitudes de los clientes de una subcuenta, con un número de seguimiento, un responsable, plazos y un historial completo. Ejemplos: un representante de ASOCIM que pide una constancia o reclama un cobro, o un abonado de StreamingNet sin servicio.

**Diferencia con la Bandeja:** la Bandeja es la conversación (WhatsApp, Instagram, correo) y vive en la cuenta. Un caso es **un asunto con principio y fin**. Puede nacer de una conversación, pero tiene estado, prioridad, plazo y cierre, y vive en nuestra base. La Bandeja queda igual (decisión 2.45.0: «ATC queda como el nuestro»).

## El caso

- **Número** correlativo por subcuenta: `S-000123`.
- **Asunto, descripción, categoría** (lista editable por administración: «Cobros», «Constancias», «Servicio técnico»…) y **etiquetas**.
- **Cliente:** contacto de la cuenta (por su id, consultado en vivo por el servidor), con nombre, correo y teléfono.
- **Estado:**

  | Estado | Significado |
  |---|---|
  | Nuevo | Recién llegado, sin dueño |
  | Abierto | Alguien lo está trabajando |
  | En espera del cliente | El plazo se detiene |
  | En espera interna | Depende de otra área |
  | Resuelto | Se pregunta la satisfacción; se cierra solo a los 7 días |
  | Cerrado | No se reabre; se crea uno nuevo enlazado |
- **Prioridad:** baja, normal, alta o urgente.
- **Responsable** (una persona) y **equipo** (grupo de personas).
- **Origen:** manual, desde una conversación, formulario público, teléfono o correo.
- **Plazos:** primera respuesta y resolución por prioridad, con horario laboral y días libres de la subcuenta. Se muestran como «Vence en 2 h» o «Vencido hace 1 día».
- **Historial:**
  - **respuestas al cliente**, que salen por correo;
  - **notas internas**, que el cliente nunca ve;
  - **cambios**: estado, prioridad y responsable, con quién y cuándo.

## Cómo llegan los casos

1. **Manual:** «Nuevo caso» en el módulo (también por teléfono o en persona).
2. **Desde una conversación:** «Crear caso» en el menú «+» del chat de la Bandeja. Copia el contacto, el canal y los últimos mensajes como primera nota y enlaza la conversación. Todo pasa por nuestro servidor.
3. **Formulario público:** una página como `factura.html` (`soporte.html?s=<subcuenta>`) con el logo de la subcuenta.
   - Campos: nombre, correo, teléfono, categoría y descripción.
   - Protección: límite por IP, campo trampa contra robots y confirmación por correo antes de crear el caso.
   - El cliente recibe un **enlace de seguimiento** (como `agora_doc_links`: solo la huella, 90 días) para ver el estado y responder.
4. **Correo (fase 4):** si el cliente responde al correo del caso, su respuesta llega por la conversación de correo de la cuenta. El cron la reconoce por el número `S-000123` del asunto y la suma al caso. No hace falta un buzón propio.

## Respuestas y correo

- Las respuestas al cliente salen por la **subcuenta** con `MotorMobile::correoCliente()` (ya existe para convenios y facturas). Si la subcuenta no está conectada, salen por el Correo de Ágora.
- El correo lleva el número del caso en el asunto y un botón «Ver mi caso» con el enlace de seguimiento.
- **Respuestas guardadas (macros):** texto con variables (`{nombre}`, `{numero}`) que también puede cambiar el estado o la prioridad. Ejemplo: «Pedimos tu comprobante» deja el caso en «En espera del cliente».
- En pantalla nunca aparece el nombre del proveedor de la cuenta.

## Automatizaciones (cron, ya corre cada minuto)

- **Asignación:** por categoría, o por turnos dentro del equipo («round robin»), o manual.
- **Plazos:** aviso al responsable al 80 % del plazo y a supervisión al vencer (campana y push).
- **Cliente en espera:** recordatorio a los 3 días y cierre como resuelto a los 7, si no responde.
- **Encuesta:** al resolver, el correo pregunta «¿Cómo te atendimos?» (1 a 5 y un comentario) en la página pública.

## Cifras y reportes

Tarjetas con «Editar Dashboard»:
- casos abiertos y nuevos sin dueño;
- vencidos;
- tiempo medio de primera respuesta y de resolución;
- satisfacción;
- casos por categoría.

También: «Descargar» con la lista filtrada, gráficos al final del módulo y atajos de tarjeta (`tarjIr`) con el filtro puesto.

## Base de datos (migración nueva, idempotente, utf8mb4)

- `agora_casos`:
  - id, `tenant_id`, numero, asunto, descripcion, estado, prioridad, categoria;
  - `contact_id`, cliente (JSON: nombre, correo, teléfono), `owner_id`, equipo, origen, `conversation_id`;
  - vencimientos: `vence_primera` y `vence_resolucion`;
  - fechas: `primera_respuesta_en`, `resuelto_en`, `cerrado_en`, creado y actualizado;
  - version (conflictos de edición).
- `agora_casos_mensajes`: caso, tipo (`publico`, `nota`, `cliente`), autor, texto, enviado (correo sí o no y motivo), fecha.
- `agora_casos_eventos`: caso, quién, qué cambió (antes → después), fecha. Es la auditoría.
- `agora_casos_adjuntos`: archivos en `servidor/storage/casos/<subcuenta>/`, con descarga por ruta con sesión o enlace firmado.
- `agora_casos_macros` y `agora_casos_encuestas`.
- La configuración (categorías, equipos, plazos, horario, asignación) va en `agora_settings(t,'casos.*')`.

## Rutas y permisos

- Rutas:
  - `workspace/casos`: GET con filtros y POST.
  - `workspace/casos/<id>`: GET y PUT con versión.
  - `workspace/casos/mensaje`.
  - `workspace/casos/config`.
  - `workspace/casos/macros`.
  - `workspace/casos/desde-conversacion`.
- Públicas, sin sesión y con límites: `soporte-publico/formulario`, `/caso?t=`, `/responder` y `/encuesta`.
- Permisos:
  - Módulo `casos` en `Modulos::MODULOS` con `crear`, `editar`, `eliminar` y `descargar`, más `PLANTILLA` y `RUTAS`.
  - El **ejecutivo** ve los casos que tiene asignados (alcance propio, como Contactos).
  - Supervisión y administración ven todos.
  - Consulta solo lee.
  - Configurar plazos, categorías y macros es solo de administración (`manage()`).
- Se enciende en Agencia → Subcuenta → Módulos. Va en el grupo «Clientes y atención».

## Pantalla

- Archivo nuevo `fuente/app/soporte.js` y rutas `/soporte` y `/soporte/<id>`.
- **Lista:** vistas guardadas («Mis casos», «Sin dueño», «Vencidos», «Todos»), filtros, orden por vencimiento y, en el teléfono, fichas.
- **Caso:**
  - Escritorio: historial en el centro y datos a la derecha (estado, prioridad, responsable, cliente con enlace a su ficha).
  - Teléfono: datos arriba y plegables.
  - El cuadro de respuesta tiene dos pestañas, «Responder al cliente» y «Nota interna», con colores distintos para no confundirlas.
- **Configuración:** en el mismo módulo (criterio de edición): categorías, equipos, plazos, horario, asignación y macros.
- Tutorial y sección en el manual.

## Fases

1. **Casos básicos:** manual y desde la Bandeja, estados, prioridad, responsable, notas internas, respuestas por correo, lista y detalle, tarjetas. Subcuenta piloto.
2. **Cliente:** formulario público, enlace de seguimiento con respuesta del cliente y encuesta de satisfacción.
3. **Plazos y automatizaciones:** horario, plazos, avisos al 80 % y al vencer, asignación automática, macros, cierre automático.
4. **Correo de vuelta y reportes:** respuestas por correo que se suman solas al caso, reportes por categoría y persona, y gráficos.
5. **(Opcional)** Base de conocimiento: artículos públicos de ayuda que Atenea pueda sugerir al responder.

## Pruebas

- `tests/soporte-api.py`:
  - roles y alcance propio;
  - otra subcuenta (403);
  - conflicto de versión;
  - HTML inyectado;
  - transiciones de estado inválidas;
  - plazos con horario (fechas fijas).
- `tests/soporte-publico.py`: formulario con límite y trampa, enlace vencido o alterado, respuesta del cliente y encuesta una sola vez.
- `tests/soporte-ui.py`: 390 y 1280 px, crear desde la Bandeja con la cuenta simulada, nota interna invisible en la página pública.
- Cron con la cuenta simulada (`AGORA_GHL_FAKE`): avisos al 80 %, al vencer y cierre automático.
- Además: `errores-cobertura.py`, `permisos-plantilla.py`, `fixes-2190.py` y `redundancias.py`.

## Decisiones que necesito de ti

1. **¿Quién abre casos?**
   - (A) Los clientes de cada subcuenta ante su equipo, como en este plan.
   - (B) Además, las subcuentas ante la agencia (soporte de Ágora a sus clientes).

   Recomiendo empezar con A. B se arma después con el mismo módulo, usando la agencia como una cola más. Hoy «Enviar reporte» ya cubre los errores del sistema.
2. **Nombre en pantalla:** «Soporte», «Casos», «Mesa de ayuda» o «Tickets». Y cómo se llama cada solicitud.
3. **Canales de la fase 1:** ¿basta con manual y desde la Bandeja, o el formulario público entra desde el principio?
4. **Plazos de fábrica:** propongo primera respuesta y resolución por prioridad.

   | Prioridad | Primera respuesta | Resolución |
   |---|---|---|
   | Urgente | 1 h | 8 h |
   | Alta | 4 h | 24 h |
   | Normal | 8 h | 3 días |
   | Baja | 24 h | 5 días |

   Corren en horario laboral, de lunes a viernes, de 8:00 a 17:00. ¿Te sirven?
5. **¿Se deja rastro en la cuenta?** Por ejemplo, una nota en el contacto: «Caso S-000123 abierto». Recomiendo que sí, solo al abrir y al cerrar.
6. **Subcuenta piloto.** Sugiero ASOCIM por el volumen de consultas de representantes.
