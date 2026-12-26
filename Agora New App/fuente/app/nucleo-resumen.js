/* © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt. */
"use strict";
/* Ágora · núcleo · módulos propios: Resumen, Tareas y Auditoría. Fuente de public_html/assets/agora-app.js: se edita aquí y luego python3 tools/unir-app.py. */

/* =====================================================================================
   Módulos propios de Agora Digital App
   -------------------------------------------------------------------------------------
   Resumen (el pulso del negocio), Tareas, Auditoría y Usuarios y roles. Escritos con las
   piezas del sistema de diseño: .hero, .micro, .panel, .bars, .tw, .seg, .lt, svg.chart.

   Cada uno lee su propia ruta del servidor. Las formas de respuesta están documentadas
   en construccion/API.md; mientras el servidor no las tenga, el archivo de pruebas las
   responde con datos inventados.
   ===================================================================================== */

var DATOS = {resumen: null, dia: null, ads: null, eficacia: null, tareas: null, auditoria: null, usuarios: null};

/* ---------- Dinero del negocio: «US$ 285», «−US$ 783» ---------- */
const usd = v => {
  if (v === null || v === undefined || v === '' || !isFinite(Number(v))) return '—';
  const n = Number(v), abs = Math.abs(n);
  const cifra = Math.abs(abs % 1) > 0.004 ? NF.format(abs) : NI.format(Math.round(abs));
  return (n < 0 ? '−' : '') + 'US$ ' + cifra;
};
const firmado = v => (Number(v) > 0 ? '+' : '') + usd(v);

/* ---------- Paleta de los gráficos de reparto ---------- */
/* 2.12.0 · Escala de Ágora (manual de marca): vino, azul profundo, oro y sus tonos. Distingue asesores y fuentes sin un carnaval de colores. */
const PAL = ['var(--ag-1)', 'var(--ag-2)', 'var(--ag-4)', 'var(--ag-5)', 'var(--ag-6)', 'var(--ag-7)', 'var(--ag-8)']; // 2.12.3: dos familias (vino y azul profundo) y sus tonos; sin oro

/**
 * Rueda de reparto con su leyenda al lado. `items`: [{l, n}].
 * Se usa para las conversaciones sin leer por asesor, la fuente de los leads
 * y los leads asignados por usuario.
 */
function donut(items, {centro = '', rotulo = '', vacio = ''} = {}) {
  const lista = (items || []).filter(x => Number(x.n) > 0);
  const suma = lista.reduce((a, b) => a + Number(b.n), 0);
  if (!suma) return vacio ? `<p class="empty empty-sobrio">${esc(vacio)}</p>` : `<p class="empty"><b>Sin datos todavía</b>${esc(rotulo || 'No hay nada que repartir en este periodo.')}</p>`;
  const R = 52, C = 2 * Math.PI * R;
  let corrido = 0;
  const arcos = lista.map((it, i) => {
    const largo = (Number(it.n) / suma) * C;
    const arco = `<circle data-i="${i}" cx="70" cy="70" r="${R}" fill="none" stroke="${PAL[i % PAL.length]}" stroke-width="17" stroke-dasharray="${largo.toFixed(2)} ${(C - largo).toFixed(2)}" stroke-dashoffset="${(-corrido).toFixed(2)}" transform="rotate(-90 70 70)"><title>${esc(it.l)}: ${int(it.n)}</title></circle>`;
    corrido += largo;
    return arco;
  }).join('');
  return `<div class="dn">
    <svg class="dn-svg" viewBox="0 0 140 140" role="img" aria-label="${esc(rotulo || 'Reparto')}: ${esc(lista.map(x => `${x.l}, ${x.n}`).join('; '))}">
      <circle cx="70" cy="70" r="${R}" fill="none" stroke="var(--fill-3)" stroke-width="17"></circle>${arcos}
      <text x="70" y="70" class="dn-c" text-anchor="middle" dominant-baseline="central">${esc(centro || int(suma))}</text>
    </svg>
    <ul class="dn-lg">${lista.map((it, i) => `<li data-i="${i}"><i style="background:${PAL[i % PAL.length]}" aria-hidden="true"></i><span>${esc(it.l)}</span><b>${int(it.n)}</b></li>`).join('')}</ul>
  </div>`;
}

/** Línea con área, para la evolución del ingreso recurrente. `serie`: [{ym, v}]. */
function lineaArea(serie, {formato = usd} = {}) {
  const pts = (serie || []).filter(p => p && isFinite(Number(p.v)));
  if (pts.length < 2) return `<p class="empty"><b>Hace falta más historia</b>Con un solo mes todavía no hay línea que dibujar.</p>`;
  const W = 620, H = 260, L = 64, Rm = 14, T = 18, B = 34;
  const w = W - L - Rm, h = H - T - B;
  const vals = pts.map(p => Number(p.v));
  const tope = Math.max(...vals), piso = Math.min(0, ...vals);
  const esc10 = v => { const p = 10 ** Math.floor(Math.log10(v || 1)); const n = v / p; return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * p; };
  const alto = esc10(tope || 1);
  const x = i => L + (pts.length === 1 ? w / 2 : (i * w) / (pts.length - 1));
  const y = v => T + h - ((v - piso) / ((alto - piso) || 1)) * h;
  let rejilla = '';
  for (let k = 0; k <= 3; k++) {
    const v = piso + ((alto - piso) * k) / 3;
    rejilla += `<line class="gl" x1="${L}" x2="${W - Rm}" y1="${y(v).toFixed(1)}" y2="${y(v).toFixed(1)}" stroke-dasharray="3 5"/><text x="${L - 10}" y="${(y(v) + 4).toFixed(1)}" text-anchor="end">${esc(formato(v))}</text>`;
  }
  const linea = pts.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(Number(p.v)).toFixed(1)}`).join(' ');
  const area = `${linea} L${x(pts.length - 1).toFixed(1)} ${y(piso).toFixed(1)} L${x(0).toFixed(1)} ${y(piso).toFixed(1)} Z`;
  const puntos = pts.map((p, i) => `<circle class="ln-p" cx="${x(i).toFixed(1)}" cy="${y(Number(p.v)).toFixed(1)}" r="5"><title>${esc(mesNombre(p.ym))}: ${esc(formato(Number(p.v)))}</title></circle>`).join('');
  const rotulos = pts.map((p, i) => `<text x="${x(i).toFixed(1)}" y="${H - 10}" text-anchor="middle">${esc(mesCorto(p.ym))}</text>`).join('');
  return `<svg class="chart ln" viewBox="0 0 ${W} ${H}" role="img" aria-label="Evolución del ingreso recurrente: ${pts.map(p => `${mesCorto(p.ym)}, ${formato(Number(p.v))}`).join('; ')}">
    ${rejilla}<path class="ln-a" d="${area}"/><path class="ln-l" d="${linea}"/>${puntos}${rotulos}</svg>`;
}

/** Barras horizontales con la primitiva del sistema. `items`: [{l, v, texto}]. */
function barras(items) {
  const lista = items || [];
  if (!lista.length) return `<p class="empty"><b>Sin movimiento</b>No hay nada que mostrar en este periodo.</p>`;
  const tope = Math.max(1, ...lista.map(i => Number(i.v) || 0));
  return `<div class="bars">${lista.map(i => `<div class="bar-row"><span class="lab" title="${esc(i.l)}">${esc(i.l)}</span><span class="track"><span class="fill" style="width:${Math.min(100, (100 * (Number(i.v) || 0)) / tope).toFixed(1)}%"></span></span><span class="val">${esc(i.texto)}</span></div>`).join('')}</div>`;
}

/* =====================================================================================
   Resumen · el pulso del negocio
   ===================================================================================== */
const cargarResumen = async (forzar) => {
  if (!forzar && DATOS.resumen && DATOS.resumen.period === PERIODO) return DATOS.resumen;
  if (!esSuperAdmin()) return null; // Agora New App: el resumen solo lo ven dueña y superadmin (el servidor responde 403 al resto)
  const d = await agoraApi(`workspace/resumen?period=${encodeURIComponent(PERIODO)}`);
  DATOS.resumen = {...d, period: PERIODO};
  return DATOS.resumen;
};

/* La pantalla de inicio la arma ahora el módulo Gestión Comercial (tablero.js);
   de aquí solo se conserva cargarResumen(), que trae la identidad del espacio. */

/* =====================================================================================
   Tareas · lo que cada ejecutivo tiene pendiente
   ===================================================================================== */
const cargarTareas = async forzar => {
  if (!forzar && DATOS.tareas) return DATOS.tareas;
  const base = `workspace/tareas?period=${encodeURIComponent(PERIODO)}`, d = await agoraApi(base);
  // 2.50.20 · Vienen de 100 en 100, las más antiguas primero: se leen todas las páginas. Antes, con más de 100, las nuevas no salían.
  let todas = Array.isArray(d.items) ? d.items : [], sig = d.nextCursor;
  for (let i = 0; sig && i < 50; i++) { const p = await agoraApi(`${base}&cursor=${encodeURIComponent(sig)}`); todas = todas.concat(p.items || []); sig = p.nextCursor; }
  DATOS.tareas = todas; DATOS.equipoTareas = d.equipo || [];
  DATOS.tareasResumen = d.resumen || null;
  return DATOS.tareas;
};
const tareasPendientes = () => (DATOS.tareas || []).filter(t => t.estado !== 'hecha').length || null;
/* 2.50.16 · El día es el de quien mira. Antes era el universal: en Venezuela «hoy» pasaba a mañana desde las 8 de la noche. */
const hoyYMD = () => { const d = new Date(); return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(n => String(n).padStart(2, '0')).join('-'); };
/** 2.50.16 · Cuántas de las tareas que vencen hoy ya están hechas, y a qué hora es la siguiente. */
function tareasDia(lista) {
  if (!lista.length) return '';
  const d = new Date(), ahora = String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
  const hechas = lista.filter(t => t.estado === 'hecha').length, quedan = lista.length - hechas;
  const prox = lista.filter(t => t.estado !== 'hecha' && t.hora && t.hora.slice(0, 5) >= ahora).map(t => t.hora.slice(0, 5)).sort()[0];
  const hora = prox ? new Date('2026-01-01T' + prox).toLocaleTimeString('es-VE', {hour: 'numeric', minute: '2-digit'}) : '';
  return `<section class="panel mt tr-dia" aria-label="Avance de hoy"><div><b>${int(hechas)} de ${int(lista.length)} ${lista.length === 1 ? 'tarea de hoy hecha' : 'tareas de hoy hechas'}</b><span>${quedan ? `${quedan === 1 ? 'Queda 1' : 'Quedan ' + int(quedan)}${hora ? ` · la próxima, a las ${esc(hora)}` : ''}` : 'Todo lo de hoy está hecho'}</span></div>
    <span class="kpi-barra" role="progressbar" aria-label="Tareas de hoy hechas" aria-valuemin="0" aria-valuemax="${lista.length}" aria-valuenow="${hechas}"><i style="width:${Math.round(hechas * 100 / lista.length)}%"></i></span></section>`;
}
const ORIGEN = {recordatorio: 'Recordatorio de chat', manual: 'Creada a mano', sistema: 'Del sistema', convenio: 'Convenio'};

V.tareas = {
  need: () => cargarTareas(),
  render() {
    const st = state.tareas;
    const lede = 'Lo que cada ejecutivo tiene por delante. Los recordatorios que pones en un chat caen aquí solos.';
    const acts = `<button class="btn btn-cta" type="button" data-tarea-nueva>${icon('plus')}Nueva tarea</button>`;
    const cabeza = head('Seguimiento', 'Tareas', lede, acts);
    if (this.error) return cabeza + failed(this.error);
    if (!DATOS.tareas) return cabeza + loading();

    const todas = DATOS.tareas, hoy = hoyYMD();
    const abiertas = todas.filter(t => t.estado !== 'hecha');
    const vencidas = abiertas.filter(t => t.vence && t.vence < hoy);
    const deHoy = abiertas.filter(t => t.vence === hoy);
    const hechas = todas.filter(t => t.estado === 'hecha');
    const responsables = [...new Set(todas.map(t => t.responsable).filter(Boolean))];

    const q = norm(st.q);
    let filas = todas.filter(t => {
      if (st.estado === 'abiertas' && t.estado === 'hecha') return false;
      if (st.estado === 'vencidas' && !(t.estado !== 'hecha' && t.vence && t.vence < hoy)) return false;
      if (st.estado === 'hoy' && t.vence !== hoy) return false;
      if (st.estado === 'hechas' && t.estado !== 'hecha') return false;
      if (st.resp && t.responsable !== st.resp) return false;
      return !q || norm(`${t.titulo} ${t.contacto || ''} ${t.responsable || ''}`).includes(q);
    });
    filas = sortRows(filas, st);

    const cols = [
      {k: 'titulo', l: 'Tarea', sort: 1, f: (v, r) => `<span class="who-cell"><b>${esc(v)}</b><small>${esc(ORIGEN[r.origen] || 'Tarea')}${r.detalle ? ' · ' + esc(r.detalle) : ''}</small></span>`},
      {k: 'contacto', l: 'Contacto', f: (v, r) => v ? `<button class="lnk-btn" type="button" data-tarea-chat="${esc(r.conversationId || '')}" data-contacto="${esc(r.contactId || '')}">${esc(v)}</button>` : '<span class="muted">—</span>'},
      {k: 'responsable', l: 'Responsable', sort: 1, f: v => esc(v || 'Sin asignar')},
      {k: 'vence', l: 'Vence', sort: 1, f: (v, r) => {
        if (!v) return '<span class="muted">Sin fecha</span>';
        const tarde = r.estado !== 'hecha' && v < hoy;
        return `<span class="${tarde ? 'down' : ''}" title="${esc(v)}">${esc(fday(v))}${r.hora ? ' · ' + esc(r.hora) : ''}</span>`;
      }},
      {k: 'estado', l: 'Estado', f: v => v === 'hecha' ? '<span class="lt lt-ok"><i aria-hidden="true"></i>Hecha</span>' : '<span class="lt lt-warn"><i aria-hidden="true"></i>Pendiente</span>'},
      {k: 'id', l: '', cls: 'act', f: (v, r) => r.estado === 'hecha'
        ? `<button class="btn btn-sm" type="button" data-tarea-abrir="${esc(v)}">Reabrir</button>`
        : `<button class="btn btn-sm btn-tint" type="button" aria-label="Marcar hecha" data-tarea-hecha="${esc(v)}">${icon('check')}<span>Marcar hecha</span></button>`},
    ];

    return cabeza
      + `<div class="grid g4">
        ${metric('Para hoy', int(deHoy.length), deHoy.length ? 'Escribe o llama hoy mismo' : 'Nada vence hoy', {filter: 'hoy', on: st.estado === 'hoy'})}
        ${metric('Vencidas', int(vencidas.length), vencidas.length ? 'Pasó la fecha y siguen abiertas' : 'Ninguna atrasada', {filter: 'vencidas', on: st.estado === 'vencidas'})}
        ${metric('Abiertas', int(abiertas.length), `${int(todas.length)} en total`, {filter: 'abiertas', on: st.estado === 'abiertas'})}
        ${metric('Hechas', int(hechas.length), 'En este periodo', {filter: 'hechas', on: st.estado === 'hechas'})}
      </div>`
      + tareasDia(todas.filter(t => t.vence === hoy && (!st.resp || t.responsable === st.resp)))
      + `<section class="panel mt"><div class="tools">${searchFld(st.q, 'Tarea, contacto o responsable')}
          <label class="fld">Responsable<select data-f="resp"><option value="">Todos</option>${responsables.map(r => `<option value="${esc(r)}" ${st.resp === r ? 'selected' : ''}>${esc(r)}</option>`).join('')}</select></label>
          ${st.q || st.resp || st.estado ? '<button class="btn clear" type="button" data-clear>Quitar filtros</button>' : ''}</div>
        ${table(cols, filas, {sortKey: st.sk, sortDir: st.sd, empty: '<b>No hay tareas con estos filtros</b>Prueba con otro responsable o quita los filtros.'})}
        <p class="src">Los recordatorios que pones desde un chat aparecen aquí y dejan la conversación de primera en la bandeja hasta que escribes.</p></section>`;
  },
};

function tareaModal(previa) {
  const hoy = hoyYMD();
  const s = openModal(modalHead(previa?.titulo ? 'Editar tarea' : 'Nueva tarea', 'Queda a nombre de quien la tiene que hacer, con su fecha.') + `<form class="form" novalidate>
    <label class="fld">¿Qué hay que hacer?<input name="titulo" value="${esc(previa?.titulo || '')}" autofocus placeholder="Llamar para confirmar la inscripción"></label>
    <label class="fld">Detalle (opcional)<input name="detalle" value="${esc(previa?.detalle || '')}" placeholder="Quedó en responder después de hablar con su esposo"></label>
    <div class="grid g2">
      <label class="fld">Fecha<input name="vence" type="date" value="${esc(previa?.vence || hoy)}" min="${hoy}"></label>
      <label class="fld">Hora<input name="hora" type="time" value="${esc(previa?.hora || '09:00')}"></label>
    </div>
    <label class="fld">Responsable<input name="responsable" value="${esc(previa?.responsable || quienSoy())}"></label>
    <p class="fld-err" role="alert"></p>
    <div class="form-ft"><button class="btn" type="button" data-close>Cancelar</button><button class="btn btn-cta" type="submit">Guardar tarea</button></div></form>`);
  const f = s.querySelector('form');
  f.onsubmit = async ev => {
    ev.preventDefault();
    const fd = Object.fromEntries(new FormData(f)), err = f.querySelector('.fld-err');
    if (!fd.titulo.trim()) { err.textContent = 'Escribe qué hay que hacer.'; return; }
    const b = f.querySelector('[type=submit]'); busy(b, true, 'Guardando…');
    try {
      await agoraApi('workspace/tareas', {method: 'POST', body: {...fd, origen: previa?.origen || 'manual', contactId: previa?.contactId || null, conversationId: previa?.conversationId || null}});
      closeModal(); await cargarTareas(true); repaint(); toast('Tarea guardada.');
    } catch (x) { busy(b, false); err.textContent = x.message; }
  };
}
async function cambiarTarea(id, estado) {
  try { await agoraApi(`workspace/tareas/${encodeURIComponent(id)}/estado`, {method: 'POST', body: {estado}}); await cargarTareas(true); repaint(); toast(estado === 'hecha' ? 'Tarea marcada como hecha.' : 'Tarea reabierta.'); }
  catch (x) { toast(x.message); }
}

/* =====================================================================================
   Auditoría · la trazabilidad
   ===================================================================================== */
/* 2.50.20 · Los nombres de módulos y acciones, el filtro y los totales los da el servidor (Services/Rastro.php). */
let MODULOS_AUD = {};
const audPedir = (cursor = '') => { const st = state.auditoria;
  return agoraApi(`workspace/auditoria?period=${encodeURIComponent(PERIODO)}${st.modulo ? '&modulo=' + encodeURIComponent(st.modulo) : ''}${st.actor ? '&actor=' + encodeURIComponent(st.actor) : ''}${cursor ? '&cursor=' + cursor : ''}`); };
const cargarAuditoria = async forzar => {
  if (!forzar && DATOS.auditoria) return DATOS.auditoria;
  const d = await audPedir();
  MODULOS_AUD = d.grupos || {}; DATOS.auditoria = d.items || []; DATOS.auditoriaResumen = {...d.resumen, actores: d.actores || [], sigue: d.nextCursor || ''};
  return DATOS.auditoria;
};
/* Trae las 100 siguientes y las suma a la lista. */
async function audMas(boton) {
  busy(boton, true, 'Cargando…');
  try { const d = await audPedir(DATOS.auditoriaResumen.sigue); DATOS.auditoria = DATOS.auditoria.concat(d.items || []); DATOS.auditoriaResumen.sigue = d.nextCursor || ''; repaint(); }
  catch (x) { busy(boton, false); toast(x.message); }
}
async function audFiltrar() { state.auditoria.p = 0; try { await cargarAuditoria(true); } catch (x) { toast(x.message); } repaint(); }

V.auditoria = {
  need: () => cargarAuditoria(),
  render() {
    const st = state.auditoria;
    const lede = 'Quién tocó cada contacto, qué cambió, cuándo y desde dónde. Nada se borra de aquí.';
    const acts = `<button class="btn" type="button" data-aud-exportar>${icon('download')}Exportar</button><button class="btn" type="button" data-aud-recargar>${icon('refresh')}Actualizar</button>`;
    const cabeza = head('Trazabilidad', 'Auditoría', lede, acts);
    if (this.error) return cabeza + failed(this.error);
    if (!DATOS.auditoria) return cabeza + loading();

    const todos = DATOS.auditoria, r0 = DATOS.auditoriaResumen || {}, actores = r0.actores || [];

    const q = norm(st.q);
    const filas = todos.filter(e => !q || norm(`${e.actor} ${e.accionTexto} ${e.objeto || ''} ${e.detalle || ''}`).includes(q));
    const per = erpPagina(50), pagina = filas.slice(st.p * per, st.p * per + per);

    const cols = [
      {k: 'at', l: 'Cuándo', f: v => `<span class="who-cell"><b>${esc(when(v))}</b><small>${esc(fstamp(v))}</small></span>`},
      {k: 'actor', l: 'Quién', f: (v, r) => `<span class="who-cell"><b>${esc(v)}</b><small>${esc(r.rol || '')}</small></span>`},
      {k: 'accion', l: 'Qué hizo', f: (v, r) => `<span class="sc sc-${{ok: 'ok', bad: 'bad', warn: 'warn', gray: 'gray', info: 'info'}[r.tono] || 'gray'}">${esc(r.accionTexto || accionLegible(v))}</span>`},
      {k: 'modulo', l: 'Módulo', f: v => esc(MODULOS_AUD[v] || v)},
      {k: 'objeto', l: 'Sobre qué', f: (v, r) => `<span class="who-cell"><b>${esc(v || '—')}</b>${r.detalle ? `<small>${esc(r.detalle.slice(0, 120))}</small>` : ''}</span>`},
      {k: 'id', l: '', cls: 'act', f: (v, r) => `<button class="btn btn-sm" type="button" data-aud="${esc(v)}">Ver</button>`},
    ];

    return cabeza
      + `<div class="grid g4">
        ${metric('Movimientos del mes', int(r0.todos || 0), mesNombre(PERIODO))}
        ${metric('Últimas 24 horas', int(r0.hoy || 0), 'Dentro del mes elegido')}
        ${metric('Personas', int(r0.personas || 0), 'Dejaron rastro en el mes')}
        ${metric('Acciones delicadas', int(r0.delicadas || 0), 'Borrados, claves, permisos y descargas')}
      </div>`
      + `<section class="panel mt"><div class="tools">${searchFld(st.q, 'Persona, contacto o detalle')}
          <label class="fld">Módulo<select data-f="modulo"><option value="">Todos</option>${Object.keys(MODULOS_AUD).map(m => `<option value="${m}" ${st.modulo === m ? 'selected' : ''}>${esc(MODULOS_AUD[m])}</option>`).join('')}</select></label>
          <label class="fld">Persona<select data-f="actor"><option value="">Todas</option>${actores.map(a => `<option value="${esc(a)}" ${st.actor === a ? 'selected' : ''}>${esc(a)}</option>`).join('')}</select></label>
          ${st.q || st.modulo || st.actor ? '<button class="btn clear" type="button" data-clear>Quitar filtros</button>' : ''}</div>
        ${table(cols, pagina, {empty: '<b>No hay movimientos con estos filtros</b>Prueba con otro módulo o con otra persona.'})}${pager(st, filas.length, per)}
        <div class="form-ft"><p class="src">${int(todos.length)} de ${int(r0.total || 0)} movimientos cargados${q ? '. La búsqueda mira los cargados' : ''}.</p>${r0.sigue ? '<button class="btn" type="button" data-aud-mas>Cargar más</button>' : ''}</div></section>`;
  },
};

const audValor = v => v == null || v === '' ? '—' : typeof v === 'boolean' ? (v ? 'Sí' : 'No') : typeof v === 'object' ? JSON.stringify(v) : String(v);
function auditoriaDetalle(id) {
  const e = (DATOS.auditoria || []).find(x => String(x.id) === String(id));
  if (!e) return;
  const cambios = e.antes || e.despues
    ? `<h4 class="h4">Qué cambió</h4><div class="tw"><table><thead><tr><th>Campo</th><th>Antes</th><th>Después</th></tr></thead><tbody>${
      Object.keys({...(e.antes || {}), ...(e.despues || {})}).map(k => `<tr><td>${esc(k)}</td><td class="muted">${esc(audValor((e.antes || {})[k]))}</td><td><b class="strong">${esc(audValor((e.despues || {})[k]))}</b></td></tr>`).join('')
    }</tbody></table></div>` : '';
  openModal(modalHead(esc(e.accionTexto || e.accion), esc(fstamp(e.at)))
    + kv([
      ['Persona', `${esc(e.actor)}${e.rol ? ' · ' + esc(e.rol) : ''}`],
      ['Módulo', esc(MODULOS_AUD[e.modulo] || e.modulo)],
      ['Sobre qué', esc(e.objeto || '—')],
      ['Detalle', esc(e.detalle || '—')],
      ['Dirección IP', esc(e.ip || '—')],
    ])
    + cambios
    + `<div class="form-ft">${e.contactId ? `<button class="btn btn-tint" type="button" data-aud-contacto="${esc(e.contactId)}">${icon('user')}Abrir la ficha</button>` : ''}<button class="btn" type="button" data-close>Cerrar</button></div>`);
}

