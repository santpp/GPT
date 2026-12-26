/* © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt. */
"use strict";
/* Ágora · núcleo · tablero comercial heredado y Configuración mensual. Fuente de public_html/assets/agora-app.js: se edita aquí y luego python3 tools/unir-app.py. */

/* =====================================================================================
   El tablero comercial, tal como vino, con el puente del sistema
   ===================================================================================== */
const tbIr = p => go(p);

function montarTablero(D, A) {
/* Dentro del tablero, «render» repinta el módulo, «region» solo la zona de la tabla y
   «go» navega a otro módulo del tablero por su identificador. */
const render = () => TB.repintar();
const region = () => TB.region();
const go = id => tbIr(tbPath(id));

/* ---------- Ayudas de formato y números (tablero comercial, líneas 10-35) ---------- */
/* $, $$, esc, norm e icon vienen del panel. */
const NF = (a, b) => new Intl.NumberFormat('es-VE', {minimumFractionDigits: a, maximumFractionDigits: b});
const f0 = NF(0, 0), f1 = NF(1, 1), f2 = NF(2, 2);
const usd = c => c == null ? '—' : (c < 0 ? '−US$ ' : 'US$ ') + f2.format(Math.abs(c) / 100);
const usdK = c => 'US$ ' + (Math.abs(c) >= 100000 ? f1.format(c / 100000) + ' mil' : f0.format(c / 100));
const int = n => n == null || n === '' ? '—' : f0.format(n);
const pct = (x, d = 1) => x == null || typeof x !== 'number' || !isFinite(x) ? (typeof x === 'string' ? x : '—') : NF(d, d).format(x * 100) + ' %';
const sum = (a, k) => a.reduce((n, r) => n + (k ? (r[k] || 0) : (r || 0)), 0);
const MES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
const objs = t => t ? t.rows.map(r => Object.fromEntries(t.cols.map((c, i) => [c, r[i]]))) : [];
const cleanName = s => String(s).replace(/^(Br\.|Lic\.|Lcda\.|Lcdo\.|T\.S\.U)\s*/, '').replace(/\s+/g, ' ').trim();
const titleCase = s => String(s).toLowerCase().replace(/(^|\s)\S/g, c => c.toUpperCase());
const item = (list, label) => (list.find(x => String(x[0]).toLowerCase().startsWith(label.toLowerCase())) || [])[1];
const dmy = s => s ? s.slice(0, 10).split('-').reverse().join('/') : '—';
const first = s => norm(cleanName(s)).split(' ')[0];
const ME = A.session();
const can = id => A.can(id);
/* ---------- Memoria de datos por mes (tablero comercial, líneas 44-134) ---------- */
const PROPIAS = !can('ver.ventas') && can('ver.ventas.propias');
const pad2 = n => String(n).padStart(2, '0');
const keyOf = (y, m) => `${y}-${pad2(m + 1)}`;
const parseKey = k => ({y: +k.slice(0, 4), m: +k.slice(5, 7) - 1});
const yearOfTitle = t => +(String(t).match(/\b(20\d\d)\b/) || [])[1] || new Date().getFullYear();
const monthOfTitle = t => MES.findIndex(m => norm(t).includes(norm(m)));
const REPS = {};
for (const [k, r] of Object.entries(D.reports || {})) {
  if (!r.gc) continue;
  const key = k !== '_' ? k : keyOf(yearOfTitle(r.gc.title), Math.max(0, monthOfTitle(r.gc.title)));
  REPS[key] = r;
}
const REPKEYS = Object.keys(REPS).sort();
if (!REPKEYS.length) throw new Error('Este archivo no trae ningún reporte de gestión.');
/* Histórico por año: {2025: [{v, p} × 12], 2026: [...]}. Los reportes más recientes completan y corrigen a los anteriores. */
const HISTY = {};
for (const key of REPKEYS) {
  const ry = parseKey(key).y;
  REPS[key].hist.rows.forEach((r, i) => {
    for (const [y, v, p] of [[ry - 1, r[1], r[2]], [ry, r[3], r[4]]]) {
      const row = (HISTY[y] ||= Array.from({length: 12}, () => ({v: null, p: null})))[i];
      if (v != null) row.v = v; if (p != null) row.p = p;
    }
  });
}
const hv = (y, m) => HISTY[y]?.[m] || {v: null, p: null};
const INVY = parseKey(REPKEYS.at(-1)).y;              // la facturación viene del reporte más reciente
const INV = objs(D.inv);
const invMonths = [...new Set(INV.map(r => r.mes))].sort((a, b) => a - b);
const invBy = (k, rows = INV) => Object.entries(rows.reduce((m, r) => { const g = m[r[k] || 'Sin dato'] ||= {n: 0, v: 0}; g.n++; g.v += r.monto || 0; return m; }, {})).map(([l, g]) => ({l, ...g}));
const notes = () => A.notes();
const TODAY = new Date();
const TODAYA = TODAY.getFullYear() * 12 + TODAY.getMonth();
const absOf = (y, m) => y * 12 + m;
const MINA = absOf(Math.min(...Object.keys(HISTY).map(Number), ...REPKEYS.map(k => parseKey(k).y)), 0);
const MAXA = Math.max(TODAYA + 1, ...REPKEYS.map(k => { const p = parseKey(k); return absOf(p.y, p.m); }));
const statusOf = a => { const y = Math.floor(a / 12), m = a % 12; return REPS[keyOf(y, m)] ? 'rep' : a > TODAYA ? 'proj' : a === TODAYA ? 'cur' : hv(y, m).v != null ? 'hist' : 'none'; };

/* Estado del período y cifras derivadas (se recalculan en applyPeriod) */
let DY, P, CUT, REPY, REPKEY, CURM, NEXTM;
let HAS, SALES, CAT, hist, lastIdx, GT, ADV, ytd25, ytd26, cur, metaReal, metaIdeal, pup, ocu, rent, C, ISSUES, HOJAS;
const isProj = m => absOf(DY, m) > TODAYA;
const HASREP = () => REPKEY === keyOf(DY, P);
const repLabel = () => `${MES[CUT].toLowerCase()} de ${REPY}`;
const repAbs = () => absOf(REPY, CUT);
const hojaOf = name => HOJAS.find(x => first(x) === first(name));
const openIssues = () => ISSUES.filter(i => !notes()[i.id]?.resuelta);
/* Serie de los últimos n meses hasta el período elegido, cruzando de año si hace falta */
const seriesBack = n => Array.from({length: n}, (_, i) => { const a = absOf(DY, P) - (n - 1 - i), y = Math.floor(a / 12), m = a % 12; return {mes: y !== DY ? `${MES[m].slice(0, 3)} ${String(y).slice(2)}` : MES[m], v26: hv(y, m).v, v25: hv(y - 1, m).v, p26: hv(y, m).p, p25: hv(y - 1, m).p}; });
function applyPeriod() {
  const key = keyOf(DY, P);
  REPKEY = REPS[key] ? key : (REPKEYS.filter(k => k <= key).at(-1) || REPKEYS[0]);
  ({y: REPY, m: CUT} = parseKey(REPKEY));
  const r = REPS[REPKEY];
  Object.assign(D, r);
  HAS = {facturas: !!D.inv && DY === INVY, costos: !!r.costs, calidad: !!r.issues, ventas: r.sales.rows.length > 0};
  SALES = objs(r.sales);
  CAT = Object.fromEntries(r.catalog.rows.map(x => [x[0], x[1]]));
  hist = MES.map((mes, i) => ({mes, v25: hv(DY - 1, i).v, p25: hv(DY - 1, i).p, v26: hv(DY, i).v, p26: hv(DY, i).p}));
  hist.forEach(h => { h.dv = h.v26 != null && h.v25 ? h.v26 / h.v25 - 1 : null; h.dp = h.p26 != null && h.p25 ? h.p26 / h.p25 - 1 : null; }); // 2.50.20: la tabla de Tendencias las pedía y salían vacías
  lastIdx = HASREP() ? P : hist.reduce((n, h, i) => h.v26 != null && i <= P ? i : n, -1);
  const upTo = hist.slice(0, lastIdx + 1);
  ytd25 = sum(upTo, 'v25'); ytd26 = sum(upTo, 'v26');
  cur = hist[Math.max(0, lastIdx)];
  GT = r.gc.total; ADV = r.gc.advisors;
  metaReal = item(r.metas.recaudacion.items, 'Meta Real') * 100; metaIdeal = item(r.metas.recaudacion.items, 'Meta Ideal') * 100;
  pup = Object.fromEntries(r.metas.pupitres.items.map(([k, v]) => [k.replace(/[:%]/g, '').trim(), v]));
  ocu = Object.fromEntries(r.metas.ocupacion.items.map(([k, v]) => [k.replace(/[:%]/g, '').trim(), v]));
  rent = r.rent ? Object.fromEntries(r.rent.rows.map(x => [x[0], x])) : null;
  C = r.costs || null;
  ISSUES = r.issues || [];
  HOJAS = [...new Set(SALES.map(x => x.hoja))];
  CURM = DY === TODAY.getFullYear() ? TODAY.getMonth() : DY < TODAY.getFullYear() ? 11 : -1;
  NEXTM = Math.min(11, CURM + 1);
}
/* Arranca en el mes del reporte más reciente */
({y: DY, m: P} = parseKey(REPKEYS.at(-1)));
applyPeriod();

const PERIOD_VIEWS = ['resumen', 'equipo', 'marketing', 'ventas', 'costos', 'catalogo', 'tendencias', 'facturas', 'configuracion'];
/* Ventana de la barra: mes anterior, elegido y siguiente (sin pasar de los límites con datos) */
const periodWindow = () => { const a = absOf(DY, P), w = [a - 1, a, a + 1].filter(x => x >= MINA && x <= MAXA); return w; };
function setAbs(a, announce) {
  a = Math.max(MINA, Math.min(MAXA, a)); if (a === absOf(DY, P)) return;
  DY = Math.floor(a / 12); P = a % 12;
  applyPeriod();
  if (HAS.facturas) { state.facturas.mes = invMonths.includes(P + 1) ? String(P + 1) : (isProj(P) ? String(P + 1) : ''); state.facturas.p = 0; }
  TB.alMes(keyOf(DY, P));
  render();
  if (announce) { const s = statusOf(a); toast(`${MES[P]} ${DY}${s === 'rep' ? ' · reporte completo' : s === 'proj' ? ' · proyección' : s === 'cur' ? ' · mes en curso' : s === 'hist' ? ' · solo histórico' : ' · sin datos'}`); }
}
const setPeriod = (m, announce) => setAbs(absOf(DY, m), announce);
/* ---------- Componentes (tablero comercial, líneas 169-266) ---------- */
/* =====================================================================================
   Componentes
   ===================================================================================== */
const metric = (l, v, f = '', what = '', cls = '') => `<div class="micro ${cls}"${what ? ` data-what="${esc(what)}" data-wl="${esc(l)}"` : ''}><h3>${l}</h3><p class="t-metric" style="margin:0">${v}</p>${f ? `<span class="f">${f}</span>` : ''}</div>`;
const delta = (a, b) => b ? `<span class="${a >= b ? 'up' : 'down'}">${a >= b ? '▲' : '▼'} ${pct(a / b - 1)}</span>` : '';
const src = s => `<p class="src">Fuente: ${esc(s)}</p>`;
const panel = (title, sub, body, extra = '', cls = '') => `<section class="panel ${cls}"><div class="panel-h"><div><h2 class="t-panel">${title}</h2>${sub ? `<p>${sub}</p>` : ''}</div>${extra}</div>${body}</section>`;
const sec = t => `<h2 class="t-sec">${t}</h2>`;
const flag = v => `<span class="sc sc-warn">${esc(v)}</span>`;
const head = (eyebrow, title, lede, acts = '') => `<div class="mod-h"><div>${headMismo(eyebrow, title) ? '' : `<p class="t-label">${eyebrow}</p>`}<h1 class="t-module">${title}</h1>${lede ? `<p class="lede">${lede}</p>` : ''}</div>${acts ? `<div class="acts">${acts}</div>` : ''}</div>`;
const reportNote = () => !HASREP() ? `<div class="note-gold note-row top"><span>Estás viendo el reporte de <b>${repLabel()}</b>, el más cercano con datos completos. ${isProj(P) ? `${MES[P]} es una proyección.` : `${MES[P]} todavía no tiene reporte de gestión.`}</span><button class="btn btn-sm" type="button" data-period="${repAbs()}">Ver ${repLabel()}</button></div>` : '';
function seg(key, options, value, label, cls = '') {
  return `<div class="seg ${cls}" role="radiogroup" aria-label="${esc(label)}" data-seg="${key}"><span class="seg-thumb"></span>${options.map(([v, l, n]) => `<button type="button" class="seg-b ${String(v) === String(value) ? 'is-on' : ''}" role="radio" aria-checked="${String(v) === String(value)}" data-v="${esc(v)}">${l}${n != null ? ` <span class="n">${int(n)}</span>` : ''}</button>`).join('')}</div>`;
}
function placeThumbs(root = document, animate = false) {
  $$('.seg', root).forEach(s => {
    const on = s.querySelector('.seg-b.is-on'), th = s.querySelector('.seg-thumb'); if (!th) return;
    if (!on) { th.style.opacity = 0; return; }
    if (!animate) th.style.transition = 'none';
    th.style.opacity = 1; th.style.width = on.offsetWidth + 'px'; th.style.transform = `translateX(${on.offsetLeft}px)`;
    if (!animate) { th.offsetWidth; th.style.transition = ''; }
  });
}
const monthSeg = cls => seg('period', periodWindow().map(a => { const y = Math.floor(a / 12), m = a % 12; return [a, `${MES[m].slice(0, 3)}${y !== DY ? ` ${String(y).slice(2)}` : ''}${a === TODAYA ? '<i class="dot-now" aria-label="mes en curso"></i>' : a > TODAYA ? '<i class="dot-proj" aria-label="proyección"></i>' : ''}`]; }), absOf(DY, P), 'Mes', cls);
function bars(items, {fmt = usd, max, alt} = {}) {
  const m = max ?? Math.max(1, ...items.map(i => Math.max(i.v || 0, i.t || 0)));
  return `<div class="bars">${items.map(i => `<div class="bar-row" data-tip="${esc(i.tip || `<b>${esc(i.l)}</b><br>${fmt(i.v)}`)}"><span class="lab" title="${esc(i.l)}">${esc(i.l)}</span><span class="track"><span class="fill ${alt ? 'alt' : ''}" style="width:${Math.min(100, 100 * (i.v || 0) / m)}%"></span>${i.t != null ? `<span class="target" style="left:${Math.min(100, 100 * i.t / m)}%"></span>` : ''}</span><span class="val">${i.label ?? fmt(i.v)}</span></div>`).join('')}</div>`;
}
const narrow = () => innerWidth < 760;
function niceMax(v) { const p = 10 ** Math.floor(Math.log10(v || 1)), n = v / p; return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * p; }
const CHARTS = {};
let chartSeq = 0;
// Logo de la identidad configurada para el tenant activo; no usa ninguna imagen fija de ASOCIM.
const logoGrafica = (placement = 'chart') => {
  const logo = ESPACIO?.logo || '';
  // Se aceptan archivos rasterizados seguros o rutas locales; no SVG ni URLs externas.
  if (!/^(data:image\/(?:png|jpeg|webp);base64,|\/[^\s"'<>]+\.(?:png|jpe?g|webp)(?:\?[^\s"'<>]*)?$)/i.test(logo)) return '';
  const name = ESPACIO?.nombre || ESPACIO?.subcuenta || 'la empresa';
  const cls = placement === 'hero' ? 'hx-brand-signature' : 'chart-brand-strip';
  return `<div class="${cls}" aria-label="Identidad de ${esc(name)}"><img src="${esc(logo)}" alt="Logo de ${esc(name)}" decoding="async"></div>`;
};
const chartBox = (fn, opts, settings = {}) => { const id = 'ch' + (++chartSeq); CHARTS[id] = [fn, opts]; return `<div class="chart-wrap chart-brand-wrap" data-chart="${id}" title="Doble clic para verlo en grande">${settings.branding === false ? '' : logoGrafica()}${fn(opts)}</div>`; };
function lineChart({labels, series, fmt = usd, tickFmt = usdK, h = 260, big, mark}) {
  const W = big ? 1000 : narrow() ? 420 : 720, L = 78, R = 50, T = 16, B = 28, w = W - L - R, ih = h - T - B;
  const max = niceMax(Math.max(...series.flatMap(s => s.values.filter(v => v != null))));
  const x = i => L + (labels.length === 1 ? w / 2 : i * w / (labels.length - 1)), y = v => T + ih - v / max * ih;
  let g = mark != null ? `<rect x="${x(mark) - w / labels.length / 2}" y="${T}" width="${w / labels.length}" height="${ih}" fill="var(--brand-soft)" rx="6"/>` : '';
  for (let k = 0; k <= 4; k++) { const v = max * k / 4; g += `<line class="gl" x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}"/><text x="${L - 8}" y="${y(v) + 4}" text-anchor="end">${tickFmt(v)}</text>`; }
  labels.forEach((l, i) => { if (big || !narrow() || i % 2 === 0) g += `<text x="${x(i)}" y="${h - 8}" text-anchor="middle">${esc(l.slice(0, 3))}</text>`; });
  series.forEach(s => {
    const pts = s.values.map((v, i) => v == null ? null : [x(i), y(v)]).filter(Boolean);
    g += `<polyline fill="none" stroke="${s.color}" stroke-width="2.25" stroke-linejoin="round" stroke-linecap="round" ${s.dash ? 'stroke-dasharray="5 5"' : ''} points="${pts.map(p => p.join(',')).join(' ')}"/>`;
    if (!s.dash) pts.forEach(p => g += `<circle cx="${p[0]}" cy="${p[1]}" r="4" fill="${s.color}" stroke="var(--surface)" stroke-width="2"/>`);
    const lp = pts.at(-1); if (lp) g += `<text class="dl" x="${lp[0] + 8}" y="${lp[1] + 4}">${esc(s.name)}</text>`;
  });
  labels.forEach((l, i) => {
    const tip = `<b>${esc(l)}</b>` + series.map(s => `<br>${esc(s.name)}: ${s.values[i] == null ? 'sin dato' : fmt(s.values[i])}`).join('') + (series[1] && series[0].values[i] != null && series[1].values[i] ? `<br>Variación: ${pct(series[0].values[i] / series[1].values[i] - 1)}` : '');
    g += `<rect class="hit" x="${x(i) - w / labels.length / 2}" y="${T}" width="${w / labels.length}" height="${ih}" data-tip="${esc(tip)}"/>`;
  });
  return `<svg class="chart" viewBox="0 0 ${W} ${h}" role="img" aria-label="${esc(series.map(s => s.name).join(' y '))} por mes">${g}</svg>`;
}
function colChart({labels, values, fmt = usd, tickFmt = usdK, tips, h = 240, big, mark}) {
  const W = big ? 1000 : narrow() ? 420 : 720, L = 78, R = 12, T = 22, B = 28, w = W - L - R, ih = h - T - B, max = niceMax(Math.max(...values));
  const bw = Math.min(46, w / labels.length * .62), x = i => L + (i + .5) * w / labels.length, y = v => T + ih - v / max * ih;
  let g = '';
  for (let k = 0; k <= 4; k++) { const v = max * k / 4; g += `<line class="gl" x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}"/><text x="${L - 8}" y="${y(v) + 4}" text-anchor="end">${tickFmt(v)}</text>`; }
  const top = values.indexOf(Math.max(...values));
  values.forEach((v, i) => {
    const bh = Math.max(1, ih - (y(v) - T)), yy = y(v), r = Math.min(5, bh);
    g += `<path fill="${mark != null && i !== mark ? 'color-mix(in srgb, var(--c-now) 45%, var(--surface))' : 'var(--c-now)'}" d="M${x(i) - bw / 2},${T + ih} V${yy + r} Q${x(i) - bw / 2},${yy} ${x(i) - bw / 2 + r},${yy} H${x(i) + bw / 2 - r} Q${x(i) + bw / 2},${yy} ${x(i) + bw / 2},${yy + r} V${T + ih} Z"/>`;
    g += `<text x="${x(i)}" y="${h - 8}" text-anchor="middle">${esc(labels[i].slice(0, 3))}</text>`;
    if (big || i === top || i === values.length - 1 || i === mark) g += `<text class="dl" x="${x(i)}" y="${yy - 6}" text-anchor="middle">${tickFmt(v)}</text>`;
    g += `<rect class="hit" x="${x(i) - w / labels.length / 2}" y="${T}" width="${w / labels.length}" height="${ih}" data-tip="${esc(tips ? tips[i] : `<b>${esc(labels[i])}</b><br>${fmt(v)}`)}"/>`;
  });
  return `<svg class="chart" viewBox="0 0 ${W} ${h}" role="img" aria-label="Columnas por mes">${g}</svg>`;
}
const lineLegendHtml = () => `<div class="legend"><span><i class="ln" style="background:var(--c-now)"></i>${DY}</span><span><i class="dash"></i>${DY - 1}</span></div>`;
function table(cols, rows, {foot, sortKey, sortDir, sortable, rowKey, empty} = {}) {
  const th = cols.map(c => `<th class="${c.n ? 'n' : ''}" ${sortable ? `aria-sort="${sortKey === c.k ? (sortDir > 0 ? 'ascending' : 'descending') : 'none'}"` : ''}>${sortable && !c.nosort ? `<button type="button" data-sort="${c.k}">${esc(c.l)}${sortKey === c.k ? (sortDir > 0 ? ' ↑' : ' ↓') : ''}</button>` : esc(c.l)}</th>`).join('');
  const cell = (c, r) => `<td class="${c.n ? 'n' : c.wrap ? 'wrap' : ''}">${c.f ? c.f(r[c.k], r) : esc(r[c.k] ?? '—')}</td>`;
  const body = rows.length ? rows.map(r => `<tr${rowKey ? ` data-row="${esc(rowKey(r))}"` : ''}>${cols.map(c => cell(c, r)).join('')}</tr>`).join('')
    : `<tr><td colspan="${cols.length}" class="empty">${empty || '<b>No hay registros con estos filtros</b>Prueba con otra búsqueda o quita los filtros.<br><button class="btn btn-sm" type="button" data-clear>Quitar filtros</button>'}</td></tr>`;
  return `<div class="tw"><table><thead><tr>${th}</tr></thead><tbody>${body}</tbody>${foot ? `<tfoot><tr>${cols.map(c => `<td class="${c.n ? 'n' : ''}">${foot[c.k] ?? ''}</td>`).join('')}</tr></tfoot>` : ''}</table></div>`;
}
const sel = (key, label, opts, val, all = 'Todos') => `<label class="fld">${label}<select data-f="${key}"><option value="">${all}</option>${opts.map(o => `<option ${String(o[0]) === String(val) ? 'selected' : ''} value="${esc(o[0])}">${esc(o[1])}</option>`).join('')}</select></label>`;
const search = (val, ph) => `<label class="fld grow">Buscar<span class="search-in">${icon('search')}<input type="search" data-f="q" value="${esc(val)}" placeholder="${esc(ph)}" autocomplete="off" enterkeyhint="search"></span></label>`;
const clearBtn = st => Object.keys(st).some(k => !['p', 'sk', 'sd', 'tab'].includes(k) && st[k]) ? `<button class="btn clear" type="button" data-clear>Quitar filtros</button>` : '';
function sortRows(rows, st) { if (!st.sk) return rows; const k = st.sk, d = st.sd; return [...rows].sort((a, b) => { const x = a[k] ?? '', y = b[k] ?? ''; return (typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y), 'es')) * d; }); }
function pager(st, total, per) { const pages = Math.max(1, Math.ceil(total / per)); st.p = Math.min(st.p, pages - 1); return `<div class="pager"><span>${int(total)} registros · página ${st.p + 1} de ${pages}</span><div><button class="btn btn-sm" data-page="-1" ${st.p ? '' : 'disabled'}>Anterior</button><button class="btn btn-sm" data-page="1" ${st.p >= pages - 1 ? 'disabled' : ''}>Siguiente</button></div></div>`; }
function csv(name, cols, rows, modulo) {
  if (!can('editar.exportar')) return toast('Tu rol no puede descargar datos.');
  const q = v => { let s = String(v ?? ''); if (/^[\s\u0000-\u001f]*[=+@-]/.test(s)) s = "'" + s; return /[";\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  const text = '﻿' + [cols.map(c => q(c.l)).join(';'), ...rows.map(r => cols.map(c => { const v = r[c.k]; return q(c.money ? (v == null ? '' : f2.format(v / 100)) : v); }).join(';'))].join('\r\n');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], {type: 'text/csv;charset=utf-8'})); a.download = name + '.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  A.record('Descargó un CSV', modulo, `${name}.csv · ${rows.length} registros`);
  toast(`Descargaste ${int(rows.length)} registros en ${name}.csv`);
}
const csvBtn = () => ''; // 2.9.5: las descargas salen por el botón «Excel» de arriba (lo filtrado), igual en todas las vistas
const money = (k, l) => ({k, l, n: 1, money: 1, f: v => usd(v)});
const when = iso => {
  if (!iso) return 'Nunca';
  const d = new Date(iso), s = (Date.now() - d) / 1000;
  if (s < 60) return 'hace un momento'; if (s < 3600) return `hace ${Math.round(s / 60)} min`; if (s < 86400) return `hace ${Math.round(s / 3600)} h`;
  return d.toLocaleDateString('es-VE', {day: 'numeric', month: 'short', year: d.getFullYear() !== TODAY.getFullYear() ? 'numeric' : undefined});
};
const stamp = iso => new Date(iso).toLocaleString('es-VE', {day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit'});

/* ---------- Estado de los filtros (tablero comercial, líneas 270-271) ---------- */
const state = {ventas: {p: 0, sk: 'fecha', sd: 1}, facturas: {p: 0, sk: 'fecha', sd: 1}, calidad: {sev: ''}, usuarios: {tab: 'personas'}, auditoria: {p: 0, quien: '', modulo: '', q: ''}};
const V = {};
/* ---------- Vista de un mes sin reporte (tablero comercial, líneas 273-300) ---------- */
function monthView() {
  const h = hist[P], rows = HAS.facturas ? INV.filter(r => r.mes === P + 1) : [], mm = MES[P].toLowerCase();
  if (isProj(P)) {
    return head(`Proyección · Gestión Comercial`, `Reporte Gestión Comercial - ${MES[P]} ${DY}`, `Se calcula con los compromisos del reporte de ${repLabel()}. Es una proyección: no se guarda como resultado real.`)
    + `<div class="grid g-hero"><section class="hero" data-wl="Cobro esperado de mensualidades" data-what="Suma de las mensualidades que pagarán los inscritos del último reporte (recurrencia mensual). Es lo que debería entrar cada mes si nadie se retira.">
        <p class="t-label">Cobro esperado de mensualidades · ${mm}</p><p class="t-hero" style="margin:10px 0 0">${usd(GT.recurrencia)}</p>
        <p class="f">Recurrencia comprometida por ${int(GT.inscritos)} inscritos de ${repLabel()}</p></section>
      <div class="grid g2">
        ${metric('Pendiente por cobrar', usd(GT.pendiente), `De lo vendido en ${repLabel()}`, 'Lo vendido en el último reporte que aún no se ha cobrado. Parte puede entrar este mes.')}
        ${metric(`${MES[P]} ${DY - 1}`, h.v25 != null ? usd(h.v25) : '—', 'Ventas del mismo mes el año pasado', 'Referencia del histórico ASOCIM para comparar cuando llegue el reporte.')}
        ${metric('Meta real del último reporte', usd(metaReal), `Se logró ${pct(GT.vendido / metaReal)}`, 'Meta de recaudación del reporte de gestión. Sirve de referencia hasta que se cargue la meta del mes.')}
        ${HAS.facturas ? metric('Registros ya cargados', int(rows.length), rows.length ? usd(sum(rows, 'monto')) : 'Aún no hay facturas del mes') : metric('Inscritos comprometidos', int(GT.inscritos), 'Del último reporte')}
      </div></div>
      <div class="note-gold note-row"><span>Cuando cargues el reporte de gestión de ${mm}, esta pantalla pasa a mostrar las cifras reales.</span><button class="btn btn-sm" type="button" data-period="${repAbs()}">Ver ${repLabel()}</button></div>`;
  }
  const enCurso = P === CURM;
  const famTop = invBy('familia', rows).sort((a, b) => b.v - a.v).slice(0, 8);
  return head(`${enCurso ? 'Mes en curso' : 'Mes cerrado'} · Gestión Comercial`, `Reporte Gestión Comercial - ${MES[P]} ${DY}`, `El reporte de gestión de ${mm} todavía no está cargado. Aquí tienes lo que ya hay: el histórico de ventas${HAS.facturas ? ' y los registros de facturación' : ''}.`)
  + `<div class="grid g4">
    ${metric('Ventas del mes (histórico)', h.v26 != null ? usd(h.v26) : flag('sin dato'), h.v26 != null ? (h.v25 != null ? `${delta(h.v26, h.v25)} frente a ${usd(h.v25)} en ${DY - 1}` : `Sin dato de ${DY - 1} para comparar`) : `En ${DY - 1}: ${h.v25 != null ? usd(h.v25) : 'sin dato'}`, 'Monto mensual del archivo de histórico de ventas ASOCIM.')}
    ${metric('Cantidad de ventas (P)', h.p26 != null ? int(h.p26) : '—', h.p26 != null ? (h.p25 != null ? `${delta(h.p26, h.p25)} frente a ${int(h.p25)} en ${DY - 1}` : `Sin dato de ${DY - 1} para comparar`) : '', 'Unidad «P» del histórico, pendiente de confirmar.')}
    ${HAS.facturas ? metric(enCurso ? 'Facturado hasta hoy' : 'Facturado en el mes', usd(sum(rows, 'monto')), `${int(rows.length)} registros`, 'Suma de la columna MONTO del libro de facturas del mes. Un registro no confirma por sí solo un cobro.') : ''}
    ${HAS.facturas ? metric('Promedio por registro', rows.length ? usd(Math.round(sum(rows, 'monto') / rows.length)) : '—', `${int(rows.filter(r => r.factura).length)} con número de factura`) : ''}
  </div>`
  + (HAS.facturas && rows.length ? `<div class="grid g2 mt">${panel('Facturado por programa', `${MES[P]} ${DY}`, bars(famTop.map(g => ({l: g.l, v: g.v, tip: `<b>${esc(g.l)}</b><br>${usd(g.v)} · ${g.n} registros`}))), `<a class="btn btn-sm" href="${tbRuta('facturas')}">Ver registros</a>`)}
      ${panel('Por asesor', 'Monto facturado', bars(invBy('asesor', rows).sort((a, b) => b.v - a.v).slice(0, 8).map(g => ({l: titleCase(g.l), v: g.v})), {alt: 1}))}</div>` : '')
  + `<div class="note-gold note-row"><span>El reporte de gestión completo más cercano es el de <b>${repLabel()}</b>.</span><button class="btn btn-sm" type="button" data-period="${repAbs()}">Ver ${repLabel()}</button></div>`;
}
/* ---------- Configuración del mes (lectura) (tablero comercial, líneas 302-352) ---------- */
/* ---------- Configuración mensual (lectura): el tablero solo consume estos valores; se editan en su módulo ---------- */
const cfgKey = m => `${DY}-${String(m + 1).padStart(2, '0')}`;
const DEF_UMBRAL = {verde: 100, ambar: 70, pendienteMax: 50, ocupacionMin: 70, cacMax: null, margenMin: null};
const advKey = a => cleanName(typeof a === 'string' ? a : a.name);
const toCents = v => v == null || v === '' ? null : Math.round(v * 100);
function cfgOf(m = P) {
  const all = A.config(), raw = all[cfgKey(m)] || {};
  return {
    guardada: !!all[cfgKey(m)],
    asesoras: raw.asesoras || {},
    umbrales: {...DEF_UMBRAL, ...(raw.umbrales || {})},
    fin: raw.finanzas || {},
  };
}
/* Meta y logro de cada asesora: lo escrito en la configuración manda; si falta, se usa el reporte de gestión */
function advisorRows(c) {
  const vr = D.valor.rows.slice(0, -1);
  return ADV.map(a => {
    const v = vr.find(r => first(r[0]) === first(a.name)), o = c.asesoras[advKey(a)] || {};
    const meta = o.metaMonto != null ? toCents(o.metaMonto) : v ? v[1] : null;
    const logrado = v ? v[2] : a.vendido;
    return {name: a.name, metaEst: o.metaEstudiantes ?? null, est: a.inscritos, meta, logrado, brecha: meta == null ? null : logrado - meta,
      cumple: meta ? logrado / meta : null, acumMeta: toCents(o.metaAcumMonto), acumEst: o.metaAcumEstudiantes ?? null};
  });
}
const light = (ratio, u) => ratio == null ? null : ratio * 100 >= u.verde ? 'ok' : ratio * 100 >= u.ambar ? 'warn' : 'bad';
const LIGHT = {ok: 'Meta lograda', warn: 'Cerca de la meta', bad: 'Necesita apoyo'};
const lamp = k => k ? `<span class="lt lt-${k}"><i aria-hidden="true"></i>${LIGHT[k]}</span>` : '<span class="muted">Sin meta</span>';
/* Cifras financieras: los valores manuales de la configuración reemplazan a los del archivo (vacío = usar el del archivo) */
function finanzas(c) {
  const f = c.fin, archivo = k => rent && rent[k] ? Math.round(rent[k][1] * 100) : null;
  const pub = toCents(f.publicidad) ?? archivo('Inversión Meta ADS') ?? 0;
  const gop = toCents(f.gastosOperativos) ?? archivo('Gastos Operativos') ?? 0;
  const gven = toCents(f.gastosVenta) ?? 0, cad = toCents(f.costoAdquisicion) ?? 0;
  const bruto = archivo('Ingresos Brutos') ?? GT.vendido;
  const margen = bruto - pub - gop - gven - cad - GT.com10;
  const invertido = pub + gop + cad;
  return {
    pub, gop, gven, cad, bruto, margen, invertido, manual: Object.values(f).some(v => v != null),
    margenPct: bruto ? margen / bruto : null,
    utilidad: C ? margen - C.fijos.total : null,
    cac: GT.inscritos ? invertido / GT.inscritos : null,
    roi: invertido ? (bruto - invertido) / invertido : null,
    costoMV: toCents(f.costoMercadeoVentas) ?? (C ? C.resumen.items[2][1] + gven + cad : null),
  };
}
const repHead = (title, pairs, acts = '', hi = '') => `<div class="mod-h rep-h"><div><h1 class="t-module">${title}</h1>${hi ? `<p class="lede">${hi}</p>` : ''}<dl class="rep-meta">${pairs.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl></div>${acts ? `<div class="acts">${acts}</div>` : ''}</div>`;
const gapFmt = c => c == null ? '<span class="muted">—</span>' : `<span class="${c >= 0 ? 'up' : 'down'}">${c >= 0 ? '+' : '−'}${usd(Math.abs(c))}</span>`;
/* ---------- Gráficos del inicio (tablero comercial, líneas 354-423) ---------- */
/* ---------- Inicio rediseñado (estilo Notion): preguntas claras, cifras en lenguaje de todos los días y gráfico de la métrica principal ---------- */
/* Medidor de la métrica principal: lo vendido frente a la meta real y la meta ideal */
function gaugeChart({value, real, ideal}) {
  const W = 580, H = 270, cx = 235, cy = 214, r = 160, sw = 28, max = Math.max(ideal, real, value) || 1;
  const ang = v => Math.PI * (1 - Math.min(1, Math.max(0, v) / max));
  const pt = (v, rad) => [cx + rad * Math.cos(ang(v)), cy - rad * Math.sin(ang(v))];
  const arc = (v0, v1, rad) => { const [x0, y0] = pt(v0, rad), [x1, y1] = pt(v1, rad); return `M${x0.toFixed(1)},${y0.toFixed(1)} A${rad},${rad} 0 0 1 ${x1.toFixed(1)},${y1.toFixed(1)}`; };
  const tick = (v, label, sub, dy = 0) => {
    const [a, b] = [pt(v, r - sw / 2 - 8), pt(v, r + sw / 2 + 8)], [tx, ty] = pt(v, r + sw / 2 + 22);
    const anchor = tx < cx - 24 ? 'end' : tx > cx + 24 ? 'start' : 'middle';
    return `<line class="nv-tick" x1="${a[0].toFixed(1)}" y1="${a[1].toFixed(1)}" x2="${b[0].toFixed(1)}" y2="${b[1].toFixed(1)}" data-tip="<b>${label} ${usd(v)}</b><br>${sub}"/><text x="${tx.toFixed(1)}" y="${(ty + dy).toFixed(1)}" text-anchor="${anchor}" class="nv-gl">${label}</text><text x="${tx.toFixed(1)}" y="${(ty + dy + 16).toFixed(1)}" text-anchor="${anchor}" class="nv-gs">${usd(v)}</text>`;
  };
  const done = pct(value / real);
  return `<svg class="nv-gauge" viewBox="0 0 ${W} ${H}" role="img" aria-label="Se vendió ${usd(value)}: ${done} de la meta real de ${usd(real)} y ${pct(value / ideal)} de la meta ideal de ${usd(ideal)}">
    <path class="nv-track" d="${arc(0, max, r)}" stroke-width="${sw}" fill="none"/>
    <path class="nv-fill" d="${arc(0, value, r)}" stroke-width="${sw}" fill="none" stroke-linecap="round" data-tip="<b>Vendido ${usd(value)}</b><br>${done} de la meta real"/>
    ${tick(real, 'Meta real', `Faltan ${usd(Math.max(0, real - value))} para llegar`)}${ideal > real ? tick(ideal, 'Meta ideal', `Faltan ${usd(Math.max(0, ideal - value))} para llegar`, 0) : ''}
    <text x="${cx}" y="${cy - 40}" text-anchor="middle" class="nv-gbig">${done}</text>
    <text x="${cx}" y="${cy - 12}" text-anchor="middle" class="nv-gs">de la meta real</text>
    <text x="${cx - r}" y="${cy + 28}" text-anchor="middle" class="nv-gs">$0</text></svg>`;
}
const nvCard = (l, v, f, what, o = {}) => `<div class="nv-c ${o.tone || ''} ${o.cls || ''}" data-wl="${esc(l)}" data-what="${esc(what || '')}"><h3>${l}</h3><p class="nv-v">${v}</p>${f ? `<p class="nv-f">${f}</p>` : ''}${o.extra || ''}</div>`;
const nvSec = (tag, q, sub) => `<div class="nv-sh"><p class="nv-eyebrow">${tag}</p><h2 class="nv-q">${q}</h2>${sub ? `<p class="nv-sub">${sub}</p>` : ''}</div>`;
const nvMore = (a, b, mes) => `${a >= b ? 'más' : 'menos'} que en ${mes}`;

/* Gráfico principal del inicio: ventas de los últimos meses con la meta del mes de corte (línea + área plana, sin degradado) */
function heroChart({labels, values, prev, meta, big}) {
  const W = big ? 1000 : 680, H = big ? 420 : 264, L = 92, R = 24, T = 20, B = 32, w = W - L - R, ih = H - T - B;
  const all = [...values, ...(prev || []), meta || 0].filter(v => v != null);
  const max = niceMax(Math.max(...all, 1));
  const x = i => L + (labels.length === 1 ? w / 2 : i * w / (labels.length - 1)), y = v => T + ih - v / max * ih;
  let g = '';
  for (let k = 0; k <= 4; k++) { const v = max * k / 4; g += `<line class="hx-gl" x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}"/><text x="${L - 14}" y="${y(v) + 4}" text-anchor="end" class="hx-ax">${usdK(v)}</text>`; }
  labels.forEach((l, i) => g += `<text x="${x(i)}" y="${H - 8}" text-anchor="middle" class="hx-ax">${esc(l.includes(' ') ? l : l.slice(0, 3))}</text>`);
  if (prev) { const pp = prev.map((v, i) => v == null ? null : [x(i), y(v)]).filter(Boolean); g += `<polyline class="hx-prev" fill="none" points="${pp.map(p => p.join(',')).join(' ')}"/>`; }
  const pts = values.map((v, i) => v == null ? null : [x(i), y(v)]).filter(Boolean);
  if (pts.length) {
    g += `<polygon class="hx-area" points="${pts[0][0]},${T + ih} ${pts.map(p => p.join(',')).join(' ')} ${pts.at(-1)[0]},${T + ih}"/>`;
    g += `<polyline class="hx-line" fill="none" points="${pts.map(p => p.join(',')).join(' ')}"/>`;
  }
  if (meta) {
    const lx = pts.at(-1)?.[0] ?? W - R;
    g += `<line class="hx-meta" x1="${L}" x2="${W - R}" y1="${y(meta)}" y2="${y(meta)}"/><text x="${L + 4}" y="${y(meta) - 8}" class="hx-ml">Meta del mes</text>`;
  }
  pts.forEach((p, i) => g += `<circle cx="${p[0]}" cy="${p[1]}" r="${i === pts.length - 1 ? 6 : 5}" class="${i === pts.length - 1 ? 'hx-pt hx-last' : 'hx-pt'}"/>`);
  labels.forEach((l, i) => {
    const tip = `<b>${esc(l.includes(' ') ? l.replace(/ (\d\d)$/, ' 20$1') : `${l} ${DY}`)}</b><br>Vendido: ${values[i] == null ? 'sin dato' : usd(values[i])}` + (prev && prev[i] != null ? `<br>${esc(l)} ${DY - 1}: ${usd(prev[i])}` : '') + (meta && i === labels.length - 1 ? `<br>Meta real: ${usd(meta)}` : '');
    g += `<rect class="hit" x="${x(i) - w / labels.length / 2}" y="${T}" width="${w / labels.length}" height="${ih}" data-tip="${esc(tip)}"/>`;
  });
  return `<svg class="chart hx-chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Ventas de ${esc(labels[0])} a ${esc(labels.at(-1))} de ${DY}, con la meta del último mes">${g}</svg>`;
}
/* Cascada de lo vendido a la ganancia: ventas, lo que se descuenta y lo que queda (mismo estilo del gráfico principal) */
function flowChart({steps, big}) {
  const W = big ? 1000 : 680, H = big ? 420 : 264, L = 92, R = 16, T = 26, B = 34, w = W - L - R, ih = H - T - B;
  const max = niceMax(Math.max(...steps.map(s => s.v), 1)), y = v => T + ih - v / max * ih;
  const slot = w / steps.length, bw = Math.min(96, slot * .56), cx = i => L + slot * (i + .5);
  let g = '', run = 0;
  for (let k = 0; k <= 4; k++) { const v = max * k / 4; g += `<line class="hx-gl" x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}"/><text x="${L - 14}" y="${y(v) + 4}" text-anchor="end" class="hx-ax">${usdK(v)}</text>`; }
  steps.forEach((s, i) => {
    let top, bot;
    if (s.t === 'total') { top = s.v; bot = 0; run = s.v; } else if (s.t === 'minus') { top = run; bot = run - s.v; run = bot; } else { top = Math.max(0, s.v); bot = 0; }
    const yt = y(top), h = Math.max(2, y(bot) - yt), x0 = cx(i) - bw / 2;
    g += `<rect class="hx-fl hx-fl-${s.t} ${s.k ? 'hx-fl-' + s.k : ''}" x="${x0}" y="${yt}" width="${bw}" height="${h}" rx="6"/>`;
    if (i < steps.length - 1) { const nxt = steps[i + 1].t === 'result' ? null : y(s.t === 'minus' ? bot : top); if (nxt != null) g += `<line class="hx-con" x1="${x0 + bw}" x2="${cx(i + 1) - bw / 2}" y1="${nxt}" y2="${nxt}"/>`; }
    g += `<text x="${cx(i)}" y="${yt - 8}" text-anchor="middle" class="hx-vl">${s.t === 'minus' ? '−' : ''}${usd(s.v)}</text>`;
    g += `<text x="${cx(i)}" y="${H - 12}" text-anchor="middle" class="hx-ax">${esc(s.l)}</text>`;
    g += `<rect class="hit" x="${cx(i) - slot / 2}" y="${T}" width="${slot}" height="${ih}" data-tip="${esc(`<b>${esc(s.l)}</b><br>${s.t === 'minus' ? '−' : ''}${usd(s.v)}`)}"/>`;
  });
  return `<svg class="chart hx-chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(steps.map(s => `${s.l}: ${usd(s.v)}`).join(', '))}">${g}</svg>`;
}
/* ---------- Inicio · Reporte de Gestión Comercial ----------
   Es la pantalla de inicio del sistema y sigue el orden pedido:
     1. Responsables del espacio y espacios atendidos (la identidad de la empresa).
     2. Cómo va el mes: la gráfica de ventas con sus indicadores.
     3. El balance del histórico: la tendencia del año.
   El resto del reporte (equipo, publicidad, costos, catálogo) vive en sus módulos. */
const IDENTIDAD = '<!--identidad-del-espacio-->';

V.resumen = {render() {
  if (!HASREP()) return IDENTIDAD + monthView();

  const c = cfgOf(CUT), u = c.umbrales;
  const pend = GT.pendiente, logro = GT.vendido / metaReal, falta = metaReal - GT.vendido;
  const ytdP26 = sum(hist.slice(0, lastIdx + 1), 'p26'), ytdP25 = sum(hist.slice(0, lastIdx + 1), 'p25');
  const ocuLogro = ocu['Logro'], mes = cur.mes.toLowerCase();
  const alta = openIssues().filter(i => i.sev === 'Alta').length;
  const acts = (can('ver.configuracion') ? `<a class="btn btn-sm" href="${tbRuta('configuracion')}">${icon('edit')}Configurar el mes</a>` : '')
    + `<button class="btn" type="button" data-print>${icon('download')}Descargar informe</button>`;

  /* ---------- Encabezado del reporte ---------- */
  const cabeza = `<div class="mod-h hx-top">
      <div>
        <h1 class="t-module">Reporte Gestión Comercial - ${MES[CUT]} ${DY}</h1>
        ${PROPIAS ? `<p class="lede">Hola, ${esc(ME.nombre.split(' ')[0])}. Así va el equipo.</p>` : ''}
      </div>
      <div class="acts">${acts}</div>
    </div>`;

  /* ---------- Cómo va el mes ---------- */
  const win = seriesBack(6), dif = cur.v26 - cur.v25;
  const kpi = (l, v, f, what, o = {}) => `<div class="hx-k ${o.tone || ''}" data-wl="${esc(l)}" data-what="${esc(what)}"><h3>${l}</h3><p class="hx-kv">${v}</p><p class="hx-kf">${f}</p>${o.extra || ''}</div>`;
  const pendAlto = pend / GT.vendido * 100 > u.pendienteMax, ocuBaja = typeof ocuLogro === 'number' && ocuLogro * 100 < u.ocupacionMin;
  const elMes = `<section class="hx hx-primary-report">
      <header class="hx-report-top">
        <span class="hx-report-title"><span class="hx-report-mark" aria-hidden="true"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="12" width="4" height="9" rx="1"/><rect x="10" y="7" width="4" height="14" rx="1"/><rect x="17" y="3" width="4" height="18" rx="1"/></svg></span><span><strong>Ventas de ${mes} de ${DY}</strong><small>Rendimiento comercial y comparación interanual</small></span></span>
        ${logoGrafica('hero')}
      </header>
      <div class="hx-main">
        <div class="hx-txt" data-wl="Ventas del mes" data-what="Suma de la columna «Monto total vendido» de las hojas de cada asesora en el mes de corte, comparada con el mismo mes de ${DY - 1} y con la meta real del reporte de gestión.">
          <p class="hx-big">${usd(cur.v26)}</p>
          <p class="hx-sent"><span class="${dif >= 0 ? 'up' : 'down'}">${dif >= 0 ? '+' : '−'}${usd(Math.abs(dif))}</span> respecto a ${mes} de ${DY - 1}. ${falta > 0 ? `Faltan <b>${usd(falta)}</b> para alcanzar la meta del mes.` : `Superamos la meta del mes por <b>${usd(-falta)}</b>.`}</p>
          <dl class="hx-cmp">
            <div><dt><svg class="hx-sw sw-now" viewBox="0 0 24 8" aria-hidden="true"><line x1="1" y1="4" x2="23" y2="4"/></svg>${MES[CUT]} ${DY}</dt><dd class="hx-cmp-t">Ventas de cada mes</dd></div>
            <div><dt><svg class="hx-sw sw-prev" viewBox="0 0 24 8" aria-hidden="true"><line x1="1" y1="4" x2="23" y2="4"/></svg>${MES[CUT]} ${DY - 1}</dt><dd>${usd(cur.v25)}</dd></div>
            <div><dt><svg class="hx-sw sw-meta" viewBox="0 0 24 8" aria-hidden="true"><line x1="1" y1="4" x2="23" y2="4"/></svg>Meta del mes</dt><dd>${usd(metaReal)}</dd></div>
          </dl>
        </div>
        <div class="hx-c">${chartBox(heroChart, {labels: win.map(h => h.mes), values: win.map(h => h.v26), prev: win.map(h => h.v25), meta: metaReal}, {branding:false})}</div>
      </div>
      <div class="hx-kpis">
        ${kpi('Avance de la meta del mes', pct(logro), falta > 0 ? 'Lo vendido frente a la meta' : 'Meta del mes cumplida', 'Lo vendido en el mes entre la meta real del bloque «Metas de recaudación» del reporte de gestión.', {extra: `<div class="nv-meter"><span style="width:${Math.min(100, logro * 100)}%"></span></div>`})}
        ${kpi('Estudiantes nuevos este mes', int(GT.inscritos), `${delta(cur.p26, cur.p25)} respecto a ${DY - 1} (${int(cur.p25)})`, 'Total de nuevos estudiantes matriculados en el mes de corte. La comparación usa la unidad «P» del histórico.')}
        ${kpi('Estudiantes nuevos en el año', int(ytdP26), `${delta(ytdP26, ytdP25)} respecto a ${DY - 1} (${int(ytdP25)})`, 'Estudiantes matriculados de enero al mes de corte, comparados con el mismo período del año anterior.')}
        ${kpi('Recaudación vendida en el año', usdK(ytd26), `${delta(ytd26, ytd25)} respecto a ${DY - 1} (${usdK(ytd25)})`, 'Suma de las ventas mensuales de enero al mes de corte, comparada con el mismo período del año anterior (no con el año completo).')}
        ${kpi('Pendiente por cobrar del mes', `<span class="${pendAlto ? 'down' : ''}">${usd(pend)}</span>`, `${pct(pend / GT.vendido)} de lo vendido`, `Cartera por cobrar: lo vendido que aún no se ha cobrado. Se marca en rojo cuando pasa de ${u.pendienteMax} % de lo vendido (umbral de la configuración mensual).`)}
        ${kpi('Meta de ocupación del mes', `<span class="${ocuBaja ? 'down' : ''}">${pct(ocuLogro)}</span>`, `${int(ocu['Total Inscrito'])} de ${int(ocu['Meta Real'])} cupos`, `Inscritos entre la meta real de cupos del bloque «Metas de ocupación». Se marca en rojo por debajo de ${u.ocupacionMin} % (umbral de la configuración mensual).`)}
      </div>
    </section>`;

  /* ---------- Balance del histórico ---------- */
  const meses = hist.slice(0, lastIdx + 1).filter(h => h.v26 != null);
  const arriba = meses.filter(h => h.v25 != null && h.v26 > h.v25).length;
  const mejor = meses.reduce((a, h) => h.v26 > a.v26 ? h : a, meses[0]), bajo = meses.reduce((a, h) => h.v26 < a.v26 ? h : a, meses[0]);
  const prom = meses.length ? Math.round(sum(meses, 'v26') / meses.length) : 0;
  const tendencia = `<h2 class="hx-sec">Tendencia del año</h2>
    <section class="hx">
      <div class="hx-main">
        <div class="hx-txt" data-wl="Meses por encima del año anterior" data-what="Meses de ${DY} con ventas mayores que el mismo mes de ${DY - 1}, según el histórico de ventas.">
          <p class="hx-label">Meses con ventas por encima de ${DY - 1}</p>
          <p class="hx-big hx-big-2">${arriba} de ${meses.length}</p>
          <p class="hx-sent">El mejor mes fue <b>${mejor.mes.toLowerCase()}</b> y el más bajo, <b>${bajo.mes.toLowerCase()}</b>.</p>
          <dl class="hx-cmp">
            <div><dt>Mejor mes</dt><dd>${usd(mejor.v26)}</dd></div>
            <div><dt>Mes más bajo</dt><dd>${usd(bajo.v26)}</dd></div>
            <div><dt>Promedio mensual</dt><dd>${usd(prom)}</dd></div>
          </dl>
        </div>
        <div class="hx-c">
          ${chartBox(heroChart, {labels: hist.map(h => h.mes), values: hist.map(h => h.v26), prev: hist.map(h => h.v25)})}
          <div class="hx-legend"><span><svg class="hx-sw sw-now" viewBox="0 0 24 8" aria-hidden="true"><line x1="1" y1="4" x2="23" y2="4"/></svg>${DY}</span><span><svg class="hx-sw sw-prev" viewBox="0 0 24 8" aria-hidden="true"><line x1="1" y1="4" x2="23" y2="4"/></svg>${DY - 1}</span><span class="src">Fuente: histórico de ventas</span></div>
        </div>
      </div>
    </section>`;

  const aviso = HAS.calidad && alta
    ? `<div class="nv-alert">Hay <b>${alta} observacion${alta === 1 ? '' : 'es'} de prioridad alta</b> sin resolver en los archivos de origen que pueden cambiar algunas de estas cifras. <a class="btn-frase" href="${tbRuta('calidad')}">Revisarlas</a></div>`
    : '';

  return cabeza + IDENTIDAD + elMes + tendencia + aviso;
}};

/* ---------- Configuración mensual (tablero comercial, líneas 596-650) ---------- */
/* =====================================================================================
   Configuración mensual: único lugar donde se editan metas, umbrales y costos manuales
   ===================================================================================== */
const fmtIn = v => v == null ? '' : String(v).replace('.', ',');
const parseIn = (s, nombre, {int: ent, max} = {}) => {
  s = String(s ?? '').trim(); if (!s) return null;
  if (!/^\d+([.,]\d{1,2})?$/.test(s)) throw new Error(`«${nombre}»: escribe solo números, con coma para los decimales (por ejemplo 1385,50) y sin puntos de miles.`);
  const n = Number(s.replace(',', '.'));
  if (ent && !Number.isInteger(n)) throw new Error(`«${nombre}» debe ser un número entero.`);
  if (max != null && n > max) throw new Error(`«${nombre}» no puede pasar de ${max}.`);
  return n;
};
V.configuracion = {render() {
  const c = cfgOf(P), u = c.umbrales, canEdit = can('editar.configuracion'), dis = canEdit ? '' : 'disabled';
  const arch = k => rent && rent[k] ? usd(Math.round(rent[k][1] * 100)) : 'sin dato';
  const raw = A.config()[cfgKey(P)] || {}, fin = raw.finanzas || {};
  const AD = advisorRows(c);
  const inp = (name, val, {ph = '', label} = {}) => `<input name="${name}" inputmode="decimal" autocomplete="off" value="${esc(fmtIn(val))}" placeholder="${esc(ph)}" aria-label="${esc(label || name)}" ${dis}>`;
  const row = (i, r) => `<tr><td>${esc(cleanName(r.name))}</td>
      <td class="n">${inp(`a${i}.metaEstudiantes`, c.asesoras[advKey(r.name)]?.metaEstudiantes, {label: 'Meta en estudiantes de ' + cleanName(r.name)})}</td>
      <td class="n">${inp(`a${i}.metaMonto`, c.asesoras[advKey(r.name)]?.metaMonto ?? (r.meta != null ? r.meta / 100 : null), {label: 'Meta en dólares de ' + cleanName(r.name)})}</td>
      <td class="n">${inp(`a${i}.metaAcumEstudiantes`, c.asesoras[advKey(r.name)]?.metaAcumEstudiantes, {label: 'Meta acumulada en estudiantes de ' + cleanName(r.name)})}</td>
      <td class="n">${inp(`a${i}.metaAcumMonto`, c.asesoras[advKey(r.name)]?.metaAcumMonto, {label: 'Meta acumulada en dólares de ' + cleanName(r.name)})}</td></tr>`;
  const fld = (name, label, val, ph, hint) => `<label class="fld">${label}${inp(name, val, {ph, label})}${hint ? `<small class="hint">${hint}</small>` : ''}</label>`;
  return repHead(`Configuración mensual - ${MES[P]} ${DY}`, [['Período', `${MES[P]} ${DY}`], ['Estado', c.guardada ? 'Con valores propios' : 'Usa los valores del archivo'], ['Quién edita', canEdit ? 'Tu rol puede editar' : 'Solo lectura']], '', 'Aquí parametrizas cada mes. Gestión Comercial solo lee estos valores: ninguna cifra maestra se cambia desde el reporte.')
  + (isProj(P) ? `<div class="note-gold note-row top"><span>${MES[P]} es una proyección: puedes dejar listas sus metas y umbrales antes de que llegue el reporte.</span></div>` : '')
  + `<form class="cfg" data-form="config" novalidate>
    <div>
      ${panel('Umbrales de rendimiento', 'Semáforo de las asesoras y alertas de las tarjetas', `<div class="form">
        <div class="grid g3" style="gap:12px">
          ${fld('u.verde', 'Verde desde (%)', u.verde, '100', 'Cumplimiento que se considera «En meta».')}
          ${fld('u.ambar', 'Ámbar desde (%)', u.ambar, '70', 'Por debajo de este valor es «Crítico».')}
          ${fld('u.pendienteMax', 'Pendiente por cobrar máximo (%)', u.pendienteMax, '50', 'Alerta si supera este % de lo vendido.')}
          ${fld('u.ocupacionMin', 'Ocupación mínima (%)', u.ocupacionMin, '70', 'Alerta si el logro queda por debajo.')}
          ${fld('u.cacMax', 'Costo de adquisición máximo ($)', u.cacMax, 'Sin límite', 'Alerta si lo supera. Vacío: sin alerta.')}
          ${fld('u.margenMin', 'Margen mínimo (%)', u.margenMin, 'Sin límite', 'Alerta si baja de este % de los ingresos.')}
        </div></div>`)}
    </div>
    <div class="mt">${panel('Metas por asesora', 'Cuota del mes y acumulada del año. Vacío en la cuota del mes: se usa la meta del reporte de gestión.', `<div class="tw full"><table class="cfg-t"><thead><tr><th>Asesora</th><th class="n">Meta del mes (estudiantes)</th><th class="n">Meta del mes ($)</th><th class="n">Meta acumulada (estudiantes)</th><th class="n">Meta acumulada ($)</th></tr></thead><tbody>${AD.map((r, i) => row(i, r)).join('')}</tbody></table></div>`)}</div>
    <div class="mt">${panel('Costos y gastos manuales', 'Alimentan el margen, el costo de adquisición y el costo de mercadeo y ventas. Vacío: se usa el valor del archivo. Montos en dólares.', `<div class="grid g3" style="gap:14px">
      ${fld('f.publicidad', 'Publicidad y mercadeo ($)', fin.publicidad, arch('Inversión Meta ADS'), 'Archivo: ' + arch('Inversión Meta ADS'))}
      ${fld('f.gastosOperativos', 'Gastos operativos ($)', fin.gastosOperativos, arch('Gastos Operativos'), 'Archivo: ' + arch('Gastos Operativos'))}
      ${fld('f.gastosVenta', 'Gastos de venta ($)', fin.gastosVenta, '0,00', 'Se restan en el margen.')}
      ${fld('f.costoAdquisicion', 'Costos de adquisición directos ($)', fin.costoAdquisicion, '0,00', 'Se suman al costo por cliente.')}
      ${fld('f.costoMercadeoVentas', 'Total de costos de mercadeo y ventas ($)', fin.costoMercadeoVentas, C ? usd(C.resumen.items[2][1]) : 'sin dato', 'Solo si quieres reemplazar el total del archivo.')}
    </div>`)}</div>
    <p class="fld-err" role="alert"></p>
    ${canEdit ? `<div class="form-ft cfg-ft"><button class="btn" type="button" data-cfg-reset>Volver a los valores del archivo</button><button class="btn btn-cta" type="submit">Guardar ${MES[P].toLowerCase()}</button></div>`
      : `<div class="note-gold">Tu rol ve esta configuración, pero no la cambia. Pídele a Dirección o a Administración que la actualice.</div>`}
  </form>`;
}};
/* ---------- Resto de los módulos del tablero (tablero comercial, líneas 652-803) ---------- */
V.equipo = {render() {
  const cols = [{k: 'name', l: 'Asesora', f: v => esc(cleanName(v)) + (PROPIAS && first(v) === first(ME.asesora) ? ' <span class="sc sc-gray">Tú</span>' : '')}, {k: 'inscritos', l: 'Inscritos', n: 1, f: int}, money('vendido', 'Monto vendido'), money('recurrencia', 'Recurrencia'), money('cuota1', '1.ª cuota'), money('entradas', 'Entradas'), money('pendiente', 'Pendiente'), money('com10', 'Comisión 10 %'), money('com7', 'Vendedor 7 %'), money('com3', 'Gerente 3 %')];
  const max = Math.max(...ADV.flatMap(a => a.counts));
  const sedeHead = D.gc.sedes.map(([n, span]) => `<th colspan="${span}" style="text-align:center">${esc(n)}</th>`).join('');
  const heat = `<div class="tw"><table class="heat"><thead><tr><th></th>${sedeHead}<th></th></tr><tr><th>Asesora</th>${D.gc.codes.map(c => `<th class="n" title="${esc(CAT[c] || c)}">${esc(c)}</th>`).join('')}<th class="n">Total</th></tr></thead><tbody>${ADV.map(a => `<tr><td>${esc(cleanName(a.name))}</td>${a.counts.map((n, i) => `<td class="c" style="${n ? `background:color-mix(in oklab,var(--c-now) ${12 + 70 * n / max}%,var(--surface));color:${n / max > .5 ? '#fff' : 'var(--ink)'}` : 'color:var(--muted-2)'}" data-tip="<b>${esc(cleanName(a.name))} · ${esc(D.gc.codes[i])}</b><br>${esc(CAT[D.gc.codes[i]] || '')}<br>${n} inscritos">${n || '·'}</td>`).join('')}<td class="n strong">${a.inscritos}</td></tr>`).join('')}</tbody><tfoot><tr><td>Total</td>${GT.counts.map(n => `<td class="n">${n}</td>`).join('')}<td class="n">${GT.inscritos}</td></tr></tfoot></table></div>`;
  const cierre = D.cierre.rows.slice(0, -1), ct = D.cierre.rows.at(-1);
  const eff = D.ads.eff.rows.slice(0, -1), et = D.ads.eff.rows.at(-1);
  const recon = D.cvSheets.map(s => { const g = ADV.find(a => first(a.name) === first(s.sheet.slice(3))); const t = s.totals; const k10 = 'Comisiones del Departamento 10%'; return {hoja: s.sheet, vendHoja: t['Monto Total Vendido'], vendRes: g?.vendido, comHoja: t[k10], comRes: g?.com10, pend: t['Pendiente por Cobrar'], pendRes: g?.pendiente}; });
  const diff = (a, b) => a === b ? `<span class="muted">${usd(a)}</span>` : `<span class="down">${usd(a)}</span><small>resumen: ${usd(b)}</small>`;
  const sw = (v, r) => typeof v === 'string' ? flag(v) : r;
  return reportNote() + head('Métricas operativas', 'Rendimiento por asesora', 'Ventas, cobranza y comisiones de cada asesora, qué programas vende y qué tan bien convierte sus contactos.' + (HAS.ventas ? ' Doble clic en una fila para ver sus ventas.' : ''))
  + panel('Resultados por asesora', 'Montos del reporte de gestión comercial', table(cols, ADV, {rowKey: a => 'adv:' + a.name, foot: Object.fromEntries(cols.map(c => [c.k, c.k === 'name' ? 'Total' : c.f(GT[c.k], GT)]))}) + src('GESTIÓN COMERCIAL · B11:Y16'))
  + `<div class="grid g2 mt">
    ${panel('Monto vendido', 'Ordenado de mayor a menor', bars([...ADV].sort((a, b) => b.vendido - a.vendido).map(a => ({l: cleanName(a.name), v: a.vendido, tip: `<b>${esc(cleanName(a.name))}</b><br>Vendido ${usd(a.vendido)}<br>Pendiente ${usd(a.pendiente)} (${pct(a.pendiente / a.vendido)})`}))))}
    ${panel('Pendiente por cobrar', 'Qué parte de lo vendido falta cobrar', bars([...ADV].sort((a, b) => b.pendiente - a.pendiente).map(a => ({l: cleanName(a.name), v: a.pendiente, label: `${usd(a.pendiente)} · ${pct(a.pendiente / a.vendido, 0)}`})), {alt: 1}))}
  </div>`
  + sec('Mezcla de programas') + panel('Inscritos por programa y sede', 'Más intenso, más inscritos. Pasa el cursor para ver el nombre del programa.', heat + src('GESTIÓN COMERCIAL · C9:P16'))
  + sec('Conversión de contactos') + `<div class="grid">
    ${panel('Cierre de ventas por asesora', `Total: ${int(ct[2])} inscritos de ${int(ct[1])} contactos · ${pct(ct[3])}`, table([{k: 0, l: 'Asesora', f: v => esc(cleanName(v))}, {k: 1, l: 'Contactos', n: 1, f: int}, {k: 2, l: 'Inscritos', n: 1, f: int}, {k: 3, l: 'Conversión', n: 1, f: v => pct(v)}], cierre) + src('GESTIÓN COMERCIAL · B28:J35'))}
    ${panel('Contactos por canal', esc(D.ads.eff.title.toLowerCase().replace(/^./, c => c.toUpperCase())), table([{k: 0, l: 'Asesora', f: v => esc(cleanName(v))}, {k: 1, l: 'Meta', n: 1, f: int}, {k: 2, l: 'CRM', n: 1, f: int}, {k: 3, l: 'Formulario', n: 1, f: int}, {k: 4, l: 'Presencial', n: 1, f: int}, {k: 5, l: 'Total', n: 1, f: int}, {k: 6, l: 'Cierres', n: 1, f: v => sw(v, int(v))}, {k: 7, l: 'Logro', n: 1, f: v => sw(v, pct(v))}], eff, {foot: {0: 'Total', 1: int(et[1]), 2: int(et[2]), 3: int(et[3]), 4: int(et[4]), 5: int(et[5]), 6: sw(et[6], int(et[6])), 7: sw(et[7], pct(et[7]))}}) + src('GESTION META ADS · B25:I31'))}
  </div>`
  + (recon.length ? sec('Cuadre con las hojas de cada asesora') + panel('Resumen frente a hoja individual', 'En rojo cuando el total de la hoja no coincide con el resumen de gestión', table([{k: 'hoja', l: 'Hoja'}, {k: 'vendHoja', l: 'Vendido (hoja)', n: 1, f: (v, r) => diff(v, r.vendRes)}, {k: 'pend', l: 'Pendiente (hoja)', n: 1, f: (v, r) => diff(v, r.pendRes)}, {k: 'comHoja', l: 'Comisión 10 % (hoja)', n: 1, f: (v, r) => diff(v, r.comRes)}], recon) + src('Hojas CV · fila de TOTAL')) : '');
}};

V.marketing = {render() {
  const Ad = D.ads, rows = Ad.rows.map(r => Object.fromEntries(['campana', 'resp', 'inv', 'diario', 'ini', 'fin', 'dias', 'obj', 'target', 'res', 'ventas', 'cpl', 'cpc'].map((k, i) => [k, r[i]])));
  const fl = v => typeof v === 'string' ? flag(v) : int(v);
  const tot = pup['Total de Pupitres'], segs = [['Ocupados', pup['Pupitres Ocupados'], 'var(--c-deep)'], ['Vendidos este mes', pup['Pupitres Vendidos'], 'var(--c-now)'], ['Disponibles', pup['Pupitres Disponibles'], 'var(--fill)']];
  const ocupacion = panel('Ocupación de cupos', `${pct(pup['De Ocupación'])} de ${int(tot)} pupitres en uso`, `<div class="stack" role="img" aria-label="Ocupación de pupitres">${segs.map(([l, v, c]) => `<span style="width:${100 * v / tot}%;background:${c}" data-tip="<b>${l}</b><br>${int(v)} · ${pct(v / tot)}"></span>`).join('')}</div><div class="legend" style="margin-top:12px">${segs.map(([l, v, c]) => `<span><i style="background:${c};box-shadow:inset 0 0 0 1px var(--hair)"></i>${l}: ${int(v)}</span>`).join('')}</div>
      <dl class="kv" style="margin-top:20px">${D.metas.ocupacion.items.map(([k, v]) => `<dt>${esc(k.replace(':', ''))}</dt><dd>${/Logro/.test(k) ? pct(v) : int(v)}</dd>`).join('')}</dl>` + src('GESTIÓN COMERCIAL · N23:Q35'));
  return reportNote() + head(esc(Ad.title.replace(/^\W+/, '')), 'Embudo y publicidad', `Cuánto se invirtió en campañas, cuántos contactos llegan por canal y cómo se traducen en inscripciones${rent ? ' y rentabilidad' : ''}.`)
  + `<div class="grid g4">
    ${metric('Inversión en campañas', usd(Ad.total.inversion), `${rows.length} campañas · ${int(sum(rows, 'dias'))} días activas`, 'Suma de la inversión de las campañas Meta ADS cargadas en la hoja de gestión de publicidad.')}
    ${metric('Contactos totales', int(Ad.eff.rows.at(-1)[5]), 'Meta ADS + CRM + formulario + presencial', 'Total de contactos (leads) del equipo por todos los canales.')}
    ${metric('Costo por contacto', sum(rows, 'res') ? usd(Math.round(sum(rows, 'inv') / sum(rows, 'res'))) : flag('sin datos'), sum(rows, 'res') ? `${int(sum(rows, 'res'))} resultados de campañas` : 'Las campañas no tienen resultados cargados', 'Inversión entre contactos de cada campaña. Sin resultados por campaña no se puede calcular.')}
    ${rent ? metric('Inversión usada en rentabilidad', usd(Math.round(rent['Inversión Meta ADS'][1] * 100)), 'La que usan el retorno y el costo por adquisición', 'Cifra de inversión del bloque de rentabilidad. Cuando no coincide con la suma de campañas, manda la del reporte.') : metric('Inscritos del mes', int(GT.inscritos), `Conversión ${pct(D.cierre.rows.at(-1)[3])}`)}
  </div>`
  + `<div class="mt">${panel('Campañas Meta ADS', 'Inversión, duración y público de cada campaña', table([{k: 'campana', l: 'Campaña', wrap: 1, f: (v, r) => `${esc(v)}<small>${esc(r.obj)} · ${esc(r.target)}</small>`}, {k: 'resp', l: 'Responsable'}, money('inv', 'Inversión'), money('diario', 'Gasto diario'), {k: 'ini', l: 'Período', f: (v, r) => `${dmy(v)} – ${dmy(r.fin)}`}, {k: 'dias', l: 'Días', n: 1, f: int}, {k: 'res', l: 'Resultados', n: 1, f: v => v == null ? '<span class="muted">—</span>' : int(v)}, {k: 'ventas', l: 'Ventas', n: 1, f: v => v == null ? '<span class="muted">—</span>' : int(v)}, {k: 'cpl', l: 'Costo por contacto', n: 1, f: fl}, {k: 'cpc', l: 'Costo por venta', n: 1, f: fl}], rows, {foot: {campana: esc(Ad.total.label), inv: usd(Ad.total.inversion), diario: fl(Ad.total.gastoDiario), res: int(Ad.total.resultados), ventas: int(Ad.total.ventas), cpl: fl(Ad.total.cpl), cpc: fl(Ad.total.cpc)}}) + `<dl class="kv" style="margin-top:16px">${Ad.legend.items.map(([k, v]) => `<dt>${esc(k)}</dt><dd style="font-weight:400">${esc(v)}</dd>`).join('')}</dl>` + src('GESTION META ADS · B9:N22, L24:M27'))}</div>`
  + `<div class="grid g2 mt">
    ${panel('Inversión por campaña', 'Dólares', bars(rows.map((r, i) => ({l: `${i + 1}. ${r.campana.split('|')[0].replace('Campaña ', '').trim()}`, v: r.inv, tip: `<b>${esc(r.campana)}</b><br>${usd(r.inv)} en ${r.dias} días`}))))}
    ${panel('Contactos por canal', 'Suma del equipo', bars(['Meta', 'CRM', 'Formulario', 'Presencial'].map((l, i) => ({l, v: Ad.eff.rows.at(-1)[i + 1], label: int(Ad.eff.rows.at(-1)[i + 1])})), {fmt: int, alt: 1}))}
  </div>`
  + (rent ? sec('Rentabilidad del mes') + `<div class="grid g2">
    ${panel(norm(D.rent.title) === norm('Rentabilidad del mes') ? 'Indicadores' : esc(D.rent.title), 'Valores e indicadores tal como están en el archivo', table([{k: 0, l: 'Indicador'}, {k: 1, l: 'Valor', n: 1, f: (v, r) => /CPA|Ingresos|Inversi|Gastos|Margen/.test(r[0]) ? usd(Math.round(v * 100)) : f2.format(v) + ' veces'}, {k: 2, l: 'Indicador (%)', n: 1, f: v => typeof v === 'number' ? pct(v) : '—'}], D.rent.rows) + `<p class="note-gold">El margen como porcentaje divide entre las comisiones; sobre los ingresos sería <b>${pct(rent['Margen de Utilidad'][1] / rent['Ingresos Brutos'][1])}</b>. El retorno no incluye nómina ni herramientas.</p>` + src('GESTIÓN COMERCIAL · B37:J44'))}
    ${ocupacion}</div>` : `<div class="mt">${ocupacion}</div>`);
}};

V.tendencias = {render() {
  const months = hist.map(h => h.mes);
  const im = invMonths.map(m => ({m, rows: INV.filter(r => r.mes === m)}));
  const va = D.varAnual, mk = im.findIndex(x => x.m === P + 1);
  return head('Tendencias', 'Cómo se mueve el negocio', `Histórico mensual de ventas ${DY - 1}–${DY}${HAS.facturas ? ' y movimiento de la facturación de 2026' : ''}. El mes elegido arriba queda resaltado; doble clic en un gráfico para verlo en grande.`)
  + `<div class="grid g2">
    ${panel('Ventas en dólares', 'Monto mensual', lineLegendHtml() + chartBox(lineChart, {mark: P, labels: months, series: [{name: String(DY), values: hist.map(h => h.v26), color: 'var(--c-now)'}, {name: String(DY - 1), values: hist.map(h => h.v25), color: 'var(--c-prev)', dash: 1}]}))}
    ${panel('Ventas en cantidad (P)', 'Unidad del archivo, pendiente de confirmar', lineLegendHtml() + chartBox(lineChart, {mark: P, labels: months, fmt: int, tickFmt: v => f0.format(v), series: [{name: String(DY), values: hist.map(h => h.p26), color: 'var(--c-now)'}, {name: String(DY - 1), values: hist.map(h => h.p25), color: 'var(--c-prev)', dash: 1}]}))}
  </div>`
  + `<div class="mt">${panel('Histórico de ventas', 'Valores y variaciones del archivo', table([{k: 'mes', l: 'Mes'}, money('v25', `${DY - 1} ($)`), {k: 'p25', l: `${DY - 1} (P)`, n: 1, f: int}, money('v26', `${DY} ($)`), {k: 'p26', l: `${DY} (P)`, n: 1, f: int}, {k: 'dv', l: 'Variación ($)', n: 1, f: v => v == null ? '—' : `<span class="${v >= 0 ? 'up' : 'down'}">${pct(v)}</span>`}, {k: 'dp', l: 'Variación (P)', n: 1, f: v => v == null ? '—' : `<span class="${v >= 0 ? 'up' : 'down'}">${pct(v)}</span>`}], hist, {foot: {mes: esc(D.hist.total[0]), v25: usd(D.hist.total[1]), p25: int(D.hist.total[2]), v26: usd(D.hist.total[3]), p26: int(D.hist.total[4]), dv: pct(D.hist.total[5]), dp: pct(D.hist.total[6])}}) + `<p class="note-gold">El total anual compara el año completo de ${DY - 1} con lo que va de ${DY}. En el mismo período (enero–${cur.mes.toLowerCase()}): ${DY} ${usd(ytd26)} frente a ${DY - 1} ${usd(ytd25)}, <b>${pct(ytd26 / ytd25 - 1)}</b>.</p>` + src('Formatos de Histórico de Ventas'))}</div>`
  + (HAS.facturas ? sec(`Facturación ${INVY}`) + `<div class="grid g2">
    ${panel('Monto facturado por mes', 'Suma de la columna MONTO', chartBox(colChart, {mark: mk >= 0 ? mk : null, labels: im.map(x => MES[x.m - 1]), values: im.map(x => sum(x.rows, 'monto')), tips: im.map(x => `<b>${MES[x.m - 1]}</b><br>${usd(sum(x.rows, 'monto'))}<br>${x.rows.length} registros`)}) + `<p class="src">${MES[invMonths.at(-1) - 1]} está en curso en el archivo.</p>`, `<a class="btn btn-sm" href="${tbRuta('facturas')}">Ver registros</a>`)}
    ${panel('Registros de facturación por mes', 'Cantidad de filas con cliente', chartBox(colChart, {mark: mk >= 0 ? mk : null, labels: im.map(x => MES[x.m - 1]), values: im.map(x => x.rows.length), fmt: int, tickFmt: v => f0.format(v), tips: im.map(x => `<b>${MES[x.m - 1]}</b><br>${x.rows.length} registros<br>Promedio ${usd(Math.round(sum(x.rows, 'monto') / x.rows.length))}`)}))}
  </div>` : '')
  + sec('Variación anual del reporte de gestión') + `<div class="grid g2">${[va.ventas, va.inventario].map((b, j) => panel(esc(b.title.trim()), 'Rótulos tal como están en el archivo', `<dl class="kv">${b.items.map(([k, v], i) => `<dt>${esc(k)}</dt><dd>${i === 2 ? pct(v) : j ? int(v) : usd(Math.round(v * 100))}</dd>`).join('')}</dl><p class="src">Compara ${MES[CUT].toLowerCase()} de ${DY - 1} con ${MES[CUT].toLowerCase()} de ${DY}, tal como lo trae el reporte.</p>` + src('GESTIÓN COMERCIAL · N37:Q45'))).join('')}</div>`;
}};

const dateCell = (v, r) => v ? esc(dmy(v)) : flag(r.fechaOrigen);
const SALE_COLS = [{k: 'fecha', l: 'Fecha', f: dateCell}, {k: 'hoja', l: 'Asesora'}, {k: 'cliente', l: 'Cliente', f: (v, r) => `${esc(v)}<small>C.I. ${esc(r.cedula || '—')}</small>`}, {k: 'producto', l: 'Programa', f: v => `<span title="${esc(CAT[v] || '')}">${esc(v)}</span>`},
  money('montoTotal', 'Monto total'), money('recurrencia', 'Recurrencia'), money('cuota1', '1.ª cuota'), money('inscripcion', 'Inscripción'), money('entradas', 'Entradas'), money('solvencia', 'Solvencia anterior'), {k: 'mesCulminacion', l: 'Culmina servicio anterior'}, money('pendiente', 'Pendiente'), {k: 'factura', l: 'N.º factura'}, money('com10', 'Comisión 10 %'), money('com7', '7 %'), money('com3', '3 %'), {k: 'fila', l: 'Fila', n: 1}];
V.ventas = {count: SALES.length, per: 25, filtered() {
  const s = state.ventas, q = norm(s.q);
  return SALES.filter(r => (!s.hoja || r.hoja === s.hoja) && (!s.producto || r.producto === s.producto) && (!q || norm(`${r.cliente} ${r.producto} ${r.factura} ${r.hoja}`).includes(q)));
}, region() {
  const s = state.ventas, rows = sortRows(this.filtered(), s), per = this.per;
  const foot = {fecha: 'Total filtrado', cliente: int(rows.length) + ' ventas'};
  SALE_COLS.filter(c => c.money).forEach(c => foot[c.k] = rows.some(r => r[c.k] != null) ? usd(sum(rows, c.k)) : '—');
  return `<div class="grid g4 mb">${metric('Ventas', int(rows.length))}${metric('Monto total', usd(sum(rows, 'montoTotal')))}${metric('Pendiente', usd(sum(rows, 'pendiente')))}${metric('Con número de factura', pct(rows.filter(r => r.factura).length / (rows.length || 1), 0))}</div>`
    + table(PROPIAS ? SALE_COLS.filter(c => c.k !== 'hoja') : SALE_COLS, rows.slice(s.p * per, s.p * per + per), {foot, sortable: 1, sortKey: s.sk, sortDir: s.sd, rowKey: r => 'sale:' + r.id}) + pager(s, rows.length, per);
}, render() {
  const s = state.ventas;
  return reportNote() + head(PROPIAS ? `Detalle · hoja de ${esc(ME.asesora)}` : 'Detalle · hojas por asesora', PROPIAS ? `Tus ventas de ${cur.mes.toLowerCase()}` : `Ventas de ${cur.mes.toLowerCase()}`, `${PROPIAS ? `Tus ${SALES.length} ventas registradas` : `Las ${SALES.length} ventas registradas en las hojas de cada asesora`}, con todos sus montos. La cédula se muestra parcial para proteger al cliente. Doble clic o doble toque en una fila para ver el detalle.`, csvBtn('ventas'))
  + `<div class="tools">${PROPIAS ? '' : sel('hoja', 'Asesora', HOJAS.map(v => [v, v]), s.hoja)}${sel('producto', 'Programa', [...new Set(SALES.map(r => r.producto))].sort().map(v => [v, `${v} · ${CAT[v] || ''}`]), s.producto)}${search(s.q || '', 'Cliente, programa o factura')}${clearBtn(s)}</div>
  <div id="region">${this.region()}</div>` + src(`${esc(D.gc.title.split('|')[0].trim())} · hojas CV`);
}};

const INV_COLS = [{k: 'fecha', l: 'Fecha', f: dateCell}, {k: 'mes', l: 'Hoja', f: v => MES[v - 1]}, {k: 'asesor', l: 'Asesor', f: v => esc(titleCase(v))}, {k: 'cliente', l: 'Cliente', f: (v, r) => `${esc(v)}<small>C.I. ${esc(r.cedula || '—')}</small>`},
  {k: 'factura', l: 'N.º factura', f: v => v ? esc(v) : '<span class="muted">—</span>'}, money('monto', 'Monto'), {k: 'programa', l: 'Programa', f: (v, r) => `${esc(v || '—')}${r.familia.toLowerCase() !== String(v).toLowerCase() ? `<small>${esc(r.familia)}</small>` : ''}`}, {k: 'lapso', l: 'Lapso'}, {k: 'horario', l: 'Horario'}, {k: 'telefono', l: 'Teléfono'}, {k: 'correo', l: 'Correo'}, {k: 'fila', l: 'Fila', n: 1}];
INV.forEach((r, i) => r._i = i);
V.facturas = {count: INV.length, per: 25, filtered() {
  const s = state.facturas, q = norm(s.q);
  return INV.filter(r => (!s.mes || r.mes === +s.mes) && (!s.asesor || r.asesor === s.asesor) && (!s.familia || r.familia === s.familia) && (!q || norm(`${r.cliente} ${r.programa} ${r.factura} ${r.lapso}`).includes(q)));
}, region() {
  const s = state.facturas, rows = sortRows(this.filtered(), s), per = this.per, tot = sum(rows, 'monto');
  const fam = invBy('familia', rows).sort((a, b) => b.v - a.v), adv = invBy('asesor', rows).sort((a, b) => b.v - a.v);
  const top = (list, n) => list.length > n ? [...list.slice(0, n - 1), list.slice(n - 1).reduce((o, g) => ({l: `Otros (${list.length - n + 1})`, n: o.n + g.n, v: o.v + g.v}), {n: 0, v: 0})] : list;
  const empty = s.mes && isProj(+s.mes - 1) ? `<b>${MES[+s.mes - 1]} todavía no tiene registros</b>Es el próximo mes. <button class="btn btn-sm" type="button" data-clear>Ver todo el año</button>` : undefined;
  const tj = (ic, t, v, d = '', cls = '') => `<div class="ag-resumen ${cls}"><span class="ag-resumen-ic" aria-hidden="true">${icon(ic)}</span><span class="ag-resumen-t">${t}</span><strong class="ag-resumen-v">${v}</strong><span class="ag-resumen-d">${d}</span></div>`;
  const conF = rows.filter(r => r.factura).length;
  return `<section class="ag-resumen-grid vg-kpis mb" aria-label="Resumen de facturación">${tj('receipt', 'Registros', int(rows.length), s.mes ? MES[+s.mes - 1] : 'Todo el año')}${tj('invoice', 'Monto facturado', usd(tot), 'Suma de la columna monto')}${tj('trend', 'Promedio por registro', usd(rows.length ? Math.round(tot / rows.length) : null), 'Monto entre registros')}${tj('check', 'Con número de factura', int(conF), pct(conF / (rows.length || 1)) + ' del total', rows.length && conF === rows.length ? 'is-ok' : '')}</section>
  ${rows.length ? `<div class="grid g2 mb">${panel('Por familia de programa', 'Las 10 con más monto facturado', bars(top(fam, 10).map(g => ({l: g.l, v: g.v, tip: `<b>${esc(g.l)}</b><br>${usd(g.v)} · ${g.n} registros`}))))}${panel('Por asesor', 'Los 10 con más monto facturado', bars(top(adv, 10).map(g => ({l: titleCase(g.l), v: g.v, tip: `<b>${esc(g.l)}</b><br>${usd(g.v)} · ${g.n} registros`})), {alt: 1}))}</div>` : ''}`
  + (() => { const lado = typeof window.agoraCobrosLado === 'function' ? window.agoraCobrosLado() : '';
    const sec = `<section class="panel pf-sec vg-tabla fa-tabla"><header class="pf-sec-h"><span class="pf-sec-ic" aria-hidden="true">${icon('invoice')}</span><div class="pf-sec-tx"><h2>Registros${s.mes ? ' de ' + MES[+s.mes - 1].toLowerCase() : ' del año'}</h2><p>${int(rows.length)} ${rows.length === 1 ? 'registro' : 'registros'} en la vista · ${usd(tot)}</p></div></header>`
      + table(INV_COLS, rows.slice(s.p * per, s.p * per + per), {foot: {fecha: 'Total filtrado', monto: usd(tot)}, sortable: 1, sortKey: s.sk, sortDir: s.sd, rowKey: r => 'inv:' + r._i, empty}) + pager(s, rows.length, per) + '</section>';
    return lado ? `<div class="vg-cols fa-cols">${sec}${lado}</div>` : sec; })();
}, render() {
  const s = state.facturas;
  return head(`Registro documental · ${MES[invMonths[0] - 1].toLowerCase()} a ${MES[invMonths.at(-1) - 1].toLowerCase()} 2026`, 'Facturación', `Los ${int(INV.length)} registros de los libros mensuales. El mes elegido arriba filtra la tabla. Un registro no confirma por sí solo un cobro ni una factura fiscal. Cédula, teléfono y correo aparecen parciales.`, csvBtn('facturas'))
  + `<div class="tools">${sel('mes', 'Mes', [...invMonths.map(m => [m, MES[m - 1]]), ...(isProj(P) && !invMonths.includes(P + 1) ? [[P + 1, MES[P] + ' (proyección)']] : [])], s.mes, 'Todo el año')}${sel('asesor', 'Asesor', [...new Set(INV.map(r => r.asesor))].sort().map(v => [v, titleCase(v)]), s.asesor)}${sel('familia', 'Programa', [...new Set(INV.map(r => r.familia))].sort().map(v => [v, v]), s.familia)}${search(s.q || '', 'Cliente, programa, lapso o factura')}${clearBtn(s)}</div>
  <div id="region">${this.region()}</div>` + src(`Libros de facturación ${INVY} · ${D.inv.sheets.length} hojas mensuales`);
}};

V.costos = {render() {
  const t3 = (t, extra) => table([{k: 0, l: t.cols[0]}, {k: 1, l: t.cols[1]}, {k: 2, l: t.cols[2], n: 1, f: (v, r) => usd(v) + (r[3] ? `<small>escrito como «${esc(r[3])}»</small>` : '')}], t.rows, extra);
  const fixedReal = C.nomina.total + C.herr.totalReal;
  return reportNote() + head(esc(C.title), 'Costos de mercadeo y ventas', 'Gastos fijos (nómina, herramientas y servicios), gastos variables (publicidad, interfaz de WhatsApp y comisiones) y la inversión prevista. Se muestran los totales del archivo y, cuando no cuadran, la suma real de las líneas.')
  + `<div class="grid g4">
    ${metric(esc(C.resumen.items[2][0]), usd(C.resumen.items[2][1]), 'Total del archivo', 'Total de la estructura de costos tal como lo calcula el archivo.')}
    ${metric(esc(C.fijos.label), usd(C.fijos.total), `Suma real de las líneas: <b class="strong">${usd(fixedReal)}</b>`, 'Nómina más herramientas y servicios. El total de herramientas del archivo deja fuera dos líneas de Digitel.', fixedReal !== C.fijos.total ? 'micro-red' : '')}
    ${metric(esc(C.variables.label), usd(C.variables.total), 'Publicidad, WhatsApp y comisiones', 'Gastos que cambian con el volumen de ventas y campañas.')}
    ${metric(esc(C.proximos.label), usd(C.proximos.total), `Suma real: <b class="strong">${usd(C.proximos.totalReal)}</b>`, 'Gastos previstos. Tres montos están escritos como texto, por eso la fórmula del archivo no los suma.', C.proximos.totalReal !== C.proximos.total ? 'micro-red' : '')}
  </div>`
  + sec(esc(C.fixedTitle)) + `<div class="grid g2">
    ${panel(esc(C.nomina.title.replace('Nomina', 'Nómina')), `${C.nomina.rows.length} cargos`, t3(C.nomina, {foot: {0: esc(C.nomina.totalLabel), 2: usd(C.nomina.total)}}) + src('Estructura de Costo · B7:D17'))}
    ${panel(esc(C.herr.title), `${C.herr.rows.length} servicios · líneas telefónicas parciales`, t3(C.herr, {foot: {0: 'Total del archivo / suma real', 2: `${usd(C.herr.total)}<small>${usd(C.herr.totalReal)}</small>`}}) + `<p class="note-gold"><code>${esc(C.herr.formula)}</code> deja fuera las dos últimas líneas de Digitel (${usd(C.herr.totalReal - C.herr.total)}).</p>` + src('Estructura de Costo · B18:D31'))}
  </div>`
  + sec(esc(C.varTitle)) + `<div class="grid g2">
    ${panel(esc(C.inversion.title), norm(C.inversion.title) === norm('Inversión del mes') ? 'Publicidad e interfaz de WhatsApp' : 'Inversión del mes', t3(C.inversion) + src('Estructura de Costo · F7:H10'))}
    ${panel(esc(C.comisiones.title), 'Cifra distinta al resumen de gestión', t3(C.comisiones) + `<p class="src" style="color:var(--muted)">Resumen de gestión: ${usd(GT.com10)}</p>` + src('Estructura de Costo · F11:H14'))}
  </div>`  /* 2.41.0 · sin «Resumen de costos»: repetía las tres cifras de las tarjetas de arriba (motor de redundancias) */
  + `<div class="mt">${panel(esc(C.proximos.title), 'Inversión prevista', t3(C.proximos, {foot: {0: esc(C.proximos.label) + ' / suma real', 2: `${usd(C.proximos.total)}<small>${usd(C.proximos.totalReal)}</small>`}}) + src('Estructura de Costo · F21:H27'))}</div>`;
}};

V.catalogo = {render() {
  const sold = Object.fromEntries(D.gc.codes.map((c, i) => [c, GT.counts[i]]));
  const fam = Object.fromEntries(invBy('familia').map(g => [g.l, g]));
  const rows = D.catalog.rows.map(r => ({code: r[0], name: r[1], mensual: r[2], dur: r[3], sold: sold[r[0]], inv: fam[r[0]]}));
  return reportNote() + head(esc(D.catalog.title.toLowerCase().replace(/^./, c => c.toUpperCase())), 'Catálogo de programas', `Programas, mensualidad y duración según la leyenda del reporte, con lo inscrito en el mes${HAS.facturas ? ' y lo facturado en el año' : ''}.${HAS.ventas ? ' Doble clic en un programa para ver sus ventas.' : ''}`)
  + panel('Programas', `${rows.length} acrónimos`, table([{k: 'code', l: 'Acrónimo', f: v => `<b class="strong">${esc(v)}</b>`}, {k: 'name', l: 'Programa', wrap: 1}, {k: 'mensual', l: 'Mensualidad', n: 1, f: v => typeof v === 'number' ? usd(v * 100) : esc(v)}, {k: 'dur', l: 'Duración'}, {k: 'sold', l: `Inscritos ${cur.mes.slice(0, 4).toLowerCase()}.`, n: 1, f: v => v == null ? '<span class="muted">no se cuenta</span>' : int(v)}, ...(HAS.facturas ? [{k: 'inv', l: 'Registros facturados 2026', n: 1, f: v => v ? `${int(v.n)}<small>${usd(v.v)}</small>` : '<span class="muted">—</span>'}] : [])], rows, {rowKey: r => 'prog:' + r.code}) + src('GESTIÓN COMERCIAL · S18:Y34' + (HAS.facturas ? ' · FACTURAS 2026' : '')))
  ;
}};

V.calidad = {count: ISSUES.length, region() {
  const s = state.calidad, rank = {Alta: 0, Media: 1, Baja: 2}, N = notes(), edit = can('editar.observaciones');
  const list = ISSUES.filter(i => !s.sev || (s.sev === 'resueltas' ? N[i.id]?.resuelta : i.sev === s.sev && !N[i.id]?.resuelta)).sort((a, b) => rank[a.sev] - rank[b.sev]);
  const cls = {Alta: 'sc-bad', Media: 'sc-warn', Baja: 'sc-gray'};
  return `<section class="panel">${list.map(i => { const n = N[i.id]; return `<article class="issue ${n?.resuelta ? 'is-done' : ''}"><span class="sc ${n?.resuelta ? 'sc-ok' : cls[i.sev]}">${n?.resuelta ? 'Resuelta' : i.sev}</span><div><h3>${esc(i.title)} <span class="muted" style="font-weight:400">· ${esc(i.area)}</span></h3><p>${esc(i.detail)}</p><code>${esc(i.src)}</code>${n?.resuelta ? `<p class="src">Marcada como resuelta por ${esc(n.por)} el ${stamp(n.ts)}</p>` : ''}${edit ? `<div class="issue-act"><button class="btn btn-sm ${n?.resuelta ? '' : 'btn-ok'}" type="button" data-note="${esc(i.id)}" data-done="${n?.resuelta ? 0 : 1}">${icon(n?.resuelta ? 'refresh' : 'check')}${n?.resuelta ? 'Reabrir' : 'Marcar como resuelta'}</button></div>` : ''}</div></article>`; }).join('') || '<p class="empty"><b>Sin observaciones en este filtro</b></p>'}</section>`;
}, render() {
  const s = state.calidad, N = notes();
  const srcs = (D.sources || []).flatMap(f => f.sheets.map(x => ({file: f.file, ...x})));
  const T = {cells: sum(srcs, 'cells'), captured: sum(srcs, 'captured'), filler: sum(srcs, 'filler'), un: sum(srcs.map(x => x.unmapped.length))};
  const n = sev => ISSUES.filter(i => i.sev === sev && !N[i.id]?.resuelta).length, done = ISSUES.filter(i => N[i.id]?.resuelta).length;
  return head('Integridad de la información', 'Calidad de datos', `Todo valor de los Excel quedó cargado aquí. Aquí está la prueba celda por celda y lo que conviene corregir en los archivos de origen antes de cerrar números.${can('editar.observaciones') ? ' Cuando corrijas una, márcala como resuelta (necesitas abrir la edición).' : ''}`)
  + `<div class="grid g4">${metric('Celdas con contenido', int(T.cells), `${(D.sources || []).length} libros · ${srcs.length} hojas`)}${metric('Celdas incorporadas', int(T.captured), pct(T.captured / T.cells) + ' del total')}${metric('Observaciones abiertas', int(ISSUES.length - done), `${n('Alta')} de prioridad alta · ${done} resueltas`, '', n('Alta') ? 'micro-red' : '')}${metric('Valores sin incorporar', int(T.un), T.un ? 'Revisar' : 'Ninguno', '', T.un ? 'micro-red' : '')}</div>`
  + sec('Observaciones') + `<div class="tools">${seg('sev', [['', 'Todas', ISSUES.length - done], ['Alta', 'Alta', n('Alta')], ['Media', 'Media', n('Media')], ['Baja', 'Baja', n('Baja')], ['resueltas', 'Resueltas', done]], s.sev, 'Prioridad')}</div>
  <div id="region">${this.region()}</div>`
  + sec('Conciliación por hoja') + panel('Celdas de origen frente a celdas incorporadas', 'Relleno: celdas de plantilla en filas sin cliente (numeración, nombre de la asesora, guiones) y fórmulas que dan 0 o error sin datos', table([{k: 'file', l: 'Libro', f: v => `<span title="${esc(v)}">${esc(v.length > 34 ? v.slice(0, 32) + '…' : v)}</span>`}, {k: 'sheet', l: 'Hoja'}, {k: 'cells', l: 'Celdas', n: 1, f: int}, {k: 'captured', l: 'Incorporadas', n: 1, f: int}, {k: 'filler', l: 'Relleno', n: 1, f: int}, {k: 'unmapped', l: 'Sin incorporar', n: 1, f: v => v.length ? `<span class="down">${v.length}</span>` : '0'}], srcs, {foot: {sheet: 'Total', cells: int(T.cells), captured: int(T.captured), filler: int(T.filler), unmapped: int(T.un)}}))
  + `<div class="note-gold">Huellas SHA-256 de los archivos: ${(D.sources || []).map(f => `${esc(f.file)} <code>${f.sha256.slice(0, 12)}…</code>`).join(' · ')}. Extracción: ${esc(String(D.meta?.generated || '—').replace('T', ' '))}.</div>`;
}};

