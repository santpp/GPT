/* © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt. */
/* 2.50.13 · Mejoras de uso en todo el sistema (ideas de la versión 2.52.7 del colega, escritas para nuestra app).
     1. Línea de avance arriba mientras responde el servidor a algo que pediste (nunca por las consultas de fondo).
     2. Franja «Sin conexión», que se quita sola al volver.
     3. Cambios sin guardar: pregunta antes de cerrar una ventana con la ×, Esc, el fondo o el gesto. «Cancelar» no pregunta.
     4. Al volver atrás, la pantalla queda donde la dejaste.
     5. En el teléfono, las ventanas se cierran deslizando su cabecera hacia abajo.
     6. Formularios: el error de cada campo sale debajo al salir de él, se dice qué falta al guardar y sale el teclado adecuado.
     7. Deslizar para actualizar en el teléfono, desde el tope de la pantalla (2.50.16).
   Un contenedor con data-sin-uso queda fuera (la venta ganada y otros que ya preguntan por su cuenta). */
(() => {
  'use strict';
  const d = document, movil = () => matchMedia('(max-width: 760px)').matches, quieto = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const arriba = () => [...d.querySelectorAll('#layer > .scrim:not(.out):not(.uso-conf)')].pop() || null;
  const FUERA = '[data-sin-uso], .vf, .adj, #lg';

  /* ---------- 1 · Avance ---------- */
  let gesto = 0, vivas = 0, espera = 0, barra = null;
  for (const t of ['pointerdown', 'keydown']) d.addEventListener(t, () => { gesto = Date.now(); }, true);
  addEventListener('popstate', () => { gesto = Date.now(); });
  const pintar = () => {
    if (!barra) { barra = d.createElement('div'); barra.id = 'uso-avance'; barra.setAttribute('aria-hidden', 'true'); d.body.append(barra); }
    barra.className = vivas ? 'on' : barra.className === 'on' ? 'fin' : '';
  };
  const previo = window.fetch;
  window.fetch = function (input, init) {
    let api = false; try { api = new URL(typeof input === 'string' ? input : input.url, location.href).pathname.startsWith('/api/'); } catch { /* */ }
    const p = previo.apply(this, arguments);
    // Lo que se guardó bien deja de contar como pendiente, aunque la ventana siga abierta.
    const s = api && !/^(GET|HEAD)$/i.test((init && init.method) || input.method || 'GET') ? arriba() : null; if (s) p.then(r => { if (r.ok) sucias.delete(s); }, () => {});
    if (!api || Date.now() - gesto > 1000) return p;
    vivas++; clearTimeout(espera); espera = setTimeout(pintar, 250);
    const fin = () => { vivas = Math.max(0, vivas - 1); if (!vivas) { clearTimeout(espera); if (barra) pintar(); } };
    p.then(fin, fin); return p;
  };

  /* ---------- 2 · Sin conexión ---------- */
  let franja = null;
  const red = () => {
    const sin = navigator.onLine === false;
    if (!franja) { if (!sin) return; franja = d.createElement('div'); franja.id = 'uso-red'; franja.setAttribute('role', 'status'); d.body.append(franja); }
    franja.innerHTML = sin ? '<b>Sin conexión.</b> Lo que guardes ahora no se enviará.' : 'Volvió la conexión.'; franja.classList.toggle('ok', !sin); franja.hidden = false;
    clearTimeout(red.t); if (!sin) red.t = setTimeout(() => { franja.hidden = true; }, 2500);
  };
  addEventListener('offline', red); addEventListener('online', red); if (navigator.onLine === false) d.body ? red() : addEventListener('DOMContentLoaded', red);

  /* ---------- 3 · Cambios sin guardar ---------- */
  const sucias = new WeakSet(); let pasar = false;
  const anota = e => {
    if (!e.isTrusted) return; const c = e.target, s = c.closest?.('#layer > .scrim');
    if (s && c.closest('form') && c.type !== 'search' && c.type !== 'file' && !s.querySelector(FUERA)) sucias.add(s);
  };
  d.addEventListener('input', anota, true); d.addEventListener('change', anota, true);
  const sucia = () => { const s = arriba(); return s && sucias.has(s) ? s : null; };
  function preguntar(seguir) {
    if (d.querySelector('.uso-conf')) return;
    const foco = d.activeElement, c = d.createElement('div'); c.className = 'scrim uso-conf';
    c.innerHTML = '<div class="modal" role="alertdialog" aria-modal="true" aria-labelledby="uso-ct" aria-describedby="uso-cp"><div class="modal-h"><div><h2 id="uso-ct">Tienes cambios sin guardar</h2></div></div><p id="uso-cp" style="margin:0">Si cierras ahora, se pierde lo que escribiste.</p><div class="form-ft"><button type="button" class="btn" data-uso="salir">Cerrar sin guardar</button><button type="button" class="btn btn-cta" data-uso="seguir">Seguir editando</button></div></div>';
    const cierra = salir => { c.remove(); if (salir) { pasar = true; try { seguir(); } finally { pasar = false; } } else foco?.focus?.({preventScroll: true}); };
    c.addEventListener('click', e => { e.stopPropagation(); const b = e.target.closest('[data-uso]'); if (b) cierra(b.dataset.uso === 'salir'); else if (e.target === c) cierra(false); });
    c.addEventListener('keydown', e => {
      e.stopPropagation(); if (e.key === 'Escape') { e.preventDefault(); cierra(false); }
      if (e.key === 'Tab') { e.preventDefault(); const b = [...c.querySelectorAll('button')]; b[b[0] === d.activeElement ? 1 : 0].focus(); }
    });
    d.getElementById('layer').append(c); c.querySelector('[data-uso=seguir]').focus();
  }
  const equis = s => s.querySelector('.modal-h [data-close], .x[data-close]');
  addEventListener('click', e => {
    if (pasar || !e.isTrusted) return; const s = sucia(); if (!s) return;
    const x = e.target.closest?.('.modal-h [data-close], .x[data-close]');
    if (e.target !== s && !x) return;
    e.preventDefault(); e.stopImmediatePropagation(); preguntar(() => (x || equis(s))?.click());
  }, true);
  addEventListener('keydown', e => {
    if (pasar || e.key !== 'Escape' || d.querySelector('.uso-conf, .pop')) return; const s = sucia(); if (!s) return;
    e.preventDefault(); e.stopImmediatePropagation(); preguntar(() => equis(s)?.click());
  }, true);
  addEventListener('beforeunload', e => { if (sucia()) { e.preventDefault(); e.returnValue = ''; } });

  /* ---------- 4 · Volver a la misma altura ---------- */
  try { history.scrollRestoration = 'manual'; } catch { /* */ }
  let alturas = {}, vuelve = 0, ruta = location.pathname; try { alturas = JSON.parse(sessionStorage.getItem('agora.alturas') || '{}'); } catch { /* */ }
  addEventListener('scroll', () => {
    if (vuelve || location.pathname !== ruta) { ruta = location.pathname; return; }
    alturas[ruta] = Math.round(scrollY); clearTimeout(alturas.t); const t = setTimeout(() => { const {t: _, ...a} = alturas; try { sessionStorage.setItem('agora.alturas', JSON.stringify(a)); } catch { /* */ } }, 200); Object.defineProperty(alturas, 't', {value: t, configurable: true, writable: true, enumerable: false});
  }, {passive: true});
  addEventListener('popstate', () => {
    const y = alturas[location.pathname] || 0, k = location.pathname, ini = Date.now(); ruta = k; if (y < 40) return; vuelve = 1; let alto = 0, igual = 0;
    const corta = () => { vuelve = 0; removeEventListener('wheel', corta); removeEventListener('touchstart', corta); };
    addEventListener('wheel', corta, {passive: true}); addEventListener('touchstart', corta, {passive: true});
    (function intenta() {
      if (!vuelve || location.pathname !== k) return corta();
      const h = d.documentElement.scrollHeight; igual = h === alto ? igual + 1 : 0; alto = h;
      if ((igual > 1 && h >= y + innerHeight) || Date.now() - ini > 4000) { scrollTo({top: y, behavior: 'instant'}); setTimeout(corta, 150); return; }
      setTimeout(intenta, 100);
    })();
  });

  /* ---------- 5 · Deslizar para cerrar (teléfono) ---------- */
  let tira = null;
  d.addEventListener('touchstart', e => {
    const h = e.target.closest?.('.modal-h'), hoja = h?.closest('#layer > .scrim > .modal');
    if (!hoja || !movil() || e.touches.length !== 1 || e.target.closest('button, a, input, select') || !equis(hoja.parentElement) || hoja.parentElement.classList.contains('uso-conf')) return;
    tira = {hoja, y: e.touches[0].clientY, t: Date.now(), dy: 0};
  }, {passive: true});
  d.addEventListener('touchmove', e => {
    if (!tira) return; tira.dy = Math.max(0, e.touches[0].clientY - tira.y);
    if (tira.dy > 6) { e.preventDefault(); tira.hoja.style.transition = 'none'; tira.hoja.style.transform = `translateY(${tira.dy}px)`; }
  }, {passive: false});
  const suelta = e => {
    if (!tira) return; const {hoja, dy, t} = tira; tira = null; if (dy <= 6) return;
    const regresa = () => { hoja.style.transition = quieto() ? 'none' : 'transform .2s ease'; hoja.style.transform = ''; };
    if (e.type === 'touchend' && (dy > Math.min(140, hoja.offsetHeight * .3) || (dy > 40 && dy / (Date.now() - t) > .6))) {
      const s = hoja.parentElement; if (sucias.has(s)) { regresa(); preguntar(() => equis(s)?.click()); } else equis(s)?.click();
      if (hoja.isConnected && !s.classList.contains('out')) regresa();
    } else regresa();
  };
  d.addEventListener('touchend', suelta); d.addEventListener('touchcancel', suelta);

  /* ---------- 7 · Deslizar para actualizar (teléfono) ---------- */
  const TOPE = 72; let baja = null, ocupado = false, aviso = null;
  const conScroll = n => { for (; n && n !== d.body; n = n.parentElement) if (/(auto|scroll)/.test(getComputedStyle(n).overflowY) && n.scrollHeight > n.clientHeight + 2) return true; return false; };
  // Con algo escrito en la pantalla (un formulario, un mensaje) no se actualiza: se perdería.
  const escrito = () => [...d.querySelectorAll('main#app :is(textarea, input:not([type=search], [type=checkbox], [type=radio], [type=hidden]))')].some(c => c.value !== c.defaultValue && !/busca/i.test(c.placeholder + c.getAttribute('aria-label')) && c.offsetParent);
  const dice = (t, y) => {
    if (!aviso) { aviso = d.createElement('div'); aviso.id = 'uso-baja'; aviso.setAttribute('role', 'status'); d.body.append(aviso); }
    if (aviso.textContent !== t) aviso.textContent = t; aviso.classList.toggle('on', !!t); aviso.style.setProperty('--y', y + 'px');
  };
  d.addEventListener('touchstart', e => {
    baja = null; const t = e.target;
    if (ocupado || !movil() || e.touches.length !== 1 || scrollY > 0 || !window.AgoraHost?.actualizar || arriba() || d.documentElement.classList.contains('is-auth') || !t.closest?.('main#app') || t.closest('input, select, textarea, [contenteditable], [data-sin-uso], dialog') || conScroll(t) || escrito()) return;
    baja = {x: e.touches[0].clientX, y: e.touches[0].clientY, d: 0, va: false};
  }, {passive: true});
  d.addEventListener('touchmove', e => {
    if (!baja) return; const dy = e.touches[0].clientY - baja.y, dx = Math.abs(e.touches[0].clientX - baja.x);
    if (!baja.va) { if (scrollY > 0 || dy < -4 || dx > 12) { baja = null; return; } if (dy < 10) return; baja.va = true; }
    e.preventDefault(); baja.d = Math.min(110, (dy - 10) * .55); dice(baja.d >= TOPE ? 'Suelta para actualizar' : 'Desliza para actualizar', Math.max(0, baja.d));
  }, {passive: false});
  const finBaja = e => {
    if (!baja) return; const b = baja; baja = null; if (!b.va) return;
    if (e.type !== 'touchend' || b.d < TOPE) return dice('', 0);
    ocupado = true; dice('Actualizando…', TOPE); const ini = Date.now(); window.AgoraHost.actualizar();
    (function espera() {
      const falta = d.querySelector('main#app :is(.sk, [aria-busy=true])'), ms = Date.now() - ini;
      if (ms < 600 || (falta && ms < 6000)) return setTimeout(espera, 150);
      ocupado = false; dice('', 0);
    })();
  };
  d.addEventListener('touchend', finBaja); d.addEventListener('touchcancel', finBaja);

  /* ---------- 6 · Formularios ---------- */
  const nombre = c => { const l = c.closest('.fld') || (c.id && d.querySelector(`label[for="${CSS.escape(c.id)}"]`)); const t = l ? [...l.childNodes].filter(n => n.nodeType === 3 || /^(B|SPAN|STRONG)$/.test(n.nodeName)).map(n => n.textContent.trim()).find(Boolean) : ''; return (t || c.getAttribute('aria-label') || c.placeholder || 'este dato').replace(/[*:]+\s*$/, '').slice(0, 60); };
  const fallo = c => {
    const v = c.validity; if (!v || v.valid || v.customError) return '';
    if (v.valueMissing) return c.type === 'checkbox' ? 'Marca esta casilla para seguir.' : c.tagName === 'SELECT' ? 'Elige una opción.' : 'Falta este dato.';
    if (c.type === 'email') return 'Escribe el correo completo, como nombre@correo.com.';
    if (v.tooShort) return `Escribe al menos ${c.minLength} caracteres.`;
    if (v.rangeUnderflow) return `Lo mínimo es ${c.min}.`; if (v.rangeOverflow) return `Lo máximo es ${c.max}.`;
    return v.badInput || v.stepMismatch ? 'Escribe un número válido.' : 'Revisa este dato.';
  };
  const marca = (c, t) => {
    const f = c.closest('.fld') || c.parentElement; let e = f.querySelector(':scope > .uso-err');
    if (!t) { if (e) { e.remove(); c.removeAttribute('aria-invalid'); c.removeAttribute('aria-describedby'); } return; }
    if (!e) { e = d.createElement('span'); e.className = 'uso-err'; e.id = 'uso-e' + (marca.n = (marca.n || 0) + 1); f.append(e); c.setAttribute('aria-describedby', e.id); }
    e.textContent = t; c.setAttribute('aria-invalid', 'true');
  };
  const sirve = c => c.form && c.closest('.modal, main#app') && !c.closest(FUERA + ', [data-no-valida]') && c.type !== 'search';
  const tocados = new WeakSet();
  d.addEventListener('input', e => { tocados.add(e.target); if (e.target.getAttribute?.('aria-invalid') && !fallo(e.target)) marca(e.target, ''); }, true);
  d.addEventListener('focusout', e => { const c = e.target; if (c.matches?.('input, select, textarea') && tocados.has(c) && sirve(c)) marca(c, c.value || c.type === 'checkbox' ? fallo(c) : c.required ? 'Falta este dato.' : ''); }, true);
  d.addEventListener('invalid', e => {
    const c = e.target, f = c.form; if (!f || !sirve(c)) return; e.preventDefault(); marca(c, fallo(c));
    if (f._uso) return; f._uso = 1;
    queueMicrotask(() => {
      f._uso = 0; const m = [...f.elements].filter(x => x.willValidate && !x.validity.valid); if (!m.length) return;
      m[0].focus(); const vacios = m.filter(x => x.validity.valueMissing).map(nombre), a = f.querySelector('.fld-err, [role=alert]');
      if (a && vacios.length) a.textContent = 'Falta: ' + (vacios.length > 3 ? vacios.slice(0, 3).join(', ') + ` y ${vacios.length - 3} más` : vacios.join(', ').replace(/, ([^,]*)$/, ' y $1')) + '.';
    });
  }, true);
  d.addEventListener('focusin', e => {
    const c = e.target; if (c.tagName !== 'INPUT' || c.inputMode || !/^(text|)$/.test(c.type)) return;
    const n = (c.name + ' ' + c.id).toLowerCase();
    if (/correo|email/.test(n)) { c.inputMode = 'email'; c.autocapitalize = 'none'; } else if (/tel[eé]?f|phone|celular|whatsapp/.test(n)) c.inputMode = 'tel';
    else if (/monto|precio|costo|importe|tasa\b/.test(n)) c.inputMode = 'decimal'; else if (/enlace|url|link/.test(n)) { c.inputMode = 'url'; c.autocapitalize = 'none'; }
  }, true);
})();
