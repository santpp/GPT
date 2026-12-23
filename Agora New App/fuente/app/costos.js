/* © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt. */
"use strict";
/* Ágora · módulo costos. Fuente de public_html/assets/agora-app.js: se edita aquí y luego python3 tools/unir-app.py. */


/* ---------- 2.10.3 · Costos se editan en Costos ----------
   Sin reporte mensual, los costos del mes se cargan aquí mismo, concepto por concepto (fijo, variable o publicidad fuera de la cuenta).
   Se guardan en las cifras del mes (board.<mes>.costItems) y de ahí salen los totales que usan Configuración mensual y el Tablero:
   fixedCosts = fijos + variables, otherAds = publicidad fuera de la cuenta. Así las tarjetas de Costos tienen qué medir. */
const CO_TIPOS = [['fijo', 'Fijo', 'Sueldos, alquiler, herramientas…'], ['variable', 'Variable', 'Comisiones, envíos, materiales…'], ['publicidad', 'Publicidad fuera de la cuenta', 'Google, otras redes o Meta sin conectar']];
const coItems = () => { const l = MESCFG.datos?.settings?.costItems; return Array.isArray(l) ? l.filter(x => x && typeof x === 'object') : null; };
const coSumaTipo = t => { const l = coItems(); if (!l) return null; return l.filter(x => x.tipo === t).reduce((n, x) => n + (Number(x.monto) || 0), 0); };
const coFijos = () => coItems() ? coSumaTipo('fijo') : mesCfg('fixedCosts');
const coVariables = () => coItems() ? coSumaTipo('variable') : null;
const coOperativo = () => { const f = coFijos(), v = coVariables(); return f == null && v == null ? null : (f || 0) + (v || 0); };
const coTotal = () => { const i = coInvTotal(), o = coOperativo(); return i == null && o == null ? null : (i || 0) + (o || 0); };
CO_TARJETAS.fijos = {t: 'Costos fijos', ic: 'wallet', d: 'Los costos fijos del mes: sueldos, alquiler, herramientas.', f: () => { const c = coFijos(); return ['', c == null ? '—' : esc(usd(c)), c == null ? 'Cárgalos abajo, en «Costos del mes»' : 'del mes']; }};
CO_TARJETAS.variables = {t: 'Costos variables', ic: 'receipt', d: 'Lo que cambia con las ventas: comisiones, envíos, materiales.', f: () => { const c = coVariables(); return ['', c == null ? '—' : esc(usd(c)), c == null ? 'Cárgalos abajo, en «Costos del mes»' : 'del mes']; }};
CO_TARJETAS.total = {t: 'Costo total', ic: 'coins', d: 'Inversión en anuncios más costos fijos y variables.', f: () => { const t = coTotal(); return ['', t == null ? '—' : esc(usd(t)), t == null ? 'Carga los costos del mes' : 'anuncios + costos del mes']; }};
CO_TARJETAS.costoVentaTotal = {t: 'Costo total por venta', ic: 'receipt', d: 'Costo total del mes dividido entre las ventas registradas.', f: () => { const t = coTotal(), n = (VG.datos?.items || []).length; return ['', t != null && n ? esc(usd(t / n)) : '—', `${int(n)} ${n === 1 ? 'venta registrada' : 'ventas registradas'}`]; }};
CO_TARJETAS.margen = {t: 'Margen del mes', ic: 'trend', d: 'Lo vendido menos el costo total del mes.', f: () => { const t = coTotal(); if (t == null) return ['', '—', 'Carga los costos del mes']; const m = coVendido() - t; return [m >= 0 ? 'is-ok' : 'is-warn', esc(usd(m)), `${esc(usd(coVendido()))} vendido − ${esc(usd(t))} de costo`]; }};
CO_DEFECTO.splice(0, CO_DEFECTO.length, 'total', 'inversion', 'fijos', 'margen');
function coItemsHtml() {
  const mes = mesNombre(VG.mes || PERIODO), d = MESCFG.datos, puedeEd = !!d?.canEdit, l = coItems() || [];
  const legado = !coItems() && (mesCfg('fixedCosts') != null || mesCfg('otherAds') != null);
  const btn = puedeEd ? `<button class="btn ${l.length || legado ? '' : 'btn-cta'}" type="button" data-co-editar>${icon('edit')}${l.length || legado ? 'Editar costos' : 'Cargar costos'}</button>` : '';
  const tipo = t => (CO_TIPOS.find(x => x[0] === t) || [, '—'])[1];
  const total = l.reduce((n, x) => n + (Number(x.monto) || 0), 0);
  const cuerpo = l.length
    ? `<div class="tw"><table data-xt-vivo><thead><tr><th>Concepto</th><th>Tipo</th><th class="n">Monto</th></tr></thead><tbody>${l.map(x => `<tr><td class="wrap"><b>${esc(x.concepto || '—')}</b></td><td><span class="sc sc-gray">${esc(tipo(x.tipo))}</span></td><td class="n">${esc(usd(Number(x.monto) || 0))}</td></tr>`).join('')}</tbody><tfoot><tr><td colspan="2"><b>Total</b></td><td class="n"><b>${esc(usd(total))}</b></td></tr></tfoot></table></div>`
    : legado ? `<p class="empty"><b>Costos de ${esc(mes)} sin desglose</b>Hay ${mesCfg('fixedCosts') != null ? `${esc(usd(mesCfg('fixedCosts')))} en costos fijos` : ''}${mesCfg('fixedCosts') != null && mesCfg('otherAds') != null ? ' y ' : ''}${mesCfg('otherAds') != null ? `${esc(usd(mesCfg('otherAds')))} en publicidad fuera de la cuenta` : ''}. ${puedeEd ? '«Editar costos» los separa por concepto.' : ''}</p>`
    : `<p class="empty"><b>Todavía no hay costos de ${esc(mes)}</b>${puedeEd ? 'Carga sueldos, alquiler, herramientas o publicidad fuera de la cuenta para ver el costo total, el costo por venta y el margen.' : 'Quien administra la subcuenta los carga aquí.'}</p>`;
  return `<section class="panel pf-sec co-items" data-co-items>${secH('coins', 'Costos de ' + esc(mes), l.length ? `${int(l.length)} ${l.length === 1 ? 'concepto' : 'conceptos'} · ${esc(usd(total))}` : 'Lo que cuesta operar en el mes.', btn)}${cuerpo}</section>`;
}
async function coItemsEditar() {
  const ym = VG.mes || PERIODO, mes = mesNombre(ym);
  if (!MESCFG.datos?.canEdit) { toast('Solo la administración puede cambiar los costos.'); return; }
  let l = coItems();
  if (!l) l = [mesCfg('fixedCosts') != null ? {concepto: 'Costos fijos', tipo: 'fijo', monto: mesCfg('fixedCosts')} : null, mesCfg('otherAds') != null ? {concepto: 'Publicidad fuera de la cuenta', tipo: 'publicidad', monto: mesCfg('otherAds')} : null].filter(Boolean);
  const montoTx = v => Number(v) ? NF.format(Number(v)) : '';
  const opciones = sel => CO_TIPOS.map(([v, t]) => `<option value="${v}" ${v === sel ? 'selected' : ''}>${t}</option>`).join('');
  const fila = (x = {}) => `<div class="ag-serv co-fila">
      <label class="fld ag-serv-n">Concepto<input data-k="concepto" maxlength="80" value="${esc(x.concepto || '')}" placeholder="Alquiler"></label>
      <label class="fld ag-serv-f">Tipo<select data-k="tipo">${opciones(x.tipo || 'fijo')}</select></label>
      <label class="fld ag-serv-m">Monto (US$)<input data-k="monto" inputmode="decimal" value="${esc(montoTx(x.monto))}" placeholder="0,00"></label>
      <button type="button" class="icon-btn ag-serv-x" data-quitar aria-label="Quitar concepto">${icon('x')}</button>
    </div>`;
  const s = openModal(modalHead('Costos de ' + esc(mes), 'Lo que cuesta operar en el mes. Con esto Costos calcula el costo total, el costo por venta y el margen.') + `
    <form class="form ag-cobros-form" novalidate>
      <fieldset class="bx"><legend>${icon('coins')}Conceptos</legend>
        <div data-co-filas>${(l.length ? l : [{}]).map(fila).join('')}</div>
        <div class="co-ed-acts"><button type="button" class="btn btn-sm" data-agregar>${icon('plus')}Agregar concepto</button><button type="button" class="btn btn-sm" data-anterior>${icon('history')}Copiar de ${esc(mesNombre(mesSuma(ym, -1)))}</button></div>
      </fieldset>
      <div class="ag-cobros-tot is-live"><small>Total del mes</small><b data-total>—</b><span data-desglose></span></div>
      <p class="fld-err" role="alert"></p>
      <div class="form-ft"><button type="button" class="btn" data-close>Cancelar</button><button type="submit" class="btn btn-cta">Guardar costos</button></div>
    </form>`, {wide: true});
  const form = s.querySelector('form'), lista = s.querySelector('[data-co-filas]'), err = s.querySelector('.fld-err');
  const leer = () => [...lista.querySelectorAll('.co-fila')].map(r => ({concepto: r.querySelector('[data-k=concepto]').value.trim(), tipo: r.querySelector('[data-k=tipo]').value, monto: agenciaLeerMonto(r.querySelector('[data-k=monto]').value), fila: r}));
  const total = () => {
    const xs = leer().filter(x => x.monto !== null), suma = t => xs.filter(x => !t || x.tipo === t).reduce((n, x) => n + Number(x.monto), 0);
    s.querySelector('[data-total]').textContent = usd(suma());
    s.querySelector('[data-desglose]').textContent = `Fijos ${usd(suma('fijo'))} · variables ${usd(suma('variable'))} · publicidad ${usd(suma('publicidad'))}`;
  };
  s.querySelector('[data-agregar]').onclick = () => { lista.insertAdjacentHTML('beforeend', fila()); lista.lastElementChild.querySelector('input').focus(); total(); };
  s.querySelector('[data-anterior]').onclick = async e => {
    const b = e.currentTarget; busy(b, true, 'Leyendo…');
    try {
      const prev = await agoraApi('workspace/board-month?period=' + encodeURIComponent(mesSuma(ym, -1)));
      const pl = Array.isArray(prev?.settings?.costItems) ? prev.settings.costItems : [];
      busy(b, false);
      if (!pl.length) { err.textContent = `${mesNombre(mesSuma(ym, -1))} no tiene costos por concepto para copiar.`; return; }
      lista.innerHTML = pl.map(fila).join(''); err.textContent = ''; total();
    } catch (x) { busy(b, false); err.textContent = x.message || 'No se pudo leer el mes anterior.'; }
  };
  lista.addEventListener('click', e => { const b = e.target.closest('[data-quitar]'); if (b) { b.closest('.co-fila').remove(); total(); } });
  form.addEventListener('input', total); form.addEventListener('change', total); total();
  form.onsubmit = async e => {
    e.preventDefault(); err.textContent = '';
    form.querySelectorAll('[aria-invalid]').forEach(x => x.removeAttribute('aria-invalid'));
    const marcar = (el, msg) => { el.setAttribute('aria-invalid', 'true'); el.focus(); err.textContent = msg; };
    const xs = leer().filter(x => x.concepto || Number(x.monto));
    if (xs.length > 60) { err.textContent = 'Hasta 60 conceptos por mes.'; return; }
    for (const x of xs) {
      if (!x.concepto) return marcar(x.fila.querySelector('[data-k=concepto]'), 'Escribe el concepto o quita la fila.');
      if (x.monto === null) return marcar(x.fila.querySelector('[data-k=monto]'), `El monto de «${x.concepto}» no es válido. Usa números con hasta dos decimales, por ejemplo 120,50.`);
    }
    const items = xs.map(x => ({concepto: x.concepto, tipo: x.tipo, monto: Number(x.monto)}));
    const suma = t => items.filter(x => t.includes(x.tipo)).reduce((n, x) => n + x.monto, 0);
    const base = {...(MESCFG.datos?.settings || {})};
    base.costItems = items;
    base.fixedCosts = items.some(x => x.tipo !== 'publicidad') ? Math.round(suma(['fijo', 'variable']) * 100) / 100 : null;
    base.otherAds = items.some(x => x.tipo === 'publicidad') ? Math.round(suma(['publicidad']) * 100) / 100 : null;
    const btn = form.querySelector('[type=submit]'); busy(btn, true, 'Guardando…');
    try {
      await agoraApi('workspace/board-month?period=' + encodeURIComponent(ym), {method: 'POST', body: {...base, period: ym}});
      await mesCfgCargar(ym, true); if (typeof TABLERO_DATOS !== 'undefined') TABLERO_DATOS = null;
      closeModal(); repaint(); toast('Costos guardados.');
    } catch (x) { busy(btn, false); err.textContent = x.message || 'No se pudieron guardar los costos.'; }
  };
}

/* =====================================================================================
   1. Embudos
   ===================================================================================== */
var EMB = null, EMB_ORIG = null, EMB_BASE = '', EMB_SEL = 0, EMB_P = null, EMB_DRAG = null;
const EMB_NOMBRES = ['Vino', 'Azul profundo', 'Vino claro', 'Azul medio', 'Vino oscuro', 'Gris azulado', 'Rosa pálido', 'Azul claro'];
const EMB_COLORES = ['#AD103C', '#282E49', '#D9708C', '#6B7090', '#7A0B2A', '#B9BCC8', '#EDBFCB', '#9AA0C4']; // 2.12.0: escala de Ágora
const EMB_TIPOS = [['abierta', 'Abierta'], ['ganada', 'Ganada'], ['perdida', 'Perdida']];
const EMB_KPI = [['', 'No cuenta'], ['lead', 'Lead'], ['cita', 'Cita'], ['cierre', 'Cierre']];
function embCargar(force) {
  if (EMB && !force) return Promise.resolve(EMB);
  EMB_P ??= agoraApi('workspace/embudos').then(d => { embAplicar(d); return EMB; }).finally(() => { EMB_P = null; });
  return EMB_P;
}
function embAplicar(d) {
  EMB_ORIG = d;
  EMB = {pipelines: kClon(d.pipelines || []).map(p => ({id: p.id, name: p.name, stages: p.stages || []})), conteos: d.conteos || {}, mover: {}};
  EMB_BASE = embFirma();
  if (EMB_SEL >= EMB.pipelines.length) EMB_SEL = 0;
}
const embFirma = () => JSON.stringify({p: EMB?.pipelines, m: EMB?.mover});
function embSucio() { return !!EMB && embFirma() !== EMB_BASE; }
function embDescartar() { if (EMB_ORIG) embAplicar(EMB_ORIG); }
const embConteo = (p, s) => EMB?.conteos?.[p + '|' + s] || {n: 0, abiertas: 0, valor: 0};
/** ¿La etapa ya existe en el servidor? (solo esas pueden tener oportunidades) */
const embGuardada = (p, s) => (EMB_ORIG?.pipelines || []).some(x => x.id === p && (x.stages || []).some(y => y.id === s));
function embValidar() {
  const nombres = new Set();
  if (!EMB.pipelines.length) return 'Debe quedar al menos un embudo.';
  for (const p of EMB.pipelines) {
    const n = String(p.name || '').trim(); if (!n) return 'Cada embudo necesita un nombre.';
    if (nombres.has(norm(n))) return `Ya hay un embudo llamado «${n}».`; nombres.add(norm(n));
    if (!p.stages.length) return `«${n}» necesita al menos una etapa.`;
    const et = new Set();
    for (const s of p.stages) { const sn = String(s.name || '').trim(); if (!sn) return `Hay una etapa sin nombre en «${n}».`; if (et.has(norm(sn))) return `La etapa «${sn}» está repetida en «${n}».`; et.add(norm(sn)); }
  }
  return '';
}
async function embGuardar() {
  const malo = embValidar(); if (malo) { PZ_TAB = 'embudos'; throw new Error(malo); }
  const body = {pipelines: EMB.pipelines.map(p => ({id: p.id, name: p.name.trim(), stages: p.stages.map(s => ({id: s.id, name: String(s.name).trim(), color: s.color, probabilidad: s.probabilidad === '' || s.probabilidad == null ? null : Number(s.probabilidad), tipo: s.tipo, sla: s.sla === '' || s.sla == null ? null : Number(s.sla), kpi: s.kpi || ''}))})), mover: EMB.mover};
  const d = await agoraApi('workspace/embudos', {method: 'PUT', body});
  embAplicar(d); KPI_VAL = null; if (typeof TABLERO_DATOS !== 'undefined') TABLERO_DATOS = null;
  if (d.movidas) toast(`${d.movidas} ${d.movidas === 1 ? 'oportunidad movida' : 'oportunidades movidas'} de etapa.`);
  return d;
}
function embEtapaNueva(p) {
  const usados = new Set(p.stages.map(s => s.color));
  return {id: kNuevoId('st'), name: '', color: EMB_COLORES.find(c => !usados.has(c)) || EMB_COLORES[p.stages.length % EMB_COLORES.length], probabilidad: 50, tipo: 'abierta', sla: null, kpi: ''};
}
const embTipoIc = t => t === 'ganada' ? 'check' : t === 'perdida' ? 'x' : 'chevR';
function embTab() {
  if (!agoraReady()) return `<section class="panel"><p class="empty"><b>Los embudos no están disponibles</b>Esta subcuenta todavía no tiene la operación comercial activa.</p></section>`;
  if (!EMB) return `<section class="panel pf-sec">${secH('trend', 'Embudos', 'Cargando tus embudos…')}<div class="emb-sk"><span class="sk w80"></span><span class="sk w60"></span><span class="sk w80"></span></div><div class="pz-acts"><button type="button" class="btn btn-sm" data-emb-reintentar>${icon('refresh')}Reintentar</button></div></section>`;
  const p = EMB.pipelines[EMB_SEL];
  const totalOps = q => q.stages.reduce((a, s) => a + embConteo(q.id, s.id).n, 0);
  const lista = `<aside class="panel pf-sec emb-lista">${secH('trend', 'Tus embudos', 'Elige uno para editar sus etapas.')}
    <ul class="emb-pipes">${EMB.pipelines.map((q, i) => `<li><button type="button" class="emb-pipe ${i === EMB_SEL ? 'is-on' : ''}" data-emb-sel="${i}" aria-pressed="${i === EMB_SEL}"><span class="emb-pipe-barra" aria-hidden="true">${q.stages.map(s => `<i style="background:${esc(s.color)}"></i>`).join('')}</span><b>${esc(q.name || 'Embudo sin nombre')}</b><small>${q.stages.length} ${q.stages.length === 1 ? 'etapa' : 'etapas'} · ${int(totalOps(q))} ${totalOps(q) === 1 ? 'oportunidad' : 'oportunidades'}</small></button></li>`).join('')}</ul>
    <button type="button" class="btn btn-sm emb-nuevo" data-emb-nuevo ${EMB.pipelines.length >= 20 ? 'disabled' : ''}>${icon('plus')}Nuevo embudo</button></aside>`;
  if (!p) return `<div class="emb">${lista}<section class="panel"><p class="empty"><b>Sin embudos</b>Crea tu primer embudo para ordenar tus oportunidades.</p></section></div>`;
  const fila = (s, i) => { const c = embConteo(p.id, s.id); return `<li class="emb-et" data-et="${i}">
      <span class="emb-asa" draggable="true" data-emb-asa="${i}" title="Arrastra para ordenar" aria-hidden="true">${icon('more')}</span>
      <label class="emb-color" title="Color de la etapa"><span class="sr-only">Color de ${esc(s.name || 'la etapa')}</span><select data-f="color" style="--sw:${esc(EMB_COLORES.includes(s.color) ? s.color : EMB_COLORES[0])}">${EMB_COLORES.map((c, k) => `<option value="${c}"${(EMB_COLORES.includes(s.color) ? s.color : EMB_COLORES[0]) === c ? ' selected' : ''}>${EMB_NOMBRES[k]}</option>`).join('')}</select></label>
      <label class="fld emb-nom"><span>Etapa ${i + 1}</span><input data-f="name" maxlength="120" value="${esc(s.name)}" placeholder="Nombre de la etapa" required></label>
      <label class="fld emb-tipo"><span>Tipo</span><select data-f="tipo">${EMB_TIPOS.map(([v, l]) => `<option value="${v}" ${s.tipo === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
      <label class="fld emb-prob"><span>Probabilidad</span><span class="emb-suf"><input data-f="probabilidad" type="number" inputmode="numeric" min="0" max="100" value="${esc(s.probabilidad ?? '')}"><i>%</i></span></label>
      <label class="fld emb-sla"><span>Días meta</span><input data-f="sla" type="number" inputmode="numeric" min="1" max="365" value="${esc(s.sla ?? '')}" placeholder="Sin límite"></label>
      <label class="fld emb-kpi"><span>Para los KPI</span><select data-f="kpi">${EMB_KPI.map(([v, l]) => `<option value="${v}" ${(s.kpi || '') === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
      <span class="emb-n sc ${c.n ? 'sc-info' : 'sc-gray'}" title="Oportunidades en esta etapa">${int(c.n)} ${c.n === 1 ? 'oport.' : 'oport.'}</span>
      <span class="emb-acc">${pzFlechas('data-emb-mover', i, i, p.stages.length, s.name || 'etapa')}<button type="button" class="icon-btn emb-x" data-emb-quitar="${i}" aria-label="Borrar la etapa ${esc(s.name)}" ${p.stages.length < 2 ? 'disabled title="Un embudo necesita al menos una etapa"' : ''}>${icon('x')}</button></span>
    </li>`; };
  const movs = Object.keys(EMB.mover).length;
  return `<div class="emb">${lista}
    <section class="panel pf-sec emb-editor" aria-label="Etapas de ${esc(p.name)}">
      <div class="emb-cab"><label class="fld grow">Nombre del embudo<input data-emb-nombre maxlength="120" value="${esc(p.name)}" placeholder="Por ejemplo: Ventas"></label>
        <button type="button" class="btn btn-sm btn-danger" data-emb-borrar ${EMB.pipelines.length < 2 ? 'disabled title="Debe quedar al menos un embudo"' : ''}>${icon('x')}Eliminar embudo</button></div>
      <div class="emb-barra" role="img" aria-label="Vista del embudo: ${esc(p.stages.map(s => s.name).join(', '))}">${p.stages.map(s => `<span style="--c:${esc(s.color)}" class="is-${esc(s.tipo)}"><i aria-hidden="true">${icon(embTipoIc(s.tipo))}</i><b>${esc(s.name || 'Sin nombre')}</b><small>${esc(s.probabilidad ?? 0)} %</small></span>`).join('')}</div>
      <p class="pz-l">Etapas · arrastra desde ${icon('more')} o usa las flechas para ordenar</p>
      <ol class="emb-etapas" data-emb-etapas>${p.stages.map(fila).join('')}</ol>
      <div class="emb-pie"><button type="button" class="btn btn-sm" data-emb-etapa ${p.stages.length >= 30 ? 'disabled' : ''}>${icon('plus')}Agregar etapa</button>
        <p class="bx-help"><b>Probabilidad</b>: qué tan cerca del cierre está una oportunidad en esa etapa. <b>Días meta</b>: cuánto debería durar como máximo. <b>Para los KPI</b>: si la etapa cuenta como lead, cita o cierre en tus indicadores.${movs ? ` <b>${movs} ${movs === 1 ? 'etapa borrada moverá' : 'etapas borradas moverán'} sus oportunidades al guardar.</b>` : ''}</p></div>
    </section></div>`;
}
function embConectar(root) {
  root.querySelector('[data-emb-reintentar]')?.addEventListener('click', async e => { busy(e.currentTarget, true, 'Cargando…'); try { await embCargar(true); } catch (x) { toast(x.message); } repaint(); });
  if (!EMB) return;
  const p = EMB.pipelines[EMB_SEL];
  root.querySelectorAll('[data-emb-sel]').forEach(b => b.onclick = () => { EMB_SEL = +b.dataset.embSel; repaint(); });
  root.querySelector('[data-emb-nuevo]')?.addEventListener('click', () => {
    const q = {id: kNuevoId('pl'), name: 'Embudo nuevo', stages: []};
    [['Nuevo', 10, 'abierta', 'lead'], ['En conversación', 30, 'abierta', ''], ['Propuesta enviada', 60, 'abierta', 'cita'], ['Ganada', 100, 'ganada', 'cierre'], ['Perdida', 0, 'perdida', '']].forEach(([n, pr, t, k]) => q.stages.push({...embEtapaNueva(q), name: n, probabilidad: pr, tipo: t, kpi: k}));
    EMB.pipelines.push(q); EMB_SEL = EMB.pipelines.length - 1; repaint();
    setTimeout(() => document.querySelector('[data-emb-nombre]')?.select(), 30);
  });
  if (!p) return;
  const nombre = root.querySelector('[data-emb-nombre]');
  nombre?.addEventListener('input', () => { p.name = nombre.value; const b = root.querySelector('.emb-pipe.is-on b'); if (b) b.textContent = nombre.value || 'Embudo sin nombre'; pzPieRefrescar(root); });
  root.querySelector('[data-emb-borrar]')?.addEventListener('click', () => embBorrarEmbudo(p));
  root.querySelector('[data-emb-etapa]')?.addEventListener('click', () => {
    p.stages.push(embEtapaNueva(p)); repaint();
    setTimeout(() => [...document.querySelectorAll('.emb-et [data-f=name]')].pop()?.focus(), 30);
  });
  root.querySelectorAll('[data-emb-mover]').forEach(b => b.onclick = () => { const [i, d] = b.dataset.embMover.split('|').map(Number); embMover(p, i, i + d); });
  root.querySelectorAll('[data-emb-quitar]').forEach(b => b.onclick = () => embQuitarEtapa(p, +b.dataset.embQuitar));
  const lista = root.querySelector('[data-emb-etapas]'); if (!lista) return;
  lista.addEventListener('input', e => {
    const f = e.target.dataset.f, li = e.target.closest('[data-et]'); if (!f || !li) return;
    const s = p.stages[+li.dataset.et]; let v = e.target.value;
    if (f === 'probabilidad' || f === 'sla') v = v === '' ? null : Math.max(f === 'sla' ? 1 : 0, Math.min(f === 'sla' ? 365 : 100, Math.round(Number(v)) || 0));
    s[f] = v; pzPieRefrescar(root);
    const chip = root.querySelectorAll('.emb-barra > span')[+li.dataset.et];
    if (chip && f === 'name') chip.querySelector('b').textContent = v || 'Sin nombre';
    if (chip && f === 'probabilidad') chip.querySelector('small').textContent = (v ?? 0) + ' %';
  });
  lista.addEventListener('change', e => {
    const f = e.target.dataset.f, li = e.target.closest('[data-et]'); if (!f || !li) return;
    const s = p.stages[+li.dataset.et];
    if (f === 'tipo') { if (s.tipo === 'ganada') { s.probabilidad = 100; if (!s.kpi) s.kpi = 'cierre'; } if (s.tipo === 'perdida') s.probabilidad = 0; }
    // Solo los selectores repintan: un campo de texto dispara «change» al perder el foco y un repintado ahí se comería el clic siguiente.
    if (['tipo', 'kpi', 'color'].includes(f)) repaint();
  });
  // Arrastrar y soltar (desde el asa; los campos siguen siendo editables)
  lista.addEventListener('dragstart', e => { const a = e.target.closest?.('[data-emb-asa]'); if (!a) return; EMB_DRAG = +a.dataset.embAsa; e.dataTransfer.effectAllowed = 'move'; try { e.dataTransfer.setData('text/plain', String(EMB_DRAG)); e.dataTransfer.setDragImage(a.closest('li'), 20, 20); } catch {} a.closest('li').classList.add('is-arrastrando'); });
  lista.addEventListener('dragover', e => { if (EMB_DRAG == null) return; const li = e.target.closest('[data-et]'); if (!li) return; e.preventDefault(); lista.querySelectorAll('.is-destino').forEach(x => x.classList.remove('is-destino')); li.classList.add('is-destino'); });
  lista.addEventListener('dragend', () => { EMB_DRAG = null; lista.querySelectorAll('.is-destino, .is-arrastrando').forEach(x => x.classList.remove('is-destino', 'is-arrastrando')); });
  lista.addEventListener('drop', e => { const li = e.target.closest('[data-et]'); if (EMB_DRAG == null || !li) return; e.preventDefault(); const de = EMB_DRAG; EMB_DRAG = null; embMover(p, de, +li.dataset.et); });
}
function embMover(p, de, a) {
  if (de === a || a < 0 || a >= p.stages.length) return;
  const [s] = p.stages.splice(de, 1); p.stages.splice(a, 0, s); repaint();
  setTimeout(() => document.querySelector(`[data-et="${a}"] [data-f=name]`)?.focus({preventScroll: true}), 30);
}
/** Opciones de destino para las oportunidades de una etapa que se borra. */
const embDestinos = (excluir) => EMB.pipelines.flatMap(q => q.stages.filter(s => !excluir(q, s) && String(s.name || '').trim()).map(s => [q.id + '|' + s.id, (EMB.pipelines.length > 1 ? q.name + ' · ' : '') + s.name]));
function embQuitarEtapa(p, i) {
  const s = p.stages[i]; if (!s || p.stages.length < 2) return;
  const c = embConteo(p.id, s.id);
  if (!c.n || !embGuardada(p.id, s.id)) { p.stages.splice(i, 1); repaint(); return; }
  const ops = embDestinos((q, x) => q.id === p.id && x.id === s.id);
  const m = openModal(modalHead('¿A dónde van sus oportunidades?', `La etapa «${esc(s.name)}» tiene ${int(c.n)} ${c.n === 1 ? 'oportunidad' : 'oportunidades'}`) + `<form class="form" data-emb-dest><label class="fld">Mover las oportunidades a<select name="destino" required>${ops.map(([v, l]) => `<option value="${esc(v)}">${esc(l)}</option>`).join('')}</select></label><p class="bx-help">Se mueven en el servidor cuando guardes los cambios. Si descartas, no pasa nada.</p><div class="form-ft"><button type="button" class="btn" data-close>Cancelar</button><button type="submit" class="btn btn-cta btn-danger">Borrar etapa y mover</button></div></form>`);
  m.querySelector('form').onsubmit = e => { e.preventDefault(); EMB.mover[p.id + '|' + s.id] = e.currentTarget.destino.value; p.stages.splice(i, 1); closeModal(); repaint(); };
}
function embBorrarEmbudo(p) {
  if (EMB.pipelines.length < 2) return;
  const conOps = p.stages.filter(s => embConteo(p.id, s.id).n && embGuardada(p.id, s.id));
  const ops = embDestinos(q => q.id === p.id);
  const m = openModal(modalHead('¿Eliminar este embudo?', esc(p.name || 'Embudo sin nombre')) + `<form class="form">${conOps.length ? `<p style="margin:0">Algunas etapas tienen oportunidades. Elige a dónde se mueven:</p>${conOps.map(s => `<label class="fld">${esc(s.name)} · ${int(embConteo(p.id, s.id).n)} oport.<select name="${esc(p.id + '|' + s.id)}" required>${ops.map(([v, l]) => `<option value="${esc(v)}">${esc(l)}</option>`).join('')}</select></label>`).join('')}` : '<p style="margin:0">No tiene oportunidades. Se elimina al guardar los cambios.</p>'}<div class="form-ft"><button type="button" class="btn" data-close>Cancelar</button><button type="submit" class="btn btn-danger">Eliminar embudo</button></div></form>`);
  m.querySelector('form').onsubmit = e => { e.preventDefault(); const f = new FormData(e.currentTarget); conOps.forEach(s => { EMB.mover[p.id + '|' + s.id] = f.get(p.id + '|' + s.id); }); EMB.pipelines = EMB.pipelines.filter(q => q !== p); EMB_SEL = 0; closeModal(); repaint(); };
}

/* =====================================================================================
   2. Indicadores (KPI)
   ===================================================================================== */
var IND = null, IND_ORIG = null, IND_BASE = '', IND_P = null;
var KPI_CFG = null, KPI_CFG_T = 0, KPI_CFG_P = null, KPI_VAL = null, KPI_VAL_T = 0, KPI_VAL_P = null;
const KPI_FORMATOS = [['monto', 'Monto con moneda'], ['numero', 'Número'], ['porcentaje', 'Porcentaje (%)']];
const KPI_PERIODOS = [['dia', 'Por día'], ['semana', 'Por semana'], ['mes', 'Por mes'], ['trimestre', 'Por trimestre'], ['anio', 'Por año']];
const KPI_ESTADOS = {ok: 'En meta', warn: 'Cerca de la meta', bad: 'Necesita atención'};
/** De dónde sale cada métrica (para saber qué pedir y a qué módulo enlazar). */
const KPI_FUENTE = {
  ventasMes: ['mes', 'comercial'], cierresMes: ['mes', 'comercial'], gananciaMes: ['mes', 'comercial'], costoCierre: ['mes', 'comercial'], leadsMes: ['mes', 'comercial'], conversion: ['mes', 'comercial'],
  ingresos: ['won', 'oportunidades'], leadsDia: ['dia', 'comercial'], tiempoRespuesta: ['dia', 'bandeja'], inversionAds: ['ads', 'comercial'], costoLead: ['ads', 'comercial'], retornoAds: ['ads', 'comercial'],
  ticketPromedio: ['efic', 'comercial'], tasaCierre: ['efic', 'comercial'], cicloVenta: ['efic', 'comercial'],
  sinLeer: ['dash', 'bandeja'], conversaciones: ['dash', 'bandeja'], contactos: ['dash', 'contactos'], oportunidadesAbiertas: ['dash', 'oportunidades'], valorAbierto: ['dash', 'oportunidades'],
  leadsEmbudo: ['emb', 'oportunidades'], citas: ['emb', 'oportunidades'], cierresEmbudo: ['emb', 'oportunidades'],
  tareasPendientes: ['tareas', 'tareas'], tareasVencidas: ['tareas', 'tareas'], conveniosPorFirmar: ['contratos', 'convenios'], cobrosPendientes: ['ventas', 'ventas'],
};
/** Cifra del ARP Comercial que corresponde a cada métrica (por su rótulo original). */
const KPI_ARP = {
  leadsDia: /^leads (de hoy|del d[ií]a)/i, sinLeer: /^sin leer/i, conversaciones: /^conversaciones( atendidas)?$/i, oportunidadesAbiertas: /^oportunidades abiertas/i,
  tiempoRespuesta: /^tiempo de respuesta/i, inversionAds: /^invertido/i, costoLead: /^coste? por lead/i, retornoAds: /^retorno por cada 100/i,
  ventasMes: /^ventas ganadas del mes/i, costoCierre: /^costo por cierre/i, gananciaMes: /^ganancia real del mes/i,
  ticketPromedio: /^ticket promedio/i, tasaCierre: /^tasa de cierre/i, cicloVenta: /^tiempo de cierre promedio/i,
};
function indCargar(force) {
  if (IND && !force) return Promise.resolve(IND);
  IND_P ??= agoraApi('workspace/indicadores?period=' + mesActualYM()).then(d => { indAplicar(d); return IND; }).finally(() => { IND_P = null; });
  return IND_P;
}
function indAplicar(d) {
  IND_ORIG = d; KPI_CFG = {kpis: d.config?.kpis || [], fuentes: d.fuentes || []}; KPI_CFG_T = Date.now();
  const mes = d.mes || {};
  IND = {kpis: kClon(d.config?.kpis || []), fuentes: d.fuentes || [], asesores: d.asesores || [], canEdit: !!d.canEdit, porDefecto: !!d.porDefecto, actualizado: d.config?.actualizado, por: d.config?.por,
    mes: {period: mes.period || mesActualYM(), teamGoal: mes.teamGoal ?? null, green: mes.green ?? 100, amber: mes.amber ?? 70, closingWord: mes.closingWord || 'cierres', goals: {...(mes.goals || {})}, otherAds: mes.otherAds ?? null, fixedCosts: mes.fixedCosts ?? null}};
  IND_BASE = indFirma();
}
const indFirma = () => JSON.stringify({k: IND?.kpis, m: IND?.mes});
function indSucio() { return !!IND && indFirma() !== IND_BASE; }
function indDescartar() { if (IND_ORIG) indAplicar(IND_ORIG); }
const kpiFuente = id => (IND?.fuentes || KPI_CFG?.fuentes || []).find(f => f.id === id);
const kpiNombreFuente = id => id === 'personalizado' ? 'Personalizado' : kpiFuente(id)?.nombre || id;
async function indGuardar() {
  const vm = IND.kpis.find(k => k.fuente === 'ventasMes');
  if (vm) { IND.mes.teamGoal = vm.meta; IND.mes.green = vm.verde; IND.mes.amber = vm.ambar; }
  const d = await agoraApi('workspace/indicadores', {method: 'PUT', body: {kpis: IND.kpis, mes: IND.mes}});
  indAplicar(d); KPI_VAL = null; if (typeof TABLERO_DATOS !== 'undefined') TABLERO_DATOS = null;
  return d;
}
/* ---------- Valores actuales ---------- */
async function kpiValores(kpis, force) {
  if (KPI_VAL && !force && Date.now() - KPI_VAL_T < 60000) return KPI_VAL;
  if (KPI_VAL_P) return KPI_VAL_P;
  const usa = new Set();
  for (const k of kpis || []) { if (k.fuente === 'personalizado') { usa.add(k.formula?.a); usa.add(k.formula?.b); } else usa.add(k.fuente); }
  const pide = new Set([...usa].map(f => KPI_FUENTE[f]?.[0]).filter(Boolean));
  const tr = p => p.then(v => v, () => null);
  KPI_VAL_P = (async () => {
    const [dash, mes, won, dia, ads, efic, tareas, contratos, emb, ventas] = await Promise.all([
      pide.has('dash') ? tr(agoraApi(dashPedido())) : null,
      pide.has('mes') ? tr(agoraApi('workspace/board-month?period=' + mesActualYM())) : null,
      pide.has('won') ? tr(agoraApi('workspace/won')) : null,
      pide.has('dia') ? tr(agoraApi(`workspace/dia?period=${mesActualYM()}&date=${hoyYMD()}`)) : null, // 2.19.0: mismos datos que pide el Dashboard (se comparte la consulta)
      pide.has('ads') ? tr(agoraApi(`workspace/ads?period=${mesActualYM()}&date=${hoyYMD()}`)) : null,
      pide.has('efic') ? tr(agoraApi(`workspace/eficacia?period=${mesActualYM()}&date=${hoyYMD()}`)) : null,
      pide.has('tareas') ? tr(agoraApi('workspace/tareas')) : null,
      pide.has('contratos') && typeof loadContratos === 'function' ? tr(Promise.resolve().then(() => loadContratos())) : null,
      pide.has('emb') && (esAdmin() || esSuperAdmin()) ? tr(EMB ? Promise.resolve(EMB_ORIG) : agoraApi('workspace/embudos')) : null,
      pide.has('ventas') ? tr(agoraApi('workspace/ventas')) : null,
    ]);
    const n = v => v == null || v === '' || !Number.isFinite(Number(v)) ? null : Number(v);
    const v = {};
    if (dash) { v.conversaciones = n(dash.conversations?.total); v.sinLeer = n(dash.conversations?.unread); v.contactos = n(dash.contacts); v.oportunidadesAbiertas = n(dash.opportunities?.count); v.valorAbierto = n(dash.opportunities?.value); }
    if (mes) {
      const s = mes.sales || {}, team = Array.isArray(mes.team) ? mes.team : [];
      v.ventasMes = n(s.total); v.cierresMes = n(s.closings); v.gananciaMes = n(mes.profitability?.profit); v.costoCierre = n(mes.profitability?.costPerClosing);
      const leads = team.reduce((a, t) => a + (Number(t.leads) || 0), 0); v.leadsMes = team.some(t => t.leads != null) ? leads : null;
      v.conversion = v.leadsMes ? (Number(s.closings) || 0) / v.leadsMes * 100 : null;
      v.ticketPromedio = s.closings ? (Number(s.total) || 0) / s.closings : null;
    }
    if (won) v.ingresos = n(won.totals?.sum);
    if (dia) { v.leadsDia = n(dia.leads); v.tiempoRespuesta = dia.slaPromedioSeg != null ? Math.round(Number(dia.slaPromedioSeg) / 6) / 10 : null; }
    if (ads && ads.estado !== 'sin-conexion') { v.inversionAds = n(ads.mes); v.costoLead = n(ads.costePorLead); v.retornoAds = n(ads.retornoPorCien); }
    if (efic) { v.ticketPromedio = n(efic.ticket) ?? v.ticketPromedio ?? null; v.tasaCierre = n(efic.tasaCierre); v.cicloVenta = n(efic.duracionPromedioDias); }
    if (tareas) {
      const it = Array.isArray(tareas.items) ? tareas.items : [], hoy = hoyYMD(), abiertas = it.filter(t => !['hecha', 'completada'].includes(t.estado));
      v.tareasPendientes = n(tareas.resumen?.pendientes) ?? abiertas.length; v.tareasVencidas = n(tareas.resumen?.vencidas) ?? abiertas.filter(t => t.vence && t.vence < hoy).length;
    }
    if (Array.isArray(contratos)) v.conveniosPorFirmar = contratos.filter(c => c.estado === 'ENVIADO').length;
    if (emb?.pipelines) {
      const cuenta = tipo => emb.pipelines.reduce((a, p) => a + (p.stages || []).filter(s => s.kpi === tipo).reduce((b, s) => b + (emb.conteos?.[p.id + '|' + s.id]?.abiertas ?? emb.conteos?.[p.id + '|' + s.id]?.n ?? 0), 0), 0);
      v.leadsEmbudo = cuenta('lead'); v.citas = cuenta('cita'); v.cierresEmbudo = emb.pipelines.reduce((a, p) => a + (p.stages || []).filter(s => s.kpi === 'cierre').reduce((b, s) => b + (emb.conteos?.[p.id + '|' + s.id]?.n ?? 0), 0), 0);
    }
    // 2.1.17: Ventas registradas devuelve resumen.porCobrar por moneda ({USD: 120, ...}); se suma la moneda de la subcuenta (o todo si es una sola).
    const porCobrar = o => { if (!o || typeof o !== 'object') return null; const m = ESPACIO?.moneda || 'USD', ks = Object.keys(o); return ks.length ? (o[m] != null ? +o[m] : ks.length === 1 ? +o[ks[0]] : ks.reduce((t, k) => t + (+o[k] || 0), 0)) : 0; };
    if (ventas) v.cobrosPendientes = n(ventas.resumen?.pendiente ?? ventas.totales?.pendiente ?? ventas.pendiente ?? porCobrar(ventas.resumen?.porCobrar));
    KPI_VAL = v; KPI_VAL_T = Date.now(); return v;
  })().finally(() => { KPI_VAL_P = null; });
  return KPI_VAL_P;
}
function kpiValor(k, v) {
  if (!v) return null;
  if (k.fuente === 'personalizado') {
    const f = k.formula || {}, a = v[f.a], b = v[f.b];
    if (a == null || b == null) return null;
    let r = f.op === '/' ? (b ? a / b : null) : a - b;
    if (r != null && f.porCien) r *= 100;
    return r;
  }
  return v[k.fuente] ?? null;
}
/** Semáforo: avance contra la meta, en %. Con «menos es mejor» el avance es meta ÷ valor. */
function kpiEstado(k, val) {
  const meta = k.meta == null || k.meta === '' ? null : Number(k.meta);
  if (val == null || meta == null || !Number.isFinite(meta)) return null;
  let r;
  if (k.sentido === 'menos') r = meta === 0 ? (val <= 0 ? 100 : 0) : val <= 0 ? 200 : meta / val * 100;
  else { if (meta <= 0) return null; r = val / meta * 100; }
  const verde = Number(k.verde ?? 100), ambar = Number(k.ambar ?? 70);
  return {r, e: r >= verde ? 'ok' : r >= ambar ? 'warn' : 'bad'};
}
const KPI_NF = new Intl.NumberFormat('es-VE', {maximumFractionDigits: 1});
function kpiFmt(k, v) {
  if (v == null || !Number.isFinite(Number(v))) return '—';
  const r = Math.round(Number(v) * 10) / 10;
  if (k.formato === 'monto') return agenciaMonto(Math.round(Number(v) * 100) / 100, k.moneda || ESPACIO?.moneda || 'USD');
  if (k.formato === 'porcentaje') return `${KPI_NF.format(r)} %`;
  return KPI_NF.format(r);
}
const kpiMetaTxt = k => k.meta == null || k.meta === '' ? 'Sin meta' : `Meta ${kpiFmt(k, k.meta)}${k.periodo && k.periodo !== 'mes' ? ' ' + (KPI_PERIODOS.find(p => p[0] === k.periodo)?.[1] || '').toLowerCase() : ' al mes'}`;
/** 2.50.16 · Lo que separa la cifra de su meta («Faltan 12», «Sobran US$ 3»). Vacío si ya la cumple. */
function kpiFalta(k, val, st = kpiEstado(k, val)) {
  if (!st || st.r >= 100) return '';
  const meta = Number(k.meta), d = Math.round(Math.abs(meta - val) * 100) / 100; if (!d) return '';
  const n = k.formato === 'porcentaje' ? `${KPI_NF.format(d)} ${d === 1 ? 'punto' : 'puntos'}` : kpiFmt(k, d);
  return `${k.sentido === 'menos' ? 'Sobra' : 'Falta'}${d === 1 && k.formato !== 'monto' ? '' : 'n'} ${n}`;
}
/** 2.50.16 · Por dónde empezar: el indicador más lejos de su meta, con acceso a su módulo. Si todos la cumplen, no sale nada. */
function kpiReco(lista, v) {
  const p = lista.map(k => { const val = kpiValor(k, v), st = kpiEstado(k, val); return {k, val, st}; }).filter(x => x.st && x.st.r < 100).sort((a, b) => a.st.r - b.st.r)[0]; if (!p) return '';
  const link = kpiHref(p.k), falta = kpiFalta(p.k, p.val, p.st);
  return `<aside class="kpi-reco" aria-label="Por dónde empezar"><div><b>Empieza por «${esc(p.k.nombre)}»</b><span>Es lo más lejos de su meta: va en ${esc(kpiFmt(p.k, p.val))} (${Math.round(p.st.r)} %).${falta ? ` ${esc(falta)}.` : ''}</span></div>${link ? `<a class="btn" href="${href(link)}">Abrir ${esc(MODS[Object.keys(MODS).find(m => MODS[m].path === link)]?.name || 'módulo')}</a>` : ''}</aside>`;
}
/* ---------- Pestaña ---------- */
function indTab() {
  if (!IND) return `<section class="panel pf-sec">${secH('pie', 'Indicadores', 'Cargando tus indicadores…')}<div class="emb-sk"><span class="sk w80"></span><span class="sk w60"></span></div><div class="pz-acts"><button type="button" class="btn btn-sm" data-ind-reintentar>${icon('refresh')}Reintentar</button></div></section>`;
  const v = KPI_VAL;
  const fila = (k, i) => {
    const val = kpiValor(k, v), st = kpiEstado(k, val), f = k.fuente === 'personalizado' ? `${kpiNombreFuente(k.formula?.a)} ${k.formula?.op === '/' ? '÷' : '−'} ${kpiNombreFuente(k.formula?.b)}` : kpiNombreFuente(k.fuente);
    return `<li class="pz-item kpi-fila ${k.activo ? 'is-on' : ''}">
      <span class="pz-sw" title="${k.activo ? 'Activo' : 'Oculto'}"><input type="checkbox" role="switch" data-kpi-on="${i}" ${k.activo ? 'checked' : ''} aria-label="Mostrar ${esc(k.nombre)}"><i aria-hidden="true"></i></span>
      <button type="button" class="kpi-fila-tx" data-kpi-editar="${i}"><b>${esc(k.nombre)}${k.inicio ? ' <span class="sc sc-info">En el Inicio</span>' : ''}</b><small>${f !== k.nombre ? esc(f) + ' · ' : ''}${esc(kpiMetaTxt(k))} · ${k.sentido === 'menos' ? 'menos es mejor' : 'más es mejor'}</small></button>
      <span class="kpi-val ${st ? 'kpi-' + st.e : ''}" title="${st ? esc(KPI_ESTADOS[st.e]) : 'Sin meta o sin dato'}">${v ? esc(kpiFmt(k, val)) : '<span class="sk w40"></span>'}${st ? `<small>${Math.round(st.r)} % · ${esc(KPI_ESTADOS[st.e])}</small>` : ''}</span>
      ${pzFlechas('data-kpi-mover', i, i, IND.kpis.length, k.nombre)}
      <button type="button" class="icon-btn" data-kpi-editar="${i}" aria-label="Editar ${esc(k.nombre)}">${icon('edit')}</button>
      <button type="button" class="icon-btn emb-x" data-kpi-quitar="${i}" aria-label="Quitar ${esc(k.nombre)}">${icon('x')}</button></li>`;
  };
  const m = IND.mes, mesNombre = (() => { try { return new Date(m.period + '-15').toLocaleDateString('es-VE', {month: 'long', year: 'numeric'}); } catch { return m.period; } })();
  const inp = (name, val, label, extra = '') => `<label class="fld">${label}<input data-mes="${name}" inputmode="decimal" value="${esc(val ?? '')}" ${extra}></label>`;
  return `<section class="panel pf-sec">${secH('pie', 'Indicadores clave', `Lo que mides para saber si tu negocio va bien. Tu equipo los ve en el Inicio y en el Dashboard con su semáforo.${IND.porDefecto ? ' Estos son los sugeridos: ajústalos a tu negocio.' : ''}`, `<button type="button" class="btn btn-sm" data-kpi-nuevo ${IND.kpis.length >= 40 ? 'disabled' : ''}>${icon('plus')}Agregar indicador</button>`)}
      <ol class="pz-list kpi-lista">${IND.kpis.map(fila).join('') || '<li class="pz-vacio">No tienes indicadores. Agrega el primero.</li>'}</ol>
      <p class="bx-help">Verde y ámbar son el % de avance contra la meta. Con «menos es mejor» (por ejemplo, el costo por lead), el avance es meta ÷ valor: si gastas menos de la meta, vas en verde.</p>
    </section>
    <div class="pz-grid">
    <section class="panel pf-sec">${secH('check', 'Metas del mes · ' + esc(mesNombre), 'Es la misma configuración del mes que usa el Dashboard: lo que cambies aquí se ve allí.', `<a class="btn btn-sm" href="${href('/configuracion')}">${icon('edit')}Configuración mensual</a>`)}
      <div class="bx-grid kpi-mes">
        ${inp('teamGoal', m.teamGoal, 'Meta de ventas del equipo')}
        <label class="fld">Una venta se llama<input data-mes="closingWord" maxlength="30" value="${esc(m.closingWord)}" placeholder="cierres"></label>
        ${inp('green', m.green, 'Verde desde (% de la meta)')}
        ${inp('amber', m.amber, 'Ámbar desde (% de la meta)')}
        ${inp('otherAds', m.otherAds, 'Otros gastos de publicidad')}
        ${inp('fixedCosts', m.fixedCosts, 'Costos fijos del mes')}
      </div>
      ${IND.asesores.length ? `<p class="pz-l">Meta por asesor</p><div class="kpi-metas">${IND.asesores.map(a => `<label class="fld"><span>${esc(a.name)}</span><input data-meta-asesor="${esc(a.id)}" inputmode="decimal" value="${esc(m.goals[a.id] ?? '')}" placeholder="Sin meta"></label>`).join('')}</div>` : ''}
      <p class="bx-help">Las metas por asesora y los costos del reporte de Gestión Comercial siguen en <a class="btn-frase" href="${href('/configuracion')}">Configuración mensual</a>.</p>
    </section>
    ${pzArp()}</div>`;
}
function indConectar(root) {
  root.querySelector('[data-ind-reintentar]')?.addEventListener('click', async e => { busy(e.currentTarget, true, 'Cargando…'); try { await indCargar(true); } catch (x) { toast(x.message); } repaint(); });
  if (!IND) return;
  if (!KPI_VAL && agoraReady()) kpiValores(IND.kpis).then(() => { if (R.view === 'personalizar' && PZ_TAB === 'indicadores' && !document.querySelector('.modal')) repaint(); }).catch(() => {});
  root.querySelectorAll('[data-kpi-on]').forEach(c => c.onchange = () => { IND.kpis[+c.dataset.kpiOn].activo = c.checked; repaint(); });
  root.querySelectorAll('[data-kpi-mover]').forEach(b => b.onclick = () => { const [i, d] = b.dataset.kpiMover.split('|').map(Number), j = i + d; if (j < 0 || j >= IND.kpis.length) return; [IND.kpis[i], IND.kpis[j]] = [IND.kpis[j], IND.kpis[i]]; repaint(); });
  root.querySelectorAll('[data-kpi-editar]').forEach(b => b.onclick = () => kpiEditar(+b.dataset.kpiEditar));
  root.querySelectorAll('[data-kpi-quitar]').forEach(b => b.onclick = () => { const k = IND.kpis[+b.dataset.kpiQuitar]; confirmModal('¿Quitar este indicador?', `«${esc(k.nombre)}» deja de verse en el Inicio y en el Dashboard. Puedes volver a agregarlo cuando quieras.`, 'Quitar', async () => { IND.kpis.splice(IND.kpis.indexOf(k), 1); setTimeout(repaint, 0); }, true); });
  root.querySelector('[data-kpi-nuevo]')?.addEventListener('click', () => kpiEditar(-1));
  const num = s => { s = String(s ?? '').trim().replace(/\s/g, ''); if (!s) return null; s = s.includes(',') ? s.replace(/\./g, '').replace(',', '.') : s; const n = Number(s); return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) / 100 : NaN; };
  root.querySelectorAll('[data-mes]').forEach(i => i.oninput = () => {
    const k = i.dataset.mes;
    if (k === 'closingWord') IND.mes.closingWord = i.value.trim().slice(0, 30);
    else { const n = num(i.value); i.setAttribute('aria-invalid', Number.isNaN(n) ? 'true' : 'false'); if (Number.isNaN(n)) return; IND.mes[k] = k === 'green' || k === 'amber' ? (n ?? (k === 'green' ? 100 : 70)) : n; }
    const vm = IND.kpis.find(x => x.fuente === 'ventasMes'); if (vm) { vm.meta = IND.mes.teamGoal; vm.verde = IND.mes.green; vm.ambar = IND.mes.amber; }
    pzPieRefrescar(root);
  });
  root.querySelectorAll('[data-meta-asesor]').forEach(i => i.oninput = () => { const n = num(i.value); i.setAttribute('aria-invalid', Number.isNaN(n) ? 'true' : 'false'); if (Number.isNaN(n)) return; if (n == null) delete IND.mes.goals[i.dataset.metaAsesor]; else IND.mes.goals[i.dataset.metaAsesor] = n; pzPieRefrescar(root); });
}
function kpiEditar(i) {
  const nuevo = i < 0, base = nuevo ? {id: kNuevoId('kpi'), fuente: 'ventasMes', nombre: '', activo: true, inicio: false, meta: null, periodo: 'mes', formato: 'monto', moneda: null, verde: 100, ambar: 70, sentido: 'mas', formula: null} : IND.kpis[i];
  const k = kClon(base), fuentes = IND.fuentes;
  const opF = sel => fuentes.map(f => `<option value="${esc(f.id)}" ${sel === f.id ? 'selected' : ''}>${esc(f.nombre)}</option>`).join('');
  const s = openModal(modalHead(nuevo ? 'Agregar indicador' : 'Editar indicador', nuevo ? 'Elige qué medir y cuál es la meta' : esc(k.nombre)) + `<form class="bx-form kpi-form" novalidate>
    <div class="bx-grid">
      <fieldset class="bx bx-wide"><legend>${icon('pie')}Qué mide</legend>
        <div class="bx-row"><label class="fld">Fuente<select name="fuente">${opF(k.fuente)}<option value="personalizado" ${k.fuente === 'personalizado' ? 'selected' : ''}>Personalizado: A ÷ B o A − B</option></select></label>
        <label class="fld">Nombre que se muestra<input name="nombre" maxlength="60" required value="${esc(k.nombre)}" placeholder="${esc(kpiNombreFuente(k.fuente))}"></label></div>
        <div class="bx-row kpi-formula" ${k.fuente === 'personalizado' ? '' : 'hidden'}><label class="fld">Métrica A<select name="fa">${opF(k.formula?.a || 'ventasMes')}</select></label><label class="fld kpi-op">Operación<select name="fop"><option value="/" ${k.formula?.op !== '-' ? 'selected' : ''}>÷ dividida entre</option><option value="-" ${k.formula?.op === '-' ? 'selected' : ''}>− menos</option></select></label><label class="fld">Métrica B<select name="fb">${opF(k.formula?.b || 'leadsMes')}</select></label></div>
        <label class="bx-check kpi-formula" ${k.fuente === 'personalizado' ? '' : 'hidden'}><input type="checkbox" name="fpc" ${k.formula?.porCien ? 'checked' : ''}> Multiplicar por 100 (para verlo como %)</label>
      </fieldset>
      <fieldset class="bx"><legend>${icon('check')}Meta</legend>
        <div class="bx-row"><label class="fld">Meta<input name="meta" inputmode="decimal" value="${esc(k.meta ?? '')}" placeholder="Sin meta"></label><label class="fld">Periodo<select name="periodo">${KPI_PERIODOS.map(([v, l]) => `<option value="${v}" ${k.periodo === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label></div>
        <div class="bx-row"><label class="fld">Formato<select name="formato">${KPI_FORMATOS.map(([v, l]) => `<option value="${v}" ${k.formato === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label><label class="fld kpi-moneda" ${k.formato === 'monto' ? '' : 'hidden'}>Moneda<select name="moneda"><option value="">La de la subcuenta</option>${['USD', 'VES', 'EUR'].map(m => `<option ${k.moneda === m ? 'selected' : ''}>${m}</option>`).join('')}</select></label></div>
        ${k.fuente === 'ventasMes' ? '<p class="bx-help">Esta meta es la meta del equipo del mes: la misma que usa el Dashboard.</p>' : ''}
      </fieldset>
      <fieldset class="bx"><legend>${icon('tune')}Semáforo</legend>
        <div class="kpi-sentido" role="radiogroup" aria-label="Qué es mejor"><label><input type="radio" name="sentido" value="mas" ${k.sentido !== 'menos' ? 'checked' : ''}><span><b>Más es mejor</b><small>Ventas, leads, conversión…</small></span></label><label><input type="radio" name="sentido" value="menos" ${k.sentido === 'menos' ? 'checked' : ''}><span><b>Menos es mejor</b><small>Costos, tiempos, vencidas…</small></span></label></div>
        <div class="bx-row"><label class="fld">Verde desde (%)<input name="verde" inputmode="decimal" value="${esc(k.verde ?? 100)}"></label><label class="fld">Ámbar desde (%)<input name="ambar" inputmode="decimal" value="${esc(k.ambar ?? 70)}"></label></div>
      </fieldset>
      <fieldset class="bx bx-wide"><legend>${icon('eye')}Dónde se ve</legend>
        <label class="bx-check"><input type="checkbox" name="activo" ${k.activo ? 'checked' : ''}> Activo (se ve en el Dashboard y en esta lista)</label>
        <label class="bx-check"><input type="checkbox" name="inicio" ${k.inicio ? 'checked' : ''}> Mostrarlo en el Inicio de la subcuenta, con su semáforo</label>
      </fieldset>
    </div>
    <p class="fld-err" role="alert"></p>
    <div class="bx-foot"><p class="bx-help">Se aplica al guardar los cambios de Personalizar.</p><div class="acts"><button type="button" class="btn" data-close>Cancelar</button><button type="submit" class="btn btn-cta">${nuevo ? 'Agregar' : 'Listo'}</button></div></div>
  </form>`, {wide: true});
  const f = s.querySelector('form');
  f.fuente.onchange = () => {
    const fu = kpiFuente(f.fuente.value), pers = f.fuente.value === 'personalizado';
    s.querySelectorAll('.kpi-formula').forEach(x => x.hidden = !pers);
    if (fu) { f.formato.value = fu.formato; f.querySelector(`[name=sentido][value=${fu.sentido}]`).checked = true; f.nombre.placeholder = fu.nombre; }
    s.querySelector('.kpi-moneda').hidden = f.formato.value !== 'monto';
  };
  f.formato.onchange = () => { s.querySelector('.kpi-moneda').hidden = f.formato.value !== 'monto'; };
  f.onsubmit = e => {
    e.preventDefault();
    const err = f.querySelector('.fld-err'), num = (v, nombre) => { v = String(v || '').trim().replace(/\s/g, ''); if (!v) return null; v = v.includes(',') ? v.replace(/\./g, '').replace(',', '.') : v; const n = Number(v); if (!Number.isFinite(n) || n < 0) throw new Error(`«${nombre}»: escribe un número positivo.`); return Math.round(n * 100) / 100; };
    try {
      const fuente = f.fuente.value, nombre = f.nombre.value.trim() || kpiNombreFuente(fuente);
      if (fuente === 'personalizado' && f.fa.value === f.fb.value && f.fop.value === '-') throw new Error('A − A siempre da cero: elige dos métricas distintas.');
      const verde = num(f.verde.value, 'Verde desde') ?? 100, ambar = num(f.ambar.value, 'Ámbar desde') ?? 70;
      if (ambar > verde) throw new Error('El ámbar no puede ser mayor que el verde.');
      const out = {id: k.id, fuente, nombre: nombre.slice(0, 60), activo: f.activo.checked, inicio: f.inicio.checked, meta: num(f.meta.value, 'Meta'), periodo: f.periodo.value, formato: f.formato.value, moneda: f.formato.value === 'monto' ? (f.moneda.value || null) : null, verde, ambar, sentido: f.querySelector('[name=sentido]:checked')?.value || 'mas', formula: fuente === 'personalizado' ? {a: f.fa.value, op: f.fop.value, b: f.fb.value, porCien: f.fpc.checked} : null};
      if (fuente === 'ventasMes') {
        if (IND.kpis.some((x, j) => x.fuente === 'ventasMes' && j !== i)) throw new Error('Ya tienes un indicador de ventas del mes: edítalo en vez de repetirlo.');
        IND.mes.teamGoal = out.meta; IND.mes.green = verde; IND.mes.amber = ambar;
      }
      if (nuevo) IND.kpis.push(out); else IND.kpis[i] = out;
      closeModal(); repaint();
    } catch (x) { err.textContent = x.message; }
  };
}
