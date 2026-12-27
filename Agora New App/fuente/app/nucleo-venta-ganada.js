/* © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt. */
"use strict";
/* Ágora · núcleo · venta ganada: detección del cierre, formulario de venta y vista de documentos. Fuente de public_html/assets/agora-app.js: se edita aquí y luego python3 tools/unir-app.py. */

/* =====================================================================================
   2.1.17 · 04j-venta-ganada · La venta ganada alimenta todo el ecosistema
   -------------------------------------------------------------------------------------
   1. Detección: Oportunidades, la ficha y la Bandeja (agora-modulos.js, que NO se toca)
      marcan "ganada" con POST workspace/opportunity/(new|edit|status) y {status:'won'}.
      Una capa sobre window.fetch ve esa respuesta y, justo después de que se confirma,
      abre el formulario "Venta ganada". (El #won-banner del HTML es otra cosa: el aviso del
      bundle para ganadas SIN monto; no se toca.)
   2. Formulario en 4 pasos (Cliente · Producto y cobro · Detalles · Resumen) con validación
      en vivo. Guarda con POST workspace/ventas: el servidor crea la venta, actualiza la
      oportunidad y el contacto, crea las tareas, descuenta la existencia y audita, todo en
      una transacción.
      Si la persona cierra sin guardar, la oportunidad SIGUE ganada (ya lo confirmó) y queda
      como "venta por completar" (POST workspace/ventas/pendiente): tarea de recordatorio,
      chip en Oportunidades → Ganadas, aviso flotante y lista en Ventas registradas.
   3. Ventas → pestaña "Ventas registradas" (el reporte mensual importado sigue igual en su pestaña).
   4. Ficha del contacto, Ganadas, Tareas, tablero del Inicio y Facturación leen las ventas.
   Evento para otros equipos (KPI): window 'agora:venta-ganada' con detail = registro venta.
   API pública: window.agoraVentaGanada(oportunidadId) abre el formulario a mano.
   ===================================================================================== */
/** 2.38.6 · Contador de pasos (pedido del usuario): «Paso 2 de 5 · Faltan 3: …». */
const VG_NOMBRES = ['elegir la oportunidad', 'cliente', 'producto y cobro', 'detalles', 'resumen'];
function vgCuenta(actual, total) {
  const nombres = ESPACIO?.formatoVenta === 'streamingnet' ? ['elegir la oportunidad', ...SN_PASOS.map(x => x[1].toLowerCase())] : VG_NOMBRES; // 2.49.15
  const resto = nombres.slice(nombres.length - (total - actual)), faltan = total - actual;
  const lista = resto.length > 1 ? resto.slice(0, -1).join(', ') + ' y ' + resto.at(-1) : resto[0] || '';
  return `<div class="vg-cuenta-b" aria-hidden="true">${Array.from({length: total}, (_, i) => `<span class="${i < actual ? 'on' : ''}"></span>`).join('')}</div>
    <p><b>Paso ${actual} de ${total}</b> · ${faltan ? `${faltan === 1 ? 'Falta 1' : `Faltan ${faltan}`}: ${esc(lista)}.` : 'Último paso.'}</p>`;
}
const VG = {datos: null, mes: '', carga: null, t: 0, filtro: {estado: '', q: ''}, abiertas: new Set(), borrador: {}, avisoOculto: false, obs: null, raf: 0, contacto: {}};
const VG_ESTADO = {al_dia: ['Al día', 'sc-ok'], vencida: ['Cobro vencido', 'sc-warn'], pagada: ['Pagada', 'sc-info']};
const VG_COBRO = {recurrente: ['Recurrente', 'sc-ok', 'Se cobra cada cierto tiempo.'], unico: ['Pago único', 'sc-info', 'Un solo pago, o repartido en cuotas.'], venta: ['Venta única', 'sc-warn', 'Se vende y se cobra en el momento.']};
const VG_FREC = [['semanal', 'Semanal'], ['quincenal', 'Quincenal'], ['mensual', 'Mensual'], ['trimestral', 'Trimestral'], ['semestral', 'Semestral'], ['anual', 'Anual']];
const VG_FREC_CADA = {semanal: 'semana', quincenal: 'quincena', mensual: 'mes', trimestral: 'trimestre', semestral: 'semestre', anual: 'año'};
const VG_SIMBOLO = {USD: 'US$', EUR: '€', VES: 'Bs.'};
const vgMonto = (v, m = 'USD') => `${VG_SIMBOLO[m] || m} ${NF.format(Number(v) || 0)}`;
const vgPorMoneda = o => { const p = Object.entries(o || {}).filter(([, v]) => v > 0); return p.length ? p.map(([m, v]) => vgMonto(v, m)).join(' + ') : vgMonto(0, ESPACIO?.moneda || 'USD'); };
const vgFecha = ymd => { if (!ymd) return '—'; const [y, m, d] = String(ymd).slice(0, 10).split('-'); return `${d}/${m}/${y}`; };
const vgHoy = () => { const h = new Date(); return `${h.getFullYear()}-${String(h.getMonth() + 1).padStart(2, '0')}-${String(h.getDate()).padStart(2, '0')}`; };
const vgPuede = () => !['USUARIO', 'CONSULTA', 'VISOR'].includes((AGORA_ME && AGORA_ME.rol) || (ME && ME.rol) || 'CONSULTA');
function vgInvalidar() {
  VG.datos = null; VG.carga = null; VG.t = 0; VG.contacto = {};
  if (typeof DATOS !== 'undefined' && DATOS) DATOS.tareas = null;
  if (typeof CATALOGO !== 'undefined') CATALOGO = null;
  if (typeof TABLERO_DATOS !== 'undefined') TABLERO_DATOS = null;
}
window.addEventListener?.('agora:account-changing', () => { vgInvalidar(); VG.abiertas.clear(); VG.borrador = {}; VG.avisoOculto = false; document.getElementById?.('vg-aviso')?.remove(); });
if (typeof ORIGEN === 'object' && ORIGEN) ORIGEN.venta = 'Venta ganada';

/** Lista del mes (PERIODO) + resumen + cobros próximos + pendientes. Caché de 30 s. */
function vgCargar(force) {
  const mes = periodoVisible();
  if (!force && VG.datos && VG.mes === mes && Date.now() - VG.t < 30000) return Promise.resolve(VG.datos);
  if (VG.carga && VG.mes === mes) return VG.carga;
  if (VG.mes !== mes) VG.datos = null;
  VG.mes = mes;
  const carga = agoraApi('workspace/ventas?mes=' + encodeURIComponent(mes)).then(d => {
    if (VG.carga === carga) { VG.datos = d; VG.t = Date.now(); }
    return d;
  }).finally(() => { if (VG.carga === carga) VG.carga = null; });
  VG.carga = carga;
  return carga;
}

/* ---------- 1. Detección del "ganado" (capa sobre fetch, sin tocar el bundle) ---------- */
function vgInterceptar() {
  if (typeof window === 'undefined' || typeof window.fetch !== 'function' || window.fetch.__vg) return;
  const previo = window.fetch;
  const envuelto = function (input, init) {
    input = dashAsesorUrl(input, init); // 2.37.0 · filtro por ejecutivo del Dashboard
    const p = previo.call(this, input, init);
    try {
      const url = typeof input === 'string' ? input : (input && input.url) || '';
      const metodo = String((init && init.method) || (input && input.method) || 'GET').toUpperCase();
      if (metodo === 'POST' && /workspace\/opportunity\/(new|edit|status)(\?|$)/.test(url) && init && typeof init.body === 'string') {
        let body = null; try { body = JSON.parse(init.body); } catch { body = null; }
        if (body && body.status === 'won') p.then(res => { if (res && res.ok) vgGanada(url, res.clone()); }).catch(() => {});
      }
    } catch { /* la capa nunca rompe una petición */ }
    return p;
  };
  envuelto.__vg = true;
  window.fetch = envuelto;
}
async function vgGanada(url, res) {
  let d = {}; try { d = await res.json(); } catch { d = {}; }
  const op = d.opportunity || null;
  // 2.12.13: al crear una oportunidad la cuenta responde {state, id}; antes se perdía el id y no se abría el formulario de venta.
  const id = op?.id || (typeof d.id === 'string' ? d.id : '') || new URL(url, location.href).searchParams.get('opportunityId');
  if (!id || op?.ventaId || VG.abiertas.has(id) || !vgPuede()) return;
  VG.abiertas.add(id);
  window.dispatchEvent?.(new CustomEvent('agora:oportunidad-ganada', {detail: {id, oportunidad: op}}));
  vgInvalidar();
  // El diálogo del bundle se cierra solo al confirmar; damos un respiro para no taparlo.
  setTimeout(() => vgAbrir(id, {nueva: true}), 380);
}
window.agoraVentaGanada = (oportunidadId, opts = {}) => vgAbrir(oportunidadId, {nueva: true, ...opts});
/* 2.12.13 · «¿Venta ganada?» igual desde la Bandeja y desde la ficha del contacto (pedido del usuario): solo se elige la
   oportunidad; al marcarla ganada se abre el formulario de venta de Ventas (cliente, producto y cobro, detalles, resumen), que
   guarda el monto en la oportunidad, la venta, las tareas y los cobros. Así no se escribe el valor dos veces. */
window.agoraGanar = async function ({connection, conversationId, contactId, nombre = '', alTerminar} = {}) {
  const q = s => encodeURIComponent(s || '');
  const s = openModal(modalHead('¿Venta ganada?', 'Elige la oportunidad que se ganó. Enseguida se abre el formulario de venta, el mismo de Ventas.') + `<div class="vg-cuenta">${vgCuenta(1, vgPasosDe(ESPACIO?.formatoVenta).length + 1)}</div><div class="vgw"><p class="dialog-copy">Cargando las oportunidades de este contacto…</p></div>`, {cls: 'modal vgw-modal'}); // 2.38.6: más alta y con contador
  const caja = s.querySelector('.vgw');
  let found, pipes;
  try {
    [found, pipes] = await Promise.all([
      agoraApi(`workspace/opportunities?connectionId=${q(connection)}&${conversationId ? 'conversationId=' + q(conversationId) : 'contactId=' + q(contactId)}&paraGanar=1`),
      agoraApi(`workspace/pipelines?connectionId=${q(connection)}`)]);
  } catch (e) { caja.innerHTML = `<p class="fld-err" role="alert">${esc(e.message)}</p><div class="form-ft"><button class="btn" type="button" data-close>Cerrar</button></div>`; return; }
  const lista = x => Array.isArray(x) ? x : (x?.items || []);
  const abiertas = lista(found.items).filter(o => !['won', 'lost', 'abandoned'].includes(o.status));
  const embudos = lista(pipes.pipelines);
  const elegida = found.active && abiertas.some(o => o.id === found.active.id) ? found.active.id : abiertas[0]?.id || 'new';
  caja.innerHTML = `<form class="bx-form vgw-form" novalidate>
    <label class="fld"><span>Oportunidad</span><select name="op">${abiertas.map(o => `<option value="${esc(o.id)}" ${o.id === elegida ? 'selected' : ''}>${esc(o.name || 'Oportunidad sin nombre')}${o.stageName ? ' · ' + esc(o.stageName) : ''}</option>`).join('')}<option value="new" ${elegida === 'new' ? 'selected' : ''}>+ Nueva venta</option></select></label>
    <div class="vgw-nueva" ${elegida === 'new' ? '' : 'hidden'}><label class="fld"><span>Nombre</span><input name="nombre" maxlength="190" value="${esc('Venta · ' + nombre)}"></label>
      ${embudos.length > 1 ? `<label class="fld"><span>Embudo</span><select name="embudo">${embudos.map(p => `<option value="${esc(p.id)}">${esc(p.name)}</option>`).join('')}</select></label>` : ''}</div>
    <p class="fld-err" role="alert"></p>
    <div data-vgw-recuperar hidden><button type="button" class="btn btn-sm btn-tint">Usar oportunidad existente</button></div>
    <div class="form-ft"><button class="btn" type="button" data-close>Cancelar</button><button class="btn btn-cta" type="submit">Continuar con la venta</button></div></form>`;
  const form = caja.querySelector('form'), err = form.querySelector('.fld-err');
  const recuperar = form.querySelector('[data-vgw-recuperar]'), usar = recuperar.querySelector('button');
  const limpiarError = () => { err.textContent = ''; recuperar.hidden = true; };
  form.op.onchange = () => { form.querySelector('.vgw-nueva').hidden = form.op.value !== 'new'; limpiarError(); };
  form.embudo?.addEventListener('change', limpiarError);
  usar.onclick = () => { form.op.value = usar.dataset.op; form.op.onchange(); form.op.focus(); };
  form.onsubmit = async e => {
    e.preventDefault();
    const op = form.op.value, previo = abiertas.find(o => o.id === op), valor = previo && Number(previo.monetaryValue) > 0 ? Number(previo.monetaryValue) : 0;
    if (op === 'new' && !embudos.length) { err.textContent = 'Esta cuenta no tiene embudos donde guardar la venta.'; return; }
    const cuerpo = op === 'new' ? {name: form.nombre.value.trim() || 'Venta · ' + nombre, pipelineId: form.embudo?.value || embudos[0].id, status: 'won', monetaryValue: valor}
      : {status: 'won', monetaryValue: valor};
    const ruta = op === 'new' ? `workspace/opportunity/new?connectionId=${q(connection)}&contactId=${q(contactId)}` : `workspace/opportunity/edit?connectionId=${q(connection)}&opportunityId=${q(op)}`;
    const boton = form.querySelector('[type=submit]'); busy(boton, true, 'Guardando…'); limpiarError();
    try {
      const r = await agoraApi(ruta, {method: 'POST', body: {...cuerpo, requestId: (crypto.randomUUID?.() || String(Date.now())).replace(/-/g, '')}});
      VG.desdeGanar = Date.now(); // 2.38.6: el formulario de venta sigue la cuenta (paso 2 de 5)
      closeModal();
      window.dispatchEvent(new Event('agora:opportunity-edited'));
      if (!vgPuede() || r?.opportunity?.ventaId) toast('Oportunidad marcada como ganada.');
      try { alTerminar?.(); } catch { /* la pantalla se refresca sola */ }
    } catch (x) {
      busy(boton, false); err.textContent = x.message;
      if (op === 'new' && form.op.value === 'new' && x.code === 'opportunity_duplicate' && (form.embudo?.value || embudos[0].id) === cuerpo.pipelineId) {
        const candidatas = abiertas.filter(o => o.status === 'open' && o.pipelineId === cuerpo.pipelineId);
        if (candidatas.length === 1) { usar.dataset.op = candidatas[0].id; recuperar.hidden = false; }
      }
    }
  };
};
/* 2.21.0 · «Lead perdido» (Bandeja, junto a «¿Venta ganada?»). Ventana de confirmación: se elige la oportunidad del contacto
   (o se crea una si no hay abiertas), se puede escribir el motivo (queda como observación del contacto) y la oportunidad queda
   como perdida en la cuenta. Se puede recuperar después desde Oportunidades. */
window.agoraPerder = async function ({connection, conversationId, contactId, nombre = '', alTerminar} = {}) {
  const q = x => encodeURIComponent(x || '');
  const s = openModal(modalHead('¿Dar el lead por perdido?', esc(nombre || 'Este contacto')) + `<div class="vgw"><p class="dialog-copy">Cargando las oportunidades de este contacto…</p></div>`);
  const caja = s.querySelector('.vgw');
  let found, pipes;
  try {
    [found, pipes] = await Promise.all([agoraApi(`workspace/opportunities?connectionId=${q(connection)}&conversationId=${q(conversationId)}`), agoraApi(`workspace/pipelines?connectionId=${q(connection)}`)]);
  } catch (e) { caja.innerHTML = `<p class="fld-err" role="alert">${esc(e.message)}</p><div class="form-ft"><button class="btn" type="button" data-close>Cerrar</button></div>`; return; }
  const lista = x => Array.isArray(x) ? x : (x?.items || []);
  const abiertas = lista(found.items).filter(o => !['won', 'lost', 'abandoned'].includes(o.status)), embudos = lista(pipes.pipelines);
  const elegida = found.active && abiertas.some(o => o.id === found.active.id) ? found.active.id : abiertas[0]?.id || 'new';
  caja.innerHTML = `<form class="bx-form vgw-form lost-form" novalidate>
    <p class="dialog-copy">La oportunidad queda como <b>perdida</b> en la cuenta y sale de los leads en curso. Puedes recuperarla después desde Oportunidades.</p>
    <label class="fld"><span>Oportunidad</span><select name="op">${abiertas.map(o => `<option value="${esc(o.id)}" ${o.id === elegida ? 'selected' : ''}>${esc(o.name || 'Oportunidad sin nombre')}${o.stageName ? ' · ' + esc(o.stageName) : ''}</option>`).join('')}<option value="new" ${elegida === 'new' ? 'selected' : ''}>${abiertas.length ? 'Otra: registrar una nueva como perdida' : 'No tiene oportunidades abiertas: registrar una como perdida'}</option></select></label>
    ${embudos.length > 1 ? `<label class="fld lost-embudo" ${elegida === 'new' ? '' : 'hidden'}><span>Embudo</span><select name="embudo">${embudos.map(p => `<option value="${esc(p.id)}">${esc(p.name)}</option>`).join('')}</select></label>` : ''}
    <label class="fld"><span>Motivo (opcional)</span><textarea name="motivo" rows="3" maxlength="500" placeholder="Por ejemplo: eligió otra opción, no tiene presupuesto, no respondió."></textarea></label>
    <p class="fld-err" role="alert"></p>
    <div class="form-ft"><button class="btn" type="button" data-close>Cancelar</button><button class="btn btn-danger" type="submit">Dar por perdido</button></div></form>`;
  const form = caja.querySelector('form'), err = form.querySelector('.fld-err');
  form.op.onchange = () => { const e = form.querySelector('.lost-embudo'); if (e) e.hidden = form.op.value !== 'new'; };
  form.onsubmit = async e => {
    e.preventDefault();
    const op = form.op.value;
    if (op === 'new' && !embudos.length) { err.textContent = 'Esta cuenta no tiene embudos donde registrar el lead.'; return; }
    const rid = () => (crypto.randomUUID?.() || String(Date.now()) + Math.random()).replace(/[^A-Za-z0-9]/g, '').slice(0, 40);
    const ruta = op === 'new' ? `workspace/opportunity/new?connectionId=${q(connection)}&contactId=${q(contactId)}` : `workspace/opportunity/edit?connectionId=${q(connection)}&opportunityId=${q(op)}`;
    const cuerpo = op === 'new' ? {name: 'Lead · ' + (nombre || 'contacto'), pipelineId: form.embudo?.value || embudos[0].id, status: 'lost'} : {status: 'lost'};
    const boton = form.querySelector('[type=submit]'); busy(boton, true, 'Guardando…'); err.textContent = '';
    try {
      await agoraApi(ruta, {method: 'POST', body: {...cuerpo, requestId: rid()}});
      const motivo = form.motivo.value.trim();
      if (motivo && conversationId) { try { await agoraApi(`workspace/activity/note?connectionId=${q(connection)}&conversationId=${q(conversationId)}`, {method: 'POST', body: {body: 'Lead perdido: ' + motivo, requestId: rid()}}); } catch { /* el lead ya quedó perdido; la nota es un extra */ } }
      closeModal(); window.dispatchEvent(new Event('agora:opportunity-edited')); toast('Lead marcado como perdido.');
      try { alTerminar?.(); } catch { /* la pantalla se refresca sola */ }
    } catch (x) { busy(boton, false); err.textContent = x.message; }
  };
};

/* ---------- 2. Formulario "Venta ganada" ---------- */
const vgPlan = (cobro, monto, frecuencia, cuotas, inicio, dia) => {
  const n = cobro === 'venta' ? 1 : Math.max(1, cuotas || 12);
  let montos = Array(n).fill(Math.round(monto * 100) / 100);
  if (cobro === 'unico' && n > 1) { const base = Math.floor(monto / n * 100) / 100; montos = Array(n).fill(base); montos[n - 1] = Math.round((monto - base * (n - 1)) * 100) / 100; }
  const meses = {mensual: 1, trimestral: 3, semestral: 6, anual: 12}[frecuencia], dias = {semanal: 7, quincenal: 15}[frecuencia];
  if (!inicio || !/^\d{4}-\d{2}-\d{2}$/.test(inicio)) return [];
  const [y, m, d] = inicio.split('-').map(Number), out = [];
  for (let i = 0; i < n; i++) {
    let f = inicio;
    if (i && dias) { const t = new Date(Date.UTC(y, m - 1, d + dias * i)); f = t.toISOString().slice(0, 10); }
    else if (i) { const t = m - 1 + (meses || 1) * i, yy = y + Math.floor(t / 12), mm = t % 12 + 1, fin = new Date(Date.UTC(yy, mm, 0)).getUTCDate(); f = `${yy}-${String(mm).padStart(2, '0')}-${String(Math.min(dia || d, fin)).padStart(2, '0')}`; }
    out.push({n: i + 1, fecha: f, monto: montos[i], estado: 'pendiente'});
  }
  return out;
};
async function vgCampos() {
  try {
    const lista = typeof camposDe === 'function' ? await camposDe('ventas') : [];
    return (Array.isArray(lista) ? lista : []).filter(c => c && c.personalizado === true && c.oculto !== true && c.activo !== false)
      .sort((a, b) => (Number(a.orden) || 0) - (Number(b.orden) || 0))
      .map(c => ({clave: String(c.clave ?? c.key ?? c.id ?? ''), nombre: String(c.nombre ?? c.name ?? c.etiqueta ?? c.clave ?? c.id ?? 'Campo'), tipo: String(c.tipo ?? c.type ?? 'texto'), opciones: Array.isArray(c.opciones) ? c.opciones : (Array.isArray(c.options) ? c.options : []), requerido: !!(c.requerido ?? c.obligatorio ?? c.required)}))
      .filter(c => /^[A-Za-z0-9_.-]{1,60}$/.test(c.clave));
  } catch { return []; }
}
function vgCampoHtml(c, valor) {
  const n = `cf__${esc(c.clave)}`, req = c.requerido ? ' <span class="req" aria-hidden="true">*</span>' : '', v = valor ?? '';
  const t = c.tipo.toLowerCase();
  if (['si_no', 'sino', 'booleano', 'boolean', 'casilla'].includes(t)) return `<label class="bx-check"><input type="checkbox" name="${n}" ${v === 'Sí' || v === true ? 'checked' : ''}> ${esc(c.nombre)}</label>`;
  if (['lista', 'opciones', 'select', 'seleccion'].includes(t) && c.opciones.length) return `<label class="fld"><span class="fld-l">${esc(c.nombre)}${req}</span><select name="${n}" ${c.requerido ? 'required' : ''}><option value="">Elige…</option>${c.opciones.map(o => { const val = typeof o === 'object' ? (o.valor ?? o.value ?? o.nombre) : o; return `<option ${String(val) === String(v) ? 'selected' : ''}>${esc(val)}</option>`; }).join('')}</select><small class="vg-err" data-err="${n}"></small></label>`;
  if (['texto_largo', 'parrafo', 'textarea', 'nota'].includes(t)) return `<label class="fld bx-wide-f"><span class="fld-l">${esc(c.nombre)}${req}</span><textarea name="${n}" rows="2" maxlength="1000" ${c.requerido ? 'required' : ''}>${esc(v)}</textarea><small class="vg-err" data-err="${n}"></small></label>`;
  const tipo = ['fecha', 'date'].includes(t) ? 'date' : ['correo', 'email'].includes(t) ? 'email' : 'text';
  const modo = ['numero', 'número', 'monto', 'number', 'moneda'].includes(t) ? ' inputmode="decimal"' : ['telefono', 'teléfono', 'phone'].includes(t) ? ' inputmode="tel"' : '';
  return `<label class="fld"><span class="fld-l">${esc(c.nombre)}${req}</span><input type="${tipo}" name="${n}"${modo} maxlength="1000" value="${esc(v)}" ${c.requerido ? 'required' : ''}><small class="vg-err" data-err="${n}"></small></label>`;
}
const VG_PASOS = [['user', 'Cliente'], ['wallet', 'Producto y cobro'], ['edit', 'Detalles'], ['check', 'Resumen']];

async function vgAbrir(oportunidadId, {nueva = false, ventaId = null, desdeGanar = false} = {}) {
  if (!oportunidadId && !ventaId) return;
  const titulo = ventaId ? 'Editar venta' : 'Venta ganada';
  const s = openModal(modalHead(titulo, ventaId ? 'Revisa los datos de la venta y su plan de cobros.' : 'Completa los datos del cliente y del cobro para registrar la venta.') +
    `<div class="vg-cargando" aria-busy="true"><div class="vg-pasos">${vgPasosDe(ESPACIO?.formatoVenta).map(() => '<span class="sk w60"></span>').join('')}</div><div class="bx-grid"><div class="bx"><span class="sk w40"></span><span class="sk w80"></span><span class="sk w60"></span></div><div class="bx"><span class="sk w40"></span><span class="sk w80"></span><span class="sk w60"></span></div></div></div>`, {wide: true, cls: 'modal vg-modal'});
  let guardada = false, ctx, campos;
  // Cerrar sin guardar (X, Esc o "Completar después"): la oportunidad queda "venta por completar".
  const layer = s.parentNode;
  const vigia = new MutationObserver(() => {
    if (s.isConnected) return; vigia.disconnect();
    if (!guardada && nueva && ctx && !ctx.venta && !ctx.enCuenta) vgPendiente(ctx.oportunidad, s); // 2.9.0: con la cuenta, las ganadas sin venta salen solas en «por completar»
  });
  if (layer) vigia.observe(layer, {childList: true});
  // Un clic fuera no borra lo escrito.
  s.addEventListener('click', e => { if (e.target === s) { e.stopPropagation(); s.querySelector('.modal')?.classList.add('vg-sacude'); setTimeout(() => s.querySelector('.modal')?.classList.remove('vg-sacude'), 400); } });
  try {
    [ctx, campos] = await Promise.all([agoraApi('workspace/ventas/contexto?' + (ventaId ? 'ventaId=' + encodeURIComponent(ventaId) : 'oportunidadId=' + encodeURIComponent(oportunidadId))), vgCampos()]);
  } catch (x) {
    if (!s.isConnected) return;
    s.querySelector('.vg-cargando').outerHTML = `<p class="empty"><b>No se pudo abrir el formulario</b>${esc(x.message)}</p><div class="bx-foot"><p class="bx-help">${nueva ? 'La oportunidad quedó ganada. Puedes completar la venta luego desde Ventas.' : ''}</p><div class="acts"><button class="btn" type="button" data-close>Cerrar</button></div></div>`;
    return;
  }
  if (!s.isConnected) return;
  if (ctx.venta && !ventaId) { nueva = false; ventaId = ctx.venta.id; s.querySelector('.modal-h h2').textContent = 'Editar venta'; }
  vgFormulario(s, ctx, campos, {ventaId, nueva, desdeGanar, alGuardar: () => { guardada = true; }});
}

function vgFormulario(s, ctx, campos, {ventaId, nueva, desdeGanar = false, alGuardar}) {
  const op = ctx.oportunidad || {}, ct = ctx.contacto || {}, v = ctx.venta, perfil = ctx.perfil || ESPACIO?.perfil || {};
  const productos = (ctx.catalogo?.productos || []).filter(p => p.activo !== false || p.id === v?.productoId);
  const sinVend = !!(v && !v.vendedorId); // 2.8.14: venta cargada por Excel con el vendedor escrito (sin usuario)
  const rubros = ctx.catalogo?.rubros || [];
  const borr = (!v && VG.borrador[op.id]) || null;
  const prodPorNombre = productos.find(p => norm(op.name || '').includes(norm(p.nombre)));
  const p0 = v ? productos.find(p => p.id === v.productoId) : (prodPorNombre || (productos.length === 1 ? productos[0] : undefined)); // 2.49.18 · sin coincidencia no se elige uno al azar
  const c = v?.cliente || {nombre: ct.name || [ct.firstName, ct.lastName].filter(Boolean).join(' ') || op.contactName || '', documento: ct.documento || '', correo: ct.email || '', telefono: ct.phone || '', direccion: [ct.address1, ct.city].filter(Boolean).join(', '), empresa: ct.companyName || ''};
  const valorOp = Number(op.monetaryValue) > 1 ? Number(op.monetaryValue) : 0;
  const ini = v ? {...v, fechaInicio: v.fechaInicio || v.fecha, frecuencia: v.frecuencia || 'mensual', cantidad: v.cantidad || 1} : {cobro: p0?.cobro || 'recurrente', monto: p0 && !(valorOp && !prodPorNombre) ? p0.precio : (valorOp || p0?.precio || ''), moneda: p0?.moneda || ESPACIO?.moneda || 'USD', frecuencia: p0?.frecuencia || perfil.frecuencia || 'mensual', cuotas: p0?.cobro === 'recurrente' ? p0?.duracion : 1, cantidad: 1, fechaInicio: vgHoy(), diaCobro: perfil.diaCobro || '', vendedorId: op.ownerId || ctx.yo, notas: '', fecha: vgHoy()};
  const puedeRenombrar = !v && ctx.puedeRenombrarContacto === true;
  const conObservacionesConvenio = plContrato() === 'asocim' && moduleAllowed('convenios') && puedeMod('convenios', 'crear');
  const cf = Object.fromEntries((Array.isArray(v?.customFields) ? v.customFields : []).map(x => [x.clave ?? x.id, x.valor ?? x.value]));   // 2.1.17: también acepta {id,value} de Migración
  const grupos = [...rubros.map(r => [r.nombre, productos.filter(p => p.rubroId === r.id)]), ['Sin rubro', productos.filter(p => !rubros.some(r => r.id === p.rubroId))]].filter(([, l]) => l.length);
  const opcionesProd = grupos.map(([g, l]) => `<optgroup label="${esc(g)}">${l.map(p => `<option value="${esc(p.id)}" ${p.id === p0?.id ? 'selected' : ''}>${esc(p.nombre)}${p.codigo ? ' · ' + esc(p.codigo) : ''}</option>`).join('')}</optgroup>`).join('');
  const vendedores = ctx.vendedores || [];
  // 2.49.18 · El producto se elige de los creados en Productos y servicios; no se escribe.
  const prodSuelto = v && !p0 ? String(v.producto || '').trim() : '', prodReq = ctx.formato?.id === 'streamingnet';
  const prodAyuda = !productos.length ? 'Todavía no hay productos creados. Se crean en Productos y servicios.' : prodSuelto ? `Esta venta tiene escrito «${prodSuelto}», que no está en tu lista. Elige el que corresponde.` : '';
  const prodCampo = `<label class="fld"><span class="fld-l">Producto o servicio${prodReq ? ' <span class="req" aria-hidden="true">*</span>' : ' (opcional)'}</span><select name="productoId" ${productos.length ? '' : 'disabled'}><option value="">${productos.length ? (prodReq || prodSuelto ? 'Elige un producto' : 'Sin producto') : 'No hay productos creados'}</option>${opcionesProd}</select><small class="vg-err" data-err="productoId"></small></label>`;
  const cobroOp = (id) => `<label class="pfl-op"><input type="radio" name="cobro" value="${id}" ${ini.cobro === id ? 'checked' : ''}><span><b>${VG_COBRO[id][0]}</b><small>${VG_COBRO[id][2]}</small></span></label>`;
  const fld = (name, label, value, {req, type = 'text', ph = '', max = 190, modo = '', ayuda = ''} = {}) => `<label class="fld"><span class="fld-l">${label}${req ? ' <span class="req" aria-hidden="true">*</span>' : ''}</span><input name="${name}" type="${type}" maxlength="${max}" ${modo ? `inputmode="${modo}"` : ''} value="${esc(value ?? '')}" placeholder="${esc(ph)}" ${req ? 'required' : ''} autocomplete="off">${ayuda ? `<small class="vg-ayuda">${ayuda}</small>` : ''}<small class="vg-err" data-err="${name}"></small></label>`;

  // 2.49.15 · Cada subcuenta tiene su formulario: el general o el de StreamingNet (general + datos de su planilla).
  const sn = ctx.formato?.id === 'streamingnet' ? snFormato({campos: ctx.formato.campos, v, ct, c, fld}) : null, pasos = vgPasosDe(ctx.formato?.id), ult = pasos.length - 1, nCobro = sn ? 2 : 1;
  const renombrar = puedeRenombrar ? '<label class="fld"><span><input type="checkbox" name="actualizarNombreContacto" checked> Actualizar el nombre en la ficha del contacto</span><small class="vg-ayuda">Desmarca esta opción si los datos de la venta son de un titular o representante distinto.</small></label>' : '';

  const html = `<form class="bx-form vg-form${sn ? ' is-sn' : ''}" novalidate>
    <div class="vg-cuenta" data-vg-cuenta></div>
    <ol class="vg-pasos" role="list">${pasos.map(([ic, t], i) => `<li><button type="button" class="vg-paso ${i === 0 ? 'is-on' : ''}" data-ir="${i}" aria-current="${i === 0 ? 'step' : 'false'}"><span class="vg-paso-n">${icon(ic)}</span><span class="vg-paso-t">${t}</span></button></li>`).join('')}</ol>
    ${op.name ? `<p class="vg-op">${icon('trend')}<span>Oportunidad <b>${esc(op.name)}</b>${op.status === 'won' ? ' · <span class="sc sc-ok">Ganada</span>' : ''}${v ? ` · <span class="sc sc-info">Venta registrada el ${esc(vgFecha(v.fecha))}</span>` : ''}</span></p>` : ''}
    <section class="vg-paso-c" data-paso="0">
      <div class="bx-grid">${sn ? sn.cliente(renombrar) : `
        <fieldset class="bx"><legend>${icon('user')}Cliente</legend>
          ${fld('nombre', 'Nombre y apellido', c.nombre, {req: true, ph: 'Nombre del cliente'})}
          ${renombrar}
          <div class="bx-row">${fld('documento', 'Cédula o RIF', c.documento, {ph: 'V-12345678', max: 40})}${fld('telefono', 'Teléfono', c.telefono, {ph: '+58 414 0000000', max: 40, modo: 'tel'})}</div>
          ${fld('correo', 'Correo', c.correo, {type: 'email', ph: 'nombre@correo.com', max: 254, modo: 'email'})}
        </fieldset>
        <fieldset class="bx"><legend>${icon('home')}Dirección y empresa</legend>
          ${fld('direccion', 'Dirección', c.direccion, {max: 254, ph: 'Calle, ciudad'})}
          ${fld('empresa', 'Empresa', c.empresa, {ph: 'Opcional'})}
          <p class="bx-help">${ct.id ? `Datos iniciales de la ficha de <b>${esc(ct.name || 'el contacto')}</b>.` : 'Se guardan en la ficha del contacto.'}</p>
        </fieldset>`}
      </div>
    </section>
    ${sn ? `<section class="vg-paso-c" data-paso="1" hidden><div class="bx-grid">${sn.direccion}</div></section>` : ''}
    <section class="vg-paso-c" data-paso="${nCobro}" hidden>
      <div class="bx-grid">
        <fieldset class="bx"><legend>${icon('wallet')}Producto o servicio</legend>
          ${prodCampo}
          <div class="vg-prod" data-prod-info></div>
          <div class="pfl-ops pfl-1 vg-cobros" role="radiogroup" aria-label="Sistema de cobro">${cobroOp('recurrente')}${cobroOp('unico')}${cobroOp('venta')}</div>${sn ? sn.servicio : ''}
        </fieldset>
        <fieldset class="bx"><legend>${icon('coins')}Monto y cobro</legend>
          <div class="bx-row">${fld('monto', 'Monto', ini.monto !== '' && ini.monto != null ? NF.format(Number(ini.monto)) : '', {req: true, ph: '0,00', modo: 'decimal', max: 16, ayuda: '<span data-monto-ayuda></span>'})}
            <label class="fld">Moneda<select name="moneda">${['USD', 'VES', 'EUR'].map(m => `<option ${m === ini.moneda ? 'selected' : ''}>${m}</option>`).join('')}</select></label></div>
          ${valorOp && !ctx.sinOportunidad ? `<p class="vg-mini">Valor de la oportunidad: <b>${esc(vgMonto(valorOp, ini.moneda))}</b> <button type="button" class="lnk-btn" data-usar-valor>Usar este valor</button></p>` : ''}
          <div class="bx-row" data-si="periodo"><label class="fld">Frecuencia<select name="frecuencia">${VG_FREC.map(([id, t]) => `<option value="${id}" ${(ini.frecuencia || 'mensual') === id ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
            ${fld('cuotas', '<span data-cuotas-l>Número de cobros</span>', ini.cuotas ?? '', {modo: 'numeric', max: 3, ph: 'Vacío = sin fin'})}</div>
          <div class="bx-row" data-si="venta">${fld('cantidad', 'Cantidad', ini.cantidad || 1, {modo: 'numeric', max: 6})}<span class="vg-stock" data-stock></span></div>
          <div class="bx-row">${fld('fechaInicio', 'Fecha de inicio', ini.fechaInicio, {req: true, type: 'date', max: 10})}${fld('diaCobro', 'Día de cobro', ini.diaCobro ?? '', {modo: 'numeric', max: 2, ph: '1 a 28', ayuda: perfil.diaCobro ? `El de la subcuenta es el ${esc(perfil.diaCobro)}.` : ''})}</div>
          <p class="prod-eq vg-eq" data-eq role="status"></p>
        </fieldset>
      </div>
    </section>
    ${sn ? `<section class="vg-paso-c" data-paso="3" hidden><div class="bx-grid">${sn.equipo}</div></section>` : ''}
    <section class="vg-paso-c" data-paso="${ult - 1}" hidden>
      <div class="bx-grid">${sn ? sn.contrato : ''}
        <fieldset class="bx"><legend>${icon('team')}Vendedor y notas</legend>
          <div class="bx-row"><label class="fld">Vendedor<select name="vendedorId" ${ctx.puedeCambiarVendedor ? '' : 'disabled'}>${sinVend ? `<option value="" selected>${esc(v.vendedor || 'Sin vendedor')} · como vino del Excel</option>` : ''}${vendedores.map(u => `<option value="${esc(u.id)}" ${String(u.id) === String(ini.vendedorId) ? 'selected' : ''}>${esc(u.name)}</option>`).join('') || '<option value="">Tú</option>'}</select>${ctx.puedeCambiarVendedor ? '' : '<small class="vg-ayuda">Es quien tiene la oportunidad.</small>'}</label>
            ${fld('fecha', sn ? 'Fecha de contrato' : 'Fecha de la venta', ini.fecha || vgHoy(), {type: 'date', max: 10, req: true})}</div>
          <label class="fld">${sn ? '<span class="fld-l">Observaciones <span class="req" aria-hidden="true">*</span></span>' : 'Notas'}<textarea name="notas" rows="3" maxlength="2000" placeholder="${sn ? 'Referencia del pago, factibilidad, instalación, coordenadas…' : 'Acuerdos, condiciones especiales, cómo pagará…'}">${esc(ini.notas || '')}</textarea>${sn ? '<small class="vg-err" data-err="notas"></small>' : ''}</label>
          ${conObservacionesConvenio ? `<label class="fld">Observación para el convenio<textarea name="observacionesConvenio" rows="3" maxlength="500" placeholder="Opcional. Aparece en el PDF del convenio.">${esc(ini.observacionesConvenio || '')}</textarea></label>` : ''}
        </fieldset>
        ${sn && !campos.length ? '' : `<fieldset class="bx"><legend>${icon('split')}Campos de la venta</legend>
          ${campos.length ? `<div class="vg-campos">${campos.map(x => vgCampoHtml(x, cf[x.clave])).join('')}</div>` : `<p class="bx-help">Esta subcuenta no tiene campos propios para ventas.${typeof esAdmin === 'function' && esAdmin() ? ' Puedes crearlos en Ajustes → Campos.' : ''}</p>`}
        </fieldset>`}
      </div>
    </section>
    <section class="vg-paso-c" data-paso="${ult}" hidden><div data-resumen></div></section>
    <p class="fld-err" role="alert"></p>
    <div class="bx-foot"><p class="bx-help" data-pie>${nueva ? 'Si lo dejas para después, la oportunidad sigue ganada y te queda una tarea para completarla.' : 'Los cobros ya pagados se conservan.'}</p>
      <div class="acts"><button class="btn" type="button" data-close>${nueva ? 'Completar después' : 'Cancelar'}</button><button class="btn" type="button" data-atras hidden>Atrás</button><button class="btn btn-cta" type="button" data-siguiente>Siguiente</button><button class="btn btn-cta" type="submit" data-guardar hidden>${ventaId ? 'Guardar cambios' : 'Registrar venta'}</button></div></div>
  </form>`;
  s.querySelector('.vg-cargando').outerHTML = html;
  const f = s.querySelector('form'), err = s.querySelector('.fld-err');
  if (borr) for (const [k, val] of Object.entries(borr)) { const el = f.elements.namedItem(k); if (!el) continue; if (el instanceof RadioNodeList) { [...el].forEach(r => { r.checked = r.value === val; }); } else if (el.type === 'checkbox') el.checked = !!val; else el.value = val; }
  let paso = 0;
  const extra = nueva && (desdeGanar || (VG.desdeGanar && Date.now() - VG.desdeGanar < 20000)) ? 1 : 0; VG.desdeGanar = 0;
  const cuenta = n => { const c = f.querySelector('[data-vg-cuenta]'); if (c) c.innerHTML = vgCuenta(n + 1 + extra, pasos.length + extra); };
  const val = n => String(f.elements.namedItem(n)?.value ?? '').trim();
  const cobro = () => f.querySelector('[name=cobro]:checked')?.value || 'recurrente';
  const prod = () => productos.find(p => p.id === val('productoId'));
  const leerMonto = t => { const r = agenciaLeerMonto(t); return r === null ? null : Number(r); };
  const cuotasN = () => { const q = val('cuotas'); return q === '' ? null : Number(q); };
  const ponErr = (name, msg) => { const e = f.querySelector(`[data-err="${name}"]`); if (e) e.textContent = msg || ''; f.elements.namedItem(name)?.setAttribute?.('aria-invalid', msg ? 'true' : 'false'); return !msg; };
  // Validación por campo (se muestra en vivo después del primer toque).
  const REGLAS = {
    nombre: () => val('nombre').length < 3 ? 'Escribe el nombre del cliente.' : '',
    documento: () => val('documento') && !/^[A-Za-z0-9 ./-]{3,40}$/.test(val('documento')) ? 'Usa letras, números, punto o guion. Ej.: V-12345678.' : '',
    correo: () => val('correo') && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(val('correo')) ? 'Revisa el correo.' : '',
    telefono: () => val('telefono') && !/^[0-9+() .-]{7,40}$/.test(val('telefono')) ? 'Revisa el teléfono: solo números, espacios, +, guion y paréntesis.' : '',
    monto: () => { const m = leerMonto(val('monto')); return !val('monto') || m === null || !(m > 0) ? 'Escribe un monto mayor que cero. Usa coma para los decimales.' : ''; },
    cuotas: () => { const c = cobro(), q = val('cuotas'); if (c === 'venta') return ''; if (c === 'unico' && q === '') return ''; return q !== '' && !(/^\d{1,3}$/.test(q) && +q >= 1 && +q <= (c === 'unico' ? 120 : 600)) ? `Debe ser un número entero entre 1 y ${c === 'unico' ? 120 : 600}.` : ''; },
    cantidad: () => { if (cobro() !== 'venta') return ''; const q = val('cantidad'); if (!/^\d{1,6}$/.test(q) || +q < 1) return 'La cantidad debe ser 1 o más.'; const p = prod(); return p && p.cobro === 'venta' && p.stock != null && +q > Number(p.stock) + (v && v.productoId === p.id ? Number(v.cantidad || 0) : 0) ? `Solo quedan ${p.stock} en existencia.` : ''; },
    fechaInicio: () => !/^\d{4}-\d{2}-\d{2}$/.test(val('fechaInicio')) ? 'Elige la fecha de inicio.' : val('fechaInicio') < VENTAS_DESDE ? 'Las ventas se registran desde el 1 de enero de 2026.' : '',
    diaCobro: () => val('diaCobro') && !(/^\d{1,2}$/.test(val('diaCobro')) && +val('diaCobro') >= 1 && +val('diaCobro') <= 28) ? 'El día de cobro va del 1 al 28.' : '',
    fecha: () => !/^\d{4}-\d{2}-\d{2}$/.test(val('fecha')) ? 'Elige la fecha de la venta.' : val('fecha') > vgHoy() ? 'La fecha de la venta no puede ser futura.' : '',
  };
  for (const x of campos) if (x.requerido) REGLAS['cf__' + x.clave] = () => { const el = f.elements.namedItem('cf__' + x.clave); return el && el.type !== 'checkbox' && !String(el.value).trim() ? `Completa ${x.nombre}.` : ''; };
  const PASO_CAMPOS = [['nombre', 'documento', 'correo', 'telefono'], ['monto', 'cuotas', 'cantidad', 'fechaInicio', 'diaCobro'], ['fecha', ...campos.filter(x => x.requerido).map(x => 'cf__' + x.clave)], []];
  const propio = sn?.montar(f, {val, prod, REGLAS});
  if (sn) { sn.pasos[2].push(...PASO_CAMPOS[1]); sn.pasos[4].push(...PASO_CAMPOS[2]); PASO_CAMPOS.splice(0, 4, ...sn.pasos, []); }
  const tocados = new Set();
  const validar = (lista, mostrar = true) => { let ok = true; for (const n of lista) { const m = REGLAS[n]?.() || ''; if (m) ok = false; if (mostrar || tocados.has(n)) ponErr(n, m); } return ok; };
  const plan = () => { const m = leerMonto(val('monto')) || 0, c = cobro(); return vgPlan(c, m, c === 'venta' ? '' : val('frecuencia'), c === 'recurrente' ? (cuotasN() ?? 12) : c === 'unico' ? (cuotasN() || 1) : 1, val('fechaInicio'), val('diaCobro') ? +val('diaCobro') : null); };
  const sync = () => {
    const c = cobro(), p = prod(), mon = val('moneda'), q = cuotasN();
    f.querySelectorAll('[data-si]').forEach(x => { x.hidden = x.dataset.si === 'venta' ? c !== 'venta' : c === 'venta'; });
    const ql = f.querySelector('[data-cuotas-l]'); if (ql) ql.textContent = c === 'unico' ? 'Cuotas' : 'Número de cobros';
    const qi = f.elements.namedItem('cuotas'); if (qi) qi.placeholder = c === 'unico' ? '1 = de contado' : 'Vacío = sin fin';
    const fr = f.elements.namedItem('frecuencia'); if (fr) fr.closest('label').hidden = c === 'unico' && (q || 1) < 2;
    propio?.sync();
    const info = f.querySelector('[data-prod-info]');
    if (info) info.innerHTML = p ? `<span class="sc ${VG_COBRO[p.cobro]?.[1] || 'sc-gray'}">${esc(VG_COBRO[p.cobro]?.[0] || p.cobro)}</span><span>${esc(vgMonto(p.precio, p.moneda))}${p.cobro === 'recurrente' ? ' / ' + esc(VG_FREC_CADA[p.frecuencia] || 'mes') : ''}${p.cobro === 'recurrente' && p.duracion ? ` · ${esc(p.duracion)} cobros` : ''}</span>${p.cobro === 'venta' && p.stock != null ? `<span class="${p.stock < 1 ? 'vg-bad' : ''}">Existencia: ${esc(p.stock)}</span>` : ''}${p.descripcion ? `<small>${esc(p.descripcion)}</small>` : ''}` : esc(prodAyuda);
    const st = f.querySelector('[data-stock]'); if (st) st.textContent = p && p.cobro === 'venta' && p.stock != null ? `Quedan ${p.stock}` : 'Sin control de existencia';
    const ma = f.querySelector('[data-monto-ayuda]'); if (ma) ma.textContent = c === 'recurrente' ? `Lo que paga cada ${VG_FREC_CADA[val('frecuencia')] || 'mes'}.` : c === 'unico' ? 'El total; si hay cuotas, se reparte.' : 'El total de la venta.';
    const pl = plan(), eq = f.querySelector('[data-eq]'), m = leerMonto(val('monto'));
    if (eq) eq.textContent = !(m > 0) ? 'Escribe el monto para ver el plan de cobros.' : !pl.length ? 'Elige la fecha de inicio.'
      : c === 'recurrente' ? (q ? `${q} cobros de ${vgMonto(m, mon)} · total ${vgMonto(m * q, mon)} · el último el ${vgFecha(pl[pl.length - 1].fecha)}.` : `Cobro ${(VG_FREC.find(x => x[0] === val('frecuencia'))?.[1] || '').toLowerCase()} de ${vgMonto(m, mon)} sin fecha de fin · primero el ${vgFecha(pl[0].fecha)}.`)
      : c === 'unico' ? (pl.length > 1 ? `${pl.length} cuotas de ${vgMonto(pl[0].monto, mon)} · total ${vgMonto(m, mon)}.` : `Un solo pago de ${vgMonto(m, mon)} el ${vgFecha(pl[0].fecha)}.`)
      : `Se cobra ${vgMonto(m, mon)} el ${vgFecha(pl[0].fecha)}.`;
  };
  const resumen = () => {
    const c = cobro(), p = prod(), pl = plan(), mon = val('moneda'), m = leerMonto(val('monto')) || 0, q = cuotasN();
    const vend = vendedores.find(u => String(u.id) === val('vendedorId'))?.name || (sinVend ? v.vendedor || 'Sin vendedor' : 'Tú');
    const tareasN = 1 + Math.max(1, pl.filter(x => x.fecha <= new Date(Date.now() + 31 * 864e5).toISOString().slice(0, 10)).length);
    const cambios = [['nombre', 'name', 'nombre'], ['correo', 'email', 'correo'], ['telefono', 'phone', 'teléfono'], ['documento', 'documento', 'documento'], ['direccion', 'address1', 'dirección'], ['empresa', 'companyName', 'empresa']].filter(([k, ck]) => val(k) && val(k) !== String(ct[ck] || '')).map(x => x[2]);
    const actualizaFicha = f.elements.actualizarNombreContacto?.checked;
    const cambiosFicha = ctx.enCuenta ? [
      ...(actualizaFicha && cambios.includes('nombre') ? ['nombre'] : []),
      ...(actualizaFicha !== false && !ventaId ? [['correo', 'email'], ['teléfono', 'phone']].filter(([k, ck]) => cambios.includes(k) && !ct[ck]).map(([k]) => k) : []),
    ] : cambios;
    const stock = p && c === 'venta' && p.stock != null ? `${p.stock} → ${Math.max(0, p.stock - (+val('cantidad') || 1) + (v && v.productoId === p.id && v.cobro === 'venta' ? Number(v.cantidad || 0) : 0))}` : '';
    const item = (ic, t, d) => `<li><span class="vg-r-ic" aria-hidden="true">${icon(ic)}</span><div><b>${t}</b><small>${d}</small></div></li>`;
    return `<div class="vg-resumen">
      <div class="vg-r-total"><span>${esc(p?.nombre || prodSuelto || 'Sin producto')}</span><strong>${esc(vgMonto(m, mon))}${c === 'recurrente' ? `<small> / ${esc(VG_FREC_CADA[val('frecuencia')] || 'mes')}</small>` : ''}</strong><span class="sc ${VG_COBRO[c][1]}">${VG_COBRO[c][0]}</span><small>${esc(val('nombre'))} · vende ${esc(vend)}</small></div>
      <div><p class="vg-r-l">Al ${ventaId ? 'guardar' : 'registrar'} se ${ventaId ? 'actualiza' : 'crea'}:</p><ul class="vg-r-lista">
        ${item('receipt', ventaId ? 'La venta' : 'Una venta en Ventas registradas', `${pl.length}${c === 'recurrente' && !q ? '+' : ''} ${pl.length === 1 ? 'cobro' : 'cobros'} · ${c === 'recurrente' && !q ? 'sin fecha de fin' : 'total ' + esc(vgMonto(pl.reduce((t, x) => t + x.monto, 0), mon))}`)}
        ${item('trend', 'La oportunidad', `Queda ganada con valor ${esc(vgMonto(m, mon))} y la marca "Venta registrada".`)}
        ${(!ctx.enCuenta || cambiosFicha.length) ? item('user', 'Ficha del contacto', cambiosFicha.length ? `Se actualiza ${esc(cambiosFicha.join(', '))}.` : 'Lleva la etiqueta "cliente" y los campos de la venta.') : ''}
        ${ventaId ? '' : item('check', 'Tareas de seguimiento', `${tareasN}: dar la bienvenida y ${tareasN - 1 === 1 ? 'el primer cobro' : `los ${tareasN - 1} cobros del próximo mes`}, para ${esc(vend)}.`)}
        ${stock ? item('wallet', 'Existencia del producto', esc(stock)) : ''}
      </ul></div>
      <div class="vg-r-plan"><p class="vg-r-l">Plan de cobros</p><div class="tw"><table><thead><tr><th>N.º</th><th>Fecha</th><th class="n">Monto</th></tr></thead><tbody>${pl.slice(0, 6).map(x => `<tr><td>${x.n}</td><td>${esc(vgFecha(x.fecha))}</td><td class="n">${esc(vgMonto(x.monto, mon))}</td></tr>`).join('')}</tbody></table></div>${pl.length > 6 ? `<small class="vg-ayuda">Y ${pl.length - 6} cobros más.</small>` : ''}</div>
    </div>`;
  };
  const ir = n => {
    if (n > paso && !validar(PASO_CAMPOS[paso])) {
      err.textContent = 'Revisa los campos marcados antes de seguir.';
      f.querySelector(`[data-paso="${paso}"] [aria-invalid="true"]`)?.focus();
      return;
    }
    if (n === ult) for (let i = 0; i < ult; i++) if (!validar(PASO_CAMPOS[i])) { paso = i; err.textContent = 'Falta revisar algo en este paso.'; return ir(i); }
    err.textContent = ''; paso = n;
    f.querySelectorAll('[data-paso]').forEach(x => { x.hidden = +x.dataset.paso !== n; }); cuenta(n);
    f.querySelectorAll('[data-ir]').forEach(b => { const i = +b.dataset.ir; b.classList.toggle('is-on', i === n); b.classList.toggle('is-done', i < n); b.setAttribute('aria-current', i === n ? 'step' : 'false'); });
    f.querySelector('[data-atras]').hidden = n === 0; f.querySelector('[data-siguiente]').hidden = n === ult; f.querySelector('[data-guardar]').hidden = n !== ult;
    if (n === ult) f.querySelector('[data-resumen]').innerHTML = resumen();
    (f.querySelector(`[data-paso="${n}"] input:not([type=radio]):not([disabled]), [data-paso="${n}"] select`) || f.querySelector('[data-guardar]:not([hidden])'))?.focus({preventScroll: true});
    f.querySelector(`[data-paso="${n}"]`)?.scrollIntoView?.({block: 'nearest'});
  };
  f.querySelectorAll('[data-ir]').forEach(b => b.onclick = () => ir(+b.dataset.ir));
  f.querySelector('[data-siguiente]').onclick = () => ir(paso + 1);
  // 2.49.15 · Al salir de un campo puede aparecer su error y mover el botón: sin esto, ese clic se perdía.
  f.querySelector('[data-siguiente]').onmousedown = e => e.preventDefault();
  f.querySelector('[data-atras]').onclick = () => ir(paso - 1);
  f.querySelector('[data-usar-valor]')?.addEventListener('click', () => { f.elements.namedItem('monto').value = NF.format(valorOp); sync(); validar(['monto']); });
  f.elements.namedItem('productoId')?.addEventListener('change', () => {
    const p = prod();
    if (!p || prodSuelto) return; // al unir una venta vieja con su producto no se cambian su monto ni su cobro
    f.elements.namedItem('monto').value = NF.format(Number(p.precio) * (p.cobro === 'venta' ? (+val('cantidad') || 1) : 1));
    f.elements.namedItem('moneda').value = p.moneda || 'USD';
    f.querySelectorAll('[name=cobro]').forEach(r => { r.checked = r.value === p.cobro; });
    if (p.frecuencia) f.elements.namedItem('frecuencia').value = p.frecuencia;
    f.elements.namedItem('cuotas').value = p.cobro === 'recurrente' ? (p.duracion || '') : 1;
  });
  f.addEventListener('input', e => { if (e.target.name) tocados.add(e.target.name); sync(); validar([...tocados], false); });
  f.addEventListener('change', e => {
    if (e.target.name) tocados.add(e.target.name); sync(); validar([...tocados], false);
    // Una respuesta puede quitar la obligación de otra («No tiene más teléfonos»): se repasa lo que estaba marcado.
    if (propio) { validar(PASO_CAMPOS[paso].filter(k => f.elements.namedItem(k)?.getAttribute?.('aria-invalid') === 'true')); if (!f.querySelector(`[data-paso="${paso}"] [aria-invalid="true"]`)) err.textContent = ''; }
  });
  cuenta(0); // 2.38.6
  f.addEventListener('focusout', e => { const n = e.target.name; if (n && REGLAS[n]) { tocados.add(n); validar([n]); } });
  // Enter no envía a mitad del formulario: avanza.
  f.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.tagName !== 'TEXTAREA' && paso < ult) { e.preventDefault(); ir(paso + 1); } });
  // Borrador en memoria por si la persona cierra y vuelve.
  const guardarBorrador = () => { if (v) return; const o = {}; for (const el of f.elements) if (el.name) o[el.name] = el.type === 'checkbox' ? el.checked : el.type === 'radio' ? (el.checked ? el.value : o[el.name]) : el.value; VG.borrador[op.id] = o; };
  f.addEventListener('input', guardarBorrador); f.addEventListener('change', guardarBorrador);
  sync();
  f.onsubmit = async e => {
    e.preventDefault(); err.textContent = '';
    if (paso !== ult) { ir(paso + 1); return; }
    for (let i = 0; i < ult; i++) if (!validar(PASO_CAMPOS[i])) { ir(i); err.textContent = 'Falta revisar algo en este paso.'; return; }
    const c = cobro();
    const body = {
      oportunidadId: op.id, contactoId: ct.id || op.contactId || '',
      cliente: {nombre: val('nombre'), documento: val('documento'), correo: val('correo'), telefono: val('telefono'), direccion: val('direccion'), empresa: val('empresa')},
      productoId: val('productoId'), cobro: c, monto: leerMonto(val('monto')), moneda: val('moneda'),
      frecuencia: c === 'venta' ? null : val('frecuencia'), cuotas: c === 'venta' ? 1 : (c === 'unico' ? (cuotasN() || 1) : cuotasN()),
      cantidad: c === 'venta' ? +val('cantidad') || 1 : 1, fechaInicio: val('fechaInicio'), diaCobro: val('diaCobro') ? +val('diaCobro') : null,
      vendedorId: val('vendedorId') ? +val('vendedorId') || val('vendedorId') : null, ...(sinVend && !val('vendedorId') ? {vendedor: v.vendedor || ''} : {}), fecha: val('fecha'), notas: val('notas'),
      customFields: campos.map(x => { const el = f.elements.namedItem('cf__' + x.clave); return {clave: x.clave, nombre: x.nombre, valor: el ? (el.type === 'checkbox' ? (el.checked ? 'Sí' : 'No') : String(el.value).trim()) : ''}; }),
    };
    if (puedeRenombrar) {
      const actualizar = f.elements.actualizarNombreContacto.checked;
      if (!actualizar || body.cliente.nombre !== String(ct.name || c.nombre || '').trim()) body.actualizarNombreContacto = actualizar;
    }
    if (conObservacionesConvenio) body.observacionesConvenio = val('observacionesConvenio');
    if (propio) body.formato = propio.leer();
    if (ventaId) { body.id = ventaId; body.version = v?.version; }
    const b = f.querySelector('[data-guardar]'); busy(b, true, ventaId ? 'Guardando…' : 'Registrando…');
    try {
      const r = await agoraApi('workspace/ventas', {method: ventaId ? 'PUT' : 'POST', body});
      alGuardar(); delete VG.borrador[op.id]; vgInvalidar();
      closeModal();
      toast(r.aviso || (ventaId ? 'Venta actualizada.' : `Venta registrada: ${vgMonto(r.venta.monto, r.venta.moneda)}.${r.contactoActualizado ? ' Nombre actualizado en la ficha.' : ''}`));
      // Para los indicadores (KPI) y cualquier módulo que quiera refrescarse.
      window.dispatchEvent?.(new CustomEvent('agora:venta-ganada', {detail: r.venta}));
      if (r.contactoActualizado) {
        window.dispatchEvent(new CustomEvent('agora:venta-contacto-actualizado', {detail: {contact: r.contactoActualizado, connectionId: String(ESPACIO?.id || '')}}));
      }
      if (!ventaId) convenioDesdeVenta(body, r.venta); // 2.36.0
      window.dispatchEvent?.(new Event('agora:opportunity-edited'));
      vgRefrescar();
    } catch (x) { busy(b, false); err.textContent = x.message; }
  };
}
/** La persona cerró el formulario sin guardar: la oportunidad queda ganada y "venta por completar". */
async function vgPendiente(op) {
  if (!op?.id) return;
  try {
    await agoraApi('workspace/ventas/pendiente', {method: 'POST', body: {oportunidadId: op.id}});
    vgInvalidar(); VG.avisoOculto = false;
    toast('La venta quedó por completar. Te dejamos una tarea para terminarla.');
    vgRefrescar();
  } catch { /* si falla, la oportunidad igual quedó ganada; el aviso se recalcula luego */ }
}
function vgRefrescar() {
  if (typeof R === 'undefined' || !R) return;
  if (['tc_ventas', 'tareas', 'tc_facturas', 'centro'].includes(R.view)) { if (R.view === 'tareas') { cargarTareas(true).then(() => repaint()).catch(() => {}); } else vgCargar(true).then(() => repaint()).catch(() => repaint()); }
  else vgVigilar(true);
}

/* ---------- Ver un documento: resumen, imprimir y acciones según su estado y el rol ---------- */
async function fcVer(uid) {
  let d; try { d = await agoraApi('workspace/facturas/doc?uid=' + encodeURIComponent(uid)); } catch (x) { toast(x.message || 'No se pudo abrir el documento.'); return; }
  const pu = FC.res?.puede || {}, m = d.moneda, t = d.totales || {};
  const lineas = (d.lineas || []).map(l => `<tr><td class="wrap">${esc(l.descripcion)}</td><td class="n">${esc(NF.format(l.cantidad).replace(/,00$/, ''))}</td><td class="n">${esc(fcMon(l.precio, m))}</td><td>${esc(FC_IMP.find(x => x[0] === l.impuesto)?.[1] || l.impuesto)}</td><td class="n">${esc(fcMon(l.total, m))}</td></tr>`).join('');
  const totRow = (k, v) => v ? `<div><span>${k}</span><b>${esc(fcMon(v, m))}</b></div>` : '';
  const acts = [];
  if (d.estado === 'BORRADOR') {
    if (pu.emitir) acts.push(`<button class="btn btn-cta" type="button" data-a="emitir">${icon('check')}Emitir</button>`, `<button class="btn" type="button" data-a="editar">${icon('edit')}Editar</button>`, `<button class="btn" type="button" data-a="borrar">Borrar borrador</button>`);
  } else {
    acts.push(`<button class="btn" type="button" data-a="imprimir">${icon('download')}Imprimir o guardar PDF</button>`);
    if (d.estado !== 'BORRADOR' && pu.emitir) acts.push(`<button class="btn" type="button" data-a="correo">${icon('mail')}Enviar por correo</button>`); // 2.20.0
    if (d.estado === 'EMITIDA' && d.tipo === 'FAC') acts.push(`<button class="btn" type="button" data-a="copia">${icon('download')}Copia</button>`);
    if (d.control_pendiente && pu.emitir) acts.push(`<button class="btn btn-tint" type="button" data-a="control">${icon('edit')}Registrar número de control</button>`);
    if (d.estado === 'EMITIDA' && d.tipo === 'FAC' && pu.anular) acts.push(`<button class="btn" type="button" data-a="NC">Nota de crédito</button>`, `<button class="btn" type="button" data-a="ND">Nota de débito</button>`);
    if (d.estado === 'EMITIDA' && pu.anular) acts.push(`<button class="btn fc-peligro" type="button" data-a="anular">Anular</button>`);
  }
  const s = openModal(modalHead(`${esc(FC_TIPO[d.tipo]?.[0] || 'Documento')} ${d.numero_texto ? 'N.° ' + esc(d.numero_texto) : '(borrador)'}`, `${esc(d.cliente?.nombre || '')}${d.cliente?.rif ? ' · ' + esc(d.cliente.rif) : ''}`) + `<div class="fc-ver">
    <div class="fc-ver-est">${fcEstado(d)}${d.control ? `<span>Control <b>${esc(d.control)}</b></span>` : ''}${d.fecha ? `<span>Emitida el <b>${esc(fcFecha(d.fecha))}</b></span>` : ''}${d.tasa_bcv ? `<span>Tasa BCV <b>${esc(NF.format(d.tasa_bcv))}</b></span>` : ''}${d.vence ? `<span>Vence <b>${esc(fcFecha(d.vence))}${d.vence_hora ? ' · ' + esc(d.vence_hora) : ''}</b></span>` : ''}${d.referencia ? `<span>Precios en ${d.referencia.moneda === 'EUR' ? '€' : 'US$'} · ${esc(d.referencia.nombre || '')} <b>${esc(NF.format(d.referencia.tasa))}</b></span>` : ''}${d.afecta ? `<span>Afecta la factura <b>${esc(d.afecta.numero)}</b></span>` : ''}</div>
    ${d.estado === 'ANULADA' ? `<p class="fc-aviso is-warn">${icon('warn')}<span>Anulada${d.motivo_anulacion ? ': ' + esc(d.motivo_anulacion) : ''}.</span></p>` : ''}
    <div class="tw"><table data-xt-vivo><thead><tr><th>Descripción</th><th class="n">Cant.</th><th class="n">Precio</th><th>Impuesto</th><th class="n">Total</th></tr></thead><tbody>${lineas}</tbody></table></div>
    <div class="fc-tot">${totRow('Subtotal', t.subtotal)}${totRow('IVA general', t.iva_general)}${totRow('IVA reducido', t.iva_reducido)}${totRow('IVA lujo', t.iva_lujo)}${totRow('IGTF', t.igtf)}<div class="is-total"><span>Total</span><b>${esc(fcMon(t.total_con_igtf ?? t.total, m))}</b></div>${t.total_bs != null && m !== 'VES' ? `<div><span>Equivalente en Bs</span><b>${esc(fcMon(t.total_bs, 'VES'))}</b></div>` : ''}</div>
    ${(d.notas_emitidas || []).length ? `<p class="fc-ayuda">Notas sobre esta factura: ${d.notas_emitidas.map(n => `${esc(FC_TIPO[n.tipo]?.[0])} ${esc(n.numero || '')} (${esc(fcMon(n.total, m))})`).join(' · ')}</p>` : ''}
    <div class="form-ft fc-acts">${acts.join('')}</div></div>`, {wide: true});
  const recargar = async (msg, abrir = d.uid) => { await fcCargar(true); closeModal(true); repaint(); if (msg) toast(msg); if (abrir) fcVer(abrir); };
  s.querySelectorAll('[data-a]').forEach(b => b.onclick = async () => {
    const a = b.dataset.a;
    try {
      if (a === 'editar') { closeModal(true); fcEditar(d); return; }
      if (a === 'imprimir' || a === 'copia') { fcImprimir(d.uid, a === 'copia'); return; }
      if (a === 'emitir') { busy(b, true, 'Emitiendo…'); const e = await agoraApi('workspace/facturas/emitir', {method: 'POST', body: {uid: d.uid}}); await recargar(`${FC_TIPO[e.tipo]?.[0]} N.° ${e.numero_texto} emitida.`); return; }
      if (a === 'borrar') { if (!confirm('¿Borrar este borrador? No gasta número.')) return; await agoraApi('workspace/facturas/doc?uid=' + encodeURIComponent(d.uid), {method: 'DELETE'}); await recargar('Borrador borrado.', null); return; }
      if (a === 'control') { closeModal(true); fcControl(d); return; }
      if (a === 'correo') { closeModal(true); fcCorreo(d); return; }
      if (a === 'anular' || a === 'NC' || a === 'ND') { closeModal(true); fcCorregir(d, a); return; }
    } catch (x) { busy(b, false); toast(x.message || 'No se pudo completar.'); }
  });
}
/* 2.20.0 · Enviar la factura por correo: el cliente recibe un enlace personal (60 días) para verla, imprimirla o guardarla en PDF.
   Sale desde la propia subcuenta (si no está conectada, por el Correo de Ágora). Abajo, a quién se envió y si ya la abrió. */
async function fcCorreo(d) {
  const nom = `${FC_TIPO[d.tipo]?.[0] || 'Factura'} N.° ${d.numero_texto || ''}`;
  const s = openModal(modalHead('Enviar por correo', esc(nom)) + `<form class="fc-correo">
    <label class="fld">Correo del cliente<input name="correo" type="email" maxlength="190" required value="${esc(d.cliente?.correo || '')}" placeholder="cliente@correo.com"></label>
    <p class="src">Le llega un enlace personal para ver la factura, imprimirla o guardarla en PDF. Vence en 60 días.</p>
    <p class="fld-err" role="alert"></p><div class="fc-envios"></div>
    <div class="form-ft"><button class="btn" type="button" data-close>Cancelar</button><button class="btn btn-cta" type="submit">${icon('send')}Enviar</button></div></form>`);
  const f = s.querySelector('form'), err = s.querySelector('.fld-err'), box = s.querySelector('.fc-envios');
  const fecha = iso => new Date(iso).toLocaleString('es-VE', {day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit'});
  const envios = async () => { try { const r = await agoraApi('workspace/facturas/envios?uid=' + encodeURIComponent(d.uid)); box.innerHTML = r.items.length ? `<p class="pz-l">Envíos anteriores</p><ul class="fc-env-l">${r.items.map(x => `<li><b>${esc(x.correo)}</b><span>${esc(fecha(x.fecha))}</span><span class="sc ${x.visto ? 'sc-ok' : 'sc-gray'}">${x.visto ? `Abierta ${esc(fecha(x.visto))}` : 'Sin abrir'}</span></li>`).join('')}</ul>` : ''; } catch {} };
  envios();
  f.onsubmit = async e => {
    e.preventDefault(); const b = f.querySelector('[type=submit]'); busy(b, true, 'Enviando…'); err.textContent = '';
    try {
      const r = await agoraApi('workspace/facturas/enviar', {method: 'POST', body: {uid: d.uid, correo: f.correo.value.trim()}});
      busy(b, false);
      if (r.enviado) { closeModal(); toast(`${nom} enviada a ${r.correo}.`); return; }
      err.textContent = r.message;
      box.insertAdjacentHTML('afterbegin', `<div class="secret link"><small>Enlace para el cliente</small><code>${esc(r.enlace)}</code><div class="row"><button class="btn btn-sm btn-tint" type="button" data-copy="${esc(r.enlace)}">${icon('split')}Copiar enlace</button></div></div>`);
    } catch (x) { busy(b, false); err.textContent = x.message; }
  };
}
async function fcImprimir(uid, copia) {
  let h; try { h = (await agoraApi(`workspace/facturas/ver?uid=${encodeURIComponent(uid)}${copia ? '&copia=1' : ''}`)).html; } catch (x) { toast(x.message || 'No se pudo preparar la impresión.'); return; }
  const s = openModal(modalHead(copia ? 'Copia' : 'Imprimir', 'Usa «Imprimir» y elige «Guardar como PDF» para tener el archivo.') + `<div class="fc-print"><iframe title="Documento" sandbox="allow-same-origin allow-modals"></iframe></div><div class="form-ft"><button type="button" class="btn" data-close>Cerrar</button><button type="button" class="btn btn-cta" data-print>${icon('download')}Imprimir</button></div>`, {wide: true});
  const fr = s.querySelector('iframe'); fr.srcdoc = h;
  s.querySelector('[data-print]').onclick = () => { try { fr.contentWindow.focus(); fr.contentWindow.print(); } catch { toast('Tu navegador no dejó imprimir desde aquí.'); } };
}
function fcControl(d) {
  const s = openModal(modalHead('Número de control', `Factura N.° ${esc(d.numero_texto)}. Escribe el número que asignó la imprenta digital. Una vez registrado no se cambia.`) + `<form class="form" novalidate>
    <label class="fld">Número de control<input name="control" placeholder="00-00000123" maxlength="12" autocomplete="off"></label>
    <label class="fld">Fecha y hora de asignación (opcional)<input name="asignado" type="datetime-local"></label>
    <p class="fld-err" role="alert"></p><div class="form-ft"><button type="button" class="btn" data-close>Cancelar</button><button class="btn btn-cta" type="submit">Registrar</button></div></form>`);
  const f = s.querySelector('form');
  f.onsubmit = async e => { e.preventDefault(); const b = f.querySelector('[type=submit]'); busy(b, true, 'Registrando…');
    try { await agoraApi('workspace/facturas/control', {method: 'POST', body: {uid: d.uid, control: f.control.value, asignado: f.asignado.value ? f.asignado.value.replace('T', ' ') + ':00' : ''}}); await fcCargar(true); closeModal(); repaint(); toast('Número de control registrado.'); }
    catch (x) { busy(b, false); f.querySelector('.fld-err').textContent = x.message; } };
}
/** Anular, o corregir con nota de crédito o débito: siempre con motivo escrito (queda en la auditoría). */
function fcCorregir(d, a) {
  const titulo = a === 'anular' ? 'Anular el documento' : a === 'NC' ? 'Nota de crédito' : 'Nota de débito';
  const ayuda = a === 'anular' ? 'El documento conserva su número y queda marcado como anulado. Esto no se deshace.' : a === 'NC' ? 'Descuenta de la factura (devoluciones, descuentos, errores a favor del cliente).' : 'Suma a la factura (intereses, recargos, diferencias).';
  const s = openModal(modalHead(titulo, `${esc(FC_TIPO[d.tipo]?.[0])} N.° ${esc(d.numero_texto)} · ${esc(ayuda)}`) + `<form class="form ag-cobros-form" novalidate>
    ${a !== 'anular' ? `<div class="fc-fila3"><label class="fld fc-cli-n">Concepto<input name="desc" maxlength="500" value="${a === 'NC' ? 'Ajuste a la factura ' : 'Recargo sobre la factura '}${esc(d.numero_texto)}"></label><label class="fld">Monto (${esc(d.moneda)})<input name="monto" inputmode="decimal" placeholder="0,00"></label><label class="fld">Impuesto<select name="imp">${FC_IMP.map(([v, t]) => `<option value="${v}">${t}</option>`).join('')}</select></label></div>` : ''}
    <label class="fld">Motivo<textarea name="motivo" rows="2" maxlength="400" placeholder="Explica por qué. Queda en la auditoría."></textarea></label>
    <p class="fld-err" role="alert"></p><div class="form-ft"><button type="button" class="btn" data-close>Cancelar</button><button class="btn ${a === 'anular' ? 'fc-peligro' : 'btn-cta'}" type="submit">${a === 'anular' ? 'Anular' : 'Emitir la nota'}</button></div></form>`);
  const f = s.querySelector('form'), err = s.querySelector('.fld-err');
  f.onsubmit = async e => {
    e.preventDefault(); err.textContent = '';
    if (f.motivo.value.trim().length < 5) { err.textContent = 'Escribe el motivo (al menos 5 caracteres).'; f.motivo.focus(); return; }
    const b = f.querySelector('[type=submit]');
    try {
      let r;
      if (a === 'anular') { busy(b, true, 'Anulando…'); r = await agoraApi('workspace/facturas/anular', {method: 'POST', body: {uid: d.uid, motivo: f.motivo.value.trim()}}); }
      else {
        const monto = agenciaLeerMonto(f.monto.value); if (!monto || !(Number(monto) > 0)) { err.textContent = 'Escribe el monto de la nota.'; f.monto.focus(); return; }
        busy(b, true, 'Emitiendo…'); r = await agoraApi('workspace/facturas/nota', {method: 'POST', body: {uid: d.uid, tipo: a, motivo: f.motivo.value.trim(), lineas: [{descripcion: f.desc.value.trim() || titulo, cantidad: 1, precio: monto, impuesto: f.imp.value}]}});
      }
      await fcCargar(true); closeModal(); repaint();
      toast(a === 'anular' ? 'Documento anulado.' : `${titulo} N.° ${r.numero_texto} emitida.`); fcVer(r.uid);
    } catch (x) { busy(b, false); err.textContent = x.message || 'No se pudo completar.'; }
  };
}

