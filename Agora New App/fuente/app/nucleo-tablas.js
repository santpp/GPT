/* © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt. */
"use strict";
/* Ágora · núcleo · tablas: menú de columna, «Agregar manual», arranque de sesiones y AgoraHost (widgets y menú Inicio). Fuente de public_html/assets/agora-app.js: se edita aquí y luego python3 tools/unir-app.py. */

/* =====================================================================================
   Menú de cada columna (el botón ⋮ del encabezado)
   ===================================================================================== */
async function teMenuColumna(ed, th, boton, {ordenar} = {}) {
  try { await teAsegurar(ed); } catch (x) { toast(x.message); return; }
  if (ed.tipo === 'campos' && !th.dataset.teCol) { const n = teNorm(teTituloTh(th)); const c = ed.cols.find(c => teNorm(c.base || '') === n || teNorm(c.titulo) === n); if (c) th.dataset.teCol = c.id; }
  const c = ed.colDeTh(th), i = c ? ed.cols.indexOf(c) : -1, admin = ed.puedeEditar();
  const nombre = teTituloTh(th);
  const op = (k, ic, t, sub = '') => `<button type="button" class="mg-op" data-te-op="${k}">${icon(ic)}<span><b>${t}</b>${sub ? `<small>${sub}</small>` : ''}</span></button>`;
  const p = openPop(boton, `<p class="xt-pop-h">${esc(nombre)}</p>
    ${ordenar ? op('asc', 'trend', 'Ordenar de menor a mayor') + op('desc', 'trend', 'Ordenar de mayor a menor') : ''}
    ${admin && c ? `<form class="te-ren" novalidate><label class="fld"><span class="fld-l">Cambiar nombre</span><span class="te-ren-r"><input name="t" maxlength="60" value="${esc(c.titulo)}"><button class="btn btn-sm btn-cta" type="submit">Listo</button></span></label><p class="fld-err" role="alert"></p></form>` : ''}
    ${admin && c && !c.bloqueado ? op('ocultar', 'eye', 'Ocultar columna', 'Vuelve con «Columnas»') : ''}
    ${admin && c && i > 0 ? op('izq', 'chev', 'Mover a la izquierda') : ''}
    ${admin && c && i < ed.cols.length - 1 ? op('der', 'chev', 'Mover a la derecha') : ''}
    ${admin ? op('agregar', 'plus', 'Agregar columna aquí', 'Una columna propia a la derecha') : ''}
    ${admin && c?.propia ? op('quitar', 'trash', 'Quitar columna', 'Sus datos guardados no se borran') : ''}
    ${admin ? op('todas', 'sidebar', 'Todas las columnas…', 'Nombre, orden y columnas visibles') : op('todas', 'sidebar', 'Columnas visibles…')}`, 'xt-pop te-pop', {align: 'left'});
  if (!p) return;
  const guardar = async (cols, msg) => { closePop(); try { await teGuardarCols(ed, cols); toast(msg); teRefrescar(); } catch (x) { toast(x.message); } };
  const f = p.querySelector('.te-ren');
  if (f) f.onsubmit = e => {
    e.preventDefault(); const t = f.t.value.trim().replace(/\s+/g, ' '), er = f.querySelector('.fld-err');
    if (!t) { er.textContent = 'Escribe un nombre.'; return; }
    if (!teNombreLibre(ed.cols, t, c)) { er.textContent = 'Ya hay una columna con ese nombre.'; return; }
    guardar(ed.cols.map(x => x === c ? {...x, titulo: t} : x), `La columna ahora se llama «${t}».`);
  };
  p.addEventListener('click', e => {
    const k = e.target.closest('[data-te-op]')?.dataset.teOp; if (!k) return;
    if (k === 'asc' || k === 'desc') { closePop(); ordenar?.(k === 'asc' ? 1 : -1); return; }
    if (k === 'ocultar') { if (ed.cols.filter(x => x.visible).length <= 1) { toast('Deja al menos una columna visible.'); return; } guardar(ed.cols.map(x => x === c ? {...x, visible: false} : x), `Ocultaste «${c.titulo}». Vuelve a mostrarla desde «Columnas».`); return; }
    if (k === 'izq' || k === 'der') { const cols = [...ed.cols], j = i + (k === 'izq' ? -1 : 1); [cols[i], cols[j]] = [cols[j], cols[i]]; guardar(cols, 'Columna movida.'); return; }
    if (k === 'quitar') { closePop(); confirmModal('Quitar columna', `La columna «${esc(c.titulo)}» deja de mostrarse en la tabla, el Excel y el formulario. Sus datos guardados no se borran.`, 'Quitar', async () => { await teGuardarCols(ed, ed.cols.filter(x => x !== c)); toast('Columna quitada.'); teRefrescar(); }, true); return; }
    if (k === 'agregar') { closePop(); teEditorColumnas(ed, {agregarEn: i >= 0 ? i : ed.cols.length - 1}); return; }
    if (k === 'todas') { closePop(); if (admin) teEditorColumnas(ed, {foco: i >= 0 ? i : null}); else boton.closest('.xt-wrap, .panel, section, #app')?.querySelector('.xt-cols')?.click(); }
  });
  f?.t.focus(); f?.t.select();
}

/* =====================================================================================
   «Agregar manual»: formulario armado con las columnas de la tabla
   ===================================================================================== */
function teInput(c, v) {
  const n = `name="${esc(c.id)}"`, req = c.requerido ? 'required' : '', val = v == null ? '' : v;
  switch (c.tipo) {
    case 'numero': return `<input ${n} ${req} inputmode="decimal" value="${esc(val)}" placeholder="0,00">`;
    case 'fecha': return `<input ${n} ${req} type="date" value="${esc(/^\d{4}-\d{2}-\d{2}$/.test(val) ? val : '')}">`;
    case 'correo': return `<input ${n} ${req} type="email" autocomplete="off" value="${esc(val)}" placeholder="nombre@empresa.com">`;
    case 'telefono': return `<input ${n} ${req} type="tel" value="${esc(val)}" placeholder="+58 414 1234567">`;
    case 'lista': return `<select ${n} ${req}><option value="">Elige…</option>${(c.opciones || []).map(o => `<option ${o === val ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select>`;
    case 'si_no': return `<select ${n} ${req}><option value="">—</option><option value="Sí" ${val === true || val === 'Sí' ? 'selected' : ''}>Sí</option><option value="No" ${val === false || val === 'No' ? 'selected' : ''}>No</option></select>`;
    default: return String(val).length > 80 ? `<textarea ${n} ${req} rows="3" maxlength="2000">${esc(val)}</textarea>` : `<input ${n} ${req} maxlength="2000" value="${esc(val)}">`;
  }
}
/**
 * Abre el formulario. ed: el editor de la tabla (o uno armado para el encabezado de un módulo de registros).
 * fila: una fila manual para editarla (solo tablas del reporte).
 */
async function teAgregarManual(ed, fila = null) {
  let cols = ed.cols;
  if (ed.tipo === 'campos') { try { const cs = await camposDe(ed.reg); cols = cs.map(c => ({id: c.clave, titulo: c.titulo, tipo: c.tipo, opciones: c.opciones, visible: c.visible, requerido: c.requerido, propia: c.personalizado, ayuda: c.ayuda})); } catch (x) { toast(x.message); return; } }
  const ventaPropia = ed.tipo === 'campos' && ed.reg === 'ventas' && ESPACIO?.permisos?.soloAsignado === true;
  cols = cols.filter(c => c.visible && c.id !== 'id' && (!ventaPropia || c.id !== 'vendedor'));
  if (ed.tipo === 'campos' && ed.reg === 'ventas') { // 2.50.24 · el producto se elige de los creados
    const cat = await cargarCatalogo().catch(() => null), nombres = (cat || CATALOGO)?.productos?.filter(p => p.activo !== false).map(p => p.nombre) || [];
    cols = cols.map(c => c.id === 'producto' ? {...c, tipo: 'lista', opciones: nombres, ayuda: nombres.length ? c.ayuda : 'Todavía no hay productos creados. Se crean en Productos y servicios.'} : c);
  }
  if (!cols.length) { toast('Esta tabla no tiene columnas visibles. Muestra alguna desde «Columnas».'); return; }
  const mod = MODS[ed.modulo]?.name || ed.modulo, per = tePeriodo(ed.modulo);
  const mes = per ? new Date(per + '-15').toLocaleDateString('es-VE', {month: 'long', year: 'numeric'}) : '';
  const sub = fila ? 'Cambia los datos de la fila que agregaste a mano.' : ed.tipo === 'campos' ? `Crea un registro nuevo en ${esc(mod)} con las columnas que definiste.` : `La fila se agrega a la tabla${mes ? ' de ' + esc(mes) : ''} con las columnas que definiste.`;
  const campo = c => `<label class="fld ${c.tipo === 'texto' && cols.length > 6 ? '' : ''}"><span class="fld-l">${esc(c.titulo)}${c.requerido ? ' <span class="req" aria-hidden="true">*</span>' : ''}</span>${teInput(c, fila?.datos?.[c.id])}<span class="fld-err" data-err="${esc(c.id)}"></span>${c.ayuda ? `<small class="fld-help">${esc(c.ayuda)}</small>` : ''}</label>`;
  const s = openModal(modalHead(fila ? 'Editar fila' : 'Agregar manual · ' + esc(ed.nombre || mod), sub) + `<form class="bx-form te-form" novalidate>
      <div class="te-form-g">${cols.map(campo).join('')}</div>
      <p class="fld-err te-err" role="alert"></p>
      <div class="bx-foot"><p class="bx-help">${ed.tipo === 'campos' ? 'También puedes cargar muchos a la vez con «Excel → Cargar desde Excel».' : 'Las columnas se cambian con «Columnas» en la tabla.'}</p><div class="acts">${fila && (ed.modulo !== 'contactos' || esSuperAdmin()) /* 2.34.8: los contactos solo los quitan los dueños */ ? '<button class="btn btn-danger" type="button" data-te-quitar>Quitar fila</button>' : ''}<button class="btn" type="button" data-close>Cancelar</button><button class="btn btn-cta" type="submit">${fila ? 'Guardar' : 'Agregar'}</button></div></div>
    </form>`, {wide: cols.length > 4});
  const f = s.querySelector('form'), err = s.querySelector('.te-err');
  f.querySelector('input, select, textarea')?.focus();
  const leer = () => {
    const datos = {}; let mal = 0;
    for (const c of cols) {
      const el = f.elements[c.id], fe = f.querySelector(`[data-err="${CSS.escape(c.id)}"]`); if (!el) continue;
      let v = el.value; if (c.tipo === 'si_no') v = v === 'Sí' ? true : v === 'No' ? false : '';
      const [val, e] = teCelda(c, v);
      fe.textContent = e || ''; el.setAttribute('aria-invalid', e ? 'true' : 'false'); if (e) mal++;
      if (val != null && val !== '') datos[c.id] = val;
    }
    return {datos, mal};
  };
  f.addEventListener('change', e => { if (e.target.name) { const c = cols.find(x => x.id === e.target.name); const fe = f.querySelector(`[data-err="${CSS.escape(e.target.name)}"]`); if (c && fe) { let v = e.target.value; if (c.tipo === 'si_no') v = v === 'Sí' ? true : v === 'No' ? false : ''; fe.textContent = teCelda(c, v)[1] || ''; } } });
  s.querySelector('[data-te-quitar]')?.addEventListener('click', async e => {
    const b = e.currentTarget; busy(b, true, 'Quitando…');
    try { await agoraApi(`workspace/tablas/filas?clave=${encodeURIComponent(ed.clave)}&id=${encodeURIComponent(fila.id)}`, {method: 'DELETE'}); const est = TE.cache[teLlave(ed.modulo)]; if (est?.filas[ed.clave]) est.filas[ed.clave] = est.filas[ed.clave].filter(x => x.id !== fila.id); closeModal(); toast('Fila quitada.'); teRefrescar(); }
    catch (x) { busy(b, false); err.textContent = x.message; }
  });
  f.onsubmit = async e => {
    e.preventDefault(); err.textContent = '';
    const {datos, mal} = leer();
    if (mal) { err.textContent = 'Revisa los campos marcados.'; f.querySelector('[aria-invalid="true"]')?.focus(); return; }
    if (!Object.keys(datos).length) { err.textContent = 'Llena al menos un dato.'; return; }
    const b = f.querySelector('[type=submit]'); busy(b, true, 'Guardando…');
    try {
      if (ed.tipo === 'campos') {
        const r = await agoraApi('workspace/migracion/importar', {method: 'POST', body: {modulo: ed.reg, modo: 'crear', manual: true, desde: 1, filas: [datos]}});
        if (r.errores?.length) { busy(b, false); err.textContent = r.errores.map(x => (x.campo ? x.campo + ': ' : '') + x.mensaje).join(' · '); return; }
        closeModal(); toast(`Listo: se agregó a ${mod}.`);
        try { window.dispatchEvent(new CustomEvent('agora:registro-agregado', {detail: {modulo: ed.reg}})); } catch { /* sin eventos */ }
        if (typeof DATOS !== 'undefined' && ed.reg === 'tareas') DATOS.tareas = null;
        if (ed.reg === 'ventas') vgInvalidar();
        render();
      } else {
        const est = TE.cache[teLlave(ed.modulo)];
        if (fila) {
          const r = await agoraApi('workspace/tablas/filas', {method: 'PUT', body: {clave: ed.clave, id: fila.id, datos}});
          if (est?.filas[ed.clave]) est.filas[ed.clave] = est.filas[ed.clave].map(x => x.id === fila.id ? r.fila : x);
          closeModal(); toast('Fila guardada.');
        } else {
          const r = await agoraApi('workspace/tablas/filas', {method: 'POST', body: {clave: ed.clave, modulo: ed.modulo, periodo: tePeriodo(ed.modulo), datos}});
          if (est) (est.filas[ed.clave] ||= []).push(r.fila);
          closeModal(); toast('Fila agregada a la tabla.');
        }
        if (!est) await teCargar(ed.modulo, true);
        teRefrescar();
      }
    } catch (x) { busy(b, false); err.textContent = x.message; }
  };
}

/** Escribir el valor de una columna propia en una fila del reporte. */
function teEditarCelda(ed, td) {
  const c = ed.cols.find(x => x.id === td.dataset.teCelda), firma = td.closest('tr')?.dataset.teFirma; if (!c || !firma) return;
  if (!tePuedeEscribir()) { toast('Tu rol es de consulta.'); return; }
  const actual = TE.cache[teLlave(ed.modulo)]?.valores?.[ed.clave]?.[firma]?.[c.id];
  const s = openModal(modalHead(esc(c.titulo), 'Escribe el dato de esta fila. Se guarda junto a la fila del reporte.') + `<form class="bx-form" novalidate><label class="fld"><span class="fld-l">${esc(c.titulo)}</span>${teInput(c, actual)}</label><p class="fld-err" role="alert"></p><div class="bx-foot"><span></span><div class="acts"><button class="btn" type="button" data-close>Cancelar</button><button class="btn btn-cta" type="submit">Guardar</button></div></div></form>`);
  const f = s.querySelector('form'); f.elements[c.id]?.focus();
  f.onsubmit = async e => {
    e.preventDefault(); let v = f.elements[c.id].value; if (c.tipo === 'si_no') v = v === 'Sí' ? true : v === 'No' ? false : '';
    const [val, er] = teCelda({...c, requerido: false}, v); if (er) { f.querySelector('.fld-err').textContent = er; return; }
    const b = f.querySelector('[type=submit]'); busy(b, true, 'Guardando…');
    try {
      await agoraApi('workspace/tablas/valor', {method: 'PUT', body: {clave: ed.clave, firma, columna: c.id, valor: val}});
      const est = TE.cache[teLlave(ed.modulo)]; if (est) { const vs = (est.valores[ed.clave] ||= {}); (vs[firma] ||= {}); if (val == null || val === '') delete vs[firma][c.id]; else vs[firma][c.id] = val; }
      closeModal(); td.textContent = teFmt(c, val); toast('Dato guardado.');
    } catch (x) { busy(b, false); f.querySelector('.fld-err').textContent = x.message; }
  };
}

/* =====================================================================================
   Arranque: ¿qué sesiones hay abiertas?
   ===================================================================================== */
async function bootContratos() {
  try { ME = (await api('yo')).usuario || null; } catch { ME = null; }
  if (!ME) DATA.reset();
}
/* 2.15.0 · Widgets: lo que widgets.js usa de la app (vive aparte para no agrandar este archivo). */
window.AgoraHost = {
  confirmar: (t, x, l, fn, d) => confirmModal(t, x, l, fn, d), vistaTarjetas: () => TARJ_VISTA_MOD[R?.mod] || '', tarjGuardadas: v => TARJ[v]?.mia?.tarjetas ?? TARJ[v]?.equipo?.tarjetas ?? null, aplicarTarjetas: () => { try { tgAplicar(); } catch {} }, rutaDe: id => (MODS[id] && moduleAllowed(id) ? href(MODS[id].path) : ''), nombreDe: id => (MODS[id] && moduleAllowed?.(id) !== false ? MODS[id].name : ''),
  api: (p, o) => agoraApi(p, o), openModal: (h, o) => openModal(h, o), closeModal: () => closeModal(), modalHead: (t, s) => modalHead(t, s), esc, icon, toast: m => toast(m), busy: (b, on, l) => busy(b, on, l),
  modulo: () => R?.mod || '', nombreModulo: () => MODS[R?.mod]?.name || '', conPeriodo: () => !!MODS[R?.mod]?.periodo,
  periodo: () => (MODS[R?.mod]?.periodo && /^\d{4}-\d{2}$/.test(PERIODO || '')) ? PERIODO : mesActualYM(), mesActual: () => mesActualYM(),
  /* 2.45.0 · Lo que necesita el menú Inicio (menu-inicio.js, adoptado del colega): dónde estás, qué puedes abrir y lo reciente.
     Usa los nombres propios de Personalizar (MODS ya los trae) y solo los módulos encendidos en la subcuenta. */
  menuDatos: () => {
    const agView = ['agencia','agencyControl','agencyFunctions','agencyAccount','agencyTeam','agencyTexts','agencyStudio','agencyActivity','agencyConsumos','agencyConsolidado','agencyAccesos','agencyErrores'].includes(R?.view);
    const agencia = esSuperAdmin() && (AGENCY_CONTEXT || agView);
    const persona = {nombre: ME?.nombre || AGORA_ME?.user?.name || 'Mi cuenta', rol: esSuperAdmin() ? (esMaster() ? 'Master · Dueño' : 'Superadmin de Agencia') : (ROLES_SISTEMA?.[ME?.rol]?.l || ROLES[ME?.rol]?.l || 'Tu cuenta'), avatar: personalAvatar(), perfil: '/perfil'};
    const actual = path();
    // Comunicación interna: la pestaña existe y dice «Próximamente» (pedido del usuario, 2.45.0).
    const interno = {id: 'interno', name: 'Comunicación interna', icon: 'msj', c: 'var(--mod-azul)', items: [], proximamente: true};
    if (agencia) {
      const it = (id, name, p, ico, desc) => ({id, name, path: p, icon: ico, desc, allowed: true, on: actual === p});
      const subs = (AGENCY_ACCOUNTS || []).map(a => ({id: 'sub:' + a.id, name: a.nombre || a.name || 'Subcuenta', desc: [a.rubro, a.estado || a.status].filter(Boolean).join(' · '), icon: 'users', abrirSub: String(a.id), allowed: true}));
      const rec = (store.get('agency-recent:' + String(ME?.id || ''), []) || []).map(id => subs.find(x => x.abrirSub === String(id))).filter(Boolean);
      return {contexto: 'agencia', persona, inicio: '/agencia', recientes: rec,
        categorias: [
          {id: 'agencia', name: 'Agencia', icon: 'users', c: 'var(--brand)', items: [it('agencia', 'Subcuentas', '/agencia', 'users', 'Todas las empresas de la agencia'), it('funciones-agencia', 'Funciones de Agencia', '/agencia/funciones', 'briefcase', 'Token de agencia y correo de Ágora')]},
          {id: 'mando', name: AG_GOB_NOMBRE, icon: 'pie', c: 'var(--mod-vino)', items: [
            it('control', 'Resumen', '/agencia/control', 'pie', 'Cómo va la agencia'), it('usuarios', 'Gestión de usuarios', '/agencia/usuarios', 'team', 'Quién administra la agencia'),
            it('actividad', 'Registro de actividad', '/agencia/actividad', 'shield', 'Todo lo que se ha hecho'), it('accesos', 'Accesos con código', '/agencia/accesos', 'lock', 'Códigos pedidos y usados'),
            it('errores', 'Errores y reportes', '/agencia/errores', 'warn', 'Problemas reportados'), it('consumos', 'Consumos', '/agencia/consumos', 'wallet', 'Gasto y plan por subcuenta'),
            it('consolidado', 'Consolidado', '/agencia/consolidado', 'stocks', 'Cifras de todas las subcuentas')]},
          interno,
          {id: 'subcuentas', name: 'Entrar a una subcuenta', icon: 'users', c: 'var(--mod-azul)', items: subs, cargando: AGENCY_ACCOUNTS === null},
        ]};
    }
    const homeId = MODS.centro && moduleAllowed('centro') ? 'centro' : null;
    const md = id => { const m = MODS[id], allowed = moduleAllowed(id); let n = null; try { n = allowed ? (+(m.n?.() || 0) || null) : null; } catch {} return {id, name: m.name, path: m.path, icon: m.icon, c: m.c, desc: m.desc || '', allowed, n, on: id === R?.mod && !R?.grupo}; };
    const visto = new Set();
    const vistos = (store.get(navigationHistoryKey(), []) || []).map(x => { const e = Object.entries(MODS).find(([id, m]) => id !== 'centro' && m.path === x.p && ALL().includes(id) && moduleAllowed(id)); if (!e || visto.has(e[0])) return null; visto.add(e[0]); return {...md(e[0]), at: x.at}; }).filter(Boolean);
    return {contexto: 'subcuenta', persona, inicio: homeId ? MODS.centro.path : homePath(), espacio: ws?.name?.() || '', volverAgencia: esSuperAdmin(),
      recientes: vistos,
      categorias: [...(homeId ? [{id: 'general', name: 'General', icon: 'home', c: 'var(--brand)', items: [{...md('centro'), name: 'Inicio de la subcuenta'}]}] : []),
        ...gruposMenu().map(([g, ids]) => ({id: g, name: GRUPOS[g].name, icon: GRUPOS[g].icon, c: GRUPOS[g].c, desc: GRUPOS[g].desc, path: '/modulos/' + GRUPOS[g].slug, items: ids.map(md)})), ...(internoActivo() ? [] : [interno])]};
  },
  /* 2.50.16 · Deslizar para actualizar (uso.js): vuelve a pedir lo de esta pantalla sin recargar la app ni sumar un paso a «atrás». */
  actualizar: () => { DATOS.tareas = null; KPI_CFG = null; KPI_VAL = null; DATA.reset(); render(true); },
  ir: p => go(p), abrirSubcuenta: id => abrirCuentaAgencia(id), volverAgencia: () => volverAgencia(), salir: () => salir(), ruta: () => path(), store,
  zona: () => { try { return dashZona('&'); } catch { return ''; } }, moneda: () => ESPACIO?.moneda || 'USD', puedeEditar: () => ['MASTER', 'SUPERADMIN', 'ADMIN', 'SUPERVISOR'].includes(AGORA_ME?.rol || ME?.rol || ''),
};
// 2.12.10 · Cada módulo toma el color de su categoría (Ventas vino, Facturación oro, Clientes azul, Gestión azul medio, Contratos rosa,
// Administración vino oscuro). Va antes del arranque: el dueño con una subcuenta abierta sale del arranque por otro camino.
Object.values(MODS).forEach(m => { if (m && GRUPOS[m.g] && m.g !== 'general') m.c = GRUPOS[m.g].c; });
