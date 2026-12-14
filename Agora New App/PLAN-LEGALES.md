# Páginas legales · plan para llenarlas

Desde ERP 2.47.0 la entrada enlaza a cuatro páginas públicas. Hoy dicen «En construcción» (decisión del usuario, 14 dic 2026). Este plan dice qué lleva cada una y qué datos faltan. **El texto final lo aprueba el usuario (y, si lo decide, un abogado):** Claude solo prepara el borrador.

| Página | Archivo | Qué debe decir | Datos que faltan del usuario |
|---|---|---|---|
| Términos y condiciones | `public_html/terminos.html` | Quién presta el servicio; qué es Ágora (espacio de trabajo por subcuenta); cuentas y responsabilidades de la agencia y de cada usuario; uso aceptable; disponibilidad y mantenimiento; propiedad intelectual (software propietario, ver `LICENSE.txt`); límites de responsabilidad; suspensión y baja; ley aplicable y tribunales; cambios a los términos y fecha de vigencia | Razón social, RIF, domicilio, país y ley aplicable, correo de contacto legal |
| Política de privacidad | `public_html/privacidad.html` | Qué datos se tratan (cuenta, contactos de la subcuenta, mensajes, registros de acceso con IP y navegador, avisos push, biometría solo en el equipo); para qué; dónde se guardan y cuánto tiempo (los plazos ya están en el código: accesos 6 meses, errores 30 días, chat 12 meses, revisiones 3 años); con quién se comparten (la cuenta conectada, Google si se entra con Google, servicio de avisos del navegador); derechos de la persona y cómo ejercerlos; cookies (sesión, equipo de confianza); seguridad (claves cifradas, tokens cifrados) | Responsable del tratamiento, correo para solicitudes, país del servidor |
| Reembolsos | `public_html/reembolsos.html` | Cómo se cobra (plan mensual por subcuenta, fecha de corte); cuándo procede un reembolso y cuándo no; plazo para pedirlo; cómo se pide; qué pasa con los datos al dar de baja | Política comercial real (si hay reembolso parcial, plazos, moneda) |
| Contacto | `public_html/contacto-legal.html` | Correo y canal de soporte, horario, dirección para notificaciones legales | Correo, teléfono o WhatsApp de soporte, horario, dirección |

## Pasos

1. El usuario entrega los datos de la última columna.
2. Claude redacta los cuatro borradores en español claro, sin nombrar al proveedor de la cuenta («la cuenta»), y los muestra para revisión.
3. Con la aprobación, se reemplaza «En construcción» en cada archivo, se pone la fecha de vigencia y se anota en `NOVEDADES.md`.
4. Si se entra con Google en producción, la política de privacidad tiene que estar publicada antes de pedir la verificación de la pantalla de consentimiento en Google Cloud.
