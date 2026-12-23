/* © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt. */
/* 2.50.15 · Pipeline de 8 etapas (módulo opcional). Lo usa renderFunnels() de agora-modulos.js solo cuando el tablero trae
   `etapas8`: con el módulo apagado, Oportunidades se comporta igual que siempre. */
(function () {
  'use strict';
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const H = () => window.AgoraHost, ic = n => H()?.icon?.(n) || '';
  const pedir = (r, o) => H().api('workspace/etapas/' + r, o);
  const NOMBRE = {agendada: 'Llamada agendada', calificado: 'Calificado', asistio: 'Asistió', seguimiento: 'Seguimiento', cerrado: 'Cerrado'};
  const cuando = iso => iso ? new Date(iso).toLocaleString('es-VE', {weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit'}) : '';
  const z = n => String(n).padStart(2, '0'), ymd = d => `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`;
  const local = iso => { if (!iso) return ''; const d = new Date(iso); return `${ymd(d)}T${z(d.getHours())}:${z(d.getMinutes())}`; };
  const num = n => new Intl.NumberFormat('es-VE').format(Number(n) || 0);
  const mayus = t => t.charAt(0).toUpperCase() + t.slice(1);
  let periodo = 'mes'; const cache = new Map();

  /* ---------- Tarjetas ---------- */
  const tarjeta = i => {
    const p = [];
    if (i.llamadaEn) p.push(`<span class="et8-dato">${ic('calendar')}${esc(cuando(i.llamadaEn))}</span>`);
    if (i.avisoPendiente) p.push(`<span class="et8-dato">${ic('clock')}Aviso automático en camino</span>`);
    else if (i.noAsistio) p.push('<span class="et8-dato">Faltó a una llamada</span>');
    return p.length ? `<p class="et8-datos">${p.join('')}</p>` : '';
  };
  /** Lo que falta para entrar a una etapa: se pide en el formulario en vez de rechazar el cambio. */
  function falta(item, etapa) {
    const f = [], s = etapa?.slug; if (!item || !NOMBRE[s]) return '';
    if (s === 'agendada' && !item.llamadaEn) f.push('la fecha y la hora de la llamada');
    if (!(Number(item.monetaryValue) > 0)) f.push('el valor');
    return f.length ? `Para pasar a «${NOMBRE[s]}» indica ${f.join(' y ')}.` : '';
  }
  /** Arrastrar en escritorio. «Mover a…» sigue para teléfono y teclado. */
  function arrastrar(root, soltar) {
    let id = null; const limpia = () => root.querySelectorAll('.et8-destino').forEach(x => x.classList.remove('et8-destino'));
    root.querySelectorAll('[data-et8-mueve]').forEach(c => {
      c.addEventListener('dragstart', e => { id = c.dataset.et8Mueve; c.classList.add('et8-llevando'); e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', id); });
      c.addEventListener('dragend', () => { id = null; c.classList.remove('et8-llevando'); limpia(); });
    });
    root.querySelectorAll('[data-et8-etapa]').forEach(c => {
      c.addEventListener('dragover', e => { if (id) { e.preventDefault(); c.classList.add('et8-destino'); } });
      c.addEventListener('dragleave', e => { if (!c.contains(e.relatedTarget)) c.classList.remove('et8-destino'); });
      c.addEventListener('drop', e => { if (!id) return; e.preventDefault(); const x = id; id = null; limpia(); soltar(x, c.dataset.et8Etapa); });
    });
  }

  /* ---------- Formulario: llamada, notas e historial ---------- */
  const ORIGEN = {cuenta: 'Se movió fuera de Ágora', sistema: 'Aviso automático'};
  function extender(form, item, preset) {
    if (!item?.id || form.querySelector('[data-et8-extra]')) return;
    const x = document.createElement('div'); x.className = 'et8-extra'; x.dataset.et8Extra = '';
    x.innerHTML = `${preset ? `<p class="et8-pide" role="alert">${esc(preset.msg)}</p>` : ''}<label>Fecha y hora de la llamada<input type="datetime-local" name="et8Llamada" value="${esc(local(item.llamadaEn))}"></label><label>Notas<textarea name="et8Notas" rows="3" maxlength="4000">${esc(item.notas)}</textarea></label>`;
    form.insertBefore(x, form.querySelector('.opportunity-form-actions'));
    if (preset) {
      form.querySelector('[name=pipelineStageId]').value = preset.etapa;
      setTimeout(() => form.querySelector(/fecha/.test(preset.msg) ? '[name=et8Llamada]' : '[name=monetaryValue]')?.focus(), 30);
    }
    const h = document.createElement('section'); h.className = 'et8-historial'; h.innerHTML = '<h3>Historial de etapas</h3><p class="muted">Cargando…</p>'; form.after(h);
    pedir('detalle?opportunityId=' + encodeURIComponent(item.id)).then(d => {
      h.innerHTML = `<h3>Historial de etapas</h3>${d.avisoEn ? `<p class="muted">El aviso sale ${esc(cuando(d.avisoEn))} si sigue en «No asistió».</p>` : ''}${d.historial.length
        ? `<ol>${d.historial.map(f => `<li><b>${esc(f.etapa)}</b><small>${esc(ORIGEN[f.origen] || f.por)} · ${esc(cuando(f.en))}</small>${f.nota ? `<p>${esc(f.nota)}</p>` : ''}</li>`).join('')}</ol>` : '<p class="muted">Todavía no ha cambiado de etapa.</p>'}`;
    }).catch(e => { h.innerHTML = `<h3>Historial de etapas</h3><p class="muted">${esc(e.message)}</p>`; });
  }
  function leer(form, item) {
    const o = {}, f = form.querySelector('[name=et8Llamada]'), n = form.querySelector('[name=et8Notas]'); if (!f) return o;
    if (f.value !== local(item?.llamadaEn)) o.llamadaEn = f.value ? new Date(f.value).toISOString() : null;
    if (n.value !== (item?.notas || '')) o.notas = n.value; return o;
  }
  const guardar = (id, cambios) => pedir('detalle?opportunityId=' + encodeURIComponent(id), {method: 'POST', body: cambios});

  /* ---------- Configurar (administración) ---------- */
  function acciones(e) {
    if (!e.puedeConfigurar) return e.ubicadas ? '' : '<p class="et8-aviso">La administración todavía no ha indicado las 8 etapas de este embudo.</p>';
    return `<div class="et8-acciones">${e.ubicadas ? '' : '<p>Indica a cuál de las 8 etapas equivale cada una de este embudo. Tu embudo no cambia.</p>'}<button type="button" class="btn${e.ubicadas ? '' : ' btn-cta'}" data-et8-abrir="mapa">Definir las 8 etapas</button><button type="button" class="btn" data-et8-abrir="aviso">Aviso de «No asistió»</button></div>`;
  }
  function modal(titulo, texto) { const s = H().openModal(H().modalHead(titulo, texto) + '<div data-et8-cuerpo><p class="muted" role="status">Cargando…</p></div>'); return [s, s.querySelector('[data-et8-cuerpo]')]; }
  const pie = t => `<p class="fld-err" role="alert"></p><div class="form-ft"><button type="button" class="btn" data-close>Cancelar</button><button type="submit" class="btn btn-cta">${t}</button></div>`;
  async function enviar(f, fn) { const b = f.querySelector('[type=submit]'), err = f.querySelector('.fld-err'); b.disabled = true; err.textContent = ''; try { await fn(); } catch (x) { b.disabled = false; err.textContent = x.message; } }
  const listo = t => { H().closeModal(); window.dispatchEvent(new CustomEvent('agora:toast', {detail: t})); };
  async function abrirMapa(embudo, alGuardar) {
    const [s, c] = modal('Definir las 8 etapas', 'Elige a cuál equivale cada etapa de tu embudo. No se cambia el nombre de ninguna ni se mueve ninguna oportunidad.');
    let d; try { d = await pedir('mapa'); } catch (e) { c.innerHTML = `<p class="fld-err">${esc(e.message)}</p>`; return; }
    if (!d.embudos.length) { c.innerHTML = '<p class="muted">Todavía no hay embudos.</p>'; return; }
    let e = d.embudos.find(x => x.id === embudo) || d.embudos[0];
    const pinta = () => {
      c.innerHTML = `<form class="form" novalidate><label class="fld">Embudo<select name="embudo">${d.embudos.map(x => `<option value="${esc(x.id)}"${x === e ? ' selected' : ''}>${esc(x.name)}</option>`).join('')}</select></label>
        <div class="et8-mapa">${e.stages.map(x => `<label class="fld">${esc(x.name)}<select data-et8-s="${esc(x.id)}"><option value="">Ninguna</option>${Object.entries(d.etapas).map(([k, n]) => `<option value="${k}"${e.mapa[x.id] === k ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select></label>`).join('')}</div>
        <p class="bx-help" data-et8-faltan></p>${pie('Guardar etapas')}</form>`;
      const f = c.querySelector('form'), sel = [...f.querySelectorAll('[data-et8-s]')];
      const faltan = () => { const n = Object.entries(d.etapas).filter(([k]) => !sel.some(x => x.value === k)).map(([, v]) => v); f.querySelector('[data-et8-faltan]').textContent = n.length ? `Sin definir: ${n.join(', ')}. Si tu embudo no las tiene, puedes agregarlas ${d.conectada ? 'en la cuenta' : 'en el editor de embudos'} y volver aquí.` : 'Están las 8.'; };
      f.embudo.onchange = () => { e = d.embudos.find(x => x.id === f.embudo.value); pinta(); };
      sel.forEach(x => x.onchange = faltan); faltan();
      f.onsubmit = ev => { ev.preventDefault(); enviar(f, async () => { await pedir('mapa', {method: 'PUT', body: {embudo: e.id, etapas: Object.fromEntries(sel.map(x => [x.dataset.et8S, x.value]))}}); cache.clear(); listo('Etapas guardadas.'); alGuardar(e.id); }); };
    };
    pinta();
  }
  async function abrirAviso() {
    const [, c] = modal('Aviso de «No asistió»', 'A los 10 minutos de pasar a «No asistió», Ágora le escribe por WhatsApp y pasa la oportunidad a «Seguimiento». Si alguien la mueve antes, no se envía nada.');
    let d; try { d = await pedir('aviso'); } catch (e) { c.innerHTML = `<p class="fld-err">${esc(e.message)}</p>`; return; }
    c.innerHTML = `<form class="form" novalidate>${d.conectada ? '' : '<p class="bx-help">Esta subcuenta no está conectada con su cuenta: el aviso empezará a salir cuando se conecte.</p>'}
      <label class="pz-mod"><span><b>Enviar el aviso</b><small>Apagado, nadie recibe mensajes automáticos.</small></span><span class="pz-sw"><input type="checkbox" role="switch" name="activo"${d.activo ? ' checked' : ''}><i aria-hidden="true"></i></span></label>
      <label class="fld">Cómo se envía<select name="canal"><option value="flujo">Plantilla aprobada (sirve siempre)</option><option value="directo"${d.canal === 'directo' ? ' selected' : ''}>Mensaje normal (solo si escribió en las últimas 24 horas)</option></select></label>
      <label class="fld" data-et8-c="flujo">Plantilla<select name="flujo"><option value="">Elige la plantilla…</option>${d.flujos.map(x => `<option value="${esc(x.id)}"${x.id === d.flujo ? ' selected' : ''}>${esc(x.nombre)}</option>`).join('')}</select></label>
      <label class="fld" data-et8-c="directo">Mensaje<textarea name="texto" rows="3" maxlength="1000">${esc(d.texto)}</textarea><small>{nombre} se cambia por el nombre del contacto.</small></label>${pie('Guardar aviso')}</form>`;
    const f = c.querySelector('form'), ver = () => f.querySelectorAll('[data-et8-c]').forEach(x => { x.hidden = x.dataset.et8C !== f.canal.value; }); f.canal.onchange = ver; ver();
    f.onsubmit = ev => { ev.preventDefault(); enviar(f, async () => { await pedir('aviso', {method: 'PUT', body: {activo: f.activo.checked, canal: f.canal.value, flujo: f.flujo.value, texto: f.texto.value}}); listo('Aviso guardado.'); }); };
  }
  const conectar = (root, embudo, alGuardar) => root.querySelectorAll('[data-et8-abrir]').forEach(b => { b.onclick = () => b.dataset.et8Abrir === 'mapa' ? abrirMapa(embudo, alGuardar) : abrirAviso(); });

  /* ---------- Resumen, al final del módulo ---------- */
  function rango() {
    const h = new Date();
    if (periodo === 'mes') return [ymd(new Date(h.getFullYear(), h.getMonth(), 1)), ymd(h)];
    if (periodo === '30') { const d = new Date(h); d.setDate(d.getDate() - 29); return [ymd(d), ymd(h)]; }
    if (periodo === 'todo') return ['2020-01-01', ymd(h)];
    const [y, m] = periodo.split('-').map(Number); return [`${periodo}-01`, ymd(new Date(y, m, 0))];
  }
  function opciones() {
    const h = new Date(), o = [['mes', 'Este mes'], ['30', 'Últimos 30 días']];
    for (let i = 1; i < 13; i++) { const d = new Date(h.getFullYear(), h.getMonth() - i, 1); o.push([`${d.getFullYear()}-${z(d.getMonth() + 1)}`, mayus(d.toLocaleDateString('es-VE', {month: 'long', year: 'numeric'}))]); }
    return [...o, ['todo', 'Todo el historial']].map(([v, l]) => `<option value="${v}"${v === periodo ? ' selected' : ''}>${esc(l)}</option>`).join('');
  }
  async function resumen(el, embudo, version, dinero) {
    const clave = [H().modulo?.(), embudo, periodo, version].join('|');
    const pinta = d => {
      const p = (a, b) => b ? Math.round(a * 100 / b) + ' %' : '0 %', max = Math.max(1, ...(d.etapas || []).map(x => x.n));
      const cifras = d.error ? '' : [['Leads', num(d.leads), 'Entraron en el período'], ['Calificados', num(d.calificados), `${p(d.calificados, d.leads)} de los leads`], ['Llamadas agendadas', num(d.agendadas), `${p(d.agendadas, d.leads)} de los leads`],
        ['Asistencia', d.asistencia + ' %', `${num(d.asistieron)} de ${num(d.asistieron + d.noAsistieron)} asistieron`], ['Faltaron', num(d.noAsistieron), 'Pasaron por «No asistió»'], ['Cerrados', num(d.cerrados), dinero(d.dinero) || '0']]
        .map(([t, v, s]) => `<div class="panel et8-cifra"><span>${t}</span><strong>${esc(v)}</strong><small>${esc(s)}</small></div>`).join('');
      el.innerHTML = `<header class="et8-cab"><div><h2>Resumen del embudo</h2><p>De los leads que entraron en el período, hasta dónde llegaron.</p></div><label class="fld">Período<select data-et8-per>${opciones()}</select></label></header>`
        + (d.error ? `<p class="muted">${esc(d.error)}</p>` : `<div class="et8-cifras">${cifras}</div><section class="panel et8-hoy"><h3>Dónde están hoy</h3><ul>${d.etapas.map(x => `<li${x.ubicada || x.n ? '' : ' class="is-off"'}><span>${esc(x.nombre)}</span><i aria-hidden="true"><b data-w="${Math.round(x.n * 100 / max)}"></b></i><strong>${num(x.n)}</strong><small>${x.ubicada || x.n ? x.pct + ' %' : 'Sin definir'}</small></li>`).join('')}</ul></section>`);
      el.querySelectorAll('[data-w]').forEach(b => { b.style.width = b.dataset.w + '%'; });
      el.querySelector('[data-et8-per]').onchange = e => { periodo = e.target.value; resumen(el, embudo, version, dinero); };
    };
    if (cache.has(clave)) return pinta(cache.get(clave));
    el.setAttribute('aria-busy', 'true'); if (!el.firstElementChild) el.innerHTML = '<p class="muted">Calculando el resumen…</p>';
    const [a, b] = rango(); let d; try { d = await pedir(`resumen?embudo=${encodeURIComponent(embudo)}&desde=${a}&hasta=${b}`); if (cache.size > 20) cache.clear(); cache.set(clave, d); } catch (e) { d = {error: e.message}; }
    el.removeAttribute('aria-busy'); if (el.isConnected && el.dataset.clave === embudo + '|' + version) pinta(d);
  }
  window.AgoraEtapas = {tarjeta, falta, arrastrar, extender, leer, guardar, acciones, conectar, resumen, olvidar: () => cache.clear()};
})();
