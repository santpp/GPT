/* © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt. */
"use strict";
/* Ágora · módulo gestion. Fuente de public_html/assets/agora-app.js: se edita aquí y luego python3 tools/unir-app.py. */

/* ---------- 2.8.8 · Gestión Comercial sin reporte mensual: el mes con las ventas registradas en Ágora ----------
   Con un reporte cargado se sigue viendo el reporte. Las tarjetas son las de Ventas registradas, con su propia elección (vista «gestion»). */
const GC_DEFECTO = ['cantidad', 'vendido', 'meta', 'mensual', 'ticket', 'cobrado', 'porCobrar'];
function gcVivoHtml() {
  const d = VG.datos, mes = mesNombre(VG.mes || PERIODO);
  // 2.12.0 · Pedido del usuario: «Editar Dashboard» y «Ver las ventas» en la línea de la cabecera, junto a «Descargar», como en todos los módulos.
  const acts = `<button type="button" class="btn" data-gc-tarjetas>${icon('edit')}Editar Dashboard</button><a class="btn" href="${href(MODS.ventas?.path || '/ventas')}">Ver las ventas${icon('chevR')}</a>`;
  const cabeza = head('Gestión comercial', 'Gestión Comercial', `Cómo va ${esc(mes)}: lo vendido, quién lo vendió y qué se vendió.`, acts);
  if (!d) return cabeza + '<section class="panel"><p class="empty"><b>No se pudieron leer las ventas del mes</b>Vuelve a intentarlo en un momento.</p></section>';
  const r = d.resumen || {}, items = d.items || [];
  const tarjeta = (cls, ic, t, val, det, sub = '') => `<div class="ag-resumen ${cls}"><span class="ag-resumen-ic" aria-hidden="true">${icon(ic)}</span><span class="ag-resumen-t">${t}</span>${sub ? `<span class="ag-resumen-s">${sub}</span>` : ''}<strong class="ag-resumen-v">${val}</strong><span class="ag-resumen-d">${det}</span></div>`;
  const elegidas = tarjElegidas('gestion', VG_TARJETAS, GC_DEFECTO);
  /* 2.10.0 · Pedido del usuario: las cifras en una sola caja, con la estructura del «Resumen de hoy» del Inicio (título y botones arriba, cifras separadas por líneas), conservando el ícono y el color de cada una. */
  const kpis = `<section class="inicio-resumen gc-caja" aria-labelledby="gc-caja-t"><header class="inicio-resumen-h"><h2 id="gc-caja-t">Cifras de ${esc(mes)}</h2></header>`
    + (elegidas.length ? `<div class="gc-caja-g">${elegidas.map(id => { const x = VG_TARJETAS[id]; let v; try { v = x.f(d, r, mes); } catch { v = ['', '—', '']; } return tarjeta(v[0], x.ic, esc(x.t), v[1], v[2], esc(x.d || '')); }).join('')}</div>` : '<p class="inicio-resumen-x">No elegiste cifras para esta vista. Usa «Elegir cifras».</p>') + '</section>';
  const graf = vtPuede() ? '<div data-gc-graf-aqui></div>' : '';
  if (!items.length) return cabeza + kpis + `<section class="panel"><p class="empty"><b>Todavía no hay ventas registradas en ${esc(mes)}</b>Cuando se gane una oportunidad y se complete su venta, aparece aquí.</p></section>` + graf;
  const grupo = k => { const m = new Map(); items.forEach(v => { const n = v[k] || (k === 'vendedor' ? 'Sin vendedor' : 'Sin nombre'); if (!m.has(n)) m.set(n, []); m.get(n).push(v); }); return [...m.entries()].map(([n, l]) => ({n, l, total: l.reduce((t, v) => t + (Number(v.monto) || 0), 0)})).sort((a, b) => b.l.length - a.l.length || b.total - a.total); };
  const mensual = l => vgPorMoneda(vgSuma(l.filter(v => v.cobro === 'recurrente'), v => (Number(v.monto) || 0) * (FREC_MES[v.frecuencia] || 1)));
  const barra = (n, max) => `<span class="gc-barra" aria-hidden="true"><i style="width:${Math.max(4, Math.round(100 * n / Math.max(max, 1)))}%"></i></span>`;
  const vend = grupo('vendedor'), maxV = vend[0]?.l.length || 1;
  const tablaVend = `<div class="tw"><table data-xt-vivo><thead><tr><th>Vendedor</th><th class="n">Ventas</th><th class="n">Vendido</th><th class="n">Recurrente al mes</th><th class="n">Ticket promedio</th></tr></thead><tbody>${vend.map(g => `<tr><td><b>${esc(g.n)}</b>${barra(g.l.length, maxV)}</td><td class="n">${int(g.l.length)}</td><td class="n">${esc(vgPorMoneda(vgSuma(g.l, v => v.monto)))}</td><td class="n">${esc(mensual(g.l))}</td><td class="n">${esc(vgPorMoneda(Object.fromEntries(Object.entries(vgSuma(g.l, v => v.monto)).map(([m, t]) => [m, t / Math.max(1, g.l.filter(v => (v.moneda || 'USD') === m).length)]))))}</td></tr>`).join('')}</tbody></table></div>`;
  const prod = grupo('producto'), maxP = prod[0]?.l.length || 1;
  const tablaProd = `<div class="tw"><table data-xt-vivo><thead><tr><th>Producto o servicio</th><th class="n">Ventas</th><th class="n">Vendido</th><th class="n">% de las ventas</th></tr></thead><tbody>${prod.map(g => `<tr><td><b>${esc(g.n)}</b>${barra(g.l.length, maxP)}</td><td class="n">${int(g.l.length)}</td><td class="n">${esc(vgPorMoneda(vgSuma(g.l, v => v.monto)))}</td><td class="n">${Math.round(100 * g.l.length / items.length)} %</td></tr>`).join('')}</tbody></table></div>`;
  // 2.11.1 · Pedido del usuario: siempre las tres formas de cobro, aunque alguna no tenga ventas en el mes.
  const cobros = [['recurrente', 'Recurrente'], ['unico', 'Venta no recurrente'], ['venta', 'Venta única']].map(([k, t]) => [t, items.filter(v => v.cobro === k)]);
  const formas = `<ul class="gc-formas">${cobros.map(([t, l]) => `<li><span>${esc(t)}</span><b>${int(l.length)}</b><small>${esc(vgPorMoneda(vgSuma(l, v => v.monto)))}</small></li>`).join('')}</ul>`;
  const pend = (d.pendientes || []).length ? `<p class="gc-aviso is-warn">${icon('warn')}<span>${d.pendientes.length === 1 ? 'Hay una oportunidad ganada' : `Hay ${int(d.pendientes.length)} oportunidades ganadas`} sin su venta completada: no cuentan aquí hasta completarla en <a href="${href(MODS.ventas?.path || '/ventas')}">Ventas</a>.</span></p>` : '';
  return cabeza + pend + kpis
    + `<div class="gc-cols"><section class="panel pf-sec">${secH('team', 'Por vendedor', `Quién vendió en ${esc(mes)}, de más a menos ventas.`)}${tablaVend}</section>
       <section class="panel pf-sec">${secH('wallet', 'Por forma de cobro', 'Cuántas ventas y cuánto, según cómo se cobran.')}${formas}</section></div>`
    + `<section class="panel pf-sec mt">${secH('receipt', 'Por producto o servicio', 'Lo que más se vendió en el mes.')}${tablaProd}</section>` + graf; // 2.9.9: los gráficos van al final del módulo (pedido del usuario)
}
function gcVivoMontar(root) {
  root?.querySelector('[data-gc-tarjetas]')?.addEventListener('click', () => tarjEditar('gestion', VG_TARJETAS, GC_DEFECTO, 'Gestión Comercial', repaint));
}
/* ---------- 2.8.9 · Equipo sin reporte mensual: cada persona con sus ventas registradas y lo que dice la cuenta ---------- */
const EQ = {dia: null, won: null};
const eqNorm = x => norm(String(x || '').trim());
function eqFilas() {
  const filas = new Map(), fila = n => { const k = eqNorm(n) || 'sin vendedor'; if (!filas.has(k)) filas.set(k, {n: n || 'Sin vendedor', ventas: [], ganadas: 0, ganadoValor: 0, leads: 0, sinLeer: 0}); return filas.get(k); };
  (VG.datos?.items || []).forEach(v => fila(v.vendedor).ventas.push(v));
  (EQ.won?.bySeller || []).forEach(x => { const f = fila(x.name); f.ganadas += Number(x.count) || 0; f.ganadoValor += Number(x.sum) || 0; });
  (EQ.dia?.leadsPorUsuario || []).forEach(x => { fila(x.nombre).leads += Number(x.n) || 0; });
  (EQ.dia?.sinLeerPorAsesor || []).forEach(x => { fila(x.nombre).sinLeer += Number(x.n) || 0; });
  return [...filas.values()].sort((a, b) => b.ventas.length - a.ventas.length || b.ganadas - a.ganadas || b.sinLeer - a.sinLeer || a.n.localeCompare(b.n));
}
const EQ_TARJETAS = {
  personas: {t: 'Personas con actividad', ic: 'team', d: 'Quiénes vendieron, ganaron oportunidades o tienen conversaciones en el mes.', f: () => { const l = eqFilas().filter(f => f.n !== 'Sin vendedor'); return ['', int(l.length), 'en el mes']; }},
  vendedor: {t: 'Quien más vendió', ic: 'coins', d: 'La persona con más ventas registradas en el mes.', f: () => { const f = eqFilas().find(x => x.ventas.length); return ['is-ok', f ? esc(f.n) : '—', f ? `${int(f.ventas.length)} ${f.ventas.length === 1 ? 'venta' : 'ventas'} · ${esc(vgPorMoneda(vgSuma(f.ventas, v => v.monto)))}` : 'Sin ventas registradas']; }},
  ventas: {t: 'Ventas registradas', ic: 'receipt', d: 'Ventas del mes de todo el equipo.', f: () => { const l = VG.datos?.items || []; return ['', int(l.length), esc(vgPorMoneda(vgSuma(l, v => v.monto)))]; }},
  promedio: {t: 'Ventas por persona', ic: 'trend', d: 'Ventas registradas divididas entre quienes vendieron.', f: () => { const l = eqFilas().filter(f => f.ventas.length && f.n !== 'Sin vendedor'); const n = (VG.datos?.items || []).length; return ['', l.length ? NF.format(n / l.length) : '—', `${int(l.length)} ${l.length === 1 ? 'persona vendió' : 'personas vendieron'}`]; }},
  ganadasCuenta: {t: 'Ganadas en la cuenta', ic: 'check', d: 'Oportunidades ganadas en el mes según la cuenta.', f: () => EQ.won ? ['', int(EQ.won.totals?.count || 0), `${usd(EQ.won.totals?.sum || 0)} en total`] : ['', '—', 'La cuenta no lo informó']},
  porCompletar: {t: 'Ventas por completar', ic: 'warn', d: 'Ganadas a las que les falta el formulario de venta.', f: () => { const n = (VG.datos?.pendientes || []).length; return [n ? 'is-warn' : '', int(n), n ? 'Falta el formulario de venta' : 'Todo completo']; }},
  sinLeer: {t: 'Sin leer ahora', ic: 'bell', d: 'Conversaciones sin leer del equipo en este momento.', f: () => EQ.dia ? [EQ.dia.sinLeer ? 'is-warn' : '', int(EQ.dia.sinLeer || 0), EQ.dia.sinLeerAyer != null ? `ayer: ${int(EQ.dia.sinLeerAyer)}` : ''] : ['', '—', 'La cuenta no lo informó']},
  respuesta: {t: 'Tiempo de respuesta', ic: 'clock', d: 'Lo que tarda el equipo en responder, en promedio.', f: () => EQ.dia ? ['', esc(EQ.dia.slaPromedio || '—'), EQ.dia.slaMetaTexto ? `meta: ${esc(EQ.dia.slaMetaTexto)}` : 'promedio'] : ['', '—', 'La cuenta no lo informó']},
  leadsHoy: {t: 'Leads de hoy', ic: 'spark', d: 'Contactos nuevos que entraron hoy.', f: () => EQ.dia ? ['', int(EQ.dia.leads || 0), EQ.dia.leadsAyer != null ? `ayer: ${int(EQ.dia.leadsAyer)}` : ''] : ['', '—', 'La cuenta no lo informó']},
};
const EQ_DEFECTO = ['personas', 'vendedor', 'ganadasCuenta', 'sinLeer'];
const vivoTarjetas = (vista, catalogo, defecto, args, mes) => { const ids = tarjElegidas(vista, catalogo, defecto); return ids.length ? `<section class="ag-resumen-grid vg-kpis" aria-label="Resumen de ${esc(mes)}">${ids.map(id => { const x = catalogo[id]; let v; try { v = x.f(...args); } catch { v = ['', '—', '']; } const r = tarjDestino(x), dentro = `<span class="ag-resumen-ic" aria-hidden="true">${icon(x.ic)}</span><span class="ag-resumen-t">${esc(x.t)}${r ? icon('chevR') : ''}</span>${x.d ? `<span class="ag-resumen-s">${esc(x.d)}</span>` : ''}<strong class="ag-resumen-v">${v[1]}</strong><span class="ag-resumen-d">${v[2] || ''}</span>`;
    return r ? `<a class="ag-resumen is-link ${v[0]}" href="${href(MODS[r.mod].path)}" data-tarj-ir="${esc(JSON.stringify(r))}" title="${esc(r.ayuda)}" aria-label="${esc(x.t)}: ${esc(r.ayuda)}">${dentro}</a>` : `<div class="ag-resumen ${v[0]}">${dentro}</div>`; }).join('')}</section>` : ''; };
function eqVivoHtml() {
  const mes = mesNombre(VG.mes || PERIODO);
  const acts = `<button class="btn" type="button" data-eq-tarjetas>${icon('edit')}Editar Dashboard</button>`;
  const cabeza = head('Gestión comercial', 'Equipo', `Cómo le va a cada persona en ${esc(mes)}: lo que vendió, lo que ganó en la cuenta y lo que tiene pendiente.`, acts);
  const filas = eqFilas(), hayCuenta = !!(EQ.won || EQ.dia);
  if (!filas.length) return cabeza + vivoTarjetas('equipo', EQ_TARJETAS, EQ_DEFECTO, [], mes) + `<section class="panel"><p class="empty"><b>Todavía no hay actividad del equipo en ${esc(mes)}</b>Cuando haya ventas registradas u oportunidades ganadas, cada persona aparece aquí.</p></section>`;
  const max = Math.max(1, ...filas.map(f => f.ventas.length));
  const mensual = l => vgPorMoneda(vgSuma(l.filter(v => v.cobro === 'recurrente'), v => (Number(v.monto) || 0) * (FREC_MES[v.frecuencia] || 1)));
  const tabla = `<div class="tw"><table data-xt-vivo><thead><tr><th>Persona</th><th class="n">Ventas</th><th class="n">Vendido</th><th class="n">Recurrente al mes</th>${EQ.won ? '<th class="n">Ganadas en la cuenta</th>' : ''}${EQ.dia ? '<th class="n">Leads de hoy</th><th class="n">Sin leer ahora</th>' : ''}</tr></thead><tbody>${filas.map(f => `<tr><td><b>${esc(f.n)}</b><span class="gc-barra" aria-hidden="true"><i style="width:${Math.max(4, Math.round(100 * f.ventas.length / max))}%"></i></span></td><td class="n">${int(f.ventas.length)}</td><td class="n">${f.ventas.length ? esc(vgPorMoneda(vgSuma(f.ventas, v => v.monto))) : '—'}</td><td class="n">${f.ventas.some(v => v.cobro === 'recurrente') ? esc(mensual(f.ventas)) : '—'}</td>${EQ.won ? `<td class="n">${f.ganadas ? `${int(f.ganadas)} · ${esc(usd(f.ganadoValor))}` : '—'}</td>` : ''}${EQ.dia ? `<td class="n">${int(f.leads)}</td><td class="n">${f.sinLeer ? `<span class="sc sc-warn">${int(f.sinLeer)}</span>` : '0'}</td>` : ''}</tr>`).join('')}</tbody></table></div>`;
  const nota = `<p class="camp-nota">«Ventas», «Vendido» y «Recurrente al mes» salen de las ventas registradas en Ágora.${EQ.won ? ' «Ganadas en la cuenta» son las oportunidades ganadas del mes.' : ''}${EQ.dia ? ' «Leads de hoy» y «Sin leer ahora» son de este momento.' : ''}${hayCuenta ? '' : ' Esta subcuenta no está conectada con su cuenta, por eso no se ven ganadas, leads ni conversaciones.'}</p>`;
  return cabeza + vivoTarjetas('equipo', EQ_TARJETAS, EQ_DEFECTO, [], mes) + `<section class="panel pf-sec">${secH('team', 'Por persona', `Ordenado por ventas registradas en ${esc(mes)}.`)}${tabla}${nota}</section>`;
}
async function eqVivoNeed() {
  const cid = ws?.current(), c = cid ? encodeURIComponent(cid) : '', vivo = conectada() && c;
  const [, , dia, won] = await Promise.all([vgCargar().catch(() => null), tarjCargar('equipo'),
    vivo ? agoraApi(`workspace/dia?connectionId=${c}`).catch(() => null) : null,
    vivo ? agoraApi(`workspace/won?connectionId=${c}`).catch(() => null) : null]);
  EQ.dia = dia; EQ.won = won;
}
/* ---------- 2.8.9 · Costos sin reporte mensual: la inversión en Meta del mes frente a lo vendido ---------- */
const coInv = () => CAMP.datos?.estado === 'ok' || CAMP.datos?.estado === 'totales' ? CAMP.datos.totales?.inversion ?? null : null;
var coInvTotal = coInv;
const coDiv = (a, b) => a != null && b ? a / b : null;
const coVendido = () => { const o = vgSuma(VG.datos?.items || [], v => v.monto); return o.USD ?? Object.values(o)[0] ?? 0; };
const CO_TARJETAS = {
  inversion: {t: 'Inversión en anuncios', ic: 'coins', d: 'Lo invertido en Meta en el mes, más la publicidad cargada en «Costos del mes».', f: () => { const i = coInv(); return ['', i == null ? '—' : esc(usd(i)), i == null ? 'La cuenta publicitaria no lo informó' : 'según la cuenta publicitaria']; }},
  costoVenta: {t: 'Costo por venta', ic: 'receipt', d: 'Inversión en anuncios dividida entre las ventas registradas del mes.', f: () => { const n = (VG.datos?.items || []).length, c = coDiv(coInvTotal(), n); return ['', c == null ? '—' : esc(usd(c)), `${int(n)} ventas registradas`]; }},
  costoGanada: {t: 'Costo por oportunidad ganada', ic: 'check', d: 'Inversión en anuncios dividida entre las ganadas del mes en la cuenta.', f: () => { if (!EQ.won) return ['', '—', 'La cuenta no informó las ganadas']; const n = EQ.won?.totals?.count || 0, c = coDiv(coInvTotal(), n); return ['', c == null ? '—' : esc(usd(c)), `${int(n)} ${n === 1 ? 'ganada' : 'ganadas'} en la cuenta`]; }},
  costoResultado: {t: 'Costo por resultado', ic: 'trend', d: 'Lo que informa Meta: inversión entre resultados (formularios, mensajes…).', f: () => { const t = CAMP.datos?.totales || {}; return ['', t.costoPorResultado == null ? '—' : esc(usd(t.costoPorResultado)), t.resultados == null ? 'Sin resultados informados' : `${int(t.resultados)} resultados`]; }},
  retorno: {t: 'Retorno de la inversión', ic: 'spark', d: 'Cuánto se vendió por cada dólar invertido en anuncios.', f: () => { const r = coDiv(coVendido(), coInvTotal()); return [r != null && r >= 1 ? 'is-ok' : r != null ? 'is-warn' : '', r == null ? '—' : `${NF.format(Math.round(r * 100) / 100)}×`, r == null ? 'Falta la inversión o las ventas' : `US$ ${NF.format(Math.round(r * 100) / 100)} vendidos por cada US$ 1`]; }},
  vendido: {t: 'Vendido', ic: 'wallet', d: 'Primer cobro o valor de las ventas registradas del mes.', f: () => ['is-ok', esc(vgPorMoneda(vgSuma(VG.datos?.items || [], v => v.monto))), `${int((VG.datos?.items || []).length)} ventas`]},
  clics: {t: 'Clics y CTR', ic: 'chat', d: 'Clics en los anuncios y porcentaje sobre las impresiones.', f: () => { const t = CAMP.datos?.totales || {}; return ['', t.clics == null ? '—' : int(t.clics), t.ctr == null ? '' : `CTR ${NF.format(t.ctr)} %`]; }},
};
const CO_DEFECTO = ['inversion', 'costoVenta', 'costoGanada', 'retorno'];
function coVivoHtml() {
  const mes = mesNombre(VG.mes || PERIODO);
  const cabeza = head('Gestión comercial', 'Costos', `Lo invertido en anuncios y los costos de ${esc(mes)} frente a lo que se vendió.`, `<button class="btn" type="button" data-co-tarjetas>${icon('edit')}Editar Dashboard</button>`);
  const extra = `<p class="camp-nota">La inversión en anuncios sale de la cuenta publicitaria de Meta y de la publicidad cargada en «Costos del mes»; las ventas, de las ventas registradas en Ágora.</p>`;
  const camp = campPuede() ? `<div class="mt costos-vivo">${campanasHtml().replace(/<label class="fld camp-mes">[\s\S]*?<\/label>/, '')}</div>` : `<section class="panel mt"><p class="redes-nota">${conectada() ? 'Tu rol no ve la inversión en anuncios.' : 'Esta subcuenta no está conectada con su cuenta: sin ella no hay inversión en anuncios que mostrar.'}</p></section>`;
  return cabeza + vivoTarjetas('costos', CO_TARJETAS, CO_DEFECTO, [], mes) + coItemsHtml() + extra + camp;
}
async function coVivoNeed() {
  await vgCargar().catch(() => null);
  CAMP.mes = VG.mes || mesActualYM(); CAMP.datos = null;
  const cid = ws?.current(), vivo = conectada() && cid;
  const [, , won] = await Promise.all([tarjCargar('costos'), campanasCargar(), mesCfgCargar(VG.mes, true), vivo ? agoraApi(`workspace/won?connectionId=${encodeURIComponent(cid)}`).catch(() => null) : null]);
  EQ.won = won;
}
/* ---------- 2.8.11 · Facturación sin reporte mensual: los cobros de las ventas registradas ----------
   Toma el plan de cobros de todas las ventas (también las de meses anteriores, como las recurrentes) y muestra lo que toca cobrar en el mes. */
const FA = {datos: null, t: 0, f: {estado: '', q: '', vendedor: '', producto: ''}, qt: 0};
async function faCargar(force) {
  if (!force && FA.datos && Date.now() - FA.t < 30000) return FA.datos;
  try { FA.datos = await agoraApi('workspace/ventas'); FA.t = Date.now(); } catch { FA.datos = null; }
  return FA.datos;
}
/* 2.8.17 · filtros de Facturación: estado del cobro, búsqueda, vendedor y producto (afectan tarjetas y tablas). */
const faEstadoDe = x => x.c.estado === 'pagado' ? 'pagado' : x.venc ? 'vencido' : 'pendiente';
const faPasa = (x, sinEstado) => { const f = FA.f, q = norm(f.q || '');
  return (sinEstado || !f.estado || faEstadoDe(x) === f.estado) && (!f.vendedor || (x.v.vendedor || 'Sin vendedor') === f.vendedor) && (!f.producto || vgProdDe(x.v) === f.producto)
    && (!q || norm(`${x.v.cliente?.nombre || ''} ${x.v.cliente?.documento || ''} ${x.v.producto || ''} ${x.v.vendedor || ''}`).includes(q)); };
function faCobros(ym, {crudo = false, sinEstado = false} = {}) {
  const hoy = vgHoy(), todos = [];
  (FA.datos?.items || []).forEach(v => (v.plan || []).forEach(c => { const x = {v, c, venc: c.estado !== 'pagado' && String(c.fecha) < hoy}; if (crudo || faPasa(x, sinEstado)) todos.push(x); }));
  return {mes: todos.filter(x => String(x.c.fecha).slice(0, 7) === ym).sort((a, b) => String(a.c.fecha).localeCompare(String(b.c.fecha))),
    atrasados: todos.filter(x => x.venc && String(x.c.fecha).slice(0, 7) < ym).sort((a, b) => String(a.c.fecha).localeCompare(String(b.c.fecha)))};
}
const faSuma = l => vgPorMoneda(l.reduce((o, x) => { const m = x.v.moneda || 'USD'; o[m] = (o[m] || 0) + (Number(x.c.monto) || 0); return o; }, {}));
const faNum = l => l.reduce((t, x) => t + (Number(x.c.monto) || 0), 0);
const FA_TARJETAS = {
  aCobrar: {t: 'A cobrar en el mes', ic: 'receipt', d: 'Todos los cobros que vencen en el mes.', f: (m) => ['', esc(faSuma(m.mes)), `${int(m.mes.length)} ${m.mes.length === 1 ? 'cobro' : 'cobros'}`]},
  cobrado: {t: 'Cobrado', ic: 'check', d: 'Cobros del mes marcados como pagados.', f: (m) => { const l = m.mes.filter(x => x.c.estado === 'pagado'); return ['is-ok', esc(faSuma(l)), `${int(l.length)} ${l.length === 1 ? 'cobro' : 'cobros'}`]; }},
  pendiente: {t: 'Pendiente', ic: 'clock', d: 'Cobros del mes que todavía no se pagan.', f: (m) => { const l = m.mes.filter(x => x.c.estado !== 'pagado'); return ['', esc(faSuma(l)), `${int(l.length)} ${l.length === 1 ? 'cobro' : 'cobros'}`]; }},
  vencido: {t: 'Vencido', ic: 'warn', d: 'Lo atrasado: del mes y de meses anteriores.', f: (m) => { const l = [...m.atrasados, ...m.mes.filter(x => x.venc)]; return [l.length ? 'is-warn' : '', esc(faSuma(l)), l.length ? `${int(l.length)} ${l.length === 1 ? 'cobro atrasado' : 'cobros atrasados'}` : 'Nada vencido']; }},
  avance: {t: 'Avance de cobro', ic: 'trend', d: 'Qué parte de lo que toca cobrar en el mes ya se cobró.', f: (m) => { const t = faNum(m.mes), c = faNum(m.mes.filter(x => x.c.estado === 'pagado')); return [t && c / t >= .8 ? 'is-ok' : '', t ? `${Math.round(100 * c / t)} %` : '—', 'de lo que toca en el mes']; }},
  clientes: {t: 'Clientes con deuda', ic: 'users', d: 'Clientes con al menos un cobro vencido.', f: (m) => { const n = new Set([...m.atrasados, ...m.mes.filter(x => x.venc)].map(x => norm(x.v.cliente?.documento || x.v.cliente?.nombre || x.v.id))).size; return [n ? 'is-warn' : '', int(n), n ? 'con cobros atrasados' : 'Todos al día']; }},
  proximo: {t: 'Próximo cobro', ic: 'clock', d: 'El siguiente cobro pendiente que vence.', f: (m) => { const x = m.mes.find(y => y.c.estado !== 'pagado' && !y.venc); return ['', x ? esc(vgMonto(x.c.monto, x.v.moneda)) : '—', x ? `${esc(vgFecha(x.c.fecha).slice(0, 5))} · ${esc(x.v.cliente?.nombre || '')}` : 'Nada pendiente en el mes']; }},
};
const FA_DEFECTO = ['aCobrar', 'cobrado', 'pendiente', 'vencido'];
function faVivoHtml() {
  const ym = VG.mes || PERIODO, mes = mesNombre(ym), puedeEd = !!FA.datos?.canEdit;
  const cabeza = head('Facturación', 'Cobros', `Lo que toca cobrar en ${esc(mes)} según el plan de cobros de cada venta, y lo que está atrasado.`, `<button class="btn" type="button" data-fa-tarjetas>${icon('edit')}Editar Dashboard</button>`);
  if (!FA.datos) return cabeza + '<section class="panel"><p class="empty"><b>No se pudieron leer los cobros</b>Vuelve a intentarlo en un momento.</p></section>';
  const m = faCobros(ym), kpis = vivoTarjetas('facturas', FA_TARJETAS, FA_DEFECTO, [m], mes);
  const base = faCobros(ym, {sinEstado: true}), crudo = faCobros(ym, {crudo: true}), f = FA.f;
  const cuenta = k => base.mes.filter(x => faEstadoDe(x) === k).length + (k === 'vencido' ? base.atrasados.length : 0);
  const chip = (k, t, n) => `<button type="button" class="agency-chip-btn ${f.estado === k ? 'is-active' : ''}" data-fa-f="${k}" aria-pressed="${f.estado === k}">${t}${n != null ? ` · ${int(n)}` : ''}</button>`;
  const opciones = (l, sel, todos) => `<option value="">${todos}</option>` + [...new Set(l)].filter(Boolean).sort((a, b) => a.localeCompare(b)).map(x => `<option value="${esc(x)}" ${x === sel ? 'selected' : ''}>${esc(x)}</option>`).join('');
  const todosC = [...crudo.mes, ...crudo.atrasados], hayFiltro = f.estado || f.q || f.vendedor || f.producto;
  const filtros = `<section class="fa-filtros fa-filtros-in" aria-label="Filtros de cobros">
    <div class="agency-chips" role="group" aria-label="Estado del cobro">${chip('', 'Todos', base.mes.length + base.atrasados.length)}${chip('pagado', 'Pagados', cuenta('pagado'))}${chip('pendiente', 'Pendientes', cuenta('pendiente'))}${chip('vencido', 'Vencidos', cuenta('vencido'))}</div>
    <div class="fa-fila"><label class="fld grow"><span class="sr-only">Buscar</span><span class="search-in">${icon('search')}<input type="search" data-fa-q value="${esc(f.q)}" placeholder="Cliente, documento o producto" autocomplete="off"></span></label>
      <label class="fld"><span class="sr-only">Vendedor</span><select data-fa-vend>${opciones(todosC.map(x => x.v.vendedor || 'Sin vendedor'), f.vendedor, 'Todos los vendedores')}</select></label>
      <label class="fld"><span class="sr-only">Producto</span><select data-fa-prod>${opciones(todosC.map(x => vgProdDe(x.v)), f.producto, 'Todos los productos')}</select></label>
      ${hayFiltro ? `<button type="button" class="btn btn-sm" data-fa-limpiar>${icon('plus')}Quitar filtros</button>` : ''}</div></section>`;
  const estado = x => x.c.estado === 'pagado' ? '<span class="sc sc-ok">Pagado</span>' : x.venc ? '<span class="sc sc-warn">Vencido</span>' : '<span class="sc sc-gray">Pendiente</span>';
  const fila = x => `<tr><td>${esc(vgFecha(x.c.fecha))}</td><td class="wrap"><span class="who-cell"><b>${esc(x.v.cliente?.nombre || '—')}</b><small>${esc(x.v.cliente?.documento || '')}</small></span></td><td class="wrap"><span class="who-cell"><b>${esc(x.v.producto || '')}</b><small>${esc(x.v.vendedor ? 'vende ' + x.v.vendedor : '')}</small></span></td><td class="n">${x.v.sinFin ? `Cobro ${int(x.c.n)}` : `${int(x.c.n)} de ${int((x.v.plan || []).length)}`}</td><td class="n">${esc(vgMonto(x.c.monto, x.v.moneda))}</td><td>${estado(x)}</td><td class="n fa-acc">${puedeEd && x.c.estado !== 'pagado' ? `<button class="btn btn-sm btn-tint" type="button" data-fa-pagar="${esc(x.v.id)}" data-n="${esc(x.c.n)}">Marcar pagado</button>` : ''}${faFacturaBtn(x)}</td></tr>`;
  const tabla = l => `<div class="tw"><table data-xt-vivo><thead><tr><th>Fecha</th><th>Cliente</th><th>Producto</th><th class="n">Cuota</th><th class="n">Monto</th><th>Estado</th><th></th></tr></thead><tbody>${l.map(fila).join('')}</tbody></table></div>`;
  const cobrosMes = m.mes.length ? tabla(m.mes) : hayFiltro ? `<p class="empty"><b>Ningún cobro de ${esc(mes)} coincide con los filtros</b>Prueba con otro estado, vendedor o producto, o quita los filtros.</p>` : `<p class="empty"><b>No hay cobros que venzan en ${esc(mes)}</b>Los cobros salen del plan de cada venta registrada.</p>`;
  /* 2.9.1 · Mismo esqueleto que Ventas: tarjetas, tabla con sus filtros y, al lado, lo atrasado de meses anteriores. */
  const atras = `<section class="panel pf-sec vg-prox fa-lado">${secH('warn', 'Atrasados de meses anteriores', m.atrasados.length ? `${int(m.atrasados.length)} ${m.atrasados.length === 1 ? 'cobro' : 'cobros'} · ${esc(faSuma(m.atrasados))}` : 'Nada atrasado de meses anteriores.')}
    ${m.atrasados.length ? `<ul class="vg-prox-l">${m.atrasados.slice(0, 30).map(x => `<li class="is-venc"><span class="vg-prox-f"><b>${esc(vgFecha(x.c.fecha).slice(0, 5))}</b><small>${esc(vgFecha(x.c.fecha).slice(6))}</small></span><span class="vg-prox-t"><b>${esc(x.v.cliente?.nombre || '—')}</b><small>${esc(x.v.producto || '')}${x.v.vendedor ? ' · ' + esc(x.v.vendedor) : ''}</small></span><strong>${esc(vgMonto(x.c.monto, x.v.moneda))}</strong>${puedeEd ? `<button class="icon-btn" type="button" data-fa-pagar="${esc(x.v.id)}" data-n="${x.c.n}" aria-label="Marcar pagado" title="Marcar pagado">${icon('check')}</button>` : ''}</li>`).join('')}</ul>${m.atrasados.length > 30 ? `<p class="bx-help">Y ${int(m.atrasados.length - 30)} más.</p>` : ''}` : '<p class="empty"><b>Todo al día</b>No hay cobros atrasados de meses anteriores.</p>'}</section>`;
  return cabeza + kpis + `<div class="vg-cols fa-cols"><section class="panel pf-sec vg-tabla" data-filtros-propios>${secH('receipt', 'Cobros de ' + esc(mes), `${int(m.mes.length)} ${m.mes.length === 1 ? 'cobro' : 'cobros'} · ${esc(faSuma(m.mes))}`)}${filtros}${cobrosMes}</section>${atras}</div>`;
}
function faVivoMontar(root) {
  root?.querySelectorAll('[data-fa-f]').forEach(b => b.onclick = () => { FA.f.estado = b.dataset.faF; repaint(); });
  root?.querySelector('[data-fa-vend]')?.addEventListener('change', e => { FA.f.vendedor = e.target.value; repaint(); });
  root?.querySelector('[data-fa-prod]')?.addEventListener('change', e => { FA.f.producto = e.target.value; repaint(); });
  root?.querySelector('[data-fa-limpiar]')?.addEventListener('click', () => { FA.f = {estado: '', q: '', vendedor: '', producto: ''}; repaint(); });
  const qi = root?.querySelector('[data-fa-q]');
  if (qi) qi.oninput = () => { FA.f.q = qi.value; clearTimeout(FA.qt); FA.qt = setTimeout(() => { repaint(); const n = $('[data-fa-q]'); if (n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); } }, 250); };
  root?.querySelector('[data-fa-tarjetas]')?.addEventListener('click', () => tarjEditar('facturas', FA_TARJETAS, FA_DEFECTO, 'Cobros', repaint));
  // 2.11.0 · Facturar un cobro (abre la factura con el cliente, el producto y el monto) o ver la que ya tiene.
  faFacturarMontar(root);
  root?.querySelectorAll('[data-fa-pagar]').forEach(b => b.onclick = async () => {
    busy(b, true, '');
    try { await agoraApi('workspace/ventas/cobro', {method: 'POST', body: {ventaId: b.dataset.faPagar, n: +b.dataset.n, pagado: true}}); if (typeof vgInvalidar === 'function') vgInvalidar(); await faCargar(true); repaint(); toast('Cobro marcado como pagado.'); }
    catch (x) { busy(b, false); toast(x.message); }
  });
}
/* 2.11.0 · Cobros ↔ Facturas: qué cobro ya tiene factura (por la referencia venta:cuota guardada en el documento). */
async function faFacturasCargar() {
  FA.fac = {};
  if (!puede('facturas.ver')) return;
  try { for (const d of (await agoraApi('workspace/facturas?limite=500')).documentos || []) if (d.venta && d.estado !== 'ANULADA' && ['FAC', 'SIM'].includes(d.tipo)) FA.fac[d.venta] = d; } catch {}
}
/** Abre la factura de un cobro: cliente, producto, monto y moneda de la venta (la venta queda enlazada a la factura). */
async function fcDesdeCobro(ventaId, n) {
  const buscar = () => [...(FA.datos?.items || []), ...(VG.datos?.items || [])].find(y => y.id === ventaId);
  if (!buscar()) await faCargar(true); // el cobro puede ser de otro mes: se leen todas las ventas
  const v = buscar(), c = (v?.plan || []).find(y => String(y.n) === String(n));
  if (!v || !c) { toast('No se encontró ese cobro. Actualiza la página.'); return; }
  if (!FC.res) { try { await fcCargar(true); } catch {} }
  const ok = FC.res?.monedas || ['VES'], mv = ['USD', 'VES', 'EUR'].includes(v.moneda) ? v.moneda : 'USD';
  // 2.11.1 · Si la subcuenta no factura en la moneda de la venta (por ahora solo Bs), el monto se pasa a Bs con la tasa BCV vigente.
  // 2.12.0 · Un cobro en dólares o euros abre la factura con los precios en esa moneda y la tasa BCV elegida: el cálculo a Bs se ve en el editor y lo hace el servidor.
  let moneda = mv, precio = Number(c.monto) || 0, nota = '', referencia = null;
  if (!ok.includes(mv)) {
    moneda = ok[0];
    if (mv !== 'VES' && moneda === 'VES') referencia = {moneda: mv, fuente: mv === 'EUR' ? 'BCV_EUR' : 'BCV'};
    else { precio = null; toast('Escribe el monto de la factura.'); }
  }
  fcEditar(null, {moneda, referencia, venta: `${v.id}:${c.n}`, cliente: {nombre: v.cliente?.nombre || '', rif: v.cliente?.documento || '', correo: v.cliente?.correo || '', telefono: v.cliente?.telefono || ''},
    lineas: [{descripcion: `${v.producto || 'Servicio'}${(v.plan || []).length > 1 || v.sinFin ? ` · cobro ${c.n}` : ''}${nota}`, cantidad: 1, precio, impuesto: (CATALOGO?.productos || []).find(p => p.id === v.productoId)?.iva}]});
}
function faFacturarMontar(root) {
  root?.querySelectorAll('[data-fa-facturar]').forEach(b => b.onclick = () => fcDesdeCobro(b.dataset.faFacturar, b.dataset.n));
  root?.querySelectorAll('[data-fc-ver]').forEach(b => b.onclick = () => fcVer(b.dataset.fcVer));
}
function faFacturaBtn(x) {
  const d = FA.fac?.[`${x.v.id}:${x.c.n}`];
  if (d) return `<button class="btn btn-sm" type="button" data-fc-ver="${esc(d.uid)}">${d.estado === 'BORRADOR' ? 'Borrador' : 'Factura ' + esc(d.numero_texto)}</button>`;
  return puede('facturas.emitir') ? `<button class="btn btn-sm" type="button" data-fa-facturar="${esc(x.v.id)}" data-n="${esc(x.c.n)}">${icon('invoice')}Facturar</button>` : '';
}
/* ---------- 2.8.12 · Configuración mensual sin reporte: meta del mes, inversión fuera de la cuenta y costos fijos ----------
   Se guarda en la misma configuración del mes que lee el Dashboard (workspace/board-month). */
const MESCFG = {datos: null, mes: ''};
async function mesCfgCargar(ym, force) {
  ym = ym || VG.mes || PERIODO;
  if (!force && MESCFG.datos && MESCFG.mes === ym) return MESCFG.datos;
  try { MESCFG.datos = await agoraApi('workspace/board-month?period=' + encodeURIComponent(ym)); MESCFG.mes = ym; } catch { MESCFG.datos = null; }
  return MESCFG.datos;
}
const mesCfg = k => { const v = MESCFG.datos?.settings?.[k]; return v == null || v === '' ? null : Number(v); };
function cfVivoHtml() {
  const ym = VG.mes || PERIODO, mes = mesNombre(ym), d = MESCFG.datos, puedeEd = !!d?.canEdit;
  const cabeza = head('Administración', 'Configuración mensual', `Las cifras de ${esc(mes)} que no están en ninguna otra parte: la meta, lo invertido fuera de la cuenta y los costos fijos.`);
  if (!d) return cabeza + '<section class="panel"><p class="empty"><b>No se pudo leer la configuración del mes</b>Vuelve a intentarlo en un momento.</p></section>';
  // 2.10.3: con costos por concepto en Costos, estos dos totales salen de allí (se muestran, no se escriben aquí).
  const desdeCostos = k => ['otherAds', 'fixedCosts'].includes(k) && Array.isArray(d.settings?.costItems);
  const campo = (k, t, ayuda) => `<label class="fld"><span class="fld-l">${t}</span><span class="cf-monto"><span>US$</span><input name="${k}" type="number" inputmode="decimal" min="0" step="0.01" value="${mesCfg(k) ?? ''}" placeholder="Sin definir" ${puedeEd && !desdeCostos(k) ? '' : 'disabled'}></span><small class="fld-h">${desdeCostos(k) ? `Sale de «Costos del mes». <a href="${href('/costos')}">Editar en Costos</a>` : ayuda}</small></label>`;
  return cabeza + `<form class="panel pf-sec cf-form" data-cf-form>${secH('gear', 'Cifras de ' + esc(mes), puedeEd ? 'Se usan en Gestión Comercial, Costos y el Dashboard. Deja vacío lo que no aplique.' : 'Solo la administración puede cambiarlas.')}
    <div class="cf-campos">${campo('teamGoal', 'Meta de ventas del mes', 'Lo que el equipo quiere vender en el mes. El Dashboard y Gestión Comercial muestran el avance.')}
    ${campo('otherAds', 'Inversión en anuncios fuera de la cuenta', 'Lo pautado que la cuenta no informa: Google, otras redes o Meta mientras la cuenta publicitaria no esté conectada. Se suma a la inversión de Meta en Costos.')}
    ${campo('fixedCosts', 'Costos fijos del mes', 'Sueldos, alquiler, herramientas… Costos los suma para dar el costo total.')}</div>
    <p class="fld-err" role="alert"></p>${puedeEd ? `<div class="form-ft"><button class="btn btn-cta" type="submit">Guardar ${esc(mes)}</button></div>` : ''}</form>`;
}
function cfVivoMontar(root) {
  const f = root?.querySelector('[data-cf-form]'); if (!f) return;
  f.onsubmit = async e => {
    e.preventDefault(); const b = f.querySelector('[type=submit]'); if (!b) return; busy(b, true, 'Guardando…');
    const ym = VG.mes || PERIODO, base = {...(MESCFG.datos?.settings || {})};
    for (const k of ['teamGoal', 'otherAds', 'fixedCosts']) { if (f.elements[k].disabled) continue; const v = f.elements[k].value.trim(); base[k] = v === '' ? null : Math.max(0, Number(v)); if (v !== '' && !isFinite(Number(v))) { busy(b, false); f.querySelector('.fld-err').textContent = 'Revisa los montos: solo números.'; return; } }
    try { await agoraApi('workspace/board-month?period=' + encodeURIComponent(ym), {method: 'POST', body: {...base, period: ym}}); await mesCfgCargar(ym, true); if (typeof TABLERO_DATOS !== 'undefined') TABLERO_DATOS = null; repaint(); toast('Cifras del mes guardadas.'); }
    catch (x) { busy(b, false); f.querySelector('.fld-err').textContent = x.message; }
  };
}
/* Meta del mes como tarjeta (Ventas registradas y Gestión Comercial). */
VG_TARJETAS.meta = {t: 'Meta del mes', ic: 'trend', d: 'Avance de lo vendido frente a la meta de Configuración mensual.', f: (d, r) => { const g = mesCfg('teamGoal'), v = (r.vendido || {}).USD ?? Object.values(r.vendido || {})[0] ?? 0; return g ? [v >= g ? 'is-ok' : '', `${Math.round(100 * v / g)} %`, `${esc(usd(v))} de ${esc(usd(g))}`] : ['', '—', 'Sin meta en Configuración mensual']; }};
/* Costos: suma lo invertido fuera de la cuenta y los costos fijos de Configuración mensual. */
{
  const metaInv = coInv;
  coInvTotal = () => { const m = metaInv(), o = mesCfg('otherAds'); return m == null && o == null ? null : (m || 0) + (o || 0); };
  CO_TARJETAS.inversion.f = () => { const m = metaInv(), o = mesCfg('otherAds'), t = coInvTotal(); return ['', t == null ? '—' : esc(usd(t)), t == null ? 'Ni la cuenta publicitaria ni «Costos del mes» la informan' : m != null && o ? `Meta ${esc(usd(m))} + otras ${esc(usd(o))}` : m != null ? 'según la cuenta publicitaria' : 'cargada en «Costos del mes»']; };
  CO_TARJETAS.fijos = {t: 'Costos fijos', ic: 'wallet', d: 'Los costos fijos del mes cargados en Configuración mensual.', f: () => { const c = mesCfg('fixedCosts'); return ['', c == null ? '—' : esc(usd(c)), c == null ? 'Cárgalos en Configuración mensual' : 'del mes']; }};
  CO_TARJETAS.total = {t: 'Costo total', ic: 'coins', d: 'Inversión en anuncios más costos fijos.', f: () => { const i = coInvTotal(), c = mesCfg('fixedCosts'); return ['', i == null && c == null ? '—' : esc(usd((i || 0) + (c || 0))), 'anuncios + costos fijos']; }};
  CO_TARJETAS.costoVentaTotal = {t: 'Costo total por venta', ic: 'receipt', d: 'Costo total del mes dividido entre las ventas registradas.', f: () => { const i = coInvTotal(), c = mesCfg('fixedCosts'), n = (VG.datos?.items || []).length; return ['', (i != null || c != null) && n ? esc(usd(((i || 0) + (c || 0)) / n)) : '—', `${int(n)} ventas registradas`]; }};
}
/* ---------- 2.8.12 · Tendencias sin reporte: las ventas registradas mes a mes (últimos 12 meses) ---------- */
function tdMeses() {
  const fin = VG.mes || PERIODO, out = [];
  for (let i = 11; i >= 0; i--) out.push(mesSuma(fin, -i));
  const items = FA.datos?.items || [];
  return out.map(ym => {
    const l = items.filter(v => String(v.fecha).slice(0, 7) === ym), cuotas = items.flatMap(v => (v.plan || []).filter(c => String(c.fecha).slice(0, 7) === ym));
    return {ym, n: l.length, vendido: l.reduce((t, v) => t + (Number(v.monto) || 0), 0), recurrentes: l.filter(v => v.cobro === 'recurrente').length,
      aCobrar: cuotas.reduce((t, c) => t + (Number(c.monto) || 0), 0), cobrado: cuotas.filter(c => c.estado === 'pagado').reduce((t, c) => t + (Number(c.monto) || 0), 0)};
  });
}
const tdCambio = (a, b) => b ? Math.round(100 * (a - b) / b) : null;
const TD_TARJETAS = {
  vendido: {t: 'Vendido en el mes', ic: 'coins', d: 'Lo vendido en el mes frente al mes anterior.', f: m => { const [a, b] = [m.at(-1), m.at(-2)], c = tdCambio(a.vendido, b?.vendido); return [c != null && c >= 0 ? 'is-ok' : c != null ? 'is-warn' : '', esc(usd(a.vendido)), c == null ? 'Sin mes anterior para comparar' : `${c >= 0 ? '↑' : '↓'} ${Math.abs(c)} % frente a ${esc(mesNombre(b.ym))}`]; }},
  ventas: {t: 'Ventas del mes', ic: 'receipt', d: 'Cantidad de ventas frente al mes anterior.', f: m => { const [a, b] = [m.at(-1), m.at(-2)], c = tdCambio(a.n, b?.n); return ['', int(a.n), c == null ? 'Sin mes anterior para comparar' : `${c >= 0 ? '↑' : '↓'} ${Math.abs(c)} % frente al mes anterior`]; }},
  promedio: {t: 'Promedio de 12 meses', ic: 'trend', d: 'Lo vendido en promedio por mes, en los últimos 12.', f: m => { const con = m.filter(x => x.n); return ['', con.length ? esc(usd(con.reduce((t, x) => t + x.vendido, 0) / con.length)) : '—', `${int(con.length)} ${con.length === 1 ? 'mes con ventas' : 'meses con ventas'}`]; }},
  mejor: {t: 'Mejor mes', ic: 'spark', d: 'El mes con más vendido de los últimos 12.', f: m => { const x = [...m].sort((a, b) => b.vendido - a.vendido)[0]; return ['is-ok', x?.vendido ? esc(mesNombre(x.ym)) : '—', x?.vendido ? `${esc(usd(x.vendido))} · ${int(x.n)} ventas` : 'Sin ventas']; }},
  cobro: {t: 'Cobrado en el mes', ic: 'check', d: 'Lo cobrado de lo que tocaba cobrar en el mes.', f: m => { const a = m.at(-1); return ['', esc(usd(a.cobrado)), a.aCobrar ? `${Math.round(100 * a.cobrado / a.aCobrar)} % de ${esc(usd(a.aCobrar))}` : 'Nada por cobrar']; }},
};
const TD_DEFECTO = ['vendido', 'ventas', 'promedio', 'mejor'];
function tdVivoHtml() {
  const mes = mesNombre(VG.mes || PERIODO);
  const cabeza = head('Gestión comercial', 'Tendencias', `Cómo se mueven las ventas en los 12 meses hasta ${esc(mes)}.`, `<button class="btn" type="button" data-td-tarjetas>${icon('edit')}Editar Dashboard</button>`);
  if (!FA.datos) return cabeza + '<section class="panel"><p class="empty"><b>No se pudieron leer las ventas</b>Vuelve a intentarlo en un momento.</p></section>';
  const m = tdMeses(), max = Math.max(1, ...m.map(x => x.vendido));
  const barras = `<div class="td-barras" role="img" aria-label="Vendido por mes">${m.map(x => `<div class="td-b ${x.ym === m.at(-1).ym ? 'is-on' : ''}"><span class="td-v">${x.vendido ? esc(usd(x.vendido).replace(/,00$/, '')) : ''}</span><i style="height:${Math.max(2, Math.round(100 * x.vendido / max))}%"></i><small>${esc(mesNombre(x.ym).slice(0, 3))}</small></div>`).join('')}</div>`;
  const tabla = `<div class="tw"><table data-xt-vivo><thead><tr><th>Mes</th><th class="n">Ventas</th><th class="n">Recurrentes</th><th class="n">Vendido</th><th class="n">A cobrar</th><th class="n">Cobrado</th></tr></thead><tbody>${[...m].reverse().map(x => `<tr><td><b>${esc(mesNombre(x.ym))}</b></td><td class="n">${int(x.n)}</td><td class="n">${int(x.recurrentes)}</td><td class="n">${esc(usd(x.vendido))}</td><td class="n">${esc(usd(x.aCobrar))}</td><td class="n">${esc(usd(x.cobrado))}</td></tr>`).join('')}</tbody></table></div>`;
  return cabeza + vivoTarjetas('tendencias', TD_TARJETAS, TD_DEFECTO, [m], mes) + `<section class="panel pf-sec">${secH('trend', 'Vendido por mes', 'Primer cobro o valor de las ventas registradas de cada mes.')}${barras}</section><section class="panel pf-sec mt">${secH('receipt', 'Mes a mes', 'Ventas, lo que tocaba cobrar y lo cobrado.')}${tabla}</section>`;
}
/* ---------- 2.8.12 · Calidad de datos sin reporte: lo que conviene corregir en las ventas registradas ---------- */
function caRevisiones() {
  const items = FA.datos?.items || [], hoy = vgHoy(), hace30 = new Date(Date.now() - 30 * 864e5).toISOString().slice(0, 10), nom = v => v.cliente?.nombre || 'Sin nombre';
  const porDoc = new Map(); items.forEach(v => { const d = String(v.cliente?.documento || '').trim(); if (!d) return; if (!porDoc.has(d)) porDoc.set(d, new Set()); porDoc.get(d).add(norm(nom(v))); });
  const docsRaros = [...porDoc.entries()].filter(([, s]) => s.size > 1).map(([d]) => d);
  const productos = CATALOGO?.productos || [];
  return [
    {id: 'pend', g: 'alta', t: 'Oportunidades ganadas sin venta completada', d: 'No cuentan en ventas ni en cobros hasta completar su formulario.', l: (VG.datos?.pendientes || []).map(p => p.name)},
    {id: 'venc30', g: 'alta', t: 'Cobros vencidos hace más de 30 días', d: 'O se cobraron y falta marcarlos, o hay que gestionarlos.', l: items.filter(v => (v.plan || []).some(c => c.estado !== 'pagado' && String(c.fecha) < hace30)).map(nom)},
    {id: 'sinPlan', g: 'alta', t: 'Ventas sin plan de cobros', d: 'Sin plan no aparecen en Facturación.', l: items.filter(v => !(v.plan || []).length).map(nom)},
    {id: 'monto0', g: 'media', t: 'Ventas con monto en cero', d: 'Bajan el ticket promedio y lo vendido.', l: items.filter(v => !(Number(v.monto) > 0)).map(nom)},
    {id: 'sinVend', g: 'media', t: 'Ventas sin vendedor', d: 'No cuentan para nadie en Equipo.', l: items.filter(v => !String(v.vendedor || '').trim()).map(nom)},
    {id: 'docDup', g: 'media', t: 'Un mismo documento con nombres distintos', d: 'Puede ser un cliente cargado dos veces o un documento mal escrito.', l: docsRaros},
    {id: 'sinDoc', g: 'baja', t: 'Clientes sin documento', d: 'Sin documento no se detectan clientes repetidos.', l: items.filter(v => !String(v.cliente?.documento || '').trim()).map(nom)},
    {id: 'sinContacto', g: 'baja', t: 'Clientes sin correo ni teléfono', d: 'No se les puede avisar de un cobro.', l: items.filter(v => !v.cliente?.correo && !v.cliente?.telefono).map(nom)},
    {id: 'sinPrecio', g: 'baja', t: 'Productos activos sin precio', d: 'Al registrar una venta habrá que escribir el monto a mano.', l: productos.filter(x => x.activo !== false && !(Number(x.precio) > 0)).map(x => x.nombre)},
  ].map(r => ({...r, n: r.l.length})).sort((a, b) => (b.n > 0) - (a.n > 0) || ['alta', 'media', 'baja'].indexOf(a.g) - ['alta', 'media', 'baja'].indexOf(b.g));
}
/* 2.10.3 · Calidad de datos: sus tarjetas también se eligen («Editar Dashboard»), como en los demás módulos. */
const caCasos = (r, f) => r.filter(f).reduce((t, x) => t + x.n, 0);
const CA_TARJETAS = {
  enOrden: {t: 'Revisiones en orden', ic: 'check', d: 'Cuántas revisiones no encontraron nada que corregir.', f: (r, total) => { const mal = r.filter(x => x.n); return [mal.length ? '' : 'is-ok', `${int(r.length - mal.length)}<small> de ${int(r.length)}</small>`, `${int(total)} ventas revisadas`]; }},
  importantes: {t: 'Importantes por corregir', ic: 'warn', d: 'Casos que cambian las cifras: conviene corregirlos primero.', f: r => { const n = caCasos(r, x => x.g === 'alta'); return [n ? 'is-warn' : 'is-ok', int(n), n === 1 ? 'caso' : 'casos']; }},
  otros: {t: 'Otros por revisar', ic: 'info', d: 'Casos menores o que conviene revisar.', f: r => { const n = caCasos(r, x => x.g !== 'alta'); return ['', int(n), n === 1 ? 'caso' : 'casos']; }},
  total: {t: 'Casos en total', ic: 'shield', d: 'Todo lo que las revisiones encontraron.', f: r => { const n = caCasos(r, () => true); return [n ? '' : 'is-ok', int(n), n ? 'por revisar' : 'todo en orden']; }},
  revisadas: {t: 'Ventas revisadas', ic: 'receipt', d: 'Las ventas registradas que se revisaron.', f: (r, total) => ['', int(total), 'ventas registradas']},
};
/* 2.11.6 · Criterio único de atajos en las tarjetas de «Editar Dashboard»: la tarjeta cuyo dato vive en otro módulo lleva a él
   (la de su propio módulo no lleva a ningún lado). Mismos destinos que el Dashboard y «Resumen de hoy». */
(() => {
  const vt = {mod: 'ventas', ayuda: 'Abrir las ventas del mes'}, cb = {mod: 'facturacion', ayuda: 'Abrir los cobros del mes'},
    co = {mod: 'costos', ayuda: 'Abrir los costos del mes'};
  const poner = (cat, ids, ir) => ids.forEach(id => { if (cat[id]) cat[id].ir = ir; });
  poner(VG_TARJETAS, ['cantidad', 'vendido', 'ticket', 'mensual', 'recurrentes', 'unicas', 'noRecurrentes', 'ventaUnica', 'pagadas', 'clientes', 'vendedor', 'producto', 'porCompletar'], vt);
  poner(VG_TARJETAS, ['cobrado', 'porCobrar', 'vencido'], cb);
  poner(EQ_TARJETAS, ['vendedor', 'ventas', 'porCompletar'], vt);
  poner(EQ_TARJETAS, ['ganadasCuenta'], {mod: 'oportunidades', pestana: 'won', ayuda: 'Abrir las ventas ganadas'});
  poner(EQ_TARJETAS, ['sinLeer'], {mod: 'bandeja', filtro: 'unread', ayuda: 'Ver las conversaciones sin leer'});
  poner(EQ_TARJETAS, ['respuesta'], {mod: 'bandeja', ayuda: 'Abrir la bandeja'});
  poner(EQ_TARJETAS, ['leadsHoy'], {mod: 'contactos', since: 'hoy', ayuda: 'Ver los contactos de hoy'});
  poner(CO_TARJETAS, ['vendido'], vt);
  poner(TD_TARJETAS, ['vendido', 'ventas'], vt); poner(TD_TARJETAS, ['cobro'], cb);
})();
const tarjDestino = x => { const r = x?.ir; return r && MODS[r.mod] && r.mod !== R?.mod && moduleAllowed(r.mod) ? r : null; };
document.addEventListener('click', e => {
  const a = e.target.closest('a[data-tarj-ir]'); if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return;
  let r; try { r = JSON.parse(a.dataset.tarjIr); } catch { return; }
  if (!MODS[r?.mod]) return; e.preventDefault(); tarjIr(r);
});
const CA_DEFECTO = ['enOrden', 'importantes', 'otros'];
function caVivoHtml() {
  const cabeza = head('Gestión comercial', 'Calidad de datos', 'Lo que conviene corregir en las ventas registradas y el catálogo antes de cerrar números.', `<button class="btn" type="button" data-ca-tarjetas>${icon('edit')}Editar Dashboard</button>`);
  if (!FA.datos) return cabeza + '<section class="panel"><p class="empty"><b>No se pudieron leer las ventas</b>Vuelve a intentarlo en un momento.</p></section>';
  const r = caRevisiones(), mal = r.filter(x => x.n), total = (FA.datos.items || []).length;
  const G = {alta: ['Importante', 'sc-bad'], media: ['Conviene', 'sc-warn'], baja: ['Menor', 'sc-gray']};
  const resumen = vivoTarjetas('calidad', CA_TARJETAS, CA_DEFECTO, [r, total], 'el mes');
  const lista = `<ul class="ca-lista">${r.map(x => `<li class="${x.n ? '' : 'is-ok'}"><span class="ca-n">${x.n ? int(x.n) : icon('check')}</span><span class="ca-t"><b>${esc(x.t)}</b><small>${esc(x.d)}</small>${x.n ? `<small class="ca-ej">${esc([...new Set(x.l)].slice(0, 5).join(' · '))}${x.n > 5 ? ' …' : ''}</small>` : ''}</span>${x.n ? `<span class="sc ${G[x.g][1]}">${G[x.g][0]}</span>` : '<span class="sc sc-ok">En orden</span>'}</li>`).join('')}</ul>`;
  return cabeza + resumen + `<section class="panel pf-sec">${secH('shield', 'Revisiones', 'Se corrigen en Ventas (editar la venta) o en Productos y servicios.', `<a class="btn btn-sm" href="${href(MODS.ventas?.path || '/ventas')}">${icon('receipt')}Ir a Ventas</a>`)}${lista}</section>`;
}
/* ---------- 2.8.12 · Catálogo sin reporte: los productos y servicios con lo inscrito en cada uno ---------- */
function ctVivoHtml() {
  const cat = CATALOGO, ventas = FA.datos?.items || [];
  if (!cat) return '<section class="panel"><p class="empty"><b>No se pudo leer el catálogo</b>Vuelve a intentarlo en un momento.</p></section>';
  const prods = cat.productos || [], rubro = id => (cat.rubros || []).find(r => r.id === id)?.nombre || 'Sin rubro', hoy = vgHoy();
  if (!prods.length) return `<section class="panel"><p class="empty"><b>Todavía no hay productos</b>Créalos en la pestaña «Productos y servicios»; aquí verás cuántos clientes tiene cada uno.</p></section>`;
  const de = p => ventas.filter(v => v.productoId ? v.productoId === p.id : norm(v.producto) === norm(p.nombre));
  const activa = v => v.sinFin ? v.estado !== 'pagada' : (v.plan || []).some(c => c.estado !== 'pagado' && String(c.fecha) >= hoy.slice(0, 7));
  const filas = prods.map(p => { const l = de(p); return {p, l, act: l.filter(activa).length, mensual: l.filter(v => v.cobro === 'recurrente' && activa(v)).reduce((t, v) => t + (Number(v.monto) || 0) * (FREC_MES[v.frecuencia] || 1), 0)}; }).sort((a, b) => b.l.length - a.l.length);
  return `<section class="panel pf-sec">${secH('receipt', 'Catálogo con lo inscrito', 'Cada producto o servicio con sus ventas registradas: cuántas en total, cuántas siguen activas y lo que suman al mes.')}
    <div class="tw"><table data-xt-vivo><thead><tr><th>Producto o servicio</th><th>Rubro</th><th>Cobro</th><th class="n">Precio</th><th class="n">Ventas</th><th class="n">Activas</th><th class="n">Recurrente al mes</th></tr></thead><tbody>${filas.map(x => `<tr><td class="wrap"><b>${esc(x.p.nombre)}</b>${x.p.activo === false ? ' <span class="sc sc-gray">Pausado</span>' : ''}</td><td>${esc(rubro(x.p.rubroId))}</td><td><span class="sc ${COBRO_P[x.p.cobro]?.[1] || 'sc-gray'}">${esc(COBRO_P[x.p.cobro]?.[0] || '—')}</span></td><td class="n">${esc(precioTexto(x.p))}</td><td class="n">${int(x.l.length)}</td><td class="n">${int(x.act)}</td><td class="n">${x.mensual ? esc(usd(x.mensual)) : '—'}</td></tr>`).join('')}</tbody></table></div></section>`;
}
/* ---------- 2.9.7 · Gráficos de ventas también en Gestión Comercial (pedido del usuario) ----------
   Los mismos de «Ventas del mes y del año» del Tablero (mismos datos: vtCargar; mismo permiso: vtPuede).
   Cada persona elige cuáles ver con «Editar gráficos» (vista «gestiongraf»; la administración puede fijar la del equipo).
   Con reporte mensual, la cabecera del reporte ya trae la gráfica del mes: por defecto solo se agrega la tendencia del año. */
const GC_GRAFICOS = {
  graficaMes: {t: 'Ventas del mes', ic: 'trend', d: 'Gráfico: lo vendido en el mes frente al año anterior y a la meta.'},
  graficaAnio: {t: 'Tendencia del año', ic: 'pulse', d: 'Gráfico: el año mes a mes frente al anterior.'},
};
/* 2.41.0 · con reporte mensual la cabecera ya trae la gráfica del mes y la tendencia del año: por defecto no se repite ninguna (motor de redundancias). */
const gcGrafDefecto = () => (typeof TB !== 'undefined' && TB.estado === 'listo') ? [] : ['graficaMes', 'graficaAnio'];
function gcGraficosInyectar(root) {
  if (R?.view !== 'tc_resumen' || !vtPuede() || !root || root.querySelector('[data-gc-graf]')) return;
  const ancla = root.querySelector('[data-gc-graf-aqui]');
  const sec = document.createElement('div'); sec.dataset.gcGraf = '1'; sec.className = 'vt-sec gc-graf';
  if (ancla) ancla.replaceWith(sec); else { const cab = root.querySelector('.hx-top, .mod-h'); if (!cab?.parentElement) return; cab.parentElement.append(sec); }
  const pintar = () => {
    const sel = tarjElegidas('gestiongraf', GC_GRAFICOS, gcGrafDefecto());
    sec.innerHTML = `<div class="t-sec-row"><div><h2 class="t-sec">Gráficos de ventas</h2><p>Los mismos del Dashboard: del reporte mensual cuando lo trae; si no, de las ventas registradas.</p></div><div class="acts"><button class="btn btn-sm" type="button" data-gc-graf-ed>${icon('edit')}Editar gráficos</button></div></div>`
      + (sel.length ? `<div class="vt-cuerpo"><section class="panel"><span class="sk w80"></span><span class="sk w60"></span></section></div>` : `<p class="src gc-graf-vacio">${typeof TB !== 'undefined' && TB.estado === 'listo' ? 'El reporte de arriba ya trae la gráfica del mes y la tendencia del año. Con «Editar gráficos» puedes agregar más.' : 'No elegiste gráficos para esta vista.'}</p>`);
    sec.querySelector('[data-gc-graf-ed]').onclick = () => tarjEditar('gestiongraf', GC_GRAFICOS, gcGrafDefecto(), 'Gestión Comercial (gráficos)', pintar);
    if (!sel.length) return;
    vtCargar(typeof VG !== 'undefined' && VG.mes && TB.estado !== 'listo' ? VG.mes : PERIODO).then(d => { const c = sec.querySelector('.vt-cuerpo'); if (c && sec.isConnected) c.innerHTML = vtHtml(d, sel.map(id => id === 'graficaMes' ? 'mes' : 'anio')); })
      .catch(() => { const c = sec.querySelector('.vt-cuerpo'); if (c) c.innerHTML = '<section class="panel"><p class="empty"><b>No se pudieron leer las ventas</b>Vuelve a abrir Gestión Comercial en un momento.</p></section>'; });
  };
  tarjCargar('gestiongraf').then(pintar);
}
if (V.tc_resumen) { const m0 = V.tc_resumen.mounted; V.tc_resumen.mounted = function (root) { m0?.call(this, root); try { gcGraficosInyectar(root || document.getElementById('app')); } catch {} }; }

/* ---------- Columnas de una tabla del reporte ---------- */
/** base = [{titulo, tipo, pos}] (las columnas que trae el módulo, sin la de acciones). */
function teColumnas(base, guardadas) {
  const ids = [], vistos = {};
  base.forEach((b, i) => { let id = 'b:' + (teNorm(b.titulo).slice(0, 56) || 'c' + i); if (vistos[id]) id = id.slice(0, 56) + (vistos[id]++ + 1); else vistos[id] = 1; ids.push(id); });
  const fab = base.map((b, i) => ({id: ids[i], base: b.titulo, titulo: b.titulo, tipo: b.tipo || 'texto', opciones: null, visible: true, requerido: false, propia: false, pos: b.pos}));
  if (!Array.isArray(guardadas) || !guardadas.length) return fab;
  const out = [];
  for (const g of guardadas) {
    if (String(g.id).startsWith('cf_')) out.push({id: g.id, base: null, titulo: g.titulo, tipo: g.tipo || 'texto', opciones: g.opciones || null, visible: g.visible !== false, requerido: !!g.requerido, propia: true});
    else { const i = ids.indexOf(g.id); if (i >= 0) out.push({...fab[i], titulo: g.titulo || fab[i].titulo, tipo: g.tipo || fab[i].tipo, opciones: g.opciones || null, visible: g.visible !== false, requerido: !!g.requerido}); }
  }
  fab.forEach((c, i) => { if (out.some(x => x.id === c.id)) return; const prev = i ? out.findIndex(x => x.id === fab[i - 1].id) : -1; out.splice(prev + 1, 0, c); });
  return out;
}
const teSalida = cols => cols.map((c, i) => ({id: c.id, base: c.base, titulo: c.titulo.trim(), tipo: c.tipo, opciones: c.opciones, visible: c.visible, requerido: !!c.requerido, orden: i}));

/** Cambia el texto del encabezado sin tocar la flecha de orden ni los botones. */
function teRenombrar(th, viejo, nuevo) {
  if (!th || !nuevo || viejo === nuevo) return;
  const w = document.createTreeWalker(th, NodeFilter.SHOW_TEXT, {acceptNode: n => n.parentElement?.closest('.te-thm, .sr-only') ? NodeFilter.FILTER_REJECT : (n.nodeValue.trim() ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP)});
  const n = w.nextNode(); if (!n) { th.prepend(nuevo); return; }
  const i = n.nodeValue.toLowerCase().indexOf(viejo.toLowerCase());
  n.nodeValue = i >= 0 ? n.nodeValue.slice(0, i) + nuevo + n.nodeValue.slice(i + viejo.length) : nuevo;
  th.dataset.teTitulo = nuevo;
}

/* =====================================================================================
   TablaEd: lo que usa AgoraTabla (04h)
   ===================================================================================== */
const TablaEd = {
  /** ¿La tabla se mejora aunque tenga pocas filas? (para que «Agregar manual» exista con la tabla vacía). */
  siempre(t, mod) { return TE_MANUAL.includes(mod) && !!t.closest?.('#app'); },
  /**
   * Transforma la tabla antes de que AgoraTabla la lea. Devuelve el «editor» de esa tabla o null.
   * La primera vez que se abre un módulo pide los datos al servidor y, si hay algo que mostrar, repinta.
   */
  preparar(t, {modulo, nombre}) {
    if (!TE_COLS.includes(modulo) || t.closest('.modal, .scrim, form') || t.hasAttribute('data-xt-vivo')) return null; // 2.9.5: las tablas en vivo se calculan, no se editan
    const ths = tablaCabeceras(t); if (ths.length < 2) return null;
    const titulos = ths.map(teTituloTh);
    const reg = teRegistro(t, modulo);
    // 2.9.6: con la subcuenta conectada, contactos, oportunidades y tareas viven en la cuenta: su tabla no se edita ni se carga por Excel.
    if (reg && EN_VIVO.includes(reg) && conectada()) return null;
    if (reg) return TablaEd.prepararRegistro(t, {modulo, nombre, reg, ths, titulos});
    const base = titulos.map((titulo, pos) => ({titulo, pos})).filter(b => !teEsAccion(b.titulo));
    if (!base.length) return null;
    const clave = modulo + '.' + teHash(base.map(b => teNorm(b.titulo)).join('|'));
    const k = teLlave(modulo), est = TE.cache[k];
    if (!est) { teCargar(modulo).then(d => { if ((d.tablas[clave] || d.filas[clave]?.length || d.valores[clave]) && document.body.contains(t)) teRefrescar(); }); }
    const datos = est || {tablas: {}, filas: {}, valores: {}};
    const filasBase = tablaFilas(t);
    // Tipo de cada columna del módulo, según sus datos (para validar lo que se agrega a mano).
    base.forEach(b => {
      const vals = filasBase.map(r => tablaTexto(r.cells[b.pos])).filter(Boolean).slice(0, 30);
      const num = v => tablaNumero(String(v).replace(/US\$|Bs\.?S?|USD|VES|EUR|€|\$|%/gi, '').trim());
      b.tipo = !vals.length ? 'texto' : vals.filter(v => tablaFecha(v) != null).length >= vals.length * .8 ? 'fecha' : vals.filter(v => num(v) != null).length >= vals.length * .8 ? 'numero' : 'texto';
    });
    const cols = teColumnas(base, datos.tablas[clave]?.columnas);
    const manuales = datos.filas[clave] || [], valores = datos.valores[clave] || {};
    const acciones = titulos.map((x, i) => teEsAccion(x) ? i : -1).filter(i => i >= 0);
    const propias = cols.filter(c => c.propia);
    const firmas = new Map();
    // 1. Filas del reporte: firma (para los valores de columnas propias) y celdas nuevas.
    for (const r of filasBase) {
      const f = teHash(base.map(b => tablaTexto(r.cells[b.pos])).join('|'));
      firmas.set(r, f); r.dataset.teFirma = f;
    }
    // 2. Filas agregadas a mano (con los mismos lugares que las del reporte).
    const body = t.tBodies[0] || t.createTBody();
    body.querySelectorAll('tr').forEach(r => { if (r.querySelector('td.empty') && manuales.length) r.remove(); });
    for (const m of manuales) {
      const tr = document.createElement('tr'); tr.className = 'te-manual'; tr.dataset.teFila = m.id; tr.tabIndex = 0; tr.title = 'Agregada a mano · toca para editarla';
      titulos.forEach((x, i) => { const td = document.createElement('td'); const c = cols.find(y => y.pos === i); if (c) { td.textContent = teFmt(c, m.datos?.[c.id]); if (c.tipo === 'numero') td.className = 'n'; } tr.append(td); });
      body.append(tr);
    }
    // 3. Orden final: columnas en el orden guardado, columnas propias en su lugar y acciones al final.
    const reordenar = (tr, celda) => {
      const cells = [...tr.cells]; if (cells.length !== titulos.length) return;
      const frag = cols.map(c => c.propia ? celda(c) : cells[c.pos]); acciones.forEach(i => frag.push(cells[i]));
      tr.append(...frag.filter(Boolean));
    };
    const trh = t.tHead.rows[t.tHead.rows.length - 1];
    reordenar(trh, c => { const th = document.createElement('th'); th.textContent = c.titulo; th.dataset.teCol = c.id; if (c.tipo === 'numero') th.className = 'n'; return th; });
    for (const r of [...body.rows]) {
      if (r.cells.length === 1 && r.cells[0].colSpan > 1) { r.cells[0].colSpan = titulos.length + propias.length; continue; }
      const man = manuales.find(m => m.id === r.dataset.teFila), f = firmas.get(r);
      reordenar(r, c => { const td = document.createElement('td'); const v = man ? man.datos?.[c.id] : valores[f]?.[c.id]; td.textContent = teFmt(c, v); td.className = 'te-cf' + (c.tipo === 'numero' ? ' n' : ''); if (!man) { td.dataset.teCelda = c.id; td.title = 'Toca para escribir'; } return td; });
    }
    // 4. Nombres nuevos y marca «A mano».
    cols.forEach(c => { if (!c.propia && c.titulo !== c.base) teRenombrar(ths[c.pos], c.base, c.titulo); if (!c.propia) ths[c.pos].dataset.teCol = c.id; });
    body.querySelectorAll('tr.te-manual').forEach(tr => { const td = tr.cells[0]; if (td) td.insertAdjacentHTML('afterbegin', '<span class="te-chip" aria-hidden="true">A mano</span>'); });
    return TablaEd.editor({t, modulo, nombre, clave, cols, manuales, valores, base, tipo: 'tabla'});
  },

  /** Tablas de registros: las columnas son los campos del módulo (Migración de datos). */
  prepararRegistro(t, {modulo, nombre, reg, ths, titulos}) {
    const info = typeof CAMPOS_CACHE !== 'undefined' ? CAMPOS_CACHE[reg] : null;
    if (!info) { if (typeof camposDe === 'function') camposDe(reg).then(cs => { if (cs.some(c => c.tituloBase && c.titulo !== c.tituloBase || !c.visible) && document.body.contains(t)) teRefrescar(); }).catch(() => {}); }
    const campos = info?.campos || [];
    const deTh = {};
    titulos.forEach((x, i) => { const n = teNorm(x); const c = campos.find(c => teNorm(c.tituloBase || '') === n || teNorm(c.titulo) === n); if (c) deTh[i] = c; });
    Object.entries(deTh).forEach(([i, c]) => { if (c.titulo !== titulos[i]) teRenombrar(ths[i], titulos[i], c.titulo); ths[i].dataset.teCol = c.clave; });
    const cols = campos.map(c => ({id: c.clave, base: c.tituloBase, titulo: c.titulo, tipo: c.tipo, opciones: c.opciones, visible: c.visible, requerido: c.requerido, propia: !!c.personalizado, bloqueado: !!c.bloqueado}));
    return TablaEd.editor({t, modulo, nombre, clave: 'campos.' + reg, cols, reg, deTh, tipo: 'campos'});
  },

  /** El objeto que usa la barra de la tabla. */
  editor(ctx) {
    const ed = {
      ...ctx,
      ocultas() {
        if (ctx.tipo === 'campos') return Object.entries(ctx.deTh || {}).filter(([, c]) => !c.visible).map(([i]) => teTituloTh(tablaCabeceras(ctx.t)[i]));
        return ctx.cols.filter(c => !c.visible).map(c => c.titulo);
      },
      puedeEditar: () => teAdmin(),
      manual: () => TE_MANUAL.includes(ctx.modulo) && tePuedeEscribir() && puedeMod(ctx.modulo, 'crear'),
      /** Columna (de la lista) que corresponde a una columna de la tabla, por su id. */
      colDeTh(th) { const id = th?.dataset?.teCol; return id ? ctx.cols.find(c => c.id === id) : null; },
    };
    return ed;
  },
};
window.TablaEd = TablaEd;

/* =====================================================================================
   Guardar columnas (las dos fuentes)
   ===================================================================================== */
async function teGuardarCols(ed, cols) {
  if (ed.tipo === 'campos') {
    const d = await agoraApi('workspace/campos', {method: 'PUT', body: {modulo: ed.reg, campos: cols.map((c, i) => ({clave: c.id, titulo: c.titulo.trim(), tipo: c.tipo, opciones: c.opciones, orden: i, visible: c.visible, requerido: !!c.requerido, personalizado: !!c.propia}))}});
    if (typeof CAMPOS_CACHE !== 'undefined') CAMPOS_CACHE[ed.reg] = d;
    if (typeof MIG !== 'undefined') { MIG.info[ed.reg] = d; if (MIG.edit?.mod === ed.reg) MIG.edit = null; }
    return;
  }
  const d = await agoraApi('workspace/tablas', {method: 'PUT', body: {clave: ed.clave, modulo: ed.modulo, columnas: teSalida(cols)}});
  const est = TE.cache[teLlave(ed.modulo)]; if (est) est.tablas[ed.clave] = d.tabla;
}
async function teRestaurarCols(ed) {
  if (ed.tipo === 'campos') {
    const d = await agoraApi('workspace/campos', {method: 'PUT', body: {modulo: ed.reg, restaurar: true}});
    if (typeof CAMPOS_CACHE !== 'undefined') CAMPOS_CACHE[ed.reg] = d;
    if (typeof MIG !== 'undefined') { MIG.info[ed.reg] = d; MIG.edit = null; }
    return;
  }
  await agoraApi('workspace/tablas', {method: 'PUT', body: {clave: ed.clave, modulo: ed.modulo, restaurar: true}});
  const est = TE.cache[teLlave(ed.modulo)]; if (est) delete est.tablas[ed.clave];
}
function teNuevaClave(cols, titulo) { const base = 'cf_' + (teNorm(titulo).slice(0, 28) || 'columna'); let k = base, n = 2; while (cols.some(c => c.id === k)) k = base + '_' + n++; return k; }
function teNombreLibre(cols, titulo, menos) { return !cols.some(c => c !== menos && teNorm(c.titulo) === teNorm(titulo)); }

/* =====================================================================================
   Editor de columnas (modal): nombre, orden, mostrar u ocultar, agregar y quitar columnas
   ===================================================================================== */
/** Las tablas de registros cargan sus campos la primera vez que se abre el editor o el menú. */
async function teAsegurar(ed) {
  if (ed.tipo !== 'campos' || typeof camposDe !== 'function') return ed;
  const cs = await camposDe(ed.reg);
  ed.cols = cs.map(c => ({id: c.clave, base: c.tituloBase, titulo: c.titulo, tipo: c.tipo, opciones: c.opciones, visible: c.visible, requerido: c.requerido, propia: !!c.personalizado, bloqueado: !!c.bloqueado}));
  return ed;
}
async function teEditorColumnas(ed, {agregarEn = null, foco = null} = {}) {
  try { await teAsegurar(ed); } catch (x) { toast(x.message); return; }
  const cols = ed.cols.map(c => ({...c, opciones: c.opciones ? [...c.opciones] : null}));
  const titulo = ed.tipo === 'campos' ? `Columnas de ${esc(MODS[ed.modulo]?.name || '')}` : `Columnas de la tabla${ed.nombre ? ' «' + esc(ed.nombre) + '»' : ''}`;
  const ayuda = ed.tipo === 'campos'
    ? 'Son los campos del módulo: mandan en la tabla, el formulario «Agregar manual», la plantilla de Excel y la carga masiva.'
    : 'Lo que cambies aquí se usa en la tabla, en el Excel que descargas, en la plantilla para la carga masiva y en el formulario «Agregar manual».';
  let sucio = false;
  const s = openModal(modalHead(titulo, ayuda) + `<div class="te-ed">
      <ol class="te-cols" aria-label="Columnas"></ol>
      <form class="te-add bx" novalidate>
        <p class="te-add-h">${icon('plus')}Agregar columna</p>
        <div class="te-add-g">
          <label class="fld">Nombre<input name="titulo" maxlength="60" placeholder="Ej: Sede, Cédula, Observación"></label>
          <label class="fld">Tipo de dato<select name="tipo">${Object.entries(TE_TIPOS).map(([k, x]) => `<option value="${k}">${x}</option>`).join('')}</select></label>
          <label class="fld te-opc" hidden>Opciones<input name="opciones" placeholder="Separadas por coma: Caracas, Valencia"></label>
          <button type="submit" class="btn btn-tint">${icon('plus')}Agregar</button>
        </div>
        <p class="fld-err" role="alert"></p>
      </form>
      <p class="fld-err te-err" role="alert"></p>
      <div class="bx-foot"><button type="button" class="btn" data-te-rest>${icon('sync')}Restaurar</button><div class="acts"><button class="btn" type="button" data-close>Cancelar</button><button class="btn btn-cta" type="button" data-te-ok>Guardar columnas</button></div></div>
    </div>`, {wide: true});
  const lista = s.querySelector('.te-cols'), err = s.querySelector('.te-err'), add = s.querySelector('.te-add');
  const pintar = (enfocar) => {
    lista.innerHTML = cols.map((c, i) => `<li class="te-col ${c.visible ? '' : 'is-off'}" data-i="${i}" draggable="true">
      <span class="mg-asa" aria-hidden="true" title="Arrastra para ordenar">⋮⋮</span><span class="mg-n">${i + 1}</span>
      <label class="te-tit"><span class="sr-only">Nombre de la columna ${i + 1}</span><input value="${esc(c.titulo)}" maxlength="60" data-te-t="${i}">${c.base && c.base !== c.titulo ? `<small>Antes: ${esc(c.base)}</small>` : c.propia ? '<small>Columna propia</small>' : ''}</label>
      <span class="sc ${c.propia ? 'sc-info' : 'sc-gray'}" title="${esc(c.opciones ? 'Opciones: ' + c.opciones.join(', ') : '')}">${esc(TE_TIPOS[c.tipo] || 'Texto')}</span>
      <label class="mg-sw" title="${c.bloqueado ? 'Esta columna siempre se muestra' : 'Mostrar u ocultar'}"><input type="checkbox" data-te-v="${i}" ${c.visible ? 'checked' : ''} ${c.bloqueado ? 'disabled' : ''}><span>Visible</span></label>
      <label class="mg-sw" title="${c.bloqueado ? 'Ágora la necesita siempre' : 'El formulario y la carga avisan si viene vacía'}"><input type="checkbox" data-te-r="${i}" ${c.requerido ? 'checked' : ''} ${c.bloqueado ? 'disabled' : ''}><span>Obligatoria</span></label>
      <span class="mg-flechas"><button type="button" class="icon-btn" data-te-up="${i}" aria-label="Subir ${esc(c.titulo)}" ${i ? '' : 'disabled'}>${icon('chev')}</button><button type="button" class="icon-btn" data-te-down="${i}" aria-label="Bajar ${esc(c.titulo)}" ${i < cols.length - 1 ? '' : 'disabled'}>${icon('chev')}</button>${c.propia ? `<button type="button" class="icon-btn te-del" data-te-del="${i}" aria-label="Quitar ${esc(c.titulo)}" title="Quitar columna">${icon('trash')}</button>` : ''}</span>
    </li>`).join('');
    if (enfocar != null) lista.querySelector(`[data-i="${enfocar}"] input[data-te-t]`)?.focus();
  };
  const mover = (i, j) => { if (j < 0 || j >= cols.length) return; const [c] = cols.splice(i, 1); cols.splice(j, 0, c); sucio = true; pintar(); lista.querySelector(`[data-i="${j}"] .mg-flechas button:not([disabled])`)?.focus(); };
  lista.addEventListener('input', e => { const i = e.target.dataset.teT; if (i != null) { cols[+i].titulo = e.target.value; sucio = true; } });
  lista.addEventListener('change', e => {
    const v = e.target.dataset.teV, r = e.target.dataset.teR;
    if (v != null) { cols[+v].visible = e.target.checked; e.target.closest('.te-col').classList.toggle('is-off', !e.target.checked); sucio = true; }
    if (r != null) { cols[+r].requerido = e.target.checked; sucio = true; }
  });
  lista.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.teUp) mover(+b.dataset.teUp, +b.dataset.teUp - 1);
    else if (b.dataset.teDown) mover(+b.dataset.teDown, +b.dataset.teDown + 1);
    else if (b.dataset.teDel) { const i = +b.dataset.teDel; const c = cols[i]; cols.splice(i, 1); sucio = true; pintar(); toast(`Se quitará «${c.titulo}» al guardar. Sus datos guardados no se borran.`); }
  });
  let desde = null;
  lista.addEventListener('dragstart', e => { const li = e.target.closest('.te-col'); if (!li) return; desde = +li.dataset.i; li.classList.add('is-drag'); try { e.dataTransfer.setData('text/plain', String(desde)); } catch { /* navegador sin datos */ } });
  lista.addEventListener('dragover', e => { const li = e.target.closest('.te-col'); if (li) { e.preventDefault(); li.classList.add('is-over'); } });
  lista.addEventListener('dragleave', e => e.target.closest('.te-col')?.classList.remove('is-over'));
  lista.addEventListener('drop', e => { const li = e.target.closest('.te-col'); if (!li) return; e.preventDefault(); const a = +li.dataset.i; if (desde != null && desde !== a) mover(desde, a); desde = null; });
  lista.addEventListener('dragend', () => lista.querySelectorAll('.is-drag, .is-over').forEach(x => x.classList.remove('is-drag', 'is-over')));
  const sync = () => { add.querySelector('.te-opc').hidden = add.tipo.value !== 'lista'; }; add.tipo.onchange = sync; sync();
  add.onsubmit = e => {
    e.preventDefault(); const ea = add.querySelector('.fld-err'); ea.textContent = '';
    const t = add.titulo.value.trim().replace(/\s+/g, ' ');
    if (!t) { ea.textContent = 'Escribe el nombre de la columna.'; add.titulo.focus(); return; }
    if (!teNombreLibre(cols, t)) { ea.textContent = 'Ya hay una columna con ese nombre.'; return; }
    const o = add.tipo.value === 'lista' ? [...new Set(add.opciones.value.split(',').map(x => x.trim()).filter(Boolean))] : null;
    if (o && !o.length) { ea.textContent = 'Escribe al menos una opción.'; return; }
    if (cols.filter(c => c.propia).length >= 40) { ea.textContent = 'Hasta 40 columnas propias por tabla.'; return; }
    const c = {id: teNuevaClave(cols, t), base: null, titulo: t, tipo: add.tipo.value, opciones: o, visible: true, requerido: false, propia: true};
    const en = agregarEn != null ? Math.min(cols.length, agregarEn + 1) : cols.length; cols.splice(en, 0, c); agregarEn = null;
    sucio = true; add.reset(); sync(); pintar(en); toast(`Columna «${t}» lista. Pulsa «Guardar columnas».`);
  };
  s.querySelector('[data-te-ok]').onclick = async e => {
    err.textContent = '';
    if (cols.some(c => !c.titulo.trim())) { err.textContent = 'Cada columna necesita un nombre.'; return; }
    for (const c of cols) if (!teNombreLibre(cols, c.titulo.trim(), c)) { err.textContent = `Dos columnas se llaman «${c.titulo.trim()}». Usa nombres distintos.`; return; }
    if (!cols.some(c => c.visible)) { err.textContent = 'Deja al menos una columna visible.'; return; }
    const b = e.currentTarget; busy(b, true, 'Guardando…');
    try { await teGuardarCols(ed, cols); closeModal(); toast('Columnas guardadas. El Excel y el formulario ya las usan.'); teRefrescar(); }
    catch (x) { busy(b, false); err.textContent = x.message; }
  };
  s.querySelector('[data-te-rest]').onclick = () => {
    confirmModal('Restaurar columnas', 'Las columnas vuelven a sus nombres y orden de fábrica, y se quitan las columnas propias. Los datos guardados no se borran.', 'Restaurar', async () => { await teRestaurarCols(ed); toast('Columnas restauradas.'); teRefrescar(); }, true);
  };
  pintar(foco);
  if (agregarEn != null) add.titulo.focus();
  void sucio;
}

/* =====================================================================================
   Excel de una tabla del reporte: plantilla con sus columnas y carga masiva
   ===================================================================================== */
function teArchivo(ed, que) { return `${teNorm(MODS[ed.modulo]?.name || ed.modulo)}-${teNorm(ed.nombre || 'tabla').slice(0, 30)}-${que}-${new Date().toISOString().slice(0, 10)}`; }
function tePlantilla(ed) {
  if (ed.tipo === 'campos') return camposDe(ed.reg).then(() => migDescargarPlantilla(ed.reg));
  const cols = ed.cols.filter(c => c.visible);
  const inst = {nombre: 'Instrucciones', filtro: false, columnas: [{clave: 't', titulo: 'Columna'}, {clave: 'tipo', titulo: 'Tipo de dato'}, {clave: 'req', titulo: 'Obligatoria'}, {clave: 'opc', titulo: 'Opciones válidas'}],
    filas: cols.map(c => ({t: c.titulo, tipo: TE_TIPOS[c.tipo] || 'Texto', req: c.requerido ? 'Sí' : 'No', opc: (c.opciones || []).join(', ')}))};
  inst.filas.push({}, {t: `Llena la hoja «${ed.nombre || 'Datos'}» desde la fila 2 y no cambies los nombres de la fila 1. Si cambias las columnas en Ágora, descarga la plantilla otra vez.`});
  const n = AgoraExcel.descargar(teArchivo(ed, 'plantilla'), [{nombre: ed.nombre || 'Datos', columnas: cols.map(c => ({clave: c.id, titulo: c.titulo, tipo: c.tipo})), filas: []}, inst]);
  toast(`Plantilla lista: ${n}`);
  return Promise.resolve();
}
function teCargarExcel(ed) {
  if (ed.tipo === 'campos') { migracionIr(ed.reg, 'cargar'); return; }
  const inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.xlsx,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv'; inp.hidden = true;
  document.body.append(inp);
  inp.onchange = async () => {
    const file = inp.files?.[0]; inp.remove(); if (!file) return;
    if (file.size > 25 * 1024 * 1024) { toast('El archivo pasa de 25 MB.'); return; }
    let hojas; try { hojas = await AgoraExcel.leer(file); } catch (x) { toast(x.message); return; }
    const hoja = hojas.find(h => h.nombre !== 'Instrucciones' && h.filas?.length) || hojas[0];
    if (!hoja?.filas?.length) { toast('El archivo no tiene filas.'); return; }
    const cab = hoja.filas[0].map(x => String(x ?? '').trim());
    const mapa = cab.map(x => { const n = teNorm(x); return n ? ed.cols.find(c => teNorm(c.titulo) === n || (c.base && teNorm(c.base) === n)) || null : null; });
    const reconocidas = mapa.filter(Boolean);
    if (!reconocidas.length) { toast('Ninguna columna del archivo coincide con las de la tabla. Descarga la plantilla y úsala.'); return; }
    const filas = [], errores = [];
    hoja.filas.slice(1).forEach((r, i) => {
      if (!r || r.every(x => x == null || String(x).trim() === '')) return;
      const datos = {}; let mal = false;
      mapa.forEach((c, j) => { if (!c) return; const [v, e] = teCelda({...c, requerido: false}, r[j]); if (e) { errores.push({fila: i + 2, campo: c.titulo, mensaje: e}); mal = true; } else if (v != null && v !== '') datos[c.id] = v; });
      ed.cols.filter(c => c.requerido && c.visible).forEach(c => { if (datos[c.id] == null) { errores.push({fila: i + 2, campo: c.titulo, mensaje: 'Es obligatorio.'}); mal = true; } });
      if (!mal && Object.keys(datos).length) filas.push({n: i + 2, datos});
    });
    const ignoradas = cab.filter((x, j) => x && !mapa[j]);
    const s = openModal(modalHead('Cargar desde Excel', esc(file.name)) + `<div class="te-carga">
        <div class="grid g3"><div class="micro"><h3>Filas listas</h3><p class="t-metric" style="margin:0">${int(filas.length)}</p></div><div class="micro"><h3>Con errores</h3><p class="t-metric" style="margin:0">${int(new Set(errores.map(x => x.fila)).size)}</p></div><div class="micro"><h3>Columnas reconocidas</h3><p class="t-metric" style="margin:0">${int(reconocidas.length)} de ${int(ed.cols.filter(c => c.visible).length)}</p></div></div>
        ${ignoradas.length ? `<p class="src">No se usan estas columnas del archivo: ${esc(ignoradas.join(', '))}.</p>` : ''}
        ${errores.length ? `<div class="te-errs"><p class="te-add-h">${icon('warn')}Lo que hay que corregir</p><ul>${errores.slice(0, 30).map(x => `<li>Fila ${x.fila} · ${esc(x.campo)}: ${esc(x.mensaje)}</li>`).join('')}${errores.length > 30 ? `<li>… y ${int(errores.length - 30)} más</li>` : ''}</ul></div>` : '<p class="src">Todo se ve bien.</p>'}
        <p class="fld-err" role="alert"></p>
        <div class="bx-foot"><p class="bx-help">Las filas se agregan a la tabla${tePeriodo(ed.modulo) ? ' del mes elegido arriba' : ''} con la marca «A mano». Las filas con error no se cargan.</p><div class="acts"><button class="btn" type="button" data-close>Cancelar</button><button class="btn btn-cta" type="button" data-te-cargar ${filas.length ? '' : 'disabled'}>Cargar ${int(filas.length)} ${filas.length === 1 ? 'fila' : 'filas'}</button></div></div>
      </div>`, {wide: true});
    s.querySelector('[data-te-cargar]').onclick = async e => {
      const b = e.currentTarget; busy(b, true, 'Cargando…'); let creados = 0; const fallas = [];
      try {
        for (let i = 0; i < filas.length; i += TE_LOTE) {
          const lote = filas.slice(i, i + TE_LOTE);
          const r = await agoraApi('workspace/tablas/importar', {method: 'POST', body: {clave: ed.clave, modulo: ed.modulo, periodo: tePeriodo(ed.modulo), desde: lote[0].n, filas: lote.map(x => x.datos)}});
          creados += r.creados || 0; fallas.push(...(r.errores || []));
          b.innerHTML = `<span class="spin" aria-hidden="true"></span>${int(Math.min(filas.length, i + TE_LOTE))} de ${int(filas.length)}…`;
        }
        closeModal(); await teCargar(ed.modulo, true); teRefrescar();
        toast(`Se cargaron ${int(creados)} ${creados === 1 ? 'fila' : 'filas'}${fallas.length ? ` · ${int(fallas.length)} con error` : ''}.`);
      } catch (x) { busy(b, false); s.querySelector('.fld-err').textContent = x.message; }
    };
  };
  inp.click();
}

/** Menú del botón Excel de la barra de la tabla. */
function teMenuExcel(ed, b, descargarVista) {
  const admin = ed.puedeEditar();
  const p = openPop(b, `<p class="xt-pop-h">Excel de esta tabla</p>
      <button type="button" class="mg-op" data-op="vista">${icon('download')}<span><b>Descargar lo que ves</b><small>Con tus columnas y filtros</small></span></button>
      ${admin ? `<button type="button" class="mg-op" data-op="plantilla">${icon('invoice')}<span><b>Descargar plantilla</b><small>Vacía, con las columnas actuales</small></span></button>
      <button type="button" class="mg-op" data-op="cargar">${icon('upload')}<span><b>Cargar desde Excel</b><small>Carga masiva con revisión</small></span></button>` : ''}`, 'xt-pop mg-hpop', {align: 'right'});
  if (!p) return;
  p.onclick = async e => {
    const op = e.target.closest('[data-op]')?.dataset.op; if (!op) return; closePop();
    try { if (op === 'vista') descargarVista(); else if (op === 'plantilla') await tePlantilla(ed); else teCargarExcel(ed); } catch (x) { toast(x.message); }
  };
}

/** Columnas de TB.api.filas (tablas que ordena el reporte) con los nombres, el orden y las filas manuales de la tabla. */
function teMapearExterno(ed, ext) {
  if (ed.tipo !== 'tabla') { const ocultas = new Set(ed.ocultas()); return {...ext, columnas: ext.columnas.map(c => { const k = Object.values(ed.deTh || {}).find(x => teNorm(x.tituloBase || '') === teNorm(c.titulo)); return k ? {...c, titulo: k.titulo} : c; }).filter(c => !ocultas.has(c.titulo))}; }
  const porNorm = {}; ext.columnas.forEach(c => { porNorm[teNorm(c.titulo)] = c; });
  const cols = ed.cols.filter(c => c.visible).map(c => { const e = c.base ? porNorm[teNorm(c.base)] : null; return {clave: e ? e.clave : c.id, titulo: c.titulo, tipo: e?.tipo || c.tipo, id: c.id}; });
  const filas = ext.filas.concat((ed.manuales || []).map(m => Object.fromEntries(cols.map(c => [c.clave, m.datos?.[c.id] ?? '']))));
  return {...ext, columnas: cols, filas};
}

/* =====================================================================================
   2.7.0 · Redes sociales (Social Planner de la cuenta conectada)
   Solo lectura: redes conectadas, cifras de los últimos 7 días (en total y por red) y publicaciones por red
   (también las nativas de Meta Business Suite que la cuenta sincroniza). No se publica ni se borra desde Ágora. Es de toda la empresa: lo ven administración y supervisión.
   ===================================================================================== */
const REDES = {resumen: null, error: '', tipo: 'published', red: '', items: null, pagina: 0, vistaPagina: 0, hayMas: false, total: null, errorLista: '', cargandoMas: false};
const REDES_ESTADO = {scheduled: ['Programada', 'sc-info'], published: ['Publicada', 'sc-ok'], failed: ['Con error', 'sc-bad'], draft: ['Borrador', 'sc-gray'], in_progress: ['Publicándose', 'sc-info'], in_review: ['En revisión', 'sc-warn'], deleted: ['Borrada', 'sc-gray'], notification_sent: ['Aviso enviado', 'sc-gray']};
const REDES_TABS = [['published', 'Publicadas'], ['scheduled', 'Programadas'], ['failed', 'Con error'], ['draft', 'Borradores'], ['all', 'Todas']];
async function redesCargarLista(mas = false) {
  const pag = mas ? REDES.pagina + 1 : 0;
  if (!mas) REDES.vistaPagina = 0;
  try {
    const d = await agoraApi(`workspace/redes/publicaciones?tipo=${encodeURIComponent(REDES.tipo)}&red=${encodeURIComponent(REDES.red)}&pagina=${pag}`);
    REDES.items = mas ? [...(REDES.items || []), ...d.items] : d.items; REDES.pagina = pag; REDES.hayMas = !!d.hayMas; REDES.total = d.total; REDES.diag = d.diagnostico || null; REDES.cuentaVacia = !!d.cuentaVacia; REDES.errorLista = '';
  } catch (x) { if (!mas) REDES.items = []; REDES.errorLista = x.message; }
}
const redesFecha = iso => { const d = new Date(iso); return isNaN(d) ? '' : d.toLocaleString('es-VE', {weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit'}); };

MODS.redes = {g: 'gestion', view: 'redes', name: 'Redes y anuncios', icon: 'send', path: '/redes', c: 'var(--mod-azul)',
  desc: 'Cifras y publicaciones de las redes de la empresa, y sus campañas de Meta.', ok: () => agoraReady() && conectada() && puede('datos.consultar') && !ESPACIO?.permisos?.soloAsignado};
const redesCambio = v => v == null || !isFinite(v) || v === 0 ? '' : `<span class="delta ${v > 0 ? 'up' : 'down'}">${v > 0 ? '↑' : '↓'} ${NI.format(Math.abs(Math.round(v)))} %</span>`;
V.redes = {
  need: async () => {
    REDES.error = '';
    await Promise.all([agoraApi('workspace/redes').then(r => { REDES.resumen = r; }, x => { REDES.resumen = null; REDES.error = x.message; }), campanasCargar()]);
    if (REDES.resumen) await redesCargarLista();
  },
  render() {
    const r = REDES.resumen;
    const cabeza = head('Gestión y resultados', 'Redes y anuncios', 'Las campañas de Meta, y las cifras y publicaciones de las redes de la empresa.');
    if (REDES.error) return cabeza + campanasHtml() + `<section class="panel mt"><p class="redes-aviso">${icon('warn')}<span>${esc(REDES.error)}</span></p><div class="form-ft" style="justify-content:flex-start">${!conectada() ? (moduleAllowed('conexiones') ? `<a class="btn btn-tint" href="${href('/ajustes')}">${icon('gear')}Conectar en Ajustes</a>` : '') : `<button class="btn" type="button" data-redes-reintentar>${icon('refresh')}Reintentar</button>`}</div></section>`;
    if (!r) return loading('Redes y anuncios');
    const cuentas = r.cuentas || [];
    const chips = cuentas.length ? cuentas.map(c => `<li class="redes-cuenta${c.vencida ? ' is-vencida' : ''}"><span class="redes-red redes-${esc(c.plataforma)}">${esc(c.red)}</span><b>${esc(c.nombre)}</b>${c.vencida ? '<small>La conexión venció: hay que volver a conectarla en la cuenta</small>' : ''}</li>`).join('')
      : '<li class="redes-cuenta is-vacia">Todavía no hay redes conectadas en la cuenta de esta subcuenta.</li>';
    const c = r.cifras;
    const tile = (t, v, cambio) => `<div class="redes-cifra"><span class="redes-cifra-l">${t}</span><strong class="redes-cifra-v">${v == null ? '—' : NI.format(v)}</strong><span class="redes-cifra-d">${cambio != null ? (redesCambio(cambio) ? redesCambio(cambio) + ' frente al periodo anterior' : 'Igual que el periodo anterior') : ''}</span></div>`;
    const porRed = (c?.porRed || []).filter(x => x.impresiones != null || x.seguidores != null || x.meGusta != null);
    const tablaRed = porRed.length > 1 ? `<ul class="redes-porred" aria-label="Por red">${porRed.map(x => `<li><b>${esc(x.red)}</b><span>${x.impresiones == null ? '—' : NI.format(x.impresiones)} <small>impresiones</small></span><span>${x.meGusta == null ? '—' : NI.format(x.meGusta)} <small>me gusta</small></span><span>${x.seguidores == null ? '—' : NI.format(x.seguidores)} <small>seguidores</small></span></li>`).join('')}</ul>` : '';
    const cifras = c ? `<div class="redes-cifras">${tile('Publicaciones', c.publicaciones, c.cambio?.publicaciones)}${tile('Impresiones', c.impresiones, c.cambio?.impresiones)}${tile('Alcance', c.alcance, c.cambio?.alcance)}${tile('Me gusta', c.meGusta)}${tile('Comentarios', c.comentarios)}${tile('Seguidores', c.seguidores)}</div>${tablaRed}`
      : `<p class="redes-nota">${esc(r.avisoCifras || (cuentas.length ? 'La cuenta todavía no da cifras de estas redes.' : 'Las cifras aparecen cuando haya redes conectadas.'))}</p>`;
    const redesDisp = [...new Map((cuentas || []).map(x => [x.plataforma, x.red])).entries()];
    const filtroRed = redesDisp.length > 1 ? `<label class="fld redes-filtro">Red<select data-redes-red><option value="">Todas las redes</option>${redesDisp.map(([id, n]) => `<option value="${esc(id)}" ${REDES.red === id ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select></label>` : '';
    const tabs = filtroRed + `<nav class="agency-chips redes-tabs" role="tablist" aria-label="Publicaciones por estado">${REDES_TABS.map(([id, t]) => `<button type="button" role="tab" class="agency-chip-btn ${REDES.tipo === id ? 'is-active' : ''}" aria-selected="${REDES.tipo === id}" data-redes-tab="${id}">${t}</button>`).join('')}</nav>`;
    const telefono = matchMedia('(max-width: 600px)').matches, porPagina = 8;
    const totalLocal = REDES.items?.length || 0;
    REDES.vistaPagina = Math.min(REDES.vistaPagina, Math.max(0, Math.ceil(totalLocal / porPagina) - 1));
    const desde = REDES.vistaPagina * porPagina, hasta = Math.min(desde + porPagina, totalLocal);
    const items = telefono ? REDES.items?.slice(desde, hasta) ?? null : REDES.items;
    const haySiguiente = hasta < totalLocal || REDES.hayMas;
    const paginas = telefono
      ? (totalLocal > porPagina || REDES.hayMas ? `<nav class="erp-mobile-pages" aria-label="Páginas de publicaciones"><button class="btn" type="button" data-redes-paso="-1" ${REDES.vistaPagina ? '' : 'disabled'}>Anterior</button><span>${totalLocal ? `${desde + 1}–${hasta}` : ''}</span><button class="btn" type="button" data-redes-paso="1" ${!haySiguiente || REDES.cargandoMas ? 'disabled' : ''}>${REDES.cargandoMas ? 'Cargando…' : 'Siguiente'}</button></nav>` : '')
      : (REDES.hayMas ? `<button class="btn redes-mas" type="button" data-redes-mas ${REDES.cargandoMas ? 'disabled' : ''}>${REDES.cargandoMas ? 'Cargando…' : 'Ver más'}</button>` : '');
    const lista = items === null ? '<div class="redes-lista"><span class="sk w80"></span><span class="sk w60"></span></div>'
      : REDES.errorLista ? `<p class="redes-aviso">${icon('warn')}<span>${esc(REDES.errorLista)}</span></p>`
      : !items.length ? `<p class="redes-nota">${REDES.cuentaVacia && !REDES.red ? 'La cuenta respondió sin publicaciones para leer desde Ágora, aunque en su planificador se vean. Las cifras de arriba sí las incluyen.' : REDES.tipo === 'scheduled' ? 'No hay nada programado para los próximos 60 días.' : 'No hay publicaciones con este estado en los últimos 90 días.'} </p>${Array.isArray(REDES.diag) && REDES.diag.length ? `<details class="diag"><summary>Detalle técnico (solo dueños de Ágora)</summary><ul>${REDES.diag.map(x => `<li>${esc(x)}</li>`).join('')}</ul></details>` : ''}`
      : (() => {
          const tarjeta = p => {
          const [et, tono] = REDES_ESTADO[p.estado] || [p.estado || 'Sin estado', 'sc-gray'];
          const redes = (p.cuentas || []).map(x => `${esc(x.red || p.red)} · ${esc(x.nombre)}`).join(', ') || esc(p.red);
          const img = p.media?.find(m => m.tipo === 'imagen')?.url || p.media?.[0]?.miniatura;
          return `<li class="redes-post">${img ? `<img class="redes-img" src="${esc(img)}" alt="" loading="lazy" referrerpolicy="no-referrer">` : ''}<div class="redes-post-tx">
            <p class="redes-post-meta"><span class="sc ${tono}">${esc(et)}</span>${p.nativa ? '<span class="sc sc-gray">Hecha en Meta</span>' : ''}<time>${esc(redesFecha(p.fecha))}</time></p>
            <p class="redes-post-texto">${esc(p.texto || '(sin texto)')}</p>
            <p class="redes-post-redes">${redes}</p>${p.error ? `<p class="redes-post-error">${esc(p.error)}</p>` : ''}</div></li>`;
        };
          const grupos = new Map(); items.forEach(p => { const k = p.red || 'Otras'; if (!grupos.has(k)) grupos.set(k, []); grupos.get(k).push(p); });
          if (REDES.red || grupos.size < 2) return `<ul class="redes-lista">${items.map(tarjeta).join('')}</ul>`;
          return [...grupos.entries()].map(([red, lista]) => `<h3 class="redes-grupo"><span class="redes-red redes-${esc(lista[0].plataforma)}">${esc(red)}</span><small>${NI.format(lista.length)} publicaci${lista.length === 1 ? 'ón' : 'ones'}</small></h3><ul class="redes-lista">${lista.map(tarjeta).join('')}</ul>`).join('');
        })() + paginas;
    return cabeza
      + campanasHtml()
      + `<div class="mt">${panel('Redes conectadas', 'Se conectan y se vuelven a conectar en la cuenta de la subcuenta.', `<ul class="redes-cuentas">${chips}</ul>`)}</div>`
      + `<div class="mt">${panel(c?.dias ? `Cifras de los últimos ${c.dias} días` : 'Cifras de los últimos 7 días', 'Frente a los 7 días anteriores. Lo que la cuenta informa de las redes conectadas.', cifras)}</div>`
      + `<div class="mt">${panel('Publicaciones', REDES.total ? `${NI.format(REDES.total)} en total. Las de los últimos 90 días y lo programado para los próximos 60, separadas por red, también las hechas en Meta Business Suite.` : 'Las de los últimos 90 días y lo programado para los próximos 60, separadas por red, también las hechas en Meta Business Suite.', tabs + lista)}</div>`;
  },
  mounted(root) {
    campanasMontar(root);
    root.querySelectorAll('.redes-img').forEach(img => { const quitar = () => img.remove(); if (img.complete && !img.naturalWidth) quitar(); else img.addEventListener('error', quitar, {once: true}); });
    root.querySelector('[data-redes-red]')?.addEventListener('change', async e => { REDES.red = e.target.value; REDES.items = null; repaint(); await redesCargarLista(); repaint(); });
    root.querySelectorAll('[data-redes-tab]').forEach(b => b.onclick = async () => { if (REDES.tipo === b.dataset.redesTab) return; REDES.tipo = b.dataset.redesTab; REDES.items = null; repaint(); await redesCargarLista(); repaint(); });
    root.querySelectorAll('[data-redes-paso]').forEach(b => b.onclick = async () => {
      const paso = Number(b.dataset.redesPaso), siguiente = REDES.vistaPagina + paso;
      const espera = REDES.items?.length <= siguiente * 8;
      if (espera) { REDES.cargandoMas = true; repaint(); await redesCargarLista(true); REDES.cargandoMas = false; }
      if (R.view !== 'redes') return;
      if (siguiente >= 0 && siguiente * 8 < (REDES.items?.length || 0)) REDES.vistaPagina = siguiente;
      repaint();
      $('#app .redes-tabs')?.scrollIntoView({block:'start'});
    });
    root.querySelector('[data-redes-mas]')?.addEventListener('click', async () => { REDES.cargandoMas = true; repaint(); await redesCargarLista(true); REDES.cargandoMas = false; repaint(); });

    root.querySelector('[data-redes-reintentar]')?.addEventListener('click', () => { REDES.resumen = null; REDES.items = null; repaint(); V.redes.need().then(repaint); });
  },
};
/* =====================================================================================
   2.8.0 · Campañas de Meta (Ad Manager de la cuenta conectada), solo lectura.
   Un mismo bloque en «Redes y anuncios» y en «Embudo y publicidad»: campañas del mes con sus cifras y el total.
   ===================================================================================== */
const CAMP = {mes: '', datos: null, error: '', cargando: false};
const campPuede = () => conectada() && puede('finanzas') && !ESPACIO?.permisos?.soloAsignado;
async function campanasCargar() {
  if (!campPuede()) return;
  if (!CAMP.mes) CAMP.mes = mesActualYM();
  CAMP.cargando = true; CAMP.error = '';
  try { CAMP.datos = await agoraApi(`workspace/campanas?mes=${encodeURIComponent(CAMP.mes)}`); }
  catch (x) { CAMP.datos = null; CAMP.error = x.message; }
  finally { CAMP.cargando = false; }
}
function campanasHtml() {
  if (!campPuede()) return '';
  const meses = Array.from({length: 6}, (_, i) => mesSuma(mesActualYM(), -i));
  const sel = `<label class="fld camp-mes">Mes<select data-camp-mes>${meses.map(m => `<option value="${m}" ${m === (CAMP.mes || mesActualYM()) ? 'selected' : ''}>${esc(mesNombre(m))}</option>`).join('')}</select></label>`;
  const d = CAMP.datos, n = v => v == null ? '—' : NI.format(v), plata = v => v == null ? '—' : usd(v), pct = v => v == null ? '—' : NF.format(v) + ' %';
  let cuerpo;
  if (CAMP.cargando && !d) cuerpo = '<div class="camp-sk"><span class="sk w80"></span><span class="sk w60"></span></div>';
  else if (CAMP.error) cuerpo = `<p class="redes-aviso">${icon('warn')}<span>${esc(CAMP.error)}</span></p>`;
  else if (!d) cuerpo = '';
  else if (d.estado === 'permiso') cuerpo = `<p class="redes-nota">La conexión de esta subcuenta no tiene permiso para leer los anuncios. Pídele a la agencia que agregue el permiso de lectura de anuncios a la integración.</p>`;
  else if (d.estado === 'reconectar') cuerpo = `<p class="redes-nota"><b>Hay que volver a conectar la cuenta publicitaria de Meta.</b> Está registrada en la cuenta de esta subcuenta, pero su autorización de Meta venció o se perdió, así que Meta no entrega las campañas. La agencia debe entrar en la sección de anuncios de la cuenta, desconectar y volver a conectar Facebook con el usuario que administra la cuenta publicitaria, aceptando todos los permisos de anuncios. Después, las campañas aparecen aquí solas (en unos 2 minutos).</p>`;
  else if (d.estado === 'sin_integracion') cuerpo = `<p class="redes-nota">La cuenta de esta subcuenta no tiene conectada una cuenta publicitaria de Meta en su administrador de anuncios. Tener Facebook e Instagram conectados para publicar no basta: la agencia debe conectar la cuenta publicitaria en la sección de anuncios de la cuenta. Después, las campañas aparecen aquí solas.</p>`;
  else if (d.estado === 'sin_lista') cuerpo = `<p class="redes-nota">La cuenta publicitaria de Meta está conectada, pero la cuenta no entregó la lista de campañas de ${esc(mesNombre(d.mes))}${d.http ? ' (código ' + esc(d.http) + ')' : ''}. Vuelve a intentarlo en unos minutos.</p>`;
  else if (d.estado !== 'ok' && d.estado !== 'totales') cuerpo = `<p class="redes-nota">La cuenta no entregó las campañas de Meta${d.http ? ' (código ' + esc(d.http) + ')' : ''}. Revisa que la cuenta publicitaria de Meta esté conectada en la sección de anuncios de la cuenta.</p>`;
  else if (d.estado === 'totales') {
    const t = d.totales, cifra = (l, v) => `<div class="redes-cifra"><span class="redes-cifra-l">${l}</span><strong class="redes-cifra-v">${v}</strong><span class="redes-cifra-d"></span></div>`;
    cuerpo = `<div class="redes-cifras">${cifra('Inversión', plata(t.inversion))}${cifra('Resultados', n(t.resultados))}${cifra('Costo por resultado', plata(t.costoPorResultado))}${cifra('Impresiones', n(t.impresiones))}${cifra('Clics · CTR', `${n(t.clics)} <small>${pct(t.ctr)}</small>`)}</div><p class="camp-nota">La cuenta dio los totales del mes, pero no el detalle por campaña.</p>`;
  }
  else if (!d.campanas.length) cuerpo = `<p class="redes-nota">No hubo campañas con actividad en ${esc(mesNombre(d.mes))}.</p>`;
  else {
    const t = d.totales;
    const cifra = (l, v) => `<div class="redes-cifra"><span class="redes-cifra-l">${l}</span><strong class="redes-cifra-v">${v}</strong><span class="redes-cifra-d"></span></div>`;
    const ESTADO = {active: ['Activa', 'sc-ok'], paused: ['En pausa', 'sc-gray'], archived: ['Archivada', 'sc-gray'], deleted: ['Borrada', 'sc-gray'], with_issues: ['Con problemas', 'sc-bad'], in_process: ['En proceso', 'sc-info']};
    cuerpo = `<div class="redes-cifras">${cifra('Inversión', plata(t.inversion))}${cifra('Resultados', n(t.resultados))}${cifra('Costo por resultado', plata(t.costoPorResultado))}${cifra('Impresiones', n(t.impresiones))}${cifra('Alcance', n(t.alcance))}${cifra('Clics · CTR', `${n(t.clics)} <small>${pct(t.ctr)}</small>`)}</div>
      <div class="tw camp-tabla"><table data-xt-vivo><thead><tr><th>Campaña</th><th>Estado</th><th class="n">Inversión</th><th class="n">Resultados</th><th class="n">Costo por resultado</th><th class="n">Impresiones</th><th class="n">Alcance</th><th class="n">Clics</th><th class="n">CTR</th></tr></thead><tbody>${d.campanas.map(c => {
        const [et, tono] = ESTADO[c.estado] || [c.estado ? c.estado : '—', 'sc-gray'];
        return `<tr><td class="wrap"><b>${esc(c.nombre)}</b></td><td><span class="sc ${tono}">${esc(et)}</span></td><td class="n">${plata(c.inversion)}</td><td class="n">${n(c.resultados)}</td><td class="n">${plata(c.costoPorResultado)}</td><td class="n">${n(c.impresiones)}</td><td class="n">${n(c.alcance)}</td><td class="n">${n(c.clics)}</td><td class="n">${pct(c.ctr)}</td></tr>`;
      }).join('')}</tbody></table></div>
      <p class="camp-nota">${esc(mesNombre(d.mes))}, del ${esc(d.desde.slice(8))} al ${esc(d.hasta.slice(8))}. «Resultados» son las conversiones que informa Meta (por ejemplo, formularios de clientes potenciales o mensajes iniciados), según el objetivo de cada campaña.</p>`;
  }
  const diag = d && Array.isArray(d.diagnostico) && d.diagnostico.length && d.estado !== 'ok' ? `<details class="diag"><summary>Detalle técnico (solo dueños de Ágora)</summary><ul>${d.diagnostico.map(x => `<li>${esc(x)}</li>`).join('')}</ul></details>` : '';
  return `<section class="panel camp-meta"><div class="panel-h"><div><h2 class="t-panel">Campañas de Meta</h2><p>Lo invertido y lo obtenido en cada campaña de Facebook e Instagram, con los datos de la cuenta publicitaria.</p></div>${sel}</div>${cuerpo}${diag}</section>`;
}
function campanasMontar(root) {
  root.querySelector('[data-camp-mes]')?.addEventListener('change', async e => { CAMP.mes = e.target.value; CAMP.datos = null; repaint(); await campanasCargar(); repaint(); });
}
/* Embudo y publicidad: el bloque en vivo va arriba; el resto del módulo sigue saliendo del reporte mensual (si hay). */
if (typeof V === 'object' && V.tc_marketing) {
  const base = V.tc_marketing;
  V.tc_marketing = {
    need: () => Promise.allSettled([hayReporte() ? base.need() : null, campanasCargar()]),
    render() {
      const camp = campanasHtml();
      if (!hayReporte() || !(puede('equipo.metricas') && puede('finanzas'))) return head('Gestión y resultados', 'Embudo y publicidad', 'Lo invertido en anuncios y lo que se obtuvo.') + (camp || '<section class="panel"><p class="empty"><b>Sin datos de publicidad</b>Esta subcuenta no tiene un reporte mensual cargado ni una cuenta publicitaria conectada.</p></section>');
      return base.render() + (camp ? `<div class="camp-movible">${camp}</div>` : '');
    },
    mounted(root) {
      base.mounted?.(root);
      const mov = root.querySelector('.camp-movible'), cab = root.querySelector('.mod-h');
      if (mov && cab) cab.after(mov);
      campanasMontar(root);
    },
  };
}
/* ---------- 2.6.0 · «Nuevo contacto»: lo crea en la cuenta conectada y abre su ficha ---------- */
function contactoNuevoModal() {
  const requestId = 'contacto' + Date.now().toString(36) + Math.random().toString(36).slice(2, 12) + Math.random().toString(36).slice(2, 8);
  const soloMio = !!ESPACIO?.permisos?.soloAsignado, enlazado = !!ESPACIO?.enlace;
  const s = openModal(modalHead('Nuevo contacto', 'Queda guardado en la cuenta de la subcuenta, igual que los demás.') + `<form class="bx-form" novalidate><div class="bx-grid">
      <fieldset class="bx bx-wide"><legend>${icon('user')}Datos</legend>
        <div class="bx-row">
          <label class="fld"><span class="fld-l">Nombre <span class="req" aria-hidden="true">*</span></span><input name="nombre" maxlength="90" required autofocus autocomplete="off"></label>
          <label class="fld">Apellido<input name="apellido" maxlength="90" autocomplete="off"></label>
        </div>
        <div class="bx-row">
          <label class="fld">Teléfono<input name="telefono" type="tel" inputmode="tel" maxlength="40" autocomplete="off" placeholder="+584141234567"><span class="fld-hint">Con el código del país.</span></label>
          <label class="fld">Correo<input name="correo" type="email" maxlength="190" autocomplete="off" placeholder="nombre@correo.com"></label>
        </div>
        ${soloMio ? '<p class="bx-help">Queda asignado a ti.</p>' : (enlazado ? '<label class="bx-check"><input type="checkbox" name="asignarme"> Asignármelo a mí</label>' : '')}
      </fieldset></div>
      <p class="fld-err" role="alert"></p>
      <div class="bx-foot"><p class="bx-help">Hace falta el teléfono o el correo.</p><div class="acts"><button class="btn" type="button" data-close>Cancelar</button><button class="btn btn-cta" type="submit">Crear contacto</button></div></div></form>`);
  const f = s.querySelector('form'), err = f.querySelector('.fld-err');
  f.onsubmit = async ev => {
    ev.preventDefault(); err.textContent = '';
    const body = {nombre: f.nombre.value.trim(), apellido: f.apellido.value.trim(), telefono: f.telefono.value.trim(), correo: f.correo.value.trim(), asignarme: !!f.asignarme?.checked, requestId};
    if (!body.nombre) { err.textContent = 'Escribe el nombre.'; f.nombre.focus(); return; }
    if (!body.telefono && !body.correo) { err.textContent = 'Escribe al menos el teléfono o el correo.'; f.telefono.focus(); return; }
    const b = f.querySelector('[type=submit]'); busy(b, true, 'Creando…');
    try {
      const r = await agoraApi('workspace/contactos/nuevo', {method: 'POST', body});
      closeModal(); toast(`Contacto creado: ${r.nombre || body.nombre}.`);
      if (ws) ws.pendingContact = r.id;
      if (R.mod === 'contactos') repaint(); else go(MODS.contactos.path);
    } catch (x) { busy(b, false); err.textContent = x.message; }
  };
}
/* Agencia: punto de entrada y contexto administrativo global. */
let AGENCY_CONTEXT = true;
let AGENCY_ACCOUNTS = null;
async function cargarAgencia() {
  if (!esSuperAdmin()) throw new Error('Acceso reservado al SuperAdmin');
  const d = await agoraApi('agency/accounts');
  AGENCY_ACCOUNTS = Array.isArray(d.items) ? d.items : [];
  // 2.3.2 · una subcuenta recién creada todavía no está en la lista de la sesión: se vuelve a leer.
  if (AGENCY_ACCOUNTS.some(a => !AGORA_CONN.some(c => String(c.id) === String(a.id)))) await recargarSubcuentas();
}
/** Vuelve a pedir al servidor a qué subcuentas llega esta persona (él decide; aquí solo se refresca la lista). */
async function recargarSubcuentas() {
  try {
    const {items, reason} = await agoraApi('workspace/connections');
    AGORA_CONN = Array.isArray(items) ? items : [];
    AGORA_REASON = reason || null;
    ws?.setConnections(AGORA_CONN, AGORA_REASON);
  } catch { /* se conserva la lista anterior */ }
}
function volverAgencia() {
  if (!esSuperAdmin() || SWITCHING) return;
  resetAccountData(); AGENCY_CONTEXT = true; AGENCY_ACCOUNTS = null;
  loadUiTexts().then(()=>{if(AGENCY_CONTEXT)go('/agencia');});
}
async function abrirCuentaAgencia(id) {
  if (!esSuperAdmin() || SWITCHING) return false;
  if (!AGORA_CONN.some(x => String(x.id) === String(id))) await recargarSubcuentas();
  if (!AGORA_CONN.some(x => String(x.id) === String(id))) {
    toast(esMaster() ? 'No se pudo abrir la subcuenta. Recarga la página e inténtalo de nuevo.' : 'Esta subcuenta no está asignada a tu usuario. Pídele a la Master que te la asigne en Gestión de usuarios.'); return false;
  }
  try { window.AgoraEntrada?.mostrar('subcuenta'); } catch {} // 2.18.10: la entrada tapa el esqueleto mientras cargan los números de la subcuenta
  return cambiarSubcuenta(id);
}
function agenciaConexionesHtml() {
  return `<div class="ag-conexiones-list"><section class="agency-conn" id="agency-conn" aria-label="Conexión de la agencia" hidden></section>${esMaster() ? '<section class="agency-conn" id="agency-correo" aria-label="Correo de Ágora" hidden></section><section class="agency-conn" id="agency-google" aria-label="Google" hidden></section>' : ''}</div>`;
}
function agenciaConexionesMounted(root) {
  agenciaConexionPintar(root.querySelector('#agency-conn'));
  agenciaCorreoPintar(root.querySelector('#agency-correo'));
  agenciaGooglePintar(root.querySelector('#agency-google')); // 2.50.12
}
V.agencia = {
  need: () => Promise.all([cargarAgencia(), cargarActividadAgencia()]),
  render() {
    if (!esSuperAdmin()) return noAccess();
    const accounts = AGENCY_ACCOUNTS;
    const estadoTx = {activa: 'Activa', inactiva: 'Suspendida', pendiente: 'Pendiente'};
    const cards = !accounts ? '<p class="agency-empty" role="status">Cargando las empresas…</p>' : accounts.length ? accounts.map((a, i) => {
      const st = agenciaEstado(a), d = agenciaVence(a);
      const venceCls = d === null ? '' : d < 0 ? 'is-bad' : d <= 7 ? 'is-warn' : d <= AGENCIA_UMBRAL_VENCE ? 'is-soon' : '';
      const montoPlan = a.cobros?.plan?.monto;
      const users = Number(a.usuarios || 0);
      const dato = (label, value, cls = '') => `<div><dt>${label}</dt><dd class="${cls}">${esc(value)}</dd></div>`;
      return `<article class="agency-card" data-id="${esc(a.id)}" data-status="${st}" style="--card-order:${i}">
        <div class="agency-card-top"><span class="agency-initial">${agenciaLogoHtml(a)}</span><span class="agency-status agency-status-${st}">${estadoTx[st]}</span></div>
        <h2>${esc(a.nombre || a.name || 'Empresa')}</h2>
        <p>${esc(a.subcuenta || a.name || 'Subcuenta')}</p><p class="agency-industry">${esc(a.rubro || 'Sin rubro')} · ${esc(a.moneda || 'USD')}</p><p class="agency-tipo ${a.perfil ? '' : 'is-vacio'}">${icon('split')}${esc(a.perfil ? perfilTexto(a.perfil, true) : 'Tipo de cuenta sin definir')}</p>
        <div class="agency-meta">${a.codigo ? `<span class="agency-code-badge">${esc(a.codigo)}</span>` : ''}<span>${esc(a.plan || 'Plan sin configurar')}</span>${a.cobroMensual !== null && a.cobroMensual !== undefined ? `<span class="agency-cobro">${esc(agenciaCobroTexto(a))}</span>` : ''}<span>${Number(a.usuarios || 0)} ${Number(a.usuarios) === 1 ? 'usuario' : 'usuarios'}</span>${d !== null ? `<span class="agency-vence ${venceCls}">${esc(agenciaVenceTexto(a))}</span>` : ''}</div>
        <dl class="agency-mobile-facts">
          ${dato('Plan', montoPlan == null ? 'Sin monto registrado' : agenciaMonto(montoPlan, a.moneda))}
          ${dato('Pago recurrente', agenciaCobroTexto(a))}
          ${dato('Fecha de corte', a.vence ? agenciaFechaLarga(a.vence) : 'Sin fecha', venceCls)}
        </dl>
        <p class="agency-mobile-users"><strong>${NI.format(users)}</strong> ${users === 1 ? 'usuario' : 'usuarios'}</p>
        <div class="agency-actions"><button type="button" class="btn btn-cta" data-agency-open="${esc(a.id)}" ${st === 'activa' ? '' : 'disabled title="Reactívala para entrar"'}>Ir a subcuenta ${icon('chevR')}</button><button type="button" class="btn" data-agency-manage="${esc(a.id)}">Administrar</button></div>
      </article>`;
    }).join('') : '<p class="agency-empty">No hay subcuentas todavía. Crea la primera para comenzar.</p>';
    const name = String(ME?.nombre || 'equipo').split(' ')[0];
    const n = st => (accounts || []).filter(a => agenciaEstado(a) === st).length;
    const advButton = mobile => `<button type="button" class="btn ${mobile ? 'agency-mobile-filter' : 'agency-desktop-filter'}" data-adv-toggle aria-haspopup="dialog" aria-label="Filtros avanzados" title="Filtros avanzados">${icon('tune')}${mobile ? '' : '<span>Filtros avanzados</span>'}<span class="agency-adv-badge" data-adv-badge hidden>0</span></button>`;
    const filterBar = accounts && accounts.length ? `
      <div class="agency-filter-bar">
        <div class="agency-search-wrap" id="agency-search-panel"><span class="search-in">${icon('search')}<input type="search" id="agency-search-input" placeholder="Buscar por empresa, código, rubro o plan…" autocomplete="off" aria-label="Buscar subcuentas por empresa, código, rubro o plan"></span></div>
        <div class="agency-status-filters" role="group" aria-label="Filtro rápido por estado">
          <button type="button" class="agency-status-btn" data-agency-filter="all">Todas <span class="agency-filter-count">${accounts.length}</span></button>
          <button type="button" class="agency-status-btn" data-agency-filter="activa">Activas <span class="agency-filter-count">${n('activa')}</span></button>
          <button type="button" class="agency-status-btn" data-agency-filter="inactiva">Suspendidas <span class="agency-filter-count">${n('inactiva')}</span></button>
          <button type="button" class="agency-status-btn" data-agency-filter="pendiente">Pendientes <span class="agency-filter-count">${n('pendiente')}</span></button>
        </div>
        ${advButton(false)}
      </div>
      <div class="agency-active-chips-bar" data-adv-chips hidden></div>
      <p class="agency-filter-empty" id="agency-filter-empty" hidden>No hay subcuentas que coincidan con los filtros.<br><button type="button" class="btn btn-sm" id="agency-filter-reset">Restablecer filtros</button></p>` : '';
    return launcherFrame('agencia', `<div class="agency-shell"><h1 class="sr-only">Administración de agencia</h1><section aria-labelledby="launch-accounts"><div class="launch-section-heading agency-head-2512"><h2 id="launch-accounts" class="operations-eyebrow home-cm"><span></span>Administración de agencia</h2><div class="acts"><button type="button" class="btn" id="agency-export" ${accounts?.length ? '' : 'disabled'} aria-label="Descargar informe" title="Descargar informe">${icon('download')}<span>Descargar informe</span></button><button type="button" class="btn btn-cta" data-agency-create ${esMaster() ? '' : 'disabled title="Solo el Master puede crear subcuentas"'}>${icon('plus')}Nueva subcuenta</button>${accounts?.length ? `<button type="button" class="btn agency-search-toggle" data-agency-search aria-label="Buscar subcuentas" title="Buscar subcuentas" aria-controls="agency-search-panel" aria-expanded="false">${icon('search')}</button>${advButton(true)}` : ''}</div></div>${filterBar}<div class="agency-grid" id="agency-cards-grid">${cards}</div>
      ${accounts?.length ? `<div class="agency-carousel-controls" data-agency-carousel hidden>
        <div class="agency-carousel-pager" data-agency-pager><button class="btn" type="button" data-agency-prev aria-label="Subcuenta anterior" aria-controls="agency-cards-grid">${icon('chevL')}</button><span data-agency-position role="status"></span><button class="btn" type="button" data-agency-next aria-label="Subcuenta siguiente" aria-controls="agency-cards-grid">${icon('chevR')}</button></div>
        <button class="btn" type="button" data-agency-mode aria-controls="agency-cards-grid">Ver lista</button>
      </div>` : ''}</section>
      <a class="agency-functions-entry" href="${href('/agencia/funciones')}">
        <span class="mdm-ic" style="--c:var(--mod-vino)">${icon('briefcase')}</span><span>Funciones de Agencia</span>${icon('chevR')}
      </a>${accounts?.length ? agenciaPanelFiltrosHtml(accounts) : ''}</div>`);
  },
  mounted(root) {
    root.querySelector('#agency-start-tour')?.addEventListener('click', () => agenciaIniciarTour(1));
    root.querySelector('#agency-export')?.addEventListener('click', () => exportarInformeSubcuentas(AGENCY_ACCOUNTS || []));
    root.querySelector('[data-agency-create]')?.addEventListener('click', () => agenciaCuentaEditar(null));
    root.querySelectorAll('[data-agency-open]').forEach(el => el.onclick = () => abrirCuentaAgencia(el.dataset.agencyOpen));
    root.querySelectorAll('[data-agency-manage]').forEach(el => el.onclick = () => {
      const a = AGENCY_ACCOUNTS?.find(x => String(x.id) === String(el.dataset.agencyManage));
      if (a) agenciaDetalle(a);
    });
    if (AGENCY_ACCOUNTS?.length) agenciaFiltrosMounted(root, AGENCY_ACCOUNTS, agenciaCarruselMounted(root));
    if (!store.get('admin_tour_seen') && (esMaster() || esSuperAdmin() || esAdmin())) {
      setTimeout(() => {
        if (R.view === 'agencia' && root.isConnected && !store.get('admin_tour_seen') && !modal) agenciaIniciarTour(1);
      }, 500);
    }
  },
};
V.agencyFunctions = {
  render() {
    if (!esSuperAdmin()) return agencyRouteDenied();
    return launcherFrame('agencia', `<div class="agency-functions-page">
      <a class="back" href="${href('/agencia')}">${icon('chevL')}Volver a Agencia</a>
      ${head('Agencia', 'Funciones de Agencia')}
      <section class="agency-functions-group" aria-labelledby="agency-functions-connections">
        <h2 id="agency-functions-connections">Conexiones</h2>
        <div class="agency-functions-list">${agenciaConexionesHtml()}</div>
      </section>
    </div>`);
  },
  mounted: agenciaConexionesMounted,
};
/* Centro de mando (antes "Gobierno de agencia", 2.1.7): resumen, subcuentas recientes, seguridad y herramientas del equipo.
   Las tarjetas del resumen llevan al Inicio de agencia con el filtro ya aplicado. */
V.agencyControl = {
  need: () => Promise.all([cargarAgencia(), cargarActividadAgencia()]),
  render() {
    if (!esSuperAdmin()) return agencyRouteDenied();
    const accounts = AGENCY_ACCOUNTS;
    const herramienta = (ruta, ic, titulo, desc) => `<a class="ag-tool" href="${href(ruta)}"><span class="ag-tool-ic" aria-hidden="true">${icon(ic)}</span><span class="ag-tool-tx"><b>${titulo}</b><small>${desc}</small></span>${icon('chevR')}</a>`;
    return launcherFrame('agencia', head('Agencia', AG_GOB_NOMBRE, 'Cómo va tu agencia: subcuentas, cobros, pendientes y seguridad.')
      + (accounts ? agenciaResumenHtml(accounts) : '<p class="agency-empty" role="status">Cargando el resumen…</p>')
      + launcherRecent(true)
      + `<div class="ag-control-row">${agenciaTareasHtml(accounts)}${agenciaSeguridadHtml()}</div>`
      /* Ambas vistas reutilizan los mismos formularios de Agencia. */
      + `<section class="panel pf-sec ag-conexiones" id="ag-conexiones" aria-labelledby="ag-conexiones-h"><header class="ag-conexiones-h"><h2 id="ag-conexiones-h" class="t-sec">Conexiones de la agencia</h2><p>El token de la agencia (para Consumos) y la subcuenta por la que salen los correos del sistema.</p></header>
          ${agenciaConexionesHtml()}</section>`
      + `<section class="ag-tools" aria-labelledby="ag-tools-h"><h2 id="ag-tools-h" class="launch-section-label">Herramientas del equipo</h2><div class="ag-tools-grid">
          ${herramienta('/agencia/usuarios', 'team', 'Gestión de usuarios', 'Quién de tu equipo administra la agencia y a qué subcuentas entra.')}
          ${herramienta('/agencia/actividad', 'shield', 'Registro de actividad', 'Todo lo que se ha hecho, con fecha, hora y responsable.')}
          ${herramienta('/agencia/consolidado', 'stocks', 'Consolidado', 'Las mismas cifras en todas tus subcuentas: ventas, cobros, metas y más.')}
          ${herramienta('/agencia/accesos', 'shield', 'Accesos con código', 'Quién pidió o usó un código para entrar, de qué subcuenta y desde qué IP.')}
          ${herramienta('/agencia/errores', 'warn', 'Errores y reportes', 'Los problemas que reporta tu equipo y los errores del servidor, cada uno con su razón.')}
          <div class="ag-tool is-soon" aria-disabled="true"><span class="ag-tool-ic" aria-hidden="true">${icon('spark')}</span><span class="ag-tool-tx"><b>Estudio <em class="soon-chip">Próximamente</em></b><small>Textos del panel, importaciones y borradores con IA.</small></span></div>
        </div></section>`);
  },
  mounted(root) {
    root.querySelectorAll('[data-agency-open]').forEach(el => el.onclick = () => abrirCuentaAgencia(el.dataset.agencyOpen));
    root.querySelectorAll('[data-kpi-filter]').forEach(b => b.onclick = () => {
      const f = AGENCIA_FILTROS, tipo = b.dataset.kpiFilter;
      if (tipo === 'riesgo') { f.riesgo = true; f.estado = 'all'; } else { f.riesgo = false; f.estado = tipo; }
      go('/agencia');
    });
    agenciaSeguridadMounted(root);
    agenciaTareasMounted(root);
    agenciaConexionesMounted(root);
  },
};
function agenciaIniciarTour(step = 1) {
  const steps = [
    {
      num: 1,
      badge: 'Paso 1 de 3',
      tag: 'Tus subcuentas',
      title: 'Cada empresa en su propio espacio',
      desc: 'Cada empresa tiene su espacio, su imagen y sus módulos. El servidor revisa en cada paso que solo entre quien tiene permiso.',
      bullets: [
        'Búsqueda y filtros por estado (Activas, Suspendidas, Pendientes).',
        'Filtros avanzados por fechas, vencimiento de licencia, rubro y número de usuarios.',
        'Alta y edición con validación instantánea de campos y código corporativo (ej: NOV-OPS).'
      ],
      action: 'Explorar subcuentas',
      runAction: () => {
        closeModal();
        const search = document.querySelector('#agency-search-input');
        if (!search) return;
        const toggle = document.querySelector('[data-agency-search]');
        if (toggle?.offsetWidth && toggle.getAttribute('aria-expanded') === 'false') toggle.click();
        else search.focus();
      }
    },
    {
      num: 2,
      badge: 'Paso 2 de 3',
      tag: 'Avisos',
      title: 'Vencimientos y solicitudes',
      desc: 'En Tareas de agencia, dentro del Centro de mando, ves a tiempo qué licencias están por vencer y qué subcuentas esperan tu aprobación.',
      bullets: [
        'Indicadores visuales en las tarjetas de subcuenta para estados activo, inactivo y pendiente.',
        'Aviso automático cuando una licencia vence en 15 días o menos.',
        'Acceso directo a la revisión de subcuentas con un solo clic.'
      ],
      action: 'Ver pendientes',
      runAction: () => {
        closeModal();
        const btn = document.querySelector('[data-agency-filter="pendiente"]');
        if (btn) btn.click();
      }
    },
    {
      num: 3,
      badge: 'Paso 3 de 3',
      tag: AG_GOB_NOMBRE,
      title: 'Resumen, seguridad y registro de actividad',
      desc: 'En el Centro de mando ves cómo va la agencia: subcuentas activas, ingresos en riesgo, pendientes y movimientos delicados. Los roles clave solo los cambian Master y Superadmin.',
      bullets: [
        'Resumen con tarjetas que te llevan directo a las subcuentas que necesitan atención.',
        'Registro de actividad con altas, cambios de rol y aprobaciones, exportable en CSV.',
        'Modo oscuro y claro ajustable para máxima comodidad visual.'
      ],
      action: `Ir a ${AG_GOB_NOMBRE}`,
      runAction: () => {
        closeModal();
        go('/agencia/control');
      }
    }
  ];

  const current = steps[step - 1] || steps[0];
  const s = openModal(
    modalHead(`Guía de Bienvenida · ${current.badge}`, current.tag) +
    `<div class="form tour-modal-content" style="gap:16px;">
      <div style="display:flex;align-items:center;gap:10px;margin-bottom:4px;">
        <div style="display:flex;gap:6px;flex:1;">
          ${steps.map((st, i) => `
            <div style="height:4px;flex:1;border-radius:2px;background:${i + 1 <= step ? 'var(--brand)' : 'var(--line)'};transition:background .2s;"></div>
          `).join('')}
        </div>
        <span style="font-size:11px;font-weight:700;color:var(--brand);font-family:monospace;">${step}/3</span>
      </div>

      <div style="background:var(--surface-2);padding:16px;border-radius:14px;border:1px solid var(--line);">
        <h3 style="margin:0 0 6px;font-size:16px;font-weight:750;color:var(--ink);">${esc(current.title)}</h3>
        <p style="margin:0 0 12px;font-size:13px;line-height:1.5;color:var(--ink-2);">${esc(current.desc)}</p>
        <ul style="margin:0;padding-left:18px;font-size:12px;line-height:1.6;color:var(--muted);">
          ${current.bullets.map(b => `<li style="margin-bottom:4px;">${esc(b)}</li>`).join('')}
        </ul>
      </div>

      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-top:8px;">
        <button type="button" class="btn btn-sm" id="tour-action-btn" style="color:var(--brand);font-weight:600;">${icon('spark')}${esc(current.action)}</button>
        <div style="display:flex;align-items:center;gap:8px;">
          <button type="button" class="btn btn-sm" id="tour-skip-btn">Saltar tour</button>
          ${step > 1 ? `<button type="button" class="btn btn-sm" id="tour-prev-btn">Anterior</button>` : ''}
          ${step < 3 
            ? `<button type="button" class="btn btn-sm btn-cta" id="tour-next-btn">Siguiente ${icon('chevR')}</button>` 
            : `<button type="button" class="btn btn-sm btn-cta" id="tour-finish-btn">${icon('check')}Comenzar</button>`}
        </div>
      </div>
      <label class="tour-no-mas"><input type="checkbox" id="tour-no-mas" ${store.get('admin_tour_seen') ? 'checked' : ''}><span>No volver a mostrar</span></label>
    </div>`
  );

  /* 2.47.0 · Como el colega: «No volver a mostrar». Sin marcarla, cerrar con la X deja la guía para la próxima visita. */
  s.querySelector('#tour-no-mas')?.addEventListener('change', e => store.set('admin_tour_seen', e.target.checked));
  s.querySelector('#tour-skip-btn').onclick = () => {
    store.set('admin_tour_seen', true);
    closeModal();
    toast('Puedes volver a abrir la guía en cualquier momento desde el botón "Guía interactiva".');
  };

  s.querySelector('#tour-action-btn')?.addEventListener('click', () => {
    store.set('admin_tour_seen', true);
    current.runAction();
  });

  s.querySelector('#tour-prev-btn')?.addEventListener('click', () => {
    agenciaIniciarTour(step - 1);
  });

  s.querySelector('#tour-next-btn')?.addEventListener('click', () => {
    agenciaIniciarTour(step + 1);
  });

  s.querySelector('#tour-finish-btn')?.addEventListener('click', () => {
    store.set('admin_tour_seen', true);
    closeModal();
    toast('Recorrido terminado.');
  });
}
function agenciaLogoHtml(a) {
  const logo = a?.logo;
  if (typeof logo === 'string' && (/^data:image\/(png|jpeg|webp);base64,[a-zA-Z0-9+/=]+$/.test(logo) || /^\/assets\/[\w./-]+\.(png|jpg|jpeg|webp)$/.test(logo))) {
    return `<img class="agency-logo-img" src="${esc(logo)}" alt="Logo de ${esc(a.nombre || 'empresa')}" loading="lazy">`;
  }
  return esc((a?.nombre || a?.name || 'E').slice(0,1).toUpperCase());
}
/* Administrar subcuenta (2.1.9): página propia con el esqueleto de Mi perfil.
   Izquierda: identidad y acciones. Derecha: Cobros y fecha de corte, Datos, Personas, Actividad y Estado. */
function agenciaDetalle(a) { if (a) go('/agencia/subcuenta/' + a.id); }
function agenciaFechaLarga(v) {
  if (!v) return 'Sin fecha';
  const [y, m, dd] = String(v).slice(0, 10).split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, dd)).toLocaleDateString('es-VE', {day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC'});
}
V.agencyAccount = {
  need: () => Promise.all([cargarAgencia(), cargarActividadAgencia()]),
  render() {
    if (!esSuperAdmin()) return agencyRouteDenied();
    if (!AGENCY_ACCOUNTS) return launcherFrame('agencia', '<p class="agency-empty" role="status">Cargando la subcuenta…</p>');
    const a = AGENCY_ACCOUNTS.find(x => String(x.id) === String(R.id));
    if (!a) return launcherFrame('agencia', `<section class="panel"><p class="empty"><b>No encontramos esa subcuenta</b>Puede que ya no exista o que no tengas acceso.<br><a class="btn" href="${href('/agencia')}">Volver a subcuentas</a></p></section>`);
    const st = agenciaEstado(a), d = agenciaVence(a), activa = st === 'activa';
    const estadoTx = {activa: 'Activa', inactiva: 'Suspendida', pendiente: 'Pendiente'}[st];
    const corteCls = d === null ? '' : d <= 7 ? 'is-bad' : d <= AGENCIA_UMBRAL_VENCE ? 'is-warn' : 'is-ok';
    const dato = (k, v) => `<div><dt>${k}</dt><dd>${v}</dd></div>`;
    const logs = (AGENCY_AUDIT_LOGS || []).filter(l => [String(a.id), a.nombre, a.subcuenta, a.codigo].includes(String(l.objeto ?? l.entidad ?? ''))).slice(0, 4);
    const usuarios = Number(a.usuarios || 0), activos = Number(a.usuariosActivos ?? a.usuarios ?? 0);
    const seccion = (ic, t, desc, cuerpo, acts = '', mobileOpen = false) => `<section class="panel pf-sec agency-section">
      <h2 class="agency-section-heading"><button class="agency-section-toggle" type="button" aria-expanded="${mobileOpen}" aria-controls="agency-section-${ic}"><span class="pf-sec-ic">${icon(ic)}</span><span>${t}</span>${icon('chevR')}</button></h2>
      <div class="agency-section-content" id="agency-section-${ic}">${secH(ic, t, desc, acts)}${cuerpo}</div>
    </section>`;
    const accion = l => l.accionTexto && !/^[a-z_.]+$/.test(l.accionTexto) ? l.accionTexto : accionLegible(l.accion || l.accionTexto);
    const contenido = `<div class="pf agency-account-page">${head('Subcuentas', 'Administrar ' + esc(a.nombre || a.name), esc(a.subcuenta || ''), `<a class="btn" href="${href('/agencia')}">${icon('chevL')}<span class="erp-mobile-back-label">Volver</span><span class="erp-desktop-back-label">Volver a subcuentas</span></a>`)}
      <div class="pf-grid">
        <aside class="panel pf-card" aria-label="Identidad de la subcuenta">
          <div class="pf-avatar pf-avatar-sq">${agenciaLogoHtml(a)}</div>
          <h2 class="pf-name">${esc(a.nombre || a.name)}</h2>
          <p class="pf-mail">${esc(a.subcuenta || '')}</p>
          <span class="agency-status agency-status-${st} pf-role">${estadoTx}</span>
          <div class="pf-photo-acts"><button type="button" class="btn btn-cta" data-acc-abrir ${activa ? '' : 'disabled title="Actívala para entrar"'}>Ir a subcuenta ${icon('chevR')}</button></div>
          <dl class="pf-meta">${dato('Código', esc(a.codigo || 'Sin código'))}${dato('Rubro', esc(a.rubro || 'Sin rubro'))}${dato('Moneda', esc(a.moneda || 'USD'))}${dato('Creada', esc(a.fechaCreacion || '—'))}${dato('Último acceso', esc(a.ultimoAcceso || 'Sin registros'))}</dl>
        </aside>
        <div class="pf-main">
          ${seccion('coins', 'Cobros y fecha de corte', 'Lo que te paga esta subcuenta y hasta cuándo tiene la licencia.',
            `<div class="acc-corte ${corteCls}"><span class="acc-corte-ic" aria-hidden="true">${icon('calendar')}</span><div class="acc-corte-tx"><small>Fecha de corte</small><b>${esc(agenciaFechaLarga(a.vence))}</b><span>${esc(a.vence ? agenciaVenceTexto(a) : 'Sin fecha: no recibirás avisos de vencimiento')}</span></div></div>${agenciaCobrosResumenHtml(a)}`,
            esMaster() ? `<button type="button" class="btn btn-sm btn-cta" data-acc-cobros>${icon('edit')}Editar cobros y corte</button>` : '', true)}
          ${seccion('split', 'Tipo de cuenta', 'Qué tipo de cliente es, qué vende y cómo cobra. Arma su tablero inicial.',
            a.perfil ? `<dl class="acc-datos">${dato('Cliente', esc(perfilEt('tipoCliente', a.perfil.tipoCliente)))}${dato('Vende', esc(perfilEt('negocio', a.perfil.negocio)))}${dato('Cobra', esc(perfilEt('cobro', a.perfil.cobro) + (a.perfil.frecuencia ? ' · ' + (FRECUENCIAS_P.find(x => x[0] === a.perfil.frecuencia)?.[1] || '').toLowerCase() : '')))}${dato('Día de cobro', a.perfil.diaCobro ? 'Día ' + a.perfil.diaCobro : 'Sin día fijo')}${dato('Factura', a.perfil.factura ? 'Sí emite' : 'No emite')}</dl>` : '<p class="pf-text acc-vacio">Todavía no definiste el tipo de cuenta. Defínelo para que su tablero arranque con las cifras correctas.</p>',
            `<button type="button" class="btn btn-sm ${a.perfil ? '' : 'btn-cta'}" data-acc-tipo>${icon('edit')}${a.perfil ? 'Editar tipo' : 'Definir tipo'}</button>`)}
          ${seccion('briefcase', 'Datos de la empresa', 'Cómo se identifica la subcuenta en la agencia y en los informes.',
            `<dl class="acc-datos">${dato('Empresa', esc(a.nombre || '—'))}${dato('Subcuenta', esc(a.subcuenta || '—'))}${dato('Plan', esc(a.plan || 'Sin plan'))}${dato('Código', esc(a.codigo || '—'))}${dato('Rubro', esc(a.rubro || '—'))}${dato('Moneda', esc(a.moneda || 'USD'))}<div class="agency-only-mobile"><dt>Creada</dt><dd>${esc(a.fechaCreacion || '—')}</dd></div><div class="agency-only-mobile"><dt>Último acceso</dt><dd>${esc(a.ultimoAcceso || 'Sin registros')}</dd></div>${a.notas ? `<div class="pf-wide"><dt>Notas</dt><dd>${esc(a.notas)}</dd></div>` : ''}</dl>`,
            `<button type="button" class="btn btn-sm" data-acc-editar>${icon('edit')}Editar datos</button>`)}
          ${seccion('sidebar', 'Módulos', 'Qué módulos tiene esta subcuenta. Lo apagado aquí no lo ve nadie en ella, ni siquiera desde Personalizar.',
            agenciaModulosResumen(a),
            `<div class="row"><button type="button" class="btn btn-sm" data-acc-modulos>${icon('edit')}Elegir módulos</button>
              <button type="button" class="btn btn-sm" data-acc-flujo-firma>Automatización de firma</button></div>`)}
          ${a.formatoVenta === 'streamingnet' ? seccion('upload', 'Clientes de StreamingNet', 'Trae su planilla de clientes. Los que ya están se completan, sin duplicarlos ni borrar nada.', '', `<button type="button" class="btn btn-sm" data-acc-clientes-sn>${icon('upload')}Migrar clientes</button>`)
            + seccion('split', 'Productos duplicados', 'Busca productos repetidos y nombres que trajo la planilla, y los une con tu lista. No cambia montos ni cobros, y se puede deshacer.', '', `<button type="button" class="btn btn-sm" data-acc-productos-sn>${icon('split')}Unir productos duplicados</button>`) : ''}
          ${seccion('video', 'Videollamadas', 'Google Meet para el botón de videollamada del chat.', '<div data-meet-caja><p class="bx-help" role="status">Cargando…</p></div>')}
          ${seccion('team', 'Personas', 'Quién entra a esta subcuenta y con qué rol.',
            `<div class="acc-stats"><div><b>${NI.format(usuarios)}</b><small>${usuarios === 1 ? 'usuario' : 'usuarios'}</small></div><div><b>${NI.format(activos)}</b><small>con acceso</small></div><div><b>${NI.format(Math.max(0, usuarios - activos))}</b><small>sin acceso</small></div></div>`,
            `<button type="button" class="btn btn-sm" data-acc-personas>${icon('users')}Administrar usuarios</button>`)}
          ${seccion('shield', 'Actividad reciente', 'Lo último que cambió en esta subcuenta.',
            logs.length ? `<ol class="security-list acc-log">${logs.map(l => `<li><button type="button" class="security-item" data-log="${esc(l.id)}"><span class="security-dot ${ACCIONES_CRITICAS.test(String(l.accion)) ? 'is-crit' : ''}" aria-hidden="true"></span><span class="security-tx"><b>${esc(accion(l))}</b><small>${esc(l.admin || l.actor || 'Sistema')}</small></span><time>${haceCuanto(l.at || l.fecha)}</time></button></li>`).join('')}</ol>` : '<p class="pf-text acc-vacio">Sin movimientos recientes en esta subcuenta.</p>',
            `<a class="btn btn-sm" href="${href('/agencia/actividad')}">Ver registro completo</a>`)}
          ${seccion('pause', 'Estado de la subcuenta', activa ? 'Activa: su equipo puede entrar y operar.' : st === 'pendiente' ? 'Pendiente: espera tu aprobación para empezar a operar.' : 'Suspendida: su equipo puede entrar, pero solo ve el aviso de suspensión.',
            `<div class="pf-row"><div class="pf-row-tx"><b>${activa ? 'Suspender subcuenta' : 'Reactivar subcuenta'}</b><small>${activa ? 'Cierra las sesiones de su equipo y pausa sus contratos enviados. Sus datos se conservan.' : 'Abre el acceso a su equipo con los datos que ya tiene.'}</small></div><button type="button" class="btn btn-sm ${activa ? 'btn-danger' : 'btn-cta'}" data-acc-estado>${activa ? 'Suspender' : 'Reactivar'}</button></div>`)}
          ${esMaster() ? seccion('warn', 'Eliminar subcuenta', 'Borra la subcuenta y todos sus datos. No se puede deshacer.',
            `<div class="pf-row"><div class="pf-row-tx"><b>Eliminar subcuenta</b><small>Se borran sus usuarios, ventas, cobros, facturas, contratos, reportes, widgets y la conexión con la cuenta. Si solo quieres cerrar el acceso, usa «Desactivar».</small></div><button type="button" class="btn btn-sm btn-danger" data-acc-borrar>Eliminar subcuenta</button></div>`) : ''}
        </div>
      </div></div>`;
    return launcherFrame('agencia', contenido);
  },
  mounted(root) {
    const a = AGENCY_ACCOUNTS?.find(x => String(x.id) === String(R.id)); if (!a) return;
    root.querySelectorAll('.agency-section-toggle').forEach(button => {
      button.onclick = () => button.setAttribute('aria-expanded', String(button.getAttribute('aria-expanded') !== 'true'));
    });
    root.querySelector('[data-acc-abrir]')?.addEventListener('click', () => abrirCuentaAgencia(a.id));
    meetPintar(root.querySelector('[data-meet-caja]'), a.id); // 2.50.12
    root.querySelector('[data-acc-cobros]')?.addEventListener('click', () => agenciaCobrosEditar(a));
    root.querySelector('[data-acc-editar]')?.addEventListener('click', () => agenciaCuentaEditar(a));
    root.querySelector('[data-acc-tipo]')?.addEventListener('click', () => perfilEditar(a));
    root.querySelector('[data-acc-personas]')?.addEventListener('click', () => agenciaUsuarios(a.id, AGENCY_ACCOUNTS || []));
    root.querySelector('[data-acc-modulos]')?.addEventListener('click', () => agenciaModulosEditar(a));
    root.querySelector('[data-acc-clientes-sn]')?.addEventListener('click', () => agenciaClientesStreamingNet(a)); // 2.50.21
    root.querySelector('[data-acc-productos-sn]')?.addEventListener('click', () => agenciaUnirProductos(a)); // 2.50.25
    root.querySelector('[data-acc-flujo-firma]')?.addEventListener('click', () => agenciaFlujoFirma(a));
    root.querySelector('[data-acc-estado]')?.addEventListener('click', () => agenciaCambiarEstado(a, agenciaEstado(a) === 'activa' ? 'inactiva' : 'activa'));
    root.querySelector('[data-acc-borrar]')?.addEventListener('click', () => agenciaBorrarSubcuenta(a));
    root.querySelectorAll('[data-log]').forEach(b => b.onclick = () => fichaForenseAuditoria(b.dataset.log));
  },
};
/* 2.35.0 · Interruptor maestro de módulos por subcuenta (Agencia). Grupos y submódulos; Inicio, Personalizar, Usuarios, Ajustes y Ayuda siempre quedan. */
const AG_MOD_FIJOS = ['centro', 'personalizar', 'usuarios', 'conexiones', 'ayuda'];
/* 2.50.15 · Funciones opcionales que viven dentro de otro módulo: tienen interruptor, pero no entrada en el menú. */
const AG_MOD_EXTRAS = {etapasPipeline: {g: 'clientes', name: 'Pipeline de 8 etapas', desc: 'Dentro de Oportunidades: llamadas agendadas, asistencia, historial de etapas y resumen del embudo'}};
const agModDe = k => MODS[k] || AG_MOD_EXTRAS[k];
const agenciaModulosGrupos = () => Object.keys(GRUPOS).map(g => [g, [...Object.keys(MODS), ...Object.keys(AG_MOD_EXTRAS)].filter(k => agModDe(k).g === g && !agModDe(k).dentro && !AG_MOD_FIJOS.includes(k))]).filter(([, ids]) => ids.length);
function agenciaModulosResumen(a) {
  const off = a.modulosApagados || [], grupos = agenciaModulosGrupos();
  const total = grupos.reduce((n, [, ids]) => n + ids.length, 0), apagados = grupos.reduce((n, [, ids]) => n + ids.filter(k => off.includes(k)).length, 0);
  const chips = grupos.map(([g, ids]) => { const on = ids.filter(k => !off.includes(k)).length; return `<li class="agm-chip ${on === 0 ? 'is-off' : on < ids.length ? 'is-part' : ''}"><span class="mdm-ic" style="--c:${GRUPOS[g].c}">${icon(GRUPOS[g].icon)}</span>${esc(GRUPOS[g].name)}<small>${on === ids.length ? 'Todo' : on === 0 ? 'Apagado' : on + ' de ' + ids.length}</small></li>`; }).join('');
  return `<div class="acc-stats"><div><b>${NI.format(total - apagados)}</b><small>encendidos</small></div><div><b>${NI.format(apagados)}</b><small>apagados</small></div></div><ul class="agm-chips">${chips}</ul>`;
}
function agenciaModulosEditar(a) {
  const off = new Set(a.modulosApagados || []);
  const grupos = agenciaModulosGrupos();
  const s = openModal(modalHead('Módulos de ' + esc(a.nombre || a.name), 'Enciende o apaga grupos completos o módulos sueltos. Lo apagado desaparece del menú, del Inicio, de la búsqueda y del servidor para todos en esta subcuenta.') +
    `<div class="agm-mods">${grupos.map(([g, ids]) => `<fieldset class="agm-g" data-agm-g="${g}"><legend class="pz-mod agm-gh"><span><b><span class="mdm-ic" style="--c:${GRUPOS[g].c}">${icon(GRUPOS[g].icon)}</span>${esc(GRUPOS[g].name)}</b><small>Todo el grupo</small></span><span class="pz-sw"><input type="checkbox" role="switch" data-agm-grupo="${g}" aria-label="Grupo ${esc(GRUPOS[g].name)}"><i aria-hidden="true"></i></span></legend>
      ${ids.map(id => `<label class="pz-mod agm-m"><span><b>${esc(agModDe(id).name)}</b><small>${esc(agModDe(id).desc)}</small></span><span class="pz-sw"><input type="checkbox" role="switch" data-agm="${id}" ${off.has(id) ? '' : 'checked'}><i aria-hidden="true"></i></span></label>`).join('')}</fieldset>`).join('')}
      <p class="bx-help">Siempre encendidos: Inicio, Personalizar, Usuarios, Ajustes y Ayuda.</p></div>
    <p class="fld-err" role="alert"></p><div class="form-ft"><button class="btn" type="button" data-close>Cancelar</button><button class="btn btn-cta" type="button" data-agm-ok>Guardar módulos</button></div>`, {wide: true});
  const sync = () => s.querySelectorAll('[data-agm-g]').forEach(f => { const hs = [...f.querySelectorAll('[data-agm]')], on = hs.filter(h => h.checked).length, gs = f.querySelector('[data-agm-grupo]'); gs.checked = on > 0; gs.indeterminate = on > 0 && on < hs.length; f.classList.toggle('is-off', on === 0); });
  s.querySelectorAll('[data-agm-grupo]').forEach(gs => gs.onchange = () => { gs.closest('[data-agm-g]').querySelectorAll('[data-agm]').forEach(h => h.checked = gs.checked); sync(); });
  // 2.37.0 · Al encender Contratos se elige la plantilla de contrato de la subcuenta (y los datos fijos que pida).
  const conv = s.querySelector('[data-agm="convenios"]'), pl = document.createElement('div');
  pl.className = 'agm-pl'; pl.dataset.agmPl = ''; conv?.closest('label')?.after(pl);
  let PL = {plantilla: null, plantillas: []};
  const plPintar = () => {
    const sel = PL.plantilla?.id || '', op = PL.plantillas.find(x => x.id === (pl.querySelector('select')?.value ?? sel)) || PL.plantillas.find(x => x.id === sel);
    const datos = PL.plantilla?.datos || {};
    pl.innerHTML = `<label class="fld">Plantilla de contrato<select data-agm-plantilla><option value="">Elige la plantilla…</option>${PL.plantillas.map(x => `<option value="${esc(x.id)}" ${x.id === (op?.id || '') ? 'selected' : ''}>${esc(x.nombre)}</option>`).join('')}</select></label>
      ${(op?.datos || []).map(dd => `<label class="fld">${esc(dd.nombre)}<input data-agm-dato="${esc(dd.clave)}" maxlength="80" value="${esc(datos[dd.clave] || '')}"></label>`).join('')}
      <p class="bx-help">Cada subcuenta firma con su propio contrato. ${op?.datos?.length ? 'Estos datos van en todos sus contratos.' : ''}</p>`;
    pl.querySelector('select').onchange = plPintar;
  };
  const plVer = () => { pl.hidden = !conv?.checked; };
  // 2.50.21 · Formulario de «Venta ganada» de esta subcuenta.
  const ven = s.querySelector('[data-agm="ventas"]'), fv = document.createElement('div'); fv.className = 'agm-pl'; ven?.closest('label')?.after(fv);
  const fvPintar = r => { fv.innerHTML = `<label class="fld">Formulario de venta ganada<select data-agm-formato>${(r.formatosVenta || []).map(x => `<option value="${esc(x.id)}" ${x.id === r.formatoVenta ? 'selected' : ''}>${esc(x.nombre)}</option>`).join('')}</select></label><p class="bx-help">Los datos que se piden al registrar una venta en esta subcuenta.</p>`; fv.querySelector('select').onchange = e => { e.target.dataset.cambio = '1'; }; };
  agoraApi('agency/accounts/modulos?id=' + a.id).then(r => { PL = {plantilla: r.plantilla || null, plantillas: r.plantillas || []}; plPintar(); fvPintar(r); }).catch(() => { pl.innerHTML = '<p class="bx-help">No se pudo leer la plantilla de contrato.</p>'; });
  s.querySelectorAll('[data-agm]').forEach(h => h.onchange = () => { sync(); plVer(); });
  s.querySelectorAll('[data-agm-grupo]').forEach(gs => gs.addEventListener('change', plVer));
  sync(); plVer();
  s.querySelector('[data-agm-ok]').onclick = async e => {
    const b = e.currentTarget, apagados = [...s.querySelectorAll('[data-agm]')].filter(h => !h.checked).map(h => h.dataset.agm);
    const body = {id: a.id, apagados}, err = s.querySelector('.fld-err');
    if (conv?.checked) {
      const id = pl.querySelector('[data-agm-plantilla]')?.value || '';
      if (!id) { err.textContent = 'Elige la plantilla de contrato que usará esta subcuenta.'; pl.querySelector('select')?.focus(); return; }
      body.plantilla = {id, datos: Object.fromEntries([...pl.querySelectorAll('[data-agm-dato]')].map(i => [i.dataset.agmDato, i.value.trim()]))};
    }
    const fmt = fv.querySelector('[data-agm-formato]'); if (fmt?.dataset.cambio) body.formatoVenta = fmt.value;
    busy(b, true, 'Guardando…');
    try {
      const r = await agoraApi('agency/accounts/modulos', {method: 'PUT', body});
      a.modulosApagados = r.apagados || apagados; busy(b, false); closeModal();
      await Promise.all([cargarAgencia(), cargarActividadAgencia(), bootEspacio()]).catch(() => {});
      repaint(); toast('Módulos de la subcuenta guardados.');
    } catch (x) { busy(b, false); s.querySelector('.fld-err').textContent = x.message || 'No se pudo guardar.'; }
  };
}
async function agenciaFlujoFirma(a) {
  const ruta = 'agency/accounts/flujo-firma';
  const m = openModal(modalHead('Automatización de firma', esc(a.nombre || a.name))
    + '<p data-flujo-estado role="status">Cargando flujos de la subcuenta…</p>');
  const estado = m.querySelector('[data-flujo-estado]');
  let data = {flujos: []}, errorFlujos = '';
  try { data = await agoraApi(ruta + '?id=' + encodeURIComponent(a.id)); }
  catch (e) { errorFlujos = e.message || 'No se pudo leer la lista de flujos.'; }
  estado.outerHTML = `<form class="form" data-flujo-firma>
    <label class="fld">Flujo de firma<select name="flujo"><option value="">Desactivado</option>
    ${data.flujos.map(f => `<option value="${esc(f.id)}" ${f.id === data.flujo ? 'selected' : ''}>${esc(f.nombre)}</option>`).join('')}</select></label>
    ${errorFlujos ? `<p class="fld-err" role="status">${esc(errorFlujos)} Aún puedes enviar una muestra.</p>` : ''}
    ${data.flujo && !data.flujos.some(f => f.id === data.flujo) ? `<p class="bx-help">${esc(data.nombre)} ya no aparece entre los flujos publicados.</p>` : ''}
    <label class="fld" data-flujo-url>Dirección del disparador entrante
      <input name="disparador" type="password" maxlength="350" autocomplete="off" placeholder="Pega la dirección del flujo elegido">
      <small class="hint">Si estás preparando el flujo, pega la dirección de su borrador y envía una muestra para mapear «correo» y «enlace».</small>
    </label>
    <div><button class="btn btn-sm" type="button" data-flujo-muestra disabled>Enviar muestra para mapeo</button>
    <p class="hint" data-muestra-estado role="status"></p></div>
    <p class="fld-err" role="alert"></p>
    <div class="form-ft"><button class="btn" type="button" data-close>Cancelar</button><button class="btn btn-cta" type="submit">Guardar automatización</button></div>
  </form>`;
  const form = m.querySelector('form'), flujo = form.elements.flujo, disparador = form.elements.disparador;
  const muestra = form.querySelector('[data-flujo-muestra]'), aviso = form.querySelector('[data-muestra-estado]');
  const guardar = form.querySelector('[type=submit]');
  let enviando = false;
  const sync = () => {
    disparador.required = !!flujo.value && flujo.value !== data.flujo;
    disparador.placeholder = flujo.value && flujo.value === data.flujo ? 'Dirección guardada. Pega otra para cambiarla.' : 'Pega la dirección del disparador';
    muestra.disabled = enviando || !disparador.value.trim();
    guardar.disabled = enviando || !!errorFlujos;
  };
  flujo.onchange = sync;
  disparador.oninput = () => { aviso.textContent = ''; sync(); }; sync();
  muestra.onclick = async () => {
    enviando = true; disparador.disabled = true; sync();
    aviso.textContent = 'Enviando muestra…';
    try {
      await agoraApi(ruta, {method: 'POST', body: {id: a.id, disparador: disparador.value.trim()}});
      aviso.textContent = 'Muestra aceptada. Vuelve al disparador y busca la solicitud más reciente para mapearla.';
    } catch (e) { aviso.textContent = e.message; }
    finally { enviando = false; disparador.disabled = false; sync(); }
  };
  form.onsubmit = async ev => {
    ev.preventDefault();
    if (errorFlujos || enviando) return;
    const b = form.querySelector('[type=submit]'), err = form.querySelector('.fld-err');
    err.textContent = ''; busy(b, true, 'Guardando…');
    try {
      await agoraApi(ruta, {method: 'PUT', body: {id: a.id, flujo: flujo.value, disparador: disparador.value.trim()}});
      closeModal(); toast(flujo.value ? 'Automatización de firma guardada.' : 'Automatización de firma desactivada.');
    } catch (e) { busy(b, false); err.textContent = e.message; }
  };
}
function agenciaDetalleModal(a) {
  const modal = openModal(modalHead('Administrar ' + esc(a.nombre || a.name), esc(a.subcuenta || a.name)) +
  `<div class="form"><p class="dialog-copy">Configura la identidad y los accesos de esta subcuenta.</p><p class="dialog-copy">Código: <strong style="font-family:monospace;letter-spacing:0.04em">${esc(a.codigo||'Sin asignar')}</strong> · Rubro: ${esc(a.rubro||'Otro')} · Moneda: ${esc(a.moneda||'USD')}${window.__DEMO__?' · Datos de demostración':''}</p>${agenciaCobrosResumenHtml(a)}<p class="dialog-copy">Plan: ${esc(a.plan || 'Sin configurar')} · ${esc(agenciaVenceTexto(a))} · ${Number(a.usuarios || 0)} usuarios · Último acceso: ${esc(a.ultimoAcceso || 'sin registros')}</p><div class="form-ft" style="justify-content:flex-start;flex-wrap:wrap"><button type="button" class="btn" id="ag-editar">Editar empresa</button><button type="button" class="btn" id="ag-personas">Administrar usuarios</button>${esMaster() ? `<button type="button" class="btn" id="ag-cobros">${icon('coins')}Cobros y servicios</button>` : ''}${esMaster() || esSuperAdmin() ? `<button type="button" class="btn ${agenciaEstado(a) === 'activa' ? 'btn-danger' : ''}" id="ag-estado">${agenciaEstado(a) === 'activa' ? 'Suspender' : 'Reactivar'}</button>` : ''}<button type="button" class="btn btn-cta" id="ag-abrir" ${agenciaEstado(a) === 'activa' ? '' : 'disabled'}>Entrar</button></div></div>`);
  modal.querySelector('#ag-estado')?.addEventListener('click', () => agenciaCambiarEstado(a, agenciaEstado(a) === 'activa' ? 'inactiva' : 'activa'));
  modal.querySelector('#ag-editar').onclick = () => agenciaCuentaEditar(a);
  modal.querySelector('#ag-cobros')?.addEventListener('click', () => agenciaCobrosEditar(a));
  modal.querySelector('#ag-personas').onclick = () => agenciaUsuarios(a.id, AGENCY_ACCOUNTS || []);
  modal.querySelector('#ag-abrir').onclick = () => abrirCuentaAgencia(a.id);
}
