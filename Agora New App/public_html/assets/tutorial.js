/* © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt. */
/* 2.43.0 · + paso «Observaciones» en Contactos.
   2.42.0 · + paso «Cambiar la etapa» en Bandeja y Contactos.
   2.41.1 · + Personalizar y el paso «Fijar menú lateral» del menú de usuario.
   2.21.0 · Tutoriales de bienvenida (pedido del usuario): un recorrido paso a paso por los módulos de atención (Bandeja, Contactos,
   Oportunidades, Tareas) y los comerciales (Dashboard, Gestión Comercial, Ventas). Se abre solo la primera vez que una persona entra
   a cada módulo en este equipo, y se repite desde el menú de la cuenta («Ver el tutorial de esta pantalla»).
   Cada paso ilumina una parte de la pantalla; si esa parte no está (por permisos o porque aún no cargó), el paso se salta.
   No cambia nada de la pantalla: solo mira y explica. agora-app.js llama a AgoraTutorial.alPintar(mod, usuario) desde paint(). */
(function () {
  'use strict';
  if (window.AgoraTutorial) return;
  const boton = t => ({texto: t});
  const claveCambiosChat = 'bandeja.chat.2.46.42';
  const claveCambiosContactos = 'contactos.directorio.2.46.45';
  const cambiosContactos = [
    {sel: '.contact-follow-filters', t: 'Seguimiento en escritorio', x: 'Filtra la lista por responsable o por seguimiento pendiente. Si tu usuario solo ve sus asignaciones, encuentras aquí tus propios contactos.'},
    {sel: '.contact-follow-heading', t: 'Datos de seguimiento', x: 'Consulta la etapa de la oportunidad, el próximo recordatorio y el responsable en la misma fila. Selecciona un contacto para ver su ficha.'},
    {sel: '.contact-extra-toggle', t: 'Ver más datos en móvil', x: 'Activa el interruptor para ver empresa, responsable y etiquetas en la lista. Toca una fila para abrir la ficha.'},
  ];
  const cambiosChat = [
    {abrir: '#live-list .live-conversation', sel: '.live-chat-more summary', t: 'Más acciones en el chat', x: 'Toca «+» a la derecha para abrir las notas, marcar una venta ganada o un lead perdido, programar un recordatorio. Las acciones dependen de tus permisos.'},
    {sel: '#live-template-toggle', dep: true, t: 'Plantillas de WhatsApp', x: '«Usar plantilla» está a la izquierda, junto al selector de canal. Aparece cuando eliges WhatsApp.'},
    {sel: '.live-chat-header', dep: true, t: 'Atajos del contacto', x: 'Arriba tienes Volver, la identidad del contacto y los accesos para llamar, gestionar etiquetas o abrir la ficha. En escritorio también puedes ampliar el chat.'},
  ];
  const PASOS = {
    navegacion: [
      {sel: '#b-ath', fuera: true, t: 'Atenea y ayuda', x: 'Abre Atenea arriba para elegir si quieres conversar con ella, consultar el manual o repetir un tutorial.'},
      {sel: '#tabbar', fuera: true, t: 'Navegación en móvil', x: 'En la barra inferior tienes Inicio, Conversaciones, Ventas y Tú. «Ventas» abre el submódulo directamente. En «Más» encuentras Oportunidades y el resto de los módulos.'},
      {sel: '#tabbar [data-nav-profile], #b-acct', fuera: true, t: 'Tu perfil está en Tú', x: 'En el teléfono, toca «Tú» abajo. Ahí están tu foto, tus datos y los accesos a Contactos, Ajustes y seguridad. En escritorio, «Tú» está en la cabecera.'},
    ],
    perfil: [
      {sel: '.pf-you .pf-avatar', t: 'Tu foto y tu nombre', x: 'Cambia la foto desde el círculo. Tus datos de acceso se editan en Datos personales.'},
      {sel: '.pf-you-links', t: 'Tu cuenta y tus accesos', x: 'Consulta tus contactos, tus ajustes o la ayuda desde los accesos que tienes habilitados. «Opciones» abre la apariencia y la configuración de este equipo.'},
      {sel: '#b-ath', fuera: true, t: 'Atenea y ayuda', x: 'Toca Atenea en la cabecera para conversar con ella, abrir el manual o repetir un tutorial.'},
    ],
    bandeja: [
      {t: 'Bandeja de conversaciones', x: 'Aquí llegan juntos los mensajes de tus clientes de WhatsApp, correo, Instagram y Facebook. Respondes desde aquí y queda todo en la cuenta.'},
      {sel: '#live-search', t: 'Buscar', x: 'Busca por nombre, teléfono o algo que haya escrito el cliente.'},
      {sel: '#view button', ...boton('No leídas'), t: 'Filtros rápidos', x: '«No leídas» muestra lo que nadie ha abierto. «Sin respuesta», las conversaciones donde el cliente escribió último y espera tu respuesta.'},
      {sel: '#live-advisor', t: 'Filtrar por asesor', x: 'Administración y los dueños pueden ver las conversaciones de un asesor de la subcuenta.'},
      {sel: '#live-channel-filters', t: 'Canales', x: 'Filtra por canal para ver solo los mensajes de WhatsApp, correo o redes. El historial de SMS se consulta desde «Todas».'},
      {sel: '#live-list', t: 'Tus conversaciones', x: 'Toca una para abrirla. Las que tienen mensajes sin leer llevan un número.'},
      ...cambiosChat,
      {sel: '#live-contact-toggle', dep: true, t: 'Ficha del contacto', x: 'Toca el círculo junto a un mensaje del contacto o el botón de la cabecera para abrir su ficha y consultar sus datos, etiquetas y oportunidades.'},
      {sel: '#live-reply', dep: true, t: 'Responder', x: 'Escribe tu respuesta, elige el canal y toca el icono de envío. El círculo a la derecha del mensaje identifica a quien lo envió.'},
      {abrir: '#live-contact-toggle', sel: '.live-profile-opportunities [data-op-etapa]', dep: true, t: 'Cambiar la etapa', x: 'En la oportunidad de la ficha, toca la etapa y elige la nueva: se guarda al momento en la cuenta. Para el valor, el responsable o el estado, usa «Editar oportunidad».'},
    ],
    contactos: [
      {t: 'Contactos', x: 'Consulta las fichas que tu usuario tiene permiso de ver. Si trabajas como ejecutivo, la lista reúne solo los contactos asignados a ti.'},
      {sel: '.mod-h button', ...boton('Nuevo contacto'), t: 'Nuevo contacto', x: 'Crea una ficha nueva con nombre, teléfono y correo.'},
      {sel: '#contact-search', t: 'Buscar', x: 'Busca por nombre, correo o teléfono.'},
      {sel: '.live-toolbar ~ * .agency-chip-btn, #records-layout .agency-chip-btn', t: 'Por fecha de entrada', x: 'Mira solo los que entraron hoy, en los últimos 7 o en los últimos 30 días.'},
      ...cambiosContactos,
      {sel: '#contact-results', t: 'La lista', x: 'Toca un contacto para abrir su ficha y usa «Volver» para recuperar la lista.'},
      {abrir: '#contact-results [data-contact]', sel: '#contact-record .record-header', t: 'La ficha', x: 'Consulta datos, etiquetas, oportunidades y notas. Desde aquí también puedes llamar, abrir la conversación o editar la ficha según tus permisos.'},
      {abrir: '#contact-results [data-contact]', sel: '#record-ops [data-op-etapa]', dep: true, t: 'Cambiar la etapa', x: 'En «Oportunidades», toca la etapa y elige la nueva: se guarda al momento en la cuenta.'},
      {abrir: '#contact-results [data-contact]', sel: '#record-nota', dep: true, t: 'Observaciones', x: 'Escribe aquí lo que conviene recordar de esta persona y toca «Guardar observación». Queda en la cuenta, con su fecha, arriba de las anteriores.'},
    ],
    oportunidades: [
      {t: 'Oportunidades', x: 'Cada posible venta, en su etapa del embudo. Lo que muevas aquí se mueve en la cuenta.'},
      {sel: '.opp-tabs', t: 'Embudos y Ganadas', x: '«Embudos» muestra lo que está en curso. «Ganadas», las ventas del mes; las que no tienen monto se completan ahí.'},
      {sel: '#board-pipeline', t: 'Embudo y etapa', x: 'Elige el embudo y, si quieres, una sola etapa.'},
      {sel: '#board-search', t: 'Buscar', x: 'Busca una oportunidad por nombre o por contacto.'},
      {sel: '.kanban', t: 'El tablero', x: 'Cada columna es una etapa, con cuántas hay y cuánto suman.'},
      {sel: '.kanban .board-ic', t: 'Acciones de cada oportunidad', x: 'Abre la conversación, la ficha del contacto o muévela a otra etapa.'},
    ],
    tareas: [
      {t: 'Tareas', x: 'Lo que cada persona tiene que hacer: llamadas, seguimientos, envíos. Se guardan en la cuenta.'},
      {sel: '.mod-h button', ...boton('Nueva tarea'), t: 'Nueva tarea', x: 'Crea una tarea con fecha, responsable y, si quieres, el contacto.'},
      {sel: 'main#app .cel', t: 'Cifras que filtran', x: 'Toca «Para hoy», «Vencidas», «Abiertas» o «Hechas» para ver solo esas.'},
      {sel: 'main#app select', t: 'Por responsable', x: 'Mira las tareas de una persona o de todo el equipo.'},
      {sel: 'main#app .tw', t: 'La lista', x: 'Ordena por columna, marca como hecha o abre el contacto.'},
      {sel: '.mod-h button', ...boton('Descargar'), t: 'Descargar', x: 'Bájala a Excel con los filtros que tengas puestos.'},
    ],
    comercial: [
      {t: 'Dashboard', x: 'Cómo va tu cuenta hoy: leads, conversaciones, tiempos de respuesta y ventas. Se actualiza solo.'},
      {sel: '#period-bar', t: 'Periodo', x: 'Ayer, Hoy u «Otro periodo» para elegir fechas.'},
      {sel: 'main#app .cel', t: 'Cada cifra', x: 'Si la cifra tiene una flecha, al tocarla te lleva a la lista que la forma. «Editar» cambia o esconde esa tarjeta.'},
      {sel: '.mod-h button, #period-bar ~ button', ...boton('Editar Dashboard'), t: 'Editar Dashboard', x: 'Elige qué cifras ver y en qué orden. Administración puede guardarlo para todo el equipo y agregar widgets propios.'},
      {sel: '#arp-dia', t: 'Operación del día', x: 'Lo que espera respuesta ahora mismo y de dónde vienen los leads.'},
      {sel: '.rep-sel', t: 'Dona, barras o cifras', x: 'Cambia cómo ves cada reparto. Administración y supervisión pueden tocar un nombre para ver el detalle.'},
      {sel: '#b-notif', fuera: true, t: 'Notificaciones', x: 'Aquí llegan los mensajes nuevos, los convenios firmados y lo importante de tu espacio.'},
    ],
    inicio: [
      {t: 'Gestión Comercial', x: 'El reporte del mes: ventas, cobros, metas y tendencia del año.'},
      {sel: '.mod-h button', ...boton('Descargar informe'), t: 'Descargar informe', x: 'El reporte completo listo para compartir.'},
      {sel: '.mod-h button', ...boton('Editar Dashboard'), t: 'Editar Dashboard', x: 'Elige qué cifras ver y en qué orden.'},
      {sel: 'main#app .cel', t: 'Las cifras del mes', x: 'Cada tarjeta dice qué mide. «Editar» cambia o esconde esa tarjeta.'},
      {sel: 'main#app button', ...boton('Editar gráficos'), t: 'Gráficos', x: 'Al final del módulo: elige qué gráficos ver.'},
    ],
    ventas: [
      {t: 'Ventas', x: 'Las ventas del mes, con sus cobros y lo pendiente.'},
      {sel: '.vg-tabs', t: 'Vistas', x: '«Ventas registradas» son las que se cargan en Ágora (por ejemplo, desde «¿Venta ganada?»). «Reporte del mes» viene del reporte importado.'},
      {sel: 'main#app .cel', t: 'Resumen', x: 'Cuántas ventas, cuánto suman y cuánto falta por cobrar.'},
      {sel: 'main#app button', ...boton('Agregar manual'), t: 'Agregar', x: 'Registra una venta a mano.'},
      {sel: 'main#app button', ...boton('Columnas'), t: 'Columnas', x: 'Elige qué columnas ver y en qué orden.'},
      {sel: 'main#app .tw', t: 'La tabla', x: 'Ordena y filtra por columna. Con «Descargar» la bajas a Excel.'},
    ],
    // 2.41.1 · Personalizar (pedido del usuario): nombres propios de módulos y grupos, y quién enciende o apaga módulos.
    personalizar: [
      {t: 'Personalizar', x: 'Aquí adaptas Ágora a tu negocio: las cifras del Inicio, cómo llamas las cosas y el nombre de cada módulo. Lo que guardes aquí lo ve toda la subcuenta.'},
      {sel: '.pz-tabs', t: 'Qué personalizar', x: 'Cada pestaña es una parte: Indicadores, CRM, Módulos y las demás. Abajo siempre ves si tienes cambios sin guardar.'},
      {abrir: '.pz-tabs [data-pz-tab="modulos"]', sel: '[data-pz-nombre^="grupos|"]', t: 'El nombre de cada grupo', x: 'Toca el nombre del grupo y escribe el que use tu negocio; por ejemplo, «Clientes y atención» → «Alumnos y atención». Así se verá en el menú de módulos.'},
      {sel: '[data-pz-nombre^="nombres|"]', dep: true, t: 'El nombre de cada módulo', x: 'Igual con cada módulo: «Ventas» puede llamarse «Matrículas». Hasta 40 letras. Si lo dejas vacío, vuelve el nombre de Ágora.'},
      {sel: '.pz-mod small', texto: 'En Ágora:', dep: true, t: 'El nombre de Ágora no se pierde', x: 'Debajo de un nombre propio queda «En Ágora: …», para que cualquiera sepa de qué módulo se trata (el manual y la ayuda usan el nombre de Ágora).'},
      {sel: '[data-pz-nombres-defecto]', dep: true, t: 'Volver atrás', x: '«Volver a los nombres de Ágora» quita todos los nombres propios de una vez. Recuerda guardar después.'},
      {sel: '[data-mod-on]:not(:disabled)', dep: true, t: 'Encender y apagar (solo los dueños)', x: 'Los dueños de la cuenta encienden o apagan cada módulo. Lo apagado desaparece del menú, del Inicio y de la búsqueda para toda la subcuenta. Administración solo cambia los nombres.'},
      {sel: '.pz-apagado', dep: true, t: 'Módulos apagados', x: 'Este módulo lo apagó la agencia. Si lo necesitas, pídele que lo encienda.'},
      {sel: '[data-pz-pie]', t: 'Guardar', x: 'Nada cambia hasta que tocas «Guardar cambios». «Descartar» deja todo como estaba.'},
    ],
  };
  // 2.32.0 · Al final de cada tutorial (pedido del usuario): el botón de usuario y, dentro, el acceso biométrico.
  // Si el navegador no tiene acceso biométrico, la opción no existe y el paso se salta solo.
  Object.values(PASOS).forEach(l => l.push(
    {sel: '#b-acct', t: 'Tu cuenta', x: 'Toca tu ícono de usuario para ver tus opciones: perfil, apariencia, ayuda, instalar Ágora, el acceso biométrico y los avisos.'},
    // 2.46.57 · En el teléfono no hay #b-acct (2.46.47): el paso señala «Tú» en la barra de abajo (salvo que el tutorial ya lo haga). En el ordenador la barra está oculta y el paso se salta.
    ...(l.some(p => String(p.sel || '').includes('data-nav-profile')) ? [] : [{sel: '#tabbar [data-nav-profile]', t: 'Tu cuenta', x: 'Toca «Tú» para ver tu perfil. En «Opciones» están la apariencia, el acceso biométrico y los avisos de este equipo.'}]),
    {abrir: '#b-acct', siHay: '#b-acct', sel: '.ap-fijar', t: 'Fijar menú lateral', x: 'Por defecto los módulos se abren tocando el nombre del módulo arriba. Si prefieres verlos siempre a la izquierda, enciende «Fijar menú lateral» aquí, en tu menú de usuario.'},
    {abrir: '#b-acct', siHay: '#b-acct', sel: '[data-biometria]', dep: true, t: 'Acceso biométrico', x: 'Actívalo aquí y entra a Ágora en este equipo con un toque, sin clave ni código. Tus datos biométricos nunca salen del equipo; puedes quitarlo cuando quieras.'},
    {abrir: '#b-acct', siHay: '#b-acct', sel: '[data-push]', t: 'Avisos en este equipo', x: 'Recibe en este teléfono o computadora los mensajes y leads nuevos que te tocan, aunque Ágora esté cerrada. Toca «Probar» para ver cómo llegan.'}));
  const clave = (u, mod) => `agora.tutorial.${u || 'x'}.${mod}`;
  const visto = (u, mod) => { try { return localStorage.getItem(clave(u, mod)) === '1'; } catch { return true; } };
  const marcar = (u, mod) => { try { localStorage.setItem(clave(u, mod), '1'); } catch {} };
  const autoPermitido = () => {
    try { return !navigator.webdriver || localStorage.getItem('agora.tutorial.auto') === '1'; } catch { return false; }
  };
  const visible = e => !!e && (e.offsetParent !== null || getComputedStyle(e).position === 'fixed') && e.getBoundingClientRect().width > 0;
  function buscar(p) {
    if (!p.sel) return null;
    const todos = [...document.querySelectorAll(p.sel)].filter(visible);
    if (!p.texto) return todos[0] || null;
    return todos.find(e => (e.textContent || '').trim().replace(/\s+/g, ' ').includes(p.texto)) || null;
  }
  let actual = null;
  function cerrar(terminado) {
    if (!actual) return;
    const {raiz, marca, usuario, alTeclado, alMover, medirChat} = actual;
    medirChat?.disconnect();
    raiz.remove(); document.removeEventListener('keydown', alTeclado, true); removeEventListener('resize', alMover); removeEventListener('scroll', alMover, true);
    marcar(usuario, marca); actual = null;
    if (terminado) try { window.dispatchEvent(new CustomEvent('agora:toast', {detail: 'Listo. Puedes repetirlo desde Atenea y ayuda.'})); } catch {}
  }
  function iniciar(mod, usuario, pasos = PASOS[mod], marca = mod) {
    if (!pasos || actual) return false;
    const raiz = document.createElement('div'); raiz.id = 'ag-tour'; raiz.setAttribute('role', 'dialog'); raiz.setAttribute('aria-modal', 'true'); raiz.setAttribute('aria-label', 'Tutorial');
    raiz.innerHTML = '<div class="tour-hueco"></div><div class="tour-card" tabindex="-1"><p class="tour-n"></p><h3></h3><p class="tour-x"></p><div class="tour-acc"><button type="button" class="tour-saltar">Saltar</button><span></span><button type="button" class="tour-atras">Atrás</button><button type="button" class="tour-sig">Siguiente</button></div></div>';
    document.body.appendChild(raiz);
    const hueco = raiz.querySelector('.tour-hueco'), card = raiz.querySelector('.tour-card');
    let i = 0, objetivo = null;
    // La lista se fija al empezar: los pasos que dependen de abrir algo (dep) se cuentan y, si al llegar no están, se saltan.
    // 2.46.57 · siHay: el paso solo cuenta si ese control está a la vista al empezar (en el teléfono no hay #b-acct desde 2.46.47 y el tutorial
    // anunciaba 16 pasos y terminaba en el 13, sin «Terminar»).
    const ps = pasos.filter(p => (!p.siHay || [...document.querySelectorAll(p.siHay)].some(visible)) && (!p.sel || p.abrir || p.dep || buscar(p)));
    const colocar = () => {
      const tel = innerWidth < 640;
      card.classList.toggle('tour-arriba', !!(tel && objetivo && objetivo.getBoundingClientRect().top > innerHeight * .5)); // 2.32.0: en el teléfono la tarjeta no tapa lo que señala
      if (!objetivo) { hueco.style.cssText = 'left:50%;top:50%;width:0;height:0'; card.style.cssText = tel ? '' : 'left:50%;top:50%;transform:translate(-50%,-50%)'; card.classList.toggle('tour-centro', true); return; }
      card.classList.toggle('tour-centro', false);
      const r = objetivo.getBoundingClientRect(), m = 6;
      hueco.style.cssText = `left:${r.left - m}px;top:${r.top - m}px;width:${r.width + 2 * m}px;height:${r.height + 2 * m}px`;
      if (tel) { card.style.cssText = ''; return; }
      const cw = card.offsetWidth, ch = card.offsetHeight;
      let top = r.bottom + 14; if (top + ch > innerHeight - 12) top = Math.max(12, r.top - ch - 14);
      let left = Math.min(Math.max(12, r.left + r.width / 2 - cw / 2), innerWidth - cw - 12);
      card.style.cssText = `left:${left}px;top:${top}px`;
    };
    const ir = async (n, paso = 1) => {
      if (n < 0) { n = 0; paso = 1; } if (n >= ps.length) { cerrar(true); return; }
      i = n; const p = ps[i];
      if (p.abrir && !buscar(p)) { const a = [...document.querySelectorAll(p.abrir)].find(visible); if (a) { await new Promise(r => setTimeout(r, 40)); /* 2.32.0: después del toque en «Siguiente», que si no cierra el menú recién abierto */ a.click(); for (let k = 0; k < 20 && !buscar(p); k++) await new Promise(r => setTimeout(r, 150)); } }
      objetivo = buscar(p);
      if (p.sel && !objetivo) { ir(n + paso, paso); return; }
      const pieChat = medirChat && document.querySelector('.live-chat-footer');
      if (pieChat) medirChat.observe(pieChat);
      if (p === cambiosChat[0] && marca === mod) marcar(usuario, claveCambiosChat);
      if (cambiosContactos.includes(p) && marca === mod) marcar(usuario, claveCambiosContactos);
      if (objetivo && !p.fuera) objetivo.scrollIntoView({block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'});
      card.querySelector('.tour-n').textContent = `Paso ${i + 1} de ${ps.length}`;
      card.querySelector('h3').textContent = p.t; card.querySelector('.tour-x').textContent = p.x;
      card.querySelector('.tour-atras').hidden = i === 0;
      card.querySelector('.tour-sig').textContent = i === ps.length - 1 ? 'Terminar' : 'Siguiente';
      setTimeout(colocar, 260); colocar(); card.focus({preventScroll: true});
    };
    card.querySelector('.tour-sig').onclick = () => ir(i + 1);
    card.querySelector('.tour-atras').onclick = () => ir(i - 1, -1);
    card.querySelector('.tour-saltar').onclick = () => cerrar(false);
    const alTeclado = e => {
      if (e.key === 'Escape') { e.preventDefault(); cerrar(false); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); ir(i + 1); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); ir(i - 1, -1); }
    };
    const alMover = () => colocar();
    document.addEventListener('keydown', alTeclado, true); addEventListener('resize', alMover); addEventListener('scroll', alMover, true);
    const medirChat = mod === 'bandeja' && typeof ResizeObserver !== 'undefined' ? new ResizeObserver(alMover) : null;
    actual = {raiz, mod, marca, usuario, alTeclado, alMover, medirChat};
    ir(0);
    return true;
  }
  /* Primera visita: espera a que la pantalla termine de cargar (sin entrada, sin esqueletos ni ventanas abiertas) y abre el recorrido. */
  let espera = 0;
  function alPintar(mod, usuario) {
    clearTimeout(espera);
    if (!PASOS[mod] || !usuario || actual) return;
    const repetido = visto(usuario, mod);
    if (repetido && mod !== 'contactos') return;
    const marca = repetido ? claveCambiosContactos : mod;
    if (visto(usuario, marca)) return;
    // Las pruebas automáticas no lo ven salvo que lo pidan (agora.tutorial.auto=1): así no tapa las demás pantallas.
    if (!autoPermitido()) return;
    let intentos = 0;
    const listo = () => !document.getElementById('ag-entrada') && !document.querySelector('main#app .sk, main#app [data-placeholder], #layer .scrim');
    const probar = () => { if (++intentos > 40) return; if (!listo()) { espera = setTimeout(probar, 500); return; } espera = setTimeout(() => { if (listo() && !visto(usuario, marca)) iniciar(mod, usuario, repetido ? cambiosContactos : PASOS[mod], marca); }, 900); };
    espera = setTimeout(probar, 600);
  }
  function alAbrirConversacion(usuario) {
    if (!usuario || actual || !autoPermitido() || !visto(usuario, 'bandeja') || visto(usuario, claveCambiosChat)) return;
    iniciar('bandeja', usuario, cambiosChat, claveCambiosChat);
  }
  window.AgoraTutorial = {iniciar, alPintar, alAbrirConversacion, hay: mod => !!PASOS[mod], activo: () => !!actual, modulo: () => actual?.mod || null, cerrar: () => cerrar(false)};
})();
