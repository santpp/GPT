# Actualizar Ágora Mobile a 1.10.38 · Mobile «dormida»

Cambio: **Ágora Mobile deja de funcionar como app y lleva todo a Ágora (ERP) en https://mi.agoradigital.app**, que ya tiene su versión para el teléfono. No se borra ningún dato: la base de datos, la configuración y las conexiones quedan como están, por si hay que volver.

## Pasos

1. Hacer copia de la carpeta del sitio (por si hay que volver atrás).
2. Extraer `agora-update-1.10.38.zip` sobre las carpetas existentes, como siempre.
3. **Apagar las tareas programadas de Mobile** (cron): ya no hay nada que sincronizar ni avisos que mandar. En CyberPanel → Cron Jobs del sitio nueva.agoradigital.app, pausar o borrar la línea de `bin/` de Ágora.
   Los avisos automáticos que la cuenta aún mande a esta dirección se aceptan y se descartan (no generan reintentos). Si quieres, en la configuración de la app de la cuenta cambia la dirección de avisos a la del ERP.
4. Comprobar:
   - Abrir https://nueva.agoradigital.app/bandeja → debe ir a https://mi.agoradigital.app/bandeja.
   - Abrir https://nueva.agoradigital.app/ → debe ir a https://mi.agoradigital.app/.
   - `https://nueva.agoradigital.app/api/health` sigue respondiendo `{"status":"ok"}`.

## Qué cambia

- Cada pantalla de Mobile lleva a la misma del ERP: Bandeja → Bandeja, Contactos → Contactos, Oportunidades → Oportunidades, Tablero → Dashboard, Contratos → Contratos, Conexiones y Consumos → Ajustes. El resto, al inicio del ERP.
- **La app instalada en el teléfono** (la de «Añadir a pantalla de inicio») se borra sola: la próxima vez que se abra con internet, el navegador cambia su service worker por uno que borra las copias guardadas, se da de baja y abre el ERP. Desde ahí, cada persona instala el ERP (su menú «Instalar Ágora»).
- Las pantallas viejas que se queden abiertas reciben el aviso «Ágora se mudó a mi.agoradigital.app».
- Los avisos al teléfono de Mobile dejan de llegar (los del ERP están en pausa por decisión del producto).

## Antes de avisar al equipo

- **Cada persona necesita su usuario en el ERP**: el ERP no usa la entrada de Mobile. Invítalas en el ERP → Usuarios y roles → «Invitar persona» (les llega el correo para crear su clave) y revisa que queden enlazadas con su usuario de la cuenta (mismo correo).
- La app Android de Mobile (si alguien la tiene): al abrir, la página la lleva al ERP; según el teléfono, se abrirá en el navegador. Recomendado: desinstalarla e instalar el ERP desde el navegador.

## Para despertar Mobile

Volver a extraer `agora-update-1.10.37.zip` (el paquete anterior) sobre el sitio y volver a encender su cron. Los datos estaban intactos.
