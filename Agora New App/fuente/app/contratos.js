/* © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt. */
"use strict";
/* Ágora · módulo contratos. Fuente de public_html/assets/agora-app.js: se edita aquí y luego python3 tools/unir-app.py. */


/* ---------- Contratos ---------- */
V.contratos = {
  need: () => DATA.contratos ? Promise.resolve() : loadContratos(),
  render() {
    if (this.error) return head(esStreamingNet() ? 'Contratos de servicios' : 'Convenios de pago', 'Contratos') + failed(this.error);
    if (!DATA.contratos) return loading('Convenios de pago');
    const st = state.contratos, all = DATA.contratos;
    const n = e => all.filter(c => c.estado === e).length;
    const enviados = n('ENVIADO') + n('FIRMADO') + n('REVOCADA');
    const mes = new Date().toISOString().slice(0, 7);
    const firmMes = all.filter(c => c.estado === 'FIRMADO' && String(c.creado_en).slice(0, 7) === mes).length;
    const q = norm(st.q);
    const nk = e => all.filter(c => ctEstado(c.estado, c.visto) === e).length; // 2.38.2 · Enviado (sin abrir) y Visto por separado
    const pasa = c => !st.estado || (st.estado === 'PORFIRMAR' ? c.estado === 'ENVIADO' : ctEstado(c.estado, c.visto) === st.estado);
    let rows = all.filter(c => pasa(c) && (!q || norm(c.cliente + ' ' + c.correo).includes(q)));
    rows = sortRows(rows, st);
    const per = erpPagina(25), page = rows.slice(st.p * per, st.p * per + per);
    const acts = can('editar') ? `<a class="btn btn-cta" href="${href('/contratos/nuevo')}">${icon('plus')}${nuevoContratoTxt()}</a>` : '';
    const lede = ME.rol === 'ADMIN' ? 'Todos los convenios de la subcuenta, del más reciente al más antiguo.' : 'Ves solo los convenios que tienes asignados.';
    if (!all.length) return head(esStreamingNet() ? 'Contratos de servicios' : 'Convenios de pago', 'Contratos', lede, acts) + panel('Aún no hay contratos', '', `<p class="empty"><b>${esStreamingNet() ? 'Todavía no hay contratos' : 'Todavía no hay convenios'}</b>${can('editar') ? `Crea el primero con «${nuevoContratoTxt()}» y elige un contacto de la cuenta.` : 'Cuando te asignen uno, aparecerá aquí.'}${can('editar') ? `<br><a class="btn btn-cta" href="${href('/contratos/nuevo')}">${icon('plus')}${nuevoContratoTxt()}</a>` : ''}</p>`);
    const cols = [
      {k: 'cliente', l: 'Cliente', sort: 1, f: (v, r) => `<span class="who-cell"><b>${esc(v)}</b><small>${esc(r.correo)}</small></span>`},
      {k: 'estado', l: 'Estado', sort: 1, f: (v, r) => chip(v, r.visto)},
      {k: 'version', l: 'Versión', n: 1, sort: 1, f: v => int(v)},
      {k: 'creado_en', l: 'Creado', sort: 1, f: v => `<span title="${esc(fstamp(v))}">${esc(fdate(v))}</span>`},
      {k: 'uid', l: '', cls: 'act', f: () => icon('chevR')},
    ];
    return head('Convenios de pago', 'Contratos', lede, acts)
      + `<div class="grid g4">
        ${metric('Todos', int(all.length), `${int(clientes().length)} cliente${clientes().length === 1 ? '' : 's'}`, {filter: '', on: !st.estado})}
        ${metric('Por firmar', int(n('ENVIADO')), nk('VISTO') ? `${int(nk('VISTO'))} ya lo abrieron` : 'Enviados, con el enlace del cliente', {filter: 'PORFIRMAR', on: st.estado === 'PORFIRMAR'})}
        ${metric('Firmados', int(n('FIRMADO')), `${pct(enviados ? n('FIRMADO') / enviados : null)} de lo enviado · ${int(firmMes)} de este mes`, {filter: 'FIRMADO', on: st.estado === 'FIRMADO'})}
        ${metric('Borradores', int(n('BORRADOR')), n('REVOCADA') ? `${int(n('REVOCADA'))} revocado${n('REVOCADA') === 1 ? '' : 's'}` : 'Sin enviar todavía', {filter: 'BORRADOR', on: st.estado === 'BORRADOR'})}
      </div>`
      + `<section class="panel mt"><div class="tools">${searchFld(st.q, 'Nombre o correo del cliente')}
          ${seg('estado', [['', 'Todos', all.length], ['BORRADOR', 'Borradores', nk('BORRADOR')], ['ENVIADO', 'Enviados', nk('ENVIADO')], ['VISTO', 'Vistos', nk('VISTO')], ['FIRMADO', 'Firmados', nk('FIRMADO')], ['REVOCADA', 'Revocados', nk('REVOCADA')]], st.estado, 'Filtrar por estado')}
          ${st.q || st.estado ? '<button class="btn clear" type="button" data-clear>Quitar filtros</button>' : ''}</div>
        <div id="region">${table(cols, page, {sortKey: st.sk, sortDir: st.sd, rowHref: r => '/contratos/' + r.uid, empty: '<b>Ningún contrato coincide con la búsqueda o el filtro</b>Prueba con otro nombre o quita los filtros.<br><button class="btn btn-sm" type="button" data-clear>Quitar filtros</button>'})}${pager(st, rows.length, per)}</div></section>`;
  },
};

/* ---------- Contactos (nuevo) ---------- */
V.contactos = {
  need: () => DATA.contratos ? Promise.resolve() : loadContratos(),
  render() {
    const st = state.contactos, puedeBuscar = can('editar');
    if (!puedeBuscar && st.tab === 'agora') st.tab = 'clientes';
    const lede = 'Las personas con convenio y los contactos de la cuenta. Desde aquí abres sus convenios o creas uno nuevo.';
    const tabs = puedeBuscar ? `<div class="mb">${seg('ctab', [['clientes', 'Con convenio'], ['agora', 'Buscar en la cuenta']], st.tab, 'Vista de contactos')}</div>` : '';
    if (this.error) return head('Convenios', 'Personas con convenio', lede) + failed(this.error);
    if (!DATA.contratos) return loading('Directorio');
    return head('Convenios', 'Personas con convenio', lede) + tabs + (st.tab === 'agora' ? this.agora() : this.clientes());
  },
  clientes() {
    const st = state.contactos, list = clientes(), q = norm(st.q);
    const firm = list.filter(c => c.n.FIRMADO).length, pend = list.filter(c => c.n.ENVIADO).length, solo = list.filter(c => c.total === c.n.BORRADOR).length;
    let rows = list.filter(c => !q || norm(c.nombre + ' ' + c.correo).includes(q)).map(c => ({...c, firmados: c.n.FIRMADO, pendientes: c.n.ENVIADO}));
    rows = sortRows(rows, st);
    const per = erpPagina(25), page = rows.slice(st.p * per, st.p * per + per);
    const cols = [
      {k: 'nombre', l: 'Cliente', sort: 1, f: (v, r) => `<span class="who-cell"><b>${esc(v)}</b><small>${esc(r.correo)}</small></span>`},
      {k: 'total', l: 'Convenios', n: 1, sort: 1, f: int},
      {k: 'firmados', l: 'Firmados', n: 1, sort: 1, f: int},
      {k: 'pendientes', l: 'Por firmar', n: 1, sort: 1, f: v => v ? `<b class="strong">${int(v)}</b>` : '0'},
      {k: 'estado', l: 'Último estado', f: v => chip(v)},
      {k: 'ultimo', l: 'Último convenio', sort: 1, f: v => `<span title="${esc(fstamp(v))}">${esc(when(v))}</span>`},
      {k: 'k', l: '', cls: 'act', f: (v, r) => `<button class="btn btn-sm" type="button" data-ficha="${esc(r.k)}">${icon('user')}<span>Ficha</span></button>${can('editar') ? `<button class="btn btn-sm btn-tint" type="button" data-nuevo-ficha="${esc(r.uid)}">${icon('plus')}<span>Convenio</span></button>` : ''}`},
    ];
    if (!list.length) return `<section class="panel">` + `<p class="empty"><b>Todavía no hay personas con convenio</b>${can('editar') ? `Busca un contacto en la cuenta y crea su primer convenio.<br><button class="btn btn-cta" type="button" data-tab="agora">${icon('search')}Buscar en la cuenta</button>` : ''}</p></section>`; /* 2.41.0 · sin repetir el título de la pantalla */
    return `<div class="grid g4">
        ${metric('Personas con convenio', int(list.length), `${int((DATA.contratos || []).length)} convenios en total`)}
        ${metric('Con convenio firmado', int(firm), pct(list.length ? firm / list.length : null) + ' de las personas')}
        ${metric('Con firma pendiente', int(pend), 'Tienen un enlace por firmar')}
        ${metric('Solo borradores', int(solo), 'Aún no se les envía nada')}
      </div>
      <section class="panel mt"><div class="tools">${searchFld(st.q, 'Nombre o correo')}${st.q ? '<button class="btn clear" type="button" data-clear>Quitar filtros</button>' : ''}</div>
      <div id="region">${table(cols, page, {sortKey: st.sk, sortDir: st.sd, empty: '<b>Nadie coincide con la búsqueda</b>Prueba con otro nombre o correo.<br><button class="btn btn-sm" type="button" data-clear>Quitar filtros</button>'})}${pager(st, rows.length, per)}</div>
      <p class="src">Sale de tus convenios${ME.rol === 'ADMIN' ? '' : ' asignados'}, agrupados por correo. Para ver a alguien sin convenio, búscalo en la cuenta.</p></section>`;
  },
  agora() {
    const st = state.contactos, res = st.resultados;
    const cols = [
      {k: 'nombre', l: 'Nombre', f: (v, r) => `<span class="who-cell"><b>${esc(v || 'Sin nombre')}</b><small>${esc(r.correo || 'Sin correo')}</small></span>`},
      {k: 'telefono', l: 'Teléfono', f: v => v ? esc(v) : '<span class="muted">—</span>'},
      {k: 'cedula', l: 'Cédula', f: v => v ? esc(v) : '<span class="muted">Sin cédula</span>'},
      {k: 'correo', l: 'Convenios', n: 1, f: v => { const n = convPorCorreo(v).length; return n ? `<button class="lnk-btn" type="button" data-ver-correo="${esc(v)}">${int(n)}</button>` : '0'; }},
      {k: 'id', l: '', cls: 'act', f: (v, r) => `<button class="btn btn-sm btn-cta" type="button" data-crear="${esc(v)}">${icon('plus')}<span>Crear convenio</span></button>`},
    ];
    let body = '';
    if (st.error) body = `<div class="note-gold">${esc(st.error)}</div>`;
    else if (st.buscando) body = `<div style="margin-top:14px"><span class="sk w80"></span><span class="sk w60"></span><span class="sk w80"></span></div>`;
    else if (res) body = (st.aviso ? `<div class="note-gold">${esc(st.aviso)}</div>` : '') + (res.length || !st.aviso ? `<div class="mt">${table(cols, res, {empty: '<b>No hay contactos con esa búsqueda</b>Revisa el nombre o escribe sus datos a mano en «Nuevo convenio».'})}</div>` : '');
    else body = '<p class="src">Escribe al menos dos letras del nombre, el correo o el teléfono.</p>';
    return panel('Buscar en la cuenta', ME.rol === 'ADMIN' ? 'Todos los contactos de la subcuenta.' : 'Solo los contactos que tienes asignados en la cuenta.',
      `<form class="search-row" data-form="buscar-agora" novalidate><label class="fld">Contacto<span class="search-in">${icon('search')}<input type="search" name="consulta" value="${esc(st.consulta)}" placeholder="Nombre, correo o teléfono" autocomplete="off" enterkeyhint="search" autofocus></span></label><button class="btn btn-cta" type="submit">Buscar</button></form>${body}`);
  },
};
const falloTemporalContactos = error => [502, 503, 504, 520, 521, 522, 523, 524].includes(error.status);
async function consultarContactosConvenio(consulta, vigente, enEspera) {
  const epoch = NAV_EPOCH;
  const buscar = () => AG.buscarEnVivo(() => api('ghl/contactos/buscar', {method: 'POST', body: {consulta}}),
    () => epoch === NAV_EPOCH && vigente(), enEspera);
  try { return await buscar(); }
  catch (error) {
    if (!falloTemporalContactos(error)) throw error;
    await new Promise(resolve => setTimeout(resolve, 350));
    checkContext(epoch);
    return buscar();
  }
}
async function buscarAgora(consulta) {
  const st = state.contactos;
  if (st.buscando) return;
  st.consulta = consulta.trim();
  if (st.consulta.length < 2) { st.error = 'Escribe al menos dos letras.'; repaint(); return; }
  st.buscando = true; st.error = ''; st.aviso = ''; repaint();
  try { const d = await consultarContactosConvenio(st.consulta, () => R.view === 'contactos' && state.contactos === st, () => {
    st.aviso = 'Buscando…'; repaint(); // 2.50.5 · sin mencionar la cuota
  }); st.resultados = d.contactos || []; st.aviso = d.aviso || ''; }
  catch (x) { st.aviso = ""; st.error = falloTemporalContactos(x) ? 'La búsqueda no respondió. Pulsa «Buscar» para reintentar.' : x.message; st.resultados = null; }
  st.buscando = false;
  if (R.view === 'contactos' && state.contactos === st) repaint();
}
function fichaCliente(k) {
  const c = clientes().find(x => x.k === k); if (!c) return;
  const lista = [...c.lista].sort((a, b) => String(b.creado_en).localeCompare(String(a.creado_en)));
  const s = openModal(modalHead(esc(c.nombre), esc(c.correo)) + `<div class="grid g3" style="gap:10px">${metric('Convenios', int(c.total))}${metric('Firmados', int(c.n.FIRMADO))}${metric('Por firmar', int(c.n.ENVIADO))}</div>
    <h4 class="h4">Sus convenios</h4><ul class="mini-list">${lista.map(x => `<li><a href="${href('/contratos/' + x.uid)}"><span><b>Versión ${int(x.version)}</b><small>Creado ${esc(fdate(x.creado_en))}</small></span>${chip(x.estado)}</a></li>`).join('')}</ul>
    <div class="form-ft"><button class="btn" type="button" data-close>Cerrar</button>${can('editar') ? `<button class="btn btn-cta" type="button" data-nuevo-ficha="${esc(c.uid)}">${icon('plus')}Nuevo convenio</button>` : ''}</div>`);
  s.querySelectorAll('a').forEach(a => a.addEventListener('click', () => closeModal(true)));
}
/* Abrir Nuevo convenio con el mismo cliente de la ficha. */
function nuevoCon(contacto) {
  state.nuevo = nuevoInicial();
  elegirContacto(contacto);
  closeAll(); go('/contratos/nuevo');
}
let consultaFichaConvenio = 0;
async function conFichaConvenio(boton, leer, alElegir) {
  const solicitud = ++consultaFichaConvenio, origen = R, dialogo = modal;
  const vigente = () => solicitud === consultaFichaConvenio && R === origen && modal === dialogo && boton.isConnected;
  busy(boton, true, 'Leyendo ficha…');
  try {
    const cliente = await leer();
    if (vigente()) alElegir(cliente);
  } catch (x) {
    if (vigente()) toast('No se pudo leer la ficha. Inténtalo de nuevo o escribe los datos a mano desde Contratos.');
  } finally { if (boton.isConnected) busy(boton, false); }
}
async function contactoParaConvenio(c) {
  const {contact} = await api(`workspace/record?contactId=${encodeURIComponent(c.id)}&refresh=1`);
  if (!contact || String(contact.id) !== String(c.id)) throw new Error('Ficha no disponible.');
  return {id: c.id, nombre: contact.name || [contact.firstName, contact.lastName].filter(Boolean).join(' '),
    correo: contact.email, telefono: contact.phone, cedula: contact.cedula ?? c.cedula};
}

/* ---------- Nuevo convenio ---------- */
/** 2.36.0 · Al registrar una venta, ofrecer el convenio de pago con los datos del alumno (solo donde Contratos está encendido).
    2.38.3 · Pregunta «¿Enviar el convenio/contrato?» y, si sí, el formulario va en una ventana que lo crea y lo envía de una vez. */
function convenioDesdeVenta(b, venta) {
  if (!moduleAllowed('convenios') || !puedeMod('convenios', 'crear') || !can('editar') || !plContrato()) return;
  const datos = {...b, ...venta};
  const obj = esIeso() || esStreamingNet() ? 'contrato' : 'convenio', nombre = datos.cliente?.nombre || 'el cliente';
  setTimeout(() => {
    const m = openModal(vfCab(`¿Enviar el ${obj}?`, 'La venta quedó registrada') + `<div class="vf-cu"><p class="vf-nota">¿Le enviamos ahora el ${obj} a <b>${esc(nombre)}</b> para que lo firme? Sus datos ya van puestos.</p></div><div class="vf-ft"><button class="vf-b" type="button" data-close autofocus>Ahora no</button><button class="vf-b vf-p" type="button" data-ok>Sí, ${can('enviar') ? 'enviarlo' : 'prepararlo'}</button></div>`, {cls: 'vf vf-hoja'});
    m.firstElementChild.setAttribute('aria-label', `¿Enviar el ${obj}?`);
    m.querySelector('[data-ok]').onclick = () => ctVentaModal(datos, venta);
  }, 350);
}
window.agoraConvenioVenta = convenioDesdeVenta; // 2.38.3 · la usan las pruebas y cualquier pantalla que registre una venta
/** Cuerpo de «crear convenio/contrato» desde los datos f (mismo formato del formulario). Devuelve {body} o {error}. */
function ctCuerpo(f, c, venta, form) {
  const {nombre, cedula, telefono, correo} = Object.fromEntries(new FormData(form));
  const cliente = {...(c?.id ? {contact_id: String(c.id)} : {}), nombre: nombre.trim(), cedula: cedula.trim(), telefono: telefono.trim(), correo: correo.trim()};
  if (!cliente.nombre || !cliente.cedula) return {error: 'El nombre y la cédula son obligatorios.'};
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(cliente.correo)) return {error: 'Escribe un correo válido: por ahí le llega el enlace para firmar.'};
  const extra = {observaciones: (form.elements.observaciones?.value ?? f.observaciones ?? '').trim(), ...(venta ? {venta} : {})};
  if (esStreamingNet()) return {body: {cliente, streamingnet: snLeer(form), ...extra}};
  if (esIeso()) { const r = iesoLeer(form); if (r.error) return r; return {body: {cliente, ieso: r.ieso, ...extra}}; }
  const cuota = montoTexto(f.cuota);
  if (!/^\d+(\.\d{1,2})?$/.test(cuota) || !(num(cuota) > 0)) return {error: 'La cuota mensual debe ser un monto mayor que cero, con hasta dos decimales.'};
  const meses = parseInt(f.meses, 10); if (!(meses >= 1 && meses <= 20)) return {error: 'Los meses deben estar entre 1 y 20.'};
  const ins = montoTexto(f.inscripcion) || '0', des = montoTexto(f.descuento) || '0';
  if (!/^\d+(\.\d{1,2})?$/.test(ins)) return {error: 'La inscripción debe ser un monto, o 0.'};
  if (!/^\d+(\.\d{1,2})?$/.test(des) || +des > 100) return {error: 'El descuento va de 0 a 100 %.'};
  if (f.cuotasPorMes === '4' && f.viernes.length !== 4) return {error: 'Con 4 cuotas, elige cuatro viernes del mes.'};
  return {body: {cliente, curso: {cuota_mensual: cuota, meses, mes_inicio: `${f.anio}-${String(f.mes).padStart(2, '0')}`, cuotas_por_mes: Number(f.cuotasPorMes), ...(f.cuotasPorMes === '4' ? {viernes: f.viernes} : {}), inscripcion: ins, descuento: des}, ...extra}};
}
/** 2.38.3 · Ventana con el formulario del convenio/contrato, ya llenado con la venta: «Crear y enviar». */
function ctVentaModal(b, venta) {
  const s = nuevoInicial(), f = s.f, c = b.cliente || {}, obj = esIeso() || esStreamingNet() ? 'contrato' : 'convenio', envia = can('enviar');
  const contacto = {id: b.contactoId || null, nombre: c.nombre || '', correo: c.correo || '', telefono: c.telefono || '', cedula: c.documento || ''};
  Object.assign(f, {nombre: contacto.nombre, cedula: contacto.cedula, correo: contacto.correo, telefono: contacto.telefono});
  const inicio = /^(\d{4})-(0[1-9]|1[0-2])-\d{2}$/.exec(b.fechaInicio || '');
  if (inicio) Object.assign(f, {inicio: inicio[0], anio: inicio[1], mes: String(Number(inicio[2]))});
  const cuotaMensual = b.cobro === 'recurrente' && (!b.frecuencia || b.frecuencia === 'mensual')
    && (!b.moneda || b.moneda === 'USD') ? String(b.monto ?? '').replace('.', ',') : '';
  if (cuotaMensual && (!esIeso() || Number(b.cuotas) === 12)) f.cuota = cuotaMensual;
  if (cuotaMensual) f.meses = Number(b.cuotas) >= 1 && Number(b.cuotas) <= 20 ? String(b.cuotas) : '';
  if (plContrato() === 'asocim') f.observaciones = b.observacionesConvenio || '';
  const aniosInicio = [...new Set([Number(f.anio), ...anios()])].sort((a, b) => a - b);
  const ventaId = String(venta?.id || venta?.uid || '') || null;
  const fld = (k, l, {type = 'text', hint = '', mode = '', ph = ''} = {}) => `<label class="fld">${l}<input name="${k}" type="${type}" value="${esc(f[k])}" ${mode ? `inputmode="${mode}"` : ''} placeholder="${esc(ph)}" autocomplete="off">${hint ? `<small class="hint">${hint}</small>` : ''}</label>`;
  const sel = (k, l, opts) => `<label class="fld">${l}<select name="${k}">${opts.map(([v, t]) => `<option value="${v}" ${String(v) === String(f[k]) ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></label>`;
  const viernes = () => `<fieldset class="nv-viernes" data-ctv-viernes ${f.cuotasPorMes === '4' ? '' : 'hidden'}><legend>Viernes del mes</legend><div class="nv-v">${[1, 2, 3, 4, 5].map(n => `<label><input type="checkbox" name="viernes" value="${n}" ${f.viernes.includes(n) ? 'checked' : ''}><span>${['1.º', '2.º', '3.º', '4.º', '5.º'][n - 1]} viernes</span></label>`).join('')}</div><small class="hint">Elige cuatro.</small></fieldset>`;
  const plan = esStreamingNet() ? snCampos({direccion: String(c.direccion || '').slice(0, 140), mensualidad: cuotaMensual, fecha: b.formato?.datos ? b.fecha : '', numero: b.formato?.datos?.contratoFisico, factura: b.formato?.datos?.factura, abonado: b.formato?.datos?.abonado}) : esIeso()
    ? iesoCampos({plan: f.plan, af: [], cuota: f.cuota, afiliacion: f.afiliacion, inicio: f.inicio})
    : `<p class="h4" style="margin:6px 0 0">Plan de pago</p>
      <div class="grid g2">${fld('cuota', 'Cuota mensual ($)', {mode: 'decimal', ph: '150,00'})}${fld('meses', 'Meses', {type: 'number', mode: 'numeric', ph: '12', hint: 'De 1 a 20 meses.'})}</div>
      <div class="grid g2">${sel('anio', 'Año de inicio', aniosInicio.map(y => [y, y]))}${sel('mes', 'Mes de inicio', MESES.map((m, i) => [i + 1, cap(m)]))}</div>
      ${sel('cuotasPorMes', 'Cuotas por mes', [['1', '1 cuota (vence el 30)'], ['2', '2 cuotas (15 y 30)'], ['4', '4 cuotas (viernes)']])}${viernes()}
      <div class="grid g2">${fld('inscripcion', 'Valor de la inscripción ($)', {mode: 'decimal', ph: '0'})}${fld('descuento', 'Descuento 1.ª cuota (%)', {mode: 'decimal', ph: '0'})}</div>`;
  const m = openModal(modalHead(tituloContrato(plContrato()), envia ? `Revisa los datos: al terminar le llega al cliente por correo el enlace para firmar.` : 'Revisa los datos: queda como borrador para que alguien con permiso lo envíe.')
    + `<form class="form ct-venta" data-ctv novalidate>
      <div class="grid g2">${fld('nombre', plContrato() === 'asocim' ? 'Nombre completo del estudiante o representante' : 'Nombre y apellido del titular')}${fld('cedula', esIeso() ? 'C.I.' : 'Cédula', {ph: 'V-12345678'})}</div>
      <div class="grid g2">${fld('correo', 'Correo', {type: 'email', hint: 'Por aquí le llega el enlace para firmar.'})}${fld('telefono', 'Teléfono', {type: 'tel', mode: 'tel', ph: '+58 414 0000000'})}</div>
      ${plan}
      ${plContrato() === 'asocim' ? observacionesConvenio(f.observaciones) : ''}
      <p class="ct-total" data-ctv-total aria-live="polite"></p>
      <p class="fld-err" role="alert"></p>
      <div class="form-ft"><button class="btn" type="button" data-close>Cancelar</button><button class="btn btn-cta" type="submit">${envia ? `${icon('send')}Crear y enviar` : `Crear ${obj}`}</button></div>
    </form>`, {wide: true});
  const form = m.querySelector('form'), err = m.querySelector('.fld-err'), tot = m.querySelector('[data-ctv-total]');
  let seq = 0, t = 0;
  const total = () => { clearTimeout(t); t = setTimeout(async () => {
    if (esStreamingNet()) return;
    if (esIeso()) { const x = iesoTotal(f.cuota, f.afiliacion); tot.textContent = x ? `Total del año: ${money(x)} (afiliación + 12 cuotas).` : ''; return; }
    const cuota = montoTexto(f.cuota), meses = parseInt(f.meses, 10), n = ++seq;
    if (!cuota || !(num(cuota) > 0) || !meses) { tot.textContent = ''; return; }
    try { const k = await api('contratos/calculo', {method: 'POST', body: nvCuerpo(f, cuota, meses)}); if (n === seq) tot.textContent = `Total a pagar: ${money(k.total_a_pagar)} en ${k.cuotas.length} cuota${k.cuotas.length === 1 ? '' : 's'}.`; }
    catch (x) { if (n === seq) tot.textContent = x.message; }
  }, 280); };
  form.addEventListener('input', e => { const x = e.target; err.textContent = '';
    if (x.name === 'viernes') f.viernes = [...form.querySelectorAll('[name=viernes]:checked')].map(v => +v.value);
    else if (x.name) f[x.name] = x.value;
    if (x.name === 'plan') { const fs = form.querySelector('[data-ie-af]'); if (fs) fs.hidden = x.value !== 'familiar'; }
    if (x.name === 'cuotasPorMes') form.querySelector('[data-ctv-viernes]').hidden = x.value !== '4';
    total(); });
  total();
  form.onsubmit = async e => {
    e.preventDefault(); const btn = form.querySelector('[type=submit]');
    const r = ctCuerpo(f, contacto, ventaId, form); if (r.error) { err.textContent = r.error; return; }
    busy(btn, true, envia ? 'Enviando…' : 'Creando…'); err.textContent = '';
    let uid;
    try { uid = (await api('contratos', {method: 'POST', body: r.body})).uid; DATA.contratos = null; }
    catch (x) { busy(btn, false); err.textContent = x.message; return; }
    if (!envia) { closeModal(); toast(`${cap(obj)} creado como borrador.`); return; }
    try {
      const x = await api(`contratos/${uid}/enviar`, {method: 'POST'}); loadContratos(true).catch(() => {});
      closeModal(true);
      const aviso = avisoFlujoFirma(x.flujoFirma);
      if (x.delivery === 'correo' && (!x.flujoFirma || x.flujoFirma.estado === 'aceptado')) toast(`${cap(obj)} enviado a ${x.correo}.${aviso ? ' ' + aviso : ''}`);
      else enlaceModal(`${cap(obj)} listo`, x.enlace, x.vence, esc([x.message, aviso].filter(Boolean).join(' ')));
    } catch (x) { closeModal(true); toast(`El ${obj} quedó como borrador: ${x.message}`); go('/contratos/' + uid); }
  };
}
/** 2.9.6 · Un monto escrito por una persona («40,50», «40.50», «1.200,50», «1,200.50») en texto con punto decimal («40.50»). */
function montoTexto(x) {
  let t = String(x ?? '').trim().replace(/[\s$]/g, '');
  const c = t.lastIndexOf(','), p = t.lastIndexOf('.');
  if (c >= 0 && p >= 0) t = c > p ? t.replace(/\./g, '').replace(',', '.') : t.replace(/,/g, '');
  else if (c >= 0) t = (t.match(/,/g).length > 1) ? t.replace(/,/g, '') : t.replace(',', '.');
  else if (/^[1-9]\d{0,2}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, '');
  return t;
}
function nuevoInicial() {
  const d = new Date(), next = new Date(d.getFullYear(), d.getMonth() + 1, 1);
  return {consulta: '', resultados: null, aviso: '', buscando: false, error: '', elegido: null,
    f: {nombre: '', cedula: '', correo: '', telefono: '', plan: 'individual', numero: '', afiliacion: '10', inicio: hoyISO(), af0n: '', af0c: '', af1n: '', af1c: '', af2n: '', af2c: '', cuota: '', meses: '12', anio: String(next.getFullYear()), mes: String(next.getMonth() + 1), cuotasPorMes: '1', viernes: [1, 2, 3, 4], inscripcion: '0', descuento: '0', observaciones: ''}, venta: null,
    calc: null, calcErr: '', guardando: false, errorForm: ''};
}
function elegirContacto(c) {
  const s = state.nuevo; s.elegido = c; s.f.nombre = c.nombre || ''; s.f.cedula = c.cedula || ''; s.f.correo = c.correo || ''; s.f.telefono = c.telefono || ''; s.errorForm = '';
}
const anios = () => { const y = new Date().getFullYear(); return [y, y + 1]; };
/* ---------- 2.37.0 · Plantilla de contrato de la subcuenta (la elige la agencia): asocim | ieso | null ---------- */
const plContrato = () => ESPACIO?.plantillaContrato || null;
const esIeso = () => plContrato() === 'ieso';
const esStreamingNet = () => plContrato() === 'streamingnet';
const tituloContrato = formato => ({streamingnet: 'Contrato de servicios', ieso: 'Contrato de afiliación'})[formato] || 'Convenio de pago';
const observacionesConvenio = (texto = '') => `<label class="fld">Observaciones<textarea name="observaciones" rows="3" maxlength="4000" placeholder="Opcional. Aparece en el PDF del convenio.">${esc(texto)}</textarea></label>`;
const nuevoContratoTxt = () => esStreamingNet() ? 'Nuevo contrato' : 'Nuevo convenio';
const snNumeros = [['numero', 'Número de contrato'], ['factura', 'Número de factura o recibo'], ['abonado', 'Número de abonado']];
const snCampos = (x = {}, soloIdentificadores = false) => {
  const campo = (k, l, max, extra = '') => `<label class="fld">${l}<input name="sn_${k}" value="${esc(x[k] ?? '')}" maxlength="${max}" autocomplete="off" ${extra}></label>`;
  const identificadores = `<fieldset class="ie-af"><legend>Identificadores opcionales</legend>
    <div class="grid g2">${snNumeros.map(([k, l]) => campo(k, l, 20)).join('')}</div>
    </fieldset>`;
  if (soloIdentificadores) return identificadores;
  return identificadores + `
    <div class="grid g2">${campo('fecha', 'Fecha de afiliación', 10, 'type="date"')}${campo('representante', 'Cédula del representante', 40)}</div>
    <div class="grid g2">${campo('direccion', 'Edificio, casa, local o piso', 140)}${campo('gps', 'Coordenadas GPS', 60)}</div>
    <div class="grid g2">${campo('instalacion', 'Tarifa de instalación ($)', 14, 'inputmode="decimal"')}${campo('mensualidad', 'Mensualidad base ($)', 14, 'inputmode="decimal"')}
    ${campo('puntos', 'Puntos adicionales internos ($)', 14, 'inputmode="decimal"')}
    <label class="fld">Respaldo de equipo (ONT)<select name="sn_ont"><option value="">Sin indicar</option><option value="si" ${x.ont === 'si' ? 'selected' : ''}>Sí</option><option value="no" ${x.ont === 'no' ? 'selected' : ''}>No</option></select></label></div>`;
};
const snLeer = form => Object.fromEntries([...new FormData(form)].filter(([k]) => k.startsWith('sn_')).map(([k, v]) => {
  const clave = k.slice(3), valor = v.trim();
  return [clave, ['instalacion', 'mensualidad', 'puntos'].includes(clave) ? montoTexto(valor) : valor];
}));
const snIdentificadores = d => ({...d.streamingnet, ...d.streamingnetPosfirma});
const hoyISO = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
/** Campos propios del contrato de IESO (formulario nuevo y «Editar cálculo»). x = {plan, numero, af:[{n,c}], cuota, afiliacion, inicio}. */
function iesoCampos(x) { // 2.38.0 · el N.º de contrato lo pone el sistema (correlativo por subcuenta), no se escribe
  const af = x.af || [];
  return `<div class="grid g2"><label class="fld">Plan<select name="plan"><option value="individual" ${x.plan !== 'familiar' ? 'selected' : ''}>Plan individual</option><option value="familiar" ${x.plan === 'familiar' ? 'selected' : ''}>Plan familiar</option></select></label>
    ${x.numero ? `<div class="fld"><span>N.º de contrato</span><b>${esc(x.numero)}</b></div>` : '<p class="muted">El N.º de contrato se asigna solo al crearlo.</p>'}</div>
    <fieldset class="ie-af" data-ie-af ${x.plan === 'familiar' ? '' : 'hidden'}><legend>Afiliados además del titular (hasta 3)</legend>
    ${[0, 1, 2].map(i => `<div class="grid g2"><label class="fld">Afiliado ${i + 1}<input name="af${i}n" value="${esc(af[i]?.n || '')}" maxlength="120" autocomplete="off" placeholder="Nombre y apellido"></label><label class="fld">C.I.<input name="af${i}c" value="${esc(af[i]?.c || '')}" maxlength="40" autocomplete="off" placeholder="V-12345678"></label></div>`).join('')}</fieldset>
    <p class="h4" style="margin:6px 0 0">Pago</p>
    <div class="grid g2"><label class="fld">Cuota mensual ($)<input name="cuota" inputmode="decimal" value="${esc(x.cuota || '')}" placeholder="10,00"><small class="hint">Son 12 cuotas mensuales.</small></label><label class="fld">Afiliación ($)<input name="afiliacion" inputmode="decimal" value="${esc(x.afiliacion ?? '10')}" placeholder="10,00"><small class="hint">Cuota única, no reembolsable.</small></label></div>
    <label class="fld">Primera cuota<input name="inicio" type="date" value="${esc(x.inicio || hoyISO())}"><small class="hint">Las demás vencen el mismo día de cada mes.</small></label>`;
}
/** Lee los campos de IESO de un formulario y los valida. Devuelve {ieso} o {error}. */
function iesoLeer(form) {
  const g = n => (form.querySelector(`[name="${n}"]`)?.value || '').trim(), plan = g('plan') || 'individual';
  const cuota = montoTexto(g('cuota')), afil = montoTexto(g('afiliacion')) || '0', inicio = g('inicio');
  if (!/^\d+(\.\d{1,2})?$/.test(cuota) || !(num(cuota) > 0)) return {error: 'La cuota mensual debe ser un monto mayor que cero, con hasta dos decimales.'};
  if (!/^\d+(\.\d{1,2})?$/.test(afil)) return {error: 'La afiliación debe ser un monto, o 0.'};
  if (!/^\d{4}-\d{2}-\d{2}$/.test(inicio)) return {error: 'Escribe la fecha de la primera cuota.'};
  const afiliados = [];
  if (plan === 'familiar') for (const i of [0, 1, 2]) { const n = g(`af${i}n`), c = g(`af${i}c`); if (!n && !c) continue; if (!n || !c) return {error: `Al afiliado ${i + 1} le falta ${n ? 'la cédula' : 'el nombre'}.`}; afiliados.push({nombre: n, cedula: c}); }
  return {ieso: {plan, afiliados, cuota, afiliacion: afil, inicio}};
}
const iesoTotal = (cuota, afil) => { const c = num(montoTexto(cuota)), a = num(montoTexto(afil)); return c > 0 ? c * 12 + (a > 0 ? a : 0) : 0; };
V.nuevo = {
  /* 2.36.0 · Contratos vuelve a Ágora (decisión del usuario): el convenio se arma aquí con las reglas de ASOCIM. */
  render() {
    if (!can('editar')) return noAccess();
    const s = state.nuevo ||= nuevoInicial(), c = s.elegido, f = s.f;
    const back = `<a class="back" href="${href('/contratos')}" aria-label="Volver a Contratos">${icon('chevL')}<span class="erp-mobile-back-label">Volver</span><span class="erp-desktop-back-label">Contratos</span></a>`;
    const step1 = c
      ? `<div class="chosen"><span class="ini">${esc(initials(c.nombre))}</span><span class="tx"><b>${esc(c.mano ? 'Datos escritos a mano' : c.nombre || 'Sin nombre')}</b><small>${esc(c.mano ? 'Sin contacto de la cuenta' : [c.correo, c.telefono, c.cedula].filter(Boolean).join(' · ') || 'Sin datos de contacto')}</small></span><button class="btn btn-sm" type="button" data-cambiar>Cambiar</button></div>`
      : `<p class="src" style="margin:0 0 12px">Busca ${esStreamingNet() ? 'al titular' : 'al alumno o representante'} entre los contactos de la cuenta. Si no aparece, escribe sus datos a mano.</p>
        <p class="src" style="margin:0 0 10px"><button class="lnk-btn" type="button" data-nv-mano>Escribir los datos a mano</button></p>
        <form class="search-row" data-form="buscar-nuevo" novalidate><label class="fld">Contacto<span class="search-in">${icon('search')}<input type="search" name="consulta" value="${esc(s.consulta)}" placeholder="Nombre, correo o teléfono" autocomplete="off" enterkeyhint="search" autofocus></span></label><button class="btn btn-cta" type="submit">Buscar</button></form>
        ${s.error ? `<div class="note-gold">${esc(s.error)}</div>` : ''}${s.aviso ? `<div class="note-gold">${esc(s.aviso)}</div>` : ''}
        ${s.buscando ? nvBuscando(s.consulta) : s.resultados ? (s.resultados.length ? `<div class="pick nv-llegan" role="list">${s.resultados.map((r, i) => `<button type="button" role="listitem" data-pick="${i}"><span class="ini">${esc(initials(r.nombre))}</span><span class="tx"><b>${esc(r.nombre || 'Sin nombre')}</b><small>${esc([r.correo, r.telefono, r.cedula].filter(Boolean).join(' · ') || 'Sin datos de contacto')}</small></span>${convPorCorreo(r.correo).length ? `<span class="sc sc-gray">${int(convPorCorreo(r.correo).length)} convenio${convPorCorreo(r.correo).length === 1 ? '' : 's'}</span>` : ''}${icon('chevR')}</button>`).join('')}</div>` : (s.aviso ? '' : '<p class="empty"><b>No hay contactos con esa búsqueda</b>Revisa el nombre o escribe los datos a mano.</p>')) : ''}`;
    const fld = (k, l, {type = 'text', hint = '', mode = '', ph = '', req} = {}) => `<label class="fld">${l}${req ? '' : ''}<input name="${k}" type="${type}" value="${esc(f[k])}" ${mode ? `inputmode="${mode}"` : ''} placeholder="${esc(ph)}" autocomplete="off">${hint ? `<small class="hint">${hint}</small>` : ''}</label>`;
    const sel = (k, l, opts) => `<label class="fld">${l}<select name="${k}">${opts.map(([v, t]) => `<option value="${v}" ${String(v) === String(f[k]) ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></label>`;
    if (!plContrato()) return back + head('Contratos', 'Nuevo convenio') + panel('Falta la plantilla de contrato', '', '<p class="src" style="margin:0">Esta subcuenta todavía no tiene plantilla de contrato. La elige la agencia en Agencia → Subcuenta → Módulos.</p>');
    if (esIeso() || esStreamingNet()) {
      const x = {plan: f.plan, numero: f.numero, af: [0, 1, 2].map(i => ({n: f[`af${i}n`], c: f[`af${i}c`]})), cuota: f.cuota, afiliacion: f.afiliacion, inicio: f.inicio};
      const step2i = `<form class="form" data-form="nuevo" novalidate>
        <p class="h4" style="margin:0">Titular</p>
        <div class="grid g2">${fld('nombre', esStreamingNet() ? 'Razón social o nombre completo' : 'Nombre y apellido')}${fld('cedula', esStreamingNet() ? 'C.I. o R.I.F.' : 'C.I.', {ph: 'V-12345678'})}</div>
        <div class="grid g2">${fld('correo', 'Correo', {type: 'email', hint: 'Por aquí le llega el enlace para firmar.'})}${fld('telefono', 'Teléfono', {type: 'tel', mode: 'tel', ph: '+58 414 0000000'})}</div>
        ${esStreamingNet() ? snCampos(Object.fromEntries(Object.entries(f).filter(([k]) => k.startsWith('sn_')).map(([k, v]) => [k.slice(3), v]))) : iesoCampos(x)}
        <label class="fld">Observaciones<textarea name="observaciones" rows="2" maxlength="4000" placeholder="Opcional. No va en el contrato.">${esc(f.observaciones)}</textarea></label>
        <p class="fld-err" role="alert">${esc(s.errorForm)}</p>
        <div class="form-ft"><a class="btn" href="${href('/contratos')}">Cancelar</a><button class="btn btn-cta" type="submit" ${s.guardando ? 'disabled' : ''}>${s.guardando ? '<span class="spin" aria-hidden="true"></span>Creando…' : 'Crear contrato'}</button></div>
      </form>`;
      return back + head('Contratos', esStreamingNet() ? 'Nuevo contrato de servicios' : 'Nuevo contrato de afiliación')
        + `<div class="grid g-side"><div class="grid">
          ${panel(`<span class="step ${c ? 'done' : ''}">${c ? '✓' : '1'}</span>Busca al titular`, '', step1)}
          ${panel('<span class="step">2</span>Datos del contrato', c ? '' : 'Primero elige el contacto.', step2i, '', c ? '' : 'is-off')}
        </div><aside class="sticky" id="nv-sum">${this.summary()}</aside></div>`;
    }
    const step2 = `<form class="form" data-form="nuevo" novalidate>
        <div class="grid g2">${fld('nombre', 'Nombre completo del estudiante o representante')}${fld('cedula', 'Cédula', {ph: 'V-12345678'})}</div>
        <div class="grid g2">${fld('correo', 'Correo', {type: 'email', hint: 'Por aquí le llega el enlace para firmar.'})}${fld('telefono', 'Teléfono', {type: 'tel', mode: 'tel', ph: '+58 414 0000000'})}</div>
        <p class="h4" style="margin:6px 0 0">Plan de pago</p>
        <div class="grid g2">${fld('cuota', 'Cuota mensual ($)', {mode: 'decimal', ph: '150,00'})}${fld('meses', 'Meses', {type: 'number', mode: 'numeric', ph: '12', hint: 'De 1 a 20 meses.'})}</div>
        <div class="grid g2">${sel('anio', 'Año de inicio', anios().map(y => [y, y]))}${sel('mes', 'Mes de inicio', MESES.map((m, i) => [i + 1, cap(m)]))}</div>
        <div class="seg-fld">Cuotas por mes${seg('cpm', [['1', '1 cuota'], ['2', '2 cuotas'], ['4', '4 cuotas']], f.cuotasPorMes, 'Cuotas por mes')}<small class="hint" style="font-weight:400">1 cuota vence el 30; 2 cuotas, el 15 y el 30; 4 cuotas, los viernes.</small></div>
        ${f.cuotasPorMes === '4' ? `<fieldset class="nv-viernes"><legend>Viernes del mes</legend><div class="nv-v">${[1, 2, 3, 4, 5].map(n => `<label><input type="checkbox" name="viernes" value="${n}" ${f.viernes.includes(n) ? 'checked' : ''}><span>${['1.º', '2.º', '3.º', '4.º', '5.º'][n - 1]} viernes</span></label>`).join('')}</div><small class="hint">Elige cuatro. Si el mes no tiene 5.º viernes, esa cuota vence el último día del mes.</small></fieldset>` : ''}
        <div class="grid g2">${fld('inscripcion', 'Valor de la inscripción ($)', {mode: 'decimal', ph: '0'})}${fld('descuento', 'Descuento 1.ª cuota (%)', {mode: 'decimal', ph: '0'})}</div>
        ${observacionesConvenio(f.observaciones)}
        <p class="fld-err" role="alert">${esc(s.errorForm)}</p>
        <div class="form-ft"><a class="btn" href="${href('/contratos')}">Cancelar</a><button class="btn btn-cta" type="submit" ${s.guardando ? 'disabled' : ''}>${s.guardando ? '<span class="spin" aria-hidden="true"></span>Creando…' : 'Crear convenio'}</button></div>
      </form>`;
    return back + head('Contratos', 'Nuevo convenio', 'Elige el contacto, completa los datos y revisa el cálculo antes de crearlo. Queda como borrador: nada se envía al cliente todavía.')
      + `<div class="grid g-side"><div class="grid">
          ${panel(`<span class="step ${c ? 'done' : ''}">${c ? '✓' : '1'}</span>Busca el contacto`, '', step1)}
          ${panel('<span class="step">2</span>Datos del convenio', c ? '' : 'Primero elige el contacto.', step2, '', c ? '' : 'is-off')}
        </div><aside class="sticky" id="nv-sum">${this.summary()}</aside></div>`;
  },
  summary() {
    if (esStreamingNet()) return '';
    if (esIeso()) {
      const f = state.nuevo.f, tot = iesoTotal(f.cuota, f.afiliacion), c = num(montoTexto(f.cuota)), a = num(montoTexto(f.afiliacion));
      const afs = f.plan === 'familiar' ? [0, 1, 2].filter(i => (f[`af${i}n`] || '').trim()).length : 0;
      return `<section class="hero"><div><p class="t-label">Total del año</p><p class="t-hero" style="margin:10px 0 0">${tot ? esc(money(tot)) : '—'}</p>
        <p class="f">${tot ? `Afiliación y 12 cuotas desde el ${esc(fday(f.inicio || hoyISO()))}` : 'Escribe la cuota mensual para ver el total.'}</p></div>
        <div class="goal">${kv([['Plan', f.plan === 'familiar' ? 'Familiar' : 'Individual'], ['Personas', int(1 + afs)], ['Cuota mensual', c > 0 ? esc(money(c)) : '—'], ['Afiliación', a > 0 ? esc(money(a)) : '—']])}
        <p class="f" style="margin:0">Total = afiliación + 12 cuotas mensuales.</p></div></section>`;
    }
    const s = state.nuevo, f = s.f, k = s.calc, cuotas = num(montoTexto(f.cuota)), meses = parseInt(f.meses, 10) || 0;
    const ini = f.mes && f.anio ? `${cap(MESES[f.mes - 1])} ${f.anio}` : '—';
    return `<section class="hero"><div><p class="t-label">Total a pagar</p><p class="t-hero" style="margin:10px 0 0">${k ? esc(money(k.total_a_pagar)) : '—'}</p>
        <p class="f">${k ? `${int(k.cuotas.length)} cuota${k.cuotas.length === 1 ? '' : 's'} desde ${esc(ini.toLowerCase())}` : s.calcErr ? esc(s.calcErr) : 'Escribe la cuota mensual y los meses para ver el cálculo.'}</p></div>
      <div class="goal">${kv([['Cuota mensual', cuotas ? esc(money(cuotas)) : '—'], ['Meses', meses ? int(meses) : '—'], ['Cuotas por mes', esc(f.cuotasPorMes)], ['Precio del curso', k ? esc(money(k.precio_curso)) : '—']])}
      <p class="f" style="margin:0">Precio = cuota × meses. El total suma la inscripción y resta el descuento de la primera cuota.</p></div></section>`;
  },
  mounted(app) {
    const s = state.nuevo;
    if (s?.elegido && !s.calc && !s.calcErr) calcular();
  },
};
/** 2.38.7 · Animación de la búsqueda (pedido del usuario: sin barras girando ni porcentajes): una lupa recorre tres fichas
    de contacto y la frase dice qué se busca. Dura 3 s como mínimo y solo termina cuando llegó la respuesta. */
const NV_BUSCA_MIN = 3000;
const nvBuscando = q => `<div class="nv-busca" role="status" aria-live="polite">
  <div class="nv-busca-e" aria-hidden="true">${[0, 1, 2].map(i => `<div class="nv-busca-f" style="--i:${i}"><span class="nv-busca-a"></span><span class="nv-busca-l"><i></i><i></i></span></div>`).join('')}
    <span class="nv-busca-lupa"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5 20 20"/></svg></span></div>
  <p>Buscando <b>«${esc(q)}»</b> en la cuenta</p></div>`;
async function buscarNuevo(consulta) {
  const s = state.nuevo;
  if (s.buscando) return;
  s.consulta = consulta.trim();
  if (s.consulta.length < 2) { s.error = 'Escribe al menos dos letras.'; repaint(); return; }
  s.buscando = true; s.error = ''; s.aviso = ''; repaint();
  const minimo = new Promise(r => setTimeout(r, NV_BUSCA_MIN)); // la animación dura al menos 3 s…
  try { const d = await consultarContactosConvenio(s.consulta, () => R.view === 'nuevo' && state.nuevo === s && !s.elegido, segundos => {
    s.aviso = 'Buscando…'; repaint();
  }); await minimo; s.resultados = d.contactos || []; s.aviso = d.aviso || ''; } // …y termina cuando llegó la respuesta
  catch (x) { await minimo; s.aviso = ""; s.error = falloTemporalContactos(x) ? 'La búsqueda no respondió. Vuelve a buscar o elige «Escribir los datos a mano».' : x.message; s.resultados = null; }
  s.buscando = false;
  if (R.view === 'nuevo' && state.nuevo === s && !s.elegido) { repaint(); $('[data-pick]')?.focus({preventScroll: true}); }
}
let calcT = 0, calcSeq = 0;
/** 2.36.0 · Cuerpo del cálculo con inscripción, descuento y viernes (4 cuotas). */
const nvCuerpo = (f, cuota, meses) => ({cuota, meses, anio: Number(f.anio), mes: Number(f.mes), cuotas_por_mes: Number(f.cuotasPorMes),
  ...(f.cuotasPorMes === '4' && f.viernes.length === 4 ? {viernes: f.viernes} : {}), descuento: montoTexto(f.descuento) || '0',
  cargos: (+montoTexto(f.inscripcion) > 0) ? [{concepto: 'Inscripción', monto: montoTexto(f.inscripcion)}] : []});
function calcular() {
  clearTimeout(calcT);
  calcT = setTimeout(async () => {
    const s = state.nuevo; if (!s) return; const f = s.f, seq = ++calcSeq;
    if (esStreamingNet()) return;
    if (esIeso()) { paintSum(); return; } // 2.37.0: el total de IESO se calcula aquí mismo
    const cuota = montoTexto(f.cuota), meses = parseInt(f.meses, 10);
    if (!cuota || !(num(cuota) > 0) || !meses) { s.calc = null; s.calcErr = ''; paintSum(); return; }
    try {
      const k = await api('contratos/calculo', {method: 'POST', body: nvCuerpo(f, cuota, meses)});
      if (seq !== calcSeq) return; s.calc = k; s.calcErr = '';
    } catch (x) { if (seq !== calcSeq) return; s.calc = null; s.calcErr = x.message; }
    paintSum();
  }, 280);
}
const paintSum = () => { const el = $('#nv-sum'); if (el && R.view === 'nuevo') el.innerHTML = V.nuevo.summary(); };
async function crearConvenio(btn) {
  const s = state.nuevo, f = s.f, c = s.elegido; if (!c || s.guardando) return;
  const err = m => { s.errorForm = m; const e = $('[data-form="nuevo"] .fld-err'); if (e) e.textContent = m; };
  const r = ctCuerpo(f, c, s.venta, document.querySelector('[data-form="nuevo"]')); if (r.error) return err(r.error); // 2.38.3: el mismo cuerpo que la ventana de la venta
  s.guardando = true; busy(btn, true, 'Creando…'); err('');
  try {
    const {uid} = await api('contratos', {method: 'POST', body: r.body});
    DATA.contratos = null; state.nuevo = null; toast(esIeso() || esStreamingNet() ? 'Contrato creado como borrador.' : 'Convenio creado como borrador.');
    go('/contratos/' + uid);
  } catch (x) { s.guardando = false; busy(btn, false); err(x.message); }
}

/* ---------- Detalle del convenio ---------- */
/* Los términos no vienen en la respuesta: se reconstruyen desde las cuotas (precio = cuota × meses). */
function terminosDe(d) {
  const tg = d.calculo.terminos; // 2.36.0: el cálculo guarda sus términos
  if (tg) { const ins = (d.calculo.cargos || []).find(c => /^inscripci/i.test(norm(c.concepto))); return {cuota: String(tg.cuota).replace('.', ','), meses: tg.meses, anio: tg.anio, mes: tg.mes, cuotas_por_mes: tg.cuotas_por_mes || 1, inscripcion: ins ? String(ins.monto).replace('.', ',') : '0', descuento: String(tg.descuento ?? '0').replace(/\.00$/, '').replace('.', ',')}; }
  const q = d.calculo.cuotas || [], meses = q.length ? Math.max(...q.map(x => x.mes)) : 12;
  const [y, m] = q.length ? q[0].vencimiento.split('-').map(Number) : [new Date().getFullYear(), new Date().getMonth() + 1];
  const cuota = meses ? (num(d.calculo.precio_curso) / meses) : 0;
  const ins = (d.calculo.cargos || []).find(c => /^inscripci/i.test(norm(c.concepto)));
  return {cuota: cuota ? cuota.toFixed(2).replace('.', ',') : '', meses, anio: y, mes: m, cuotas_por_mes: q.length && meses ? Math.round(q.length / meses) : 1, inscripcion: ins ? String(ins.monto).replace('.', ',') : '0', descuento: d.descuento || '0'};
}
V.detalle = {
  need: () => DATA.detalle[R.uid] ? Promise.resolve() : loadDetalle(R.uid),
  render() {
    const back = `<a class="back" href="${href('/contratos')}" aria-label="Volver a Contratos">${icon('chevL')}<span class="erp-mobile-back-label">Volver</span><span class="erp-desktop-back-label">Contratos</span></a>`;
    if (this.error) return back + failed(this.error);
    const d = DATA.detalle[R.uid]; if (!d) return back + loading();
    const k = d.calculo, q = k.cuotas || [], e = d.estado, sn = d.formato === 'streamingnet';
    const t = sn ? null : terminosDe(d);
    const meta = ESTADO[e] || {l: e};
    const acts = [];
    if (e === 'BORRADOR' && can('enviar')) acts.push(`<button class="btn btn-cta" type="button" data-act="enviar">${icon('send')}Preparar enlace para el cliente</button>`);
    if (e === 'ENVIADO' && d.enlace) acts.push(`<button class="btn btn-tint" type="button" data-copy="${esc(d.enlace)}">${icon('split')}Copiar enlace</button>`);
    if (can('editar') && (!sn || puedeMod('convenios', 'editar')) && (e !== 'FIRMADO' || sn)) {
      const texto = sn ? (e === 'FIRMADO' ? 'Editar identificadores' : 'Editar contrato') : 'Editar cálculo';
      if (e !== 'FIRMADO') acts.push(`<button class="btn" type="button" data-act="cliente">${icon('user')}Editar datos del cliente</button>`);
      acts.push(`<button class="btn" type="button" data-act="editar">${icon('edit')}${texto}</button>`);
    }
    if (puedeObservar()) acts.push(`<button class="btn" type="button" data-act="observacion">${icon('edit')}${d.observaciones ? 'Editar' : 'Agregar'} observación</button>`);
    if (e === 'BORRADOR' && d.version === 1 && can('editar')) acts.push(`<button class="btn btn-danger" type="button" data-act="eliminar">Eliminar borrador</button>`);
    const est = {
      BORRADOR: ['gray', 'edit', sn ? 'Revisa el contrato antes de preparar el enlace de firma.' : 'Revisa el cálculo y el convenio antes de enviar. Al enviar, se genera el enlace de firma para compartirlo con el cliente.'],
      ENVIADO: vistoDe(d) ? ['warn', 'eye', `El cliente abrió el enlace el ${fstamp(vistoDe(d))} y todavía no ha firmado.`] : ['info', 'clock', 'El enlace está activo y el cliente todavía no lo ha abierto.'],
      FIRMADO: ['ok', 'check', (() => { const cp = d.copias; if (!cp) return 'Está firmado.'; const c = cp.cliente?.enviado, x = cp.ejecutivo?.enviado; return `Está firmado. ${c ? 'El documento firmado y su certificado de firma le llegaron al cliente por correo.' : 'El correo con el documento firmado no le llegó al cliente: descárgalo aquí y compártelo.'}${cp.ejecutivo ? (x ? ' También le llegaron a quien lo lleva.' : ' A quien lo lleva no le salió el correo.') : ''}`; })()],
      REVOCADA: ['bad', 'warn', 'Este enlace fue revocado. Edita el cálculo o corrige los datos para crear una versión nueva y enviarla otra vez.'],
    }[e] || ['gray', 'info', ''];
    let enlace = `<div class="state-line ${est[0]}">${icon(est[1])}<span>${esc(est[2])}</span></div>`;
    if (e === 'ENVIADO') {
      const ue = d.ultimoEnvio; // 2.20.0
      if (ue) enlace += `<p class="src">${ue.enviado ? `Enviado por correo a <b>${esc(ue.correo)}</b> el ${esc(new Date(ue.fecha).toLocaleString('es-VE', {day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit'}))}.` : `El último correo no salió: ${esc(ue.motivo || '')}`}</p>`;
      if (d.ultimoFlujoFirma) enlace += `<p class="src">${esc(avisoFlujoFirma(d.ultimoFlujoFirma))}</p>`;
      enlace += d.enlace
        ? `<div class="secret link mt"><small>Enlace para el cliente. Puedes copiarlo cuando quieras mientras siga vigente.</small><code>${esc(d.enlace)}</code><div class="row"><button class="btn btn-sm btn-tint" type="button" data-copy="${esc(d.enlace)}">${icon('split')}Copiar enlace</button></div></div>`
        : `<p class="src">${d.enlace_guardable ? 'No hay un enlace guardado para mostrar. Genera uno nuevo para compartirlo por otra vía; el anterior dejará de servir.' : 'El servidor no puede guardar el enlace (no puede escribir en la carpeta storage/): se verá solo al generarlo.'}</p>`;
      enlace += `<div class="form-ft" style="justify-content:flex-start">${can('enviar') ? `<button class="btn btn-sm" type="button" data-act="enlace">${icon('refresh')}Enviar un enlace nuevo</button>` : ''}${can('revocar') ? `<button class="btn btn-sm btn-danger" type="button" data-act="revocar">Revocar enlace</button>` : ''}</div>`;
    }
    const pdfBtns = [];
    if (e === 'BORRADOR') pdfBtns.push(`<a class="btn btn-sm btn-tint" href="/api/contratos/${d.uid}/pdf/previa?workspace=${encodeURIComponent(ws.current())}" target="_blank" rel="noopener">${icon('download')}Descargar PDF</a>`); // 2.39.1 · la vista previa se ve abajo, en la app
    if (d.pdfs?.enviado) pdfBtns.push(`<a class="btn btn-sm" href="/api/contratos/${d.uid}/pdf/enviado?workspace=${encodeURIComponent(ws.current())}" target="_blank" rel="noopener">${icon('download')}PDF enviado</a>`);
    if (d.pdfs?.firmado) pdfBtns.push(`<a class="btn btn-sm btn-tint" href="/api/contratos/${d.uid}/pdf/firmado?workspace=${encodeURIComponent(ws.current())}" target="_blank" rel="noopener">${icon('download')}PDF firmado</a>`);
    if (d.pdfs?.original) pdfBtns.push(`<a class="btn btn-sm" href="/api/contratos/${d.uid}/pdf/original?workspace=${encodeURIComponent(ws.current())}" target="_blank" rel="noopener">${icon('download')}PDF firmado original</a>`);
    if (d.pdfs?.administrativo) pdfBtns.push(`<a class="btn btn-sm" href="/api/contratos/${d.uid}/pdf/administrativo?workspace=${encodeURIComponent(ws.current())}" target="_blank" rel="noopener">${icon('download')}PDF administrativo sin firma</a>`);
    const pdfSrc = e === 'BORRADOR' ? 'previa' : d.pdfs?.firmado ? 'firmado' : d.pdfs?.enviado ? 'enviado' : '';
    const conv = convPorCorreo(d.cliente.correo).filter(x => x.uid !== d.uid);
    const ie = d.formato === 'ieso';
    return back + head(`${tituloContrato(d.formato)} · versión ${int(d.version)}`, esc(d.cliente.nombre), `${esc(d.cliente.correo)} · ${chip(e, vistoDe(d))}`, acts.join(''))
      + (sn ? panel('Identificadores', d.pdfs?.administrativo ? 'Los cambios posteriores a la firma aparecen en el PDF administrativo.' : '', kv(snNumeros.map(([k, l]) => [l, esc(snIdentificadores(d)[k] || '—')]))) : `<div class="grid g-hero">
        <section class="hero"><div><p class="t-label">Total a pagar</p><p class="t-hero" style="margin:10px 0 0">${esc(money(k.total_a_pagar))}</p>
          <p class="f">${int(q.length)} cuota${q.length === 1 ? '' : 's'} · ${esc(money(t.cuota.replace(',', '.')))} al mes durante ${int(t.meses)} mes${t.meses === 1 ? '' : 'es'}</p></div>
          <div class="goal"><dl class="kv sum"><dt>${ie ? '12 cuotas' : 'Precio del curso'}</dt><dd>${esc(money(k.precio_curso))}</dd>${(k.cargos || []).map(c => `<dt>${esc(c.concepto)}</dt><dd>${esc(money(c.monto))}</dd>`).join('')}<dt class="tot">Total a pagar</dt><dd class="tot">${esc(money(k.total_a_pagar))}</dd></dl></div></section>
        <div class="grid g2">
          ${metric('Estado', ctRecorrido(e, vistoDe(d)), esc(meta.l === 'Enviado' ? (vistoDe(d) ? 'Lo abrió el ' + fstamp(vistoDe(d)) : 'Todavía no lo abre') : meta.l === 'Firmado' ? 'Listo' : meta.l === 'Borrador' ? 'Sin enviar' : 'Necesita versión nueva'))}
          ${metric('Versión', int(d.version), d.version > 1 ? 'Las anteriores quedan en el registro' : 'Primera versión')}
          ${metric('Primera cuota', q[0] ? esc(money(q[0].monto)) : '—', q[0] ? 'Vence el ' + esc(fday(q[0].vencimiento)) : '')}
          ${metric('Última cuota', q.length ? esc(fday(q[q.length - 1].vencimiento)) : '—', ie ? `Plan ${d.ieso?.plan === 'familiar' ? 'familiar' : 'individual'} · N.º ${esc(d.numero || d.ieso?.numero || '—')}${d.ieso?.afiliados?.length ? ` · ${int(d.ieso.afiliados.length)} afiliado${d.ieso.afiliados.length === 1 ? '' : 's'}` : ''}` : `Descuento 1.ª cuota: ${esc(NF.format(Number(d.descuento) || 0))} %`)}
        </div></div>`)
      + `<div class="grid g2 mt">
        ${panel('Cliente', e === 'BORRADOR' ? 'Puedes corregirlo mientras sea borrador.' : e === 'FIRMADO' ? 'El documento firmado no cambia.' : 'Si lo corriges, el enlace enviado deja de servir y preparas otro.', kv([['Nombre', esc(d.cliente.nombre)], ['Cédula', esc(d.cliente.cedula || '—')], ['Teléfono', esc(d.cliente.telefono || '—')], ['Correo', esc(d.cliente.correo)]]) + (conv.length ? `<p class="f-note">${int(conv.length)} convenio${conv.length === 1 ? '' : 's'} más con este correo · <a href="${href('/con-convenio')}" data-ficha-correo="${esc(d.cliente.correo)}">Ver ficha</a></p>` : ''), e !== 'FIRMADO' && can('editar') && (!sn || puedeMod('convenios', 'editar')) ? `<button class="btn btn-sm" type="button" data-act="cliente">${icon('edit')}Editar datos</button>` : '')}
        ${panel('Enlace de firma', '', enlace)}
      </div>${panelObservacion(d)}
      <div class="mt">${panel(sn ? 'Contrato' : 'Convenio', sn ? '' : e === 'BORRADOR' ? 'Así quedará el convenio con los datos de este borrador. Se conserva la versión al preparar su enlace.' : 'El documento de esta versión.', (pdfBtns.length ? `<div class="acts pdf-acts">${pdfBtns.join('')}${pdfSrc ? `<button class="btn btn-sm" type="button" data-pdf-toggle aria-expanded="${state.detalle.verPdf}">${icon(state.detalle.verPdf ? 'eyeOff' : 'eye')}${state.detalle.verPdf ? 'Ocultar vista previa' : 'Ver vista previa'}</button>` : ''}</div>` : '<p class="muted" style="margin:0">Todavía no hay un PDF para este convenio.</p>') + (state.detalle.verPdf && pdfSrc ? `<agora-pdf class="pdf-vista" src="/api/contratos/${d.uid}/pdf/${pdfSrc}?workspace=${encodeURIComponent(ws.current())}&h=${pdfHuella(d)}"></agora-pdf>` : ''))}</div>
      ${sn ? '' : `<div class="mt">${panel('Cuotas', `${int(q.length)} pago${q.length === 1 ? '' : 's'} · ${t.cuotas_por_mes === 1 ? 'una al mes' : t.cuotas_por_mes + ' al mes'}`, table([{k: 'numero', l: 'Cuota', n: 1, f: int}, {k: 'vencimiento', l: 'Vence', f: v => esc(fday(v))}, {k: 'mes', l: 'Mes del curso', n: 1, f: int}, {k: 'monto', l: 'Monto', n: 1, f: v => esc(money(v))}], q, {empty: 'Sin cuotas.'}))}</div>`}`;
  },
};
/** 2.39.1 · Huella de los datos del convenio: cambia si se edita el borrador, para no mostrar una vista previa vieja. */
function pdfHuella(d) {
  const t = JSON.stringify([d.estado, d.version, d.contractVersion, d.calculo, d.cliente, d.observaciones, d.descuento, d.streamingnet, d.pdfs, d.observacionVigente]);
  let h = 5381; for (let i = 0; i < t.length; i++) h = ((h << 5) + h + t.charCodeAt(i)) | 0;
  return (h >>> 0).toString(36);
}
/* 2.49.12 · La observación es un solo campo y se edita en cualquier estado. El PDF que aceptó el cliente se conserva aparte. */
const puedeObservar = () => can('editar') && puedeMod('convenios', 'editar');
function panelObservacion(d) {
  if (!d.observaciones && !d.observacionVigente) return '';
  const v = d.observacionVigente;
  return `<div class="mt" data-observacion>${panel('Observación', '', `<div class="notas-posfirma"><p>${esc(d.observaciones || 'Sin observación.').replace(/\n/g, '<br>')}</p>${v ? `<small>Editada después de la firma por ${esc(v.por)} · ${esc(fstamp(v.fecha))}</small>` : ''}${puedeObservar() ? `<div><button class="btn btn-sm" type="button" data-act="observacion">${icon('edit')}Editar</button></div>` : ''}</div>`)}</div>`;
}
function editarObservacion(d) {
  const firmado = d.estado === 'FIRMADO', asocim = d.formato === 'asocim', nueva = asocim && !firmado && d.estado !== 'BORRADOR';
  const detalle = firmado ? 'Al guardar, el PDF firmado se genera de nuevo con este texto y con la firma. El que aceptó el cliente se conserva aparte.'
    : nueva ? 'Este convenio ya se envió: al guardar se crea una versión nueva y el enlace anterior deja de servir.'
    : asocim ? 'Aparece en el PDF del convenio.' : 'Queda en la ficha. No va en el documento que firma el cliente.';
  const s = openModal(modalHead(d.observaciones ? 'Editar observación' : 'Agregar observación', detalle) + `<form class="form" novalidate>
    <label class="fld">Observación<textarea name="texto" rows="6" maxlength="4000" autofocus>${esc(d.observaciones || '')}</textarea></label><p class="fld-err" role="alert"></p>
    <div class="form-ft"><button class="btn" type="button" data-close>Cancelar</button><button class="btn btn-cta" type="submit">${nueva ? 'Crear versión nueva' : 'Guardar observación'}</button></div></form>`);
  const f = s.querySelector('form'), err = f.querySelector('.fld-err');
  f.onsubmit = async ev => {
    ev.preventDefault(); const texto = f.texto.value.trim();
    if (texto === (d.observaciones || '').trim()) { toast('No hay cambios que guardar.'); return; }
    const b = f.querySelector('[type=submit]'); busy(b, true, 'Guardando…');
    try {
      const r = await api(`contratos/${d.uid}/observacion`, {method: 'POST', body: {texto}});
      closeModal(); DATA.contratos = null; await loadDetalle(d.uid, true); loadContratos(true).catch(() => {});
      toast(nueva ? `Versión ${r.version} creada como borrador.` : firmado ? 'Observación guardada. El PDF firmado ya la trae.' : 'Observación guardada.'); repaint();
    } catch (x) { busy(b, false); err.textContent = x.message; }
  };
}
function editarCalculo(d) {
  if (d.formato === 'streamingnet') return editarStreamingNet(d);
  if (d.formato === 'ieso') return editarIeso(d);
  const t = terminosDe(d), nueva = d.estado !== 'BORRADOR';
  const s = openModal(modalHead('Editar cálculo', nueva ? 'Este convenio ya se envió: al guardar se crea una versión nueva y el enlace anterior deja de servir.' : 'Los cambios se guardan en este borrador.') + `<form class="form" data-form="editar" novalidate>
    <div class="grid g2"><label class="fld">Cuota mensual ($)<input name="cuota" inputmode="decimal" value="${esc(t.cuota)}" autofocus></label><label class="fld">Meses<input name="meses" type="number" inputmode="numeric" min="1" max="20" value="${t.meses}"></label></div>
    <div class="grid g2"><label class="fld">Año de inicio<select name="anio">${[...new Set([...anios(), t.anio])].sort().map(y => `<option ${y === t.anio ? 'selected' : ''}>${y}</option>`).join('')}</select></label><label class="fld">Mes de inicio<select name="mes">${MESES.map((m, i) => `<option value="${i + 1}" ${i + 1 === t.mes ? 'selected' : ''}>${cap(m)}</option>`).join('')}</select></label></div>
    <div class="seg-fld">Cuotas por mes${seg('cpm-e', [['1', '1 cuota'], ['2', '2 cuotas'], ['4', '4 cuotas']], String(t.cuotas_por_mes), 'Cuotas por mes')}</div>
    <div class="grid g2"><label class="fld">Valor de la inscripción ($)<input name="inscripcion" inputmode="decimal" value="${esc(t.inscripcion)}"></label><label class="fld">Descuento 1.ª cuota (%)<input name="descuento" inputmode="decimal" value="${esc(t.descuento)}"></label></div>
    ${d.formato === 'asocim' ? observacionesConvenio(d.observaciones) : ''}
    <p class="fld-err" role="alert"></p>
    <div class="form-ft"><button class="btn" type="button" data-close>Cancelar</button><button class="btn btn-cta" type="submit">${nueva ? 'Crear versión nueva' : 'Guardar cálculo'}</button></div></form>`);
  const form = s.querySelector('form');
  form.onsubmit = async ev => {
    ev.preventDefault();
    const fd = new FormData(form), m = x => montoTexto(x); // 2.9.6: «40.50» ya no se vuelve 4050
    const cuota = m(fd.get('cuota')), ins = m(fd.get('inscripcion')) || '0';
    const err = form.querySelector('.fld-err');
    if (!/^\d+(\.\d{1,2})?$/.test(cuota) || !(num(cuota) > 0)) { err.textContent = 'La cuota mensual debe ser un monto mayor que cero.'; return; }
    if (!/^\d+(\.\d{1,2})?$/.test(ins)) { err.textContent = 'La inscripción debe ser un monto, o 0.'; return; }
    const otros = (d.calculo.cargos || []).filter(c => !/^inscripci/i.test(norm(c.concepto))).map(c => ({concepto: c.concepto, monto: String(c.monto)}));
    const cpm = form.querySelector('[data-seg="cpm-e"] .is-on')?.dataset.v || '1';
    const b = form.querySelector('[type=submit]'); busy(b, true, 'Guardando…');
    try {
      const r = await api(`contratos/${d.uid}/editar`, {method: 'POST', body: {cuota, meses: Number(fd.get('meses')), anio: Number(fd.get('anio')), mes: Number(fd.get('mes')), cuotas_por_mes: Number(cpm), ...(cpm === '4' && d.calculo.terminos?.viernes ? {viernes: d.calculo.terminos.viernes} : {}), cargos: [{concepto: 'Inscripción', monto: ins}, ...otros], descuento: m(fd.get('descuento')) || '0', ...(fd.has('observaciones') ? {observaciones: fd.get('observaciones')} : {})}});
      closeModal(); DATA.contratos = null; await loadDetalle(d.uid, true); loadContratos(true).catch(() => {});
      toast(nueva ? `Versión ${r.version} creada como borrador.` : 'Cálculo guardado.'); repaint();
    } catch (x) { busy(b, false); err.textContent = x.message; }
  };
}
function editarStreamingNet(d) {
  const posfirma = d.estado === 'FIRMADO', nueva = !posfirma && d.estado !== 'BORRADOR';
  const datos = snIdentificadores(d);
  const titulo = posfirma ? 'Editar identificadores' : 'Editar contrato';
  const detalle = posfirma ? 'Los cambios se guardan en la ficha y en un PDF administrativo sin firma. El PDF firmado conserva los datos que aceptó el cliente.' :
    nueva ? 'Al guardar se crea un borrador de una versión nueva y se desactiva el enlace anterior.' : '';
  const modal = openModal(modalHead(titulo, detalle) + `<form class="form" novalidate>
    ${snCampos(datos, posfirma)}
    <p class="fld-err" role="alert"></p>
    <div class="form-ft"><button class="btn" type="button" data-close>Cancelar</button><button class="btn btn-cta" type="submit">${posfirma ? 'Guardar identificadores' : nueva ? 'Crear versión nueva' : 'Guardar cambios'}</button></div></form>`, {wide: true});
  const form = modal.querySelector('form');
  form.onsubmit = async ev => {
    ev.preventDefault();
    let body = snLeer(form);
    if (posfirma) {
      body = Object.fromEntries(Object.entries(body).filter(([k, v]) => v !== (datos[k] ?? '')));
      if (!Object.keys(body).length) { toast('No hay cambios que guardar.'); return; }
    }
    const boton = form.querySelector('[type=submit]');
    form.querySelector('.fld-err').textContent = '';
    busy(boton, true, 'Guardando…');
    try {
      const r = await api(`contratos/${d.uid}/editar`, {method: 'POST', body});
      closeModal(); DATA.contratos = null;
      toast(posfirma ? 'Identificadores guardados.' : nueva ? `Versión ${r.version} creada como borrador.` : 'Contrato guardado.');
      await loadDetalle(d.uid, true); loadContratos(true).catch(() => {}); repaint();
    } catch (x) { busy(boton, false); form.querySelector('.fld-err').textContent = x.message; }
  };
}
/** 2.37.0 · «Editar cálculo» de un contrato de IESO: plan, afiliados, cuota, afiliación y primera cuota. */
function editarIeso(d) {
  const t = d.calculo.terminos || {}, x = d.ieso || {}, nueva = d.estado !== 'BORRADOR';
  const s = openModal(modalHead('Editar contrato', nueva ? 'Este contrato ya se envió: al guardar se crea una versión nueva y el enlace anterior deja de servir.' : 'Los cambios se guardan en este borrador.') + `<form class="form" data-form="editar" novalidate>
    ${iesoCampos({plan: x.plan, numero: d.numero || x.numero, af: (x.afiliados || []).map(a => ({n: a.nombre, c: a.cedula})), cuota: String(t.cuota || '').replace('.', ','), afiliacion: String(t.afiliacion ?? '10').replace('.', ','), inicio: t.inicio})}
    <p class="fld-err" role="alert"></p>
    <div class="form-ft"><button class="btn" type="button" data-close>Cancelar</button><button class="btn btn-cta" type="submit">${nueva ? 'Crear versión nueva' : 'Guardar cambios'}</button></div></form>`);
  const form = s.querySelector('form'), fs = form.querySelector('[data-ie-af]');
  form.querySelector('[name="plan"]').onchange = e => { fs.hidden = e.target.value !== 'familiar'; };
  form.onsubmit = async ev => {
    ev.preventDefault(); const err = form.querySelector('.fld-err'), r = iesoLeer(form); if (r.error) { err.textContent = r.error; return; }
    const b = form.querySelector('[type=submit]'); busy(b, true, 'Guardando…');
    try {
      const res = await api(`contratos/${d.uid}/editar`, {method: 'POST', body: r.ieso});
      closeModal(); DATA.contratos = null; await loadDetalle(d.uid, true); loadContratos(true).catch(() => {});
      toast(nueva ? `Versión ${res.version} creada como borrador.` : 'Contrato guardado.'); repaint();
    } catch (x) { busy(b, false); err.textContent = x.message; }
  };
}
function corregirCliente(d) {
  const c = d.cliente, nueva = d.estado !== 'BORRADOR', obj = d.formato === 'asocim' ? 'convenio' : 'contrato';
  const s = openModal(modalHead('Editar datos del cliente', nueva ? `Este ${obj} ya se envió: al guardar se crea una versión nueva y el enlace anterior deja de servir. Después prepara el enlace nuevo.` : 'El correo nuevo es el que recibe el enlace para firmar.') + `<form class="form" data-form="cliente" novalidate>
    <label class="fld">${d.formato === 'asocim' ? 'Nombre completo del estudiante o representante' : 'Nombre completo'}<input name="nombre" value="${esc(c.nombre)}" autocomplete="off" autofocus></label>
    <div class="grid g2"><label class="fld">Cédula<input name="cedula" value="${esc(c.cedula)}"></label><label class="fld">Teléfono<input name="telefono" value="${esc(c.telefono)}" inputmode="tel"></label></div>
    <label class="fld">Correo<input name="correo" type="email" value="${esc(c.correo)}"></label>
    <p class="fld-err" role="alert"></p><div class="form-ft"><button class="btn" type="button" data-close>Cancelar</button><button class="btn btn-cta" type="submit">${nueva ? 'Crear versión nueva' : 'Guardar datos'}</button></div></form>`);
  const form = s.querySelector('form');
  form.onsubmit = async ev => {
    ev.preventDefault(); const fd = Object.fromEntries(new FormData(form)); const err = form.querySelector('.fld-err');
    if (!fd.nombre.trim() || !fd.cedula.trim()) { err.textContent = 'El nombre y la cédula son obligatorios.'; return; }
    const b = form.querySelector('[type=submit]'); busy(b, true, 'Guardando…');
    try { const r = await api(`contratos/${d.uid}/cliente`, {method: 'POST', body: fd}); closeModal(); DATA.contratos = null; await loadDetalle(d.uid, true); loadContratos(true).catch(() => {}); toast(nueva && DATA.detalle[d.uid]?.estado === 'BORRADOR' ? `Versión ${r.version} creada como borrador. Prepara el enlace nuevo.` : nueva ? 'No había cambios: el enlace sigue igual.' : 'Datos del cliente corregidos.'); repaint(); }
    catch (x) { busy(b, false); err.textContent = x.message; }
  };
}
function avisoFlujoFirma(flujo) {
  if (!flujo) return '';
  const correo = flujo.correoAgregado ? 'Se completó el correo en la ficha. ' : '';
  if (flujo.estado === 'aceptado') return correo + 'La automatización recibió el enlace.';
  return correo + (flujo.motivo ? `Automatización de firma. ${flujo.motivo}` : '');
}
function enlaceModal(titulo, enlace, vence, extra = '') {
  const s = openModal(modalHead(esc(titulo), extra) + `<div class="secret link"><small>Enlace para que el cliente firme${vence ? ` · vence el ${esc(fstamp(vence))}` : ''}.</small><code>${esc(enlace)}</code><div class="row"><button class="btn btn-sm btn-cta" type="button" data-copy="${esc(enlace)}">${icon('split')}Copiar enlace</button></div></div><div class="form-ft"><button class="btn" type="button" data-close>Listo</button></div>`);
  return s;
}
async function accion(act, d) {
  const uid = d.uid, refresh = async () => { DATA.contratos = null; await loadDetalle(uid, true); loadContratos(true).catch(() => {}); repaint(); };
  if (act === 'editar') return editarCalculo(d);
  if (act === 'cliente') return corregirCliente(d);
  if (act === 'observacion') return editarObservacion(d);
  if (act === 'enviar') return confirmModal('Preparar enlace para el cliente', `Se congela la versión ${int(d.version)}, se genera el documento y <b>${esc(d.cliente.nombre)}</b> tiene este correo de contacto: <b>${esc(d.cliente.correo)}</b>. Revisa el cálculo y el convenio antes de enviar.`, 'Preparar convenio', async () => {
    const r = await api(`contratos/${uid}/enviar`, {method: 'POST'}); await refresh();
    // 2.20.0: el correo sale de verdad; si no se pudo, se dice por qué y queda el enlace para compartirlo.
    setTimeout(() => enlaceModal(r.delivery === 'correo' ? 'Convenio enviado' : 'Convenio listo, sin correo', r.enlace, r.vence, esc([r.message, avisoFlujoFirma(r.flujoFirma)].filter(Boolean).join(' '))), 200);
  });
  if (act === 'enlace') return confirmModal('Enviar un enlace nuevo', 'Se envía un enlace nuevo por correo y por la automatización si está configurada. El anterior dejará de servir.', 'Enviar enlace', async () => {
    const r = await api(`contratos/${uid}/enlace`, {method: 'POST'}); await refresh();
    setTimeout(() => enlaceModal('Enlace nuevo', r.enlace, r.vence, esc([r.message, avisoFlujoFirma(r.flujoFirma)].filter(Boolean).join(' '))), 200);
  });
  if (act === 'revocar') return confirmModal('Revocar enlace', 'El cliente no podrá firmar con el enlace actual. Para volver a enviarlo, edita el cálculo y crea una versión nueva.', 'Revocar enlace', async () => { await api(`contratos/${uid}/revocar`, {method: 'POST'}); await refresh(); toast('Enlace revocado.'); }, true);
  if (act === 'eliminar') return confirmModal('Eliminar borrador', 'Se borrará el borrador y su historial. No se puede deshacer.', 'Eliminar', async () => { await api(`contratos/${uid}`, {method: 'DELETE'}); delete DATA.detalle[uid]; DATA.contratos = null; toast('Borrador eliminado.'); go('/contratos'); }, true);
}

/* ---------- Buscador (Ctrl F desde 2.47.0): módulos, acciones y convenios ---------- */
/* ---------- Buscador: módulos, acciones y convenios ---------- */
function openCmd(initial = '') {
  const s = openModal(`<div class="cmdk-in">${icon('search')}<input type="search" placeholder="Busca un módulo, un cliente o una acción…" value="${esc(initial)}" aria-label="Buscar o ir a" autocomplete="off"></div><div class="cmdk-list" role="listbox"></div><div class="cmdk-ft"><span><kbd>↑</kbd><kbd>↓</kbd> moverte</span><span><kbd>Enter</kbd> abrir</span><span><kbd>Esc</kbd> cerrar</span></div>`, {cls: 'cmdk'});
  const inp = s.querySelector('input'), list = s.querySelector('.cmdk-list'); let sel = 0, items = [];
  const paintList = () => {
    const q = norm(inp.value.trim());
    const mods = ALL().map(id => ({g: GRUPOS[MODS[id].g].name, i: MODS[id].icon, c: MODS[id].c, t: MODS[id].name, d: moduleCaption(id), go: MODS[id].path}));
    const acc = [
      ...(can('editar') ? [{g: 'Acciones', i: 'plus', t: 'Nuevo convenio', d: 'Elige el contacto y arma el plan de pago', go: '/contratos/nuevo'},
        {g: 'Acciones', i: 'search', t: 'Buscar en la cartera', d: 'Contactos de la subcuenta, para crear un convenio', fn: () => { state.contactos.tab = 'agora'; go('/con-convenio'); }}] : []),
      ...(moduleAllowed('tareas') ? [{g: 'Acciones', i: 'check', t: 'Nueva tarea', d: 'Para ti o para alguien del equipo', fn: () => { go('/tareas'); setTimeout(() => tareaModal(), 260); }}] : []),
      {g: 'Acciones', i: 'athena', t: 'Preguntarle a Atenea', d: 'Resume tus cifras del sistema', fn: () => abrirAthena()},
      ...(agoraReady() ? [{g: 'Acciones', i: 'coins', t: 'Ventas ganadas', d: 'Completar las que están sin monto', fn: () => { if (ws) ws.pendingOppTab = 'won'; go('/oportunidades'); }}] : []),

      ...(ME && !esSuperAdmin() ? [{g: 'Acciones', i: 'lock', t: 'Cambiar mi clave', d: 'La del panel de Contratos', fn: claveModal}] : []),
      {g: 'Acciones', i: document.documentElement.dataset.theme === 'dark' ? 'sun' : 'moon', t: 'Cambiar tema', fn: toggleTheme},
      {g: 'Acciones', i: 'keyboard', t: 'Atajos de teclado', fn: keysModal},
    ];
    const conv = (DATA.contratos || []).map(c => ({g: 'Convenios', i: 'invoice', c: 'var(--mod-oro)', t: c.cliente, d: `${c.correo} · ${(ESTADO[c.estado]?.l || c.estado).toLowerCase()} · v${c.version}`, go: '/contratos/' + c.uid}));
    const tar = (DATOS.tareas || []).filter(t => t.estado !== 'hecha').map(t => ({g: 'Tareas', i: 'check', c: 'var(--mod-azul)', t: t.titulo, d: `${t.responsable || 'Sin asignar'}${t.vence ? ' · vence ' + fday(t.vence) : ''}`, go: '/tareas'}));
    items = [...mods, ...acc, ...conv, ...tar].filter(x => !q || norm(x.t + ' ' + (x.d || '') + ' ' + x.g).includes(q)).slice(0, 40);
    sel = Math.min(sel, Math.max(0, items.length - 1));
    let g = '';
    list.innerHTML = items.length ? items.map((x, i) => `${x.g !== g ? `<p class="mdm-gt">${(g = x.g)}</p>` : ''}<div class="mdm-i ${i === sel ? 'is-kb' : ''}" role="option" aria-selected="${i === sel}" data-i="${i}"><span class="mdm-ic" style="--c:${x.c || 'var(--brand)'}">${icon(x.i)}</span><span class="tx"><b>${esc(x.t)}</b>${x.d ? `<small>${esc(x.d)}</small>` : ''}</span></div>`).join('')
      : `<p class="empty"><b>Nada coincide</b>${can('editar') && q.length > 1 ? `<button class="btn btn-sm" type="button" data-agora>Buscar «${esc(inp.value.trim())}» en la cartera</button>` : 'Prueba con otro nombre.'}</p>`;
    // 2.50.20 · «Ada» también coincide con módulos: la búsqueda de personas se ofrece siempre, no solo cuando no hay nada.
    if (items.length && can('editar') && q.length > 1) list.insertAdjacentHTML('beforeend', `<p class="empty"><button class="btn btn-sm" type="button" data-agora>Buscar «${esc(inp.value.trim())}» en la cartera</button></p>`);
    list.querySelector('.is-kb')?.scrollIntoView({block: 'nearest'});
  };
  const run = i => { const x = items[i]; if (!x) return; closeModal(true); if (x.fn) x.fn(); else go(x.go); };
  inp.oninput = () => { sel = 0; paintList(); };
  inp.onkeydown = e => {
    if (e.key === 'ArrowDown') { e.preventDefault(); sel = Math.min(items.length - 1, sel + 1); paintList(); }
    if (e.key === 'ArrowUp') { e.preventDefault(); sel = Math.max(0, sel - 1); paintList(); }
    if (e.key === 'Enter') { e.preventDefault(); run(sel); }
  };
  list.onclick = e => {
    const it = e.target.closest('[data-i]'); if (it) return run(+it.dataset.i);
    if (e.target.closest('[data-agora]')) { const q = inp.value.trim(); closeModal(true); state.contactos.tab = 'agora'; go('/con-convenio'); buscarAgora(q); }
  };
  paintList(); inp.focus(); inp.select();
  if (!DATA.contratos && can('ver')) loadContratos().then(paintList).catch(() => {});
}

/* =====================================================================================
   Eventos (delegados: sirven para todas las vistas)
   ===================================================================================== */
let qT = 0;
document.addEventListener('input', e => {
  const t = e.target;
  if (t.matches('[data-form="nuevo"] input, [data-form="nuevo"] select, [data-form="nuevo"] textarea')) {
    const s = state.nuevo; if (t.name === 'viernes') { s.f.viernes = [...document.querySelectorAll('[data-form="nuevo"] [name=viernes]:checked')].map(x => +x.value); calcular(); return; }
    s.f[t.name] = t.value; if (t.name === 'plan') { const fs = document.querySelector('[data-form="nuevo"] [data-ie-af]'); if (fs) fs.hidden = t.value !== 'familiar'; paintSum(); return; }
    if (['cuota', 'meses', 'anio', 'mes', 'inscripcion', 'descuento', 'afiliacion', 'inicio'].includes(t.name) || /^af\dn$/.test(t.name)) calcular(); return;
  }
  if (t.matches('#app [data-f]')) {
    const st = state[R.view]; if (!st) return;
    st[t.dataset.f] = t.value; st.p = 0;
    if (R.view === 'auditoria' && t.tagName === 'SELECT') { audFiltrar(); return; }
    clearTimeout(qT); qT = setTimeout(() => { const pos = t.selectionStart; repaint(); const n = $(`#app [data-f="${t.dataset.f}"]`); if (n && n.tagName === 'INPUT') { n.focus(); try { n.setSelectionRange(pos, pos); } catch { /* tipo search */ } } }, t.tagName === 'SELECT' ? 0 : 160);
  }
});
document.addEventListener('submit', e => {
  const f = e.target.closest('[data-form]'); if (!f) return;
  e.preventDefault();
  if (f.dataset.form === 'buscar-agora') buscarAgora(f.consulta.value);
  if (f.dataset.form === 'buscar-nuevo') buscarNuevo(f.consulta.value);
  if (f.dataset.form === 'nuevo') crearConvenio(f.querySelector('[type=submit]'));
});
document.addEventListener('click', e => {
  const t = e.target, c = s => t.closest(s);
  if (c('[data-close]')) { closeModal(); return; }
  if (t.classList?.contains('scrim')) { if (!modal?.querySelector('[data-fijo]')) closeModal(); return; } // 2.39.0: la ventana «Crea tu clave» no se cierra
  let el;
  if ((el = c('[data-copy]'))) { copy(el.dataset.copy, 'Enlace copiado'); return; }
  if ((el = c('.seg-b')) && el.closest('.seg')) { // 2.12.0: el Tablero usa .seg-b dentro de la barra .per (sin .seg): ese clic lo maneja el Tablero
    const sg = el.closest('.seg'), key = sg.dataset.seg, v = el.dataset.v;
    sg.querySelectorAll('.seg-b').forEach(b => { const on = b === el; b.classList.toggle('is-on', on); b.setAttribute('aria-checked', String(on)); });
    placeThumbs(sg.parentElement, true);
    if (key === 'rol-sys' || key === 'cpm-e') return;
    if (key === 'estado') { Object.assign(state.contratos, {estado: v, p: 0}); repaint(); return; }
    if (key === 'ctab') { state.contactos.tab = v; state.contactos.p = 0; setTimeout(repaint, 220); return; }
    if (key === 'cpm') { state.nuevo.f.cuotasPorMes = v; calcular(); repaint(); return; }
    if (key === 'tema') { store.set('tema', v); applyTheme(); return; }
    if (key === 'menu') { store.set('menuModo', v); applyTheme(); topbar(); return; }
    return;
  }
  if ((el = c('[data-filter]'))) {
    const st = state[R.view], k = FKEY[R.view];
    if (st && k) { st[k] = st[k] === el.dataset.filter ? '' : el.dataset.filter; st.p = 0; repaint(); }
    return;
  }
  if (c('#b-search')) { openCmd(); return; }
  if (c('#b-theme')) { toggleTheme(); return; }
  if (c('[data-logout]')) { salir(); return; }
  if (c('[data-clave]')) { closePop(); claveModal(); return; }
  if (c('[data-keys]')) { closePop(); keysModal(); return; }
  if (c('[data-retry]')) { render(); return; }
  if (c('[data-registro-mas]')) { const b = c('[data-registro-mas]'); busy(b, true, 'Cargando…'); loadEventos(false, DATA.eventosResumen.sigue).then(repaint, x => { busy(b, false); toast(x.message); }); return; }
  if (c('[data-reload-registro]')) { DATA.eventos = null; render(); return; }
  if (c('[data-clear]')) { const st = state[R.view]; if (st) { st.q = ''; st.estado = ''; st.tipo = ''; st.p = 0; } repaint(); return; }
  if ((el = c('[data-page]'))) { const st = state[R.view]; st.p += +el.dataset.page; repaint(); $('#app .tools')?.scrollIntoView({block: 'nearest'}); return; }
  if ((el = c('[data-sort]'))) { const st = state[R.view], k = el.dataset.sort; st.sd = st.sk === k ? -st.sd : 1; st.sk = k; repaint(); return; }
  if ((el = c('[data-tab]'))) { state.contactos.tab = el.dataset.tab; repaint(); return; }
  if ((el = c('[data-ficha]'))) { fichaCliente(el.dataset.ficha); return; }
  if ((el = c('[data-ficha-correo]'))) { e.preventDefault(); const k = norm(el.dataset.fichaCorreo); fichaCliente(k); return; }
  if ((el = c('[data-ver-correo]'))) { Object.assign(state.contratos, {q: el.dataset.verCorreo, estado: '', p: 0}); go('/contratos'); return; }
  if ((el = c('[data-nuevo-ficha]'))) {
    conFichaConvenio(el, async () => {
      const {cliente} = await loadDetalle(el.dataset.nuevoFicha, true);
      return {...cliente, id: cliente.contact_id};
    }, nuevoCon); return;
  }
  if ((el = c('[data-crear]'))) {
    const r = state.contactos.resultados?.find(x => x.id === el.dataset.crear);
    if (r) conFichaConvenio(el, () => contactoParaConvenio(r), nuevoCon);
    return;
  }
  if ((el = c('[data-pick]'))) {
    const r = state.nuevo.resultados[+el.dataset.pick];
    conFichaConvenio(el, () => contactoParaConvenio(r), cliente => {
      elegirContacto(cliente); repaint(); calcular(); $('[data-form="nuevo"] [name="cedula"]')?.focus({preventScroll: true});
    }); return;
  }
  if (c('[data-cambiar]')) { state.nuevo.elegido = null; state.nuevo.calc = null; repaint(); return; }
  if (c('[data-nv-mano]')) { elegirContacto({id: null, nombre: '', correo: '', telefono: '', cedula: '', mano: true}); repaint(); $('[data-form="nuevo"] [name="nombre"]')?.focus({preventScroll: true}); return; }
  if (c('[data-pdf-toggle]')) { state.detalle.verPdf = !state.detalle.verPdf; repaint(); return; }
  if ((el = c('[data-act]'))) {
    const a = el.dataset.act;
    if (a === 'persona') return personaModal();
    const d = DATA.detalle[R.uid]; if (d) accion(a, d); return;
  }
  if ((el = c('[data-user]'))) { userMenu(+el.dataset.user, el); return; }
  if ((el = c('tr[data-href]')) && !c('a, button')) { go(el.dataset.href); return; }
  /* 2.1.19: el clic que abrió un menú (su botón) no lo cierra en el mismo momento. Antes, los menús
     «Columnas» y «Excel» de las tablas se abrían y este escucha los cerraba en el mismo clic. */
  if (pop && !c('.pop') && !(popAnchor && popAnchor.contains(e.target))) closePop();
});
document.addEventListener('keydown', e => {
  /* 2.47.0 · Ctrl F (⌘ F en Mac) abre el buscador de Ágora en lugar del de Chrome (decisión del usuario: sin Ctrl K).
     Con el buscador ya abierto, la segunda pulsación lo cierra y deja pasar la búsqueda propia del navegador. */
  if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && e.key.toLowerCase() === 'f' && (ME || AGORA_ME)) {
    if (modal?.classList.contains('cmdk') || modal?.querySelector('.cmdk-in')) { closeModal(true); return; }
    if (!modal) { e.preventDefault(); closePop(); openCmd(); }
    return;
  }
  if (e.key === 'Enter' && e.target.matches?.('tr[data-href]')) { go(e.target.dataset.href); return; }
  if (e.key === 'Escape') { if (pop) closePop(); else if (modal && !modal.querySelector('[data-fijo]')) closeModal(); return; }
  const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName) || document.activeElement?.isContentEditable;
  if (typing || e.metaKey || e.ctrlKey || e.altKey || (!ME && !AGORA_ME) || modal) return;
  const k = e.key.toLowerCase(), mods = ALL();
  const n = k === '0' ? 9 : (/^[1-9]$/.test(k) ? +k - 1 : -1);
  if (n >= 0 && mods[n]) { closePop(); go(MODS[mods[n]].path); }
  else if (k === 'j') { closePop(); abrirAthena(); }
  else if (k === 'n' && can('editar')) go('/contratos/nuevo');
  else if (k === 'd') toggleTheme();
  else if (k === '/') { const f = $('#app input[type=search]'); if (f) { e.preventDefault(); f.focus(); } }
  else if (e.key === '?') keysModal();
});

/* =====================================================================================
   Armazón de Agora Digital App
   -------------------------------------------------------------------------------------
   La barra de arriba, el menú de módulos, el periodo, los accesos de Inicio, Ajustes y
   Auditoría, el estado del espacio, el historial y Atenea. Todo con las piezas que ya
   trae el sistema de diseño: .tb con el vidrio esmerilado, .crumb, .mdm, .ath.

   Aquí vive también el puente con los módulos de Ágora: se montan tal como vienen, en un
   <section id="view" data-view="…">, que es el nodo que su propio código espera.
   ===================================================================================== */

var AG = (window.Agora || {});
var AG_READY = typeof AG.renderDashboard === 'function';
var ws = AG.workspace || null;

/* Se declaran con var a propósito: la primera ruta se calcula antes de que este bloque
   corra, y al preguntar «¿hay sesión?» tiene que responder «todavía no», no fallar. */
var AGORA_ME = null;          // sesión de Ágora
var AGORA_CONN = [];          // subcuentas a las que llega esta persona
var AGORA_REASON = null;
var unread = 0;               // conversaciones sin leer
var wonPendientes = 0;        // ventas ganadas sin monto
var ESPACIO = null;           // identidad del espacio: nombre y logo del cliente

function agoraReady() { return AG_READY && !!AGORA_ME; }
function agoraAdmin() { return agoraReady() && AGORA_ME.user?.role === 'administrator'; }
/** Quien manda en el sistema: el propietario de Ágora o la administración del panel. */
function esAdmin() { return agoraAdmin() || (!!ME && ME.rol === 'ADMIN'); }
function esMaster() { return ME?.rol === 'MASTER'; }
function esSuperAdmin() { return !!ME && ['MASTER','SUPERADMIN'].includes(ME.rol); }
function puedeAuditar() { return esAdmin(); }

/* ---------- API de Ágora (su propia base; ver assets/config.js) ---------- */
/* 2.50.7 · La sesión se cerró en el servidor (p. ej. suspendieron la subcuenta): se vuelve a la entrada sin esperar a que la persona recargue. */
function sesionCerrada() {
  if (!ME && !AGORA_ME) return;
  try { salirLocal(); } catch { location.href = '/entrar'; return; }
  toast('Tu sesión se cerró. Vuelve a entrar.');
}
async function agoraApi(path, {method = 'GET', body} = {}) {
  const epoch = NAV_EPOCH;
  if (SWITCHING && !['workspace/active', 'workspace/branding'].includes(path)) throw staleContext();
  let r;
  try {
    r = await navigationFetch(AGORA_API + path, {
      method, credentials: 'same-origin', cache: 'no-store',
      headers: {...(body !== undefined ? {'Content-Type': 'application/json'} : {}), ...(method !== 'GET' && AGORA_ME?.csrf ? {'X-CSRF-Token': AGORA_ME.csrf} : {})},
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error(navigator.onLine ? 'No se pudo conectar con el servidor. Inténtalo de nuevo.' : 'Sin conexión. Revisa tu internet.');
  }
  let d = {}; try { d = await r.json(); } catch { if (r.ok && r.status !== 204) throw new Error('El servidor no devolvió una respuesta válida. Revisa la conexión de la API.'); }
  checkContext(epoch);
  if (r.status === 401 && /^Debes iniciar sesión/.test(d.error || '')) sesionCerrada();
  if (r.status === 403 && AGORA_ME && !AGORA_ME.suspendida && /^Tu espacio (está suspendido|todavía no está activo)/.test(d.error || '')) location.reload();
  if (!r.ok) throw Object.assign(new Error(d.error || `No se pudo completar (código ${r.status}).`), {status: r.status, code: d.code, retryAfter: Number(d.retryAfter || r.headers.get('Retry-After')) || 0});
  return d;
}

/* ---------- Confirmación de acciones críticas ---------- */
function dialogoConfirmarAccionCritica({titulo = 'Confirmar acción crítica', subtitulo = '', itemNombre = '', itemTipo = '', motivo = '', consecuencias = [], textoConfirmar = 'Confirmar', peligro = true, onConfirm = async () => {}} = {}) {
  const s = openModal(modalHead(esc(titulo), esc(subtitulo)) + `
    <div class="form critical-dialog ${peligro ? 'is-danger' : 'is-warn'}">
      <div class="critical-target">
        <span class="critical-ic" aria-hidden="true">${icon(peligro ? 'warn' : 'shield')}</span>
        <div><strong>${esc(itemTipo || 'Elemento afectado')}</strong><code>${esc(itemNombre)}</code>${motivo ? `<p>${esc(motivo)}</p>` : ''}</div>
      </div>
      ${consecuencias.length ? `<div class="critical-list"><p>Qué va a pasar</p><ul>${consecuencias.map(c => `<li>${esc(c)}</li>`).join('')}</ul></div>` : ''}
      <p class="fld-err" role="alert"></p>
      <div class="form-ft"><button type="button" class="btn" data-close>Cancelar</button><button type="button" class="btn ${peligro ? 'btn-danger' : 'btn-cta'}" data-critical-ok>${icon(peligro ? 'lock' : 'check')}${esc(textoConfirmar)}</button></div>
    </div>`);
  const ok = s.querySelector('[data-critical-ok]'), err = s.querySelector('.fld-err');
  ok.onclick = async () => {
    busy(ok, true, 'Procesando…'); err.textContent = '';
    try { await onConfirm(); closeModal(); } catch (x) { busy(ok, false); err.textContent = x.message || 'No se pudo completar la acción.'; }
  };
  return s;
}
