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
/** 2.50.10 · Piezas de los formularios nuevos (Venta ganada, Venta perdida y la pregunta del convenio). Estilos en formularios.css. */
const VG_PASOS = [['Cliente', 'Datos de quien compra'], ['Producto y cobro', 'Qué compró y cómo paga'], ['Detalles', 'Vendedor, notas y campos'], ['Resumen', 'Revisar y registrar']];
/** Avance del teléfono: «2 de 4 · Producto y cobro», «Sigue: detalles». */
function vgCuenta(actual, total, lista = VG_PASOS) {
  const pasos = lista.slice(lista.length - total), sigue = pasos[actual]?.[0];
  return `<div class="vg-cuenta-b" aria-hidden="true">${Array.from({length: total}, (_, i) => `<span class="${i < actual ? 'on' : ''}"></span>`).join('')}</div>
    <p><b>${actual} de ${total} · ${esc(pasos[actual - 1][0])}</b><span>${sigue ? `Sigue: ${esc(sigue.toLowerCase())}` : 'Último paso'}</span></p>`;
}
const VF_VISTO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m5.500 12.500 4.300 4.300 8.700-9.300"/></svg>';
/** Pasos de la izquierda en el escritorio. `valores[i]` es lo ya llenado; `ir[i]` el número de paso del formulario (null = no se puede volver). */
const vgRiel = (actual, total, valores = [], ir = [], lista = VG_PASOS) => lista.slice(lista.length - total).map(([t, pista], i) => `<li><button type="button" class="vf-pa ${i === actual ? 'is-on' : i < actual ? 'is-done' : ''}" ${ir[i] == null ? 'disabled' : `data-ir="${ir[i]}"`} ${i === actual ? 'aria-current="step"' : ''}><i aria-hidden="true">${i < actual ? VF_VISTO : i + 1}</i><span><b>${t}</b><small>${esc(valores[i] || pista)}</small></span></button></li>`).join('');
const vfX = `<button class="vf-x" type="button" data-close aria-label="Cerrar">${icon('plus')}</button>`;
const vfCab = (t, sub = '') => `<header class="vf-cab"><div><h2>${t}</h2>${sub ? `<p>${sub}</p>` : ''}</div>${vfX}</header>`;
/** Marco de la venta: pasos a la izquierda (escritorio) y avance arriba (teléfono). */
const vfMarco = ({titulo, sub = '', actual = 0, pasos = vgPasosDe(ESPACIO?.formatoVenta), total = pasos.length, valores, ir, cerrar = 'Cancelar', nota = '', cuerpo, pie = ''}) => `<aside class="vf-riel"><h2>${titulo}</h2><p>${sub}</p><ol data-vg-riel>${vgRiel(actual, total, valores, ir, pasos)}</ol>${nota ? `<p class="vf-nota vf-pie">${nota}</p>` : ''}</aside>
  <div class="vf-cuerpo"><header class="vf-cab"><div><h2 class="vf-tel">${titulo}</h2><p class="vf-tel">${sub}</p><h3 class="vf-pc" data-vg-titulo tabindex="-1">${pasos.slice(pasos.length - total)[actual][0]}</h3></div><button class="vf-b vf-s vf-tel" type="button" data-close>${cerrar}</button><button class="vf-x vf-pc" type="button" data-close aria-label="Cerrar">${icon('plus')}</button></header>
    <div class="vg-cuenta" data-vg-cuenta>${vgCuenta(actual + 1, total, pasos)}</div>
    <div class="vf-cu">${cuerpo}</div>${pie}</div>`;
const VF_ESPERA = '<span class="vf-esq c"></span><span class="vf-esq"></span><span class="vf-esq"></span><span class="vf-esq"></span>';
const vfError = m => `<p class="fld-err" role="alert">${esc(m)}</p><div class="vf-ft"><button class="vf-b" type="button" data-close>Cerrar</button></div>`;
/** Opción de una lista (oportunidades): nombre, etapa y monto. */
const vfOp = (valor, t, sub, monto, on) => `<label class="vf-op"><input type="radio" name="op" value="${esc(valor)}" ${on ? 'checked' : ''}><span><b>${esc(t)}</b><small>${esc(sub)}</small></span>${monto ? `<strong>${esc(monto)}</strong>` : ''}</label>`;
const vfOportunidad = (o, on) => vfOp(o.id, o.name || 'Oportunidad sin nombre', o.stageName || 'Oportunidad abierta', Number(o.monetaryValue) > 0 ? vgMonto(o.monetaryValue, ESPACIO?.moneda || 'USD') : '', on);
const VF_MES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const vfDia = ymd => { const [y, m, d] = String(ymd).slice(0, 10).split('-'); return `${+d} ${VF_MES[m - 1] || ''} ${y}`; };
/** Plan de cobros como un recibo: fecha … monto, y el total. Con muchos cobros se ven los primeros. */
function vfRecibo(pl, {moneda, max = 3, sinFin = false, cada = 'mes'}) {
  const linea = (a, b, c = '') => `<p class="${c}"><span>${a}</span><i aria-hidden="true"></i><b>${b}</b></p>`, n = pl.length > max + 1 ? max : pl.length, resto = pl.length - n;
  return `<div class="vf-rb">${pl.slice(0, n).map(x => linea(vfDia(x.fecha), esc(vgMonto(x.monto, moneda)))).join('')}${sinFin ? `<p class="vf-mas">Sigue cada ${esc(cada)}, sin fecha de fin.</p>`
    : (resto ? `<p class="vf-mas">Y ${resto} cobros más. El último, el ${vfDia(pl[pl.length - 1].fecha)}.</p>` : '') + linea('Total', esc(vgMonto(pl.reduce((t, x) => t + x.monto, 0), moneda)), 'vf-tot')}</div>`;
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
/* 2.50.20 · «¿Venta ganada?» (chat y ficha): ya no se pregunta qué oportunidad. Se usa la abierta del contacto y, si no tiene,
   se abre una al registrar (pedido del usuario). Nada cambia en la cuenta hasta «Registrar venta». Con varias abiertas entra la
   más reciente y se puede cambiar en el primer paso. */
const vgReq = () => (crypto.randomUUID?.() || String(Date.now()) + Math.random()).replace(/[^A-Za-z0-9]/g, '').slice(0, 40);
const vgListas = x => Array.isArray(x) ? x : (x?.items || []);
const vgSinCerrar = l => vgListas(l).filter(o => !['won', 'lost', 'abandoned'].includes(o.status));
/** Oportunidades abiertas del contacto, la que toca y el embudo donde se abriría una nueva (el último que usó el contacto). */
async function vgBuscar(connection, donde, ganar) {
  const q = encodeURIComponent, [found, pipes] = await Promise.all([
    agoraApi(`workspace/opportunities?connectionId=${q(connection)}&${donde}${ganar ? '&paraGanar=1' : ''}`), agoraApi(`workspace/pipelines?connectionId=${q(connection)}`)]);
  const abiertas = vgSinCerrar(found.items), embudos = vgListas(pipes.pipelines), previo = vgListas(found.items).find(o => embudos.some(p => p.id === o.pipelineId));
  return {abiertas, embudos, elegida: abiertas.find(o => o.id === found.active?.id) || abiertas[0] || null, embudo: previo?.pipelineId || embudos[0]?.id || ''};
}
/** Abre la oportunidad nueva. Si la cuenta responde que ya hay una abierta en ese embudo, usa esa. */
async function vgAbrirOportunidad({connection, contactId, donde, embudo, nombre, status = 'open'}) {
  if (!embudo) throw new Error('Esta cuenta no tiene embudos donde guardar la oportunidad.');
  const q = encodeURIComponent;
  try {
    const r = await agoraApi(`workspace/opportunity/new?connectionId=${q(connection)}&contactId=${q(contactId)}`, {method: 'POST', body: {name: nombre.slice(0, 190), pipelineId: embudo, status, requestId: vgReq()}});
    const id = r?.opportunity?.id || r?.id; if (id) return id;
    throw new Error('La cuenta no confirmó la oportunidad nueva. Intenta de nuevo.');
  } catch (x) {
    if (x.code !== 'opportunity_duplicate') throw x;
    const otra = vgSinCerrar((await agoraApi(`workspace/opportunities?connectionId=${q(connection)}&${donde}&paraGanar=1&refresh=1`)).items).filter(o => o.pipelineId === embudo);
    if (otra.length === 1) return otra[0].id;
    throw x;
  }
}
window.agoraGanar = async function ({connection, conversationId, contactId, nombre = '', alTerminar} = {}) {
  const donde = conversationId ? 'conversationId=' + encodeURIComponent(conversationId) : 'contactId=' + encodeURIComponent(contactId || '');
  const s = openModal(`<div class="vg-cargando vf-in" aria-busy="true">${vfMarco({titulo: 'Venta ganada', sub: esc(nombre), cuerpo: VF_ESPERA})}</div>`, {cls: 'vf vf-venta vg-modal'}), ventana = s.firstElementChild;
  ventana.setAttribute('aria-label', 'Venta ganada');
  let b; try { b = await vgBuscar(connection, donde, true); }
  catch (e) { if (s.isConnected) ventana.innerHTML = `<div class="vf-in">${vfMarco({titulo: 'Venta ganada', cuerpo: '', pie: vfError(e.message)})}</div>`; return; }
  if (!s.isConnected) return;
  const via = {connection, contactId, donde, nombre, alTerminar, ...b};
  if (!moduleAllowed('ventas') || !puedeMod('ventas', 'crear')) return vgSoloGanar(via);
  vgAbrir(b.elegida?.id || '', {nueva: true, via});
};
/** Sin acceso a Ventas no hay formulario: se confirma y la oportunidad queda ganada. */
function vgSoloGanar(via) {
  const s = openModal(vfCab('¿Marcar la venta como ganada?', esc(via.nombre || 'Este contacto')) + `<form class="vgw-solo" novalidate><div class="vf-cu"><p class="vf-nota">${via.elegida ? `Se marca ganada la oportunidad <b>${esc(via.elegida.name || 'sin nombre')}</b>.` : 'Se abre una oportunidad nueva para este contacto y queda ganada.'}</p></div>
    <p class="fld-err" role="alert"></p><div class="vf-ft"><button class="vf-b" type="button" data-close>Cancelar</button><button class="vf-b vf-p" type="submit">Marcar ganada</button></div></form>`, {cls: 'vf vf-hoja'});
  const f = s.querySelector('form');
  f.onsubmit = async e => {
    e.preventDefault(); const b = f.querySelector('[type=submit]'), err = f.querySelector('.fld-err'); err.textContent = ''; busy(b, true, 'Guardando…');
    try {
      const id = via.elegida?.id || await vgAbrirOportunidad({...via, nombre: 'Venta · ' + (via.nombre || 'contacto')}); via.elegida ||= {id};
      VG.abiertas.add(id); // sin formulario de venta
      await agoraApi(`workspace/opportunity/edit?connectionId=${encodeURIComponent(via.connection)}&opportunityId=${encodeURIComponent(id)}`, {method: 'POST', body: {status: 'won', requestId: vgReq()}});
      closeModal(); toast('Venta marcada como ganada.'); window.dispatchEvent(new Event('agora:opportunity-edited')); try { via.alTerminar?.(); } catch { /* la pantalla se refresca sola */ }
    } catch (x) { busy(b, false); err.textContent = x.message; }
  };
}
/* 2.21.0 · «Lead perdido» (Bandeja, junto a «¿Venta ganada?»). Ventana de confirmación: se elige la oportunidad del contacto
   (o se crea una si no hay abiertas), se puede escribir el motivo (queda como observación del contacto) y la oportunidad queda
   como perdida en la cuenta. Se puede recuperar después desde Oportunidades. */
window.agoraPerder = async function ({connection, conversationId, contactId, nombre = '', alTerminar} = {}) {
  const q = x => encodeURIComponent(x || '');
  const s = openModal(vfCab('¿Dar el lead por perdido?', esc(nombre || 'Este contacto')) + `<div class="vgw"><div class="vf-cu" aria-busy="true">${VF_ESPERA}</div></div>`, {cls: 'vf vf-hoja'});
  s.firstElementChild.setAttribute('aria-label', 'Dar el lead por perdido');
  const caja = s.querySelector('.vgw');
  // 2.50.20: se da por perdida la oportunidad abierta; solo se pregunta cuál si hay varias.
  let b; try { b = await vgBuscar(connection, 'conversationId=' + q(conversationId), true); } catch (e) { caja.innerHTML = vfError(e.message); return; }
  const {abiertas, embudo} = b, elegida = b.elegida?.id || 'new';
  const MOTIVOS = ['No respondió', 'Sin presupuesto', 'Eligió otra opción', 'No es el momento'];
  caja.innerHTML = `<form class="vgw-form lost-form" novalidate><div class="vf-cu">
    <p class="vf-nota">Queda como <b>perdida</b> y sale de los leads en curso. Puedes recuperarla después desde la ficha del contacto.</p>
    ${abiertas.length > 1 ? `<div class="vf-ops" role="radiogroup" aria-label="Oportunidad">${abiertas.map(o => vfOportunidad(o, o.id === elegida)).join('')}</div>` : abiertas.length ? `<p class="vf-nota vf-oport">Oportunidad <b>${esc(abiertas[0].name || 'sin nombre')}</b></p>` : ''}
    <div class="fld"><label class="fld-l" for="lost-motivo">Motivo <em>Opcional</em></label><div class="vf-chips" role="group" aria-label="Motivos frecuentes">${MOTIVOS.map(m => `<button type="button" class="vf-chip" data-motivo="${m}" aria-pressed="false">${m}</button>`).join('')}</div>
      <textarea id="lost-motivo" name="motivo" rows="2" maxlength="500" placeholder="Cuenta qué pasó, si quieres"></textarea></div></div>
    <p class="fld-err" role="alert"></p>
    <div class="vf-ft"><button class="vf-b" type="button" data-close>Cancelar</button><button class="vf-b vf-p" type="submit">Dar por perdido</button></div></form>`;
  const form = caja.querySelector('form'), err = form.querySelector('.fld-err');
  // El motivo rápido escribe en el mismo texto: se puede completar, cambiar o quitar sin perder lo escrito.
  const chips = [...form.querySelectorAll('[data-motivo]')], motivoDe = t => MOTIVOS.find(m => t.startsWith(m + '.')) || '';
  const pintarMotivo = () => { const m = motivoDe(form.motivo.value); chips.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.motivo === m))); };
  chips.forEach(b => { b.onclick = () => { const antes = motivoDe(form.motivo.value), texto = form.motivo.value.slice(antes ? antes.length + 1 : 0).trim(), m = b.dataset.motivo; form.motivo.value = (antes === m ? texto : `${m}. ${texto}`.trim()).slice(0, 500); pintarMotivo(); }; });
  form.motivo.addEventListener('input', pintarMotivo);
  (form.querySelector('[name=op]:checked') || chips[0]).focus({preventScroll: true});
  form.onsubmit = async e => {
    e.preventDefault();
    const op = form.querySelector('[name=op]:checked')?.value || elegida;
    if (op === 'new' && !embudo) { err.textContent = 'Esta cuenta no tiene embudos donde registrar el lead.'; return; }
    const ruta = op === 'new' ? `workspace/opportunity/new?connectionId=${q(connection)}&contactId=${q(contactId)}` : `workspace/opportunity/edit?connectionId=${q(connection)}&opportunityId=${q(op)}`;
    const cuerpo = op === 'new' ? {name: 'Lead · ' + (nombre || 'contacto'), pipelineId: embudo, status: 'lost'} : {status: 'lost'};
    const boton = form.querySelector('[type=submit]'); busy(boton, true, 'Guardando…'); err.textContent = '';
    try {
      await agoraApi(ruta, {method: 'POST', body: {...cuerpo, requestId: vgReq()}});
      const motivo = form.motivo.value.trim();
      if (motivo && conversationId) { try { await agoraApi(`workspace/activity/note?connectionId=${q(connection)}&conversationId=${q(conversationId)}`, {method: 'POST', body: {body: 'Lead perdido: ' + motivo, requestId: vgReq()}}); } catch { /* el lead ya quedó perdido; la nota es un extra */ } }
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
  if (['si_no', 'sino', 'booleano', 'boolean', 'casilla'].includes(t)) return `<label class="vf-ck"><input type="checkbox" name="${n}" ${v === 'Sí' || v === true ? 'checked' : ''}><span>${esc(c.nombre)}</span></label>`;
  if (['lista', 'opciones', 'select', 'seleccion'].includes(t) && c.opciones.length) return `<label class="fld"><span class="fld-l">${esc(c.nombre)}${req}</span><select name="${n}" ${c.requerido ? 'required' : ''}><option value="">Elige…</option>${c.opciones.map(o => { const val = typeof o === 'object' ? (o.valor ?? o.value ?? o.nombre) : o; return `<option ${String(val) === String(v) ? 'selected' : ''}>${esc(val)}</option>`; }).join('')}</select><small class="vg-err" data-err="${n}"></small></label>`;
  if (['texto_largo', 'parrafo', 'textarea', 'nota'].includes(t)) return `<label class="fld bx-wide-f"><span class="fld-l">${esc(c.nombre)}${req}</span><textarea name="${n}" rows="2" maxlength="1000" ${c.requerido ? 'required' : ''}>${esc(v)}</textarea><small class="vg-err" data-err="${n}"></small></label>`;
  const tipo = ['fecha', 'date'].includes(t) ? 'date' : ['correo', 'email'].includes(t) ? 'email' : 'text';
  const modo = ['numero', 'número', 'monto', 'number', 'moneda'].includes(t) ? ' inputmode="decimal"' : ['telefono', 'teléfono', 'phone'].includes(t) ? ' inputmode="tel"' : '';
  return `<label class="fld"><span class="fld-l">${esc(c.nombre)}${req}</span><input type="${tipo}" name="${n}"${modo} maxlength="1000" value="${esc(v)}" ${c.requerido ? 'required' : ''}><small class="vg-err" data-err="${n}"></small></label>`;
}

/** `via` (2.50.20) llega desde «¿Venta ganada?»: la oportunidad sigue abierta, o todavía no existe, hasta registrar la venta. */
async function vgAbrir(oportunidadId, {nueva = false, ventaId = null, via = null} = {}) {
  if (!oportunidadId && !ventaId && !via) return;
  const titulo = ventaId ? 'Editar venta' : 'Venta ganada', viene = !!(modal && modal.querySelector('.vg-cargando')), salir = nueva && !via ? 'Completar después' : 'Cancelar';
  const espera = cuerpo => `<div class="vf-in">${vfMarco({titulo, sub: '', actual: 0, cerrar: salir, cuerpo, pie: ''})}</div>`;
  const s = openModal(`<div class="vg-cargando vf-in" aria-busy="true">${espera(VF_ESPERA)}</div>`, {cls: 'vf vf-venta vg-modal'}), ventana = s.firstElementChild;
  ventana.setAttribute('aria-label', titulo); s.classList.toggle('vf-sigue', viene);
  let guardada = false, ctx, campos;
  // Cerrar sin guardar (X, Esc o "Completar después"): la oportunidad queda "venta por completar".
  const layer = s.parentNode;
  const vigia = new MutationObserver(() => {
    if (s.isConnected) return; vigia.disconnect();
    if (!guardada && nueva && !via && ctx && !ctx.venta && !ctx.enCuenta) vgPendiente(ctx.oportunidad, s); // 2.9.0: con la cuenta, las ganadas sin venta salen solas en «por completar»
  });
  if (layer) vigia.observe(layer, {childList: true});
  // Un clic fuera no borra lo escrito.
  s.addEventListener('click', e => { if (e.target === s) { e.stopPropagation(); ventana.classList.add('vg-sacude'); setTimeout(() => ventana.classList.remove('vg-sacude'), 400); } });
  try {
    [ctx, campos] = await Promise.all([agoraApi('workspace/ventas/contexto?' + (ventaId ? 'ventaId=' + encodeURIComponent(ventaId) : !oportunidadId ? 'contactoId=' + encodeURIComponent(via.contactId || '') : 'oportunidadId=' + encodeURIComponent(oportunidadId))), vgCampos()]);
  } catch (x) {
    if (!s.isConnected) return;
    ventana.innerHTML = espera(`<p class="vf-nota"><b>No se pudo abrir el formulario.</b> ${esc(x.message)}</p>${nueva && !via ? '<p class="vf-nota">La oportunidad quedó ganada. Puedes completar la venta luego desde Ventas.</p>' : ''}`);
    return;
  }
  if (!s.isConnected) return;
  if (ctx.venta && !ventaId) { nueva = false; ventaId = ctx.venta.id; ventana.setAttribute('aria-label', 'Editar venta'); }
  vgFormulario(s, ctx, campos, {ventaId, nueva, via, alGuardar: () => { guardada = true; }});
}

function vgFormulario(s, ctx, campos, {ventaId, nueva, via, alGuardar}) {
  const op = ctx.oportunidad || {}, ct = ctx.contacto || {}, v = ctx.venta, perfil = ctx.perfil || ESPACIO?.perfil || {};
  const productos = (ctx.catalogo?.productos || []).filter(p => p.activo !== false || p.id === v?.productoId);
  const sinVend = !!(v && !v.vendedorId); // 2.8.14: venta cargada por Excel con el vendedor escrito (sin usuario)
  const rubros = ctx.catalogo?.rubros || [];
  const clave = op.id || 'contacto:' + (ct.id || ''), borr = (!v && VG.borrador[clave]) || null;
  const prodPorNombre = productos.find(p => norm(op.name || '').includes(norm(p.nombre)));
  const p0 = v ? productos.find(p => p.id === v.productoId) : (prodPorNombre || (productos.length === 1 ? productos[0] : undefined)); // 2.50.20 · sin coincidencia no se elige uno al azar
  const c = v?.cliente || {nombre: ct.name || [ct.firstName, ct.lastName].filter(Boolean).join(' ') || op.contactName || '', documento: ct.documento || '', correo: ct.email || '', telefono: ct.phone || '', direccion: [ct.address1, ct.city].filter(Boolean).join(', '), empresa: ct.companyName || ''};
  const valorOp = Number(op.monetaryValue) > 1 ? Number(op.monetaryValue) : 0;
  const ini = v ? {...v, fechaInicio: v.fechaInicio || v.fecha, frecuencia: v.frecuencia || 'mensual', cantidad: v.cantidad || 1} : {cobro: p0?.cobro || 'recurrente', monto: p0 && !(valorOp && !prodPorNombre) ? p0.precio : (valorOp || p0?.precio || ''), moneda: p0?.moneda || ESPACIO?.moneda || 'USD', frecuencia: p0?.frecuencia || perfil.frecuencia || 'mensual', cuotas: p0?.cobro === 'recurrente' ? p0?.duracion : 1, cantidad: 1, fechaInicio: vgHoy(), diaCobro: perfil.diaCobro || '', vendedorId: op.ownerId || ctx.yo, notas: '', fecha: vgHoy()};
  const puedeRenombrar = !v && ctx.puedeRenombrarContacto === true;
  const conObservacionesConvenio = plContrato() === 'asocim' && moduleAllowed('convenios') && puedeMod('convenios', 'crear');
  const cf = Object.fromEntries((Array.isArray(v?.customFields) ? v.customFields : []).map(x => [x.clave ?? x.id, x.valor ?? x.value]));   // 2.1.17: también acepta {id,value} de Migración
  const grupos = [...rubros.map(r => [r.nombre, productos.filter(p => p.rubroId === r.id)]), ['Sin rubro', productos.filter(p => !rubros.some(r => r.id === p.rubroId))]].filter(([, l]) => l.length);
  const opcionesProd = grupos.map(([g, l]) => `<optgroup label="${esc(g)}">${l.map(p => `<option value="${esc(p.id)}" ${p.id === p0?.id ? 'selected' : ''}>${esc(p.nombre)}${p.codigo ? ' · ' + esc(p.codigo) : ''}</option>`).join('')}</optgroup>`).join('');
  const vendedores = ctx.vendedores || [];
  // 2.50.24 · El producto se elige de los creados en Productos y servicios; no se escribe.
  const prodSuelto = v && !p0 ? String(v.producto || '').trim() : '', prodReq = ctx.formato?.id === 'streamingnet';
  const prodAyuda = !productos.length ? 'Todavía no hay productos creados. Se crean en Productos y servicios.' : prodSuelto ? `Esta venta tiene escrito «${prodSuelto}», que no está en tu lista. Elige el que corresponde.` : '';
  const prodCampo = `<label class="fld"><span class="fld-l">Producto o servicio${prodReq ? ' <span class="req" aria-hidden="true">*</span>' : ' <em>Opcional</em>'}</span><select name="productoId" ${productos.length ? '' : 'disabled'}><option value="">${productos.length ? (prodReq || prodSuelto ? 'Elige un producto' : 'Sin producto') : 'No hay productos creados'}</option>${opcionesProd}</select><small class="vg-err" data-err="productoId"></small></label>`;
  const fld = (name, label, value, {req, type = 'text', ph = '', max = 190, modo = '', ayuda = '', cls = '', si = ''} = {}) => `<label class="fld ${cls}" ${si ? `data-si="${si}"` : ''}><span class="fld-l">${label}${req ? ' <span class="req" aria-hidden="true">*</span>' : ''}</span><input name="${name}" type="${type}" maxlength="${max}" ${modo ? `inputmode="${modo}"` : ''} value="${esc(value ?? '')}" placeholder="${esc(ph)}" ${req ? 'required' : ''} autocomplete="off">${ayuda ? `<small class="vg-ayuda">${ayuda}</small>` : ''}<small class="vg-err" data-err="${name}"></small></label>`;
  const sel = (name, label, opciones, {cls = '', si = '', attr = '', ayuda = ''} = {}) => `<label class="fld ${cls}" ${si ? `data-si="${si}"` : ''}><span class="fld-l">${label}</span><select name="${name}" ${attr}>${opciones}</select>${ayuda ? `<small class="vg-ayuda">${ayuda}</small>` : ''}</label>`;
  const pie = nueva && via ? (op.id ? 'La oportunidad se marca ganada al registrar la venta.' : 'Al registrar la venta se abre la oportunidad y queda ganada.') : nueva ? 'Si lo dejas para después, la oportunidad sigue ganada y te queda una tarea para completarla.' : 'Los cobros ya pagados se conservan.';
  // 2.50.21 · Cada subcuenta tiene su formulario: el general o el de StreamingNet (general + datos de su planilla).
  const sn = ctx.formato?.id === 'streamingnet' ? snFormato({campos: ctx.formato.campos, v, ct, c, fld}) : null, pasos = vgPasosDe(ctx.formato?.id);
  const total = pasos.length, ult = total - 1, indices = pasos.map((_, i) => i), nCobro = sn ? 2 : 1, nDetalles = ult - 1, titulo = ventaId ? 'Editar venta' : 'Venta ganada', cerrar = nueva && !via ? 'Completar después' : 'Cancelar', cambiar = !v && via?.abiertas.length > 1;

  const oport = `${op.name ? `<div class="vf-oport"><p class="vf-nota">Oportunidad <b>${esc(op.name)}</b>${v ? `. Venta registrada el ${esc(vgFecha(v.fecha))}.` : op.status === 'won' ? ', ganada.' : ''}</p>${cambiar ? '<button type="button" class="vf-b vf-s" data-vg-otra>Cambiar</button>' : ''}</div>${cambiar ? `<div class="vf-ops" data-vg-ops hidden role="radiogroup" aria-label="Oportunidad">${via.abiertas.map(o => vfOportunidad(o, o.id === op.id)).join('')}</div>` : ''}` : ''}`;
  const renombrar = puedeRenombrar ? '<label class="vf-ck"><input type="checkbox" name="actualizarNombreContacto" checked><span>Actualizar el nombre en la ficha del contacto<small>Desmárcalo si la venta es de un titular o representante distinto.</small></span></label>' : '';
  const cuerpo = `<section class="vf-paso-c" data-paso="0">
      ${sn ? sn.cliente(oport, renombrar) : `${oport}${fld('nombre', 'Nombre y apellido', c.nombre, {req: true, ph: 'Nombre del cliente'})}
      ${renombrar}
      <div class="vf-dos">${fld('documento', 'Cédula o RIF', c.documento, {ph: 'V-12345678', max: 40})}${fld('telefono', 'Teléfono', c.telefono, {ph: '+58 414 0000000', max: 40, modo: 'tel'})}</div>
      ${fld('correo', 'Correo', c.correo, {type: 'email', ph: 'nombre@correo.com', max: 254, modo: 'email'})}
      ${fld('direccion', 'Dirección', c.direccion, {max: 254, ph: 'Calle, ciudad'})}
      ${fld('empresa', 'Empresa', c.empresa, {ph: 'Opcional'})}`}
      <p class="vf-nota vf-chica">${ct.id ? `Datos iniciales de la ficha de <b>${esc(ct.name || 'el contacto')}</b>.` : 'Se guardan en la ficha del contacto.'}</p>
      <p class="vf-nota vf-chica vf-tel">${pie}</p>
    </section>
    ${sn ? `<section class="vf-paso-c" data-paso="1" hidden>${sn.direccion}</section>` : ''}
    <section class="vf-paso-c" data-paso="${nCobro}" hidden>
      <div class="vf-prod">${prodCampo}<small class="vg-ayuda" data-prod-info></small></div>
      <div><div class="vf-seg" role="radiogroup" aria-label="Sistema de cobro">${['recurrente', 'unico', 'venta'].map(id => `<label><input type="radio" name="cobro" value="${id}" ${ini.cobro === id ? 'checked' : ''}><span>${VG_COBRO[id][0]}</span></label>`).join('')}</div><small class="vg-ayuda" data-cobro-ayuda></small></div>
      <div class="vf-cobro">${fld('monto', 'Monto', ini.monto !== '' && ini.monto != null ? NF.format(Number(ini.monto)) : '', {req: true, ph: '0,00', modo: 'decimal', max: 16, ayuda: '<span data-monto-ayuda></span>', cls: 'vf-monto'})}
        ${sel('moneda', 'Moneda', ['USD', 'VES', 'EUR'].map(m => `<option ${m === ini.moneda ? 'selected' : ''}>${m}</option>`).join(''), {cls: 'vf-mon'})}
        ${sel('frecuencia', 'Frecuencia', VG_FREC.map(([id, t]) => `<option value="${id}" ${(ini.frecuencia || 'mensual') === id ? 'selected' : ''}>${t}</option>`).join(''), {si: 'periodo'})}
        ${fld('cuotas', '<span data-cuotas-l>Número de cobros</span>', ini.cuotas ?? '', {modo: 'numeric', max: 3, ph: 'Vacío = sin fin', si: 'periodo', cls: 'vf-cuo'})}
        ${fld('cantidad', 'Cantidad', ini.cantidad || 1, {modo: 'numeric', max: 6, si: 'venta'})}<span class="vf-stock" data-stock data-si="venta"></span></div>
      ${valorOp && !ctx.sinOportunidad ? `<div class="vf-valor"><span>Valor de la oportunidad: <b>${esc(vgMonto(valorOp, ini.moneda))}</b></span><button type="button" class="vf-b vf-s" data-usar-valor>Usar este valor</button></div>` : ''}
      <div class="vf-fin"><div class="vf-dos">${fld('fechaInicio', 'Fecha de inicio', ini.fechaInicio, {req: true, type: 'date', max: 10})}${fld('diaCobro', 'Día de cobro', ini.diaCobro ?? '', {modo: 'numeric', max: 2, ph: '1 a 28', ayuda: perfil.diaCobro ? `El de la subcuenta es el ${esc(perfil.diaCobro)}.` : ''})}</div>
      <div data-eq role="status"></div></div>${sn ? sn.servicio : ''}
    </section>
    ${sn ? `<section class="vf-paso-c" data-paso="3" hidden>${sn.equipo}</section>` : ''}
    <section class="vf-paso-c" data-paso="${nDetalles}" hidden>
      ${sn ? sn.contrato : ''}
      <div class="vf-dos vf-vend">${sel('vendedorId', 'Vendedor', (sinVend ? `<option value="" selected>${esc(v.vendedor || 'Sin vendedor')} · como vino del Excel</option>` : '') + (vendedores.map(u => `<option value="${esc(u.id)}" ${String(u.id) === String(ini.vendedorId) ? 'selected' : ''}>${esc(u.name)}</option>`).join('') || '<option value="">Tú</option>'), {attr: ctx.puedeCambiarVendedor ? '' : 'disabled', ayuda: ctx.puedeCambiarVendedor ? '' : 'Es quien tiene la oportunidad.'})}
        ${fld('fecha', sn ? 'Fecha de contrato' : 'Fecha de la venta', ini.fecha || vgHoy(), {type: 'date', max: 10, req: true})}</div>
      <label class="fld"><span class="fld-l">${sn ? 'Observaciones <span class="req" aria-hidden="true">*</span>' : 'Notas'}</span><textarea name="notas" rows="2" maxlength="2000" placeholder="${sn ? 'Referencia del pago, factibilidad, instalación, coordenadas…' : 'Acuerdos, condiciones especiales, cómo pagará…'}">${esc(ini.notas || '')}</textarea><small class="vg-err" data-err="notas"></small></label>
      ${conObservacionesConvenio ? `<label class="fld"><span class="fld-l">Observación para el convenio</span><textarea name="observacionesConvenio" rows="2" maxlength="500" placeholder="Opcional. Aparece en el PDF del convenio.">${esc(ini.observacionesConvenio || '')}</textarea></label>` : ''}
      ${campos.length ? `<p class="vf-ti">Campos de la venta</p><div class="vf-dos">${campos.map(x => vgCampoHtml(x, cf[x.clave])).join('')}</div>` : `<p class="vf-nota vf-chica">Esta subcuenta no tiene campos propios para ventas.${typeof esAdmin === 'function' && esAdmin() ? ' Puedes crearlos en Ajustes → Campos.' : ''}</p>`}
    </section>
    <section class="vf-paso-c" data-paso="${ult}" hidden><div data-resumen></div></section>`;
  const html = `<form class="vg-form vf-in" novalidate>${vfMarco({titulo, sub: esc(c.nombre || op.contactName || ''), actual: 0, pasos, ir: indices, cerrar, nota: pie, cuerpo,
    pie: `<p class="fld-err" role="alert"></p><div class="vf-ft"><button class="vf-b vf-pc vf-izq" type="button" data-close>${cerrar}</button><button class="vf-b" type="button" data-atras hidden>Atrás</button><button class="vf-b vf-p" type="button" data-siguiente>Siguiente</button><button class="vf-b vf-p" type="submit" data-guardar hidden>${ventaId ? 'Guardar cambios' : 'Registrar venta'}</button></div>`})}</form>`;
  s.firstElementChild.innerHTML = html;
  const f = s.querySelector('form'), err = s.querySelector('.fld-err');
  if (borr) for (const [k, val] of Object.entries(borr)) { const el = f.elements.namedItem(k); if (!el) continue; if (el instanceof RadioNodeList) { [...el].forEach(r => { r.checked = r.value === val; }); } else if (el.type === 'checkbox') el.checked = !!val; else el.value = val; }
  let paso = 0, visto = 0;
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
  const extra = sn?.montar(f, {val, prod, REGLAS});
  if (sn) { sn.pasos[2].push(...PASO_CAMPOS[1]); sn.pasos[4].push(...PASO_CAMPOS[2]); PASO_CAMPOS.splice(0, 4, ...sn.pasos, []); }
  const tocados = new Set();
  const validar = (lista, mostrar = true) => { let ok = true; for (const n of lista) { const m = REGLAS[n]?.() || ''; if (m) ok = false; if (mostrar || tocados.has(n)) ponErr(n, m); } return ok; };
  const plan = () => { const m = leerMonto(val('monto')) || 0, c = cobro(); return vgPlan(c, m, c === 'venta' ? '' : val('frecuencia'), c === 'recurrente' ? (cuotasN() ?? 12) : c === 'unico' ? (cuotasN() || 1) : 1, val('fechaInicio'), val('diaCobro') ? +val('diaCobro') : null); };
  const sync = () => {
    extra?.sync();
    const c = cobro(), p = prod(), mon = val('moneda'), q = cuotasN();
    f.querySelectorAll('[data-si]').forEach(x => { x.hidden = x.dataset.si === 'venta' ? c !== 'venta' : c === 'venta'; });
    const ql = f.querySelector('[data-cuotas-l]'); if (ql) ql.textContent = c === 'unico' ? 'Cuotas' : 'Número de cobros';
    const qi = f.elements.namedItem('cuotas'); if (qi) qi.placeholder = c === 'unico' ? '1 = de contado' : 'Vacío = sin fin';
    const fr = f.elements.namedItem('frecuencia'); if (fr) fr.closest('label').hidden = c === 'unico' && (q || 1) < 2;
    const info = f.querySelector('[data-prod-info]');
    if (info) info.textContent = !p ? prodAyuda : [VG_COBRO[p.cobro]?.[0] || p.cobro, vgMonto(p.precio, p.moneda) + (p.cobro === 'recurrente' ? ' / ' + (VG_FREC_CADA[p.frecuencia] || 'mes') : ''), p.cobro === 'recurrente' && p.duracion ? `${p.duracion} cobros` : '', p.cobro === 'venta' && p.stock != null ? `Existencia: ${p.stock}` : '', p.descripcion || ''].filter(Boolean).join(' · ');
    const ca = f.querySelector('[data-cobro-ayuda]'); if (ca) ca.textContent = VG_COBRO[c][2];
    const st = f.querySelector('[data-stock]'); if (st) st.textContent = p && p.cobro === 'venta' && p.stock != null ? `Quedan ${p.stock}` : 'Sin control de existencia';
    const ma = f.querySelector('[data-monto-ayuda]'); if (ma) ma.textContent = c === 'recurrente' ? `Lo que paga cada ${VG_FREC_CADA[val('frecuencia')] || 'mes'}.` : c === 'unico' ? 'El total; si hay cuotas, se reparte.' : 'El total de la venta.';
    const pl = plan(), eq = f.querySelector('[data-eq]'), m = leerMonto(val('monto'));
    if (eq) eq.innerHTML = !(m > 0) || !pl.length ? `<p class="vf-nota">${!(m > 0) ? 'Escribe el monto para ver el plan de cobros.' : 'Elige la fecha de inicio.'}</p>`
      : vfRecibo(pl, {moneda: mon, sinFin: c === 'recurrente' && !q, cada: VG_FREC_CADA[val('frecuencia')] || 'mes'});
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
    const item = (ic, t, d) => `<li>${icon(ic)}<div><b>${t}</b>${d}</div></li>`;
    return `<div class="vf-total"><p>${esc(p?.nombre || prodSuelto || 'Sin producto')} · ${VG_COBRO[c][0]}</p><strong>${esc(vgMonto(m, mon))}${c === 'recurrente' ? `<small> / ${esc(VG_FREC_CADA[val('frecuencia')] || 'mes')}</small>` : ''}</strong><p>${esc(val('nombre'))} · vende ${esc(vend)}</p></div>
    <div class="vf-res"><section><p class="vf-ti">Plan de cobros</p>${vfRecibo(pl, {moneda: mon, max: 6, sinFin: c === 'recurrente' && !q, cada: VG_FREC_CADA[val('frecuencia')] || 'mes'})}</section>
      <section><p class="vf-ti">Al ${ventaId ? 'guardar se actualiza' : 'registrar se crea'}</p><ul class="vf-li">
        ${item('receipt', ventaId ? 'La venta' : 'Una venta en Ventas registradas', `${pl.length}${c === 'recurrente' && !q ? '+' : ''} ${pl.length === 1 ? 'cobro' : 'cobros'} · ${c === 'recurrente' && !q ? 'sin fecha de fin' : 'total ' + esc(vgMonto(pl.reduce((t, x) => t + x.monto, 0), mon))}`)}
        ${item('trend', 'La oportunidad', `Queda ganada con valor ${esc(vgMonto(m, mon))} y la marca «Venta registrada».`)}
        ${(!ctx.enCuenta || cambiosFicha.length) ? item('user', 'Ficha del contacto', cambiosFicha.length ? `Se actualiza ${esc(cambiosFicha.join(', '))}.` : 'Lleva la etiqueta «cliente» y los campos de la venta.') : ''}
        ${ventaId ? '' : item('check', 'Tareas de seguimiento', `${tareasN}: dar la bienvenida y ${tareasN - 1 === 1 ? 'el primer cobro' : `los ${tareasN - 1} cobros del próximo mes`}, para ${esc(vend)}.`)}
        ${stock ? item('wallet', 'Existencia del producto', esc(stock)) : ''}
      </ul></section></div>`;
  };
  /** Lo ya llenado, para los pasos de la izquierda. */
  const valores = () => {
    const c = cobro(), m = leerMonto(val('monto')) || 0, mon = val('moneda'), q = cuotasN(), vend = vendedores.find(u => String(u.id) === val('vendedorId'))?.name || (sinVend ? v.vendedor : '');
    const cobroTxt = !(m > 0) ? '' : c === 'recurrente' ? `${vgMonto(m, mon)} / ${VG_FREC_CADA[val('frecuencia')] || 'mes'}` : c === 'unico' && q > 1 ? `${q} cuotas de ${vgMonto(m / q, mon)}` : vgMonto(m, mon);
    const propios = extra?.valores(); if (propios) propios[2] = cobroTxt;
    return [...(propios || [val('nombre'), cobroTxt]), vend ? `Vende ${vend}` : ''].map((x, i) => i < visto ? x : '');
  };
  const pintarPasos = () => {
    f.querySelector('[data-vg-cuenta]').innerHTML = vgCuenta(paso + 1, total, pasos);
    f.querySelector('[data-vg-riel]').innerHTML = vgRiel(paso, total, valores(), indices, pasos);
    f.querySelector('[data-vg-titulo]').textContent = pasos[paso][0];
  };
  const ir = n => {
    if (n > paso && !validar(PASO_CAMPOS[paso])) {
      err.textContent = 'Revisa los campos marcados antes de seguir.';
      f.querySelector(`[data-paso="${paso}"] [aria-invalid="true"]`)?.focus();
      return;
    }
    if (n === ult) for (let i = 0; i < ult; i++) if (!validar(PASO_CAMPOS[i])) { paso = i; err.textContent = 'Falta revisar algo en este paso.'; return ir(i); }
    err.textContent = ''; paso = n; visto = Math.max(visto, n);
    f.querySelectorAll('[data-paso]').forEach(x => { x.hidden = +x.dataset.paso !== n; }); pintarPasos();
    f.querySelector('[data-atras]').hidden = n === 0; f.querySelector('[data-siguiente]').hidden = n === ult; f.querySelector('[data-guardar]').hidden = n !== ult;
    if (n === ult) f.querySelector('[data-resumen]').innerHTML = resumen();
    f.querySelector('.vf-cu').scrollTop = 0;
    // Con el dedo no se abre el teclado en cada paso; con teclado, el foco va al primer campo.
    const tactil = window.matchMedia?.('(pointer: coarse)').matches;
    (tactil ? f.querySelector('[data-siguiente]:not([hidden]), [data-guardar]:not([hidden])') : f.querySelector(`[data-paso="${n}"] input:not([type=radio]):not([disabled]), [data-paso="${n}"] select`) || f.querySelector('[data-guardar]:not([hidden])'))?.focus({preventScroll: true});
  };
  f.querySelector('[data-vg-riel]').addEventListener('click', e => { const b = e.target.closest('[data-ir]'); if (b) ir(+b.dataset.ir); });
  f.querySelector('[data-siguiente]').onclick = () => ir(paso + 1);
  // 2.50.21 · Al salir de un campo puede aparecer su error y mover el botón: sin esto, ese clic se perdía.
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
    if (extra) validar(PASO_CAMPOS[paso].filter(k => f.elements.namedItem(k)?.getAttribute?.('aria-invalid') === 'true'));
    if (!f.querySelector(`[data-paso="${paso}"] [aria-invalid="true"]`)) err.textContent = '';
  });
  pintarPasos();
  f.addEventListener('focusout', e => { const n = e.target.name; if (n && REGLAS[n]) { tocados.add(n); validar([n]); } });
  // Enter no envía a mitad del formulario: avanza.
  f.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.tagName !== 'TEXTAREA' && paso < ult) { e.preventDefault(); ir(paso + 1); } });
  // Con varias abiertas: elegir otra recarga el formulario con esa oportunidad.
  f.querySelector('[data-vg-otra]')?.addEventListener('click', e => { const l = f.querySelector('[data-vg-ops]'); l.hidden = !l.hidden; e.target.setAttribute('aria-expanded', String(!l.hidden)); if (!l.hidden) l.querySelector(':checked')?.focus({preventScroll: true}); });
  f.querySelectorAll('[data-vg-ops] [name=op]').forEach(r => r.addEventListener('click', e => { if (e.detail && r.value !== op.id) vgAbrir(r.value, {nueva: true, via}); }));
  f.querySelector('[data-vg-ops]')?.addEventListener('keydown', e => { if (e.key !== 'Enter') return; e.preventDefault(); e.stopPropagation(); const r = f.querySelector('[data-vg-ops] :checked'); if (r && r.value !== op.id) vgAbrir(r.value, {nueva: true, via}); });
  // Borrador en memoria por si la persona cierra y vuelve.
  const guardarBorrador = () => { if (v) return; const o = {}; for (const el of f.elements) if (el.name) o[el.name] = el.type === 'checkbox' ? el.checked : el.type === 'radio' ? (el.checked ? el.value : o[el.name]) : el.value; VG.borrador[clave] = o; };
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
    if (extra) body.formato = extra.leer();
    if (conObservacionesConvenio) body.observacionesConvenio = val('observacionesConvenio');
    if (ventaId) { body.id = ventaId; body.version = v?.version; }
    const b = f.querySelector('[data-guardar]'); busy(b, true, ventaId ? 'Guardando…' : 'Registrando…');
    try {
      // Sin oportunidad abierta: se abre ahora. Si la venta falla después, el siguiente intento usa la misma.
      if (via && !op.id) { op.id = await vgAbrirOportunidad({...via, nombre: 'Venta · ' + (val('nombre') || via.nombre)}); body.oportunidadId = op.id; }
      const r = await agoraApi('workspace/ventas', {method: ventaId ? 'PUT' : 'POST', body});
      alGuardar(); delete VG.borrador[clave]; vgInvalidar();
      closeModal();
      toast(r.aviso || (ventaId ? 'Venta actualizada.' : `Venta registrada: ${vgMonto(r.venta.monto, r.venta.moneda)}.${r.contactoActualizado ? ' Nombre actualizado en la ficha.' : ''}`));
      // Para los indicadores (KPI) y cualquier módulo que quiera refrescarse.
      window.dispatchEvent?.(new CustomEvent('agora:venta-ganada', {detail: r.venta}));
      if (r.contactoActualizado) {
        window.dispatchEvent(new CustomEvent('agora:venta-contacto-actualizado', {detail: {contact: r.contactoActualizado, connectionId: String(ESPACIO?.id || '')}}));
      }
      if (!ventaId) convenioDesdeVenta(body, r.venta); // 2.36.0
      window.dispatchEvent?.(new Event('agora:opportunity-edited'));
      try { via?.alTerminar?.(); } catch { /* la pantalla se refresca sola */ }
      vgRefrescar();
    } catch (x) {
      busy(b, false); err.textContent = x.message;
      // La cuenta no admite otra en ese embudo y no hay una abierta que usar: se elige otro embudo sin perder lo escrito.
      if (x.code === 'opportunity_duplicate' && via?.embudos.length > 1 && !f.querySelector('[name=vgEmbudo]')) {
        err.insertAdjacentHTML('afterend', `<label class="fld"><span class="fld-l">Abrir la oportunidad en otro embudo</span><select name="vgEmbudo">${via.embudos.map(p => `<option value="${esc(p.id)}" ${p.id === via.embudo ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}</select></label>`);
        f.querySelector('[name=vgEmbudo]').onchange = e => { via.embudo = e.target.value; err.textContent = ''; };
      }
    }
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
    if (d.estado !== 'BORRADOR' && d.estado !== 'ANULADA' && pu.emitir) acts.push(`<button class="btn" type="button" data-a="correo">${icon('mail')}Enviar por correo</button>`); // 2.20.0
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
      if (a === 'emitir') { busy(b, true, 'Emitiendo…'); const e = await agoraApi('workspace/facturas/emitir', {method: 'POST', body: {uid: d.uid}}); if (e.revisar) { await recargar(e.revisar); return; } await recargar(`${FC_TIPO[e.tipo]?.[0]} N.° ${e.numero_texto} emitida.`); return; }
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

