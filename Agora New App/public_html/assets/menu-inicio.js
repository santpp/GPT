/* © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt. */
/* 2.45.0 · Menú Inicio de la barra superior (como el menú Inicio de Windows 11). Reemplaza al menú de módulos anterior (pedido del usuario).
   - Se abre desde el botón «Inicio» de arriba o desde «Menú» en el teléfono. Sin atajos de teclado.
   - El panel trae: buscador arriba, Anclado (lo elige y ordena cada persona), Recientes y Todo por categoría
     (los módulos de la subcuenta con sus submódulos; en la Agencia: Subcuentas, Centro de mando y las subcuentas).
   - Una categoría con `proximamente` solo muestra «Próximamente» (Comunicación interna).
   Usa lo que la app expone en window.AgoraHost (menuDatos, ir, abrirSubcuenta, volverAgencia, salir, store). */
(() => {
  'use strict';
  const H = () => window.AgoraHost;
  const esc = s => H().esc(String(s ?? ''));
  const ic = n => H().icon(n);
  const st = () => H().store;
  const $ = (s, r = document) => r.querySelector(s);
  const reducido = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

  /* ---------------- Anclado: por persona y por tipo de vista ---------------- */
  const ANCLA_DEF = {
    subcuenta: ['centro', 'comercial', 'bandeja', 'contactos', 'oportunidades', 'ventas', 'facturas', 'tareas', 'contratos'],
    agencia: ['agencia', 'control', 'usuarios', 'consolidado', 'actividad', 'consumos'],
  };
  const claveAncla = d => 'menu-anclado:' + d.contexto;
  const anclados = d => { const v = st().get(claveAncla(d), null); return Array.isArray(v) ? v : ANCLA_DEF[d.contexto] || []; };
  const guardarAncla = (d, ids) => st().set(claveAncla(d), ids);

  let panel = null, trigger = null, datos = null, editando = false, verTodosRec = false, filtro = '';
  let vigilarPantalla = null;

  const todosItems = d => {
    const vistos = new Set(), out = [];
    (d.categorias || []).forEach(c => (c.items || []).forEach(it => { if (!vistos.has(it.id)) { vistos.add(it.id); out.push({...it, cat: c.name}); } }));
    return out;
  };
  const enlace = (it, extra = '') => {
    const cls = `mi-it ${it.on ? 'is-on' : ''} ${it.allowed === false ? 'is-off' : ''}`;
    const cuerpo = `<span class="mi-ic" style="--c:${it.c || 'var(--brand)'}">${ic(it.icon || 'home')}</span><span class="mi-tx"><b>${esc(it.name)}</b>${it.sub ? `<small>${esc(it.sub)}</small>` : ''}</span>${it.n ? `<span class="mi-n" aria-label="${it.n} pendientes">${it.n > 99 ? '99+' : it.n}</span>` : ''}`;
    if (it.abrirSub) return `<button type="button" class="${cls}" data-mi-sub="${esc(it.abrirSub)}" data-mi-id="${esc(it.id)}">${cuerpo}</button>${extra}`;
    if (it.allowed === false) return `<span class="${cls}" title="Tu acceso no incluye esta pantalla" data-mi-id="${esc(it.id)}">${cuerpo}</span>${extra}`;
    return `<a class="${cls}" href="${(location.protocol === 'file:' || location.hash.startsWith('#/') ? '#' : '') + esc(it.path)}" data-mi-ir="${esc(it.path)}" data-mi-id="${esc(it.id)}" ${it.on ? 'aria-current="page"' : ''}>${cuerpo}</a>${extra}`;
  };

  function htmlAnclado(d) {
    const mapa = Object.fromEntries(todosItems(d).map(x => [x.id, x]));
    const ids = anclados(d).filter(id => mapa[id]);
    const celdas = ids.map((id, i) => `<div class="mi-pin" data-pin="${esc(id)}" ${editando ? 'draggable="true"' : ''}>${enlace(mapa[id])}${editando ? `<span class="mi-pin-acts">
        <button type="button" class="mi-mini" data-mi-mover="-1" data-id="${esc(id)}" ${i === 0 ? 'disabled' : ''}>Antes</button>
        <button type="button" class="mi-mini" data-mi-mover="1" data-id="${esc(id)}" ${i === ids.length - 1 ? 'disabled' : ''}>Después</button>
        <button type="button" class="mi-mini mi-mini-q" data-mi-desanclar="${esc(id)}">Quitar</button></span>` : ''}</div>`).join('');
    return `<section class="mi-sec mi-box" aria-labelledby="mi-h-anc"><header class="mi-sh"><h2 id="mi-h-anc">Anclado</h2>
      <button type="button" class="mi-link" data-mi-editar aria-pressed="${editando}">${editando ? 'Listo' : 'Editar anclados'}</button></header>
      ${editando ? '<p class="mi-help">Arrastra para cambiar el orden o usa «Antes» y «Después». Para anclar algo nuevo, toca «Anclar» en la lista de abajo.</p>' : ''}
      ${ids.length ? `<div class="mi-pins">${celdas}</div>` : '<p class="mi-empty">Aún no anclas nada. Toca «Editar anclados» y luego «Anclar» en lo que más uses.</p>'}</section>`;
  }

  function htmlRecientes(d) {
    const rec = (d.recientes || []).filter((x, i, a) => a.findIndex(y => y.id === x.id) === i);
    if (!rec.length) return `<section class="mi-sec mi-box" aria-labelledby="mi-h-rec"><header class="mi-sh"><h2 id="mi-h-rec">Recientes</h2></header><p class="mi-empty">${d.contexto === 'agencia' ? 'Las subcuentas que abras aparecerán aquí.' : 'Lo último que abras aparecerá aquí.'}</p></section>`;
    const n = verTodosRec ? 8 : 4;
    const cuando = at => { if (!at) return ''; const m = Math.round((Date.now() - at) / 60000); if (m < 1) return 'Hace un momento'; if (m < 60) return `Hace ${m} min`; const h = Math.round(m / 60); if (h < 24) return `Hace ${h} h`; return new Date(at).toLocaleDateString('es-VE', {day: 'numeric', month: 'short'}); };
    return `<section class="mi-sec mi-box" aria-labelledby="mi-h-rec"><header class="mi-sh"><h2 id="mi-h-rec">Recientes</h2>
      ${rec.length > 4 ? `<button type="button" class="mi-link" data-mi-rec>${verTodosRec ? 'Mostrar menos' : 'Mostrar todo'}</button>` : ''}</header>
      <div class="mi-recs">${rec.slice(0, n).map(x => enlace({...x, sub: x.at ? cuando(x.at) : (x.desc || '')})).join('')}</div></section>`;
  }

  /* 2.40.1 · Cada categoría es un recuadro que muestra su total de submódulos; al tocarla se despliegan TODOS (sin cortes).
     Ninguna se abre sola (ni la actual ni la última abierta). */
  const abiertas = new Set(); // 2.40.2 · todas cerradas al abrir el menú: solo se despliega la que la persona toque
  const guardarAbiertas = () => {};
  function htmlTodo(d) {
    const anc = new Set(anclados(d));
    const boton = it => editando && it.allowed !== false ? (anc.has(it.id) ? '<span class="mi-mini mi-mini-ok">Anclado</span>' : `<button type="button" class="mi-mini" data-mi-anclar="${esc(it.id)}">Anclar</button>`) : '';
    const pref = (location.protocol === 'file:' || location.hash.startsWith('#/') ? '#' : '');
    const cats = (d.categorias || []).filter(c => c.cargando || c.proximamente || (c.items || []).length);
    return `<section class="mi-sec mi-box" aria-labelledby="mi-h-todo"><header class="mi-sh"><h2 id="mi-h-todo">Todo</h2><span class="mi-note">Por categoría · toca una para ver sus submódulos</span></header>
      <div class="mi-cats">${cats.map(c => {
        if (c.cargando) return `<section class="mi-cat mi-box" aria-busy="true"><div class="mi-cat-h"><span class="mi-sk mi-sk-t"></span><span class="mi-sk mi-sk-n"></span></div><div class="mi-cat-list">${'<span class="mi-sk mi-sk-row"></span>'.repeat(3)}</div></section>`;
        if (c.proximamente) return `<section class="mi-cat mi-box mi-prox" style="--c:${c.c || 'var(--brand)'}"><div class="mi-cat-h"><span class="mi-cat-t"><b>${esc(c.name)}</b><small>Próximamente</small></span></div></section>`;
        const n = c.items.length, open = abiertas.has(c.id), pend = c.items.reduce((t, it) => t + (+it.n || 0), 0);
        const palabra = c.id === 'subcuentas' ? (n === 1 ? 'subcuenta' : 'subcuentas') : (n === 1 ? 'submódulo' : 'submódulos');
        return `<section class="mi-cat mi-box ${open ? 'is-open' : ''}" style="--c:${c.c || 'var(--brand)'}">
          <button type="button" class="mi-cat-h" data-mi-cat="${esc(c.id)}" aria-expanded="${open}" aria-controls="mi-cl-${esc(c.id)}">
            <span class="mi-cat-t"><b>${esc(c.name)}</b><small>${n} ${palabra}${pend ? ` · ${pend} pendientes` : ''}</small></span>
            <span class="mi-cat-go">${open ? 'Ocultar' : `Ver ${n === 1 ? 'el' : (palabra.endsWith('as') ? 'las' : 'los')} ${n}`}</span></button>
          <div class="mi-cat-list" id="mi-cl-${esc(c.id)}" ${open ? '' : 'hidden'}>${c.items.map(it => `<div class="mi-row">${enlace(it, boton(it))}</div>`).join('')}
            ${c.path ? `<a class="mi-cat-page" href="${pref + esc(c.path)}" data-mi-ir="${esc(c.path)}">Abrir la pantalla de ${esc(c.name)}</a>` : ''}</div></section>`;
      }).join('')}</div></section>`;
  }

  function htmlBusqueda(d) {
    const q = norm(filtro);
    const res = todosItems(d).filter(it => norm(it.name + ' ' + (it.desc || '') + ' ' + (it.cat || '')).includes(q));
    return `<section class="mi-sec mi-box" aria-labelledby="mi-h-bus"><header class="mi-sh"><h2 id="mi-h-bus">Resultados</h2><span class="mi-note">${res.length} ${res.length === 1 ? 'resultado' : 'resultados'}</span></header>
      ${res.length ? `<div class="mi-recs">${res.slice(0, 24).map(it => enlace({...it, sub: it.cat})).join('')}</div>` : `<p class="mi-empty">No hay nada que coincida con «${esc(filtro)}». Prueba con otra palabra.</p>`}</section>`;
  }

  function cuerpo() {
    const d = datos;
    return filtro.trim() ? htmlBusqueda(d) : htmlAnclado(d) + htmlRecientes(d) + htmlTodo(d);
  }

  function pintar(foco) {
    if (!panel) return;
    const sc = panel.querySelector('.mi-body')?.scrollTop || 0;
    panel.querySelector('.mi-body').innerHTML = cuerpo();
    panel.querySelector('.mi-body').scrollTop = sc;
    if (foco) panel.querySelector(foco)?.focus({preventScroll: true});
  }

  function abrir(button = $('#b-start')) {
    if (!H()?.menuDatos) return;
    if (panel) { cerrarConFoco(); return; }
    try { datos = H().menuDatos(); } catch (e) { console.warn('Menú Inicio:', e); return; }
    editando = false; verTodosRec = false; filtro = ''; abiertas.clear();
    trigger = button;
    const desdeBarra = Boolean(button?.closest('#tabbar'));
    const d = datos, p = d.persona || {};
    const buscar = d.contexto === 'agencia' ? 'Buscar en Agencia' : 'Buscar módulos';
    const buscarPlaceholder = desdeBarra ? buscar : d.contexto === 'agencia'
      ? 'Buscar subcuentas y herramientas de la agencia' : 'Buscar módulos y herramientas';
    const scrim = document.createElement('div'); scrim.className = desdeBarra ? 'mi-scrim mi-desde-barra' : 'mi-scrim'; scrim.dataset.miCerrar = '';
    panel = document.createElement('div');
    panel.id = 'mi-panel'; panel.className = desdeBarra ? 'mi-panel mi-desde-barra' : 'mi-panel'; panel.tabIndex = -1; panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-label', 'Menú Inicio');
    panel.innerHTML = `<div class="mi-top"><label class="mi-search">${ic('search')}<input type="search" id="mi-q" placeholder="${buscarPlaceholder}" autocomplete="off" aria-label="Buscar en el menú"></label>${desdeBarra ? `<button type="button" class="mi-cerrar" data-mi-cerrar aria-label="Cerrar menú">${ic('plus')}</button>` : ''}</div>
      <div class="mi-body"></div>
      <footer class="mi-ft">
        <a class="mi-me" href="${(location.protocol === 'file:' || location.hash.startsWith('#/') ? '#' : '') + esc(p.perfil || '/perfil')}" data-mi-ir="${esc(p.perfil || '/perfil')}"><span class="mi-av">${p.avatar || ''}</span><span class="mi-tx"><b>${esc(p.nombre)}</b><small>${esc(p.rol || '')}${d.espacio ? ' · ' + esc(d.espacio) : ''}</small></span></a>
        <span class="mi-ft-acts">
          ${d.volverAgencia ? '<button type="button" class="mi-btn" data-mi-agencia>Volver a la agencia</button>' : ''}
          <button type="button" class="mi-btn mi-btn-out" data-mi-salir>Cerrar sesión</button>
        </span>
      </footer>`;
    document.body.append(scrim, panel);
    const anchor = desdeBarra ? $('#tb') : button;
    const r = anchor?.getBoundingClientRect();
    const top = Math.round((r ? r.bottom : 56) + 6);
    panel.style.setProperty('--mi-top', top + 'px');
    if (r && innerWidth > 760) panel.style.setProperty('--mi-left', Math.max(8, Math.round(r.left)) + 'px');
    pintar();
    trigger?.setAttribute('aria-expanded', 'true');
    document.documentElement.classList.add('mi-abierto');
    if (!reducido()) panel.animate([{opacity: 0, transform: 'translateY(-6px)'}, {opacity: 1, transform: 'none'}], {duration: 160, easing: 'cubic-bezier(.2,.8,.2,1)'});
    const q = panel.querySelector('#mi-q');
    q.addEventListener('input', () => { filtro = q.value; pintar(); });
    q.addEventListener('keydown', e => {
      if (e.key === 'Enter') { const first = panel.querySelector('.mi-body .mi-it:not(.is-off)'); if (first) { e.preventDefault(); first.click(); } }
      if (e.key === 'ArrowDown') { e.preventDefault(); panel.querySelector('.mi-body .mi-it:not(.is-off)')?.focus(); }
    });
    panel.addEventListener('keydown', teclas);
    panel.addEventListener('click', clic);
    scrim.addEventListener('click', cerrarConFoco);
    arrastre(panel);
    if (desdeBarra) {
      // Un foco sin campo de texto mantiene cerrado el teclado hasta que se toca Buscar.
      panel.focus({preventScroll: true});
      const viewport = window.visualViewport;
      if (viewport) {
        const ajustar = () => {
          panel.style.setProperty('--mi-visible-top', viewport.offsetTop + 'px');
          panel.style.setProperty('--mi-visible-height', viewport.height + 'px');
        };
        viewport.addEventListener('resize', ajustar);
        viewport.addEventListener('scroll', ajustar);
        vigilarPantalla = () => {
          viewport.removeEventListener('resize', ajustar);
          viewport.removeEventListener('scroll', ajustar);
        };
        ajustar();
      }
    } else {
      requestAnimationFrame(() => { if (q.isConnected) q.focus({preventScroll: true}); });
    }
  }

  function disparadorVisible() {
    if (!trigger || trigger.isConnected) return trigger;
    return trigger.id === 'b-start' ? $('#b-start') : $('#tabbar [data-open-modules]');
  }

  function cerrar() {
    if (!panel) return;
    vigilarPantalla?.(); vigilarPantalla = null;
    panel.remove(); document.querySelector('.mi-scrim')?.remove(); panel = null;
    document.documentElement.classList.remove('mi-abierto');
    disparadorVisible()?.setAttribute('aria-expanded', 'false');
    trigger = null;
  }

  function cerrarConFoco() {
    const button = disparadorVisible();
    cerrar();
    button?.focus({preventScroll: true});
  }

  function teclas(e) {
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); cerrarConFoco(); return; }
    if (!['ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight'].includes(e.key) || e.target.id === 'mi-q') return;
    const its = [...panel.querySelectorAll('.mi-body .mi-it:not(.is-off)')];
    const i = its.indexOf(document.activeElement); if (i < 0) return;
    e.preventDefault();
    const d = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : -1;
    if (i + d < 0) { panel.querySelector('#mi-q').focus(); return; }
    its[Math.min(its.length - 1, i + d)]?.focus();
  }

  function clic(e) {
    const t = e.target.closest('button, a'); if (!t || !panel.contains(t)) return;
    const d = datos;
    if (t.matches('[data-mi-cerrar]')) { cerrarConFoco(); return; }
    if (t.matches('[data-mi-cat]')) { const id = t.dataset.miCat; if (abiertas.has(id)) abiertas.delete(id); else abiertas.add(id); guardarAbiertas(); pintar(`[data-mi-cat="${CSS.escape(id)}"]`); panel.querySelector(`[data-mi-cat="${CSS.escape(id)}"]`)?.closest('.mi-cat')?.scrollIntoView({block: 'nearest', behavior: reducido() ? 'auto' : 'smooth'}); return; }
    if (t.matches('[data-mi-editar]')) { editando = !editando; pintar('[data-mi-editar]'); return; }
    if (t.matches('[data-mi-rec]')) { verTodosRec = !verTodosRec; pintar('[data-mi-rec]'); return; }
    if (t.matches('[data-mi-anclar]')) { guardarAncla(d, [...anclados(d), t.dataset.miAnclar]); pintar(); return; }
    if (t.matches('[data-mi-desanclar]')) { guardarAncla(d, anclados(d).filter(x => x !== t.dataset.miDesanclar)); pintar(); return; }
    if (t.matches('[data-mi-mover]')) { mover(t.dataset.id, +t.dataset.miMover); pintar(`[data-mi-mover="${t.dataset.miMover}"][data-id="${CSS.escape(t.dataset.id)}"]`); return; }
    if (editando && t.closest('.mi-pin')) { e.preventDefault(); return; }
    if (t.matches('[data-mi-sub]')) { e.preventDefault(); cerrar(); H().abrirSubcuenta(t.dataset.miSub); return; }
    if (t.matches('[data-mi-agencia]')) { cerrar(); H().volverAgencia(); return; }
    if (t.matches('[data-mi-salir]')) { cerrar(); H().salir(); return; }
    if (t.matches('[data-mi-ir]')) { e.preventDefault(); cerrar(); H().ir(t.dataset.miIr); return; }
  }

  function mover(id, delta) {
    const ids = anclados(datos).slice(), i = ids.indexOf(id), j = i + delta;
    if (i < 0 || j < 0 || j >= ids.length) return;
    [ids[i], ids[j]] = [ids[j], ids[i]]; guardarAncla(datos, ids);
  }

  function arrastre(root) {
    let desde = null;
    root.addEventListener('dragstart', e => { const p = e.target.closest?.('.mi-pin'); if (!p || !editando) return; desde = p.dataset.pin; p.classList.add('is-drag'); e.dataTransfer.effectAllowed = 'move'; try { e.dataTransfer.setData('text/plain', desde); } catch {} });
    root.addEventListener('dragover', e => { if (desde && e.target.closest?.('.mi-pin')) e.preventDefault(); });
    root.addEventListener('drop', e => {
      const p = e.target.closest?.('.mi-pin'); if (!desde || !p) return; e.preventDefault();
      const ids = anclados(datos).filter(x => x !== desde), j = ids.indexOf(p.dataset.pin);
      ids.splice(j < 0 ? ids.length : j, 0, desde); guardarAncla(datos, ids); desde = null; pintar();
    });
    root.addEventListener('dragend', () => { desde = null; root.querySelectorAll('.is-drag').forEach(x => x.classList.remove('is-drag')); });
  }

  /* El botón Inicio (lo pinta la barra de arriba) y cerrar al cambiar de pantalla. */
  document.addEventListener('click', e => { if (e.target.closest?.('#b-start')) { e.preventDefault(); abrir(); } });
  addEventListener('hashchange', cerrar); addEventListener('popstate', cerrar);
  /* 2.45.0 · Esc cierra el menú aunque el foco haya quedado fuera del panel (por ejemplo, tras quitar un anclado). */
  document.addEventListener('keydown', e => { if (panel && e.key === 'Escape' && !panel.contains(e.target)) { e.preventDefault(); cerrarConFoco(); } });
  /* 2.40.3 · «Cargar logo de la empresa» (Inicio de la subcuenta) abre Ajustes y baja hasta «Identidad del espacio». */
  document.addEventListener('click', e => {
    const a = e.target.closest?.('[data-ir-identidad]'); if (!a) return;
    e.preventDefault(); H().ir('/ajustes');
    let n = 0; const t = setInterval(() => { const el = document.getElementById('identidad-espacio'); if (el || ++n > 40) { clearInterval(t); if (el) { el.scrollIntoView({block: 'start', behavior: reducido() ? 'auto' : 'smooth'}); el.focus({preventScroll: true}); } } }, 150);
  });

  window.AgoraMenuInicio = {abrir, cerrar, abiertoDesde: selector => Boolean(panel && trigger?.matches(selector))};
})();
