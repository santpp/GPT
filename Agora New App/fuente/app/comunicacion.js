/* © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt. */
"use strict";
/* Ágora · módulo comunicacion. Fuente de public_html/assets/agora-app.js: se edita aquí y luego python3 tools/unir-app.py. */
/* =====================================================================================
   2.46.63 · Comunicación interna: el chat del equipo de la subcuenta (PLAN-COMUNICACION-INTERNA.md, versión 1).
   -------------------------------------------------------------------------------------
   Canales (todo el equipo; «General» siempre está) y mensajes directos (2 a 8 personas).
   Escritorio: lista a la izquierda y conversación a la derecha. Teléfono: lista → conversación.
   Pide lo nuevo cada 4 s mientras la pantalla está a la vista. Enter envía; Mayús + Enter, línea nueva.
   Servidor: Controllers/Comunicacion.php (rutas workspace/chat/*).
   ===================================================================================== */
const CHAT = {datos: null, activo: 0, msgs: {}, version: {}, hayMas: {}, timer: 0, ocupado: false, leido: {}, rev: {}};
const CHAT_PAUSA = 4000;
const chatIni = n => String(n || '?').split(/\s+/).filter(Boolean).slice(0, 2).map(x => x[0]).join('').toUpperCase() || '?';
const chatHora = iso => { try { return new Date(iso).toLocaleTimeString('es-VE', {hour: 'numeric', minute: '2-digit'}); } catch { return ''; } };
const chatDia = iso => {
  const d = new Date(iso), hoy = new Date(), ayer = new Date(Date.now() - 864e5), mismo = (a, b) => a.toDateString() === b.toDateString();
  if (mismo(d, hoy)) return 'Hoy'; if (mismo(d, ayer)) return 'Ayer';
  return d.toLocaleDateString('es-VE', {weekday: 'long', day: 'numeric', month: 'long'});
};
/* El texto se escapa y solo después se vuelven enlaces las direcciones https. */
/* 2.47.0 · Hora del último mensaje en la lista: la hora si es de hoy; si no, «Ayer» o la fecha corta. */
const chatCuando = iso => {
  if (!iso) return ''; const d = new Date(iso), h = new Date(); if (isNaN(d)) return '';
  if (d.toDateString() === h.toDateString()) return chatHora(iso);
  const ay = new Date(h); ay.setDate(h.getDate() - 1); if (d.toDateString() === ay.toDateString()) return 'Ayer';
  return d.toLocaleDateString('es-VE', {day: 'numeric', month: 'short'});
};
const chatTexto = t => esc(t).replace(/\bhttps?:\/\/[^\s<]+[^\s<.,;:!?)'"]/g, u => `<a href="${u}" target="_blank" rel="noopener noreferrer">${u}</a>`);
const chatCanal = id => (CHAT.datos?.canales || []).find(c => c.id === id) || null;
/* Dueños: los directos del equipo se pueden leer en una emergencia (solo lectura, con motivo y bitácora). */
function chatUnir(d) {
  const mios = new Set(d.canales.map(c => c.id));
  for (const r of d.revision || []) if (!mios.has(r.id)) d.canales.push({id: r.id, tipo: 'directo', nombre: r.nombre, revision: true, fecha: r.fecha, sinLeer: 0, leido: 0, ultimo: null});
  CHAT.datos = d; CHAT_SIN_LEER = d.sinLeer || 0; msjBadge();
}
const chatAncho = () => matchMedia('(min-width: 761px)').matches;

async function chatCargar() {
  const d = await agoraApi('workspace/chat/canales');
  chatUnir(d);
  const pedido = R.canal && chatCanal(R.canal) ? R.canal : 0;
  if (R.canal && !pedido) toast('Esa conversación ya no está disponible.');
  if (pedido) CHAT.activo = pedido;
  else if (!chatCanal(CHAT.activo)) CHAT.activo = chatAncho() ? (d.canales.find(c => c.general)?.id || 0) : 0;
  if (chatCanal(CHAT.activo)?.revision && !CHAT.rev[CHAT.activo]) CHAT.activo = 0;
  if (CHAT.activo && !CHAT.msgs[CHAT.activo]) await chatMensajes(CHAT.activo);
}
async function chatMensajes(id, {antes} = {}) {
  const lista = CHAT.msgs[id] || [], ult = lista.length ? lista[lista.length - 1].id : 0;
  const q = antes ? `&antes=${antes}` : ult ? `&desde=${ult}&version=${encodeURIComponent(CHAT.version[id] || '')}` : '';
  const r = await agoraApi(`workspace/chat/mensajes?canal=${id}${q}`);
  if (antes) { CHAT.msgs[id] = [...r.mensajes, ...lista]; CHAT.hayMas[id] = !!r.hayMas; return true; }
  let cambio = false;
  if (!ult) { CHAT.msgs[id] = r.mensajes; CHAT.hayMas[id] = !!r.hayMas; cambio = true; }
  else {
    const ids = new Set(lista.map(m => m.id));
    const nuevos = r.mensajes.filter(m => !ids.has(m.id));
    if (nuevos.length) { CHAT.msgs[id] = [...lista, ...nuevos]; cambio = true; }
    for (const c of r.cambios || []) { const i = CHAT.msgs[id].findIndex(m => m.id === c.id); if (i >= 0) { CHAT.msgs[id][i] = c; cambio = true; } }
  }
  CHAT.version[id] = r.version;
  return cambio;
}
function chatItem(c) {
  const on = c.id === CHAT.activo, av = c.tipo === 'canal' ? '#' : esc(chatIni(c.nombre));
  if (c.revision) return `<li><button class="chi-it ${on ? 'is-on' : ''}" type="button" data-chi-abrir="${c.id}" ${on ? 'aria-current="true"' : ''}>
    <span class="chi-av chi-av-rev" aria-hidden="true">${icon('lock')}</span>
    <span class="chi-it-tx"><b>${esc(c.nombre)}</b><small>${c.fecha ? 'Último mensaje: ' + esc(chatDia(c.fecha)) + ' · ' + esc(chatHora(c.fecha)) : 'Privado'}</small></span></button></li>`;
  const ult = c.ultimo ? `${esc(c.ultimo.autor)}: ${esc(c.ultimo.texto)}` : (c.tipo === 'canal' ? 'Sin mensajes todavía' : 'Escribe el primer mensaje');
  return `<li><button class="chi-it ${on ? 'is-on' : ''} ${c.sinLeer ? 'is-new' : ''}" type="button" data-chi-abrir="${c.id}" ${on ? 'aria-current="true"' : ''}>
    <span class="chi-av ${c.tipo === 'canal' ? 'is-canal' : ''}" aria-hidden="true">${av}</span>
    <span class="chi-it-tx"><b>${esc(c.nombre)}</b><small>${ult}</small></span>
    <span class="chi-it-r">${c.ultimo?.fecha ? `<time>${esc(chatCuando(c.ultimo.fecha))}</time>` : ''}${c.sinLeer ? `<b class="chi-n" aria-label="${int(c.sinLeer)} sin leer">${int(c.sinLeer)}</b>` : ''}</span></button></li>`;
}
function chatLista() {
  const d = CHAT.datos, canales = d.canales.filter(c => c.tipo === 'canal'), directos = d.canales.filter(c => c.tipo === 'directo' && !c.revision), rev = d.canales.filter(c => c.revision);
  const dueno = Array.isArray(d.revision) ? `<div class="chi-sec chi-sec-rev"><h2 class="chi-sec-h">Revisión de dueños</h2><button class="btn btn-sm" type="button" data-chi-bitacora>${icon('history')}Bitácora</button></div>
    <p class="chi-nota">${icon('lock')}Solo lectura. Cada apertura pide el motivo y queda en la bitácora.</p>
    <ul class="chi-ul">${rev.length ? rev.map(chatItem).join('') : '<li class="chi-vacio">Sin mensajes directos en esta subcuenta.</li>'}</ul>` : '';
  return `<div class="chi-sec"><h2 class="chi-sec-h">Canales</h2>${d.puede.canal ? `<button class="chi-nuevo" type="button" data-chi-canal>${icon('plus')}Nuevo canal</button>` : ''}</div>
    <ul class="chi-ul">${canales.map(chatItem).join('')}</ul>
    <div class="chi-sec"><h2 class="chi-sec-h">Mensajes directos</h2>${d.puede.enviar && d.personas.length ? `<button class="chi-nuevo" type="button" data-chi-directo>${icon('plus')}Nuevo mensaje</button>` : ''}</div>
    <ul class="chi-ul">${directos.length ? directos.map(chatItem).join('') : `<li class="chi-vacio chi-vacio-dm">${icon('chat')}<span>Aún no tienes mensajes directos.${d.puede.enviar && d.personas.length ? ' Toca «Nuevo mensaje» para escribirle a alguien del equipo.' : ''}</span></li>`}</ul>${dueno}`;
}
function chatBurbujas(id) {
  const lista = CHAT.msgs[id] || [];
  if (!lista.length) return `<p class="chi-vacio chi-vacio-chat"><span class="chi-vacio-ic">${icon('chat')}</span><b>Todavía no hay mensajes</b>Escribe el primero abajo.</p>`;
  let dia = '', prev = null;
  return (CHAT.hayMas[id] ? '<button class="btn btn-sm chi-antes" type="button" data-chi-antes>Ver mensajes anteriores</button>' : '') + lista.map(m => {
    const d = chatDia(m.fecha), sep = d !== dia ? `<p class="chi-dia"><span>${esc(d)}</span></p>` : '';
    const seguido = !sep && prev && prev.autor === m.autor && !prev.borrado && (new Date(m.fecha) - new Date(prev.fecha)) < 5 * 60e3;
    dia = d; prev = m;
    /* 2.47.0 · Editar y Eliminar salen del botón «⋯» (ya no como enlaces subrayados en cada burbuja). */
    const acc = m.editable ? `<button class="chi-mas" type="button" data-chi-mas="${m.id}" aria-label="Opciones del mensaje" aria-expanded="false">${icon('more')}</button>
      <span class="chi-acc"><button class="chi-acc-b" type="button" data-chi-editar="${m.id}">${icon('edit')}Editar</button><button class="chi-acc-b is-bad" type="button" data-chi-borrar="${m.id}">Eliminar</button></span>` : '';
    const meta = `<span class="chi-meta">${m.editado && !m.borrado ? '<small class="chi-ed">editado</small>' : ''}<time datetime="${esc(m.fecha)}">${esc(chatHora(m.fecha))}</time></span>`;
    return `${sep}<div class="chi-m ${m.propio ? 'is-mio' : ''} ${seguido ? 'is-seguido' : ''}" data-chi-m="${m.id}">
      ${m.propio || seguido ? '' : `<span class="chi-av chi-av-sm" aria-hidden="true">${esc(chatIni(m.nombre))}</span>`}
      <div class="chi-b ${m.borrado ? 'is-borrado' : ''}">${seguido || m.propio ? '' : `<p class="chi-quien"><b>${esc(m.nombre)}</b></p>`}
        <p class="chi-tx">${m.borrado ? (m.original != null ? `<small class="chi-ed">Eliminado por su autor · solo lo ven los dueños</small>${chatTexto(m.original)}` : 'Mensaje eliminado') : chatTexto(m.texto)}</p>${m.versiones?.length ? `<button class="chi-lnk" type="button" data-chi-versiones="${m.id}">Ver versiones</button>` : ''}${meta}</div>${acc}</div>`;
  }).join('');
}
function chatPanel() {
  const c = chatCanal(CHAT.activo), d = CHAT.datos;
  if (!c) return `<p class="chi-vacio chi-vacio-chat"><span class="chi-vacio-ic">${icon('chat')}</span><b>Elige una conversación</b>Un canal para todo el equipo o un mensaje directo.</p>`;
  const sub = c.revision ? 'Revisión de dueños · solo lectura' : c.tipo === 'canal' ? 'Todo el equipo de la subcuenta' : (c.miembros?.length > 1 ? `Mensaje directo · ${c.miembros.length + 1} personas` : 'Mensaje directo');
  const archivar = c.tipo === 'canal' && !c.general && d.puede.archivar ? `<button class="btn btn-sm" type="button" data-chi-archivar>Archivar</button>` : '';
  const form = c.revision
    ? `<p class="chi-solo chi-solo-rev">${icon('lock')}Solo lectura · esta revisión queda en la bitácora. Nadie del equipo recibe aviso.</p>`
    : d.puede.enviar
    ? `<form class="chi-form" data-chi-form><label class="sr-only" for="chi-txt">Mensaje</label><textarea id="chi-txt" rows="1" maxlength="${d.maxTexto || 4000}" placeholder="Escribe a ${esc(c.tipo === 'canal' ? '#' + c.nombre : c.nombre)}" data-chi-txt></textarea>
      <button class="btn btn-cta chi-enviar" type="submit" aria-label="Enviar">${icon('send')}<span>Enviar</span></button></form>`
    : `<p class="chi-solo">${AGORA_ME?.viendoComo ? 'Entrando como otra persona puedes leer, pero no escribir en su nombre.' : 'Tu acceso a este módulo es solo de lectura.'}</p>`;
  return `<header class="chi-chat-h"><button class="chi-volver" type="button" data-chi-volver aria-label="Volver a la lista">${icon('chevL')}</button>
      <span class="chi-av ${c.tipo === 'canal' ? 'is-canal' : ''}" aria-hidden="true">${c.tipo === 'canal' ? '#' : esc(chatIni(c.nombre))}</span>
      <div class="chi-chat-t"><h2>${esc(c.nombre)}</h2><small>${sub}</small></div>${archivar}</header>
    <div class="chi-msgs" data-chi-msgs role="log" aria-live="polite" aria-label="Mensajes">${chatBurbujas(c.id)}</div>${form}`;
}
/* 2.47.0 · En el teléfono la conversación abierta ocupa la pantalla entre la barra de arriba y la de abajo (como un chat del
   teléfono), con el cuadro para escribir siempre a la vista. Con el teclado abierto toma todo el alto visible. */
function chatAjustar() {
  const root = $('[data-chi]'), html = document.documentElement;
  const on = !!root && R?.view === 'comunicacion' && !!CHAT.activo && !chatAncho();
  html.classList.toggle('chi-pantalla', on);
  if (!on) { root?.style.removeProperty('--chi-top'); root?.style.removeProperty('--chi-alto'); return; }
  const vv = window.visualViewport, altoV = vv ? vv.height : innerHeight, arribaV = vv ? vv.offsetTop : 0;
  const teclado = altoV < innerHeight * .8;
  const tb = $('#tb')?.getBoundingClientRect(), bar = $('.tabbar');
  const top = teclado ? arribaV : Math.max(0, tb ? tb.bottom : 56);
  const abajo = !teclado && bar && bar.offsetParent ? Math.max(0, innerHeight - bar.getBoundingClientRect().top) : 0;
  root.style.setProperty('--chi-top', top + 'px');
  root.style.setProperty('--chi-alto', Math.max(240, (teclado ? altoV : innerHeight - top - abajo)) + 'px');
  html.classList.toggle('chi-teclado', teclado);
}
addEventListener('resize', () => chatAjustar());
window.visualViewport?.addEventListener('resize', () => chatAjustar());
window.visualViewport?.addEventListener('scroll', () => chatAjustar());
function chatPintar({lista = true, panel = true, abajo = false} = {}) {
  const root = $('[data-chi]'); if (!root) { chatAjustar(); return; }
  root.classList.toggle('is-chat', !!CHAT.activo);
  if (lista) root.querySelector('.chi-lista').innerHTML = chatLista();
  if (panel) {
    const box = root.querySelector('[data-chi-msgs]'), cerca = !box || box.scrollHeight - box.scrollTop - box.clientHeight < 80;
    const mismo = box && Number(root.dataset.chiActivo) === CHAT.activo;
    if (mismo) box.innerHTML = chatBurbujas(CHAT.activo);
    else { root.querySelector('.chi-chat').innerHTML = chatPanel(); root.dataset.chiActivo = String(CHAT.activo); }
    const b = root.querySelector('[data-chi-msgs]'); if (b && (abajo || cerca || !mismo)) b.scrollTop = b.scrollHeight;
  }
  topbar(); chatAjustar();
}
function chatLeer() {
  const c = chatCanal(CHAT.activo), lista = CHAT.msgs[CHAT.activo] || [];
  if (!c || c.revision || !lista.length || document.hidden) return;
  const ult = lista[lista.length - 1].id;
  if (ult <= Math.max(c.leido || 0, CHAT.leido[c.id] || 0)) return;
  CHAT.leido[c.id] = ult; CHAT_SIN_LEER = Math.max(0, CHAT_SIN_LEER - (c.sinLeer || 0)); c.sinLeer = 0; c.leido = ult; msjBadge();
  agoraApi('workspace/chat/leido', {method: 'POST', body: {canal: c.id, id: ult}}).then(() => { try { notifCargar(); } catch {} }).catch(() => {});
}
async function chatTick() {
  if (R.view !== 'comunicacion' || !$('[data-chi]')) { clearInterval(CHAT.timer); CHAT.timer = 0; return; }
  if (document.hidden || CHAT.ocupado) return;
  CHAT.ocupado = true;
  try {
    const d = await agoraApi('workspace/chat/canales');
    const antes = JSON.stringify(CHAT.datos?.canales || []);
    chatUnir(d);
    if (CHAT.activo && !chatCanal(CHAT.activo)) { CHAT.activo = 0; chatPintar(); return; }
    const cambio = CHAT.activo ? await chatMensajes(CHAT.activo) : false;
    if (JSON.stringify(d.canales) !== antes || cambio) chatPintar({panel: cambio});
    if (cambio) chatLeer();
  } catch { /* sin conexión un momento: lo intenta en la próxima vuelta */ }
  finally { CHAT.ocupado = false; }
}
async function chatAbrir(id) {
  if (chatCanal(id)?.revision && !CHAT.rev[id]) return chatRevision(id);
  CHAT.activo = id;
  history.replaceState(null, '', HASH ? location.pathname + '#/comunicacion/' + id : '/comunicacion/' + id);
  R.canal = id;
  chatPintar({lista: true, panel: true});
  if (!CHAT.msgs[id]) {
    try { await chatMensajes(id); } catch (e) {
      if (e.status === 403 && chatCanal(id)?.revision) { delete CHAT.rev[id]; CHAT.activo = 0; chatPintar(); return chatRevision(id); }
      toast(e.message || 'No se pudo abrir la conversación.'); return;
    }
    if (CHAT.activo === id) chatPintar({lista: false, abajo: true});
  }
  chatLeer();
  if (chatAncho()) $('[data-chi-txt]')?.focus({preventScroll: true});
}
async function chatEnviar(form) {
  const ta = form.querySelector('[data-chi-txt]'), btn = form.querySelector('.chi-enviar'), texto = ta.value.trim(), id = CHAT.activo;
  if (!texto || btn.disabled) return;
  busy(btn, true);
  try {
    if (CHAT.msgs[id]) await chatMensajes(id).catch(() => false);
    const r = await agoraApi('workspace/chat/mensajes', {method: 'POST', body: {canal: id, texto}});
    ta.value = ''; ta.style.height = '';
    const lista = CHAT.msgs[id] || [];
    if (!lista.some(m => m.id === r.mensaje.id)) CHAT.msgs[id] = [...lista, r.mensaje];
    CHAT.leido[id] = r.mensaje.id;
    const c = chatCanal(id); if (c) { c.ultimo = {id: r.mensaje.id, autor: 'Tú', texto: texto.slice(0, 90), fecha: r.mensaje.fecha}; c.leido = r.mensaje.id; }
    chatPintar({lista: true, panel: true, abajo: true});
  } catch (e) { toast(e.message || 'No se pudo enviar el mensaje.'); }
  finally { busy(btn, false); ta.focus({preventScroll: true}); }
}
function chatEditar(mid) {
  const m = (CHAT.msgs[CHAT.activo] || []).find(x => x.id === mid); if (!m) return;
  const s = openModal(modalHead('Editar mensaje', `Se puede editar durante ${CHAT.datos.editarMin || 15} minutos después de enviarlo.`) +
    `<label class="fld">Mensaje<textarea rows="4" maxlength="${CHAT.datos.maxTexto || 4000}" data-chi-ed>${esc(m.texto)}</textarea></label><p class="fld-err" role="alert"></p>
    <div class="form-ft"><button class="btn" type="button" data-close>Cancelar</button><button class="btn btn-cta" type="button" data-chi-ed-ok>Guardar</button></div>`);
  s.setAttribute('data-pm-no', ''); // permisos: los decide el servidor; no se esconden botones por su texto
  s.querySelector('[data-chi-ed-ok]').onclick = async e => {
    const b = e.currentTarget; busy(b, true);
    try {
      const r = await agoraApi('workspace/chat/mensajes', {method: 'PUT', body: {id: mid, texto: s.querySelector('[data-chi-ed]').value}});
      const l = CHAT.msgs[CHAT.activo]; const i = l.findIndex(x => x.id === mid); if (i >= 0) l[i] = r.mensaje;
      closeModal(); chatPintar({lista: false}); toast('Mensaje editado.');
    } catch (err) { busy(b, false); s.querySelector('.fld-err').textContent = err.message; }
  };
}
function chatBorrar(mid) {
  const s = openModal(modalHead('¿Eliminar este mensaje?', 'Todos verán «Mensaje eliminado» en su lugar.') +
    `<p class="fld-err" role="alert"></p><div class="form-ft"><button class="btn" type="button" data-close>Cancelar</button><button class="btn btn-cta" type="button" data-chi-del-ok>Eliminar</button></div>`);
  s.setAttribute('data-pm-no', ''); // permisos: los decide el servidor; no se esconden botones por su texto
  s.querySelector('[data-chi-del-ok]').onclick = async e => {
    const b = e.currentTarget; busy(b, true);
    try {
      await agoraApi('workspace/chat/mensajes', {method: 'DELETE', body: {id: mid}});
      const m = (CHAT.msgs[CHAT.activo] || []).find(x => x.id === mid); if (m) Object.assign(m, {borrado: true, texto: '', editable: false});
      closeModal(); chatPintar({lista: false}); toast('Mensaje eliminado.');
    } catch (err) { busy(b, false); s.querySelector('.fld-err').textContent = err.message; }
  };
}
function chatNuevoDirecto() {
  const p = CHAT.datos.personas || [];
  const s = openModal(modalHead('Nuevo mensaje directo', 'Elige una persona o un grupo pequeño (hasta 7 además de ti). Solo ustedes lo leen.') +
    `<label class="fld">Buscar<input type="search" data-chi-buscar placeholder="Nombre de la persona" autocomplete="off"></label>
    <ul class="chi-personas">${p.map(x => `<li data-chi-p="${esc(norm(x.nombre))}"><label class="chi-persona"><input type="checkbox" value="${x.id}"><span class="chi-av chi-av-sm" aria-hidden="true">${esc(chatIni(x.nombre))}</span><span><b>${esc(x.nombre)}</b><small>${esc(ROLES_SISTEMA?.[x.rol]?.l || ROLES?.[x.rol]?.l || '')}</small></span></label></li>`).join('')}</ul>
    <p class="fld-err" role="alert"></p><div class="form-ft"><button class="btn" type="button" data-close>Cancelar</button><button class="btn btn-cta" type="button" data-chi-dm-ok>Abrir conversación</button></div>`);
  s.setAttribute('data-pm-no', ''); // permisos: los decide el servidor; no se esconden botones por su texto
  s.querySelector('[data-chi-buscar]').oninput = e => { const q = norm(e.target.value); s.querySelectorAll('[data-chi-p]').forEach(li => { li.hidden = !!q && !li.dataset.chiP.includes(q); }); };
  s.querySelector('[data-chi-dm-ok]').onclick = async e => {
    const ids = [...s.querySelectorAll('.chi-personas input:checked')].map(i => Number(i.value)), err = s.querySelector('.fld-err');
    if (!ids.length) { err.textContent = 'Elige al menos a una persona.'; return; }
    if (ids.length > 7) { err.textContent = 'Un directo admite hasta 7 personas además de ti.'; return; }
    const b = e.currentTarget; busy(b, true);
    try {
      const r = await agoraApi('workspace/chat/canales', {method: 'POST', body: {tipo: 'directo', personas: ids}});
      closeModal(); await chatCargarLista(); chatAbrir(r.id);
    } catch (x) { busy(b, false); err.textContent = x.message; }
  };
}
function chatNuevoCanal() {
  const s = openModal(modalHead('Nuevo canal', 'Todo el equipo de la subcuenta lo ve y puede escribir en él.') +
    `<label class="fld">Nombre del canal<input maxlength="40" data-chi-nombre placeholder="Por ejemplo: Ventas del mes" autocomplete="off"></label><p class="fld-err" role="alert"></p>
    <div class="form-ft"><button class="btn" type="button" data-close>Cancelar</button><button class="btn btn-cta" type="button" data-chi-canal-ok>Crear canal</button></div>`);
  s.setAttribute('data-pm-no', ''); // permisos: los decide el servidor; no se esconden botones por su texto
  const go2 = async e => {
    const b = s.querySelector('[data-chi-canal-ok]'), err = s.querySelector('.fld-err'), nombre = s.querySelector('[data-chi-nombre]').value.trim();
    if (nombre.length < 2) { err.textContent = 'Escribe un nombre de al menos 2 letras.'; return; }
    busy(b, true);
    try { const r = await agoraApi('workspace/chat/canales', {method: 'POST', body: {tipo: 'canal', nombre}}); closeModal(); await chatCargarLista(); chatAbrir(r.id); toast('Canal creado.'); }
    catch (x) { busy(b, false); err.textContent = x.message; }
  };
  s.querySelector('[data-chi-canal-ok]').onclick = go2;
  s.querySelector('[data-chi-nombre]').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); go2(); } };
}
function chatArchivar() {
  const c = chatCanal(CHAT.activo); if (!c) return;
  const s = openModal(modalHead(`¿Archivar #${esc(c.nombre)}?`, 'Sale de la lista de todo el equipo y ya no recibe mensajes.') +
    `<p class="fld-err" role="alert"></p><div class="form-ft"><button class="btn" type="button" data-close>Cancelar</button><button class="btn btn-cta" type="button" data-chi-arch-ok>Archivar</button></div>`);
  s.setAttribute('data-pm-no', ''); // permisos: los decide el servidor; no se esconden botones por su texto
  s.querySelector('[data-chi-arch-ok]').onclick = async e => {
    const b = e.currentTarget; busy(b, true);
    try { await agoraApi('workspace/chat/canales', {method: 'DELETE', body: {id: c.id}}); closeModal(); CHAT.activo = 0; await chatCargarLista(); chatPintar(); toast('Canal archivado.'); }
    catch (x) { busy(b, false); s.querySelector('.fld-err').textContent = x.message; }
  };
}
async function chatCargarLista() { chatUnir(await agoraApi('workspace/chat/canales')); }
function chatRevision(id) {
  const c = chatCanal(id); if (!c) return;
  const s = openModal(modalHead("Leer una conversación privada", esc(c.nombre)) + `<form class="form" data-chi-rev>
    <p>Vas a leer esta conversación en modo de solo lectura. No podrás escribir ni cambiar nada, y nadie del equipo recibe aviso.</p>
    <p>Tu nombre, la hora y el motivo quedan en la bitácora y en Auditoría.</p>
    <label class="fld">Motivo<textarea name="motivo" rows="3" maxlength="300" placeholder="Por ejemplo: queja de un cliente sobre un trato indebido"></textarea></label>
    <p class="fld-err" data-err hidden></p>
    <div class="form-ft"><button class="btn" type="button" data-close>Cancelar</button><button class="btn btn-cta" type="submit">Leer la conversación</button></div></form>`);
  s.setAttribute('data-pm-no', '');
  const f = s.querySelector('[data-chi-rev]'), err = f.querySelector('[data-err]');
  f.motivo.focus();
  f.addEventListener('submit', async e => {
    e.preventDefault(); const motivo = f.motivo.value.trim(), btn = f.querySelector('[type=submit]');
    if (motivo.length < 10) { err.hidden = false; err.textContent = 'Escribe el motivo (al menos 10 caracteres).'; return; }
    busy(btn, true);
    try { await agoraApi('workspace/chat/revision', {method: 'POST', body: {canal: id, motivo}}); CHAT.rev[id] = 1; delete CHAT.msgs[id]; closeModal(); chatAbrir(id); }
    catch (x) { err.hidden = false; err.textContent = x.message || 'No se pudo abrir.'; busy(btn, false); }
  });
}
function chatVersiones(mid) {
  const m = (CHAT.msgs[CHAT.activo] || []).find(x => x.id === mid); if (!m) return;
  const filas = m.versiones.map(v => `<li class="chi-ver"><p class="chi-quien"><b>${v.accion === 'eliminar' ? 'Antes de eliminarlo' : 'Antes de editarlo'}</b><time>${esc(chatDia(v.fecha))} · ${esc(chatHora(v.fecha))}</time></p><p class="chi-tx">${chatTexto(v.texto)}</p></li>`).join('');
  const s = openModal(modalHead("Versiones del mensaje", esc(m.nombre)) + `<div class="form"><p>Solo los dueños ven esta información.</p><ul class="chi-vers">${filas}
    ${m.borrado ? '' : `<li class="chi-ver"><p class="chi-quien"><b>Versión actual</b></p><p class="chi-tx">${chatTexto(m.texto)}</p></li>`}</ul>
    <div class="form-ft"><button class="btn" type="button" data-close>Cerrar</button></div></div>`);
  s.setAttribute('data-pm-no', '');
}
async function chatBitacora() {
  const s = openModal(modalHead('Bitácora de revisiones', 'Quién leyó conversaciones privadas, cuándo y por qué') + `<div class="form" data-chi-bit>${loading()}</div>`);
  s.setAttribute('data-pm-no', '');
  const caja = s.querySelector('[data-chi-bit]');
  try {
    const r = await agoraApi('workspace/chat/revisiones');
    caja.innerHTML = (r.items.length ? `<ul class="chi-vers">${r.items.map(i => `<li class="chi-ver"><p class="chi-quien"><b>${esc(i.dueno)}${i.como ? ' · entrando como ' + esc(i.como) : ''}</b><time>${esc(chatDia(i.fecha))} · ${esc(chatHora(i.fecha))}</time></p>
      <p class="chi-tx">Conversación de ${esc(i.conversacion)}</p><small class="chi-ed">Motivo: ${esc(i.motivo)}</small></li>`).join('')}</ul>` : '<p class="chi-vacio">Todavía no hay revisiones en esta subcuenta.</p>')
      + '<div class="form-ft"><button class="btn" type="button" data-close>Cerrar</button></div>';
  } catch (e) { caja.innerHTML = `<p class="fld-err">${esc(e.message || 'No se pudo cargar la bitácora.')}</p>`; }
}

V.comunicacion = {
  need: () => chatCargar(),
  render() {
    const cabeza = head('Comunicación interna', MODS.comunicacion.name);
    if (!CHAT.datos) return cabeza + loading();
    return cabeza + `<div class="chi ${CHAT.activo ? 'is-chat' : ''}" data-chi data-pm-no data-chi-activo="${CHAT.activo}">
      <aside class="chi-lista" aria-label="Conversaciones">${chatLista()}</aside>
      <section class="chi-chat" aria-label="Conversación">${chatPanel()}</section></div>`;
  },
  mounted(root) {
    const chi = root.querySelector('[data-chi]'); if (!chi) return;
    const box = chi.querySelector('[data-chi-msgs]'); if (box) box.scrollTop = box.scrollHeight;
    chi.addEventListener('click', e => {
      const t = e.target.closest('button'); if (!t) return;
      if (t.dataset.chiMas) {
        const m = t.closest('.chi-m'), abrir = !m.classList.contains('is-acc');
        chi.querySelectorAll('.chi-m.is-acc').forEach(x => { x.classList.remove('is-acc'); x.querySelector('[data-chi-mas]')?.setAttribute('aria-expanded', 'false'); });
        m.classList.toggle('is-acc', abrir); t.setAttribute('aria-expanded', String(abrir));
        if (abrir) {
          // Sin espacio debajo (últimos mensajes): el menú se abre hacia arriba.
          const acc = m.querySelector('.chi-acc'), caja = m.closest('[data-chi-msgs]');
          m.classList.remove('acc-arriba');
          if (acc && caja && acc.getBoundingClientRect().bottom > caja.getBoundingClientRect().bottom) m.classList.add('acc-arriba');
        }
        if (abrir) m.querySelector('[data-chi-editar]')?.focus({preventScroll: true});
        return;
      }
      if (t.dataset.chiAbrir) chatAbrir(Number(t.dataset.chiAbrir));
      else if ('chiVolver' in t.dataset) { CHAT.activo = 0; R.canal = 0; history.replaceState(null, '', HASH ? location.pathname + '#/comunicacion' : '/comunicacion'); chatPintar(); }
      else if ('chiDirecto' in t.dataset) chatNuevoDirecto();
      else if ('chiCanal' in t.dataset) chatNuevoCanal();
      else if ('chiArchivar' in t.dataset) chatArchivar();
      else if (t.dataset.chiEditar) chatEditar(Number(t.dataset.chiEditar));
      else if (t.dataset.chiBorrar) chatBorrar(Number(t.dataset.chiBorrar));
      else if (t.dataset.chiVersiones) chatVersiones(Number(t.dataset.chiVersiones));
      else if ('chiBitacora' in t.dataset) chatBitacora();
      else if ('chiAntes' in t.dataset) {
        const id = CHAT.activo, lista = CHAT.msgs[id] || [], b = chi.querySelector('[data-chi-msgs]'), alto = b.scrollHeight; busy(t, true);
        chatMensajes(id, {antes: lista[0]?.id}).then(() => { chatPintar({lista: false}); const n = chi.querySelector('[data-chi-msgs]'); n.scrollTop = n.scrollHeight - alto; }).catch(x => { busy(t, false); toast(x.message); });
      }
    });
    chi.addEventListener('submit', e => { if (e.target.matches('[data-chi-form]')) { e.preventDefault(); chatEnviar(e.target); } });
    chi.addEventListener('keydown', e => {
      if (!e.target.matches('[data-chi-txt]') || e.key !== 'Enter' || e.shiftKey || e.isComposing) return;
      e.preventDefault(); chatEnviar(e.target.form);
    });
    chi.addEventListener('input', e => { if (e.target.matches('[data-chi-txt]')) { const t = e.target; t.style.height = ''; t.style.height = Math.min(t.scrollHeight, 160) + 'px'; } });
    chi.addEventListener('focusin', e => { if (e.target.matches('[data-chi-txt]')) setTimeout(chatAjustar, 250); });
    chatLeer(); chatAjustar();
    clearInterval(CHAT.timer); CHAT.timer = setInterval(chatTick, CHAT_PAUSA);
  },
};
document.addEventListener('visibilitychange', () => { if (!document.hidden && R?.view === 'comunicacion') { chatTick(); chatLeer(); } });
