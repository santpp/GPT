# Refactorización · sitio de prueba aparte

Esta carpeta sirve para probar la versión refactorizada del ERP en un sitio propio, sin tocar `main` ni producción (mi.agoradigital.app y nueva.agoradigital.app).

## Qué se prueba

El paquete **`agora-new-app-2.46.62.zip`**, que está en la carpeta de arriba (`Agora New App/`) con su `.sha256`. Reúne seis versiones que `main` (2.46.55) todavía no tiene:

| Versión | Qué trae |
|---|---|
| 2.46.57 | Chat: Enter envía. Venta ganada: corregir el nombre en la cuenta. ASOCIM: observación precargada para el PDF (trabajo del colega) |
| 2.46.58 | Automatización de firma por subcuenta (trabajo del colega) |
| 2.46.59 | Regresión al día: las 125 pruebas en verde |
| 2.46.60 | El código de las pantallas, partido en archivos por módulo. En pantalla no cambia nada |
| 2.46.61 | Limpieza UI: tarjetas del Inicio sin texto de relleno, avisos más cortos, barras sin transparencias |
| 2.46.62 | Avisos que no se pierden: mensajes con respuesta automática o reasignados, leads tardíos, push con reintentos |

## Antes de empezar

1. En CyberPanel, crea el sitio **refactorizacion.agoradigital.app** (o el nombre que prefieras) con PHP 8.3 y SSL.
2. Crea una **base vacía** para ese sitio, con su usuario y su clave. Que no sea la base de producción.
3. **No le pongas cron.** Sin cron, el sitio de prueba no manda avisos, push ni correos por su cuenta y no duplica los de producción.
4. Sube esta carpeta y el ZIP al servidor. El guion busca el ZIP en esta misma carpeta o en la de arriba. También puedes indicarlo con `ZIP=/ruta/al.zip`.

## Preparar el sitio (un comando, como root)

```bash
bash preparar-prueba.sh /home/mi.agoradigital.app /home/refactorizacion.agoradigital.app BASE_DE_PRUEBA USUARIO_DE_PRUEBA
```

El guion pide la clave de la base de prueba y hace esto:

1. Comprueba el ZIP con su `.sha256`.
2. Copia la base de producción a la base de prueba (`mysqldump` en una sola transacción). Producción sigue funcionando, solo se lee.
3. Instala `public_html/` y `servidor/` del ZIP en el sitio de prueba. Respeta `.well-known/` (el SSL) y guarda una copia de lo que hubiera.
4. Escribe la configuración: la de producción, con la base de prueba y la nueva dirección. Quita la lista de dominios extra para que el sitio de prueba no se haga pasar por nueva.agoradigital.app.
5. Copia la llave de los tokens (`storage/motor-vault.key`), pone el dueño del sitio y reinicia el servidor web.

Lo probé aquí con una copia local: copió las 89 tablas y los 5 disparadores de Facturación. Además respetó `.well-known/`, escribió la base y la dirección nuevas, quitó los dominios extra y el sitio arrancó hasta pedir sesión.

## Cuidado: la cuenta es la real

El sitio de prueba usa las **mismas conexiones** que producción. Por eso:

- Lo que leas (contactos, conversaciones, oportunidades) es real.
- **Lo que escribas también va a la cuenta real:** mensajes, asignaciones, oportunidades ganadas, contactos nuevos. Para probar escrituras, usa un contacto de prueba.
- La conexión de producción **no se rompe**: los tokens son fijos y el sitio de prueba no los renueva.
- Ventas, facturas, contratos y ajustes que guardes quedan **solo en la base de prueba**.

## Qué revisar (ordenador y teléfono)

- [ ] Entrar con clave y código; probar «Recuérdame».
- [ ] Inicio: tarjetas de módulos sin descripción de grupo ni «N submódulos»; cifras correctas.
- [ ] Barra de arriba y barra del teléfono, sin transparencia; modo oscuro.
- [ ] Conversaciones: abrir un chat; Enter envía y Mayús + Enter salta de línea (enviar solo a un contacto de prueba).
- [ ] Venta ganada desde el chat: corregir el nombre y ver la venta en Ventas registradas.
- [ ] ASOCIM: nuevo convenio desde una venta, con la observación precargada; abrir el PDF.
- [ ] Contratos: en Agencia, la automatización de firma de una subcuenta (solo mirar, sin emitir a clientes reales).
- [ ] Contactos, Oportunidades, Tareas, Dashboard, Reporte del mes: abren sin errores.
- [ ] Facturación, Costos, Usuarios y roles, Personalizar: abren y guardan (todo queda en la base de prueba).
- [ ] Agencia: Subcuentas (carrusel y lista), Errores y reportes.
- [ ] Ventanas de instalar, acceso biométrico y avisos: textos cortos.
- [ ] Avisos (solo si el sitio de prueba tiene cron): escribir desde un contacto de prueba y ver que llega el aviso al responsable, también con respuesta automática.

Si algo falla, usa «Enviar reporte» en el mensaje de error o anota la pantalla y la hora: queda en **Agencia → Errores y reportes** del sitio de prueba.

## Cuando termine la prueba

- Si todo está bien, avísame y preparo la subida a `main` (solo con tu autorización).
- Para borrar el sitio de prueba, elimina el sitio y la base en CyberPanel. Producción no se ve afectada.
