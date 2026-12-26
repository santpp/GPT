/* © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt. */
"use strict";
/* Ágora · módulo descargas. Fuente de public_html/assets/agora-app.js: se edita aquí y luego python3 tools/unir-app.py. */


/* ---------- Descargas ---------- */
const migArchivo = (mod, que) => `${migNorm(MIG.info[mod]?.nombre || mod) || mod}-${que}-${new Date().toISOString().slice(0, 10)}`;
async function migDescargarPlantilla(mod) {
  const d = await agoraApi('workspace/migracion/plantilla?modulo=' + encodeURIComponent(mod));
  const cols = d.columnas.map(c => ({clave: c.clave, titulo: c.titulo, tipo: c.tipo}));
  const inst = {nombre: 'Instrucciones', filtro: false, columnas: [{clave: 'titulo', titulo: 'Columna'}, {clave: 'tipo', titulo: 'Tipo de dato'}, {clave: 'req', titulo: 'Obligatorio'}, {clave: 'opc', titulo: 'Opciones válidas'}, {clave: 'ej', titulo: 'Ejemplo'}, {clave: 'ayuda', titulo: 'Cómo llenarla'}],
    filas: d.columnas.map(c => ({titulo: c.titulo, tipo: MIG_TIPOS[c.tipo] || c.tipo, req: c.requerido ? 'Sí' : 'No', opc: (c.opciones || []).join(', '), ej: d.ejemplo?.[0]?.[c.clave] ?? '', ayuda: c.ayuda || ''}))};
  inst.filas.push({}, {titulo: 'Llena la hoja «' + d.nombre + '» desde la fila 2. No cambies los nombres de la fila 1: así Ágora reconoce cada columna. Las celdas vacías no borran datos al actualizar.'});
  const n = AgoraExcel.descargar(migArchivo(mod, 'plantilla'), [{nombre: d.nombre, columnas: cols, filas: []}, inst]);
  toast(`Plantilla lista: ${n}`);
}
async function migDescargarDatos(mod, alAvanzar) {
  let cursor = 0, filas = [], cols = null, nombre = mod, total = 0;
  for (let i = 0; i < 200; i++) {
    const d = await agoraApi(`workspace/migracion/exportar?modulo=${encodeURIComponent(mod)}${cursor ? '&cursor=' + cursor : ''}`);
    cols ??= d.columnas; nombre = d.nombre; total = d.total; filas = filas.concat(d.filas || []); alAvanzar?.(filas.length, total);
    if (!d.siguiente) break; cursor = d.siguiente;
  }
  const n = AgoraExcel.descargar(migArchivo(mod, 'datos'), [{nombre, columnas: cols.map(c => ({clave: c.clave, titulo: c.titulo, tipo: c.tipo})), filas}]);
  toast(`Descargaste ${int(filas.length)} ${filas.length === 1 ? 'registro' : 'registros'} en ${n}`);
  return filas.length;
}

/* ---------- Módulo ---------- */
MODS.migracion = {g: 'administracion', view: 'migracion', name: 'Migración de datos', icon: 'upload', path: '/migracion', c: 'var(--mod-seguridad)',
  desc: 'Descarga y carga tus datos con Excel, y ajusta sus campos.', ok: () => puede('ajustes.editar')};
V.migracion = {
  async need() {
    if (!MIG.modulos) { const d = await agoraApi('workspace/campos'); MIG.modulos = (d.modulos || []).filter(m => !(conectada() && EN_VIVO.includes(m.id))); }
    // 2.9.6: si el módulo pedido no está disponible, se abre otro en «Campos» y sin archivo: nunca en «Cargar» de un módulo distinto.
    if (!MIG.modulos.some(m => m.id === MIG.mod)) { MIG.mod = MIG.modulos[0]?.id || 'contactos'; MIG.tab = 'campos'; MIG.carga = null; MIG.edit = null; }
    await camposDe(MIG.mod);
    if (!MIG.edit || MIG.edit.mod !== MIG.mod) migEditarDesde(MIG.mod);
  },
  render() {
    const m = MIG.modulos?.find(x => x.id === MIG.mod), info = MIG.info[MIG.mod];
    const cab = head('Administración', 'Migración de datos', 'Trae la información de tu empresa en bloque: descarga la plantilla, llénala en Excel y cárgala. También puedes ajustar los campos de cada módulo.');
    if (!MIG.modulos || !info) return `<div class="mg-v">${cab}<div class="mg-mods" aria-hidden="true">${'<span class="sk mg-sk-mod"></span>'.repeat(6)}</div><section class="panel mg-panel"><span class="sk w40"></span><span class="sk w80"></span><span class="sk w60"></span><span class="sk w80"></span></section></div>`;
    if (!m.importa && MIG.tab === 'cargar') MIG.tab = 'descargar';
    const tabs = [['campos', 'edit', 'Campos'], ['descargar', 'download', 'Descargar'], ...(m.importa ? [['cargar', 'upload', 'Cargar']] : [])];
    return `<div class="mg-v">${cab}
      <nav class="mg-mods" aria-label="Módulo de datos">${MIG.modulos.map(x => `<button type="button" class="mg-mod ${x.id === MIG.mod ? 'is-on' : ''}" data-mg-mod="${esc(x.id)}" aria-pressed="${x.id === MIG.mod}"><span class="mg-mod-ic" aria-hidden="true">${icon(x.icono || 'invoice')}</span><span><b>${esc(x.nombre)}</b><small>${esc(x.importa ? x.descripcion : 'Solo descarga')}</small></span></button>`).join('')}</nav>
      <section class="panel mg-panel">
        <div class="mg-tabs" role="tablist" aria-label="Qué quieres hacer">${tabs.map(([id, ic, t]) => `<button type="button" role="tab" class="mg-tab ${MIG.tab === id ? 'is-on' : ''}" aria-selected="${MIG.tab === id}" data-mg-tab="${id}">${icon(ic)}${t}</button>`).join('')}</div>
        <div class="mg-body" role="tabpanel">${MIG.tab === 'campos' ? migCamposHtml(m, info) : MIG.tab === 'descargar' ? migDescargarHtml(m, info) : migCargarHtml(m, info)}</div>
      </section></div>`;
  },
  mounted(root) {
    if (!MIG.modulos || !MIG.info[MIG.mod]) return;
    root.querySelectorAll('[data-mg-mod]').forEach(b => b.onclick = () => migCambiar(() => { MIG.mod = b.dataset.mgMod; MIG.carga = null; render(); }));
    root.querySelectorAll('[data-mg-tab]').forEach(b => b.onclick = () => migCambiar(() => { MIG.tab = b.dataset.mgTab; repaint(); }, b.dataset.mgTab === 'campos'));
    const body = root.querySelector('.mg-body');
    if (MIG.tab === 'campos') migCamposMontar(body); else if (MIG.tab === 'descargar') migDescargarMontar(body); else migCargarMontar(body);
  },
};
function migCambiar(fn, mismo) { if (!MIG.sucio || mismo) return fn(); confirmModal('Cambios sin guardar', 'Tienes cambios en los campos que no guardaste. Si sigues, se pierden.', 'Descartar cambios', async () => { MIG.sucio = false; MIG.edit = null; fn(); }, true); }
/** Abre el módulo en un módulo y pestaña concretos (desde el botón Excel de otros módulos). */
function migracionIr(mod, tab = 'cargar') {
  // 2.9.6: nunca se abre la carga de un módulo que aquí no se carga (antes caía en otro módulo, por ejemplo Productos).
  if (conectada() && EN_VIVO.includes(mod)) { toast('Con la subcuenta conectada, estos datos se crean en sus pantallas y quedan en la cuenta: no se cargan por Excel.'); return; }
  MIG.mod = mod; MIG.tab = tab; MIG.carga = null; MIG.edit = null; MIG.sucio = false; go('/migracion'); }

/* ---------- Pestaña Campos ---------- */
function migEditarDesde(mod) { MIG.edit = {mod, campos: (MIG.info[mod]?.campos || []).map(c => ({...c, opciones: c.opciones ? [...c.opciones] : null}))}; MIG.sucio = false; }
function migCamposHtml(m, info) {
  const can = info.canEdit, cs = MIG.edit.campos;
  const fila = (c, i) => `<li class="mg-campo ${c.visible ? '' : 'is-off'}" data-i="${i}" ${can ? 'draggable="true"' : ''}>
      ${can ? `<span class="mg-asa" aria-hidden="true" title="Arrastra para ordenar">⋮⋮</span>` : ''}
      <span class="mg-n">${i + 1}</span>
      <label class="mg-tit"><span class="sr-only">Nombre de la columna ${i + 1}</span><input value="${esc(c.titulo)}" maxlength="60" data-mg-t="${i}" ${can ? '' : 'disabled'}>${c.tituloBase && c.tituloBase !== c.titulo ? `<small>Antes: ${esc(c.tituloBase)}</small>` : c.personalizado ? '<small>Campo propio</small>' : ''}</label>
      <span class="sc ${c.personalizado ? 'sc-info' : 'sc-gray'} mg-tipo" title="${esc(c.opciones ? 'Opciones: ' + c.opciones.join(', ') : '')}">${esc(MIG_TIPOS[c.tipo] || c.tipo)}</span>
      <label class="mg-sw mg-sw-v" title="${c.bloqueado ? 'Este campo siempre se muestra' : 'Mostrar en Excel y formularios'}"><input type="checkbox" data-mg-v="${i}" ${c.visible ? 'checked' : ''} ${can && !c.bloqueado ? '' : 'disabled'}><span>Visible</span></label>
      <label class="mg-sw mg-sw-r" title="${c.bloqueado ? 'Ágora lo necesita siempre' : 'La carga avisa si viene vacío'}"><input type="checkbox" data-mg-r="${i}" ${c.requerido ? 'checked' : ''} ${can && !c.bloqueado ? '' : 'disabled'}><span>Obligatorio</span></label>
      ${can ? `<span class="mg-flechas"><button type="button" class="icon-btn" data-mg-up="${i}" aria-label="Subir ${esc(c.titulo)}" ${i ? '' : 'disabled'}>${icon('chev')}</button><button type="button" class="icon-btn" data-mg-down="${i}" aria-label="Bajar ${esc(c.titulo)}" ${i < cs.length - 1 ? '' : 'disabled'}>${icon('chev')}</button>${c.personalizado ? `<button type="button" class="icon-btn" data-mg-ed="${i}" aria-label="Editar ${esc(c.titulo)}">${icon('edit')}</button>` : ''}</span>` : ''}
    </li>`;
  return `${secH('edit', `Campos de ${esc(m.nombre)}`, can ? 'El orden y los nombres de aquí son los de la plantilla, la descarga y los formularios. Arrastra o usa las flechas.' : 'Solo quien administra la subcuenta puede cambiar los campos.',
      can ? `<button type="button" class="btn btn-sm" data-mg-rest>${icon('sync')}Restaurar</button>${m.importa ? `<button type="button" class="btn btn-sm btn-tint" data-mg-nuevo>${icon('plus')}Agregar campo</button>` : ''}` : '')}
    <ol class="mg-campos">${cs.map(fila).join('')}</ol>
    ${info.actualizado ? `<p class="src">Última modificación: ${esc(new Date(info.actualizado).toLocaleString('es-VE'))}${info.por ? ' · ' + esc(info.por) : ''}</p>` : ''}
    ${can ? `<div class="mg-pie ${MIG.sucio ? 'is-on' : ''}"><span>${MIG.sucio ? 'Tienes cambios sin guardar.' : 'Sin cambios.'}</span><div class="acts"><button type="button" class="btn" data-mg-desc ${MIG.sucio ? '' : 'disabled'}>Descartar</button><button type="button" class="btn btn-cta" data-mg-guardar ${MIG.sucio ? '' : 'disabled'}>Guardar campos</button></div></div>` : ''}`;
}
function migCamposMontar(body) {
  const cs = MIG.edit.campos, sucio = () => { MIG.sucio = true; const p = body.querySelector('.mg-pie'); if (p) { p.classList.add('is-on'); p.querySelector('span').textContent = 'Tienes cambios sin guardar.'; p.querySelectorAll('button').forEach(b => { b.disabled = false; }); } };
  const mover = (i, j) => { if (j < 0 || j >= cs.length) return; const [c] = cs.splice(i, 1); cs.splice(j, 0, c); MIG.sucio = true; repaint(); requestAnimationFrame(() => $(`[data-i="${j}"] .mg-flechas button:not([disabled])`)?.focus()); };
  body.querySelectorAll('[data-mg-t]').forEach(x => x.oninput = () => { cs[+x.dataset.mgT].titulo = x.value; sucio(); });
  body.querySelectorAll('[data-mg-v]').forEach(x => x.onchange = () => { cs[+x.dataset.mgV].visible = x.checked; x.closest('.mg-campo').classList.toggle('is-off', !x.checked); sucio(); });
  body.querySelectorAll('[data-mg-r]').forEach(x => x.onchange = () => { cs[+x.dataset.mgR].requerido = x.checked; sucio(); });
  body.querySelectorAll('[data-mg-up]').forEach(b => b.onclick = () => mover(+b.dataset.mgUp, +b.dataset.mgUp - 1));
  body.querySelectorAll('[data-mg-down]').forEach(b => b.onclick = () => mover(+b.dataset.mgDown, +b.dataset.mgDown + 1));
  body.querySelectorAll('[data-mg-ed]').forEach(b => b.onclick = () => migCampoEditar(+b.dataset.mgEd));
  body.querySelector('[data-mg-nuevo]')?.addEventListener('click', () => migCampoEditar(null));
  body.querySelector('[data-mg-desc]')?.addEventListener('click', () => { migEditarDesde(MIG.mod); repaint(); });
  body.querySelector('[data-mg-rest]')?.addEventListener('click', () => confirmModal('Restaurar campos', 'Los campos vuelven a sus nombres y orden de fábrica, y se quitan los campos propios. Los datos ya guardados no se borran.', 'Restaurar', async () => {
    const d = await agoraApi('workspace/campos', {method: 'PUT', body: {modulo: MIG.mod, restaurar: true}});
    CAMPOS_CACHE[MIG.mod] = d; MIG.info[MIG.mod] = d; migEditarDesde(MIG.mod); repaint(); toast('Campos restaurados.');
  }, true));
  body.querySelector('[data-mg-guardar]')?.addEventListener('click', async e => {
    const b = e.currentTarget, vacio = cs.find(c => !c.titulo.trim());
    if (vacio) { toast('Cada campo necesita un nombre.'); return; }
    const vistos = {}; for (const c of cs) { const k = migNorm(c.titulo); if (vistos[k]) { toast(`Dos campos se llaman «${c.titulo.trim()}». Usa nombres distintos.`); return; } vistos[k] = 1; }
    busy(b, true, 'Guardando…');
    try {
      const d = await agoraApi('workspace/campos', {method: 'PUT', body: {modulo: MIG.mod, campos: cs.map((c, i) => ({clave: c.clave, titulo: c.titulo.trim(), tipo: c.tipo, opciones: c.opciones, orden: i, visible: c.visible, requerido: c.requerido, personalizado: !!c.personalizado}))}});
      CAMPOS_CACHE[MIG.mod] = d; MIG.info[MIG.mod] = d; migEditarDesde(MIG.mod); repaint(); toast('Campos guardados.');
    } catch (x) { busy(b, false); toast(x.message); }
  });
  /* Arrastrar y soltar */
  let desde = null;
  body.querySelectorAll('.mg-campo[draggable]').forEach(li => {
    li.addEventListener('dragstart', e => { desde = +li.dataset.i; li.classList.add('is-drag'); e.dataTransfer.effectAllowed = 'move'; try { e.dataTransfer.setData('text/plain', String(desde)); } catch {} });
    li.addEventListener('dragend', () => { li.classList.remove('is-drag'); body.querySelectorAll('.is-over').forEach(x => x.classList.remove('is-over')); });
    li.addEventListener('dragover', e => { e.preventDefault(); li.classList.add('is-over'); });
    li.addEventListener('dragleave', () => li.classList.remove('is-over'));
    li.addEventListener('drop', e => { e.preventDefault(); const a = +li.dataset.i; if (desde != null && desde !== a) mover(desde, a); desde = null; });
  });
}
function migCampoEditar(i) {
  const c = i == null ? {titulo: '', tipo: 'texto', opciones: null, requerido: false, visible: true, personalizado: true} : MIG.edit.campos[i];
  const s = openModal(modalHead(i == null ? 'Agregar campo' : 'Editar campo', 'Un campo propio guarda un dato que tu empresa necesita, por ejemplo «Cédula» o «Sede».') +
    `<form class="bx-form" novalidate><div class="bx-grid"><fieldset class="bx bx-wide"><legend>${icon('edit')}Campo</legend>
      <label class="fld"><span class="fld-l">Nombre de la columna <span class="req" aria-hidden="true">*</span></span><input name="titulo" maxlength="60" required autofocus value="${esc(c.titulo)}" placeholder="Ej: Cédula"></label>
      <div class="bx-row"><label class="fld">Tipo de dato<select name="tipo">${Object.entries(MIG_TIPOS).map(([k, t]) => `<option value="${k}" ${c.tipo === k ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
      <label class="bx-check"><input type="checkbox" name="requerido" ${c.requerido ? 'checked' : ''}> Obligatorio</label></div>
      <label class="fld" data-mg-opc><span class="fld-l">Opciones <span class="req" aria-hidden="true">*</span></span><input name="opciones" value="${esc((c.opciones || []).join(', '))}" placeholder="Separadas por coma: Básico, Avanzado"></label>
    </fieldset></div><p class="fld-err" role="alert"></p>
    <div class="bx-foot"><p class="bx-help">Se guarda al pulsar «Guardar campos».</p><div class="acts">${i != null ? '<button class="btn btn-danger" type="button" data-borrar>Quitar campo</button>' : ''}<button class="btn" type="button" data-close>Cancelar</button><button class="btn btn-cta" type="submit">${i == null ? 'Agregar' : 'Listo'}</button></div></div></form>`);
  const f = s.querySelector('form'), err = s.querySelector('.fld-err'), opc = s.querySelector('[data-mg-opc]');
  const sync = () => { opc.hidden = f.tipo.value !== 'lista'; }; f.tipo.onchange = sync; sync();
  f.onsubmit = e => {
    e.preventDefault(); const t = f.titulo.value.trim().replace(/\s+/g, ' ');
    if (!t) { err.textContent = 'Escribe el nombre de la columna.'; return; }
    if (MIG.edit.campos.some((x, j) => j !== i && migNorm(x.titulo) === migNorm(t))) { err.textContent = 'Ya hay un campo con ese nombre.'; return; }
    const o = f.tipo.value === 'lista' ? [...new Set(f.opciones.value.split(',').map(x => x.trim()).filter(Boolean))] : null;
    if (o && !o.length) { err.textContent = 'Escribe al menos una opción.'; return; }
    if (o && o.some(x => x.length > 60)) { err.textContent = 'Cada opción puede tener hasta 60 caracteres.'; return; }
    const datos = {titulo: t, tipo: f.tipo.value, opciones: o, requerido: f.requerido.checked};
    if (i == null) {
      if (MIG.edit.campos.filter(x => x.personalizado).length >= 40) { err.textContent = 'Hasta 40 campos propios por módulo.'; return; }
      let base = 'cf_' + (migNorm(t).slice(0, 28) || 'campo'), clave = base, k = 2; while (MIG.edit.campos.some(x => x.clave === clave)) clave = base + '_' + k++;
      MIG.edit.campos.push({clave, visible: true, personalizado: true, tituloBase: null, ...datos});
    } else Object.assign(MIG.edit.campos[i], datos);
    MIG.sucio = true; closeModal(); repaint();
  };
  s.querySelector('[data-borrar]')?.addEventListener('click', () => { MIG.edit.campos.splice(i, 1); MIG.sucio = true; closeModal(); repaint(); toast('Campo quitado. Pulsa «Guardar campos» para confirmar. Los datos ya cargados no se borran.'); });
}

/* ---------- Pestaña Descargar ---------- */
function migDescargarHtml(m, info) {
  const vis = info.campos.filter(c => c.visible);
  return `${secH('download', `Descargar ${esc(m.nombre.toLowerCase())}`, 'Archivos .xlsx que abren en Excel, LibreOffice o Google Sheets, con las columnas en el orden de tus campos.')}
    <div class="mg-cards">
      ${m.importa ? `<article class="bx mg-card"><span class="mg-card-ic" aria-hidden="true">${icon('invoice')}</span><h3>Plantilla vacía</h3><p>Las ${int(vis.length)} columnas listas para llenar y una hoja de instrucciones con el tipo de dato y las opciones válidas de cada una.</p><button type="button" class="btn btn-cta" data-mg-plant>${icon('download')}Descargar plantilla</button></article>` : ''}
      <article class="bx mg-card"><span class="mg-card-ic" aria-hidden="true">${icon('receipt')}</span><h3>Datos actuales</h3><p>Todo lo que hay hoy en ${esc(m.nombre)}${m.importa ? ', con su ID: cámbialo en Excel y vuelve a cargarlo para actualizar en bloque' : ''}.</p><button type="button" class="btn ${m.importa ? '' : 'btn-cta'}" data-mg-datos>${icon('download')}Descargar datos</button><p class="mg-card-st" role="status"></p></article>
    </div>
    <p class="src">Columnas: ${vis.map(c => esc(c.titulo)).join(' · ')}. Lo que empieza con =, +, - o @ se guarda con un apóstrofo delante para que Excel no lo ejecute como fórmula.</p>`;
}
function migDescargarMontar(body) {
  body.querySelector('[data-mg-plant]')?.addEventListener('click', async e => { const b = e.currentTarget; busy(b, true, 'Preparando…'); try { await migDescargarPlantilla(MIG.mod); } catch (x) { toast(x.message); } busy(b, false); });
  body.querySelector('[data-mg-datos]')?.addEventListener('click', async e => {
    const b = e.currentTarget, st = body.querySelector('.mg-card-st'); busy(b, true, 'Preparando…');
    try { await migDescargarDatos(MIG.mod, (n, t) => { st.textContent = `${int(n)} de ${int(t)} registros…`; }); st.textContent = ''; } catch (x) { st.textContent = ''; toast(x.message); }
    busy(b, false);
  });
}

/* ---------- Pestaña Cargar ---------- */
const MIG_SINONIMOS = {nombre: ['name', 'nombres', 'cliente', 'nombreyapellido'], correo: ['email', 'mail', 'correoelectronico', 'e-mail'], telefono: ['phone', 'celular', 'movil', 'whatsapp', 'tlf'], empresa: ['company', 'compania'], documento: ['cedula', 'rif', 'ci'], precio: ['price', 'costo'], monto: ['total', 'importe'], titulo: ['tarea', 'title']};
function migAutoMapa(cabeceras, campos) {
  const usados = new Set();
  return cabeceras.map(h => {
    const n = migNorm(h); if (!n) return '';
    const c = campos.find(c => !usados.has(c.clave) && [c.titulo, c.tituloBase, c.clave].some(x => x && migNorm(x) === n))
      || campos.find(c => !usados.has(c.clave) && (MIG_SINONIMOS[c.clave] || []).some(x => migNorm(x) === n));
    if (c) { usados.add(c.clave); return c.clave; }
    return '';
  });
}
/** Filas del archivo como objetos {clave: valor}, con su número de fila de Excel y los errores locales. */
function migFilas(st, campos) {
  const porClave = Object.fromEntries(campos.map(c => [c.clave, c])), out = [];
  st.datos.forEach((r, j) => {
    if (!r || !r.some(x => x !== '' && x != null)) return;
    const o = {}, errores = {};
    st.mapa.forEach((k, i) => { if (k) o[k] = r[i] ?? ''; });
    for (const c of campos) {
      if (!(c.clave in o)) { if (c.requerido && c.visible) errores[c.clave] = 'Es obligatorio.'; continue; }
      const [, e] = migCelda(c, o[c.clave]); if (e) errores[c.clave] = e;
    }
    out.push({n: st.inicio + j + 2, o, errores, srv: null});
  });
  void porClave;
  return out;
}
function migCargarHtml(m, info) {
  const st = MIG.carga, campos = info.campos;
  if (!st) return `${secH('upload', `Cargar ${esc(m.nombre.toLowerCase())}`, 'Sube tu Excel o CSV. Ágora reconoce las columnas por su nombre y te deja revisar todo antes de guardar.')}
    <label class="mg-drop" data-mg-drop tabindex="0"><input type="file" accept=".xlsx,.csv,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" hidden>
      <span class="mg-drop-ic" aria-hidden="true">${icon('upload')}</span><b>Arrastra tu archivo aquí o toca para elegirlo</b><small>Excel (.xlsx) o CSV separado por punto y coma o coma · hasta 25 MB</small></label>
    <ol class="mg-pasos"><li><b>1</b>Sube el archivo</li><li><b>2</b>Revisa las columnas</li><li><b>3</b>Simula y corrige</li><li><b>4</b>Importa</li></ol>
    <p class="src">¿No tienes el archivo? <button type="button" class="link" data-mg-plant>Descarga la plantilla</button> con tus columnas.</p>`;
  if (st.informe) return migInformeHtml(m, st);
  const filas = st.filas || [], conErr = filas.filter(f => Object.keys(f.errores).length || f.srv?.length).length;
  const req = campos.filter(c => c.requerido && c.visible && !st.mapa.includes(c.clave));
  const mapeadas = st.cab.map((h, i) => [h, i]).filter(([, i]) => st.mapa[i]);
  const ver = filas.slice(0, 50), titulo = Object.fromEntries(campos.map(c => [c.clave, c.titulo]));
  return `${secH('upload', esc(st.archivo), `${int(filas.length)} filas con datos${st.hojas.length > 1 ? ` · hoja «${esc(st.hoja)}»` : ''}`, `<button type="button" class="btn btn-sm" data-mg-otro>${icon('sync')}Elegir otro archivo</button>`)}
    ${st.hojas.length > 1 ? `<label class="fld mg-hoja">Hoja del archivo<select data-mg-hoja>${st.hojas.map((h, i) => `<option value="${i}" ${h.nombre === st.hoja ? 'selected' : ''}>${esc(h.nombre)}</option>`).join('')}</select></label>` : ''}
    <div class="mg-paso"><h3><b>2</b>Columnas del archivo → campos de Ágora</h3>
      <div class="tw full" data-sin-mejorar><table class="mg-mapa"><thead><tr><th>Columna del archivo</th><th>Ejemplo</th><th>Se guarda en</th></tr></thead><tbody>
      ${st.cab.map((h, i) => `<tr class="${st.mapa[i] ? '' : 'is-off'}"><td><b>${esc(h || `(columna ${AgoraExcel.colLetra(i)})`)}</b></td><td class="mg-ej">${esc(String(st.datos.find(r => r?.[i] !== '' && r?.[i] != null)?.[i] ?? '—').slice(0, 60))}</td>
        <td><label><span class="sr-only">Campo para ${esc(h)}</span><select data-mg-map="${i}"><option value="">No importar</option>${campos.map(c => `<option value="${esc(c.clave)}" ${st.mapa[i] === c.clave ? 'selected' : ''} ${st.mapa.includes(c.clave) && st.mapa[i] !== c.clave ? 'disabled' : ''}>${esc(c.titulo)}${c.requerido ? ' *' : ''}${c.visible ? '' : ' (oculto)'}</option>`).join('')}</select></label></td></tr>`).join('')}
      </tbody></table></div>
      ${req.length ? `<p class="mg-aviso">${icon('warn')}Falta relacionar: ${req.map(c => `<b>${esc(c.titulo)}</b>`).join(', ')}. Son obligatorios.</p>` : ''}
    </div>
    <div class="mg-paso"><h3><b>3</b>Revisa antes de guardar</h3>
      <div class="mg-chips"><span class="sc sc-info">${int(filas.length)} filas</span><span class="sc ${conErr ? 'sc-warn' : 'sc-ok'}">${conErr ? `${int(conErr)} con errores` : 'Sin errores a la vista'}</span>${st.simulado ? `<span class="sc sc-ok">Simulación: ${int(st.simulado.creados)} nuevas · ${int(st.simulado.actualizados)} por actualizar</span>` : ''}</div>
      ${mapeadas.length ? `<div class="tw full mg-prev" data-sin-mejorar><table><thead><tr><th class="n">Fila</th>${mapeadas.map(([, i]) => `<th>${esc(titulo[st.mapa[i]])}</th>`).join('')}</tr></thead><tbody>
        ${ver.map(f => { const srv = Object.fromEntries((f.srv || []).map(e => [e.campo, e.mensaje])); const general = (f.srv || []).filter(e => !e.campo || !mapeadas.some(([, i]) => titulo[st.mapa[i]] === e.campo)); return `<tr class="${Object.keys(f.errores).length || f.srv?.length ? 'is-err' : ''}"><td class="n">${f.n}${general.length ? `<small class="mg-e">${esc(general.map(e => (e.campo ? e.campo + ': ' : '') + e.mensaje).join(' '))}</small>` : ''}</td>${mapeadas.map(([, i]) => { const k = st.mapa[i], e = f.errores[k] || srv[titulo[k]]; return `<td class="${e ? 'mg-err' : ''}" ${e ? `title="${esc(e)}"` : ''}>${esc(String(f.o[k] ?? '').slice(0, 80))}${e ? `<small class="mg-e">${esc(e)}</small>` : ''}</td>`; }).join('')}</tr>`; }).join('')}
      </tbody></table></div>${filas.length > 50 ? `<p class="src">Se muestran las primeras 50 filas. La simulación revisa todas.</p>` : ''}` : '<p class="empty"><b>Relaciona al menos una columna</b>Elige en «Se guarda en» a qué campo va cada columna.</p>'}
    </div>
    <div class="mg-paso mg-final"><h3><b>4</b>Importa</h3>
      <div class="mg-modos" role="radiogroup" aria-label="Qué hacer con los registros que ya existen">
        <label class="pfl-op"><input type="radio" name="mg-modo" value="crear" ${st.modo === 'crear' ? 'checked' : ''}><span><b>Solo crear nuevos</b><small>Si una fila trae el ID de un registro que ya existe, se marca como error.</small></span></label>
        <label class="pfl-op"><input type="radio" name="mg-modo" value="actualizar" ${st.modo !== 'crear' ? 'checked' : ''}><span><b>Crear y actualizar</b><small>Actualiza por ID${MIG.mod === 'contactos' ? ' o correo' : MIG.mod === 'productos' ? ', código o nombre' : ''}. Las celdas vacías no borran datos.</small></span></label>
      </div>
      <div class="mg-prog" hidden role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><i></i><span></span></div>
      <div class="acts"><button type="button" class="btn" data-mg-sim ${req.length || !filas.length ? 'disabled' : ''}>${icon('shield')}Simular carga</button><button type="button" class="btn btn-cta" data-mg-imp ${req.length || !filas.length ? 'disabled' : ''}>${icon('upload')}Importar ${int(filas.length)} ${filas.length === 1 ? 'fila' : 'filas'}</button></div>
      <p class="src">Se envía en lotes de ${MIG_LOTE} filas. Las filas con errores no se guardan; al final te damos un informe para corregirlas.</p>
    </div>`;
}
function migInformeHtml(m, st) {
  const r = st.informe, errs = r.errores;
  return `${secH('check', 'Carga terminada', `${esc(st.archivo)} · ${esc(m.nombre)}`, `<button type="button" class="btn btn-sm" data-mg-otro>${icon('upload')}Cargar otro archivo</button>`)}
    <section class="ag-resumen-grid mg-res" aria-label="Resultado">
      ${tbTarjeta('is-ok', 'plus', 'Creados', int(r.creados), 'Registros nuevos')}
      ${tbTarjeta('', 'sync', 'Actualizados', int(r.actualizados), 'Ya existían')}
      ${tbTarjeta(errs.length ? 'is-warn' : '', 'warn', 'Filas con error', int(new Set(errs.map(e => e.fila)).size), errs.length ? 'No se guardaron' : 'Ninguna')}
      ${tbTarjeta('', 'invoice', 'Filas leídas', int(r.filas), `${int(r.lotes)} ${r.lotes === 1 ? 'lote' : 'lotes'}`)}
    </section>
    ${errs.length ? `<div class="mg-paso"><h3>Qué corregir</h3><div class="tw full"><table class="mg-errs" data-nombre="Errores de la carga"><thead><tr><th class="n">Fila</th><th>Campo</th><th>Qué pasó</th></tr></thead><tbody>${errs.slice(0, 500).map(e => `<tr><td class="n">${e.fila}</td><td>${esc(e.campo || '—')}</td><td>${esc(e.mensaje)}</td></tr>`).join('')}</tbody></table></div></div>` : '<p class="empty"><b>Todo quedó guardado</b>Ya puedes ver los datos en su módulo.</p>'}
    <div class="acts mg-inf-acts"><button type="button" class="btn ${errs.length ? 'btn-cta' : ''}" data-mg-inf>${icon('download')}Descargar informe</button>${MIG_IR[MIG.mod] ? `<a class="btn ${errs.length ? '' : 'btn-cta'}" href="${href(MIG_IR[MIG.mod])}">Ir a ${esc(m.nombre)}</a>` : ''}</div>`;
}
const MIG_IR = {contactos: '/contactos', oportunidades: '/oportunidades', productos: '/productos', tareas: '/tareas'};
async function migLeerArchivo(file) {
  const hojas = (await AgoraExcel.leer(file)).filter(h => h.filas.some(r => r.length));
  if (!hojas.length) throw new Error('El archivo está vacío.');
  const pref = hojas.find(h => !/instruc/i.test(h.nombre)) || hojas[0];
  MIG.carga = {archivo: file.name, hojas, modo: 'actualizar'}; migUsarHoja(pref);
}
function migUsarHoja(h) {
  const st = MIG.carga, campos = MIG.info[MIG.mod].campos;
  const ini = h.filas.findIndex(r => r.some(x => String(x ?? '').trim() !== ''));
  st.hoja = h.nombre; st.inicio = ini; st.cab = (h.filas[ini] || []).map(x => String(x ?? '').trim()); st.datos = h.filas.slice(ini + 1);
  st.mapa = migAutoMapa(st.cab, campos); st.filas = migFilas(st, campos); st.simulado = null; st.informe = null;
}
function migCargarMontar(body) {
  const st = MIG.carga, campos = MIG.info[MIG.mod].campos;
  body.querySelector('[data-mg-plant]')?.addEventListener('click', () => migDescargarPlantilla(MIG.mod).catch(x => toast(x.message)));
  body.querySelector('[data-mg-otro]')?.addEventListener('click', () => { MIG.carga = null; repaint(); });
  const drop = body.querySelector('[data-mg-drop]');
  if (drop) {
    const inp = drop.querySelector('input');
    const tomar = async f => { if (!f) return; drop.classList.add('is-busy'); drop.querySelector('b').textContent = 'Leyendo ' + f.name + '…'; try { await migLeerArchivo(f); repaint(); } catch (x) { drop.classList.remove('is-busy'); drop.querySelector('b').textContent = 'Arrastra tu archivo aquí o toca para elegirlo'; toast(x.message); } };
    inp.onchange = () => tomar(inp.files[0]);
    drop.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); inp.click(); } });
    drop.addEventListener('dragover', e => { e.preventDefault(); drop.classList.add('is-over'); });
    drop.addEventListener('dragleave', () => drop.classList.remove('is-over'));
    drop.addEventListener('drop', e => { e.preventDefault(); drop.classList.remove('is-over'); tomar(e.dataTransfer.files[0]); });
    return;
  }
  if (!st) return;
  body.querySelector('[data-mg-inf]')?.addEventListener('click', () => migInformeDescargar());
  body.querySelector('[data-mg-hoja]')?.addEventListener('change', e => { migUsarHoja(st.hojas[+e.target.value]); repaint(); });
  body.querySelectorAll('[data-mg-map]').forEach(s => s.onchange = () => { st.mapa[+s.dataset.mgMap] = s.value; st.filas = migFilas(st, campos); st.simulado = null; repaint(); });
  body.querySelectorAll('[name=mg-modo]').forEach(r => r.onchange = () => { st.modo = r.value; st.simulado = null; });
  body.querySelector('[data-mg-sim]')?.addEventListener('click', e => migEnviar('simular', e.currentTarget));
  body.querySelector('[data-mg-imp]')?.addEventListener('click', e => {
    const n = st.filas.filter(f => Object.keys(f.errores).length).length;
    const ir = () => migEnviar(st.modo === 'crear' ? 'crear' : 'actualizar', e.currentTarget);
    if (n) confirmModal('Hay filas con errores', `${int(n)} ${n === 1 ? 'fila tiene' : 'filas tienen'} errores y no se van a guardar. Las demás sí. ¿Seguimos?`, 'Importar las válidas', async () => ir());
    else ir();
  });
}
async function migEnviar(modo, boton) {
  const st = MIG.carga, filas = st.filas, lotes = Math.ceil(filas.length / MIG_LOTE), body = $('.mg-body');
  const prog = body.querySelector('.mg-prog'), barra = prog.querySelector('i'), txt = prog.querySelector('span');
  body.querySelectorAll('.mg-final button, .mg-final input, [data-mg-map]').forEach(x => { x.disabled = true; });
  prog.hidden = false; busy(boton, true, modo === 'simular' ? 'Simulando…' : 'Importando…');
  const r = {creados: 0, actualizados: 0, errores: [], filas: filas.length, lotes};
  filas.forEach(f => { f.srv = []; });
  try {
    for (let l = 0; l < lotes; l++) {
      const parte = filas.slice(l * MIG_LOTE, (l + 1) * MIG_LOTE);
      txt.textContent = `${modo === 'simular' ? 'Revisando' : 'Guardando'} lote ${l + 1} de ${lotes}…`;
      const d = await agoraApi('workspace/migracion/importar', {method: 'POST', body: {modulo: MIG.mod, modo, como: st.modo, desde: l * MIG_LOTE + 1, filas: parte.map(f => f.o)}});
      r.creados += d.creados || 0; r.actualizados += d.actualizados || 0;
      for (const e of d.errores || []) { const f = filas[e.fila - 1]; const fila = f ? f.n : e.fila; r.errores.push({...e, fila}); f?.srv.push(e); }
      const pct = Math.round((l + 1) / lotes * 100); barra.style.width = pct + '%'; prog.setAttribute('aria-valuenow', pct);
    }
    if (modo === 'simular') { st.simulado = r; toast(r.errores.length ? `Simulación lista: ${int(new Set(r.errores.map(e => e.fila)).size)} filas con errores.` : 'Simulación lista: todo se puede importar.'); }
    else {
      st.informe = r;       if (MIG.mod === 'productos' && typeof CATALOGO !== 'undefined') CATALOGO = null;
      if (MIG.mod === 'tareas' && typeof DATOS !== 'undefined' && DATOS) DATOS.tareas = null;
      toast(`Carga terminada: ${int(r.creados)} creados, ${int(r.actualizados)} actualizados.`);
    }
  } catch (x) {
    if (modo !== 'simular' && (r.creados || r.actualizados)) { r.errores.push({fila: 0, campo: '', mensaje: 'La carga se detuvo: ' + x.message}); st.informe = r; }
    toast(x.message);
  }
  repaint();
}
function migInformeDescargar() {
  const st = MIG.carga, r = st.informe, titulo = Object.fromEntries(MIG.info[MIG.mod].campos.map(c => [c.clave, c.titulo]));
  const conErr = new Map(); r.errores.forEach(e => { if (!conErr.has(e.fila)) conErr.set(e.fila, []); conErr.get(e.fila).push((e.campo ? e.campo + ': ' : '') + e.mensaje); });
  const claves = [...new Set(st.mapa.filter(Boolean))];
  const hojas = [
    {nombre: 'Resumen', filtro: false, columnas: [{clave: 'a', titulo: 'Dato'}, {clave: 'b', titulo: 'Valor'}], filas: [{a: 'Archivo', b: st.archivo}, {a: 'Módulo', b: MIG.info[MIG.mod].nombre}, {a: 'Fecha', b: new Date().toLocaleString('es-VE')}, {a: 'Filas leídas', b: r.filas}, {a: 'Creados', b: r.creados}, {a: 'Actualizados', b: r.actualizados}, {a: 'Filas con error', b: conErr.size}]},
    {nombre: 'Errores', columnas: [{clave: 'fila', titulo: 'Fila'}, {clave: 'campo', titulo: 'Campo'}, {clave: 'mensaje', titulo: 'Qué pasó'}], filas: r.errores},
    {nombre: 'Filas por corregir', columnas: [{clave: '__fila', titulo: 'Fila original'}, {clave: '__err', titulo: 'Errores'}, ...claves.map(k => ({clave: k, titulo: titulo[k]}))], filas: st.filas.filter(f => conErr.has(f.n)).map(f => ({__fila: f.n, __err: conErr.get(f.n).join(' · '), ...f.o}))},
  ];
  AgoraExcel.descargar(migArchivo(MIG.mod, 'informe'), hojas);
}
