/* © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt. */
"use strict";
/* Ágora · módulo estudio. Fuente de public_html/assets/agora-app.js: se edita aquí y luego python3 tools/unir-app.py. */


/* ---------- 4. Pantalla Personalizar ----------
   2.1.17 · Lo protagonista son los embudos y los indicadores (KPI) del negocio; el tablero del
   Inicio queda como pestaña secundaria al final. Los editores de Embudos e Indicadores viven en
   04k-embudos-capi.js (embTab, indTab…); aquí solo se arma la pantalla y la barra de guardar,
   que guarda de una vez todo lo pendiente (embudos, indicadores y personalización). */
MODS.personalizar = {g: 'administracion', view: 'personalizar', name: 'Personalizar', icon: 'palette', path: '/personalizar', c: 'var(--mod-seguridad)',
  desc: 'Tus embudos, tus indicadores, el CRM y los módulos visibles.', ok: () => puede('ajustes.editar')};
{ const ayuda = MODS.ayuda; delete MODS.ayuda; MODS.ayuda = ayuda; }
let PZ_TAB = 'embudos', PZ = null, PZ_CRM = null;
const PZ_TABS = [['embudos', 'trend', 'Embudos'], ['indicadores', 'pie', 'Indicadores'], ['crm', 'users', 'CRM'], ['modulos', 'sidebar', 'Módulos'], ['inicio', 'home', 'Pantalla de inicio']];
function pzBorrador() {
  const c = personalCfg() || {};
  const t = tbConfig();
  return {tablero: {visible: t.visible, titulo: t.titulo, tarjetas: [...t.tarjetas]}, arp: {orden: [...(c.arp?.orden || [])], ocultas: [...(c.arp?.ocultas || [])], secciones: [...(c.arp?.secciones || [])]}, crm: {...(c.crm || {})}, modulos: {ocultos: [...(c.modulos?.ocultos || [])], nombres: {...(c.modulos?.nombres || {})}, grupos: {...(c.modulos?.grupos || {})}}};
}
const pzSucio = () => PZ && JSON.stringify(PZ) !== JSON.stringify(pzBorrador());
/** ¿Hay algo sin guardar en cualquier pestaña? */
const pzTodoSucio = () => pzSucio() || (typeof embSucio === 'function' && embSucio()) || (typeof indSucio === 'function' && indSucio());
V.personalizar = {
  need: async () => {
    if (!ESPACIO) await bootEspacio();
    const listo = agoraReady();
    await Promise.all([
      !PZ_CRM && listo ? agoraApi('workspace/tags').catch(() => ({items: []})).then(t => { PZ_CRM = {tags: [...(t.items || [])]}; }) : null,
      listo && typeof embCargar === 'function' ? embCargar().catch(() => null) : null,
      typeof indCargar === 'function' ? indCargar().catch(() => null) : null,
    ]);
  },
  render() {
    PZ ??= pzBorrador();
    /* 2.4.0 · con la subcuenta conectada los embudos son los de la cuenta: aquí no se editan otros. */
    const pzTabs = PZ_TABS.filter(t => !(conectada() && t[0] === 'embudos') && !(t[0] === 'inicio' && MODS.comercial && moduleAllowed('comercial')));
    if (!pzTabs.some(t => t[0] === PZ_TAB)) PZ_TAB = pzTabs[0][0];
    const cuerpo = {embudos: () => embTab(), indicadores: () => indTab(), crm: pzCrm, modulos: pzModulos, inicio: pzTablero}[PZ_TAB]();
    const p = cuentaPerfil();
    return `<div class="pz">${head('Administración', 'Personalizar', 'Ajusta Ágora a tu negocio: las etapas de tus embudos, los indicadores que mides y sus metas, el CRM y los módulos. Los cambios valen para toda la subcuenta.',
      `<a class="btn" href="${href('/comercial')}">${icon('trend')}Ver el Dashboard</a>`)}
      <div class="pz-perfil"><span class="pz-perfil-ic" aria-hidden="true">${icon('split')}</span><div><small>Tipo de cuenta</small><b>${esc(perfilTexto(p))}</b></div><p>${p ? 'Lo define la agencia al crear la subcuenta. Sirve de punto de partida para tus indicadores y tu Inicio.' : 'La agencia todavía no definió el tipo de cuenta. Mientras tanto se usan los valores de una cuenta de servicios.'}</p></div>
      <nav class="agency-chips pz-tabs" role="tablist" aria-label="Qué personalizar">${pzTabs.map(([id, ic, t]) => `<button type="button" role="tab" class="agency-chip-btn ${PZ_TAB === id ? 'is-active' : ''} ${id === 'inicio' ? 'pz-tab-sec' : ''}" aria-selected="${PZ_TAB === id}" data-pz-tab="${id}">${icon(ic)}${t}</button>`).join('')}</nav>
      <div class="pz-cuerpo" data-pz-cuerpo>${cuerpo}</div>${pzPie()}</div>`;
  },
  mounted(root) {
    root.querySelectorAll('[data-pz-tab]').forEach(b => b.onclick = () => { PZ_TAB = b.dataset.pzTab; repaint(); });
    pzPieConectar(root);
    // Pantalla de inicio
    root.querySelector('[name=tb_visible]')?.addEventListener('change', e => { PZ.tablero.visible = e.target.checked; repaint(); });
    root.querySelector('[name=tb_titulo]')?.addEventListener('change', e => { PZ.tablero.titulo = e.target.value.trim().slice(0, 60); repaint(); });
    root.querySelectorAll('[data-tb-on]').forEach(c => c.onchange = () => { const id = c.dataset.tbOn; PZ.tablero.tarjetas = c.checked ? [...PZ.tablero.tarjetas, id].slice(0, 16) : PZ.tablero.tarjetas.filter(x => x !== id); repaint(); });
    root.querySelectorAll('[data-tb-mover]').forEach(b => b.onclick = () => { const [id, d] = b.dataset.tbMover.split('|'); pzMover(PZ.tablero.tarjetas, id, +d); repaint(); });
    root.querySelector('[data-tb-defecto]')?.addEventListener('click', () => { PZ.tablero.tarjetas = [...tbDefecto()]; repaint(); });
    // ARP (vive en la pestaña Indicadores)
    root.querySelectorAll('[data-arp-on]').forEach(c => c.onchange = () => { const id = c.dataset.arpOn; PZ.arp.secciones = c.checked ? PZ.arp.secciones.filter(x => x !== id) : [...PZ.arp.secciones, id]; repaint(); });
    root.querySelectorAll('[data-arp-cifra]').forEach(c => c.onchange = () => { const k = c.dataset.arpCifra; PZ.arp.ocultas = c.checked ? PZ.arp.ocultas.filter(x => x !== k) : [...PZ.arp.ocultas, k]; pzPieRefrescar(root); });
    root.querySelectorAll('[data-arp-mover]').forEach(b => b.onclick = () => { const [id, d] = b.dataset.arpMover.split('|'); if (!PZ.arp.orden.length) PZ.arp.orden = ARP_SECCIONES.map(s => s.id); pzMover(PZ.arp.orden, id, +d); repaint(); });
    root.querySelector('[data-arp-defecto]')?.addEventListener('click', () => { PZ.arp = {orden: [], ocultas: [], secciones: []}; repaint(); });
    // Módulos
    root.querySelectorAll('[data-pz-nombre]').forEach(inp => inp.oninput = () => { const [tipo, id] = inp.dataset.pzNombre.split('|'), v = inp.value.replace(/[<>]/g, '').trim().slice(0, 40); PZ.modulos[tipo] ||= {}; if (v) PZ.modulos[tipo][id] = v; else delete PZ.modulos[tipo][id]; pzPieRefrescar(root); });
    root.querySelector('[data-pz-nombres-defecto]')?.addEventListener('click', () => { PZ.modulos.nombres = {}; PZ.modulos.grupos = {}; repaint(); });
    if (esSuperAdmin()) root.querySelectorAll('[data-mod-on]').forEach(c => c.onchange = () => { const id = c.dataset.modOn; PZ.modulos.ocultos = c.checked ? PZ.modulos.ocultos.filter(x => x !== id) : [...PZ.modulos.ocultos, id]; repaint(); });
    // CRM, Embudos e Indicadores
    pzCrmConectar(root);
    if (PZ_TAB === 'embudos' && typeof embConectar === 'function') embConectar(root);
    if (PZ_TAB === 'indicadores' && typeof indConectar === 'function') indConectar(root);
  },
};
function pzMover(lista, id, d) { const i = lista.indexOf(id), j = i + d; if (i < 0 || j < 0 || j >= lista.length) return; [lista[i], lista[j]] = [lista[j], lista[i]]; }
const pzPie = () => { const s = pzTodoSucio(); return `<div class="pz-pie ${s ? 'is-sucio' : ''}" data-pz-pie><p>${s ? '<b>Tienes cambios sin guardar.</b> Se aplican a toda la subcuenta al guardar.' : 'Todo guardado.'}</p><div class="acts">${s ? '<button class="btn" type="button" data-pz-descartar>Descartar</button>' : ''}<button class="btn btn-cta" type="button" data-pz-guardar ${s ? '' : 'disabled'}>Guardar cambios</button></div></div>`; };
/** Repinta solo la barra de guardar (para no perder el foco mientras se escribe). */
function pzPieRefrescar(root) { const p = (root || document).querySelector('[data-pz-pie]'); if (!p) return; p.outerHTML = pzPie(); pzPieConectar(root || document); }
function pzPieConectar(root) {
  root.querySelector('[data-pz-guardar]')?.addEventListener('click', async e => {
    const b = e.currentTarget; busy(b, true, 'Guardando…');
    try {
      if (typeof embSucio === 'function' && embSucio()) await embGuardar();
      if (typeof indSucio === 'function' && indSucio()) await indGuardar();
      if (pzSucio()) { await guardarPersonal(PZ); PZ = pzBorrador(); }
      repaint(); toast('Cambios guardados. Ya los ve todo tu equipo.');
    } catch (x) { busy(b, false); toast(x.message); }
  });
  root.querySelector('[data-pz-descartar]')?.addEventListener('click', () => { PZ = pzBorrador(); if (typeof embDescartar === 'function') embDescartar(); if (typeof indDescartar === 'function') indDescartar(); repaint(); });
}
window.addEventListener?.('beforeunload', e => { if (R?.view === 'personalizar' && pzTodoSucio()) { e.preventDefault(); e.returnValue = ''; } });
const pzFlechas = (attr, id, i, n, nombre) => `<span class="pz-flechas"><button type="button" class="icon-btn" ${attr}="${id}|-1" ${i ? '' : 'disabled'} aria-label="Subir ${esc(nombre)}">${icon('chev')}</button><button type="button" class="icon-btn pz-abajo" ${attr}="${id}|1" ${i < n - 1 ? '' : 'disabled'} aria-label="Bajar ${esc(nombre)}">${icon('chev')}</button></span>`;
function pzTablero() {
  const t = PZ.tablero, elegidas = t.tarjetas.filter(id => TB_TARJETAS[id]), resto = Object.keys(TB_TARJETAS).filter(id => !elegidas.includes(id));
  const fila = (id, on, i) => { const x = TB_TARJETAS[id], vis = tbVisible(id); return `<li class="pz-item ${on ? 'is-on' : ''}"><label class="pz-check"><input type="checkbox" data-tb-on="${id}" ${on ? 'checked' : ''}><span class="pz-ic" aria-hidden="true">${icon(x.ic)}</span><span><b>${esc(x.t)}</b><small>${esc(x.d)}${vis ? '' : ' · No se verá: su módulo está apagado o no tienes permiso.'}</small></span></label>${on ? pzFlechas('data-tb-mover', id, i, elegidas.length, x.t) : ''}</li>`; };
  return `<div class="pz-grid"><section class="panel pf-sec">${secH('home', 'Pantalla de inicio', 'Las tarjetas que ve tu equipo al entrar a la subcuenta, arriba de los módulos. Los indicadores marcados «En el Inicio» se muestran aparte, con su semáforo.', `<button type="button" class="btn btn-sm" data-tb-defecto>${icon('refresh')}Usar las del tipo de cuenta</button>`)}
      <div class="pz-row"><label class="bx-check"><input type="checkbox" name="tb_visible" ${t.visible ? 'checked' : ''}> Mostrar el tablero en el Inicio</label><label class="fld pz-titulo">Título del tablero<input name="tb_titulo" maxlength="60" value="${esc(t.titulo)}" placeholder="Tu tablero"></label></div>
      <p class="pz-l">En el tablero · ${elegidas.length} de 16 · usa las flechas para ordenar</p>
      <ol class="pz-list">${elegidas.map((id, i) => fila(id, true, i)).join('') || '<li class="pz-vacio">No elegiste tarjetas. Marca alguna de abajo.</li>'}</ol>
      <p class="pz-l">Disponibles</p>
      <ul class="pz-list">${resto.map(id => fila(id, false, 0)).join('')}</ul>
    </section>
    <section class="panel pf-sec pz-prev">${secH('home', 'Vista previa', 'Así se verá en el Inicio.')}
      ${t.visible ? `<div class="ag-resumen-grid tb-grid">${elegidas.filter(tbVisible).map(id => tbTarjeta('', TB_TARJETAS[id].ic, esc(TB_TARJETAS[id].t), '<span class="sk w40"></span>', esc(TB_TARJETAS[id].d))).join('') || '<p class="pf-text">Sin tarjetas visibles.</p>'}</div>` : '<p class="pf-text">El tablero está oculto: el Inicio muestra solo los módulos.</p>'}
    </section></div>`;
}
/** Secciones y cifras del ARP Comercial: se muestra dentro de la pestaña Indicadores (KPI). */
function pzArp() {
  const a = PZ.arp, orden = a.orden.length ? [...a.orden.filter(id => ARP_SECCIONES.some(s => s.id === id)), ...ARP_SECCIONES.map(s => s.id).filter(id => !a.orden.includes(id))] : ARP_SECCIONES.map(s => s.id);
  const sec = (id, i) => { const s = ARP_SECCIONES.find(x => x.id === id), on = !a.secciones.includes(id); return `<li class="pz-sec ${on ? 'is-on' : ''}">
      <div class="pz-item is-on"><label class="pz-check"><input type="checkbox" data-arp-on="${id}" ${on ? 'checked' : ''}><span class="pz-ic" aria-hidden="true">${icon(arpIcono(s.t))}</span><span><b>${esc(s.t)}</b><small>${on ? (s.cifras.length ? `${s.cifras.filter(c => !a.ocultas.includes(arpClave(id, c))).length} de ${s.cifras.length} cifras visibles` : 'Sección completa') : 'Oculta'}</small></span></label>${pzFlechas('data-arp-mover', id, i, orden.length, s.t)}</div>
      ${on && s.cifras.length ? `<div class="pz-cifras">${s.cifras.map(c => `<label class="pz-cifra"><input type="checkbox" data-arp-cifra="${esc(arpClave(id, c))}" ${a.ocultas.includes(arpClave(id, c)) ? '' : 'checked'}>${esc(c)}</label>`).join('')}</div>` : ''}</li>`; };
  return `<section class="panel pf-sec">${secH('trend', 'Secciones del Dashboard', 'Qué secciones y qué cifras muestra el Dashboard, y en qué orden. Lo oculto no se borra: vuelve a aparecer al marcarlo. Los nombres y metas de tus indicadores también se ven allí.', `<button type="button" class="btn btn-sm" data-arp-defecto>${icon('refresh')}Mostrar todo</button>`)}
    <ol class="pz-list pz-arp">${orden.map(sec).join('')}</ol></section>`;
}
function pzModulos() {
  const grupos = Object.keys(GRUPOS).map(g => [g, Object.keys(MODS).filter(k => MODS[k].g === g && !MODS[k].fijo && !agenciaApagado(k))]).filter(([, ids]) => ids.length);
  // 2.41.0 · Cada módulo y cada grupo puede llevar el nombre que use el negocio (vacío: el de Ágora). Pedido del usuario.
  const nom = (tipo, id, original, etiqueta) => `<input class="pz-nom" data-pz-nombre="${tipo}|${id}" maxlength="40" value="${esc(PZ.modulos[tipo]?.[id] || '')}" placeholder="${esc(original)}" aria-label="${esc(etiqueta)}" autocomplete="off">`;
  const hay = Object.keys(PZ.modulos.nombres || {}).length + Object.keys(PZ.modulos.grupos || {}).length;
  /* 2.41.1 · Encender y apagar módulos es solo de los dueños (pedido del usuario); Administración cambia los nombres. El servidor lo exige igual. */
  const dueno = esSuperAdmin();
  return `<section class="panel pf-sec" data-pz-dueno="${dueno ? 1 : 0}">${secH('sidebar', 'Módulos de la subcuenta', dueno ? 'Ponle a cada módulo y a cada grupo el nombre que usa tu negocio, y apaga lo que no usa: desaparece del menú, del Inicio y de la búsqueda. Personalizar, Usuarios, Ajustes y Ayuda siempre quedan encendidos. Solo los dueños encienden y apagan módulos.' : 'Ponle a cada módulo y a cada grupo el nombre que usa tu negocio: se ve así en el menú, arriba y en el Inicio. Para encender o apagar un módulo, pídeselo a la agencia.', hay ? `<button type="button" class="btn btn-sm" data-pz-nombres-defecto>${icon('refresh')}Volver a los nombres de Ágora</button>` : '')}
    <div class="pz-mods">${grupos.map(([g, ids]) => `<div class="pz-mod-g"><p class="pz-l pz-gnom"><span class="mdm-ic" style="--c:${GRUPOS[g].c}">${icon(GRUPOS[g].icon)}</span>${nom('grupos', g, nombreOriginal(GRUPOS[g]), 'Nombre del grupo ' + nombreOriginal(GRUPOS[g]))}</p>
      ${ids.map(id => { const fijo = MODULOS_FIJOS.includes(id), on = fijo || !PZ.modulos.ocultos.includes(id), orig = nombreOriginal(MODS[id]); return `<div class="pz-mod ${on ? 'is-on' : ''}"><span>${nom('nombres', id, orig, 'Nombre del módulo ' + orig)}<small>${PZ.modulos.nombres?.[id] ? `En Ágora: ${esc(orig)} · ` : ''}${esc(MODS[id].desc)}</small></span>${dueno ? `<label class="pz-sw"><input type="checkbox" role="switch" data-mod-on="${id}" ${on ? 'checked' : ''} ${fijo ? 'disabled' : ''} aria-label="${on ? 'Apagar' : 'Encender'} ${esc(orig)}"><i aria-hidden="true"></i></label>` : on ? '' : '<span class="pz-apagado">Apagado</span>'}</div>`; }).join('')}</div>`).join('')}</div></section>`;
}
/** 2.41.0 · Nombre de Ágora (sin el nombre propio de la subcuenta). */
function nombreOriginal(x) { return x?._nombre ?? x?.name ?? ''; }
/** 2.41.0 · Aplica los nombres propios de la subcuenta a MODS y GRUPOS (menú, Inicio, búsqueda, cabecera). Sin subcuenta, vuelven los de Ágora. */
function aplicarNombres() {
  const m = ESPACIO?.personal?.modulos || {}, n = m.nombres || {}, g = m.grupos || {};
  for (const [k, x] of Object.entries(MODS)) { x._nombre ??= x.name; x.name = typeof n[k] === 'string' && n[k].trim() ? n[k].trim().slice(0, 40) : x._nombre; }
  for (const [k, x] of Object.entries(GRUPOS)) { x._nombre ??= x.name; x.name = typeof g[k] === 'string' && g[k].trim() ? g[k].trim().slice(0, 40) : x._nombre; }
}
function pzCrm() {
  if (!agoraReady()) return `<section class="panel"><p class="empty"><b>El CRM no está disponible</b>Esta subcuenta todavía no tiene la operación comercial activa.</p></section>`;
  const c = PZ_CRM || {tags: []};
  return `<div class="pz-grid"><section class="panel pf-sec">${secH('pin', 'Etiquetas de contactos', 'Las etiquetas que tu equipo usa para clasificar contactos: interesado, referido, frío…')}
      <ul class="pz-tags">${c.tags.map((t, i) => `<li class="pz-tag">${esc(t)}<button type="button" data-tag-x="${i}" aria-label="Quitar ${esc(t)}">×</button></li>`).join('') || '<li class="pz-vacio">Sin etiquetas.</li>'}</ul>
      <form class="pz-tag-add" data-tag-form><label class="fld grow"><span class="sr-only">Nueva etiqueta</span><input name="tag" maxlength="40" placeholder="Nueva etiqueta" autocomplete="off"></label><button class="btn btn-sm" type="submit">${icon('plus')}Agregar</button></form>
      <div class="pz-acts"><button type="button" class="btn btn-sm btn-cta" data-tags-guardar>Guardar etiquetas</button></div>
    </section>
    <section class="panel pf-sec">${secH('edit', 'Cómo llamas las cosas', 'El nombre que usa tu negocio para una oportunidad y para un contacto. Vacío: se usa el nombre de Ágora.')}
      <div class="bx-row"><label class="fld">Una oportunidad se llama<input data-crm-nombre="oportunidad" maxlength="30" value="${esc(PZ.crm.oportunidad || '')}" placeholder="Oportunidad"></label>
      <label class="fld">Un contacto se llama<input data-crm-nombre="contacto" maxlength="30" value="${esc(PZ.crm.contacto || '')}" placeholder="Contacto"></label></div>
      <p class="bx-help">Las etapas de cada embudo se editan en la pestaña <button type="button" class="pz-link" data-pz-ir="embudos">Embudos</button>.</p>
    </section></div>`;
}
function pzCrmConectar(root) {
  root.querySelectorAll('[data-pz-ir]').forEach(b => b.onclick = () => { PZ_TAB = b.dataset.pzIr; repaint(); });
  root.querySelectorAll('[data-crm-nombre]').forEach(i => i.oninput = () => { PZ.crm[i.dataset.crmNombre] = i.value.trim().slice(0, 30); if (!PZ.crm[i.dataset.crmNombre]) delete PZ.crm[i.dataset.crmNombre]; pzPieRefrescar(root); });
  if (!PZ_CRM) return;
  root.querySelectorAll('[data-tag-x]').forEach(b => b.onclick = () => { PZ_CRM.tags.splice(+b.dataset.tagX, 1); repaint(); });
  root.querySelector('[data-tag-form]')?.addEventListener('submit', e => { e.preventDefault(); const v = e.target.tag.value.trim().toLowerCase(); if (!v) return; if (!PZ_CRM.tags.includes(v)) PZ_CRM.tags.push(v); repaint(); $('[data-tag-form] input')?.focus(); });
  root.querySelector('[data-tags-guardar]')?.addEventListener('click', async e => {
    const b = e.currentTarget; busy(b, true, 'Guardando…');
    try { const d = await agoraApi('workspace/etiquetas', {method: 'PUT', body: {items: PZ_CRM.tags}}); PZ_CRM.tags = d.items || PZ_CRM.tags; busy(b, false); toast('Etiquetas guardadas.'); } catch (x) { busy(b, false); toast(x.message); }
  });
}
/* =====================================================================================
   2.1.17 · Excel y tablas dinámicas (equipo datos)
   -------------------------------------------------------------------------------------
   1. AgoraExcel: escribe y lee .xlsx reales sin librerías (ZIP + SpreadsheetML) y lee .csv.
        AgoraExcel.descargar('contactos', [{nombre, columnas:[{clave,titulo,tipo?}], filas:[{clave:valor}]}])
        AgoraExcel.escribir(hojas) -> Blob · AgoraExcel.leer(file) -> Promise<[{nombre, filas:[[celda…]…]}]>
      Al escribir, el texto que empieza con = + - @ lleva un apóstrofo delante (no se ejecuta como fórmula).
   2. AgoraTabla.mejorar(tabla, {nombre, modulo}): búsqueda, orden por columna, columnas visibles,
      conteo, paginación ligera, encabezado fijo y «Descargar Excel» con lo que se ve.
      Se aplica sola a las tablas de datos de los módulos de la subcuenta (ver TABLA_MODS).
      Para excluir una tabla: <table data-sin-mejorar> (o un contenedor con ese atributo).
   ===================================================================================== */
const AgoraExcel = (() => {
  const enc = s => new TextEncoder().encode(s);
  /* ---------- ZIP ---------- */
  const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  const crc32 = b => { let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
  function zip(archivos) {
    const d = new Date(), time = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1), date = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
    const partes = [], central = []; let off = 0;
    for (const [nombre, texto] of archivos) {
      const n = enc(nombre), data = typeof texto === 'string' ? enc(texto) : texto, crc = crc32(data);
      const h = new DataView(new ArrayBuffer(30));
      h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(8, 0, true);
      h.setUint16(10, time, true); h.setUint16(12, date, true); h.setUint32(14, crc, true); h.setUint32(18, data.length, true); h.setUint32(22, data.length, true);
      h.setUint16(26, n.length, true); h.setUint16(28, 0, true);
      partes.push(new Uint8Array(h.buffer), n, data);
      const c = new DataView(new ArrayBuffer(46));
      c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true); c.setUint16(10, 0, true);
      c.setUint16(12, time, true); c.setUint16(14, date, true); c.setUint32(16, crc, true); c.setUint32(20, data.length, true); c.setUint32(24, data.length, true);
      c.setUint16(28, n.length, true); c.setUint32(42, off, true);
      central.push(new Uint8Array(c.buffer), n);
      off += 30 + n.length + data.length;
    }
    const tam = central.reduce((s, x) => s + x.length, 0), e = new DataView(new ArrayBuffer(22));
    e.setUint32(0, 0x06054b50, true); e.setUint16(8, archivos.length, true); e.setUint16(10, archivos.length, true); e.setUint32(12, tam, true); e.setUint32(16, off, true);
    const todo = [...partes, ...central, new Uint8Array(e.buffer)], out = new Uint8Array(todo.reduce((s, x) => s + x.length, 0));
    let p = 0; for (const x of todo) { out.set(x, p); p += x.length; }
    return out;
  }
  async function unzip(u8) {
    const v = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
    let e = -1; for (let i = u8.length - 22; i >= Math.max(0, u8.length - 65557); i--) if (v.getUint32(i, true) === 0x06054b50) { e = i; break; }
    if (e < 0) throw new Error('El archivo no es un Excel válido (.xlsx).');
    const n = v.getUint16(e + 10, true); let p = v.getUint32(e + 16, true); const out = {};
    for (let k = 0; k < n; k++) {
      if (v.getUint32(p, true) !== 0x02014b50) throw new Error('El archivo Excel está dañado.');
      const met = v.getUint16(p + 10, true), csize = v.getUint32(p + 20, true), nl = v.getUint16(p + 28, true), xl = v.getUint16(p + 30, true), cl = v.getUint16(p + 32, true), loc = v.getUint32(p + 42, true);
      const nombre = new TextDecoder().decode(u8.subarray(p + 46, p + 46 + nl));
      const ini = loc + 30 + v.getUint16(loc + 26, true) + v.getUint16(loc + 28, true), datos = u8.subarray(ini, ini + csize);
      out[nombre] = {met, datos};
      p += 46 + nl + xl + cl;
    }
    return {
      tiene: f => !!out[f],
      async texto(f) {
        const x = out[f]; if (!x) return null;
        if (x.met === 0) return new TextDecoder().decode(x.datos);
        if (x.met !== 8) throw new Error('El Excel usa una compresión que no se puede leer. Guárdalo de nuevo como .xlsx o .csv.');
        if (typeof DecompressionStream === 'undefined') throw new Error('Tu navegador no puede abrir este Excel. Guárdalo como .csv e inténtalo de nuevo.');
        const s = new Blob([x.datos]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
        return new TextDecoder().decode(await new Response(s).arrayBuffer());
      },
    };
  }
  /* ---------- XML ---------- */
  const xesc = s => String(s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F￾￿]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const xdec = s => String(s).replace(/&(#x[0-9a-f]+|#\d+|lt|gt|amp|quot|apos);/gi, (m, k) => k[0] === '#' ? String.fromCodePoint(k[1] === 'x' || k[1] === 'X' ? parseInt(k.slice(2), 16) : +k.slice(1)) : ({lt: '<', gt: '>', amp: '&', quot: '"', apos: "'"})[k.toLowerCase()]);
  const attrs = s => { const o = {}; String(s).replace(/([\w:]+)\s*=\s*"([^"]*)"/g, (m, k, v) => { o[k] = xdec(v); o[k.replace(/^\w+:/, '')] ??= xdec(v); }); return o; };
  const colLetra = i => { let s = ''; i++; while (i > 0) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; };
  const colIndice = s => { let n = 0; for (const ch of s.toUpperCase()) n = n * 26 + ch.charCodeAt(0) - 64; return n - 1; };
  /** El texto que Excel podría tomar como fórmula lleva un apóstrofo delante (como el CSV de Ágora). */
  const neutralizar = s => /^[\s\u0000-\u001f]*[=+\-@]/.test(s) ? "'" + s : s;
  const nombreHoja = (s, usados) => { let n = String(s || 'Hoja').replace(/[\[\]:*?/\\]/g, ' ').trim().slice(0, 31) || 'Hoja'; let b = n, k = 2; while (usados.has(n.toLowerCase())) n = b.slice(0, 28) + ' ' + k++; usados.add(n.toLowerCase()); return n; };
  function hojaXml(h) {
    const cols = h.columnas || [], filas = h.filas || [];
    const ancho = cols.map(c => Math.min(60, Math.max(9, String(c.titulo ?? c.clave).length + 3)));
    let xml = '';
    const fila = (r, celdas) => `<row r="${r}">${celdas.join('')}</row>`;
    const cab = cols.map((c, i) => `<c r="${colLetra(i)}1" t="inlineStr" s="1"><is><t xml:space="preserve">${xesc(c.titulo ?? c.clave)}</t></is></c>`);
    xml += fila(1, cab);
    filas.forEach((f, j) => {
      const r = j + 2, celdas = [];
      cols.forEach((c, i) => {
        let v = Array.isArray(f) ? f[i] : f?.[c.clave];
        if (v == null || v === '') return;
        const ref = colLetra(i) + r;
        if (typeof v === 'boolean') v = v ? 'Sí' : 'No';
        if (typeof v === 'number' && Number.isFinite(v)) {
          celdas.push(`<c r="${ref}"${Number.isInteger(v) ? '' : ' s="2"'}><v>${v}</v></c>`);
          ancho[i] = Math.max(ancho[i], Math.min(60, String(v).length + 3));
          return;
        }
        const s = neutralizar(String(v));
        ancho[i] = Math.max(ancho[i], Math.min(60, s.length + 2));
        celdas.push(`<c r="${ref}" t="inlineStr"><is><t xml:space="preserve">${xesc(s)}</t></is></c>`);
      });
      xml += fila(r, celdas);
    });
    const ult = colLetra(Math.max(0, cols.length - 1)) + (filas.length + 1);
    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><dimension ref="A1:${ult}"/><sheetViews><sheetView workbookViewId="0"${h.congelar === false ? '' : '><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/><selection pane="bottomLeft" activeCell="A2" sqref="A2"/></sheetView>'}${h.congelar === false ? '/>' : ''}</sheetViews><sheetFormatPr defaultRowHeight="15"/>${cols.length ? `<cols>${ancho.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('')}</cols>` : ''}<sheetData>${xml}</sheetData>${cols.length && h.filtro !== false ? `<autoFilter ref="A1:${ult}"/>` : ''}</worksheet>`;
  }
  function escribirBytes(hojas) {
    hojas = (Array.isArray(hojas) ? hojas : [hojas]).filter(Boolean);
    if (!hojas.length) hojas = [{nombre: 'Hoja', columnas: [], filas: []}];
    const usados = new Set(), nombres = hojas.map(h => nombreHoja(h.nombre, usados));
    const archivos = [
      ['[Content_Types].xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${hojas.map((h, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/><Override PartName="/docProps/app.xml" ContentType="application/vnd.openxmlformats-officedocument.extended-properties+xml"/></Types>`],
      ['_rels/.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/><Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/extended-properties" Target="docProps/app.xml"/></Relationships>`],
      ['docProps/core.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:creator>Ágora</dc:creator><dcterms:created xsi:type="dcterms:W3CDTF">${new Date().toISOString().slice(0, 19)}Z</dcterms:created></cp:coreProperties>`],
      ['docProps/app.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties"><Application>Ágora</Application></Properties>`],
      ['xl/workbook.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><bookViews><workbookView/></bookViews><sheets>${nombres.map((n, i) => `<sheet name="${xesc(n)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets><definedNames>${hojas.map((h, i) => (h.columnas || []).length && h.filtro !== false ? `<definedName name="_xlnm._FilterDatabase" localSheetId="${i}" hidden="1">'${xesc(nombres[i].replace(/'/g, "''"))}'!$A$1:$${colLetra(h.columnas.length - 1)}$${(h.filas || []).length + 1}</definedName>` : '').join('')}</definedNames></workbook>`],
      ['xl/_rels/workbook.xml.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${hojas.map((h, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${hojas.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`],
      ['xl/styles.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/><family val="2"/></font><font><b/><sz val="11"/><color rgb="FF5A0A22"/><name val="Calibri"/><family val="2"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFF6E7EC"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border><left/><right/><top/><bottom style="thin"><color rgb="FFAD103C"/></bottom><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="3"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1"/><xf numFmtId="4" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles><\/styleSheet>`],
      ...hojas.map((h, i) => [`xl/worksheets/sheet${i + 1}.xml`, hojaXml(h)]),
    ];
    return zip(archivos);
  }
  const TIPO = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
  const escribir = hojas => new Blob([escribirBytes(hojas)], {type: TIPO});
  function descargar(nombre, hojas) {
    const n = String(nombre || 'datos').replace(/[\\/:*?"<>|]+/g, '-').replace(/\.xlsx$/i, '') + '.xlsx';
    const a = document.createElement('a'); a.href = URL.createObjectURL(escribir(hojas)); a.download = n;
    document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    return n;
  }
  /* ---------- Lectura ---------- */
  const FECHAS = new Set([14, 15, 16, 17, 18, 19, 20, 21, 22, 27, 30, 36, 45, 46, 47, 50, 57]);
  function serialAFecha(n, es1904) {
    const ms = Math.round(((es1904 ? n + 1462 : n) - 25569) * 86400000), d = new Date(ms), p = x => String(x).padStart(2, '0');
    const f = `${d.getUTCFullYear()}-${p(d.getUTCMonth() + 1)}-${p(d.getUTCDate())}`, h = `${p(d.getUTCHours())}:${p(d.getUTCMinutes())}`;
    if (n < 1) return h;
    return n % 1 ? `${f} ${h}` : f;
  }
  async function leerXlsx(u8) {
    const z = await unzip(u8);
    const wb = await z.texto('xl/workbook.xml'); if (!wb) throw new Error('El archivo no tiene hojas de Excel.');
    const es1904 = /<workbookPr[^>]*date1904="(1|true)"/.test(wb);
    const rels = {}; ((await z.texto('xl/_rels/workbook.xml.rels')) || '').replace(/<Relationship\b([^>]*)\/?>/g, (m, a) => { const x = attrs(a); rels[x.Id] = x.Target; });
    const ss = []; ((await z.texto('xl/sharedStrings.xml')) || '').replace(/<si>([\s\S]*?)<\/si>/g, (m, si) => { ss.push(textoRico(si)); });
    const fechaXf = [];
    const st = (await z.texto('xl/styles.xml')) || '';
    const fmts = {}; st.replace(/<numFmt\b([^>]*)\/?>/g, (m, a) => { const x = attrs(a); fmts[x.numFmtId] = x.formatCode || ''; });
    const xfs = (st.match(/<cellXfs[^>]*>([\s\S]*?)<\/cellXfs>/) || [])[1] || '';
    xfs.replace(/<xf\b([^>]*)\/?>/g, (m, a) => { const id = +(attrs(a).numFmtId || 0), code = fmts[id]; fechaXf.push(FECHAS.has(id) || (!!code && /[dmyhs]/i.test(code.replace(/"[^"]*"|\[[^\]]*\]|\\./g, '')) && !/^general$/i.test(code))); });
    const hojas = [];
    for (const [, a] of wb.matchAll(/<sheet\b([^>]*)\/?>/g)) {
      const x = attrs(a), rid = Object.entries(x).find(([k]) => /(^|:)id$/.test(k) && k !== 'sheetId')?.[1];
      let t = rels[rid] || ''; t = t.startsWith('/') ? t.slice(1) : 'xl/' + t.replace(/^\.\//, '');
      const xml = await z.texto(t); if (xml == null) continue;
      hojas.push({nombre: x.name || 'Hoja', filas: filasDe(xml, ss, fechaXf, es1904)});
    }
    return hojas;
  }
  const textoRico = s => { s = s.replace(/<rPh\b[\s\S]*?<\/rPh>/g, ''); let o = ''; s.replace(/<t\b[^>]*>([\s\S]*?)<\/t>|<t\b[^>]*\/>/g, (m, t) => { o += xdec(t || ''); }); return o; };
  function filasDe(xml, ss, fechaXf, es1904) {
    const filas = []; let rAuto = 0;
    for (const [, ra, cuerpo] of xml.matchAll(/<row\b([^>]*?)(?:\/>|>([\s\S]*?)<\/row>)/g)) {
      const rn = attrs(ra).r ? +attrs(ra).r - 1 : rAuto; rAuto = rn + 1;
      const fila = []; let cAuto = 0;
      for (const [, ca, cc] of (cuerpo || '').matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
        const x = attrs(ca), ci = x.r ? colIndice(x.r.replace(/\d+/g, '')) : cAuto; cAuto = ci + 1;
        const v = ((cc || '').match(/<v>([\s\S]*?)<\/v>/) || [])[1];
        let val = null;
        if (x.t === 's') val = ss[+v] ?? '';
        else if (x.t === 'inlineStr') val = textoRico(((cc || '').match(/<is>([\s\S]*?)<\/is>/) || [])[1] || '');
        else if (x.t === 'str' || x.t === 'e') val = v == null ? '' : xdec(v);
        else if (x.t === 'b') val = v === '1';
        else if (v != null) { const n = Number(v); val = Number.isFinite(n) ? (fechaXf[+(x.s || 0)] ? serialAFecha(n, es1904) : n) : xdec(v); }
        if (val !== null) fila[ci] = val;
      }
      for (let i = 0; i < fila.length; i++) if (fila[i] === undefined) fila[i] = '';
      filas[rn] = fila;
    }
    for (let i = 0; i < filas.length; i++) if (!filas[i]) filas[i] = [];
    return filas;
  }
  function leerCsv(texto) {
    texto = texto.replace(/^﻿/, '');
    const primera = texto.split(/\r?\n/, 1)[0] || '', fuera = primera.replace(/"[^"]*"/g, '');
    const sep = [';', ',', '\t'].map(s => [s, fuera.split(s).length]).sort((a, b) => b[1] - a[1])[0][0];
    const filas = []; let fila = [], celda = '', q = false;
    for (let i = 0; i < texto.length; i++) {
      const ch = texto[i];
      if (q) { if (ch === '"') { if (texto[i + 1] === '"') { celda += '"'; i++; } else q = false; } else celda += ch; continue; }
      if (ch === '"' && celda === '') q = true;
      else if (ch === sep) { fila.push(celda); celda = ''; }
      else if (ch === '\n' || ch === '\r') { if (ch === '\r' && texto[i + 1] === '\n') i++; fila.push(celda); filas.push(fila); fila = []; celda = ''; }
      else celda += ch;
    }
    if (celda !== '' || fila.length) { fila.push(celda); filas.push(fila); }
    return [{nombre: 'CSV', filas}];
  }
  async function leerBytes(u8, nombre = '') {
    if (u8 instanceof ArrayBuffer) u8 = new Uint8Array(u8);
    if (u8[0] === 0x50 && u8[1] === 0x4B) return leerXlsx(u8);
    if (u8[0] === 0xD0 && u8[1] === 0xCF) throw new Error('Ese es un Excel antiguo (.xls). Ábrelo y guárdalo como .xlsx o .csv.');
    if (/\.xlsx$/i.test(nombre)) throw new Error('El archivo no es un Excel válido (.xlsx).');
    let t = new TextDecoder('utf-8').decode(u8);
    if (t.includes('�')) { try { t = new TextDecoder('windows-1252').decode(u8); } catch {} }
    return leerCsv(t);
  }
  async function leer(file) {
    if (!file) throw new Error('Elige un archivo.');
    if (file.size > 25 * 1024 * 1024) throw new Error('El archivo pesa más de 25 MB. Divídelo en partes.');
    return leerBytes(new Uint8Array(await file.arrayBuffer()), file.name || '');
  }
  return {descargar, escribir, escribirBytes, leer, leerBytes, leerCsv, neutralizar, colLetra, TIPO};
})();
window.AgoraExcel = AgoraExcel;

/* =====================================================================================
   Tablas dinámicas
   ===================================================================================== */
/* Módulos de la subcuenta donde las tablas se mejoran solas. */
const TABLA_MODS = ['inicio', 'ventas', 'facturacion', 'costos', 'catalogo', 'equipo', 'publicidad', 'tendencias', 'calidad', 'productos', 'tareas', 'convenios', 'conConvenio', 'registro', 'auditoria', 'usuarios', 'contactos', 'oportunidades', 'migracion'];
const TABLA_POR_PAGINA = 50;
const TABLA_ESTADO = {};   // búsqueda, orden y página por tabla: sobreviven a un repintado
const tablaGuardadas = k => { try { return JSON.parse(localStorage.getItem('agora.tabla.' + k) || '[]'); } catch { return []; } };
const tablaGuardar = (k, v) => { try { localStorage.setItem('agora.tabla.' + k, JSON.stringify(v)); } catch {} };
/** Texto legible de una celda: las líneas secundarias (<small>) quedan separadas con « · ». */
function tablaTexto(td) {
  if (!td) return '';
  if (td.dataset?.valor != null) return td.dataset.valor;
  const c = td.cloneNode(true);
  c.querySelectorAll('.sr-only, button, svg, [aria-hidden="true"]').forEach(x => x.remove());
  c.querySelectorAll('small, br').forEach(x => x.replaceWith(' · ' + (x.textContent || '')));
  return (c.textContent || '').replace(/\s+/g, ' ').replace(/^( · )+|( · )+$/g, '').replace(/( · )+/g, ' · ').trim();
}
/** Número dentro de un texto con formato venezolano o internacional ("1.234,56", "$ 30", "12 %"). */
function tablaNumero(s) {
  // 2.50.20 · «US$ 1.234,56», «+US$ 20» y «−US$ 20» (con el signo tipográfico) son montos.
  s = String(s ?? '').trim().replace(/[−–](?=\s*(?:US\$|\$|Bs|€)?\s*\d)/g, '-').replace(/US\$/gi, '$').replace(/^\+(?=\s*(?:\$|Bs|€))/, ''); if (!s || /[a-zñáéíóú]{2,}/i.test(s.replace(/\b(usd|ves|bs|eur)\b/gi, ''))) return null;
  if (/^\+|^0\d/.test(s)) return null; // teléfonos y códigos con cero delante se quedan como texto
  let t = s.replace(/[^\d.,\-]/g, ''); if (!/\d/.test(t)) return null;
  const c = t.lastIndexOf(','), p = t.lastIndexOf('.');
  if (c >= 0 && p >= 0) t = c > p ? t.replace(/\./g, '').replace(',', '.') : t.replace(/,/g, '');
  else if (c >= 0) t = (t.match(/,/g).length > 1) ? t.replace(/,/g, '') : t.replace(',', '.');
  else if (/^-?\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, '');
  const n = Number(t); return Number.isFinite(n) ? n : null;
}
const MESES_C = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
function tablaFecha(s) {
  s = String(s ?? '').trim().toLowerCase(); let m;
  if ((m = s.match(/^(\d{4})-(\d{2})-(\d{2})/))) return Date.UTC(+m[1], m[2] - 1, +m[3]);
  if ((m = s.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2,4})/))) return Date.UTC(m[3].length === 2 ? 2000 + +m[3] : +m[3], m[2] - 1, +m[1]);
  if ((m = s.match(/^(\d{1,2})\s+(?:de\s+)?([a-zé]{3})[a-zé]*\.?(?:\s+(?:de\s+)?(\d{4}))?/)) && MESES_C.includes(m[2])) return Date.UTC(m[3] ? +m[3] : new Date().getFullYear(), MESES_C.indexOf(m[2]), +m[1]);
  return null;
}
const tablaCabeceras = t => [...(t.tHead?.rows[t.tHead.rows.length - 1]?.cells || [])];
/* 2.1.19: el título incluye el texto del botón de orden (antes quedaba vacío y el menú «Columnas» salía sin columnas). */
const tablaTitulo = th => { if (!th) return ''; const c = th.cloneNode(true); c.querySelectorAll('.te-thm, .sr-only, svg, [aria-hidden="true"]').forEach(x => x.remove()); return (c.textContent || '').replace(/[↑↓]/g, '').replace(/\s+/g, ' ').trim(); };
const tablaFilas = t => [...(t.tBodies[0]?.rows || [])].filter(r => !r.querySelector('td.empty') && !(r.cells.length === 1 && r.cells[0].colSpan > 1));

const AgoraTabla = {
  /** ¿Merece la barra? Tablas con encabezado y al menos 3 filas de datos, fuera de formularios. */
  candidata(t) {
    if (!t || t.dataset.xt || t.closest('[data-sin-mejorar], form, .modal, .scrim, .xt-skip') || t.classList.contains('heat') || t.classList.contains('matriz')) return false;
    if (!t.tHead || t.tHead.rows.length !== 1 || tablaCabeceras(t).length < 2) return false;
    return tablaFilas(t).length >= 3 || t.dataset.mejorar != null || !!window.TablaEd?.siempre?.(t, typeof R !== 'undefined' ? R.mod : '');
  },
  mejorar(t, {nombre = '', modulo = ''} = {}) {
    if (!t || t.dataset.xt) return null;
    t.dataset.xt = '1';
    /* 2.1.19: columnas editables y filas a mano (04m). Transforma la tabla antes de leerla. */
    let ed = null; try { ed = window.TablaEd?.preparar?.(t, {nombre, modulo}) || null; } catch (e) { console.warn('[tabla editable]', e); }
    const ths = tablaCabeceras(t), titulos = ths.map(tablaTitulo);
    const tw = t.closest('.tw') || t.parentElement;
    const externo = !!t.querySelector('thead [data-sort]') || !!tw?.nextElementSibling?.classList?.contains('pager');
    const sinBuscar = externo || !!t.closest('[data-filtros-propios]'); // 2.9.5: la vista ya filtra arriba
    const clave = (modulo || 'x') + '.' + (nombre || titulos.slice(0, 3).join('|')).slice(0, 80);
    const id = 'xt' + Math.random().toString(36).slice(2, 8); t.dataset.xtId = id; t.classList.add('xt-t');
    const st = TABLA_ESTADO[clave] ||= {q: '', col: -1, dir: 1, p: 0};
    let ocultas = ed ? ed.ocultas() : tablaGuardadas(clave).filter(x => titulos.includes(x));
    const acciones = i => !titulos[i] || /^acciones?$/i.test(titulos[i]);
    const estilo = document.createElement('style');
    const aplicarCols = () => { estilo.textContent = titulos.map((x, i) => ocultas.includes(x) ? `table[data-xt-id="${id}"] tr > :nth-child(${i + 1}){display:none}` : '').join(''); };
    aplicarCols();
    const bar = document.createElement('div'); bar.className = 'xt-bar' + (externo ? ' is-externo' : ''); bar.setAttribute('role', 'toolbar'); bar.setAttribute('aria-label', 'Herramientas de la tabla' + (nombre ? ' ' + nombre : ''));
    bar.innerHTML = `${sinBuscar ? '' : `<label class="xt-q"><span class="sr-only">Buscar en la tabla</span>${icon('search')}<input type="search" placeholder="Buscar en la tabla" autocomplete="off" value="${esc(st.q)}"></label>`}
      <span class="xt-n" role="status" aria-live="polite"></span>
      <span class="xt-acts">${ed?.manual?.() && ed.tipo === 'tabla' ? `<button type="button" class="btn btn-sm btn-cta xt-man" title="Agregar una fila con el formulario de estas columnas">${icon('plus')}<span>Agregar manual</span></button>` : ''}<button type="button" class="btn btn-sm xt-cols" aria-haspopup="true" aria-expanded="false" title="${ed?.puedeEditar?.() ? 'Cambiar, agregar o quitar columnas' : 'Elegir columnas'}">${icon('sidebar')}<span>Columnas</span></button><button type="button" class="btn btn-sm xt-xls" ${ed?.puedeEditar?.() ? 'aria-haspopup="true" aria-expanded="false"' : ''} title="${ed?.puedeEditar?.() ? 'Descargar, plantilla o carga masiva' : 'Descargar en Excel lo que ves'}">${icon('download')}<span>Descargar</span>${ed?.puedeEditar?.() ? icon('chev') : ''}</button></span>`;
    tw.before(bar); bar.append(estilo);
    let pager = null;
    if (!externo) { pager = document.createElement('div'); pager.className = 'xt-pager'; tw.after(pager); }
    const filas0 = tablaFilas(t);
    filas0.forEach((r, i) => { r.dataset.xtI = i; });
    const tipoCol = i => {
      const vals = filas0.map(r => tablaTexto(r.cells[i])).filter(Boolean).slice(0, 40); if (!vals.length) return 'texto';
      if (vals.filter(v => tablaFecha(v) != null).length >= vals.length * .8) return 'fecha';
      if (vals.filter(v => tablaNumero(v) != null).length >= vals.length * .8) return 'numero';
      return 'texto';
    };
    const tipos = titulos.map((_, i) => tipoCol(i));
    const visibles = () => {
      const q = norm(st.q || '');
      let rs = tablaFilas(t);
      if (!externo) {
        rs.sort((a, b) => a.dataset.xtI - b.dataset.xtI);
        if (st.col >= 0) {
          const i = st.col, k = r => { const s = r.cells[i]?.dataset?.orden ?? tablaTexto(r.cells[i]); return tipos[i] === 'numero' ? tablaNumero(s) : tipos[i] === 'fecha' ? tablaFecha(s) : s; };
          rs.sort((a, b) => { const x = k(a), y = k(b); if (x == null || x === '') return 1; if (y == null || y === '') return -1; return (typeof x === 'number' ? x - y : String(x).localeCompare(String(y), 'es', {numeric: true, sensitivity: 'base'})) * st.dir; });
        }
      }
      return {todas: rs, filtradas: q ? rs.filter(r => norm(r.textContent || '').includes(q)) : rs};
    };
    const pintar = () => {
      const {todas, filtradas} = visibles(), n = bar.querySelector('.xt-n');
      if (!externo) {
        const body = t.tBodies[0], pags = Math.max(1, Math.ceil(filtradas.length / TABLA_POR_PAGINA)); st.p = Math.min(st.p, pags - 1);
        const ini = st.p * TABLA_POR_PAGINA, set = new Set(filtradas.slice(ini, ini + TABLA_POR_PAGINA));
        for (const r of todas) { body.append(r); r.hidden = !set.has(r); }
        let vacio = body.querySelector('.xt-vacio');
        if (!filtradas.length && todas.length) { if (!vacio) { vacio = document.createElement('tr'); vacio.className = 'xt-vacio'; vacio.innerHTML = `<td colspan="${ths.length}" class="empty"><b>Nada coincide con «${esc(st.q)}»</b>Prueba con otra palabra.</td>`; body.append(vacio); } else vacio.querySelector('b').textContent = `Nada coincide con «${st.q}»`; }
        else vacio?.remove();
        pager.hidden = filtradas.length <= TABLA_POR_PAGINA;
        pager.innerHTML = pager.hidden ? '' : `<span>${int(ini + 1)}–${int(Math.min(filtradas.length, ini + TABLA_POR_PAGINA))} de ${int(filtradas.length)}</span><div><button type="button" class="btn btn-sm" data-xp="-1" ${st.p ? '' : 'disabled'}>Anterior</button><button type="button" class="btn btn-sm" data-xp="1" ${st.p >= pags - 1 ? 'disabled' : ''}>Siguiente</button></div>`;
        ths.forEach((th, i) => { if (acciones(i)) return; th.setAttribute('aria-sort', st.col === i ? (st.dir > 0 ? 'ascending' : 'descending') : 'none'); th.classList.toggle('xt-on', st.col === i); });
      }
      n.textContent = st.q && filtradas.length !== todas.length ? `${int(filtradas.length)} de ${int(todas.length)} filas` : `${int(todas.length)} ${todas.length === 1 ? 'fila' : 'filas'}`;
      bar.querySelector('.xt-cols').classList.toggle('is-on', ocultas.length > 0);
      tw.classList.toggle('xt-alta', filtradas.length > 14);
    };
    if (!externo) {
      ths.forEach((th, i) => {
        if (acciones(i)) return;
        th.classList.add('xt-th'); th.tabIndex = 0; th.title = 'Ordenar por ' + titulos[i];
        const ord = () => { st.dir = st.col === i ? -st.dir : (tipos[i] === 'texto' ? 1 : -1); st.col = i; st.p = 0; pintar(); };
        th.addEventListener('click', ord); th.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); ord(); } });
      });
      const q = bar.querySelector('.xt-q input'); let tq = 0;
      q?.addEventListener('input', () => { clearTimeout(tq); tq = setTimeout(() => { st.q = q.value; st.p = 0; pintar(); }, 120); });
      pager.addEventListener('click', e => { const b = e.target.closest('[data-xp]'); if (!b) return; st.p += +b.dataset.xp; pintar(); bar.scrollIntoView({block: 'nearest', behavior: reduced() ? 'auto' : 'smooth'}); });
    }
    /* 2.1.19: menú de cada columna (⋮), filas a mano y celdas de columnas propias. */
    if (ed) {
      ths.forEach((th, i) => {
        if (acciones(i) || th.querySelector('.te-thm')) return;
        const mb = document.createElement('button'); mb.type = 'button'; mb.className = 'te-thm'; mb.setAttribute('aria-haspopup', 'true'); mb.setAttribute('aria-expanded', 'false');
        mb.setAttribute('aria-label', 'Opciones de la columna ' + titulos[i]); mb.title = 'Opciones de la columna'; mb.innerHTML = '<span aria-hidden="true">⋮</span>';
        th.append(mb);
        mb.addEventListener('click', e => { e.stopPropagation(); e.preventDefault(); teMenuColumna(ed, th, mb, {ordenar: externo ? null : dir => { st.col = i; st.dir = dir; st.p = 0; pintar(); }}); });
        mb.addEventListener('keydown', e => e.stopPropagation());
      });
      const abrir = e => {
        const td = e.target.closest('td[data-te-celda]'); if (td && ed.tipo === 'tabla') { e.stopPropagation(); teEditarCelda(ed, td); return; }
        const tr = e.target.closest('tr.te-manual'); if (!tr || e.target.closest('a, button')) return;
        e.stopPropagation(); const f = (ed.manuales || []).find(m => m.id === tr.dataset.teFila); if (f) teAgregarManual(ed, f);
      };
      t.tBodies[0]?.addEventListener('click', abrir);
      t.tBodies[0]?.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches?.('tr.te-manual')) abrir(e); });
      bar.querySelector('.xt-man')?.addEventListener('click', () => teAgregarManual(ed));
    }
    bar.querySelector('.xt-cols').addEventListener('click', e => {
      const b = e.currentTarget;
      if (ed?.puedeEditar?.()) { teEditorColumnas(ed); return; }
      const pop = openPop(b, `<p class="xt-pop-h">Columnas visibles</p><div class="xt-pop-l">${titulos.map((x, i) => acciones(i) ? '' : `<label><input type="checkbox" value="${esc(x)}" ${ocultas.includes(x) ? '' : 'checked'}> ${esc(x)}</label>`).join('')}</div><button type="button" class="btn btn-sm" data-xt-todas>Mostrar todas</button>`, 'xt-pop', {align: 'right'});
      if (!pop) return;
      const sync = () => { ocultas = [...pop.querySelectorAll('input')].filter(x => !x.checked).map(x => x.value); if (ocultas.length >= titulos.filter((_, i) => !acciones(i)).length) { ocultas = ocultas.slice(1); pop.querySelector('input').checked = true; } tablaGuardar(clave, ocultas); aplicarCols(); pintar(); };
      pop.addEventListener('change', sync);
      pop.querySelector('[data-xt-todas]').onclick = () => { pop.querySelectorAll('input').forEach(x => { x.checked = true; }); sync(); };
    });
    const descargarVista = () => {
      if (typeof TB !== 'undefined' && String(R.view).startsWith('tc_') && TB.api?.puedeExportar && !TB.api.puedeExportar()) return toast('Tu rol no puede descargar datos.');
      let ext = typeof TB !== 'undefined' && externo ? TB.api?.filas?.(R.view) : null;
      /* 2.1.19: con columnas editadas, el Excel sale con los nombres, el orden y las filas de la tabla. Si la tabla
         está completa en pantalla (sin páginas del reporte), se toma tal como se ve, con sus columnas propias. */
      if (ext && ed) { if (ed.tipo === 'tabla' && !tw?.nextElementSibling?.classList?.contains('pager')) ext = null; else ext = teMapearExterno(ed, ext); }
      const nom = `${(MODS[modulo]?.name || modulo || 'tabla')}${nombre && nombre !== MODS[modulo]?.name ? ' - ' + nombre : ''}`.toLowerCase().replace(/\s+/g, '-');
      let hoja;
      if (ext) hoja = {nombre: nombre || MODS[modulo]?.name, columnas: ext.columnas.filter(c => !ocultas.includes(c.titulo)), filas: ext.filas};
      else {
        const cols = titulos.map((x, i) => ({clave: 'c' + i, titulo: x, i})).filter(c => !acciones(c.i) && !ocultas.includes(c.titulo));
        const rs = visibles().filtradas;
        const filas = rs.map(r => Object.fromEntries(cols.map(c => { const s = tablaTexto(r.cells[c.i]); return [c.clave, tipos[c.i] === 'numero' && tablaNumero(s) != null ? tablaNumero(s) : s]; })));
        hoja = {nombre: nombre || MODS[modulo]?.name || 'Tabla', columnas: cols, filas};
      }
      const n = AgoraExcel.descargar(nom + '-' + new Date().toISOString().slice(0, 10), [hoja]);
      toast(`Descargaste ${int(hoja.filas.length)} ${hoja.filas.length === 1 ? 'fila' : 'filas'} en ${n}`);
      try { agoraApi('workspace/auditoria', {method: 'POST', body: {accion: 'descargo.excel', detalle: `${MODS[modulo]?.name || modulo} · ${hoja.filas.length} filas`}}).catch(() => {}); } catch {}
    };
    bar._descargar = window.AgoraXtExcel?.[t.dataset.xtExcel] || descargarVista; bar._ed = ed;
    bar.querySelector('.xt-xls').addEventListener('click', e => { if (ed?.puedeEditar?.()) teMenuExcel(ed, e.currentTarget, bar._descargar); else bar._descargar(); });
    pintar();
    return {bar, pintar};
  },
  /** Mejora las tablas candidatas dentro de un contenedor (idempotente). */
  revisar(root) {
    if (!root?.querySelectorAll || typeof R === 'undefined' || !TABLA_MODS.includes(R.mod)) return;
    root.querySelectorAll('table:not([data-xt])').forEach(t => {
      if (!AgoraTabla.candidata(t) || t.closest('[data-wg]')) return; // 2.16.0: las tablas de los widgets son propias
      const sec = t.closest('.panel, section, .pf-sec');
      const nombre = t.dataset.nombre || tablaTexto(sec?.querySelector('h2, h3, .t-panel, .panel-h')) || MODS[R.mod]?.name || '';
      try { AgoraTabla.mejorar(t, {nombre: nombre.slice(0, 60), modulo: R.mod}); } catch (e) { console.warn('[tabla]', e); }
    });
    for (const fn of AgoraTabla.ganchos) try { fn(root); } catch (e) { console.warn('[tabla]', e); }
  },
  ganchos: [],
  alPintar(fn) { AgoraTabla.ganchos.push(fn); },
};
window.AgoraTabla = AgoraTabla;
/* El contenido principal cambia (pintado, región del tablero, módulos ARP): se revisa en el siguiente cuadro. */
(function tablaVigilar() {
  if (typeof MutationObserver === 'undefined' || typeof document === 'undefined' || !document.getElementById) return;
  let pend = 0;
  const arrancar = () => {
    const app = document.getElementById('app'); if (!app) return false;
    new MutationObserver(() => { if (pend) return; pend = requestAnimationFrame(() => { pend = 0; AgoraTabla.revisar(app); }); }).observe(app, {childList: true, subtree: true});
    return true;
  };
  if (!arrancar()) document.addEventListener?.('DOMContentLoaded', arrancar, {once: true});
})();
/* =====================================================================================
   2.1.17 · Migración de datos con Excel (equipo datos)
   -------------------------------------------------------------------------------------
   - camposDe(modulo) -> Promise<campos>: campos personalizables de un módulo (con caché por
     subcuenta). El formulario de venta ganada lo usa con camposDe('ventas').
   - Módulo «Migración de datos» (/migracion, solo administración): Campos (ordenar, renombrar,
     mostrar, obligatorio, campos propios), Descargar (plantilla y datos actuales) y Cargar
     (subir .xlsx/.csv, relacionar columnas, revisar, simular e importar por lotes de 500).
   - Botón «Excel» en el encabezado de Contactos, Oportunidades, Productos, Ventas, Tareas y Usuarios.
   ===================================================================================== */
const MIG_LOTE = 500;
const MIG_DE_MOD = {contactos: 'contactos', oportunidades: 'oportunidades', productos: 'productos', ventas: 'ventas', tareas: 'tareas', usuarios: 'usuarios'};
const MIG_TIPOS = {texto: 'Texto', numero: 'Número', fecha: 'Fecha', correo: 'Correo', telefono: 'Teléfono', lista: 'Lista de opciones', si_no: 'Sí o no'};
let MIG = {mod: 'contactos', tab: 'campos', modulos: null, info: {}, edit: null, sucio: false, carga: null};
let CAMPOS_CACHE = {}, CAMPOS_P = {};
window.addEventListener?.('agora:account-changing', () => { CAMPOS_CACHE = {}; CAMPOS_P = {}; MIG = {...MIG, modulos: null, info: {}, edit: null, sucio: false, carga: null}; });

/** Campos de un módulo (todos, ordenados; filtra c.visible para mostrar). */
function camposDe(modulo, force) {
  if (CAMPOS_CACHE[modulo] && !force) return Promise.resolve(CAMPOS_CACHE[modulo].campos);
  CAMPOS_P[modulo] ??= agoraApi('workspace/campos?modulo=' + encodeURIComponent(modulo)).then(d => { CAMPOS_CACHE[modulo] = d; MIG.info[modulo] = d; return d.campos || []; }).finally(() => { delete CAMPOS_P[modulo]; });
  return CAMPOS_P[modulo];
}
window.camposDe = camposDe;

/* ---------- Validación en el navegador (la misma regla del servidor; el servidor manda) ---------- */
const migNorm = s => String(s ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '');
function migNumero(v) {
  if (typeof v === 'number') return Number.isFinite(v) ? v : null;
  let s = String(v ?? '').replace(/[\s $€]|bs\.?|usd|ves|eur/gi, '');
  if (!s || !/^-?[0-9.,]+$/.test(s)) return null;
  const c = s.lastIndexOf(','), p = s.lastIndexOf('.');
  if (c >= 0 && p >= 0) s = c > p ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '');
  else if (c >= 0) s = (s.match(/,/g).length > 1) ? s.replace(/,/g, '') : s.replace(',', '.');
  else if (/^-?[1-9]\d{0,2}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, ''); // 2.9.6: «0.750» es 0,75
  const n = Number(s); return Number.isFinite(n) ? n : null;
}
function migFecha(v) {
  const p = x => String(x).padStart(2, '0');
  if (typeof v === 'number' || /^\d{4,5}(\.\d+)?$/.test(String(v).trim())) { const n = Number(v); if (n < 10000 || n > 2958465) return null; /* 2.9.6: «2026» no es una fecha */ const d = new Date(Math.round((n - 25569) * 86400000)); return `${d.getUTCFullYear()}-${p(d.getUTCMonth() + 1)}-${p(d.getUTCDate())}`; }
  const s = String(v).trim(); let m, y, mo, d;
  if ((m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})(?:[T ][0-9:.]+Z?)?$/))) [y, mo, d] = [+m[1], +m[2], +m[3]];
  else if ((m = s.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2}|\d{4})$/))) { [d, mo, y] = [+m[1], +m[2], +m[3]]; if (y < 100) y += 2000; }
  else return null;
  const f = new Date(Date.UTC(y, mo - 1, d));
  return f.getUTCFullYear() === y && f.getUTCMonth() === mo - 1 && f.getUTCDate() === d ? `${y}-${p(mo)}-${p(d)}` : null;
}
/** [valor, error] de una celda según el tipo del campo. Vacío = [null, null] salvo que sea obligatorio. */
function migCelda(c, v) {
  if (typeof v === 'string') { v = v.trim(); if (/^'[=+\-@]/.test(v)) v = v.slice(1); }
  if (v == null || v === '') return [null, c.requerido ? 'Es obligatorio.' : null];
  switch (c.tipo) {
    case 'numero': { const n = migNumero(v); return n == null ? [null, 'Debe ser un número.'] : Math.abs(n) > 1e12 ? [null, 'Número fuera de rango.'] : [n, null]; }
    case 'fecha': { const f = migFecha(v); return f ? [f, null] : [null, 'Fecha inválida. Usa 2026-11-13 o 13/11/2026.']; }
    case 'correo': { const s = String(v).toLowerCase(); return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s) && s.length <= 254 ? [s, null] : [null, 'Correo inválido.']; }
    case 'telefono': { const s = String(v); return /^\+?[0-9 ().-]{4,40}$/.test(s) && (s.match(/\d/g) || []).length >= 4 ? [s, null] : [null, 'Teléfono inválido.']; }
    case 'si_no': { if (typeof v === 'boolean') return [v, null]; const n = migNorm(v); if (['si', 's', 'x', '1', 'true', 'verdadero', 'activo', 'yes'].includes(n)) return [true, null]; if (['no', 'n', '0', 'false', 'falso', 'inactivo'].includes(n)) return [false, null]; return [null, 'Escribe Sí o No.']; }
    case 'lista': { const o = (c.opciones || []).find(x => migNorm(x) === migNorm(v)); return o ? [o, null] : [null, `Elige una de estas opciones: ${(c.opciones || []).slice(0, 8).join(', ')}.`]; }
    default: return String(v).length > 2000 ? [null, 'Texto demasiado largo (máximo 2.000 caracteres).'] : [String(v), null];
  }
}
window.AgoraMigracion = {celda: migCelda, numero: migNumero, fecha: migFecha, norm: migNorm, LOTE: MIG_LOTE};
