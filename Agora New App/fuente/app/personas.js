/* © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt. */
"use strict";
/* Ágora · módulo personas. Fuente de public_html/assets/agora-app.js: se edita aquí y luego python3 tools/unir-app.py. */


/* ---------- Personas ---------- */
V.personas = {
  need: () => DATA.usuarios ? Promise.resolve() : loadUsuarios(),
  render() {
    const acts = `<button class="btn btn-cta" type="button" data-act="persona">${icon('plus')}Agregar persona</button>`;
    const lede = 'Quién entra al panel y qué puede hacer. El acceso se da por invitación.';
    if (this.error) return head('Equipo', 'Personas', lede) + failed(this.error);
    if (!DATA.usuarios) return loading('Equipo');
    const st = state.personas, all = DATA.usuarios, q = norm(st.q), act = all.filter(u => u.activo);
    const rows = all.filter(u => !q || norm(u.nombre + ' ' + u.correo).includes(q));
    const cols = [
      {k: 'nombre', l: 'Persona', f: (v, r) => `<span class="who-cell"><b>${esc(v)}${r.id === ME.id ? ' <span class="sc sc-gray">Tú</span>' : ''}</b><small>${esc(r.correo)}</small></span>`},
      {k: 'rol', l: 'Rol', f: v => esc(ROLES[v]?.l || v)},
      {k: 'activo', l: 'Estado', f: v => v ? '<span class="lt lt-ok"><i aria-hidden="true"></i>Activa</span>' : '<span class="lt lt-bad"><i aria-hidden="true"></i>Desactivada</span>'},
      {k: 'id', l: '', cls: 'act', f: v => `<button class="btn btn-sm" type="button" data-user="${v}" aria-haspopup="true">${icon('more')}<span>Opciones</span></button>`},
    ];
    return head('Equipo', 'Personas', lede, acts)
      + `<div class="grid g4">${metric('Activas', int(act.length), `${int(all.length - act.length)} desactivada${all.length - act.length === 1 ? '' : 's'}`)}${['ADMIN', 'REMITENTE', 'VISOR'].map(r => metric(ROLES[r].l, int(act.filter(u => u.rol === r).length), ROLES[r].d)).join('')}</div>`
      + `<section class="panel mt"><div class="tools">${searchFld(st.q, 'Nombre o correo')}</div>${table(cols, rows)}</section>`;
  },
};
const rolPicker = (val, name = 'rol') => `<div class="seg-fld">Rol${seg(name, Object.keys(ROLES).map(r => [r, ROLES[r].l]), val, 'Rol')}</div><ul class="role-help">${Object.keys(ROLES).map(r => `<li>${icon(r === 'ADMIN' ? 'shield' : r === 'REMITENTE' ? 'send' : 'search')}<span><b class="strong">${ROLES[r].l}:</b> ${ROLES[r].d}</span></li>`).join('')}</ul>`;
const claveAzar = () => { const a = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789', v = new Uint32Array(12); crypto.getRandomValues(v); return [...v].map((x, i) => (i && i % 4 === 0 ? '-' : '') + a[x % a.length]).join(''); };
function personaModal() {
  const s = openModal(modalHead('Agregar persona', 'Entra con su correo y la clave temporal que le compartas.') + `<form class="form" novalidate>
    <label class="fld">Nombre completo<input name="nombre" autofocus></label><label class="fld">Correo<input name="correo" type="email"></label>
    <label class="fld">Clave temporal (mínimo 12 caracteres)<span class="pw-in"><input name="clave" value="${claveAzar()}" autocomplete="off"><button class="pw-eye" type="button" data-regen>Otra</button></span></label>
    ${rolPicker('REMITENTE')}<p class="fld-err" role="alert"></p><div class="form-ft"><button class="btn" type="button" data-close>Cancelar</button><button class="btn btn-cta" type="submit">Agregar persona</button></div></form>`);
  const form = s.querySelector('form');
  s.querySelector('[data-regen]').onclick = () => { form.clave.value = claveAzar(); };
  form.onsubmit = async ev => {
    ev.preventDefault(); const fd = Object.fromEntries(new FormData(form)), err = form.querySelector('.fld-err');
    fd.rol = form.querySelector('[data-seg="rol"] .is-on')?.dataset.v || 'REMITENTE';
    if (!fd.nombre.trim() || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(fd.correo.trim())) { err.textContent = 'Escribe el nombre y un correo válido.'; return; }
    if (fd.clave.length < 12) { err.textContent = 'La clave temporal debe tener al menos 12 caracteres.'; return; }
    const b = form.querySelector('[type=submit]'); busy(b, true, 'Agregando…');
    try {
      await api('usuarios', {method: 'POST', body: fd}); await loadUsuarios(true); repaint();
      openModal(modalHead('Persona agregada', `Comparte la clave con ${esc(fd.nombre)} por un canal seguro. Puede cambiarla desde su perfil.`) + `<div class="secret"><code>${esc(fd.clave)}</code><button class="btn btn-sm btn-cta" type="button" data-copy="${esc(fd.clave)}">Copiar</button></div><p class="src">Correo para entrar: ${esc(fd.correo)}</p><div class="form-ft"><button class="btn" type="button" data-close>Listo</button></div>`);
    } catch (x) { busy(b, false); err.textContent = x.message; }
  };
}
function userMenu(id, anchor) {
  const u = DATA.usuarios.find(x => x.id === id); if (!u) return;
  const yo = u.id === ME.id;
  const el = openPop(anchor, `<button type="button" data-u="nombre">${icon('edit')}Cambiar nombre</button>${u.yo ? '' : `<button type="button" data-u="rol">${icon('shield')}Cambiar rol</button><button type="button" data-u="permisos">${icon('check')}Permisos individuales</button>`}<button type="button" data-u="clave">${icon('lock')}Restablecer clave</button>${yo ? '' : u.activo ? `<button type="button" data-u="off">${icon('pause')}Desactivar</button>` : `<button type="button" data-u="on">${icon('check')}Reactivar</button>`}`, 'ctx', {align: 'right'});
  if (!el) return;
  el.setAttribute('role', 'menu');
  el.onclick = e => {
    const a = e.target.closest('[data-u]')?.dataset.u; if (!a) return; closePop();
    if (a === 'rol') {
      const s = openModal(modalHead('Cambiar rol', esc(u.nombre)) + `<div class="form">${rolPicker(u.rol, 'rol-c')}<p class="fld-err" role="alert"></p></div><div class="form-ft"><button class="btn" type="button" data-close>Cancelar</button><button class="btn btn-cta" type="button" data-ok>Guardar rol</button></div>`);
      s.querySelector('[data-ok]').onclick = async ev => { const b = ev.currentTarget; busy(b, true); try { await api('usuarios/rol', {method: 'POST', body: {id: u.id, rol: s.querySelector('[data-seg="rol-c"] .is-on').dataset.v}}); closeModal(); await loadUsuarios(true); repaint(); toast('Rol actualizado.'); } catch (x) { busy(b, false); s.querySelector('.fld-err').textContent = x.message; } };
    }
    if (a === 'clave') {
      const nueva = claveAzar();
      const s = openModal(modalHead('Restablecer clave', `${esc(u.nombre)} entrará con esta clave temporal.`) + `<label class="fld">Nueva clave (mínimo 12 caracteres)<input name="clave" value="${nueva}" autocomplete="off"></label><p class="fld-err" role="alert"></p><div class="form-ft"><button class="btn" type="button" data-close>Cancelar</button><button class="btn btn-cta" type="button" data-ok>Cambiar clave</button></div>`);
      s.querySelector('[data-ok]').onclick = async ev => { const v = s.querySelector('input').value, b = ev.currentTarget; if (v.length < 12) { s.querySelector('.fld-err').textContent = 'Mínimo 10 caracteres.'; return; } busy(b, true); try { await api('usuarios/clave', {method: 'POST', body: {id: u.id, clave: v}}); closeModal(); copy(v, 'Clave cambiada y copiada.'); } catch (x) { busy(b, false); s.querySelector('.fld-err').textContent = x.message; } };
    }
    if (a === 'off') confirmModal('Desactivar persona', `${esc(u.nombre)} ya no podrá entrar al panel. Puedes reactivarla cuando quieras.`, 'Desactivar', async () => { await api('usuarios/desactivar', {method: 'POST', body: {id: u.id}}); await loadUsuarios(true); repaint(); toast('Persona desactivada.'); }, true);
    if (a === 'on') confirmModal('Reactivar persona', `${esc(u.nombre)} podrá entrar otra vez con su clave.`, 'Reactivar', async () => { await api('usuarios/activar', {method: 'POST', body: {id: u.id}}); await loadUsuarios(true); repaint(); toast('Persona reactivada.'); });
  };
}

/* ---------- Registro ---------- */
V.registro = {
  need: () => DATA.eventos ? Promise.resolve() : loadEventos(),
  render() {
    const lede = 'Lo último que pasó con los convenios: quién lo creó, cuándo se envió, cuándo se firmó.';
    const acts = `<button class="btn" type="button" data-reload-registro>${icon('refresh')}Actualizar</button>`;
    if (this.error) return head('Actividad', 'Registro', lede) + failed(this.error);
    if (!DATA.eventos) return loading('Actividad');
    const st = state.registro, all = DATA.eventos, q = norm(st.q), r0 = DATA.eventosResumen || {};
    const tipos = [...new Set(all.map(e => e.accionTexto))].sort();
    const rows = all.filter(e => (!st.tipo || e.accionTexto === st.tipo) && (!q || norm(`${e.objeto || ''} ${e.accionTexto} ${e.actor} ${e.detalle || ''}`).includes(q)));
    const per = erpPagina(50), page = rows.slice(st.p * per, st.p * per + per);
    const cols = [
      {k: 'at', l: 'Cuándo', f: v => `<span title="${esc(fstamp(v))}">${esc(when(v))}</span><small>${esc(fstamp(v))}</small>`},
      {k: 'accionTexto', l: 'Acción', f: v => `<b class="strong">${esc(v)}</b>`},
      {k: 'objeto', l: 'Cliente', f: (v, r) => r.uid ? `<a href="${href('/contratos/' + r.uid)}">${esc(v)}</a>` : `<span class="muted">${esc(v || 'Contrato eliminado')}</span>`},
      {k: 'actor', l: 'Quién', f: v => esc(v || '—')},
      {k: 'detalle', l: 'Detalle', f: v => esc(v || '') || '<span class="muted">—</span>'},
    ];
    return head('Actividad', 'Registro', lede, acts)
      + `<div class="grid g4">${metric('Movimientos', int(r0.todos || 0), `Cargados: ${int(all.length)}`)}${metric('Últimas 24 horas', int(r0.hoy || 0), 'Movimientos de contratos')}${metric('Firmas', int(r0.firmas || 0), 'Desde el principio')}${metric('Correos enviados', int(r0.envios || 0), 'Con el enlace o la copia')}</div>`
      + `<section class="panel mt"><div class="tools">${searchFld(st.q, 'Cliente, acción o dato')}<label class="fld">Acción<select data-f="tipo"><option value="">Todas</option>${tipos.map(t => `<option value="${esc(t)}" ${st.tipo === t ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></label>${st.q || st.tipo ? '<button class="btn clear" type="button" data-clear>Quitar filtros</button>' : ''}</div>
        ${table(cols, page, {empty: '<b>No hay movimientos que coincidan</b>Prueba con otra búsqueda.'})}${pager(st, rows.length, per)}${DATA.eventosResumen?.sigue ? '<div class="form-ft"><button class="btn" type="button" data-registro-mas>Cargar más</button></div>' : ''}</section>`;
  },
};

/* ---------- Acceso ---------- */
/* Escena de Atenea en la entrada: se mueve con el puntero (paralaje), saluda al pasar
   por encima y, al tocarla, cambia el consejo de la burbuja. Todo es decorativo. */
/* 2.50.2 · Escena de Atenea del colega (2.52.5–2.52.6), sin los consejos de Ctrl K ni Aprobaciones (no los tenemos). 2.52.6 del colega: variar el mensaje de arriba. La burbuja rota sola cada 7 s entre estos consejos
   (frases cortas, de largo parecido, para que la burbuja no cambie de alto). El primero saluda según la hora. */
const ATHENA_CONSEJOS = [
  '<b>Hola, soy Atenea.</b> Tus datos están protegidos: clave cifrada, sesión segura y registro de auditoría.',
  '<b>¿Equipo compartido?</b> Deja sin marcar «Recuérdame» y tu sesión se cierra al salir del navegador.',
  '<b>Dentro de la app</b> abre los módulos desde el botón Inicio de arriba (Menú en el teléfono); cada uno agrupa sus herramientas.',
  '<b>¿Olvidaste tu clave?</b> Quien administra tu empresa la restablece desde Usuarios y roles.',
  '<b>Con Google</b> entras más rápido si tu correo ya está creado en Ágora.',
  '<b>Finanzas al día:</b> gastos, caja y cuentas por pagar en el mismo lugar que tus ventas.',
  '<b>Tasa del día:</b> toca la tasa de la barra de arriba y usa la calculadora de dólares a bolívares.',
  '<b>Generando valores, creando cambios.</b> Ese es el espíritu de Ágora, y el mío.',
];
const athenaSaludo = () => { const h = new Date().getHours(); return `<b>${h < 12 ? '¡Buenos días!' : h < 19 ? '¡Buenas tardes!' : '¡Buenas noches!'} Soy Atenea.</b> Tus datos están protegidos: clave cifrada, sesión segura y auditoría.`; };
/* 2.52.5 · Pedido del usuario: Atenea interactiva y debajo de ella Ventas, Finanzas, Operaciones y Marketing.
   Al tocar un área, Atenea da un salto corto, mira hacia allá y cuenta en la burbuja qué hace la app en esa área. */
const ATHENA_AREAS = [
  ['ventas', 'Ventas', 'trend', '<b>Ventas.</b> ventas registradas, oportunidades, productos y la bandeja de conversaciones en un solo lugar.'],
  ['finanzas', 'Finanzas', 'wallet', '<b>Finanzas.</b> Facturación, gastos, caja, cuentas por pagar y rentabilidad, con la tasa del día.'],
  ['operaciones', 'Operaciones', 'gear', '<b>Operaciones.</b> Tareas, equipo, contratos y plan de acción con fecha y responsable, para que nada se quede pendiente.'],
  ['marketing', 'Marketing', 'rocket', '<b>Marketing.</b> Embudo y publicidad, redes y anuncios: mira de dónde llegan tus clientes y cuánto cuesta cada uno.']];
function athenaEscena(stage) {
  if (!stage) return;
  const reducir = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let i = 0, frame = 0;
  if (!reducir) stage.addEventListener('pointermove', e => {
    const r = stage.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
    cancelAnimationFrame(frame); frame = requestAnimationFrame(() => { stage.style.setProperty('--px', x.toFixed(3)); stage.style.setProperty('--py', y.toFixed(3)); });
  });
  stage.addEventListener('pointerleave', () => { stage.style.setProperty('--px', 0); stage.style.setProperty('--py', 0); });
  const wrap = stage.querySelector('.lg-athena-wrap'), msg = stage.querySelector('[data-athena-msg]'), bubble = stage.querySelector('.lg-bubble');
  // El brazo que saluda es la misma imagen recortada: se reutiliza la fuente para no descargarla dos veces.
  const base = stage.querySelector('.lg-athena'), brazo = stage.querySelector('.lg-athena-arm');
  if (base && brazo) brazo.src = base.getAttribute('src');
  // Al pasar el puntero, el saludo se acelera con suavidad (sin reiniciar la animación, para que no salte).
  wrap?.addEventListener('pointerenter', () => wrap.classList.add('is-hi'));
  wrap?.addEventListener('pointerleave', () => wrap.classList.remove('is-hi'));
  /* 2.52.6 · Antes de cada mensaje, tres puntitos «escribiendo»; al tocar, un estallido de destellos de marca. */
  let tEsc = 0;
  const poner = (html, anunciar) => {
    if (!msg || !bubble) return; clearTimeout(tEsc);
    bubble.setAttribute('aria-live', anunciar ? 'polite' : 'off');
    if (reducir) { msg.innerHTML = html; return; }
    bubble.classList.add('is-escribe'); bubble.classList.remove('is-new');
    tEsc = setTimeout(() => { msg.innerHTML = html; bubble.classList.remove('is-escribe'); void bubble.offsetWidth; bubble.classList.add('is-new'); }, 520);
  };
  const siguiente = (anunciar = true) => { i = (i + 1) % ATHENA_CONSEJOS.length; poner(ATHENA_CONSEJOS[i], anunciar); };
  if (msg) msg.innerHTML = athenaSaludo();
  const destellos = () => {
    if (reducir || !wrap) return; const sc = stage.querySelector('.lg-scene'); if (!sc) return;
    const r = wrap.getBoundingClientRect(), s0 = sc.getBoundingClientRect();
    const x = r.left - s0.left + r.width / 2, y = r.top - s0.top + r.height * .38;
    for (let k = 0; k < 10; k++) { const d = document.createElement('span'), ang = (k / 10) * Math.PI * 2 + Math.random() * .5, dist = 60 + Math.random() * 60;
      d.className = 'lg-chispa' + (k % 3 === 2 ? ' is-oro' : k % 3 === 1 ? ' is-azul' : ''); d.setAttribute('aria-hidden', 'true');
      d.style.cssText = `left:${x}px;top:${y}px;--dx:${(Math.cos(ang) * dist).toFixed(1)}px;--dy:${(Math.sin(ang) * dist).toFixed(1)}px`;
      sc.appendChild(d); setTimeout(() => d.remove(), 900); }
  };
  /* Rotación sola cada 7 s; se detiene mientras el puntero está sobre Atenea o la burbuja, y 14 s después de que la persona toca algo. */
  let quieto = 0;
  const rotar = setInterval(() => { if (!stage.isConnected) { clearInterval(rotar); return; } if (Date.now() < quieto || document.hidden || stage.matches(':hover') || stage.contains(document.activeElement)) return; siguiente(false); }, 7000);
  const pausa = () => { quieto = Date.now() + 14000; };
  const salta = () => { if (reducir || !wrap) return; wrap.classList.remove('is-salta'); void wrap.offsetWidth; wrap.classList.add('is-salta'); destellos(); };
  wrap?.addEventListener('animationend', e => { if (e.animationName === 'athHop') wrap.classList.remove('is-salta'); });
  const areas = [...stage.querySelectorAll('.lg-area')];
  const decir = html => poner(html, true);
  const consejo = () => { pausa(); areas.forEach(a => a.setAttribute('aria-pressed', 'false')); siguiente(true); salta(); };
  wrap?.addEventListener('click', consejo); bubble?.addEventListener('click', consejo);
  wrap?.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); consejo(); } });
  areas.forEach(b => b.addEventListener('click', () => {
    const a = ATHENA_AREAS.find(x => x[0] === b.dataset.area); if (!a) return;
    areas.forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    const r = b.getBoundingClientRect(), w = wrap?.getBoundingClientRect();
    if (w) stage.style.setProperty('--mira', Math.max(-1, Math.min(1, ((r.left + r.width / 2) - (w.left + w.width / 2)) / (w.width / 2 || 1))).toFixed(2));
    pausa(); decir(a[3]); salta();
  }));
}
/* 2.47.0 · Entrada tomada de la versión 2.51.0 del colega (sin video, Apple, llave de acceso ni idioma: decisión del usuario). */
const LG_GOOGLE = '<svg class="lg-pv-i" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>';
const lgScript = (() => { const hechos = {}; return src => (hechos[src] ??= new Promise((ok, mal) => { const sc = document.createElement('script'); sc.src = src; sc.async = true; sc.onload = ok; sc.onerror = () => { delete hechos[src]; mal(new Error('No se pudo cargar el acceso con Google. Revisa tu conexión.')); }; document.head.append(sc); })); })();
/* 2.50.2 · Pie del colega (2.52.2–2.52.5): una franja con derechos, los 4 enlaces legales y las redes. */
function lgPie() {
  const W = 'https://agoradigital.app/';
  /* 2.52.5 · Pedido del usuario: sin logo en el pie (ya está arriba). Orden: derechos a la izquierda, enlaces legales al centro, redes a la derecha. */
  return `<footer class="lg-pie lg-pie-2522 lg-pie-2525" aria-label="Agora Digital">
    <div class="lg-pie-fin">
      <span class="lg-pie-der">© ${new Date().getFullYear()} Agora Digital. Todos los derechos reservados.</span><span class="lg-pie-leg e-legal"><a href="/terminos.html" data-e-legal="terminos" data-e-legal-doc="terminos" target="_blank" rel="noopener">Términos y condiciones</a><a href="/privacidad.html" data-e-legal="privacidad" data-e-legal-doc="privacidad" target="_blank" rel="noopener">Política de privacidad</a><a href="/reembolsos.html" data-e-legal-doc="reembolsos" target="_blank" rel="noopener">Reembolsos</a><a href="/contacto-legal.html" data-e-legal-doc="contacto-legal" target="_blank" rel="noopener">Contacto</a></span>
      <div class="lg-pie-redes" aria-label="Redes de Agora Digital"><a href="https://instagram.com/agoradigital.app" target="_blank" rel="noopener" aria-label="Instagram"><svg class="ic" viewBox="0 0 24 24"><rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><path d="M17.3 6.7h.01"/></svg></a><a href="${W}" target="_blank" rel="noopener" aria-label="WhatsApp"><svg class="ic" viewBox="0 0 24 24"><path d="M4 20l1.3-4A8 8 0 1 1 8.2 19z"/><path d="M9.2 8.6c.2-.5.4-.5.7-.5h.5c.2 0 .4.1.5.4l.7 1.6c.1.2 0 .5-.1.6l-.5.6c.6 1.2 1.6 2.1 2.8 2.7l.6-.6c.2-.2.4-.2.6-.1l1.6.7c.3.1.4.3.4.5v.5c0 .3 0 .5-.5.8-.5.3-1.6.5-3.2-.3a9 9 0 0 1-3.8-3.7c-.8-1.6-.6-2.7-.3-3.2z"/></svg></a><a href="/contacto-legal.html" target="_blank" rel="noopener" aria-label="Contacto"><svg class="ic" viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="M3.5 7l8.5 6 8.5-6"/></svg></a></div>
    </div>
  </footer>`;
}
/* 2.50.2 · El saludo del video de bienvenida (bienvenida.js) usa el primer nombre de quien entró. */
window.AgoraNombre = () => { try { return String(AGORA_ME?.user?.name || ME?.nombre || '').trim().split(/\s+/)[0] || ''; } catch { return ''; } };
V.entrar = {
  render() {
    document.documentElement.classList.add('is-auth');
    try { sessionStorage.removeItem('agora.bio.preguntado'); } catch {} // 2.32.0: al entrar otra vez se vuelve a preguntar por el acceso biométrico
    let s = $('#lg');
    if (!s) { s = document.createElement('div'); s.id = 'lg'; s.className = 'lg'; document.body.append(s); }
    s.innerHTML = `<div class="lg-wrap lg-v2" role="main">
      <div class="lg-stage">
        <div class="home-brand lg-brand" aria-hidden="true"><span class="home-brand-logo">${LOGO}</span><span class="home-brand-sep"></span><span class="home-brand-tx"><b>Digital App</b><small class="lema-2526"><span>Generando valores,</span> creando cambios</small></span></div>
        <div class="lg-scene">
          <div class="lg-glow" aria-hidden="true"></div>
          <svg class="lg-orbits" aria-hidden="true" viewBox="0 0 600 600"><circle cx="300" cy="300" r="210"/><circle cx="300" cy="300" r="280"/><circle class="lg-orb-dot" cx="300" cy="20" r="7"/><circle class="lg-orb-dot is-gold" cx="300" cy="510" r="5"/></svg>
          <span class="lg-sparks" aria-hidden="true"><span class="lg-spark" style="--x:8%;--y:62%;--d:0s"></span><span class="lg-spark is-gold" style="--x:90%;--y:40%;--d:1.2s"></span><span class="lg-spark" style="--x:84%;--y:78%;--d:2.1s"></span><span class="lg-spark is-gold" style="--x:14%;--y:86%;--d:.6s"></span><span class="lg-spark" style="--x:94%;--y:14%;--d:1.7s"></span></span>
          <div class="lg-bubble" aria-live="polite"><p class="lg-bubble-h">Atenea</p><p data-athena-msg><b>¡Hola! Soy Atenea.</b> Tus datos están protegidos en el servidor: clave cifrada, sesión segura y registro de auditoría.</p><small class="lg-bubble-tip">Tócame para otro consejo</small></div>
          <div class="lg-athena-wrap" role="button" tabindex="0" aria-label="Atenea. Tócala para otro consejo"><div class="lg-athena-fig"><img class="lg-athena" src="/assets/athena/athena-saludo.webp" alt="" width="1100" height="1160" decoding="async" onerror="this.closest('.lg-stage').classList.add('no-img')"><img class="lg-athena-arm" alt="" width="1100" height="1160" decoding="async"></div><span class="lg-floor"></span></div>
        </div>
        <div class="lg-areas" role="group" aria-label="Lo que Atenea te ayuda a llevar">${ATHENA_AREAS.map(([k, n, ic]) => `<button type="button" class="lg-area" data-area="${k}" aria-pressed="false"><span class="lg-area-i" aria-hidden="true">${icon(ic)}</span>${n}</button>`).join('')}</div>
      </div>
      <section class="lg-card lg-panel lg-250" aria-labelledby="lg-title">
        <div class="lg-logo lg-logo-250">${LOGO}<small>Digital App</small></div>
        <h1 id="lg-title">Hola de nuevo</h1>
        <p class="lg-sub lg-sub-250">Inicia sesión para entrar a tu espacio de trabajo.</p>
        <form novalidate>
          <div class="lg-fields">
            <label class="lg-f lg-f-ic"><span class="lg-f-i" aria-hidden="true">${icon('mail')}</span><span class="sr-only">Usuario o correo</span><input id="lg-mail" type="text" inputmode="email" placeholder="Usuario o correo" autocomplete="username" autocapitalize="none" spellcheck="false" required autofocus></label>
            <label class="lg-f lg-f-ic"><span class="lg-f-i" aria-hidden="true">${icon('lock')}</span><span class="sr-only">Clave</span><input id="lg-pw" type="password" placeholder="Clave" autocomplete="current-password" required><button class="lg-eye lg-eye-ic" type="button" aria-pressed="false" aria-label="Mostrar clave">${icon('eye')}</button></label>
          </div>
          <div class="lg-fila"><label class="lg-remember lg-casilla"><input type="checkbox" id="lg-rec"><span>Recuérdame (30 días)</span></label><button class="lg-link lg-forgot" type="button">¿Olvidaste tu clave?</button></div>
          <p class="fld-err" role="alert"></p>
          <button class="btn btn-cta lg-go" type="submit"><span>Continuar</span><span class="lg-go-ic" aria-hidden="true">${icon('arrowR')}</span></button>
        </form>
        <div class="lg-otros">
          <div class="lg-o" role="separator"><span>o continúa con</span></div>
          <div class="lg-prov">
            <button type="button" class="lg-pv" data-pv="google">${LG_GOOGLE}<span>Google</span></button>
            <button type="button" class="lg-pv lg-bio">${icon('finger')}<span>Acceso biométrico</span></button>
          </div>
        </div>
        <p class="lg-legal">Al continuar, confirmas que entiendes y aceptas los <a href="/terminos.html" target="_blank" rel="noopener">Términos y condiciones</a> y la <a href="/privacidad.html" target="_blank" rel="noopener">Política de privacidad</a>.</p>
        <p class="lg-help" id="lg-forgot-help" hidden>Pide a quien administra tu empresa que restablezca tu clave desde Usuarios y roles. Por seguridad no se envían claves por correo.</p>
        ${window.__DEMO__ ? '<p class="lg-help lg-demo"><b>Cuenta de prueba:</b> usuario <b>admin</b> · clave <b>123456789</b><br><small>Solo funciona en prueba.html; no es una cuenta real.</small></p>' : ''}
      </section>
    </div>${lgPie()}`;
    const entrado = async () => { try { if (!ME?.suspendida) window.AgoraEntrada?.mostrar('login'); } catch {} /* 2.18.8: entrada al iniciar sesión (2.50.2: video y saludo del colega) */ await Promise.all([bootContratos(), bootAgora()]); if (!esSuperAdmin() && !AGORA_ME?.suspendida) await bootEspacio(); await loadUiTexts(); const back = store.get('volver', ''); store.set('volver', ''); go(esSuperAdmin() ? '/agencia' : (back && back !== '/entrar' ? back : homePath()), {replace: true}); };
    const card = s.querySelector('.lg-card');
    athenaEscena(s.querySelector('.lg-stage'));
    idiomaEntrada(s); // 2.50.16
    const eye = s.querySelector('.lg-eye'), pw = s.querySelector('#lg-pw');
    eye.onclick = () => { const v = pw.type === 'password'; pw.type = v ? 'text' : 'password'; eye.innerHTML = icon(v ? 'eyeOff' : 'eye'); eye.setAttribute('aria-label', v ? 'Ocultar clave' : 'Mostrar clave'); eye.setAttribute('aria-pressed', String(v)); };
    /* 2.13.0 · Código por correo al entrar y «¿Olvidaste tu clave?» en pasos, dentro de la misma tarjeta. */
    const listo = async d => { if (!d.usuario) throw new Error('El servidor no devolvió la identidad de usuario.'); ME = d.usuario; DATA.reset(); await entrado(); if (!AGORA_ME) throw new Error('El servidor debe habilitar la sesión unificada para Operación Comercial.'); };
    // Los pasos van en su propio bloque: lo de «Inicia sesión» solo se esconde (no se pierden sus botones ni lo escrito).
    let ocultos = [];
    const paso = (titulo, html) => { card.querySelector('.lg-paso')?.remove(); if (!ocultos.length) ocultos = [...card.children].filter(n => !n.hidden); ocultos.forEach(n => n.hidden = true);
      card.insertAdjacentHTML('beforeend', `<div class="lg-paso"><div class="lg-logo">${LOGO}<small>Digital App</small></div><h2 class="lg-paso-t">${titulo}</h2>${html}</div>`); };
    const volver = (aviso = '') => { card.querySelector('.lg-paso')?.remove(); ocultos.forEach(n => n.hidden = false); ocultos = []; card.querySelector('.lg-ok')?.remove();
      if (aviso) card.querySelector('h1').insertAdjacentHTML('afterend', `<p class="lg-help lg-ok" role="status">${esc(aviso)}</p>`); };
    const codigoInput = `<label class="lg-f"><span class="sr-only">Código de 6 dígitos</span><input name="codigo" inputmode="numeric" pattern="[0-9]{6}" maxlength="6" autocomplete="one-time-code" placeholder="Código de 6 dígitos" required class="lg-otp"></label>`;
    function pasoCodigo(d, recordar) {
      paso('Revisa tu correo', `<p class="lg-help">Te enviamos un código de 6 dígitos a <b>${esc(d.destino || 'tu correo')}</b>. Caduca en 10 minutos.</p>
        <form novalidate class="lg-step"><div class="lg-fields">${codigoInput}</div><p class="fld-err" role="alert"></p>
        <button class="btn btn-cta lg-go" type="submit"><span>Entrar</span><span class="lg-go-ic" aria-hidden="true">${icon('arrowR')}</span></button></form>
        <div class="lg-step-acts"><button class="lg-link" type="button" data-reenviar disabled>Reenviar código</button><button class="lg-link" type="button" data-volver>Volver</button></div>`);
      const f = card.querySelector('.lg-paso form'), err = f.querySelector('.fld-err'), re = card.querySelector('[data-reenviar]');
      let t = 60; const tic = () => { re.disabled = t > 0; re.textContent = t > 0 ? `Reenviar código (${t} s)` : 'Reenviar código'; if (t-- > 0) setTimeout(tic, 1000); }; tic();
      card.querySelector('[data-volver]').onclick = () => volver();
      re.onclick = async () => { re.disabled = true; err.textContent = ''; try { await api('login/reenviar', {method: 'POST', body: {desafio: d.desafio}}); toast(idiomaTx('Te enviamos otro código.')); t = 60; tic(); } catch (x) { err.textContent = x.message; re.disabled = false; } };
      const inp = f.codigo; inp.focus(); inp.oninput = () => { inp.value = inp.value.replace(/\D/g, '').slice(0, 6); if (inp.value.length === 6) f.requestSubmit(); };
      f.onsubmit = async e => { e.preventDefault(); const bt = f.querySelector('.lg-go'); if (!/^\d{6}$/.test(inp.value)) { err.textContent = 'Escribe los 6 dígitos del código.'; return; }
        busy(bt, true, 'Entrando…'); err.textContent = '';
        try { await listo(await api('login/codigo', {method: 'POST', body: {desafio: d.desafio, codigo: inp.value, recordar}})); }
        catch (x) { busy(bt, false); err.textContent = x.message; inp.select(); } };
    }
    // 2.22.0 · inv = vino del enlace de una invitación: mismos pasos (código por correo y clave nueva), con otras palabras.
    function pasoOlvido(correo = '', inv = false) {
      paso(inv ? 'Crea tu clave' : '¿Olvidaste tu clave?', `<p class="lg-help">${inv ? 'Te invitaron a Ágora. Confirma tu correo y te enviamos un código para crear tu clave.' : 'Escribe tu correo. Si tienes cuenta, te enviamos un código para elegir una clave nueva.'}</p>
        <form novalidate class="lg-step"><div class="lg-fields"><label class="lg-f"><span class="sr-only">Correo</span><input name="correo" type="email" placeholder="Correo" autocomplete="username" value="${esc(correo)}" required></label></div><p class="fld-err" role="alert"></p>
        <button class="btn btn-cta lg-go" type="submit"><span>Enviar código</span><span class="lg-go-ic" aria-hidden="true">${icon('arrowR')}</span></button></form>
        <div class="lg-step-acts"><button class="lg-link" type="button" data-volver>Volver a iniciar sesión</button></div>`);
      const f = card.querySelector('.lg-paso form'), err = f.querySelector('.fld-err');
      card.querySelector('[data-volver]').onclick = () => { try { sessionStorage.removeItem('agora.invitacion'); } catch {} volver(); }; f.correo.focus();
      f.onsubmit = async e => { e.preventDefault(); const c = f.correo.value.trim(), bt = f.querySelector('.lg-go');
        if (!/^\S+@\S+\.\S+$/.test(c)) { err.textContent = 'Escribe tu correo completo.'; return; }
        busy(bt, true, 'Enviando…'); err.textContent = '';
        try { const r = await api('clave/olvido', {method: 'POST', body: {correo: c}}); if (r.disponible === false) { busy(bt, false); err.textContent = inv ? 'Ahora no se pueden enviar códigos. Pide a quien administra tu empresa una clave temporal.' : 'Pide a quien administra tu empresa que restablezca tu clave desde Usuarios y roles.'; return; } pasoNueva(c, inv); }
        catch (x) { busy(bt, false); err.textContent = x.message; } };
    }
    function pasoNueva(correo, inv = false) {
      paso(inv ? 'Crea tu clave' : 'Elige tu clave nueva', `<p class="lg-help">Si <b>${esc(correo)}</b> tiene cuenta, te llegó un código de 6 dígitos. Caduca en 15 minutos.</p>
        <form novalidate class="lg-step"><div class="lg-fields">${codigoInput}
          <label class="lg-f"><span class="sr-only">Clave nueva</span><input name="clave" type="password" placeholder="Clave nueva (mínimo 12 caracteres)" autocomplete="new-password" minlength="12" required></label>
          <label class="lg-f"><span class="sr-only">Repite la clave</span><input name="clave2" type="password" placeholder="Repite la clave nueva" autocomplete="new-password" required></label></div><p class="fld-err" role="alert"></p>
        <button class="btn btn-cta lg-go" type="submit"><span>${inv ? 'Crear clave' : 'Cambiar clave'}</span><span class="lg-go-ic" aria-hidden="true">${icon('arrowR')}</span></button></form>
        <div class="lg-step-acts"><button class="lg-link" type="button" data-otro>Pedir otro código</button><button class="lg-link" type="button" data-volver>Volver a iniciar sesión</button></div>`);
      const f = card.querySelector('.lg-paso form'), err = f.querySelector('.fld-err');
      card.querySelector('[data-volver]').onclick = () => volver(); card.querySelector('[data-otro]').onclick = () => pasoOlvido(correo, inv); f.codigo.focus();
      f.codigo.oninput = () => { f.codigo.value = f.codigo.value.replace(/\D/g, '').slice(0, 6); };
      f.onsubmit = async e => { e.preventDefault(); const bt = f.querySelector('.lg-go');
        if (!/^\d{6}$/.test(f.codigo.value)) { err.textContent = 'Escribe los 6 dígitos del código.'; return; }
        if (f.clave.value.length < 12) { err.textContent = 'La clave nueva debe tener al menos 12 caracteres.'; return; }
        if (f.clave.value !== f.clave2.value) { err.textContent = 'Las dos claves no coinciden.'; return; }
        busy(bt, true, 'Guardando…'); err.textContent = '';
        try { await api('clave/restablecer', {method: 'POST', body: {correo, codigo: f.codigo.value, clave: f.clave.value}}); try { sessionStorage.removeItem('agora.invitacion'); } catch {} volver(inv ? 'Listo. Ya puedes entrar con tu clave.' : 'Listo. Entra con tu clave nueva.'); const m = card.querySelector('#lg-mail'); if (m) m.value = correo; card.querySelector('#lg-pw')?.focus(); }
        catch (x) { busy(bt, false); err.textContent = x.message; } };
    }
    s.querySelector('.lg-forgot').onclick = () => pasoOlvido(s.querySelector('#lg-mail')?.value.trim() || '');
    /* 2.47.0 · «o continúa con»: Google y el acceso biométrico. 2.50.17 (usuario: «No veo el inicio con Google ni Biométrico»): se ven siempre;
       si todavía no se pueden usar, al tocarlos dicen qué falta. */
    { const gb = s.querySelector('[data-pv="google"]');
      const opciones = api('login/opciones').then(o => { if (o?.google) gb.dataset.cliente = o.google; }).catch(() => {});
      gb.onclick = async () => { const err = card.querySelector('.fld-err'), rec = !!s.querySelector('#lg-rec')?.checked; err.textContent = '';
        await opciones; if (!gb.dataset.cliente) { err.textContent = 'El acceso con Google todavía no está activado. Entra con tu correo y tu clave.'; return; }
        busy(gb, true, 'Esperando a Google…');
        try {
          await lgScript('https://accounts.google.com/gsi/client');
          const token = await new Promise((ok, mal) => {
            window.google.accounts.id.initialize({client_id: gb.dataset.cliente, callback: r => r?.credential ? ok(r.credential) : mal(new Error('Google no respondió. Vuelve a intentarlo.')), ux_mode: 'popup', use_fedcm_for_prompt: true, cancel_on_tap_outside: true, itp_support: true});
            window.google.accounts.id.prompt(n => { if (n.isNotDisplayed?.() || n.isSkippedMoment?.()) {
              /* Si Google no muestra su ventana (bloqueada o cerrada hace poco), se pone su botón oficial en la tarjeta. */
              const h = s.querySelector('.lg-g-oficial') || (() => { const d = document.createElement('div'); d.className = 'lg-g-oficial'; s.querySelector('.lg-prov').after(d); return d; })();
              window.google.accounts.id.renderButton(h, {theme: 'outline', size: 'large', shape: 'pill', text: 'continue_with', width: Math.min(360, h.clientWidth || 320), locale: IDIOMA});
              mal(Object.assign(new Error(''), {silencio: true})); } });
          });
          const d = await api('login/google', {method: 'POST', body: {token, recordar: rec}});
          if (d.codigo) { busy(gb, false); pasoCodigo(d, rec); return; }
          await listo(d);
        } catch (x) { busy(gb, false); if (!x?.silencio && x?.message) err.textContent = x.message; }
      }; }
    /* 2.32.0 · Acceso biométrico: funciona en el equipo donde la persona lo activó (se ofrece al entrar con la clave). */
    { const bb = s.querySelector('.lg-bio'); 
      bb.onclick = async () => { const err = card.querySelector('.fld-err');
        if (!await BIO.hay()) { err.textContent = 'Este equipo o navegador no tiene huella, rostro ni PIN para entrar. Usa tu clave.'; return; }
        if (!BIO.get('activa')) { try { sessionStorage.setItem('agora.bio.pedido', '1'); } catch { /* modo privado */ } err.textContent = 'Entra esta vez con tu clave y te ofreceremos activarlo. La próxima vez entrarás desde aquí.'; return; }
        busy(bb, true, 'Esperando la verificación…'); err.textContent = '';
        try { await listo(await bioEntrar(true)); } catch (x) { busy(bb, false); err.textContent = x.message; } }; }
    s.querySelector('form').onsubmit = async e => {
      e.preventDefault();
      const correo = s.querySelector('#lg-mail').value.trim(), clave = pw.value, err = card.querySelector('.fld-err'), b = s.querySelector('.lg-go');
      const shake = () => { card.classList.remove('shake'); void card.offsetWidth; card.classList.add('shake'); };
      if (!correo || !clave) { err.textContent = 'Escribe tu usuario o correo y tu clave.'; shake(); (correo ? pw : s.querySelector('#lg-mail')).focus(); return; }
      busy(b, true, 'Entrando…'); err.textContent = '';
      try { const recordar = s.querySelector('#lg-rec').checked; const d = await api('login', {method: 'POST', body: {correo, clave, recordar}}); if (d.codigo) { busy(b, false); pasoCodigo(d, recordar); return; } await listo(d); }
      catch (x) { busy(b, false); err.textContent = x.message; shake(); pw.select(); }
    };
    s.querySelector(document.activeElement?.id === 'lg-pw' ? '#lg-pw' : '#lg-mail')?.focus();
    { let inv = new URLSearchParams(location.search).get('invitacion'); try { inv ||= sessionStorage.getItem('agora.invitacion'); } catch {} if (inv && /^\S+@\S+\.\S+$/.test(inv)) { /* 2.50.20: el correo sale de la dirección y queda en esta pestaña hasta crear la clave; una recarga ya no pierde la invitación */
      try { sessionStorage.setItem('agora.invitacion', inv); history.replaceState(history.state, '', location.pathname); } catch {} pasoOlvido(inv, true); } }
    modoPruebas().then(m => {
      if (!m || window.__DEMO__ || card.querySelector('.lg-pruebas')) return;
      card.insertAdjacentHTML('beforeend', `<p class="lg-help lg-demo lg-pruebas"><b>Ambiente de pruebas:</b> usuario <b>${esc(m.usuario || 'admin')}</b> · clave <b>${esc(m.clave || '')}</b><br><small>Datos sintéticos. Los demás usuarios (por ejemplo admin.asocim) usan la misma clave.</small></p>`);
    });
    return '';
  },
};
/* Modo pruebas del servidor (SQLite + datos sintéticos): se consulta una vez en /api/status. */
let MODO_PRUEBAS_P = null;
function modoPruebas() {
  if (window.__DEMO__) return Promise.resolve(null);
  MODO_PRUEBAS_P ??= fetch((window.AGORA_API || '/api/') + 'status', {cache: 'no-store'}).then(r => r.ok ? r.json() : null).then(d => {
    if (d?.modo !== 'pruebas') return null;
    document.documentElement.classList.add('modo-pruebas');
    if (!document.getElementById('pruebas-flag')) document.body.insertAdjacentHTML('beforeend', '<div id="pruebas-flag" role="status">Ambiente de pruebas · datos sintéticos</div>');
    return d;
  }).catch(() => null);
  return MODO_PRUEBAS_P;
}
modoPruebas();
async function salir() {
  closeAll(); cerrarAthena();
  if (ME) { try { await Promise.race([pushQuitarEste(), new Promise(r => setTimeout(r, 2500))]); } catch {} } // 2.50.7: si el navegador no responde sobre los avisos, igual se sale
  // 2.34.0 · este equipo deja de recibir avisos de esta persona
  if (ME) { try { await api('logout', {method: 'POST'}); } catch { /* igual se sale */ } }
  // Un solo cierre de sesión. El backend invalida todos los módulos en una operación.
  salirLocal();
}
function salirLocal() {
  closeAll(); cerrarAthena();
  window.dispatchEvent(new Event('agora:logout'));
  resetAccountData(); ME = null; AGORA_ME = null; AGORA_CONN = []; ws?.reset(); AGENCY_CONTEXT = true; AGENCY_ACCOUNTS = null;
  DATOS.resumen = DATOS.tareas = DATOS.auditoria = DATOS.usuarios = null;
  go('/entrar', {replace: true});
}

/* =====================================================================================
   Usuarios y roles
   ===================================================================================== */
const ROLES_SISTEMA = {
  SUPERADMIN: {l: 'SuperAdmin', d: 'Todo el sistema: espacios, identidad, usuarios y cifras del negocio.', c: 'var(--mod-seguridad)'},
  ADMIN: {l: 'Administración', d: 'Todo lo de su espacio: conexiones, equipo, convenios y tablero.', c: 'var(--brand)'},
  SUPERVISOR: {l: 'Supervisión', d: 'Ve a todo el equipo, reasigna conversaciones y revisa la auditoría.', c: 'var(--mod-azul)'},
  EJECUTIVO: {l: 'Ejecutivo', d: 'Atiende sus conversaciones, sus contactos y sus convenios.', c: 'var(--mod-oro)'},
  CONSULTA: {l: 'Consulta', d: 'Solo mira lo que tiene asignado. No cambia nada.', c: 'var(--muted-2)'},
};
const PERMISOS_MATRIZ = [
  ['resumen.ver', 'Ver el Resumen del negocio', ['SUPERADMIN']],
  ['espacios.administrar', 'Agregar espacios y subir su logo', ['SUPERADMIN']],
  ['usuarios.administrar', 'Crear usuarios y cambiar roles', ['SUPERADMIN', 'ADMIN']],
  ['ajustes.editar', 'Conectar cuentas y editar ajustes', ['SUPERADMIN', 'ADMIN']],
  ['auditoria.ver', 'Ver la auditoría', ['SUPERADMIN', 'ADMIN', 'SUPERVISOR']],
  ['equipo.metricas', 'Ver las cifras de todo el equipo', ['SUPERADMIN', 'ADMIN', 'SUPERVISOR']],
  ['conversaciones.reasignar', 'Reasignar conversaciones', ['SUPERADMIN', 'ADMIN', 'SUPERVISOR']],
  ['conversaciones.atender', 'Atender conversaciones y contactos', ['SUPERADMIN', 'ADMIN', 'SUPERVISOR', 'EJECUTIVO']],
  ['convenios.enviar', 'Crear y enviar convenios', ['SUPERADMIN', 'ADMIN', 'EJECUTIVO']],
  ['datos.consultar', 'Solo consultar', ['SUPERADMIN', 'ADMIN', 'SUPERVISOR', 'EJECUTIVO', 'CONSULTA']],
  ['subcuentas.cambiar', 'Cambiar entre subcuentas', ['SUPERADMIN']],
];
const PERMISOS_RESERVADOS = new Set(['subcuentas.cambiar']);
var PERMISOS_CONFIG = null;
async function cargarPermisos(forzar = false) {
  if (PERMISOS_CONFIG && !forzar) return PERMISOS_CONFIG;
  const d = await agoraApi('workspace/permisos');
  PERMISOS_CONFIG = d.roles || {};
  return PERMISOS_CONFIG;
}
function permisoRol(rol, clave) {
  if (rol === 'SUPERADMIN') return true;
  if (PERMISOS_RESERVADOS.has(clave)) return false;
  const inicial = PERMISOS_MATRIZ.find(p => p[0] === clave)?.[2] || [];
  return PERMISOS_CONFIG?.[rol]?.[clave] ?? inicial.includes(rol);
}
/* 2.29.0 · Permisos individuales por módulo (pedido del usuario): cada módulo tiene «Ver» (el general: apagado, la persona no entra
   aunque tenga acciones encendidas) y sus acciones. Solo restringen lo que el rol ya permite. El servidor lo exige ruta por ruta
   (Security/Modulos.php); aquí se esconden el módulo y los botones de las acciones apagadas. */
const MOD_ACCIONES = {comercial: ['descargar'], inicio: ['descargar'], bandeja: ['crear', 'editar'], contactos: ['crear', 'editar', 'descargar'],
  oportunidades: ['crear', 'editar', 'descargar'], tareas: ['crear', 'editar'], equipo: ['descargar'], publicidad: ['descargar'], redes: ['descargar'],
  ventas: ['crear', 'editar', 'descargar'], facturacion: ['editar', 'descargar'], productos: ['crear', 'editar', 'eliminar'], catalogo: ['descargar'],
  costos: ['editar', 'descargar'], tendencias: ['descargar'], calidad: ['descargar'], facturas: ['crear', 'editar', 'eliminar', 'descargar'],
  libroVentas: ['descargar'], datosFiscales: ['editar', 'eliminar'], tasasBcv: ['editar'], convenios: ['crear', 'editar', 'eliminar', 'descargar'],
  conConvenio: ['descargar'], registro: ['descargar'], auditoria: ['descargar'], configuracion: ['editar'], usuarios: ['crear', 'editar', 'eliminar'],
  conexiones: ['editar'], personalizar: ['editar'], migracion: ['crear', 'descargar'], comunicacion: ['crear', 'editar', 'eliminar'], buzon: ['crear', 'eliminar'], agenda: ['crear', 'editar', 'eliminar'], aprobaciones: ['crear', 'editar']};
const ACC_NOMBRE = {crear: 'Crear', editar: 'Editar', eliminar: 'Eliminar', descargar: 'Descargar'};
/* Rótulos más claros donde la acción tiene un nombre propio. */
const ACC_ROTULO = {bandeja: {crear: 'Responder', editar: 'Reasignar'}, facturas: {eliminar: 'Anular'}, facturacion: {editar: 'Marcar cobros'}, usuarios: {crear: 'Invitar'}, aprobaciones: {crear: 'Pedir', editar: 'Aprobar'}, buzon: {crear: 'Publicar', eliminar: 'Retirar de otros'}, agenda: {crear: 'Crear reuniones', editar: 'Cambiar las de otros', eliminar: 'Cancelar las de otros'}, comunicacion: {crear: 'Escribir', editar: 'Crear canales', eliminar: 'Archivar canales'}};
/* Qué permiso del rol hace falta para entrar al módulo o para la acción (si el rol no lo tiene, no se puede ni encender). */
const MOD_ROL = {bandeja: 'datos.consultar', contactos: 'datos.consultar', oportunidades: 'datos.consultar', tareas: 'datos.consultar', comercial: 'datos.consultar',
  convenios: 'datos.consultar', conConvenio: 'datos.consultar', usuarios: 'usuarios.administrar', conexiones: 'ajustes.editar', auditoria: 'auditoria.ver', registro: 'auditoria.ver'};
const ACC_ROL = {bandeja: {crear: 'conversaciones.atender', editar: 'conversaciones.reasignar'}, convenios: {crear: 'convenios.enviar'}};
function puedeMod(k, acc = 'ver') {
  if (esSuperAdmin()) return true;
  const mods = ESPACIO?.permisos?.mods;
  if (mods && mods[k]) return !!mods[k].ver && (acc === 'ver' || mods[k][acc] !== false);
  const m = ESPACIO?.permisos?.modulos?.[k]; if (!m) return true;
  return m.ver !== false && (acc === 'ver' || m[acc] !== false);
}
/* 2.30.0 · El rol es solo una plantilla (como en la cuenta): se marca lo que trae el rol y a cada persona se le enciende o apaga
   cualquier cosa. «Ver» es el general de cada módulo. Lo distinto de la plantilla se marca con un punto. */
function permisosUsuarioModal(u) {
  if (!esSuperAdmin() && !puedeMod('usuarios', 'editar')) return;
  const rol = u.rol, plan = u.plantilla || {}, ef = JSON.parse(JSON.stringify(u.efectivos || {}));
  const grupos = Object.keys(GRUPOS).map(g => [g, Object.keys(MODS).filter(k => MODS[k].g === g && MOD_ACCIONES[k] && !MODS[k].dentro)]).filter(([, l]) => l.length);
  const cambio = (k, a, v) => (plan[k]?.[a] ?? false) !== v ? '<i class="pm-dif" title="Distinto de la plantilla del rol" aria-label="Distinto de la plantilla del rol"></i>' : '';
  const fila = k => {
    const m = MODS[k], ve = !!ef[k]?.ver;
    const accs = MOD_ACCIONES[k].map(a => { const on = !!ef[k]?.[a] || (!ve && !!plan[k]?.[a] && ef[k]?.[a] !== false);
      return `<label class="pm-acc"><input type="checkbox" data-pm-acc="${a}" ${on ? 'checked' : ''} ${ve ? '' : 'disabled'}> ${esc(ACC_ROTULO[k]?.[a] || ACC_NOMBRE[a])}${ve ? cambio(k, a, on) : ''}</label>`; }).join('');
    return `<div class="pm-mod${ve ? '' : ' is-off'}" data-pm-mod="${k}"><div class="pm-mod-h"><span class="pm-nom">${esc(m.name)}${cambio(k, 'ver', ve)}</span>
      <label class="pm-ver"><input type="checkbox" role="switch" data-pm-ver ${ve ? 'checked' : ''}> <span>Ver</span></label></div><div class="pm-accs">${accs}</div></div>`;
  };
  const rolNom = esc(ROLES_SISTEMA[rol]?.l || rol);
  const s = openModal(modalHead('Permisos individuales', esc(u.nombre) + ' · ' + rolNom) +
    `<form class="form pm-form"><p class="dialog-copy">Empieza con la plantilla de su rol (<b>${rolNom}</b>) y puedes encender o apagar lo que quieras. <b>Ver</b> es el permiso general de cada módulo: si está apagado, no entra aunque tenga acciones encendidas. El punto marca lo que cambiaste respecto de la plantilla.</p>
     <fieldset class="pm-alcance"><legend>Qué datos ve</legend><label class="bx-check"><input type="radio" name="pm-alcance" value="propio" ${u.soloPropio ? 'checked' : ''}> Solo lo asignado a esta persona</label><label class="bx-check"><input type="radio" name="pm-alcance" value="todo" ${u.soloPropio ? '' : 'checked'}> Todo el equipo</label><small>Plantilla de ${rolNom}: ${u.soloPropioPlantilla ? 'solo lo asignado' : 'todo el equipo'}.</small></fieldset>
     <input type="search" class="pm-buscar" placeholder="Buscar un módulo" aria-label="Buscar un módulo">
     ${grupos.map(([g, l]) => `<section class="pm-grupo" data-pm-g="${g}"><h3>${esc(GRUPOS[g].name)}</h3>${l.map(fila).join('')}</section>`).join('')}
     <p class="fld-err" role="alert"></p><div class="form-ft"><button type="button" class="btn" data-pm-todo>${icon('refresh')}Volver a la plantilla del rol</button><span class="grow"></span><button type="button" class="btn" data-close>Cancelar</button><button type="submit" class="btn btn-cta">Guardar permisos</button></div></form>`, {wide: true});
  const f = s.querySelector('form');
  const leer = () => { const out = {}; f.querySelectorAll('[data-pm-mod]').forEach(d => { const k = d.dataset.pmMod, v = d.querySelector('[data-pm-ver]').checked;
    out[k] = {ver: v}; d.querySelectorAll('[data-pm-acc]').forEach(c => { out[k][c.dataset.pmAcc] = v && c.checked; }); }); return out; };
  f.addEventListener('change', e => {
    const v = e.target.closest('[data-pm-ver]'); if (!v) return;
    const d = v.closest('[data-pm-mod]'); d.classList.toggle('is-off', !v.checked);
    d.querySelectorAll('[data-pm-acc]').forEach(c => { c.disabled = !v.checked; });
  });
  f.querySelector('.pm-buscar').oninput = e => { const q = e.target.value.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
    f.querySelectorAll('.pm-grupo').forEach(g => { let n = 0; g.querySelectorAll('[data-pm-mod]').forEach(d => { const ok = !q || d.querySelector('.pm-nom').textContent.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().includes(q); d.hidden = !ok; n += ok; }); g.hidden = !n; }); };
  f.querySelector('[data-pm-todo]').onclick = () => {
    f.querySelectorAll('[data-pm-mod]').forEach(d => { const k = d.dataset.pmMod, v = d.querySelector('[data-pm-ver]'); v.checked = !!plan[k]?.ver; d.classList.toggle('is-off', !v.checked);
      d.querySelectorAll('[data-pm-acc]').forEach(c => { c.checked = !!plan[k]?.[c.dataset.pmAcc]; c.disabled = !v.checked; }); d.querySelectorAll('.pm-dif').forEach(x => x.remove()); });
    const r = f.querySelector(`[name=pm-alcance][value=${u.soloPropioPlantilla ? 'propio' : 'todo'}]`); if (r) r.checked = true;
  };
  f.onsubmit = async ev => {
    ev.preventDefault(); const b = f.querySelector('[type=submit]'); busy(b, true, 'Guardando…');
    try { await agoraApi('workspace/usuarios/permisos', {method: 'POST', body: {id: u.id, modulos: leer(), alcance: f.querySelector('[name=pm-alcance]:checked')?.value || null}}); await cargarUsuarios(true); closeModal(); repaint(); toast('Permisos guardados.'); }
    catch (x) { b.disabled = false; busy(b, false); f.querySelector('.fld-err').textContent = x.message; }
  };
}
/* 2.29.0 · Botones de acciones apagadas: se esconden en el módulo abierto (y en sus ventanas). El servidor las rechaza igual. */
const ACC_TEXTO = {crear: /^(\+\s*)?(Agregar|Nuevo|Nueva|Crear|Registrar|Invitar|Importar|Emitir|Cargar)\b/i, editar: /^(Editar(?! Dashboard)|Cambiar|Marcar|Mover|Asignar|Reasignar)\b/i,
  eliminar: /^(Eliminar|Borrar|Anular|Quitar)\b/i, descargar: /^Descargar\b/i};
function accionesAplicar() {
  if (esSuperAdmin() || !ESPACIO?.permisos?.modulos) return;
  const k = R?.mod; if (!k) return;
  const raices = [document.querySelector('main#app'), document.getElementById('layer')].filter(Boolean);
  // 2.34.5 · Cada botón se juzga por el módulo al que pertenece su acción, no solo por la pantalla abierta: en la ficha del
  // contacto dentro de la Bandeja, «Editar» es de Contactos (antes lo escondía «Reasignar» de la Bandeja, que los ejecutivos no tienen).
  const modDe = b => {
    if (b.id === 'rec-editar') return 'tareas';
    if (b.id === 'live-assign') return 'bandeja'; // 2.50.9: el botón de la ficha del chat dice «Cambiar»
    if (!b.closest('.live-contact-panel, #contact-record, .live-contact-form')) return k;
    const t = (b.textContent || '').trim();
    if (/oportunidad/i.test(t)) return 'oportunidades';
    if (/tarea/i.test(t)) return 'tareas';
    if (/^(Asignar|Reasignar)\b/i.test(t)) return k === 'bandeja' ? 'bandeja' : 'contactos';
    return 'contactos';
  };
  for (const [acc, re] of Object.entries(ACC_TEXTO)) {
    raices.forEach(r => r.querySelectorAll('button, a.btn').forEach(b => { if (!b.hidden && !b.closest('[data-pm-no]') /* 2.32.0: ventanas de la propia cuenta */ && re.test((b.textContent || '').trim()) && !puedeMod(modDe(b), acc)) { b.hidden = true; b.dataset.pmOculto = acc; } }));
  }
  // La Bandeja: sin «Responder» no hay cuadro para escribir; sin editar oportunidades, no hay «ganada» ni «perdido».
  if (!puedeMod('bandeja', 'crear')) document.querySelectorAll('#live-composer').forEach(x => { x.hidden = true; });
  if (!puedeMod('tareas', 'editar')) document.querySelectorAll('#live-recordar, #rec-editar, [data-fi="recordar"]').forEach(x => { x.hidden = true; });
  if (!puedeMod('oportunidades', 'editar')) { document.querySelectorAll('#live-won, #live-lost').forEach(x => { x.hidden = true; }); document.querySelectorAll('.op-etapa select').forEach(x => { x.disabled = true; x.classList.add('op-solo'); }); } // 2.42.0: la etapa se ve, pero no se cambia
}
(() => { let t = null; const mo = new MutationObserver(() => { clearTimeout(t); t = setTimeout(accionesAplicar, 60); }); const go = () => mo.observe(document.body, {childList: true, subtree: true}); if (document.body) go(); else document.addEventListener('DOMContentLoaded', go); })();
document.addEventListener('change', e => {
  if (e.target.matches?.('#matriz-permisos [data-perm-rol]')) {
    const c = e.target, rol = c.dataset.permRol, clave = c.dataset.permClave;
    if (!esSuperAdmin() || rol === 'SUPERADMIN' || PERMISOS_RESERVADOS.has(clave)) { c.checked = permisoRol(rol, clave); return; }
    PERMISOS_CONFIG ||= {}; PERMISOS_CONFIG[rol] ||= {}; PERMISOS_CONFIG[rol][clave] = c.checked;
    document.querySelector('#permisos-guardar')?.removeAttribute('disabled');
  }
});
document.addEventListener('click', async e => {
  if (e.target.id !== 'permisos-guardar' || !esSuperAdmin()) return;
  const b = e.target; busy(b, true, 'Guardando…');
  try { const roles = Object.fromEntries(Object.entries(PERMISOS_CONFIG || {}).filter(([r]) => r !== 'SUPERADMIN').map(([r,ps]) => [r,Object.fromEntries(Object.entries(ps || {}).filter(([k]) => !PERMISOS_RESERVADOS.has(k)))])); await agoraApi('workspace/permisos', {method:'PUT', body:{roles}}); b.disabled = true; toast('Permisos por rol guardados.'); }
  catch(x) { b.disabled = false; toast('Error: ' + x.message); }
});


let USER_PAGE={q:'',cursor:'',next:null,total:0,tenant:null};
const cargarUsuarios = async forzar => {
  if(USER_PAGE.tenant!==ws.current()){USER_PAGE={q:'',cursor:'',next:null,total:0,tenant:ws.current()};DATOS.usuarios=null;}
  if (!forzar && DATOS.usuarios) return DATOS.usuarios;
  const d = await agoraApi('workspace/usuarios'+(!window.__DEMO__?'?q='+encodeURIComponent(USER_PAGE.q)+'&cursor='+encodeURIComponent(USER_PAGE.cursor):''));
  USER_PAGE.next=d.nextCursor;USER_PAGE.total=d.total??d.items?.length??0;
  DATOS.usuarios = Array.isArray(d.items) ? d.items : [];
  return DATOS.usuarios;
};

V.usuarios = {
  need: () => Promise.all([cargarUsuarios(), cargarPermisos(), (ESPACIO ? Promise.resolve() : bootEspacio()).then(() => cargarEquipoCuenta())]),
  render() {
    const st = state.usuarios;
    const lede = 'Quién entra al sistema, con qué rol y qué puede hacer. La identidad de la empresa se administra desde Ajustes.';
    const acts = `${esSuperAdmin() ? `<button class="btn" type="button" data-agencia-panel>${icon('briefcase')}Cuenta de agencia</button>` : ''}${(esAdmin() || puedeMod('usuarios', 'editar')) && conectada() ? `<button class="btn" type="button" data-equipo-actualizar title="Vuelve a leer las personas de la cuenta conectada">${icon('refresh')}Actualizar equipo</button>` : ''}${(esAdmin() || puedeMod('usuarios', 'crear')) ? `<button class="btn btn-cta" type="button" data-usuario-nuevo>${icon('plus')}Invitar persona</button>` : ''}`;
    const cabeza = head('Acceso', 'Usuarios y roles', lede, acts);
    if (this.error) return cabeza + failed(this.error);
    if (!DATOS.usuarios) return cabeza + loading();

    const todos = DATOS.usuarios, activos = todos.filter(u => u.estado !== 'inactivo');
    const q = norm(st.q);
    const filas = todos.filter(u => (!st.rol || u.rol === st.rol) && (!q || norm(`${u.nombre} ${u.correo}`).includes(q)));

    const cols = [
      {k: 'nombre', l: 'Persona', f: (v, r) => `<span class="who-cell"><b>${esc(v)}${r.yo ? ' <span class="sc sc-gray">Tú</span>' : ''}</b><small>${esc(r.correo)}</small></span>`},
      {k: 'rol', l: 'Rol', f: v => `<span class="rol-chip" style="--c:${ROLES_SISTEMA[v]?.c || 'var(--muted)'}">${esc(ROLES_SISTEMA[v]?.l || v)}</span>`},
      ...(conectada() ? [{k: 'enlace', l: 'Usuario en la cuenta', f: v => v ? `<span class="who-cell"><span class="lt lt-ok"><i aria-hidden="true"></i>Enlazado con ${esc(v.nombre)}</span>${v.auto ? '<small>Por tener el mismo correo</small>' : ''}</span>` : '<span class="lt lt-warn"><i aria-hidden="true"></i>Sin enlazar</span>'}] : []),
      {k: 'ultimoAcceso', l: 'Última sesión', f: v => v ? `<span title="${esc(fstamp(v))}">${esc(when(v))}</span>` : '<span class="muted">Nunca</span>'},
      {k: 'estado', l: 'Estado', f: (v, r) => v === 'inactivo' ? '<span class="lt lt-bad"><i aria-hidden="true"></i>Suspendida</span>' : r.invitacion ? '<span class="lt lt-warn"><i aria-hidden="true"></i>Invitación pendiente</span>' : '<span class="lt lt-ok"><i aria-hidden="true"></i>Activa</span>'},
      {k: 'id', l: '', cls: 'act', f: (v, r) => (esAdmin() || puedeMod('usuarios', 'editar')) ? `<button class="btn btn-sm" type="button" data-usuario="${esc(v)}" aria-haspopup="true" aria-label="Opciones de ${esc(r.nombre)}">${icon('more')}<span>Opciones</span></button>` : ''},
    ];


    const matriz = panel('Qué puede hacer cada rol', 'Puedes restringir permisos del rol. Para ampliar su alcance, cambia el rol del usuario.',
      `<div id="matriz-permisos"><div class="tw full"><table class="matriz"><thead><tr><th>Puede</th>${Object.keys(ROLES_SISTEMA).map(r => `<th class="n">${esc(ROLES_SISTEMA[r].l)}</th>`).join('')}</tr></thead>
        <tbody>${PERMISOS_MATRIZ.map(([clave, titulo]) => `<tr><td>${esc(titulo)}</td>${Object.keys(ROLES_SISTEMA).map(r => {
          const bloqueado = r === 'SUPERADMIN' || PERMISOS_RESERVADOS.has(clave) || !esSuperAdmin();
          return `<td class="n"><input type="checkbox" aria-label="${esc(titulo)} para ${esc(ROLES_SISTEMA[r].l)}" data-perm-rol="${esc(r)}" data-perm-clave="${esc(clave)}" ${permisoRol(r, clave) ? 'checked' : ''} ${bloqueado ? 'disabled' : ''}></td>`;
        }).join('')}</tr>`).join('')}</tbody></table></div>${esSuperAdmin() ? '<div class="form-ft"><button class="btn btn-cta" type="button" id="permisos-guardar" disabled>Guardar cambios de roles</button></div>' : ''}</div>`);

    return cabeza
      + `<div class="grid g4">
        ${metric('Personas activas', int(activos.length), `${int(todos.length - activos.length)} desactivada${todos.length - activos.length === 1 ? '' : 's'}`)}
        ${['ADMIN', 'SUPERVISOR', 'EJECUTIVO'].map(r => metric(ROLES_SISTEMA[r].l, int(activos.filter(u => u.rol === r).length), ROLES_SISTEMA[r].d, {filter: r, on: st.rol === r})).join('')}
      </div>`
      + `<section class="panel mt"><div class="tools">${searchFld(st.q, 'Nombre o correo')}${st.q || st.rol ? '<button class="btn clear" type="button" data-clear>Quitar filtros</button>' : ''}</div>
        ${table(cols, filas, {empty: '<b>Nadie coincide</b>Prueba con otro nombre o quita los filtros.'})}</section>`
      + `<div class="mt">${matriz}</div>`;
  },
};



/* Identidad editorial: se gestiona en Ajustes, no en el tablero ni en Usuarios. */
function editorIdentidadEspacio() {
  if (!esSuperAdmin()) return '';
  const nombre = ESPACIO?.nombre || '';
  const prev = ESPACIO?.logo ? `<img src="${esc(ESPACIO.logo)}" alt="Logo de ${esc(nombre || 'la empresa')}">` : esc((nombre || 'E').slice(0, 1).toUpperCase());
  /* 2.1.11 · Mismo patrón que "Datos de la empresa": cabecera secH + recuadros. */
  return `<section class="panel pf-sec ident-sec">${secH('briefcase', 'Identidad del espacio', 'El logo, el nombre y los colores que verá el cliente en su subcuenta, junto al logo de Ágora.')}
    <form class="bx-form ident-f" novalidate>
      <div class="bx-grid">
        <fieldset class="bx">
          <legend>${icon('upload')}Logo de la empresa</legend>
          <div class="bx-logo">
            <div class="bx-logo-prev ident-prev">${prev}</div>
            <div class="bx-logo-acts">
              <label class="btn btn-sm">${icon('upload')}${ESPACIO?.logo ? 'Cambiar logo' : 'Subir logo'}<input name="logo" type="file" accept="image/png,.png"></label>
              ${ESPACIO?.logo ? '<button class="btn btn-sm" type="button" data-logo-quitar>Quitar</button>' : ''}
              <span class="fld-feedback ident-logo-fb" role="status"></span>
              <p class="bx-help">${LOGO_AYUDA}</p>
            </div>
          </div>
        </fieldset>
        <fieldset class="bx">
          <legend>${icon('edit')}Nombres</legend>
          <label class="fld">Nombre de la empresa<input name="nombre" maxlength="120" required value="${esc(nombre)}" placeholder="Nombre comercial"></label>
          <label class="fld">Nombre de la subcuenta<input name="subcuenta" maxlength="120" required value="${esc(ESPACIO?.subcuenta || DATOS.resumen?.espacios?.[0]?.subcuenta || ws?.name() || '')}" placeholder="Nombre visible de la subcuenta"></label>
        </fieldset>
        ${paletaBx(ESPACIO?.paleta)}
      </div>
      <p class="fld-err" role="alert"></p>
      <div class="bx-foot"><p class="bx-help">Estos datos solo se usan dentro del espacio del cliente; la marca del sistema sigue siendo Ágora.</p><div class="acts"><button class="btn btn-cta" type="submit">Guardar identidad</button></div></div>
    </form>
  </section>`;
}
/* Cuenta de agencia: panel transversal visible solo para SuperAdmin. */
async function agenciaModal() {
  if (!esSuperAdmin()) return;
  let response;
  try { response = await agoraApi('agency/accounts'); } catch(e) { toast('No se pudieron cargar las subcuentas: '+e.message); return; }
  const accounts = response.items || [];
  const rows = accounts.map(a => `<tr><td><b>${esc(a.nombre || a.name || '')}</b><small style="display:block">${esc(a.subcuenta || a.name || '')}</small></td><td>${esc(a.estado || 'activa')}</td><td><button type="button" class="btn btn-sm" data-agency-edit="${esc(a.id)}">Editar</button> <button type="button" class="btn btn-sm" data-agency-users="${esc(a.id)}">Usuarios</button></td></tr>`).join('');
  const s = openModal(modalHead('Cuenta de agencia', 'Administración global de clientes y subcuentas. Solo usuarios SuperAdmin de la agencia.') +
   `<div class="form"><div class="form-ft" style="justify-content:flex-start"><button class="btn btn-cta" type="button" id="agency-new">${icon('plus')}Crear subcuenta</button><button class="btn" type="button" id="agency-new-user">${icon('user')}Invitar persona</button></div>
   <div class="tw full"><table class="matriz"><thead><tr><th>Empresa / Subcuenta</th><th>Estado</th><th>Acciones</th></tr></thead><tbody>${rows || '<tr><td colspan="3">Todavía no hay subcuentas.</td></tr>'}</tbody></table></div>
   <p class="src">La gestión de agencia requiere permisos verificados por el servidor y aislamiento entre clientes.</p><div class="form-ft"><button class="btn" type="button" data-close>Cerrar</button></div></div>`);
  s.querySelector('#agency-new').onclick = () => agenciaCuentaEditar(null);
  s.querySelector('#agency-new-user').onclick = () => agenciaUsuarioNuevo(accounts);
  s.querySelectorAll('[data-agency-edit]').forEach(b => b.onclick = () => agenciaCuentaEditar(accounts.find(a => String(a.id)===String(b.dataset.agencyEdit))));
  s.querySelectorAll('[data-agency-users]').forEach(b => b.onclick = () => agenciaUsuarios(b.dataset.agencyUsers, accounts));
}
/* Agora New App · estado de la conexión con la cuenta (sin token). */
function conexionEstadoHtml(c) {
  if (!c || c.estado === 'sin_conexion') return `<p class="conexion-estado is-none">${icon('info')}Sin conexión: escribe el Location ID y el token para enlazar esta subcuenta con su cuenta.</p>`;
  if (c.origen === 'config') return `<p class="conexion-estado is-legacy">${icon('info')}Conectada desde el archivo del servidor (config.php). Escribe aquí el token para guardarlo cifrado en la subcuenta.</p>`;
  const cuando = c.probada ? ` · probada ${esc(String(c.probada).slice(0, 16).replace('T', ' '))} UTC` : '';
  if (c.estado === 'conectada') return `<p class="conexion-estado is-ok">${icon('check')}Conectada${c.ubicacion ? ' con «' + esc(c.ubicacion) + '»' : ''}${cuando}. Token ${esc(c.token || '')}.</p>`;
  if (c.estado === 'error') return `<p class="conexion-estado is-error">${icon('warn')}${esc(c.error || 'La última prueba falló.')}${cuando}</p>`;
  return `<p class="conexion-estado">${icon('clock')}Guardada, sin probar. Token ${esc(c.token || '')}.</p>`;
}
/* Agora New App · conexión de la agencia (Company ID + token de agencia). Una sola para toda la agencia:
   la usa Consumos para leer la billetera, el gasto y el plan de cada subcuenta. Solo dueños (lo comprueba el servidor). */
/* 2.13.0 · Correo de Ágora (solo el dueño): por qué subcuenta salen los correos del ERP (código al entrar y cambio de clave).
   Sin SMTP: usa el correo de esa cuenta. Se elige, se prueba y se puede apagar el código al entrar. */
async function agenciaCorreoPintar(box) {
  if (!box) return;
  let s; try { s = await agoraApi('agency/correo'); } catch { box.hidden = true; return; }
  if (!box.isConnected) return;
  const sel = (s.opciones || []).find(o => o.id === s.connectionId);
  box.hidden = false; box.className = 'agency-conn ' + (sel ? 'is-ok' : 'is-none');
  box.innerHTML = `<span class="agency-conn-ic">${icon('mail')}</span>
    <div class="agency-conn-tx"><b>Correo de Ágora</b><span>${sel ? `Sale por <b>${esc(sel.nombre)}</b> · código al entrar ${s.codigoAlEntrar ? 'activado' : 'apagado'}` : 'Sin elegir. Elige la subcuenta de la agencia por la que saldrán los códigos de acceso y los cambios de clave.'}</span></div>
    <div class="agency-conn-acts">${sel ? `<button class="btn btn-sm" type="button" data-correo-probar>${icon('send')}Probar envío</button>` : ''}<button class="btn btn-sm ${sel ? '' : 'btn-cta'}" type="button" data-correo-editar>${sel ? 'Cambiar' : 'Elegir subcuenta'}</button></div>`;
  box.querySelector('[data-correo-probar]')?.addEventListener('click', async e => { const b = e.currentTarget; busy(b, true, 'Enviando…'); try { const r = await agoraApi('agency/correo/probar', {method: 'POST', body: {}}); toast(`Prueba enviada a ${r.destino}.`); } catch (x) { toast(x.message); } finally { busy(b, false); } });
  box.querySelector('[data-correo-editar]').onclick = () => {
    const m = openModal(modalHead('Correo de Ágora', 'Los correos del sistema (código al entrar y cambio de clave) salen por el correo de esta subcuenta. No hace falta SMTP.') + `<form class="form" novalidate>
      <label class="fld">Subcuenta que envía<select name="conn"><option value="">Ninguna (sin correos: se entra solo con la clave)</option>${(s.opciones || []).map(o => `<option value="${o.id}" ${o.id === s.connectionId ? 'selected' : ''}>${esc(o.nombre)}</option>`).join('')}</select></label>${(s.opciones || []).length ? '' : '<p class="fld-hint">Ninguna subcuenta tiene todavía su conexión con la cuenta. Ábrela en «Todas las subcuentas», guarda su token y su Location ID y vuelve aquí.</p>'}
      <label class="bx-check"><input type="checkbox" name="otp" ${s.codigoAlEntrar ? 'checked' : ''}> Pedir un código por correo al iniciar sesión (los equipos marcados con «Recuérdame» no lo vuelven a pedir en 30 días)</label>
      <p class="bx-help">Cada persona que reciba un correo queda como contacto interno en esa subcuenta, con la etiqueta «agora-acceso-interno». Si la subcuenta se desconecta, se vuelve a entrar solo con la clave.</p>
      <p class="fld-err" role="alert"></p>
      <div class="form-ft"><button class="btn" type="button" data-close>Cancelar</button><button class="btn btn-cta" type="submit">Guardar</button></div></form>`);
    const f = m.querySelector('form');
    f.onsubmit = async e => { e.preventDefault(); const b = f.querySelector('[type=submit]'); busy(b, true, 'Guardando…');
      try { await agoraApi('agency/correo', {method: 'PUT', body: {connectionId: f.conn.value ? +f.conn.value : null, codigoAlEntrar: f.otp.checked}}); closeModal(); toast('Correo de Ágora guardado.'); agenciaCorreoPintar(box); }
      catch (x) { busy(b, false); f.querySelector('.fld-err').textContent = x.message; } };
  };
}
async function agenciaConexionPintar(box) {
  if (!box) return;
  let s;
  try { s = await agoraApi('admin/consumption'); } catch { box.hidden = true; return; }
  if (!box.isConnected) return;
  const ok = !!(s.tokenSaved && s.companyId);
  box.hidden = false;
  box.className = 'agency-conn ' + (ok ? 'is-ok' : 'is-none');
  box.innerHTML = `<span class="agency-conn-ic">${icon('wallet')}</span>
    <div class="agency-conn-tx"><b>Conexión de la agencia</b><span>${ok ? `Conectada · Company ID <code>${esc(s.companyId)}</code> · token ${esc('•••• ' + (s.tokenHint || ''))}` : 'Sin conectar. Con el token de agencia, Ágora lee la billetera: el gasto y el plan de cada subcuenta en Consumos.'}</span></div>
    <div class="agency-conn-acts">${ok ? `<a class="btn btn-sm" href="${href('/agencia/consumos')}">${icon('wallet')}Ver consumos</a>` : ''}<button class="btn btn-sm ${ok ? '' : 'btn-cta'}" type="button" data-agency-conn>${ok ? 'Cambiar' : 'Conectar la agencia'}</button></div>`;
  box.querySelector('[data-agency-conn]').onclick = () => agenciaConexionEditar(s, () => agenciaConexionPintar(box));
}
function agenciaConexionEditar(s, listo) {
  if (!esSuperAdmin()) return;
  const ok = !!(s.tokenSaved && s.companyId);
  const m = openModal(modalHead('Conexión de la agencia', 'Se conecta una sola vez para toda la agencia. Cada subcuenta usa su propio token; este es el de la agencia, para Consumos.') +
    `<form class="bx-form" novalidate><div class="bx-grid">
      <fieldset class="bx bx-wide">
        <legend>${icon('wallet')}Billetera y planes</legend>
        ${ok ? `<p class="conexion-estado is-ok">${icon('check')}Conectada. Token ${esc('•••• ' + (s.tokenHint || ''))}.</p>` : `<p class="conexion-estado is-none">${icon('info')}Sin conectar todavía.</p>`}
        <div class="bx-row con-row">
          <label class="fld"><span class="fld-l">Company ID</span>
            <input name="companyId" maxlength="80" autocomplete="off" spellcheck="false" class="ghl-in" placeholder="Ej: 5DP4iH6HLkQsiKESj6rh" value="${esc(s.companyId || '')}">
            <span class="fld-hint">Vista de agencia → Ajustes → Compañía.</span></label>
          <label class="fld"><span class="fld-l">Token de agencia</span>
            <input name="token" type="password" maxlength="2000" autocomplete="new-password" spellcheck="false" class="ghl-in" placeholder="${s.tokenSaved ? esc('Guardado •••• ' + (s.tokenHint || '') + ' · escribe otro para cambiarlo') : 'pit-…'}">
            <span class="fld-hint">Vista de agencia → Ajustes → Integraciones privadas, con permiso para ver la compañía y su billetera. Se guarda cifrado y no vuelve a mostrarse.</span></label>
        </div>
        <div class="bx-help" data-out role="status"></div>
      </fieldset>
     </div>
     <p class="fld-err" role="alert"></p>
     <div class="bx-foot"><p class="bx-help">${s.tokenSaved ? '<button class="btn btn-sm" type="button" data-forget>Quitar el token</button>' : 'No es el token de una subcuenta: es el de la agencia.'}</p><div class="acts"><button class="btn" type="button" data-close>Cancelar</button><button class="btn btn-cta" type="submit">Guardar y probar</button></div></div></form>`);
  const f = m.querySelector('form'), err = f.querySelector('.fld-err'), out = f.querySelector('[data-out]'), btn = f.querySelector('[type=submit]');
  f.onsubmit = async e => {
    e.preventDefault(); err.textContent = ''; out.textContent = '';
    const body = {companyId: f.companyId.value.trim()};
    if (f.token.value.trim()) body.token = f.token.value.trim();
    if (!body.companyId) { err.textContent = 'Escribe el Company ID de la agencia.'; f.companyId.focus(); return; }
    if (!body.token && !s.tokenSaved) { err.textContent = 'Pega el token de agencia.'; f.token.focus(); return; }
    busy(btn, true, 'Probando…');
    try {
      await agoraApi('admin/consumption/settings', {method: 'POST', body});
      f.token.value = '';
      const r = await agoraApi('admin/consumption/probar', {method: 'POST', body: {}});
      if (r.estado === 'conectada') { closeModal(); toast('Agencia conectada. Ya puedes ver los consumos.'); listo?.(); return; }
      s = r; err.textContent = r.error || 'No se pudo conectar.';
      f.token.placeholder = r.tokenSaved ? 'Guardado •••• ' + (r.tokenHint || '') + ' · escribe otro para cambiarlo' : 'pit-…';
      listo?.();
    } catch (x) { err.textContent = x.message; }
    finally { busy(btn, false); }
  };
  f.querySelector('[data-forget]')?.addEventListener('click', async () => {
    if (!confirm('¿Quitar el token de agencia? Consumos dejará de leer la billetera hasta que pegues otro.')) return;
    try { await agoraApi('admin/consumption/token', {method: 'DELETE'}); closeModal(); toast('Token de agencia quitado.'); listo?.(); }
    catch (x) { err.textContent = x.message; }
  });
}
const htmlNodo = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstChild; };
function agenciaCuentaEditar(a) {
  if (!esSuperAdmin()) return;
  const rubros=['Educación','Telecomunicaciones / ISP','Servicios profesionales','Comercio','Salud','Inmobiliario','Otro'];
  const est = a?.estado || 'activa';
  /* 2.1.11 · Editar datos de la empresa con el patrón de recuadros (.bx): Identidad, Clasificación,
     Licencia (solo al crear; luego vive en Cobros y fecha de corte) y Notas. Todo cabe en una pantalla. */
  const s = openModal(modalHead(a ? 'Datos de la empresa' : 'Nueva empresa y subcuenta', a ? 'Identidad y clasificación de esta subcuenta. Los cobros y la fecha de corte se editan en Cobros.' : 'Cada empresa tiene su propia identidad, módulos, datos y configuración.') +
    `<form class="bx-form" id="agency-identity-form" novalidate>
     <div class="bx-grid">
      <fieldset class="bx">
        <legend>${icon('briefcase')}Identidad</legend>
        <div class="bx-logo">
          <div class="bx-logo-prev" id="agency-logo-preview">${agenciaLogoHtml(a || {nombre:'Empresa'})}</div>
          <div class="bx-logo-acts">
            <label class="btn btn-sm">${icon('upload')}${a?.logo ? 'Cambiar logo' : 'Subir logo'}<input type="file" name="logoFile" accept="image/png,.png"></label>
            ${a?.logo ? `<label class="bx-check"><input type="checkbox" name="quitarLogo"> Quitar logo</label>` : `<input type="checkbox" name="quitarLogo" hidden>`}
            <span class="fld-feedback" id="fb-logo" role="status"></span>
            <p class="bx-help">${LOGO_AYUDA}</p>
          </div>
        </div>
        <label class="fld"><span class="fld-l">Nombre de la empresa <span class="req" aria-hidden="true">*</span></span>
          <input name="nombre" required maxlength="120" autocomplete="off" placeholder="Ej: NovaTech Soluciones" value="${esc(a?.nombre || '')}">
          <span class="fld-feedback" id="fb-nombre" role="status"></span>
        </label>
        <label class="fld"><span class="fld-l">Nombre de la subcuenta <span class="req" aria-hidden="true">*</span></span>
          <input name="subcuenta" required maxlength="120" autocomplete="off" placeholder="Ej: NovaTech · Operaciones" value="${esc(a?.subcuenta || a?.name || '')}">
          <span class="fld-feedback" id="fb-subcuenta" role="status"></span>
        </label>
      </fieldset>
      <fieldset class="bx">
        <legend>${icon('gear')}Clasificación</legend>
        <label class="fld"><span class="fld-l">Código interno <span class="req" aria-hidden="true">*</span></span>
          <input name="codigo" required maxlength="14" autocomplete="off" placeholder="Ej: NOV-OPS" class="mono-in" value="${esc(a?.codigo || (a?.nombre ? a.nombre.replace(/[^A-Za-z0-9]/g,'').slice(0,3).toUpperCase() + '-01' : ''))}">
          <span class="fld-hint">Solo lo ve la agencia. Ej.: NOV-OPS o STR-01.</span>
          <span class="fld-feedback" id="fb-codigo" role="status"></span>
        </label>
        <label class="fld">Rubro<select name="rubro">${rubros.map(x=>`<option value="${esc(x)}" ${x===(a?.rubro||'Otro')?'selected':''}>${esc(x)}</option>`).join('')}</select></label>
        <div class="bx-row">
          <label class="fld">Moneda<select name="moneda">${['USD','VES','EUR'].map(x=>`<option ${x===(a?.moneda||'USD')?'selected':''}>${x}</option>`).join('')}</select></label>
          <label class="fld">Estado<select name="estado"><option value="activa" ${est==='activa'?'selected':''}>Activa</option><option value="inactiva" ${est==='inactiva'?'selected':''}>Suspendida</option><option value="pendiente" ${est==='pendiente'?'selected':''}>Pendiente</option></select></label>
        </div>
      </fieldset>
      <fieldset class="bx bx-wide" id="bx-conexion">
        <legend>${icon('sync')}Conexión con la cuenta</legend>
        ${conexionEstadoHtml(a?.conexion)}
        <div class="bx-row con-row">
          <label class="fld"><span class="fld-l">Location ID</span>
            <input name="ghlLocation" maxlength="64" autocomplete="off" spellcheck="false" class="ghl-in" placeholder="Ej: a1B2c3D4e5F6g7H8i9J0" value="${esc(a?.conexion?.origen === 'subcuenta' ? (a.conexion.locationId || '') : '')}">
            <span class="fld-hint">Ajustes → Perfil del negocio.</span></label>
          <label class="fld"><span class="fld-l">Token de la subcuenta</span>
            <input name="ghlToken" type="password" maxlength="4000" autocomplete="new-password" spellcheck="false" class="ghl-in" placeholder="${a?.conexion?.origen === 'subcuenta' ? 'Guardado ' + esc(a.conexion.token || '') + ' · escribe otro para cambiarlo' : 'pit-…'}">
            <span class="fld-hint">Ajustes → Integraciones privadas. Se guarda cifrado; solo se ven sus 4 últimos caracteres.</span></label>
        </div>
        ${a?.conexion?.origen === 'subcuenta' ? `<div class="con-acts"><button class="btn btn-sm" type="button" id="ghl-probar">${icon('refresh')}Probar conexión</button><label class="bx-check"><input type="checkbox" name="ghlQuitar"> Quitar la conexión</label></div><div class="bx-help" id="ghl-probar-out" role="status"></div>` : '<p class="bx-help">Al guardar podrás probarla. El gasto de la billetera se conecta una sola vez para toda la agencia, en Subcuentas → Conexión de la agencia.</p>'}
      </fieldset>
      ${a?.conexion?.origen === 'subcuenta' ? `<fieldset class="bx bx-wide" id="bx-whatsapp">
        <legend>${icon('chat')}Plantillas de WhatsApp</legend>
        <p class="bx-help">Pasadas 24 horas desde el último mensaje del cliente, WhatsApp solo deja escribir con una plantilla aprobada. Cada plantilla se envía desde un <b>flujo de trabajo</b> de la cuenta: elige aquí cuáles. La Bandeja se los ofrece a todos los que pueden escribir.</p>
        <details class="wa-guia"><summary>Cómo preparar el flujo en la cuenta</summary><ol><li>Crea un flujo con la acción «Enviar WhatsApp» y elige la plantilla aprobada.</li><li>Activa «Permitir volver a entrar», para poder enviarla más de una vez al mismo contacto.</li><li>Publícalo. No necesita disparador: Ágora mete al contacto en el flujo.</li><li>La conexión de la subcuenta necesita el permiso de flujos de trabajo (lectura).</li></ol></details>
        <div class="wa-elegidos" data-wa-elegidos><p class="bx-help">Cargando…</p></div>
        <div class="wa-buscar"><label class="fld"><span class="fld-l">Buscar flujo por nombre</span><input type="search" data-wa-q maxlength="80" autocomplete="off" placeholder="Escribe parte del nombre"></label><button class="btn btn-sm" type="button" data-wa-cargar>${icon('refresh')}Cargar flujos de la cuenta</button></div>
        <div class="wa-cuenta" data-wa-cuenta role="region" aria-label="Flujos de la cuenta"></div>
        <div class="con-acts"><button class="btn btn-sm btn-cta" type="button" data-wa-guardar>Guardar plantillas</button></div>
        <div class="wa-res" data-wa-res role="status"></div>
      </fieldset>` : ''}
      ${perfilBx(a?.perfil, true)}
      ${paletaBx(a?.paleta)}
      ${a ? '' : `<fieldset class="bx">
        <legend>${icon('calendar')}Licencia</legend>
        <div class="bx-row">
          <label class="fld">Plan<input name="plan" maxlength="80" autocomplete="off" placeholder="Ej: Profesional anual"></label>
          <label class="fld">Fecha de corte<input type="date" name="vence"></label>
        </div>
        <p class="bx-help">Opcional. Luego se ajusta en Cobros y fecha de corte.</p>
      </fieldset>`}
      <fieldset class="bx ${a ? 'bx-wide' : ''}">
        <legend>${icon('edit')}Notas internas</legend>
        <label class="fld"><span class="sr-only">Notas internas</span><textarea name="notas" maxlength="500" rows="2" placeholder="Solo las ve la agencia">${esc(a?.notas||'')}</textarea></label>
      </fieldset>
     </div>
     <p class="fld-err" id="agency-form-global-err" role="alert"></p>
     <div class="bx-foot"><p class="bx-help">El tipo de cuenta arma el tablero inicial. La subcuenta puede ajustarlo después en Personalizar.</p><div class="acts"><button class="btn" type="button" data-close>Cancelar</button><button class="btn btn-cta" type="submit">${a ? 'Guardar cambios' : 'Crear subcuenta'}</button></div></div></form>`);

  const f = s.querySelector('#agency-identity-form');
  const probar = f.querySelector('#ghl-probar');
  if (a && f.querySelector('#bx-whatsapp')) waSubcuenta(f, a.id); // 2.25.0
  if (probar) probar.onclick = async () => {
    const out = f.querySelector('#ghl-probar-out'); busy(probar, true, 'Probando…');
    try { const r = await agoraApi('agency/accounts/conexion/probar', {method: 'POST', body: {id: a.id, requestId: 'ghl' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8)}}); f.querySelector('.conexion-estado')?.replaceWith(htmlNodo(conexionEstadoHtml(r))); if (r.estado === 'conectada' && Array.isArray(r.datos)) { const txt = {disponible: 'se puede leer', sin_permiso: 'sin permiso en el token', no_disponible: 'no disponible (o no conectado en la cuenta)', sin_red: 'sin respuesta'}; out.innerHTML = `<b>Conexión correcta.</b> Qué puede leer este token:<ul class="conexion-datos">${r.datos.map(d => `<li class="is-${esc(d.estado)}">${esc(d.nombre)}: ${esc(txt[d.estado] || d.estado)}</li>`).join('')}</ul>`; } else out.textContent = r.estado === 'conectada' ? 'Conexión correcta.' : (r.error || 'No se pudo conectar.'); }
    catch (x) { out.textContent = x.message; }
    finally { busy(probar, false); }
  };
  paletaConectar(f);
  perfilConectar(f);
  const globalErr = f.querySelector('#agency-form-global-err');
  const fbNombre = f.querySelector('#fb-nombre');
  const fbSubcuenta = f.querySelector('#fb-subcuenta');
  const fbCodigo = f.querySelector('#fb-codigo');
  const fbLogo = f.querySelector('#fb-logo');

  const CODIGO_REGEX = /^[A-Z0-9]{2,6}(-[A-Z0-9]{2,6})?$/;

  const setFieldStatus = (input, feedbackEl, isValid, msg) => {
    if (isValid === null) {
      input.classList.remove('is-invalid', 'is-valid');
      if (feedbackEl) { feedbackEl.className = 'fld-feedback'; feedbackEl.textContent = ''; }
      return;
    }
    if (isValid) {
      input.classList.remove('is-invalid');
      input.classList.add('is-valid');
      if (feedbackEl) {
        feedbackEl.className = 'fld-feedback ok';
        feedbackEl.textContent = msg || '✓ Correcto';
      }
    } else {
      input.classList.remove('is-valid');
      input.classList.add('is-invalid');
      if (feedbackEl) {
        feedbackEl.className = 'fld-feedback err';
        feedbackEl.textContent = msg || 'Campo inválido';
      }
    }
  };

  const validateNombre = (touched = false) => {
    const val = f.nombre.value.trim();
    if (!val) {
      if (touched) setFieldStatus(f.nombre, fbNombre, false, 'El nombre de la empresa es obligatorio.');
      return false;
    }
    if (val.length < 3) {
      setFieldStatus(f.nombre, fbNombre, false, `Mínimo 3 caracteres (actual: ${val.length}).`);
      return false;
    }
    setFieldStatus(f.nombre, fbNombre, true, '✓ Nombre de empresa válido');
    return true;
  };

  const validateSubcuenta = (touched = false) => {
    const val = f.subcuenta.value.trim();
    if (!val) {
      if (touched) setFieldStatus(f.subcuenta, fbSubcuenta, false, 'El nombre de la subcuenta es obligatorio.');
      return false;
    }
    if (val.length < 3) {
      setFieldStatus(f.subcuenta, fbSubcuenta, false, `Mínimo 3 caracteres (actual: ${val.length}).`);
      return false;
    }
    setFieldStatus(f.subcuenta, fbSubcuenta, true, '✓ Nombre de subcuenta válido');
    return true;
  };

  const validateCodigo = (touched = false) => {
    f.codigo.value = f.codigo.value.toUpperCase().replace(/[^A-Z0-9-]/g, '');
    const val = f.codigo.value.trim();
    if (!val) {
      if (touched) setFieldStatus(f.codigo, fbCodigo, false, 'El código corporativo es obligatorio.');
      return false;
    }
    if (!CODIGO_REGEX.test(val)) {
      setFieldStatus(f.codigo, fbCodigo, false, 'Formato inválido. Usa 2 a 6 letras/números, guion opcional y 2 a 6 letras/números (ej: NOV-OPS o STR-01).');
      return false;
    }
    setFieldStatus(f.codigo, fbCodigo, true, `✓ Código corporativo válido (${val})`);
    return true;
  };

  f.nombre.addEventListener('input', () => { validateNombre(false); if (globalErr) globalErr.textContent = ''; });
  f.nombre.addEventListener('blur', () => validateNombre(true));

  f.subcuenta.addEventListener('input', () => { validateSubcuenta(false); if (globalErr) globalErr.textContent = ''; });
  f.subcuenta.addEventListener('blur', () => validateSubcuenta(true));

  f.codigo.addEventListener('input', () => { validateCodigo(false); if (globalErr) globalErr.textContent = ''; });
  f.codigo.addEventListener('blur', () => validateCodigo(true));


  if (a) {
    if (f.nombre.value) validateNombre(false);
    if (f.subcuenta.value) validateSubcuenta(false);
    if (f.codigo.value) validateCodigo(false);
  }

  f.logoFile.addEventListener('change', async () => {
    const file = f.logoFile.files?.[0];
    if (!file) {
      setFieldStatus(f.logoFile, fbLogo, null, '');
      return;
    }
    try {
      const r = await logoPng(file);
      f.__logoPng = {file, data: r.data};
      f.querySelector('#agency-logo-preview').innerHTML = agenciaLogoHtml({ nombre: f.nombre.value || 'Empresa', logo: r.data });
      f.quitarLogo.checked = false;
      setFieldStatus(f.logoFile, fbLogo, true, '✓ ' + logoNota(r));
      if (globalErr) globalErr.textContent = '';
    } catch (x) {
      f.logoFile.value = ''; f.__logoPng = null;
      setFieldStatus(f.logoFile, fbLogo, false, x.message);
    }
  });

  f.quitarLogo.addEventListener('change', () => {
    if (f.quitarLogo.checked) {
      f.querySelector('#agency-logo-preview').innerHTML = agenciaLogoHtml({ nombre: f.nombre.value || 'Empresa' });
      setFieldStatus(f.logoFile, fbLogo, null, '');
    }
  });

  f.onsubmit = async e => {
    e.preventDefault();
    if (globalErr) globalErr.textContent = '';

    const validN = validateNombre(true);
    const validS = validateSubcuenta(true);
    const validC = validateCodigo(true);

    if (!validN || !validS || !validC) {
      if (globalErr) globalErr.textContent = 'Por favor corrige los campos señalados en rojo antes de guardar.';
      f.classList.remove('shake');
      void f.offsetWidth;
      f.classList.add('shake');
      const firstInvalid = f.querySelector('.is-invalid');
      if (firstInvalid) firstInvalid.focus();
      return;
    }

    const perfilR = perfilLeer(f);
    if (perfilR.error) { if (globalErr) globalErr.textContent = perfilR.error; return; }
    const nombre = f.nombre.value.trim();
    const subcuenta = f.subcuenta.value.trim();
    const codigo = f.codigo.value.trim().toUpperCase();

    const submitBtn = f.querySelector('[type=submit]');
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = 'Guardando…';
    }

    try {
      let logo = f.quitarLogo.checked ? null : a?.logo || null;
      if (f.logoFile.files?.[0] && !f.quitarLogo.checked) logo = f.__logoPng?.file === f.logoFile.files[0] ? f.__logoPng.data : (await logoPng(f.logoFile.files[0])).data;
      let paleta = null;
      try { paleta = paletaLimpia(JSON.parse(f.elements.namedItem('paleta')?.value || 'null')); } catch { paleta = null; }
      if (paleta && paleta.principal === PALETAS[0][2] && paleta.acento === PALETAS[0][3]) paleta = null;
      const payload = {
        ...(a ? { id: a.id } : {}),
        nombre,
        subcuenta,
        codigo,
        rubro: f.rubro.value,
        moneda: f.moneda.value,
        estado: f.estado.value,
        notas: f.notas.value.trim(),
        ...(f.plan ? { plan: f.plan.value.trim(), vence: f.vence.value || '' } : {}),
        logo,
        paleta,
        perfil: perfilR.perfil
      };
      // Agora New App: conexión con la cuenta. Token vacío = se conserva el guardado.
      const ghlLoc = f.ghlLocation.value.trim(), ghlTok = f.ghlToken.value.trim();
      if (f.ghlQuitar?.checked) payload.conexion = {quitar: true};
      else if (ghlLoc || ghlTok) payload.conexion = {locationId: ghlLoc, token: ghlTok, ...(a?.conexion?.companyId ? {companyId: a.conexion.companyId} : {})};
      await agoraApi('agency/accounts', { method: a ? 'PUT' : 'POST', body: payload });
      closeModal();
      await cargarAgencia();
      repaint();
      toast(a ? `Subcuenta "${subcuenta}" actualizada con éxito.` : `Subcuenta "${subcuenta}" creada exitosamente.`);
    } catch (x) {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = a ? 'Guardar cambios' : 'Crear subcuenta';
      }
      if (globalErr) globalErr.textContent = x.message || 'Error al procesar la solicitud.';
      f.classList.remove('shake');
      void f.offsetWidth;
      f.classList.add('shake');
    }
  };
}
/* 2.1.15 · El logo pasa por logoPng(): solo PNG, proporción revisada, sin pixelado. */
async function agenciaLeerLogo(file) { return (await logoPng(file)).data; }
async function agenciaUsuarios(id, accounts) {
  if (!esSuperAdmin()) return;
  try {
    const r = await agoraApi('agency/users?accountId=' + encodeURIComponent(id));
    const items = (r.items || []).map(u => ({...u, activo: u.activo ?? u.estado !== 'inactivo'}));
    const cuenta = accounts.find(a => String(a.id) === String(id));
    const s = openModal(modalHead('Usuarios de ' + esc(cuenta?.subcuenta || cuenta?.name || 'la subcuenta'), 'Miembros vinculados a esta cuenta') + `<div class="form"><div class="tw full"><table class="matriz"><thead><tr><th>Nombre</th><th>Correo</th><th>Rol</th><th>Estado</th><th><span class="sr-only">Acción</span></th></tr></thead><tbody>${items.map(u => `<tr><td><b>${esc(u.nombre)}</b></td><td>${esc(u.correo)}</td><td><span class="sc sc-info">${esc(u.rol)}</span></td><td><span class="sc ${u.activo ? 'sc-success' : 'sc-danger'}">${u.activo ? 'Activo' : 'Suspendido'}</span></td><td class="acc-usr-acc">${u.activo ? `<button type="button" class="btn btn-sm" data-revoke-user="${esc(u.id)}">${icon('pause')}Suspender</button>` : ''}<button type="button" class="btn btn-sm btn-danger" data-borrar-user="${esc(u.id)}">Eliminar</button></td></tr>`).join('') || '<tr><td colspan="5">Sin usuarios asignados</td></tr>'}</tbody></table></div><div class="form-ft"><button type="button" class="btn" data-close>Cerrar</button><button type="button" class="btn btn-cta" id="agency-add-member">Invitar persona</button></div></div>`, {wide: true});
    s.querySelector('#agency-add-member').onclick = () => agenciaUsuarioNuevo(accounts, id);
    s.querySelectorAll('[data-revoke-user]').forEach(b => b.onclick = () => {
      const u = items.find(x => String(x.id) === b.dataset.revokeUser);
      if (u) agenciaRevocarUsuario(cuenta || {id}, u, async () => { await cargarAgencia(); repaint(); await agenciaUsuarios(id, AGENCY_ACCOUNTS || accounts); });
    });
    s.querySelectorAll('[data-borrar-user]').forEach(b => b.onclick = () => {
      const u = items.find(x => String(x.id) === b.dataset.borrarUser);
      if (u) usuarioBorrar(u, {cuentaId: id, alTerminar: async () => { await cargarAgencia(); repaint(); await agenciaUsuarios(id, AGENCY_ACCOUNTS || accounts); }});
    });
  } catch (x) { toast(x.message); }
}
/* 2.24.0 · Desde Agencia también se invita (sin clave): la persona crea la suya con el correo y un código. */
/* 2.27.0 · Plantillas de WhatsApp por flujos de trabajo (solo dueños, en Agencia → subcuenta): elegir varios flujos, con buscador. */
const waPliega = t => String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
async function waSubcuenta(f, id) {
  const caja = f.querySelector('#bx-whatsapp'), res = caja.querySelector('[data-wa-res]'), box = caja.querySelector('[data-wa-elegidos]'), lista = caja.querySelector('[data-wa-cuenta]'), q = caja.querySelector('[data-wa-q]');
  let elegidos = [], cuenta = null, maximo = 40;
  const resumen = r => r?.resumen ? `<p class="bx-help">Últimos 30 días: ${int(r.resumen.pedidas)} ${r.resumen.pedidas === 1 ? 'plantilla pedida' : 'plantillas pedidas'}, ${int(r.resumen.vistas)} ya en la conversación.</p>` : '';
  const pintarElegidos = () => {
    box.innerHTML = elegidos.length ? `<p class="wa-t">Plantillas que ofrece la Bandeja (${int(elegidos.length)})</p>` + elegidos.map((x, i) => `<div class="wa-fila${x.estado === 'missing' ? ' wa-mal' : ''}" data-i="${i}">
      <div class="wa-fila-h"><span class="wa-cta">${esc(x.nombreCuenta || x.nombre)}${x.estado === 'missing' ? ' <span class="sc sc-bad">revisar: no está en la cuenta</span>' : ''}</span><button class="btn btn-sm btn-tint" type="button" data-wa-quitar="${i}" aria-label="Quitar ${esc(x.nombre)}">${icon('close')}Quitar</button></div>
      <label class="fld"><span class="fld-l">Nombre que ve el equipo</span><input data-wa-nombre maxlength="120" value="${esc(x.nombre)}"></label>
      <label class="fld"><span class="fld-l">Texto de la plantilla <small>(opcional, para la vista previa)</small></span><textarea data-wa-texto rows="2" maxlength="1024" placeholder="Copia aquí el texto aprobado, si quieres que el equipo lo vea antes de enviar">${esc(x.texto || '')}</textarea></label></div>`).join('')
      : '<p class="bx-help">Todavía no hay plantillas. Carga los flujos de la cuenta y marca los que envían una plantilla.</p>';
    box.querySelectorAll('.wa-fila').forEach(row => {
      const x = elegidos[+row.dataset.i];
      row.querySelector('[data-wa-nombre]').oninput = e => { x.nombre = e.target.value; };
      row.querySelector('[data-wa-texto]').oninput = e => { x.texto = e.target.value; };
    });
    box.querySelectorAll('[data-wa-quitar]').forEach(b => b.onclick = () => { elegidos.splice(+b.dataset.waQuitar, 1); pintarElegidos(); pintarCuenta(); });
  };
  const pintarCuenta = () => {
    if (!cuenta) { lista.innerHTML = ''; return; }
    const t = waPliega(q.value.trim()), ver = cuenta.filter(w => !t || waPliega(w.nombre).includes(t));
    const marcado = new Set(elegidos.map(x => x.id));
    lista.innerHTML = `<p class="bx-help">${t ? `${int(ver.length)} de ${int(cuenta.length)} flujos` : `${int(cuenta.length)} flujos en la cuenta`}. Marca los que envían una plantilla.</p>` + (ver.length ? `<ul class="wa-lista">${ver.slice(0, 150).map(w => `<li><label class="bx-check${w.estado !== 'publicado' ? ' off' : ''}"><input type="checkbox" data-wa-id="${esc(w.id)}"${marcado.has(w.id) ? ' checked' : ''}${w.estado !== 'publicado' ? ' disabled' : ''}> <span>${esc(w.nombre)}</span>${w.estado !== 'publicado' ? ' <span class="sc sc-gray">borrador</span>' : ''}</label></li>`).join('')}</ul>${ver.length > 150 ? '<p class="bx-help">Se muestran los primeros 150: escribe más del nombre para acotar.</p>' : ''}` : '<p class="bx-help">Ningún flujo tiene ese nombre.</p>');
    lista.querySelectorAll('[data-wa-id]').forEach(c => c.onchange = () => {
      const w = cuenta.find(x => x.id === c.dataset.waId);
      if (c.checked) { if (elegidos.length >= maximo) { c.checked = false; toast(`Se pueden elegir hasta ${maximo} flujos.`); return; } elegidos.push({id: w.id, nombre: w.nombre, nombreCuenta: w.nombre, texto: '', estado: 'published'}); }
      else elegidos = elegidos.filter(x => x.id !== w.id);
      pintarElegidos();
    });
  };
  const cargar = async b => {
    if (b) busy(b, true, 'Cargando…');
    try { const r = await agoraApi('agency/accounts/whatsapp', {method: 'POST', body: {accountId: id, buscar: ''}}); cuenta = r.cuenta || []; pintarCuenta(); }
    catch (x) { lista.innerHTML = `<p class="fld-err">${esc(x.message)}</p>`; } finally { if (b) busy(b, false); }
  };
  try { const r = await agoraApi('agency/accounts/whatsapp?accountId=' + encodeURIComponent(id)); elegidos = r.flujos || []; maximo = r.maximo || 40; pintarElegidos(); res.innerHTML = resumen(r); }
  catch (x) { box.innerHTML = `<p class="fld-err">${esc(x.message)}</p>`; }
  caja.querySelector('[data-wa-cargar]').onclick = e => cargar(e.currentTarget);
  q.oninput = () => { if (cuenta) pintarCuenta(); };
  q.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); if (!cuenta) cargar(caja.querySelector('[data-wa-cargar]')); } };
  caja.querySelector('[data-wa-guardar]').onclick = async e => {
    const b = e.currentTarget; busy(b, true, 'Guardando…');
    try { const r = await agoraApi('agency/accounts/whatsapp', {method: 'PUT', body: {accountId: id, flujos: elegidos.map(x => ({id: x.id, nombre: x.nombre, texto: x.texto || ''}))}}); elegidos = r.flujos || []; pintarElegidos(); pintarCuenta(); res.innerHTML = resumen(r); toast(elegidos.length ? `Plantillas guardadas: la Bandeja ofrece ${elegidos.length}.` : 'Sin plantillas: la Bandeja no ofrece ninguna.'); }
    catch (x) { res.innerHTML = `<p class="fld-err">${esc(x.message)}</p>`; } finally { busy(b, false); }
  };
}
function agenciaUsuarioNuevo(accounts, selected = '') {
  if (!esSuperAdmin()) return;
  const roles = Object.keys(ROLES_SISTEMA).filter(r => r !== 'SUPERADMIN');
  const s = openModal(modalHead('Invitar persona', 'Elige cómo entra: con una invitación por correo o con una clave temporal que tú le envías.') + `<form class="form" novalidate>
    <label class="fld">Subcuenta<select name="accountId" required>${accounts.map(a => `<option value="${esc(a.id)}" ${String(selected) === String(a.id) ? 'selected' : ''}>${esc(a.subcuenta || a.name || a.nombre)}</option>`).join('')}</select></label>
    <label class="fld">Nombre y apellido<input name="nombre" required maxlength="120"></label>
    <label class="fld">Correo<input name="correo" type="email" required></label>
    <label class="fld">Rol<select name="rol">${roles.map(r => `<option value="${r}" ${r === 'EJECUTIVO' ? 'selected' : ''}>${esc(ROLES_SISTEMA[r].l)}</option>`).join('')}</select></label>
    ${ACC_MODO}
    <label class="fld-chk"><input type="checkbox" name="enCuenta" checked> <span><b>Crearla también en la cuenta</b> con los permisos de su rol, si la subcuenta está conectada. Si su correo ya está en la cuenta, solo se enlaza.</span></label>
    <label class="fld-chk fld-sub" data-sin-correo><input type="checkbox" name="sinCorreo" checked> <span><b>Sin el correo de bienvenida de la cuenta</b>: entrará solo por Ágora (con la invitación de Ágora).</span></label>
    <p class="fld-err" role="alert"></p><div class="form-ft"><button class="btn" type="button" data-close>Cancelar</button><button class="btn btn-cta" type="submit">Invitar persona</button></div></form>`);
  accModoVigilar(s.querySelector('form')); // 2.39.0
  sinCorreoVigilar(s.querySelector('form')); // 2.44.0
  s.querySelector('form').onsubmit = async e => {
    e.preventDefault(); const f = e.currentTarget, err = f.querySelector('.fld-err'), fd = Object.fromEntries(new FormData(f));
    if (!String(fd.nombre || '').trim() || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(String(fd.correo || '').trim())) { err.textContent = 'Escribe el nombre y un correo válido.'; return; }
    if (fd.enCuenta && String(fd.nombre).trim().split(/\s+/).length < 2) { err.textContent = 'Para crearla en la cuenta escribe nombre y apellido.'; return; }
    const b = f.querySelector('[type=submit]'); busy(b, true, 'Invitando…');
    try {
      const r = await agoraApi('agency/users', {method: 'POST', body: {accountId: fd.accountId, nombre: fd.nombre.trim(), correo: fd.correo.trim(), rol: fd.rol, enCuenta: !!fd.enCuenta, sinCorreo: !!fd.sinCorreo, acceso: fd.acceso || 'invitacion'}});
      closeModal(); await cargarAgencia(); if (R.view === 'agencyTeam') { try { USR = await agoraApi('agency/usuarios'); } catch {} } repaint(); if (r?.clave) claveTemporalModal(fd.nombre, fd.correo, r.clave, r.cuenta); else invitadoModal(fd, r);
    } catch (x) { busy(b, false); err.textContent = x.message; }
  };
}
function usuarioNombreModal(u) {
  if (!esAdmin() && !esSuperAdmin()) return;
  const s=openModal(modalHead('Editar nombre de usuario',esc(u.correo))+`<form class="form"><label class="fld">Nombre completo<input name="nombre" maxlength="120" required value="${esc(u.nombre||'')}"></label><p class="fld-err" role="alert"></p><div class="form-ft"><button type="button" class="btn" data-close>Cancelar</button><button type="submit" class="btn btn-cta">Guardar nombre</button></div></form>`);
  s.querySelector('form').onsubmit=async e=>{e.preventDefault();const f=e.currentTarget,nombre=f.nombre.value.trim();if(!nombre){f.querySelector('.fld-err').textContent='Escribe el nombre.';return;}try{await agoraApi('workspace/usuarios/nombre',{method:'POST',body:{id:u.id,nombre}});await cargarUsuarios(true);closeModal();repaint();toast('Nombre actualizado.');}catch(x){f.querySelector('.fld-err').textContent=x.message;}};
}

/* 2.4.0 · Enlace de cada persona con su usuario de la cuenta conectada. De él depende qué ve un ejecutivo (solo lo asignado a ese usuario). */
let EQUIPO_CUENTA = null;
async function cargarEquipoCuenta(actualizar = false) {
  if (!conectada() || !puede('usuarios.administrar')) { EQUIPO_CUENTA = null; return null; }
  try { EQUIPO_CUENTA = await agoraApi('workspace/usuarios/equipo', actualizar ? {method: 'POST', body: {}} : {}); }
  catch (x) { if (actualizar) throw x; EQUIPO_CUENTA = null; }
  return EQUIPO_CUENTA;
}
/** Personas de la cuenta que todavía no están enlazadas con nadie (o con `salvo`). */
function equipoLibre(salvo) {
  const tomados = new Set((DATOS.usuarios || []).filter(x => x.enlace && String(x.id) !== String(salvo?.id)).map(x => x.enlace.id));
  return (EQUIPO_CUENTA?.items || []).filter(t => !tomados.has(t.id));
}
const equipoOpciones = (lista, elegido) => lista.map(t => `<option value="${esc(t.id)}" ${t.id === elegido ? 'selected' : ''}>${esc(t.nombre)}${t.correo ? ' · ' + esc(t.correo) : ''}</option>`).join('');
async function usuarioEnlaceModal(u) {
  if (!esAdmin() && !esSuperAdmin()) return;
  await cargarEquipoCuenta();
  const libres = equipoLibre(u);
  const s = openModal(modalHead('Enlazar con la cuenta', esc(u.nombre) + ' · ' + esc(u.correo)) + `<form class="form" novalidate>
    <p class="bx-help">Elige qué persona de la cuenta es. Un ejecutivo ve solo las conversaciones, contactos y oportunidades asignadas a esa persona.</p>
    <label class="fld">Persona en la cuenta<select name="enlace"><option value="">${u.enlace?.auto || !u.enlace ? 'Automático: la que tenga su mismo correo' : 'Volver a automático (por correo)'}</option>${equipoOpciones(libres, u.enlace && !u.enlace.auto ? u.enlace.id : '')}</select></label>
    <p class="bx-help">${u.enlace ? `Ahora: enlazado con <b>${esc(u.enlace.nombre)}</b>${u.enlace.auto ? ' (por tener el mismo correo)' : ''}.` : 'Ahora: sin enlazar. Nadie en la cuenta tiene su correo.'}${libres.length ? '' : ' No hay personas libres en la cuenta: pulsa «Actualizar equipo».'}</p>
    <p class="fld-err" role="alert"></p>
    <div class="form-ft"><button class="btn" type="button" data-close>Cancelar</button><button class="btn btn-cta" type="submit">Guardar enlace</button></div></form>`);
  const f = s.querySelector('form');
  f.onsubmit = async e => {
    e.preventDefault(); const b = f.querySelector('[type=submit]'); busy(b, true, 'Guardando…');
    try { await agoraApi('workspace/usuarios/enlace', {method: 'POST', body: {id: u.id, enlace: f.enlace.value}}); await cargarUsuarios(true); closeModal(); repaint(); toast('Enlace guardado.'); }
    catch (x) { busy(b, false); f.querySelector('.fld-err').textContent = x.message; }
  };
}
function usuarioModal(previo) {
  const roles = Object.keys(ROLES_SISTEMA).filter(r => r !== 'SUPERADMIN');
  const s = openModal(modalHead(previo ? 'Cambiar rol' : 'Invitar persona', previo ? esc(previo.nombre) : 'Elige cómo entra: con una invitación por correo o con una clave temporal que tú le envías.')
    + `<form class="form" novalidate>
      ${previo || !equipoLibre().length ? '' : `<label class="fld">Traer del equipo de la cuenta <small>(opcional)</small><select name="enlace"><option value="">Persona nueva, sin enlazar</option>${equipoOpciones(equipoLibre(), '')}</select><span class="fld-hint">Rellena su nombre y correo, y la deja enlazada.</span></label>`}
      ${previo ? '' : `<label class="fld">Nombre completo<input name="nombre" autofocus></label><label class="fld">Correo<input name="correo" type="email"></label>
      ${ACC_MODO}
      ${conectada() ? `<label class="fld-chk"><input type="checkbox" name="enCuenta" checked> <span><b>Crearla también en la cuenta</b> con los permisos de su rol y dejarla enlazada. Si su correo ya está en la cuenta, solo se enlaza y se le ajustan los permisos.</span></label><label class="fld-chk fld-sub" data-sin-correo><input type="checkbox" name="sinCorreo" checked> <span><b>Sin el correo de bienvenida de la cuenta</b>: entrará solo por Ágora (con la invitación de Ágora).</span></label>` : ''}`}
      <div class="seg-fld">Rol${seg('rol-sys', roles.map(r => [r, ROLES_SISTEMA[r].l]), previo?.rol || 'EJECUTIVO', 'Rol')}</div>
      <ul class="role-help">${roles.map(r => `<li><span class="rol-punto" style="--c:${ROLES_SISTEMA[r].c}"></span><span><b class="strong">${esc(ROLES_SISTEMA[r].l)}:</b> ${esc(ROLES_SISTEMA[r].d)}</span></li>`).join('')}</ul>
      <p class="fld-err" role="alert"></p>
      <div class="form-ft"><button class="btn" type="button" data-close>Cancelar</button><button class="btn btn-cta" type="submit">${previo ? 'Guardar rol' : 'Invitar persona'}</button></div></form>`);
  const f = s.querySelector('form');
  s.querySelector('[data-regen]')?.addEventListener('click', () => { f.clave.value = claveAzar(); });
  if (!previo) accModoVigilar(f);
  if (!previo) sinCorreoVigilar(f); // 2.44.0
  f.enlace?.addEventListener('change', () => { const t = (EQUIPO_CUENTA?.items || []).find(x => x.id === f.enlace.value); if (t) { f.nombre.value = t.nombre; f.correo.value = t.correo; } });
  f.onsubmit = async ev => {
    ev.preventDefault();
    const fd = Object.fromEntries(new FormData(f)), err = f.querySelector('.fld-err');
    if (!fd.enlace) delete fd.enlace;
    fd.rol = f.querySelector('[data-seg="rol-sys"] .is-on')?.dataset.v || 'EJECUTIVO';
    if (!previo) {
      if (!String(fd.nombre || '').trim() || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(String(fd.correo || '').trim())) { err.textContent = 'Escribe el nombre y un correo válido.'; return; }
      if (fd.enCuenta && String(fd.nombre).trim().split(/\s+/).length < 2) { err.textContent = 'Para crearla en la cuenta escribe nombre y apellido.'; return; }
    }
    const b = f.querySelector('[type=submit]'); busy(b, true, 'Guardando…');
    try {
      let r;
      if (previo) r = await agoraApi('workspace/usuarios/rol', {method: 'POST', body: {id: previo.id, rol: fd.rol}});
      else r = await agoraApi('workspace/usuarios/invitar', {method: 'POST', body: {nombre: fd.nombre, correo: fd.correo, rol: fd.rol, enlace: fd.enlace || '', enCuenta: !!fd.enCuenta, sinCorreo: !!fd.sinCorreo, acceso: fd.acceso || 'invitacion'}});
      closeModal(); await cargarUsuarios(true); repaint();
      if (previo) { cuentaAviso(r?.cuenta, 'Rol actualizado.'); return; }
      if (r?.clave) return claveTemporalModal(fd.nombre, fd.correo, r.clave, r.cuenta);
      return invitadoModal(fd, r);
    } catch (x) { busy(b, false); err.textContent = x.message; }
  };
}
/* 2.22.0 · Invitaciones y la cuenta. cuentaAviso: la acción en Ágora salió bien; dice además qué pasó en la cuenta. */
function cuentaAviso(c, base) {
  if (!c) { toast(base); return; }
  if (c.ok) { toast(`${base} ${c.mensaje || ''}`.trim()); return; }
  openModal(modalHead(base, 'En Ágora quedó hecho. En la cuenta, no:') + `<div class="form"><p class="dialog-copy">${esc(c.mensaje || 'La cuenta no respondió.')}</p><div class="form-ft"><button class="btn btn-cta" type="button" data-close>Entendido</button></div></div>`);
}
/* 2.39.0 · Clave temporal (pedido del usuario): además de la invitación por correo, la administración puede crear una clave
   para copiarla y enviarla. Se muestra una sola vez; al entrar, la persona crea la suya (claveCrearModal). Nunca para dueños. */
const ACC_MODO = `<fieldset class="acc-modo"><legend>Cómo entra</legend><div class="pfl-ops pfl-2">
  <label class="pfl-op"><input type="radio" name="acceso" value="invitacion" checked><span><b>Invitación por correo</b><small>Le llega un correo y crea su clave con un código.</small></span></label>
  <label class="pfl-op"><input type="radio" name="acceso" value="clave"><span><b>Clave temporal</b><small>Ágora crea una clave para que la copies y se la envíes. Al entrar, crea la suya.</small></span></label></div></fieldset>`;
// 2.44.0 · «Sin el correo de bienvenida de la cuenta» solo tiene sentido si se crea en la cuenta.
function sinCorreoVigilar(f) {
  const en = f?.querySelector('[name=enCuenta]'), sc = f?.querySelector('[data-sin-correo]');
  if (!en || !sc) return;
  const ver = () => { sc.hidden = !en.checked; };
  en.addEventListener('change', ver); ver();
}
function accModoVigilar(f, base = 'Invitar persona') {
  const b = f.querySelector('[type=submit]'), fijar = () => { b.textContent = f.querySelector('[name=acceso]:checked')?.value === 'clave' ? 'Crear con clave temporal' : base; };
  f.querySelectorAll('[name=acceso]').forEach(x => x.addEventListener('change', fijar)); fijar();
}
function claveTemporalModal(nombre, correo, clave, cuenta) {
  const dir = location.origin, msg = `Hola, ${String(nombre || '').split(' ')[0]}. Ya tienes acceso a Ágora.\nEntra en ${dir} con tu correo ${correo} y esta clave temporal: ${clave}\nAl entrar, Ágora te pide crear tu propia clave.`;
  const s = openModal(modalHead('Clave temporal', esc(nombre) + ' · ' + esc(correo)) + `<div class="form">
    <div class="secret ct-clave"><small>Cópiala y envíasela. Por seguridad no se vuelve a mostrar.</small><code data-clave>${esc(clave)}</code>
      <div class="row"><button class="btn btn-sm btn-cta" type="button" data-cc="clave">Copiar clave</button><button class="btn btn-sm" type="button" data-cc="msg">Copiar mensaje para enviar</button></div></div>
    <p class="src">Entra en <b>${esc(location.host)}</b> con su correo y esta clave. Al entrar, Ágora le pide crear su propia clave; hasta entonces no puede guardar nada.</p>
    ${cuenta ? `<ul class="inv-res"><li class="inv-l ${cuenta.ok ? 'ok' : 'no'}"><span class="lt ${cuenta.ok ? 'lt-ok' : 'lt-warn'}"><i aria-hidden="true"></i></span><span>${esc(cuenta.mensaje || '')}</span></li></ul>` : ''}
    <div class="form-ft"><button class="btn btn-cta" type="button" data-close>Listo</button></div></div>`);
  s.querySelectorAll('[data-cc]').forEach(b => b.onclick = () => copy(b.dataset.cc === 'clave' ? clave : msg, b.dataset.cc === 'clave' ? 'Clave copiada' : 'Mensaje copiado'));
}
async function claveTemporalGenerar(u, alTerminar, ruta = 'workspace/usuarios/clave-temporal') {
  confirmModal('Generar clave temporal', `Ágora crea una clave nueva para <b>${esc(u.nombre)}</b> para que la copies y se la envíes. Su clave actual deja de servir y se cierran sus sesiones. Al entrar, crea la suya.`, 'Generar clave', async () => {
    const r = await agoraApi(ruta, {method: 'POST', body: {id: u.id}}); try { await alTerminar?.(); } catch {}
    setTimeout(() => claveTemporalModal(u.nombre, u.correo, r.clave), 220);
  });
}
/** Al entrar con una clave temporal: crear la clave propia. No se cierra hasta crearla (o salir). */
function claveCrearModal() {
  const s = openModal(`<div class="modal-h" data-fijo><div><h2>Crea tu clave</h2><p>Entraste con una clave temporal. Crea la tuya para seguir: mínimo 12 caracteres.</p></div></div>
    <form class="form" novalidate autocomplete="on"><input type="email" name="usuario" value="${esc(AGORA_ME?.correo || ME?.correo || '')}" autocomplete="username" hidden>
    <label class="fld">Clave nueva<input name="clave" type="password" autocomplete="new-password" minlength="12" maxlength="72" autofocus></label>
    <label class="fld">Repite la clave<input name="otra" type="password" autocomplete="new-password" maxlength="72"></label>
    <p class="fld-err" role="alert"></p>
    <div class="form-ft"><button class="btn" type="button" data-salir>Salir</button><button class="btn btn-cta" type="submit">Guardar mi clave</button></div></form>`);
  const f = s.querySelector('form'), err = f.querySelector('.fld-err');
  f.querySelector('[data-salir]').onclick = async () => { try { await agoraApi('logout', {method: 'POST', body: {}}); } catch {} location.href = '/entrar'; };
  f.onsubmit = async e => {
    e.preventDefault(); const c = f.clave.value;
    if (c.length < 12) { err.textContent = 'La clave debe tener al menos 12 caracteres.'; return; }
    if (c !== f.otra.value) { err.textContent = 'Las dos claves no coinciden.'; return; }
    const b = f.querySelector('[type=submit]'); busy(b, true, 'Guardando…'); err.textContent = '';
    try { await agoraApi('clave/temporal', {method: 'POST', body: {clave: c}}); if (AGORA_ME) AGORA_ME.claveTemporal = false; if (typeof ME === 'object' && ME) ME.claveTemporal = false; closeModal(true); toast('Listo: ya tienes tu propia clave.'); }
    catch (x) { busy(b, false); err.textContent = x.message; }
  };
}
function invitadoModal(fd, r) {
  const inv = r?.invitacion || {}, c = r?.cuenta;
  const fila = (ok, txt) => `<li class="inv-l ${ok ? 'ok' : 'no'}"><span class="lt ${ok ? 'lt-ok' : 'lt-warn'}"><i aria-hidden="true"></i></span><span>${esc(txt)}</span></li>`;
  const s = openModal(modalHead('Persona invitada', esc(fd.nombre) + ' · ' + esc(fd.correo)) + `<div class="form"><ul class="inv-res">
    ${fila(!!inv.enviada, inv.mensaje || 'Invitación enviada.')}
    ${c ? fila(!!c.ok, c.mensaje || '') : ''}</ul>
    <p class="src">Su estado será «Invitación pendiente» hasta que cree su clave. Desde «Opciones» puedes reenviar la invitación${c && !c.ok ? ' o volver a «Crear en la cuenta»' : ''}.</p>
    <div class="form-ft"><button class="btn btn-cta" type="button" data-close>Listo</button></div></div>`);
}
function usuarioMenu(id, ancla) {
  const u = (DATOS.usuarios || []).find(x => String(x.id) === String(id));
  if (!u) return;
  const el = openPop(ancla, `${u.invitacion ? `<button type="button" data-u="invitar">${icon('mail')}Reenviar invitación</button>` : u.estado !== 'inactivo' && !u.yo ? `<button type="button" data-u="invitar">${icon('mail')}Enviar enlace para crear una clave nueva</button>` : ''}${u.estado !== 'inactivo' && !u.yo && !['MASTER', 'SUPERADMIN'].includes(u.rol) ? `<button type="button" data-u="temporal">${icon('lock')}Generar clave temporal</button>` : ''}${conectada() && !u.enlace ? `<button type="button" data-u="cuenta">${icon('plus')}Crear en la cuenta</button>` : ''}<button type="button" data-u="nombre">${icon('edit')}Cambiar nombre</button><button type="button" data-u="rol">${icon('shield')}Cambiar rol</button><button type="button" data-u="permisos">${icon('check')}Permisos individuales</button>${esSuperAdmin() && !u.yo && !['MASTER', 'SUPERADMIN'].includes(u.rol) && u.estado !== 'inactivo' && !u.invitacion ? `<button type="button" data-u="entrar">${icon('eye')}Entrar como</button>` : ''}${conectada() ? `<button type="button" data-u="enlace">${icon('sync')}Enlazar con la cuenta</button>` : ''}${u.estado === 'inactivo' ? `<button type="button" data-u="on">${icon('check')}Reactivar</button>` : `<button type="button" data-u="off">${icon('pause')}Suspender</button>`}${String(u.id) !== String(ME?.id ?? AGORA_ME?.id) ? `<button type="button" class="is-danger" data-u="borrar">${icon('warn')}Eliminar</button>` : ''}`, 'ctx', {align: 'right'});
  if (!el) return;
  el.setAttribute('role', 'menu');
  el.onclick = async e => {
    const a = e.target.closest('[data-u]')?.dataset.u; if (!a) return; closePop();
    if (a === 'nombre') return usuarioNombreModal(u);
    if (a === 'rol') return usuarioModal(u);
    if (a === 'permisos') return permisosUsuarioModal(u);
    if (a === 'entrar') return entrarComo(u);
    if (a === 'enlace') return usuarioEnlaceModal(u);
    if (a === 'temporal') return claveTemporalGenerar(u, async () => { await cargarUsuarios(true); repaint(); });
    if (a === 'invitar') { try { const r = await agoraApi('workspace/usuarios/invitacion', {method: 'POST', body: {id: u.id}}); toast(r.invitacion?.mensaje || 'Enviado.'); } catch (x) { toast(x.message); } return; }
    if (a === 'cuenta') { try { const r = await agoraApi('workspace/usuarios/cuenta', {method: 'POST', body: {id: u.id}}); await cargarUsuarios(true); repaint(); toast(r.mensaje || 'Creada en la cuenta.'); } catch (x) { toast(x.message); } return; }
    if (a === 'borrar') return usuarioBorrar(u, {alTerminar: async () => { await cargarUsuarios(true); repaint(); }});
    const estado = a === 'off' ? 'inactivo' : 'activo';
    confirmModal(a === 'off' ? 'Suspender persona' : 'Reactivar persona',
      a === 'off' ? `${esc(u.nombre)} dejará de entrar al sistema y se cierran sus sesiones. Sus datos se conservan y puedes reactivarla cuando quieras.` : `${esc(u.nombre)} podrá entrar otra vez.`,
      a === 'off' ? 'Suspender' : 'Reactivar',
      async () => { const r = await agoraApi('workspace/usuarios/estado', {method: 'POST', body: {id: u.id, estado}}); await cargarUsuarios(true); repaint(); cuentaAviso(r?.cuenta, a === 'off' ? 'Persona suspendida.' : 'Persona reactivada.'); },
      a === 'off');
  };
}
/** El logo del cliente: se lee en el navegador y se manda al servidor junto al nombre. */
async function guardarIdentidad(form) {
  const err = form.querySelector('.fld-err'), b = form.querySelector('[type=submit]');
  err.textContent = '';
  const nombre = form.elements.namedItem('nombre').value.trim();
  const subcuenta = form.elements.namedItem('subcuenta').value.trim();
  if (!nombre || !subcuenta) { err.textContent = 'Indica el nombre de la empresa y de la subcuenta.'; return; }
  if (nombre.length > 120 || subcuenta.length > 120) { err.textContent = 'Los nombres no deben superar 120 caracteres.'; return; }
  const archivo = form.elements.namedItem('logo').files?.[0];
  let logo = ESPACIO?.logo || null;
  if (archivo) {
    try { logo = form.__logoPng?.file === archivo ? form.__logoPng.data : (await logoPng(archivo)).data; }
    catch (x) { err.textContent = x.message || 'No se pudo leer el logo.'; return; }
  }
  let paleta = null;
  try { paleta = paletaLimpia(JSON.parse(form.elements.namedItem('paleta')?.value || 'null')); } catch { paleta = null; }
  if (paleta && paleta.principal === PALETAS[0][2] && paleta.acento === PALETAS[0][3]) paleta = null; // Ágora = sin paleta propia
  busy(b, true, 'Guardando…');
  try {
    const d = await agoraApi('workspace/branding', {method: 'POST', body: {nombre, subcuenta, logo, paleta}});
    ESPACIO = {...(ESPACIO || {}), ...d, nombre, subcuenta, logo: d?.logo !== undefined ? d.logo : logo, paleta: d?.paleta !== undefined ? d.paleta : paleta};
    if (DATOS.resumen?.espacios) {
      DATOS.resumen.espacios = DATOS.resumen.espacios.map(e =>
        String(e.id) === String(ESPACIO.id ?? DATOS.resumen.espacios[0]?.id)
          ? {...e, nombre, subcuenta, logo: ESPACIO.logo} : e);
    }
    topbar(); repaint(); toast('Identidad de la empresa y subcuenta guardada.');
  } catch (x) { err.textContent = x.message || 'No se pudo guardar la identidad.'; }
  finally { busy(b, false); }
}
/* ---------- Revocar acceso de un usuario de subcuenta ---------- */
function agenciaRevocarUsuario(cuenta, u, alTerminar) {
  dialogoConfirmarAccionCritica({
    titulo: '¿Suspender a este usuario?', subtitulo: 'Usuarios de ' + (cuenta?.subcuenta || cuenta?.nombre || 'la subcuenta'),
    itemTipo: 'Usuario de subcuenta', itemNombre: `${u.nombre} (${u.correo})`,
    consecuencias: ['Su sesión se cierra de inmediato en todos los equipos.', 'No podrá entrar a esta subcuenta hasta que lo reactives (en Usuarios y roles de la subcuenta).', 'Sus datos se conservan. La suspensión queda en la auditoría de la subcuenta.'],
    textoConfirmar: 'Suspender',
    onConfirm: async () => {
      await agoraApi(`agency/users?accountId=${encodeURIComponent(cuenta.id)}&userId=${encodeURIComponent(u.id)}`, {method: 'DELETE'});
      toast(`${u.nombre} quedó suspendido.`);
      await alTerminar?.();
    },
  });
}

/* ---------- Revocar a un Superadmin de agencia (solo Master) ---------- */
function agenciaRevocarEquipo(u) {
  dialogoConfirmarAccionCritica({
    titulo: '¿Revocar al usuario de agencia?', subtitulo: 'Privilegios de Superadmin',
    itemTipo: 'Superadmin de agencia', itemNombre: `${u.nombre} (${u.correo})`,
    consecuencias: ['Pierde de inmediato el acceso a todas sus subcuentas asignadas.', 'Sus sesiones abiertas se cierran.', 'Puedes reactivarlo desde Editar acceso.'],
    textoConfirmar: 'Revocar privilegios',
    onConfirm: async () => {
      await agoraApi('agency/team', {method: 'PUT', body: {id: u.id, nombre: u.nombre, correo: u.correo, rol: u.rol, tenants: u.tenants || [], activo: false}});
      GOV.team = null; render(); toast(`Accesos revocados para ${u.nombre}.`);
    },
  });
}
/* =====================================================================================
   2.1.17 · Embudos, indicadores (KPI) y gestión unificada de usuarios
   -------------------------------------------------------------------------------------
   1. Embudos (Personalizar → Embudos): por subcuenta, crear, renombrar y borrar embudos; por
      etapa: nombre, orden (arrastrar o flechas), color, probabilidad, tipo (abierta, ganada,
      perdida), días meta en la etapa y si cuenta como lead, cita o cierre para los KPI.
      API workspace/embudos. Se guarda en los mismos registros 'pipeline' que leen Oportunidades
      y el ARP, así que esos módulos ven el cambio sin tocar agora-modulos.js.
   2. Indicadores (KPI) (Personalizar → Indicadores): activar, renombrar, ordenar, meta, formato,
      umbrales verde/ámbar, «más es mejor» o «menos es mejor», fuente (lista fija de métricas que
      la app ya calcula) y KPI personalizados A ÷ B o A − B. API workspace/indicadores. Las metas
      del mes son las mismas del ARP (ajuste board.<periodo>): no se duplican.
      Se ven en el Inicio (tarjetas con semáforo) y en el ARP (nombre propio y chip de meta).
   3. Agencia → Gestión de usuarios: Master y Superadmin ven y editan a todos los usuarios a su
      alcance (agencia y subcuentas) en una sola tabla. API agency/usuarios.
   ===================================================================================== */

const kClon = v => JSON.parse(JSON.stringify(v ?? null));
const kNuevoId = pre => pre + '_' + Math.random().toString(36).slice(2, 9);
window.addEventListener?.('agora:account-changing', () => { EMB = null; EMB_ORIG = null; EMB_BASE = ''; EMB_SEL = 0; IND = null; IND_ORIG = null; IND_BASE = ''; KPI_CFG = null; KPI_CFG_T = 0; KPI_VAL = null; KPI_VAL_T = 0; });

/* =====================================================================================
   3. Agencia → Gestión de usuarios (vista unificada)
   Reemplaza la tabla de 04b (que solo mostraba Master y Superadmin). El alta de usuarios de
   agencia sigue usando agencyTeamForm() y la de subcuenta agenciaUsuarioNuevo().
   ===================================================================================== */
var USR = null, USR_F = {q: '', sub: '', rol: '', est: ''};
const USR_ROL = {MASTER: 'Master · Dueño', SUPERADMIN: 'Superadmin de Agencia', ADMIN: 'Administración', SUPERVISOR: 'Supervisión', EJECUTIVO: 'Ejecutivo', REMITENTE: 'Remitente', USUARIO: 'Usuario', CONSULTA: 'Consulta', VISOR: 'Visor'};
const usrRol = r => USR_ROL[r] || r;
const usrSub = id => USR?.subcuentas?.find(s => String(s.id) === String(id))?.nombre || AGORA_CONN?.find?.(c => String(c.id) === String(id))?.name || 'Subcuenta ' + id;
function usrFiltrados() {
  const q = norm(USR_F.q || '');
  return (USR?.items || []).filter(u => (!q || norm(u.nombre + ' ' + u.correo).includes(q))
    && (!USR_F.sub || (USR_F.sub === 'agencia' ? u.ambito === 'agencia' : String(u.subcuentaId) === USR_F.sub || (u.rol === 'SUPERADMIN' && (u.tenants || []).map(String).includes(USR_F.sub))))
    && (!USR_F.rol || u.rol === USR_F.rol) && (!USR_F.est || (USR_F.est === 'activo') === !!u.activo));
}
function usrFilas() {
  const rows = usrFiltrados();
  if (!rows.length) return `<tr><td colspan="6"><p class="empty"><b>Nadie coincide</b>Prueba con otra búsqueda o quita los filtros.</p></td></tr>`;
  return rows.map(u => `<tr class="${u.activo ? '' : 'is-off'}"><td><b>${esc(u.nombre)}</b>${u.yo ? ' <span class="sc sc-gray">Tú</span>' : ''}<br><small>${esc(u.correo)}</small></td>
    <td><span class="sc ${u.rol === 'MASTER' ? 'sc-brand' : u.ambito === 'agencia' ? 'sc-info' : 'sc-gray'}">${esc(usrRol(u.rol))}</span></td>
    <td>${u.ambito === 'agencia' ? (u.rol === 'MASTER' ? 'Agencia · todas las subcuentas' : `Agencia · ${(u.tenants || []).length} ${(u.tenants || []).length === 1 ? 'subcuenta' : 'subcuentas'}<br><small>${esc((u.tenants || []).map(usrSub).join(', ') || 'Sin subcuentas')}</small>`) : esc(u.subcuenta || usrSub(u.subcuentaId))}</td>
    <td><span class="sc ${!u.activo ? 'sc-warn' : u.invitacion ? 'sc-gray' : 'sc-ok'}">${!u.activo ? 'Inactivo' : u.invitacion ? 'Invitación pendiente' : 'Activo'}</span></td>
    <td><small>${u.ultimoAcceso ? `<span title="${esc(fstamp(u.ultimoAcceso))}">${esc(when(u.ultimoAcceso))}</span>` : 'Nunca'}</small></td>
    <td class="usr-acc">${u.editable ? `<button type="button" class="btn btn-sm" data-usr-editar="${esc(u.id)}">${icon('edit')}Editar</button>` : `<span class="src" title="${esc(u.protegido || '')}">${icon('lock')}Protegido</span>`}</td></tr>`).join('');
}
V.agencyTeam = {
  need: async () => { if (!esSuperAdmin()) return; USR = await agoraApi('agency/usuarios'); if (!Array.isArray(USR?.items)) throw new Error('Falta conectar el servicio de usuarios de Agencia.'); },
  render() {
    if (!esSuperAdmin()) return agencyRouteDenied();
    const it = USR?.items || [], subs = USR?.subcuentas || [];
    const acts = `<button class="btn btn-cta" type="button" data-usr-nuevo ${subs.length ? '' : 'disabled'}>${icon('plus')}Invitar persona</button>`;
    const roles = [...new Set(it.map(u => u.rol))];
    const cuerpo = USR ? `<div class="ag-resumen-grid usr-res">
        ${[['team', 'Personas', it.length, 'A tu alcance'], ['shield', 'Agencia', it.filter(u => u.ambito === 'agencia').length, 'Master y Superadmin'], ['users', 'En subcuentas', it.filter(u => u.ambito === 'subcuenta').length, `${subs.length} ${subs.length === 1 ? 'subcuenta' : 'subcuentas'}`], ['lock', 'Inactivos', it.filter(u => !u.activo).length, 'Sin acceso']].map(([ic, t, v, d]) => `<div class="ag-resumen"><span class="ag-resumen-ic" aria-hidden="true">${icon(ic)}</span><span class="ag-resumen-t">${t}</span><strong class="ag-resumen-v">${int(v)}</strong><span class="ag-resumen-d">${d}</span></div>`).join('')}</div>
      <section class="panel pf-sec">${secH('team', 'Todos los usuarios', 'Edita nombre, correo, rol, estado, subcuentas y contraseña de cualquier persona a tu alcance. Nadie edita al Master salvo el Master.')}
        <div class="usr-filtros" role="search"><label class="fld grow"><span class="sr-only">Buscar</span><input type="search" data-usr-q value="${esc(USR_F.q)}" placeholder="Buscar por nombre o correo" autocomplete="off"></label>
          <label class="fld"><span class="sr-only">Subcuenta</span><select data-usr-f="sub"><option value="">Todas las subcuentas</option><option value="agencia" ${USR_F.sub === 'agencia' ? 'selected' : ''}>Solo agencia</option>${subs.map(s => `<option value="${esc(s.id)}" ${USR_F.sub === String(s.id) ? 'selected' : ''}>${esc(s.nombre)}</option>`).join('')}</select></label>
          <label class="fld"><span class="sr-only">Rol</span><select data-usr-f="rol"><option value="">Todos los roles</option>${roles.map(r => `<option value="${esc(r)}" ${USR_F.rol === r ? 'selected' : ''}>${esc(usrRol(r))}</option>`).join('')}</select></label>
          <label class="fld"><span class="sr-only">Estado</span><select data-usr-f="est"><option value="">Activos e inactivos</option><option value="activo" ${USR_F.est === 'activo' ? 'selected' : ''}>Solo activos</option><option value="inactivo" ${USR_F.est === 'inactivo' ? 'selected' : ''}>Solo inactivos</option></select></label></div>
        <div class="tw usr-tw"><table class="usr-t"><thead><tr><th>Persona</th><th>Rol</th><th>Dónde trabaja</th><th>Estado</th><th>Última sesión</th><th><span class="sr-only">Acciones</span></th></tr></thead><tbody data-usr-filas>${usrFilas()}</tbody></table></div>
        ${USR.parcial ? '<p class="bx-help">Se muestran los primeros 1.000. Usa la búsqueda para encontrar a alguien más.</p>' : ''}
      </section>` : loading();
    return launcherFrame('agencia', head(AG_GOB_NOMBRE, 'Gestión de usuarios', 'Las personas de la agencia y de todas tus subcuentas.', acts) + cuerpo);
  },
  mounted(root) {
    root.querySelector('[data-team-new]')?.addEventListener('click', () => agencyTeamForm());
    root.querySelector('[data-usr-nuevo]')?.addEventListener('click', () => agenciaUsuarioNuevo((USR?.subcuentas || []).map(s => ({id: s.id, subcuenta: s.nombre})), USR_F.sub && USR_F.sub !== 'agencia' ? USR_F.sub : ''));
    const filas = () => { const tb = root.querySelector('[data-usr-filas]'); if (tb) { tb.innerHTML = usrFilas(); conectar(); } };
    const conectar = () => root.querySelectorAll('[data-usr-editar]').forEach(b => b.onclick = () => usrEditar(USR.items.find(u => String(u.id) === b.dataset.usrEditar)));
    root.querySelector('[data-usr-q]')?.addEventListener('input', e => { USR_F.q = e.target.value; filas(); });
    root.querySelectorAll('[data-usr-f]').forEach(s => s.onchange = () => { USR_F[s.dataset.usrF] = s.value; filas(); });
    conectar();
  },
};
function usrEditar(u) {
  if (!u) return;
  const subs = USR.subcuentas || [], master = !!USR.esMaster, esMasterU = u.rol === 'MASTER';
  const rolesAg = esMasterU ? ['MASTER'] : (u.ambito === 'agencia' || master ? ['SUPERADMIN'] : []);
  const rolesSub = esMasterU || (u.ambito === 'agencia' && !master) ? [] : USR.roles?.subcuenta || [];
  const s = openModal(modalHead('Editar usuario', esc(u.correo)) + `<form class="bx-form usr-form" novalidate>
    <div class="bx-grid">
      <fieldset class="bx"><legend>${icon('user')}Datos</legend>
        <label class="fld">Nombre<input name="nombre" maxlength="120" required value="${esc(u.nombre)}"></label>
        <label class="fld">Correo<input name="correo" type="email" maxlength="254" required value="${esc(u.correo)}"></label>
        <label class="bx-check"><input type="checkbox" name="activo" ${u.activo ? 'checked' : ''} ${u.yo || esMasterU ? 'disabled' : ''}> Usuario activo${u.yo ? ' (no puedes desactivarte)' : ''}</label>
      </fieldset>
      <fieldset class="bx"><legend>${icon('shield')}Rol y acceso</legend>
        <label class="fld">Rol<select name="rol" ${u.yo || esMasterU ? 'disabled' : ''}>${rolesAg.length ? `<optgroup label="Agencia">${rolesAg.map(r => `<option value="${r}" ${u.rol === r ? 'selected' : ''}>${esc(usrRol(r))}</option>`).join('')}</optgroup>` : ''}${rolesSub.length ? `<optgroup label="Subcuenta">${rolesSub.map(r => `<option value="${r}" ${u.rol === r ? 'selected' : ''}>${esc(usrRol(r))}</option>`).join('')}</optgroup>` : ''}</select></label>
        <label class="fld usr-local">Subcuenta<select name="subcuentaId">${subs.map(x => `<option value="${esc(x.id)}" ${String(u.subcuentaId) === String(x.id) ? 'selected' : ''}>${esc(x.nombre)}</option>`).join('')}</select></label>
        <fieldset class="tenant-choices usr-ag"><legend>Subcuentas asignadas</legend>${subs.map(x => `<label><input type="checkbox" name="tenant" value="${esc(x.id)}" ${(u.tenants || []).map(String).includes(String(x.id)) ? 'checked' : ''}>${esc(x.nombre)}</label>`).join('')}</fieldset>
        ${esMasterU ? '<p class="bx-help">El Master entra a todas las subcuentas y no cambia de rol.</p>' : ''}
      </fieldset>
      <fieldset class="bx bx-wide"><legend>${icon('lock')}Contraseña</legend>
        ${['MASTER','SUPERADMIN'].includes(u.rol) ? '<p class="bx-help">La clave de un dueño se cambia solo desde la terminal del servidor.</p>' : u.yo ? '<p class="bx-help">Tu propia contraseña se cambia en Mi perfil.</p>' : `<div class="usr-clave"><button type="button" class="btn btn-sm" data-usr-enlace>${icon('mail')}${u.invitacion ? 'Reenviar invitación' : 'Enviar enlace para crear una clave nueva'}</button>${u.activo ? `<button type="button" class="btn btn-sm" data-usr-tmp>${icon('lock')}Generar clave temporal</button>` : ''}</div><p class="usr-temporal" data-usr-temporal hidden></p><p class="bx-help">Ágora no pone ni genera claves: la persona crea la suya con un código por correo. ${u.invitacion ? 'Todavía no creó su clave.' : 'Su clave actual sigue sirviendo hasta que cree la nueva.'}</p>`}
      </fieldset>
    </div>
    <p class="fld-err" role="alert"></p>
    <div class="bx-foot"><p class="bx-help">Queda en el registro de actividad.</p><div class="acts"><button type="button" class="btn" data-close>Cancelar</button><button type="submit" class="btn btn-cta">Guardar cambios</button></div></div></form>`, {wide: true});
  const f = s.querySelector('form'), err = f.querySelector('.fld-err');
  const ver = () => { const ag = ['MASTER', 'SUPERADMIN'].includes(f.rol.value); f.querySelector('.usr-local').hidden = ag; f.querySelector('.usr-ag').hidden = !ag || f.rol.value === 'MASTER'; };
  f.rol.onchange = ver; ver();
  f.querySelector('[data-usr-tmp]')?.addEventListener('click', () => claveTemporalGenerar(u, async () => { try { USR = await agoraApi('agency/usuarios'); } catch {} repaint(); }, 'agency/usuarios/clave-temporal')); // 2.39.0
  f.querySelector('[data-usr-enlace]')?.addEventListener('click', async e => {
    const b = e.currentTarget; busy(b, true, 'Enviando…'); err.textContent = '';
    try { const d = await agoraApi('agency/usuarios/clave', {method: 'POST', body: {id: u.id}}); const out = f.querySelector('[data-usr-temporal]'); out.hidden = false; out.textContent = d.invitacion?.mensaje || 'Enviado.'; if (!d.invitacion?.enviada) out.classList.add('is-bad'); }
    catch (x) { err.textContent = x.message; } finally { busy(b, false); }
  });
  f.onsubmit = async e => {
    e.preventDefault(); err.textContent = '';
    const nombre = f.nombre.value.trim(), correo = f.correo.value.trim().toLowerCase(), rol = f.rol.value, ag = ['MASTER', 'SUPERADMIN'].includes(rol);
    if (!nombre) { err.textContent = 'Escribe el nombre.'; return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) { err.textContent = 'Revisa el correo.'; return; }
    const tenants = [...f.querySelectorAll('[name=tenant]:checked')].map(x => Number(x.value));
    if (rol === 'SUPERADMIN' && !tenants.length) { err.textContent = 'Asigna al menos una subcuenta.'; return; }
    const body = {id: u.id, nombre, correo, ...(f.activo.disabled ? {} : {activo: f.activo.checked}), ...(f.rol.disabled ? {} : {rolNuevo: rol}), ...(ag ? (rol === 'SUPERADMIN' ? {tenants} : {}) : {subcuentaId: Number(f.subcuentaId.value)})};
    const b = f.querySelector('[type=submit]'); busy(b, true, 'Guardando…');
    try {
      const d = await agoraApi('agency/usuarios', {method: 'PUT', body});
      const i = USR.items.findIndex(x => String(x.id) === String(u.id)); if (i >= 0 && d.usuario) USR.items[i] = d.usuario;
      closeModal(); repaint(); toast('Usuario actualizado.');
    } catch (x) { busy(b, false); err.textContent = x.message; }
  };
}
