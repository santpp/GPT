/* © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt. */
"use strict";
/* Ágora · módulo ventas. Fuente de public_html/assets/agora-app.js: se edita aquí y luego python3 tools/unir-app.py. */


/* ---------- 2. Productos y servicios ---------- */
const COBRO_P = {recurrente: ['Recurrente', 'sc-ok'], unico: ['Pago único', 'sc-info'], venta: ['Venta única', 'sc-warn']};
const mensualDe = p => p.cobro === 'recurrente' && p.activo !== false ? (Number(p.precio) || 0) * (FREC_MES[p.frecuencia] || 1) : 0;
const precioTexto = p => agenciaMonto(Number(p.precio) || 0, p.moneda || 'USD') + (p.cobro === 'recurrente' ? ` / ${FREC_CADA[p.frecuencia] || 'mes'}` : '');
const nuevoId = pre => pre + '-' + Math.random().toString(36).slice(2, 9);
function porMoneda(lista, f) {
  const t = {}; for (const x of lista) { const m = x.moneda || 'USD'; t[m] = (t[m] || 0) + f(x); }
  const p = Object.entries(t).filter(([, v]) => v > 0);
  return p.length ? p.map(([m, v]) => agenciaMonto(v, m)).join(' + ') : agenciaMonto(0, ESPACIO?.moneda || 'USD');
}
let PROD_F = {cobro: '', rubro: '', q: ''};
/* 2.50.24 · Nombres escritos en ventas (cargas de Excel, ventas viejas) que no son de ningún producto creado: se unen aquí de una vez. */
let PROD_FUERA = null;
window.addEventListener?.('agora:account-changing', () => { PROD_FUERA = null; });
const prodFueraCargar = () => puedeMod('productos', 'editar') ? agoraApi('workspace/ventas/productos').then(d => { PROD_FUERA = d; }).catch(() => { PROD_FUERA = null; }) : null;
function prodFueraHtml() {
  const l = PROD_FUERA?.fuera || []; if (!l.length || !PROD_FUERA.productos.length) return '';
  const n = l.reduce((t, x) => t + x.ventas, 0);
  return `<section class="panel pf-sec prod-unir" data-prod-unir data-filtros-propios>${secH('warn', 'Ventas con un producto que no está en tu lista', `${int(n)} ${n === 1 ? 'venta tiene' : 'ventas tienen'} el nombre escrito a mano o desde Excel. Elige a cuál de tus productos corresponde. El monto y los cobros no cambian.`)}
    <ul>${l.map((x, i) => `<li><div><b>${esc(x.nombre)}</b><small>${int(x.ventas)} ${x.ventas === 1 ? 'venta' : 'ventas'}</small></div><select data-prod-union="${i}" aria-label="Producto para ${esc(x.nombre)}"><option value="">Dejar para después</option>${PROD_FUERA.productos.map(p => `<option value="${esc(p.id)}" ${p.id === x.sugerido ? 'selected' : ''}>${esc(p.nombre)}</option>`).join('')}</select></li>`).join('')}</ul>
    <div class="prod-unir-pie"><p class="fld-err" role="alert"></p><button type="button" class="btn btn-cta" data-prod-unir-ok>Unir con mis productos</button></div></section>`;
}
function prodFueraMontar(root) {
  const c = root.querySelector('[data-prod-unir]'); if (!c) return;
  const ok = c.querySelector('[data-prod-unir-ok]'), sel = [...c.querySelectorAll('[data-prod-union]')];
  const contar = () => { ok.disabled = !sel.some(s => s.value); }; sel.forEach(s => { s.onchange = contar; }); contar();
  ok.onclick = async () => {
    const uniones = sel.filter(s => s.value).map(s => ({nombre: PROD_FUERA.fuera[+s.dataset.prodUnion].nombre, productoId: s.value}));
    busy(ok, true, 'Uniendo…');
    try {
      const r = await agoraApi('workspace/ventas/productos', {method: 'POST', body: {uniones}});
      vgInvalidar(); if (typeof FA !== 'undefined') FA.datos = null; await Promise.all([cargarCatalogo(), prodFueraCargar()]); repaint(); toast(`${int(r.ventas)} ${r.ventas === 1 ? 'venta unida' : 'ventas unidas'} con tus productos.`);
    } catch (x) { busy(ok, false); c.querySelector('.fld-err').textContent = x.message; }
  };
}
MODS.productos = {g: 'ingresos', view: 'productos', name: 'Productos y servicios', icon: 'wallet', path: '/productos', c: 'var(--mod-oro)',
  desc: 'Tus rubros y productos, con su forma de cobro.', ok: () => (!!ME || agoraReady()) && puede('datos.consultar')};
V.productos = {
  need: () => Promise.all([cargarCatalogo(), prodFueraCargar(), moduleAllowed('catalogo') && typeof cargarTablero === 'function' ? cargarTablero().catch(() => null) : null]),
  render() {
    if (!CATALOGO) return loading('Productos y servicios');
    const {rubros, productos, canEdit} = CATALOGO;
    const activos = productos.filter(p => p.activo !== false);
    const rec = activos.filter(p => p.cobro === 'recurrente');
    const q = norm(PROD_F.q || '');
    const lista = productos.filter(p => (!PROD_F.cobro || p.cobro === PROD_F.cobro) && (!PROD_F.rubro || p.rubroId === PROD_F.rubro || (PROD_F.rubro === '-' && !p.rubroId)) && (!q || norm(`${p.nombre} ${p.codigo} ${p.descripcion}`).includes(q)));
    const rubroDe = id => rubros.find(r => r.id === id)?.nombre || 'Sin rubro';
    const chip = (k, v, t, n) => `<button type="button" class="agency-chip-btn ${PROD_F[k] === v ? 'is-active' : ''}" data-pf="${k}" data-v="${esc(v)}" aria-pressed="${PROD_F[k] === v}">${esc(t)}${n != null ? ` <span class="n">${int(n)}</span>` : ''}</button>`;
    const filas = lista.map(p => `<tr class="${p.activo === false ? 'is-off' : ''}">
      <td><b>${esc(p.nombre)}</b><small>${p.codigo ? `<span class="mono">${esc(p.codigo)}</span> · ` : ''}${p.tipo === 'producto' ? 'Producto' : 'Servicio'}</small></td>
      <td>${esc(rubroDe(p.rubroId))}</td>
      <td><span class="sc ${COBRO_P[p.cobro]?.[1] || 'sc-gray'}">${esc(COBRO_P[p.cobro]?.[0] || '—')}</span>${p.cobro === 'recurrente' && p.duracion ? `<small>${int(p.duracion)} cobros</small>` : p.cobro === 'recurrente' ? '<small>Sin fecha de fin</small>' : p.cobro === 'venta' && p.stock != null ? `<small>${int(p.stock)} en existencia</small>` : ''}</td>
      <td class="n">${esc(precioTexto(p))}${p.cobro === 'recurrente' && p.frecuencia !== 'mensual' ? `<small>Equivale a ${esc(agenciaMonto(mensualDe({...p, activo: true}), p.moneda))} al mes</small>` : ''}</td>
      <td><span class="sc ${p.activo === false ? 'sc-gray' : 'sc-ok'}">${p.activo === false ? 'Pausado' : 'Activo'}</span></td>
      <td class="n">${canEdit ? `<button type="button" class="icon-btn" data-prod="${esc(p.id)}" aria-label="Editar ${esc(p.nombre)}" title="Editar">${icon('edit')}</button>` : ''}</td></tr>`).join('');
    const vacio = productos.length ? '<b>No hay productos con estos filtros</b>Prueba con otro rubro o forma de cobro.' : `<b>Todavía no hay productos</b>${canEdit ? 'Crea tu primer rubro y luego tus productos o servicios, con su forma de cobro.' : 'Quien administra la subcuenta todavía no cargó productos.'}`;
    return `<div class="prod-v">${prodPestanas('productos')}${head('Ventas', 'Productos y servicios', 'Organiza lo que vendes por rubros y define cómo se cobra cada cosa: recurrente, pago único o venta única.',
      canEdit ? `${catalogoReporte().length ? `<button class="btn" type="button" data-prog-pasar title="Crea productos a partir de los programas del Catálogo">${icon('download')}Traer del Catálogo</button>` : ''}<button class="btn" type="button" data-rubro-nuevo>${icon('plus')}Nuevo rubro</button><button class="btn btn-cta" type="button" data-prod-nuevo>${icon('plus')}Nuevo producto</button>` : '')}
      ${prodFueraHtml()}
      <section class="ag-resumen-grid prod-kpis" aria-label="Resumen del catálogo">
        ${tbTarjeta('', 'wallet', 'Productos activos', `${int(activos.length)}<small> de ${int(productos.length)}</small>`, `${int(productos.length - activos.length)} pausados`)}
        ${tbTarjeta('is-ok', 'sync', 'Planes recurrentes', int(rec.length), rec.length ? `Suman ${esc(porMoneda(rec, mensualDe))} al mes por cliente` : 'Ninguno todavía')}
        ${tbTarjeta('', 'receipt', 'Pagos y ventas únicas', int(activos.length - rec.length), `${int(activos.filter(p => p.cobro === 'unico').length)} de pago único · ${int(activos.filter(p => p.cobro === 'venta').length)} de venta única`)}
        ${tbTarjeta('', 'split', 'Rubros', int(rubros.length), rubros.length ? esc(rubros.slice(0, 3).map(r => r.nombre).join(', ')) + (rubros.length > 3 ? '…' : '') : 'Crea el primero')}
      </section>
      <div class="prod-grid">
        <section class="panel pf-sec prod-rubros">${secH('split', 'Rubros', 'Agrupan tus productos. Toca uno para filtrar.')}
          <ul class="prod-rub-list">
            <li><button type="button" class="prod-rub ${PROD_F.rubro === '' ? 'is-on' : ''}" data-pf="rubro" data-v=""><span>Todos</span><b>${int(productos.length)}</b></button></li>
            ${rubros.map(r => `<li><button type="button" class="prod-rub ${PROD_F.rubro === r.id ? 'is-on' : ''}" data-pf="rubro" data-v="${esc(r.id)}"><span>${esc(r.nombre)}${r.descripcion ? `<small>${esc(r.descripcion)}</small>` : ''}</span><b>${int(productos.filter(p => p.rubroId === r.id).length)}</b></button>${canEdit ? `<button type="button" class="icon-btn prod-rub-ed" data-rubro="${esc(r.id)}" aria-label="Editar rubro ${esc(r.nombre)}">${icon('edit')}</button>` : ''}</li>`).join('')}
            ${productos.some(p => !p.rubroId) ? `<li><button type="button" class="prod-rub ${PROD_F.rubro === '-' ? 'is-on' : ''}" data-pf="rubro" data-v="-"><span>Sin rubro</span><b>${int(productos.filter(p => !p.rubroId).length)}</b></button></li>` : ''}
          </ul>
          ${canEdit ? `<button type="button" class="btn btn-sm" data-rubro-nuevo>${icon('plus')}Agregar rubro</button>` : ''}
        </section>
        <section class="panel pf-sec prod-lista" data-filtros-propios>${secH('wallet', 'Productos', `${int(lista.length)} ${lista.length === 1 ? 'producto' : 'productos'} en la vista`)}
          <div class="prod-tools"><div class="agency-chips" role="group" aria-label="Forma de cobro">${chip('cobro', '', 'Todos')}${chip('cobro', 'recurrente', 'Recurrente', productos.filter(p => p.cobro === 'recurrente').length)}${chip('cobro', 'unico', 'Pago único', productos.filter(p => p.cobro === 'unico').length)}${chip('cobro', 'venta', 'Venta única', productos.filter(p => p.cobro === 'venta').length)}</div>
            <label class="fld grow prod-q"><span class="sr-only">Buscar</span><span class="search-in">${icon('search')}<input type="search" data-prod-q value="${esc(PROD_F.q)}" placeholder="Buscar por nombre o código" autocomplete="off"></span></label></div>
          <div class="tw full"><table class="prod-t"><thead><tr><th>Producto</th><th>Rubro</th><th>Cobro</th><th class="n">Precio</th><th>Estado</th><th class="n"><span class="sr-only">Acciones</span></th></tr></thead>
          <tbody>${filas || `<tr><td colspan="6" class="empty">${vacio}${canEdit && !productos.length ? `<br><button class="btn btn-sm btn-cta" type="button" data-prod-nuevo>${icon('plus')}Crear producto</button>` : ''}</td></tr>`}</tbody></table></div>
          <p class="src">Para comparar, el precio recurrente se lleva a un mes (semanal × 4,33; quincenal × 2; trimestral ÷ 3; semestral ÷ 6; anual ÷ 12). Los pagos y ventas únicas no suman al mes.</p>
        </section>
      </div></div>`;
  },
  mounted(root) {
    if (!CATALOGO) return;
    prodFueraMontar(root);
    root.querySelectorAll('[data-pf]').forEach(b => b.onclick = () => { PROD_F[b.dataset.pf] = b.dataset.v; repaint(); });
    const q = root.querySelector('[data-prod-q]');
    if (q) { let t = 0; q.oninput = () => { clearTimeout(t); t = setTimeout(() => { PROD_F.q = q.value; repaint(); const n = $('[data-prod-q]'); if (n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); } }, 250); }; }
    root.querySelectorAll('[data-rubro-nuevo]').forEach(b => b.onclick = () => rubroEditar(null));
    root.querySelectorAll('[data-rubro]').forEach(b => b.onclick = () => rubroEditar(CATALOGO.rubros.find(r => r.id === b.dataset.rubro)));
    root.querySelectorAll('[data-prod-nuevo]').forEach(b => b.onclick = () => productoEditar(null));
    root.querySelectorAll('[data-prog-pasar]').forEach(b => b.onclick = () => programasAProductos());
    root.querySelectorAll('[data-prod]').forEach(b => b.onclick = () => productoEditar(CATALOGO.productos.find(p => p.id === b.dataset.prod)));
  },
};
/* 2.1.17 · El Catálogo del reporte mensual vive dentro de Productos y servicios: comparten
   pestañas, el menú marca Productos y servicios y /catalogo sigue funcionando. */
if (MODS.catalogo) MODS.catalogo.dentro = 'productos';
const catalogoReporte = () => { try { return (typeof TB !== 'undefined' && TB.estado === 'listo' && TB.api?.catalogoFilas?.()) || []; } catch (e) { return []; } };
function prodPestanas(actual) {
  const hayCat = MODS.catalogo && moduleAllowed('catalogo') && (esSuperAdmin() || !moduloOculto('catalogo'));
  if (!hayCat) return '';
  const t = (id, ico, txt, sub) => `<a class="prod-tab ${actual === id ? 'is-on' : ''}" href="${href(MODS[id].path)}" ${actual === id ? 'aria-current="page"' : ''}>${icon(ico)}<span><b>${esc(txt)}</b><small>${esc(sub)}</small></span></a>`;
  return `<nav class="prod-tabs" aria-label="Productos y servicios">${t('productos', 'wallet', 'Productos y servicios', 'Rubros, precios y forma de cobro')}${t('catalogo', 'receipt', 'Catálogo', 'Programas y lo inscrito en cada uno')}</nav>`;
}
if (V.tc_catalogo) { const r0 = V.tc_catalogo.render; V.tc_catalogo.render = function () { return prodPestanas('catalogo') + r0.call(this); }; }
function programasAProductos() {
  const filas = catalogoReporte();
  const codigos = new Set(CATALOGO.productos.map(p => String(p.codigo || '').toUpperCase()).filter(Boolean));
  const nuevos = filas.filter(f => f.codigo && !codigos.has(f.codigo.toUpperCase()));
  if (!nuevos.length) { toast('Todos los programas del Catálogo ya están en Productos y servicios.'); return; }
  let rubro = CATALOGO.rubros.find(r => norm(r.nombre) === norm('Programas del catálogo'));
  confirmModal('Traer programas del Catálogo', `Se crearán ${nuevos.length} ${nuevos.length === 1 ? 'producto' : 'productos'} con cobro recurrente mensual, en el rubro «Programas del catálogo»: ${esc(nuevos.slice(0, 4).map(f => f.codigo).join(', '))}${nuevos.length > 4 ? '…' : ''}. Luego puedes editar cada uno.`, 'Traer programas', async () => {
    const rubros = rubro ? CATALOGO.rubros : [...CATALOGO.rubros, rubro = {id: nuevoId('r'), nombre: 'Programas del catálogo', descripcion: 'Creados desde el Catálogo del reporte mensual'}];
    const prods = nuevos.map(f => { const m = String(f.duracion).match(/\d+/); return {id: nuevoId('p'), rubroId: rubro.id, nombre: f.nombre.slice(0, 120) || f.codigo, codigo: f.codigo.toUpperCase().replace(/[^A-Z0-9._-]/g, '').slice(0, 30), tipo: 'servicio', cobro: 'recurrente', precio: f.mensual || 0, moneda: ESPACIO?.moneda || 'USD', frecuencia: 'mensual', duracion: m ? Math.min(600, Math.max(1, +m[0])) : null, stock: null, descripcion: f.duracion ? 'Duración: ' + f.duracion : '', activo: true}; });
    await guardarCatalogo(rubros, [...CATALOGO.productos, ...prods]);
    repaint(); toast(`${prods.length} ${prods.length === 1 ? 'programa pasó' : 'programas pasaron'} a Productos y servicios.`);
  });
}
async function guardarCatalogo(rubros, productos) {
  let d; try { d = await agoraApi('workspace/productos', {method: 'PUT', body: {rubros, productos, actualizado: CATALOGO?.actualizado || null}}); }
  catch (x) { if (x.status === 409) { CATALOGO = null; await cargarCatalogo().catch(() => {}); } throw x; }
  CATALOGO = {rubros: d.rubros || rubros, productos: d.productos || productos, canEdit: true, actualizado: d.actualizado || null};
  TABLERO_DATOS = null;
}
function rubroEditar(r) {
  const usados = r ? CATALOGO.productos.filter(p => p.rubroId === r.id).length : 0;
  const s = openModal(modalHead(r ? 'Editar rubro' : 'Nuevo rubro', 'Un rubro agrupa productos parecidos, por ejemplo "Planes de internet" o "Diplomados".') +
    `<form class="bx-form" novalidate><div class="bx-grid"><fieldset class="bx bx-wide"><legend>${icon('split')}Rubro</legend>
      <label class="fld"><span class="fld-l">Nombre <span class="req" aria-hidden="true">*</span></span><input name="nombre" maxlength="80" required autofocus value="${esc(r?.nombre || '')}" placeholder="Ej: Planes de internet"></label>
      <label class="fld">Descripción<input name="descripcion" maxlength="240" value="${esc(r?.descripcion || '')}" placeholder="Opcional"></label>
    </fieldset></div><p class="fld-err" role="alert"></p>
    <div class="bx-foot"><p class="bx-help">${r ? (usados ? `${usados} ${usados === 1 ? 'producto usa' : 'productos usan'} este rubro.` : 'Ningún producto usa este rubro.') : 'Luego eliges el rubro de cada producto.'}</p><div class="acts">${r ? `<button class="btn btn-danger" type="button" data-borrar>Eliminar</button>` : ''}<button class="btn" type="button" data-close>Cancelar</button><button class="btn btn-cta" type="submit">${r ? 'Guardar cambios' : 'Crear rubro'}</button></div></div></form>`);
  const f = s.querySelector('form'), err = s.querySelector('.fld-err');
  f.onsubmit = async e => {
    e.preventDefault(); const nombre = f.nombre.value.trim();
    if (!nombre) { err.textContent = 'Escribe el nombre del rubro.'; f.nombre.focus(); return; }
    if (CATALOGO.rubros.some(x => x.id !== r?.id && norm(x.nombre) === norm(nombre))) { err.textContent = 'Ya existe un rubro con ese nombre.'; return; }
    const fila = {id: r?.id || nuevoId('r'), nombre, descripcion: f.descripcion.value.trim()};
    const rubros = r ? CATALOGO.rubros.map(x => x.id === r.id ? fila : x) : [...CATALOGO.rubros, fila];
    const b = f.querySelector('[type=submit]'); busy(b, true, 'Guardando…');
    try { await guardarCatalogo(rubros, CATALOGO.productos); closeModal(); repaint(); toast(r ? 'Rubro actualizado.' : `Rubro "${nombre}" creado.`); } catch (x) { busy(b, false); err.textContent = x.message; }
  };
  s.querySelector('[data-borrar]')?.addEventListener('click', () => confirmModal('Eliminar rubro', usados ? `Los ${usados} productos de "${esc(r.nombre)}" quedan sin rubro. Los productos no se borran.` : `Se eliminará "${esc(r.nombre)}".`, 'Eliminar rubro', async () => {
    await guardarCatalogo(CATALOGO.rubros.filter(x => x.id !== r.id), CATALOGO.productos.map(p => p.rubroId === r.id ? {...p, rubroId: ''} : p));
    if (PROD_F.rubro === r.id) PROD_F.rubro = ''; repaint(); toast('Rubro eliminado.');
  }, true));
}
function productoEditar(p) {
  const {rubros} = CATALOGO;
  const v = p || {tipo: cuentaPerfil()?.negocio === 'productos' ? 'producto' : 'servicio', cobro: ({recurrente: 'recurrente', unico: 'unico', venta: 'venta'})[cuentaPerfil()?.cobro] || 'recurrente', frecuencia: cuentaPerfil()?.frecuencia || 'mensual', moneda: ESPACIO?.moneda || 'USD', activo: true, rubroId: PROD_F.rubro && PROD_F.rubro !== '-' ? PROD_F.rubro : ''};
  const cobroOp = (id, t, d) => `<label class="pfl-op"><input type="radio" name="cobro" value="${id}" ${v.cobro === id ? 'checked' : ''}><span><b>${t}</b><small>${d}</small></span></label>`;
  const s = openModal(modalHead(p ? 'Editar producto' : 'Nuevo producto', 'Lo que vendes y cómo lo cobras. Puedes pausarlo sin borrarlo.') +
    `<form class="bx-form" novalidate><div class="bx-grid">
      <fieldset class="bx"><legend>${icon('wallet')}Producto</legend>
        <label class="fld"><span class="fld-l">Nombre <span class="req" aria-hidden="true">*</span></span><input name="nombre" maxlength="120" required autofocus value="${esc(v.nombre || '')}" placeholder="Ej: Fibra 100 Mbps"></label>
        <div class="bx-row">
          <label class="fld">Rubro<select name="rubroId"><option value="">Sin rubro</option>${rubros.map(r => `<option value="${esc(r.id)}" ${v.rubroId === r.id ? 'selected' : ''}>${esc(r.nombre)}</option>`).join('')}</select></label>
          <label class="fld">Código<input name="codigo" maxlength="30" class="mono-in" value="${esc(v.codigo || '')}" placeholder="Opcional"></label>
        </div>
        <div class="bx-row">
          <label class="fld">Es un<select name="tipo"><option value="servicio" ${v.tipo !== 'producto' ? 'selected' : ''}>Servicio</option><option value="producto" ${v.tipo === 'producto' ? 'selected' : ''}>Producto</option></select></label>
          <label class="bx-check prod-activo"><input type="checkbox" name="activo" ${v.activo !== false ? 'checked' : ''}> Activo (se puede vender)</label>
        </div>
        <label class="fld">Descripción<textarea name="descripcion" maxlength="500" rows="2" placeholder="Opcional">${esc(v.descripcion || '')}</textarea></label>
      </fieldset>
      <fieldset class="bx"><legend>${icon('coins')}Sistema de cobro</legend>
        <div class="pfl-ops pfl-1" role="radiogroup" aria-label="Cómo se cobra">${cobroOp('recurrente', 'Recurrente', 'Se cobra cada cierto tiempo: mensualidad, plan, suscripción.')}${cobroOp('unico', 'Pago único', 'Un solo pago por el servicio: inscripción, instalación.')}${cobroOp('venta', 'Venta única', 'Se vende y se cobra en el momento: equipos, artículos.')}</div>
        <div class="bx-row">
          <label class="fld"><span class="fld-l">Precio <span class="req" aria-hidden="true">*</span></span><input name="precio" inputmode="decimal" value="${v.precio != null ? esc(NF.format(Number(v.precio))) : ''}" placeholder="0,00"></label>
          <label class="fld">IVA en la factura<select name="iva">${[['G', 'IVA general'], ['R', 'IVA reducido'], ['A', 'IVA general + lujo'], ['E', 'Exento']].map(([k, t]) => `<option value="${k}" ${(v.iva || 'G') === k ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
          <label class="fld">Moneda<select name="moneda">${['USD', 'VES', 'EUR'].map(m => `<option ${m === (v.moneda || 'USD') ? 'selected' : ''}>${m}</option>`).join('')}</select></label>
        </div>
        <div class="bx-row" data-si="recurrente">
          <label class="fld">Se cobra<select name="frecuencia">${FRECUENCIAS_P.map(([id, t]) => `<option value="${id}" ${(v.frecuencia || 'mensual') === id ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
          <label class="fld">Número de cobros<input name="duracion" inputmode="numeric" maxlength="3" value="${v.duracion || ''}" placeholder="Vacío = sin fin"></label>
        </div>
        <div class="bx-row" data-si="venta"><label class="fld">Existencia<input name="stock" inputmode="numeric" maxlength="8" value="${v.stock ?? ''}" placeholder="Vacío = no llevar control"></label></div>
        <p class="prod-eq" data-eq role="status"></p>
      </fieldset>
    </div><p class="fld-err" role="alert"></p>
    <div class="bx-foot"><p class="bx-help">El precio admite decimales con coma: 25,50.</p><div class="acts">${p ? `<button class="btn btn-danger" type="button" data-borrar>Eliminar</button>` : ''}<button class="btn" type="button" data-close>Cancelar</button><button class="btn btn-cta" type="submit">${p ? 'Guardar cambios' : 'Crear producto'}</button></div></div></form>`, {wide: true});
  const f = s.querySelector('form'), err = s.querySelector('.fld-err');
  const cobro = () => f.querySelector('[name=cobro]:checked')?.value || 'recurrente';
  const sync = () => {
    const c = cobro(); f.querySelectorAll('[data-si]').forEach(x => x.hidden = x.dataset.si !== c);
    const precio = agenciaLeerMonto(f.precio.value), eq = s.querySelector('[data-eq]');
    eq.textContent = precio === null ? 'Revisa el precio: usa solo números, con coma para los decimales.' : c === 'recurrente'
      ? `Equivale a ${agenciaMonto(precio * (FREC_MES[f.frecuencia.value] || 1), f.moneda.value)} al mes${f.duracion.value ? ` · total ${agenciaMonto(precio * Number(f.duracion.value || 0), f.moneda.value)} en ${f.duracion.value} cobros` : ''}.`
      : c === 'unico' ? 'Se cobra una sola vez. No suma al ingreso mensual.' : 'Se cobra al venderlo. No suma al ingreso mensual.';
  };
  f.addEventListener('input', sync); f.addEventListener('change', sync); sync();
  f.onsubmit = async e => {
    e.preventDefault(); err.textContent = '';
    const nombre = f.nombre.value.trim(), precio = agenciaLeerMonto(f.precio.value), c = cobro();
    if (!nombre) { err.textContent = 'Escribe el nombre del producto.'; f.nombre.focus(); return; }
    if (precio === null || !f.precio.value.trim()) { err.textContent = 'Escribe un precio válido (puede ser 0).'; f.precio.focus(); return; }
    const dur = f.duracion.value.trim(), stock = f.stock.value.trim();
    if (c === 'recurrente' && dur && !(/^\d{1,3}$/.test(dur) && +dur >= 1)) { err.textContent = 'El número de cobros debe ser un número entero (o déjalo vacío).'; return; }
    if (c === 'venta' && stock && !/^\d{1,8}$/.test(stock)) { err.textContent = 'La existencia debe ser un número entero (o déjala vacía).'; return; }
    const codigo = f.codigo.value.trim().toUpperCase();
    if (codigo && !/^[A-Z0-9._-]{1,30}$/.test(codigo)) { err.textContent = 'El código solo admite letras, números, punto, guion y guion bajo.'; return; }
    if (codigo && CATALOGO.productos.some(x => x.id !== p?.id && (x.codigo || '').toUpperCase() === codigo)) { err.textContent = `El código ${codigo} ya lo usa otro producto.`; return; }
    const fila = {id: p?.id || nuevoId('p'), rubroId: f.rubroId.value, nombre, codigo, tipo: f.tipo.value, cobro: c, precio, moneda: f.moneda.value, iva: f.iva?.value || 'G',
      frecuencia: c === 'recurrente' ? f.frecuencia.value : null, duracion: c === 'recurrente' && dur ? Number(dur) : null, stock: c !== 'venta' ? null : p && stock === String(p.stock ?? '') ? (CATALOGO.productos.find(x => x.id === p.id)?.stock ?? null) : stock ? Number(stock) : null, // sin tocarla, queda la vigente
      descripcion: f.descripcion.value.trim(), activo: f.activo.checked};
    const productos = p ? CATALOGO.productos.map(x => x.id === p.id ? fila : x) : [...CATALOGO.productos, fila];
    const b = f.querySelector('[type=submit]'); busy(b, true, 'Guardando…');
    try { await guardarCatalogo(CATALOGO.rubros, productos); closeModal(); repaint(); toast(p ? 'Producto actualizado.' : `Producto "${nombre}" creado.`); } catch (x) { busy(b, false); err.textContent = x.message; }
  };
  s.querySelector('[data-borrar]')?.addEventListener('click', () => confirmModal('Eliminar producto', `Se eliminará "${esc(p.nombre)}" del catálogo. Si solo quieres dejar de venderlo, mejor desmarca "Activo".`, 'Eliminar producto', async () => {
    await guardarCatalogo(CATALOGO.rubros, CATALOGO.productos.filter(x => x.id !== p.id)); repaint(); toast('Producto eliminado.');
  }, true));
}
/* =====================================================================================
   2.11.0 · Facturación (categoría propia): Facturas (fiscales y simples), Libro de ventas, Datos fiscales y Tasas del día.
   El motor fiscal (SENIAT) viene de mi.agora y vive en el servidor (servidor/app/src/Fiscal). Aquí solo se muestra y se pide.
   Sin datos fiscales, la subcuenta solo emite la factura simple (decisión del usuario).
   ===================================================================================== */
const FC = {res: null, lista: null, t: 0, f: {estado: '', tipo: '', q: ''}, qt: 0, ventas: null};
const FC_TIPO = {FAC: ['Factura', 'sc-ok'], SIM: ['Factura simple', 'sc-gray'], NC: ['Nota de crédito', 'sc-warn'], ND: ['Nota de débito', 'sc-warn']};
const FC_IMP = [['G', 'IVA general'], ['R', 'IVA reducido'], ['A', 'IVA general + lujo'], ['E', 'Exento']];
const NF4 = new Intl.NumberFormat('es-VE', {minimumFractionDigits: 2, maximumFractionDigits: 6});
const fcMon = (v, m) => v == null ? '—' : (m === 'VES' ? 'Bs. ' : m === 'EUR' ? '€ ' : 'US$ ') + NF.format(Number(v) || 0);
const fcBase = () => FC.res?.monedas?.[0] || 'VES'; // 2.11.1: por ahora, solo bolívares
const fcFecha = d => d ? String(d).slice(0, 10).split('-').reverse().join('/') : '—';
const fcEstado = d => d.estado === 'BORRADOR' ? '<span class="sc sc-gray">Borrador</span>' : d.estado === 'ANULADA' ? '<span class="sc sc-bad">Anulada</span>'
  : d.control_pendiente ? '<span class="sc sc-warn">Falta control</span>' : '<span class="sc sc-ok">Emitida</span>';
async function fcCargar(force) {
  if (!force && FC.res && Date.now() - FC.t < 20000) return;
  const ym = PERIODO;
  const [res, lista] = await Promise.all([agoraApi('workspace/fiscal'), agoraApi(`workspace/facturas?periodo=${encodeURIComponent(ym)}&limite=500`)]);
  FC.res = res; FC.lista = lista; FC.t = Date.now(); FC.mes = ym;
}
const fcDocs = () => (FC.lista?.documentos || []);
const fcSuma = (l, k = 'total') => l.reduce((t, d) => t + (Number(d.totales?.[k]) || 0), 0);
const fcEmitidas = () => fcDocs().filter(d => d.estado === 'EMITIDA');
const FC_TARJETAS = {
  facturado: {t: 'Facturado en el mes', ic: 'invoice', d: 'Facturas fiscales y simples emitidas en el mes (sin anuladas).', f: () => { const l = fcEmitidas().filter(d => ['FAC', 'SIM'].includes(d.tipo)); return ['is-ok', esc(fcMon(fcSuma(l), fcBase())), `${int(l.length)} ${l.length === 1 ? 'factura' : 'facturas'}`]; }},
  iva: {t: 'IVA del mes', ic: 'receipt', d: 'IVA de las facturas fiscales emitidas, menos las notas de crédito.', f: () => { const iva = d => (Number(d.totales?.iva_general) || 0) + (Number(d.totales?.iva_reducido) || 0) + (Number(d.totales?.iva_lujo) || 0); const l = fcEmitidas(); const v = l.filter(d => d.tipo !== 'NC' && d.tipo !== 'SIM').reduce((t, d) => t + iva(d), 0) - l.filter(d => d.tipo === 'NC').reduce((t, d) => t + iva(d), 0); return ['', esc(fcMon(v, fcBase())), 'débito fiscal']; }},
  emitidas: {t: 'Documentos emitidos', ic: 'check', d: 'Facturas y notas emitidas en el mes.', f: () => { const l = fcEmitidas(); return ['', int(l.length), `${int(l.filter(d => d.tipo === 'FAC').length)} fiscales · ${int(l.filter(d => d.tipo === 'SIM').length)} simples`]; }},
  borradores: {t: 'Borradores', ic: 'edit', d: 'Facturas preparadas que todavía no se emiten.', f: () => { const n = fcDocs().filter(d => d.estado === 'BORRADOR').length; return [n ? 'is-warn' : '', int(n), n ? 'por emitir' : 'nada pendiente']; }},
  control: {t: 'Sin número de control', ic: 'warn', d: 'Facturas fiscales emitidas a las que falta el número de control de la imprenta.', f: () => { const n = fcDocs().filter(d => d.control_pendiente).length; return [n ? 'is-warn' : 'is-ok', int(n), n ? 'por registrar' : 'todo al día']; }},
  anuladas: {t: 'Anuladas', ic: 'shield', d: 'Documentos anulados en el mes.', f: () => { const n = fcDocs().filter(d => d.estado === 'ANULADA').length; return ['', int(n), n === 1 ? 'documento' : 'documentos']; }},
  notas: {t: 'Notas de crédito', ic: 'rate', d: 'Lo acreditado con notas de crédito en el mes.', f: () => { const l = fcEmitidas().filter(d => d.tipo === 'NC'); return ['', esc(fcMon(fcSuma(l), fcBase())), `${int(l.length)} ${l.length === 1 ? 'nota' : 'notas'}`]; }},
  igtf: {t: 'IGTF', ic: 'coins', d: 'IGTF percibido por pagos en divisas.', f: () => ['', esc(fcMon(fcSuma(fcEmitidas(), 'igtf'), fcBase())), 'pagos en divisas']},
};
const FC_DEFECTO = ['facturado', 'iva', 'borradores', 'control'];

V.facturas = {
  need: () => Promise.all([fcCargar(true), tarjCargar('facturasdoc')]),
  render() {
    const r = FC.res, mes = mesNombre(PERIODO), pu = r?.puede || {};
    const acts = `${pu.emitir ? `<button class="btn btn-cta" type="button" data-fc-nueva>${icon('plus')}Nueva factura</button>` : ''}<button class="btn" type="button" data-fc-tarjetas>${icon('edit')}Editar Dashboard</button>`;
    const cabeza = head('Facturación', 'Facturas', r?.fiscal ? `Facturas fiscales, facturas simples y notas de ${esc(mes)}.` : `Facturas simples de ${esc(mes)}. Para emitir facturas fiscales, completa los datos fiscales.`, acts);
    if (!r) return cabeza + '<section class="panel"><p class="empty"><b>No se pudo leer la facturación</b>Vuelve a intentarlo en un momento.</p></section>';
    const avisos = [];
    if (!r.fiscal) avisos.push(`<div class="fc-aviso">${icon('info')}<span><b>Esta subcuenta todavía no tiene datos fiscales.</b> Puede emitir facturas simples (sin validez fiscal). ${pu.configurar ? `<a href="${href('/datos-fiscales')}">Completar datos fiscales</a>` : 'Pídele a la administración que complete los datos fiscales.'}</span></div>`);
    else if (!r.tasa && (r.monedas || []).some(m => m !== 'VES')) avisos.push(`<div class="fc-aviso is-warn">${icon('warn')}<span><b>Falta la tasa BCV de los últimos 5 días.</b> Sin ella no se emiten facturas fiscales. <a href="${href('/tasas')}">Ir a Tasas del día</a></span></div>`);
    if (r.fiscal && r.proteccion && !r.proteccion.ok && pu.configurar) avisos.push(`<div class="fc-aviso">${icon('shield')}<span>La protección de la base de datos no está activa en este servidor. Lo emitido sigue protegido por Ágora y por la cadena de huellas. <a href="${href('/datos-fiscales')}">Ver en Datos fiscales</a></span></div>`);
    const f = FC.f, q = norm(f.q || '');
    const todos = fcDocs();
    const lista = todos.filter(d => (!f.estado || (f.estado === 'control' ? d.control_pendiente : d.estado === f.estado)) && (!f.tipo || d.tipo === f.tipo)
      && (!q || norm(`${d.cliente?.nombre} ${d.cliente?.rif} ${d.numero_texto || ''} ${d.control || ''}`).includes(q)));
    const chip = (k, t, n) => `<button type="button" class="agency-chip-btn ${f.estado === k ? 'is-active' : ''}" data-fc-f="${k}" aria-pressed="${f.estado === k}">${t} · ${int(n)}</button>`;
    const filtros = `<section class="fa-filtros fa-filtros-in" aria-label="Filtros de facturas"><div class="agency-chips" role="group" aria-label="Estado">${chip('', 'Todas', todos.length)}${chip('BORRADOR', 'Borradores', todos.filter(d => d.estado === 'BORRADOR').length)}${chip('EMITIDA', 'Emitidas', todos.filter(d => d.estado === 'EMITIDA').length)}${r.fiscal ? chip('control', 'Sin control', todos.filter(d => d.control_pendiente).length) : ''}${chip('ANULADA', 'Anuladas', todos.filter(d => d.estado === 'ANULADA').length)}</div>
      <div class="fa-fila"><label class="fld grow"><span class="sr-only">Buscar</span><span class="search-in">${icon('search')}<input type="search" data-fc-q value="${esc(f.q)}" placeholder="Cliente, RIF, número o control" autocomplete="off"></span></label>
      <label class="fld"><span class="sr-only">Tipo</span><select data-fc-tipo><option value="">Todos los tipos</option>${Object.entries(FC_TIPO).map(([k, [t]]) => `<option value="${k}" ${f.tipo === k ? 'selected' : ''}>${t}</option>`).join('')}</select></label></div></section>`;
    const fila = d => `<tr><td>${esc(fcFecha(d.fecha || String(d.creada || '').slice(0, 10)))}</td><td><b>${esc(d.numero_texto || '—')}</b>${d.control ? `<small>Control ${esc(d.control)}</small>` : ''}</td><td><span class="sc ${FC_TIPO[d.tipo]?.[1] || 'sc-gray'}">${esc(FC_TIPO[d.tipo]?.[0] || d.tipo)}</span></td><td class="wrap"><span class="who-cell"><b>${esc(d.cliente?.nombre || '—')}</b><small>${esc(d.cliente?.rif || '')}</small></span></td><td class="n">${esc(fcMon(d.totales?.total, d.moneda))}</td><td>${fcEstado(d)}</td><td><button class="btn btn-sm" type="button" data-fc-ver="${esc(d.uid)}">Ver</button></td></tr>`;
    const tabla = lista.length ? `<div class="tw"><table data-xt-vivo><thead><tr><th>Fecha</th><th>N.°</th><th>Tipo</th><th>Cliente</th><th class="n">Total</th><th>Estado</th><th></th></tr></thead><tbody>${lista.map(fila).join('')}</tbody></table></div>`
      : `<p class="empty"><b>${todos.length ? 'Ningún documento coincide con los filtros' : `Todavía no hay facturas en ${esc(mes)}`}</b>${todos.length ? 'Prueba con otro estado o tipo.' : pu.emitir ? 'Crea la primera con «Nueva factura» o desde un cobro en Cobros.' : ''}</p>`;
    return cabeza + avisos.join('') + vivoTarjetas('facturasdoc', FC_TARJETAS, FC_DEFECTO, [], mes) + `<section class="panel pf-sec" data-filtros-propios>${secH('invoice', 'Documentos de ' + esc(mes), `${int(lista.length)} ${lista.length === 1 ? 'documento' : 'documentos'}${r.soloPropios ? ' · los que preparaste tú' : ''}`)}${filtros}${tabla}</section>`;
  },
  mounted(root) {
    root.querySelector('[data-fc-nueva]')?.addEventListener('click', () => fcEditar());
    root.querySelector('[data-fc-tarjetas]')?.addEventListener('click', () => tarjEditar('facturasdoc', FC_TARJETAS, FC_DEFECTO, 'Facturas', repaint));
    root.querySelectorAll('[data-fc-f]').forEach(b => b.onclick = () => { FC.f.estado = b.dataset.fcF; repaint(); });
    root.querySelector('[data-fc-tipo]')?.addEventListener('change', e => { FC.f.tipo = e.target.value; repaint(); });
    const qi = root.querySelector('[data-fc-q]');
    if (qi) qi.oninput = () => { FC.f.q = qi.value; clearTimeout(FC.qt); FC.qt = setTimeout(() => { repaint(); const n = $('[data-fc-q]'); if (n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); } }, 250); };
    root.querySelectorAll('[data-fc-ver]').forEach(b => b.onclick = () => fcVer(b.dataset.fcVer));
  },
};

/* ---------- Editor: borrador de factura (fiscal o simple). preset = {cliente, lineas, moneda, venta, tipo} ---------- */
function fcLeerCant(t) { const s = String(t ?? '').trim().replace(/\s/g, '').replace(',', '.'); return /^\d{1,9}(\.\d{1,3})?$/.test(s) && Number(s) > 0 ? s : null; }
async function fcEditar(doc = null, preset = {}) {
  if (!FC.res) { try { await fcCargar(true); } catch (x) { toast(x.message || 'No se pudo abrir la facturación.'); return; } }
  if (typeof cargarCatalogo === 'function' && !CATALOGO) { try { await cargarCatalogo(); } catch {} }
  // 2.12.0 · Tasas del día para escribir los precios en dólares o euros (la factura sale en bolívares).
  let fuentes = []; try { fuentes = (await agoraApi('workspace/fiscal/tasas')).fuentes || []; } catch { fuentes = []; }
  const r = FC.res, fiscal = !!r.fiscal, base = doc || preset, monedas = r.monedas?.length ? r.monedas : ['VES'];
  const ref0 = doc?.referencia || preset.referencia || null;
  if (doc && ref0 && Array.isArray(ref0.precios) && doc.lineas?.length === ref0.precios.length) base.lineas = doc.lineas.map((l, k) => ({...l, precio: ref0.precios[k]}));
  const refMon0 = ref0?.moneda || 'VES', refFu0 = ref0?.fuente || (refMon0 === 'EUR' ? 'BCV_EUR' : 'BCV');
  const fOpc = mon => fuentes.filter(f => f.moneda === mon).map(f => `<option value="${f.fuente}" ${f.fuente === refFu0 ? 'selected' : ''} ${f.vigente ? '' : 'disabled'}>${esc(f.nombre)}${f.vigente ? ' · Bs. ' + esc(NF4.format(f.vigente.tasa)) : ' · sin tasa'}</option>`).join('');
  const venceModo0 = base.vence_horas ? 'horas' : (base.vence ? 'fecha' : '');
  let tipo = doc ? doc.tipo : (preset.tipo || (fiscal ? 'FAC' : 'SIM'));
  if (!fiscal) tipo = 'SIM';
  if (!doc && tipo === 'SIM' && base.lineas) base.lineas = base.lineas.map(l => ({...l, impuesto: 'E'})); // la factura simple no lleva IVA por defecto
  const cl = base.cliente || {};
  const prods = (CATALOGO?.productos || []).filter(p => p.activo !== false);
  const impOpc = sel => FC_IMP.map(([v, t]) => `<option value="${v}" ${v === sel ? 'selected' : ''}>${t}</option>`).join('');
  const fila = (l = {}) => `<div class="ag-serv fc-linea">
      <label class="fld ag-serv-n">Descripción<input data-k="descripcion" maxlength="500" value="${esc(l.descripcion || '')}" placeholder="Mensualidad, curso, servicio…"></label>
      <label class="fld fc-cant">Cantidad<input data-k="cantidad" inputmode="decimal" value="${esc(l.cantidad != null ? String(l.cantidad).replace('.', ',') : '1')}"></label>
      <label class="fld ag-serv-m"><span data-fc-plab>Precio</span><input data-k="precio" inputmode="decimal" value="${esc(l.precio != null ? NF.format(Number(l.precio)) : '')}" placeholder="0,00"></label>
      <label class="fld ag-serv-f">Impuesto<select data-k="impuesto">${impOpc(l.impuesto || (tipo === 'SIM' ? 'E' : 'G'))}</select></label>
      <button type="button" class="icon-btn ag-serv-x" data-quitar aria-label="Quitar línea">${icon('x')}</button>
      <span class="fc-eq" data-fc-eq></span>
    </div>`;
  const s = openModal(modalHead(doc ? 'Editar borrador' : 'Nueva factura', fiscal ? 'Se guarda como borrador: no gasta número hasta emitirla.' : 'Esta subcuenta no tiene datos fiscales: emite una factura simple, sin validez fiscal.') + `
    <form class="form ag-cobros-form fc-form" novalidate>
      ${fiscal && !doc ? `<div class="fc-tipo" role="radiogroup" aria-label="Tipo de factura"><label><input type="radio" name="tipo" value="FAC" ${tipo === 'FAC' ? 'checked' : ''}><span><b>Factura fiscal</b><small>Con número de control de la imprenta y tasa BCV.</small></span></label><label><input type="radio" name="tipo" value="SIM" ${tipo === 'SIM' ? 'checked' : ''}><span><b>Factura simple</b><small>Sin validez fiscal.</small></span></label></div>` : ''}
      <fieldset class="bx"><legend>${icon('user')}Cliente</legend>
        <div class="fc-cli">
          <label class="fld fc-cli-n">Nombre o razón social<input name="nombre" maxlength="200" value="${esc(cl.nombre || '')}" list="fc-clientes" autocomplete="off"><datalist id="fc-clientes"></datalist></label>
          <label class="fld">RIF o cédula<input name="rif" maxlength="20" value="${esc(cl.rif || '')}" placeholder="J-12345678-9 o V-12345678"></label>
          <label class="fld fc-cli-d">Domicilio fiscal<input name="direccion" maxlength="400" value="${esc(cl.direccion || '')}"></label>
          <label class="fld">Correo<input name="correo" type="email" maxlength="190" value="${esc(cl.correo || '')}"></label>
          <label class="fld">Teléfono<input name="telefono" maxlength="40" value="${esc(cl.telefono || '')}"></label>
        </div>
        <p class="fc-ayuda" data-fc-req></p>
      </fieldset>
      <fieldset class="bx fc-mon"><legend>${icon('rate')}Moneda y tasa</legend>
        <div class="fc-mon-g">
          <label class="fld">Precios en<select name="refmon"><option value="VES" ${refMon0 === 'VES' ? 'selected' : ''}>Bolívares (Bs.)</option>${fuentes.some(f => f.moneda === 'USD') ? `<option value="USD" ${refMon0 === 'USD' ? 'selected' : ''}>Dólares (US$)</option>` : ''}${fuentes.some(f => f.moneda === 'EUR') ? `<option value="EUR" ${refMon0 === 'EUR' ? 'selected' : ''}>Euros (€)</option>` : ''}</select></label>
          <label class="fld" data-fc-tasa ${refMon0 === 'VES' ? 'hidden' : ''}>Tasa<select name="reffuente">${fOpc(refMon0 === 'VES' ? 'USD' : refMon0)}</select></label>
        </div>
        <p class="fc-ayuda" data-fc-tasa-txt></p>
      </fieldset>
      <fieldset class="bx"><legend>${icon('receipt')}Productos o servicios</legend>
        <div data-fc-lineas>${(base.lineas?.length ? base.lineas : [{}]).map(fila).join('')}</div>
        <div class="co-ed-acts"><button type="button" class="btn btn-sm" data-agregar>${icon('plus')}Agregar línea</button>${prods.length ? `<label class="fld fc-prod"><span class="sr-only">Agregar un producto</span><select data-fc-prod><option value="">Agregar un producto…</option>${prods.map(p => `<option value="${esc(p.id)}">${esc(p.nombre)}</option>`).join('')}</select></label>` : ''}</div>
      </fieldset>
      <div class="fc-fila3">
        ${monedas.length > 1 ? `<label class="fld">Moneda<select name="moneda">${[['VES', 'Bolívares (Bs.)'], ['USD', 'Dólares (US$)'], ['EUR', 'Euros (€)']].filter(([v]) => monedas.includes(v)).map(([v, t]) => `<option value="${v}" ${(monedas.includes(base.moneda) ? base.moneda : monedas[0]) === v ? 'selected' : ''}>${t}</option>`).join('')}</select></label>` : `<input type="hidden" name="moneda" value="VES">`}
        <label class="fld">Vence<select name="vencemodo"><option value="" ${!venceModo0 ? 'selected' : ''}>Sin vencimiento</option><option value="fecha" ${venceModo0 === 'fecha' ? 'selected' : ''}>En una fecha</option><option value="horas" ${venceModo0 === 'horas' ? 'selected' : ''}>En unas horas</option></select></label>
        <label class="fld" data-vence="fecha" ${venceModo0 === 'fecha' ? '' : 'hidden'}>Fecha<input name="vence" type="date" value="${esc(base.vence || '')}"></label>
        <label class="fld" data-vence="fecha" ${venceModo0 === 'fecha' ? '' : 'hidden'}>Hora (si quieres)<input name="vence_hora" type="time" value="${esc(base.vence_hora || '')}"></label>
        <label class="fld" data-vence="horas" ${venceModo0 === 'horas' ? '' : 'hidden'}>Horas<input name="vence_horas" inputmode="numeric" maxlength="3" placeholder="48" value="${esc(base.vence_horas || '')}"></label>
        <label class="fld">Condiciones<input name="condiciones" maxlength="120" value="${esc(base.condiciones || '')}" placeholder="Contado, 15 días…"></label>
      </div>
      ${r.perfil?.igtf?.activo ? `<label class="fc-check"><input type="checkbox" name="pago_divisas" ${base.pago_divisas ? 'checked' : ''}> El cliente paga en divisas (se suma el IGTF de ${NF.format(r.perfil.igtf.alicuota)} %)</label>` : ''}
      <label class="fld">Observaciones<textarea name="notas" maxlength="600" rows="2">${esc(base.notas || '')}</textarea></label>
      <div class="ag-cobros-tot is-live"><small>Total</small><b data-total>—</b><span data-desglose></span></div>
      <p class="fld-err" role="alert"></p>
      <div class="form-ft"><button type="button" class="btn" data-close>Cancelar</button><button type="submit" class="btn" data-modo="borrador">Guardar borrador</button>${r.puede?.emitir ? '<button type="submit" class="btn btn-cta" data-modo="emitir">Guardar y emitir</button>' : ''}</div>
    </form>`, {wide: true});
  const form = s.querySelector('form'), lista = s.querySelector('[data-fc-lineas]'), err = s.querySelector('.fld-err');
  const tipoAct = () => form.querySelector('[name=tipo]:checked')?.value || tipo;
  const alic = {G: (r.perfil?.iva?.general ?? 16) / 100, R: (r.perfil?.iva?.reducida ?? 8) / 100, A: ((r.perfil?.iva?.general ?? 16) + (r.perfil?.iva?.adicional_lujo ?? 15)) / 100, E: 0};
  const leer = () => [...lista.querySelectorAll('.fc-linea')].map(x => ({descripcion: x.querySelector('[data-k=descripcion]').value.trim(), cantidad: fcLeerCant(x.querySelector('[data-k=cantidad]').value), precio: agenciaLeerMonto(x.querySelector('[data-k=precio]').value), impuesto: x.querySelector('[data-k=impuesto]').value, fila: x}));
  const total = () => {
    const ls = leer().filter(l => l.precio !== null && l.cantidad !== null), refMon = form.refmon?.value || 'VES', mon = refMon !== 'VES' ? refMon : form.moneda.value;
    const fu = fuentes.find(f => f.fuente === form.reffuente?.value), tasa = refMon !== 'VES' ? Number(fu?.vigente?.tasa || 0) : 0;
    // Cada precio pasa a Bs con la tasa y se redondea a céntimos, igual que en el servidor.
    const enBs = p => refMon !== 'VES' ? Math.round(Number(p) * tasa * 100) / 100 : Number(p);
    const base_ = ls.reduce((t, l) => t + Number(l.cantidad) * Number(l.precio), 0), iva = ls.reduce((t, l) => t + Number(l.cantidad) * Number(l.precio) * alic[l.impuesto], 0);
    const baseBs = ls.reduce((t, l) => t + Number(l.cantidad) * enBs(l.precio), 0), ivaBs = ls.reduce((t, l) => t + Number(l.cantidad) * enBs(l.precio) * alic[l.impuesto], 0);
    // 2.12.1 · Lo que se ve cuadra con lo que calcula el servidor: tasa completa, cada precio a Bs redondeado a céntimos, y el IVA sobre esos Bs.
    const sim = refMon === 'EUR' ? '€' : 'US$';
    s.querySelectorAll('[data-fc-plab]').forEach(x => { x.textContent = refMon !== 'VES' ? `Precio (${sim})` : 'Precio (Bs.)'; });
    lista.querySelectorAll('.fc-linea').forEach(x => { const eq = x.querySelector('[data-fc-eq]'), pr = agenciaLeerMonto(x.querySelector('[data-k=precio]').value), ca = fcLeerCant(x.querySelector('[data-k=cantidad]').value);
      if (eq) eq.textContent = refMon !== 'VES' && tasa && pr !== null ? `${NF.format(Number(ca ?? 1)).replace(/,00$/, '')} × ${fcMon(pr, refMon)} = ${fcMon(Number(ca ?? 1) * enBs(pr), 'VES')}` : ''; });
    const ttxt = s.querySelector('[data-fc-tasa-txt]');
    if (ttxt) ttxt.textContent = refMon === 'VES' ? 'Los precios se escriben en bolívares. La factura se emite en bolívares.' : (tasa ? `1 ${sim} = Bs. ${NF4.format(tasa)} · ${fu.nombre} del ${fcFecha(fu.vigente.fecha)}. Cada precio se pasa a bolívares con esta tasa; la factura se emite en bolívares.` : 'Esa tasa no está disponible hoy: escríbela en «Tasas del día» o elige otra.');
    if (refMon !== 'VES') {
      s.querySelector('[data-total]').textContent = tasa ? fcMon(baseBs + ivaBs, 'VES') : '—';
      s.querySelector('[data-desglose]').textContent = tasa ? `Base ${fcMon(baseBs, 'VES')} + IVA ${fcMon(ivaBs, 'VES')}. En ${sim}: ${fcMon(base_ + iva, refMon)} (base ${fcMon(base_, refMon)} + IVA ${fcMon(iva, refMon)}).` : 'Esa tasa no está disponible hoy: escríbela en «Tasas del día» o elige otra.';
    } else {
      s.querySelector('[data-total]').textContent = fcMon(base_ + iva, mon);
      s.querySelector('[data-desglose]').textContent = `Base ${fcMon(base_, mon)} · IVA ${fcMon(iva, mon)}${tipoAct() === 'FAC' && mon !== 'VES' ? ' · el equivalente en Bs se calcula al emitir, con la tasa BCV' : ''}`;
    }
    s.querySelector('[data-fc-req]').textContent = tipoAct() === 'FAC' ? 'Para la factura fiscal hacen falta el RIF o la cédula y el domicilio fiscal del cliente.' : 'En la factura simple basta el nombre del cliente.';
  };
  s.querySelector('[data-agregar]').onclick = () => { lista.insertAdjacentHTML('beforeend', fila()); lista.lastElementChild.querySelector('input').focus(); total(); };
  s.querySelector('[data-fc-prod]')?.addEventListener('change', e => {
    const p = prods.find(x => x.id === e.target.value); e.target.value = ''; if (!p) return;
    const vacia = [...lista.querySelectorAll('.fc-linea')].find(x => !x.querySelector('[data-k=descripcion]').value.trim());
    const html = fila({descripcion: p.nombre, precio: p.precio ?? p.monto ?? '', impuesto: tipoAct() === 'SIM' ? 'E' : (p.iva || 'G')});
    if (vacia) vacia.outerHTML = html; else lista.insertAdjacentHTML('beforeend', html); total();
  });
  lista.addEventListener('click', e => { const b = e.target.closest('[data-quitar]'); if (b && lista.children.length > 1) { b.closest('.fc-linea').remove(); total(); } });
  form.refmon?.addEventListener('change', () => { const m = form.refmon.value, box = s.querySelector('[data-fc-tasa]'); box.hidden = m === 'VES'; if (m !== 'VES') { form.reffuente.innerHTML = fOpc(m); const ok = [...form.reffuente.options].find(o => !o.disabled); if (ok) form.reffuente.value = ok.value; } });
  form.vencemodo.addEventListener('change', () => s.querySelectorAll('[data-vence]').forEach(x => { x.hidden = x.dataset.vence !== form.vencemodo.value; }));
  form.addEventListener('input', total); form.addEventListener('change', total); total();
  // Clientes con datos fiscales guardados: al elegir uno, se completan RIF y domicilio.
  let clientes = [], ct = 0;
  form.nombre.addEventListener('input', () => { clearTimeout(ct); ct = setTimeout(async () => {
    try { clientes = (await agoraApi('workspace/fiscal/clientes?q=' + encodeURIComponent(form.nombre.value.trim()))).items || []; } catch { clientes = []; }
    s.querySelector('#fc-clientes').innerHTML = clientes.map(c => `<option value="${esc(c.nombre)}">${esc(c.rif || '')}</option>`).join('');
    const c = clientes.find(x => x.nombre === form.nombre.value);
    if (c) { if (!form.rif.value) form.rif.value = c.rif || ''; if (!form.direccion.value) form.direccion.value = c.direccion || ''; if (!form.correo.value) form.correo.value = c.correo || ''; if (!form.telefono.value) form.telefono.value = c.telefono || ''; }
  }, 250); });
  let modo = 'borrador';
  form.querySelectorAll('[type=submit]').forEach(b => b.addEventListener('click', () => { modo = b.dataset.modo; }));
  form.onsubmit = async e => {
    e.preventDefault(); err.textContent = '';
    form.querySelectorAll('[aria-invalid]').forEach(x => x.removeAttribute('aria-invalid'));
    const marcar = (el, msg) => { el.setAttribute('aria-invalid', 'true'); el.focus(); err.textContent = msg; };
    const t = tipoAct(), ls = leer().filter(l => l.descripcion || l.precio);
    if (form.nombre.value.trim().length < 2) return marcar(form.nombre, 'Escribe el nombre o la razón social del cliente.');
    if (t === 'FAC' && !form.rif.value.trim()) return marcar(form.rif, 'La factura fiscal lleva el RIF o la cédula del cliente.');
    if (t === 'FAC' && form.direccion.value.trim().length < 3) return marcar(form.direccion, 'La factura fiscal lleva el domicilio fiscal del cliente.');
    if (!ls.length) return marcar(lista.querySelector('[data-k=descripcion]'), 'Agrega al menos un producto o servicio.');
    for (const l of ls) {
      if (!l.descripcion) return marcar(l.fila.querySelector('[data-k=descripcion]'), 'Escribe la descripción o quita la línea.');
      if (l.cantidad === null) return marcar(l.fila.querySelector('[data-k=cantidad]'), `La cantidad de «${l.descripcion}» no es válida.`);
      if (l.precio === null || !(Number(l.precio) > 0)) return marcar(l.fila.querySelector('[data-k=precio]'), `El precio de «${l.descripcion}» no es válido. Usa números con hasta dos decimales, por ejemplo 120,50.`);
    }
    const vm = form.vencemodo.value, refMon = form.refmon?.value || 'VES';
    if (vm === 'fecha' && !form.vence.value) return marcar(form.vence, 'Elige la fecha de vencimiento o quita el vencimiento.');
    if (vm === 'horas' && !/^\d{1,3}$/.test(form.vence_horas.value.trim())) return marcar(form.vence_horas, 'Escribe en cuántas horas vence (de 1 a 720).');
    if (refMon !== 'VES' && !fuentes.find(f => f.fuente === form.reffuente.value)?.vigente) return marcar(form.reffuente, 'Esa tasa no está disponible hoy: escríbela en «Tasas del día» o elige otra.');
    const body = {tipo: t, moneda: form.moneda.value, vence: vm === 'fecha' ? form.vence.value : null, vence_hora: vm === 'fecha' && form.vence_hora.value ? form.vence_hora.value : null, vence_horas: vm === 'horas' ? Number(form.vence_horas.value.trim()) : null,
      referencia: refMon !== 'VES' ? {moneda: refMon, fuente: form.reffuente.value} : null,
      condiciones: form.condiciones.value.trim(), notas: form.notas.value.trim(), pago_divisas: !!form.pago_divisas?.checked,
      venta: base.venta || null, cliente: {nombre: form.nombre.value.trim(), rif: form.rif.value.trim(), direccion: form.direccion.value.trim(), correo: form.correo.value.trim(), telefono: form.telefono.value.trim()},
      lineas: ls.map(l => ({descripcion: l.descripcion, cantidad: l.cantidad, precio: l.precio, impuesto: l.impuesto}))};
    const btn = form.querySelector(`[data-modo="${modo}"]`); busy(btn, true, modo === 'emitir' ? 'Emitiendo…' : 'Guardando…');
    try {
      let d = doc ? await agoraApi('workspace/facturas/doc?uid=' + encodeURIComponent(doc.uid), {method: 'PUT', body}) : await agoraApi('workspace/facturas', {method: 'POST', body});
      if (modo === 'emitir') {
        try { d = await agoraApi('workspace/facturas/emitir', {method: 'POST', body: {uid: d.uid}}); }
        catch (x) { await fcCargar(true); closeModal(); repaint(); toast('Quedó como borrador: ' + (x.message || 'no se pudo emitir.')); return; }
      }
      await fcCargar(true); if (typeof faCargar === 'function') FA.t = 0;
      closeModal(); repaint();
      toast(d.estado === 'EMITIDA' ? `${FC_TIPO[d.tipo]?.[0] || 'Documento'} N.° ${d.numero_texto} emitida.` : 'Borrador guardado.');
      if (d.estado === 'EMITIDA') fcVer(d.uid);
    } catch (x) { busy(btn, false); err.textContent = x.message || 'No se pudo guardar.'; }
  };
}

/* ---------- Libro de ventas (para el contador) ---------- */
const LV = {datos: null, mes: ''};
V.libroVentas = {
  need: async () => { await fcCargar().catch(() => null); try { LV.datos = await agoraApi('workspace/libro-ventas?periodo=' + encodeURIComponent(PERIODO)); LV.mes = PERIODO; } catch (x) { LV.datos = {error: x.message}; } },
  render() {
    const mes = mesNombre(PERIODO), d = LV.datos;
    const cabeza = head('Facturación', 'Libro de ventas', `Las facturas y notas fiscales de ${esc(mes)}, con sus bases, IVA e IGTF. Las facturas simples no entran.`, d?.csv ? `<button class="btn" type="button" data-lv-csv>${icon('download')}Descargar (CSV)</button>` : '');
    if (!d || d.error) return cabeza + `<section class="panel"><p class="empty"><b>No se pudo leer el libro</b>${esc(d?.error || 'Vuelve a intentarlo en un momento.')}</p></section>`;
    const L = d.libro || {}, filas = L.filas || [], T = L.totales || {};
    const bs = c => c ? NF.format(c / 100) : '—';
    // Columnas del libro (montos en Bs); las de alícuota reducida y lujo solo si se usaron en el mes.
    const usa = k => filas.some(f => f[k]);
    const cols = [['fecha', 'Fecha'], ['tipo', 'Tipo'], ['numero', 'N.°'], ['control', 'Control'], ['rif', 'RIF'], ['nombre', 'Cliente'], ['afectada', 'Afecta'], ['total_bs', 'Total Bs', 1], ['exento_bs', 'Exento', 1], ['base_g_bs', 'Base general', 1], ['iva_g_bs', 'IVA general', 1],
      ...(usa('base_r_bs') ? [['base_r_bs', 'Base reducida', 1], ['iva_r_bs', 'IVA reducido', 1]] : []), ...(usa('base_a_bs') ? [['base_a_bs', 'Base lujo', 1], ['iva_a_bs', 'IVA lujo', 1]] : []), ...(usa('igtf_bs') ? [['igtf_bs', 'IGTF', 1]] : [])];
    const tabla = filas.length ? `<div class="tw"><table data-xt-vivo><thead><tr>${cols.map(([, t, n]) => `<th${n ? ' class="n"' : ''}>${esc(t)}</th>`).join('')}</tr></thead><tbody>${filas.map(f => `<tr${f.estado === 'ANULADA' ? ' class="is-muted"' : ''}>${cols.map(([k, , n]) => `<td${n ? ' class="n"' : ''}>${esc(n ? bs(f[k]) : (k === 'control' && f[k] === 'PENDIENTE' ? 'Pendiente' : f[k] ?? ''))}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`
      : `<p class="empty"><b>Sin documentos fiscales en ${esc(mes)}</b>Cuando se emitan facturas fiscales, aparecen aquí.</p>`;
    const k = (t, v, dsc) => `<div class="ag-resumen"><span class="ag-resumen-ic" aria-hidden="true">${icon('receipt')}</span><span class="ag-resumen-t">${t}</span><strong class="ag-resumen-v">${v}</strong><span class="ag-resumen-d">${dsc}</span></div>`;
    const tots = filas.length ? k('Ventas del mes', 'Bs. ' + esc(bs(T.total_bs)), `${int(L.documentos)} documentos`) + k('Base imponible', 'Bs. ' + esc(bs((T.base_g_bs || 0) + (T.base_r_bs || 0) + (T.base_a_bs || 0))), 'general, reducida y lujo') + k('IVA débito fiscal', 'Bs. ' + esc(bs((T.iva_g_bs || 0) + (T.iva_r_bs || 0) + (T.iva_a_bs || 0))), 'del mes') + k('Exento', 'Bs. ' + esc(bs(T.exento_bs)), 'operaciones exentas') : '';
    return cabeza + (tots ? `<section class="ag-resumen-grid vg-kpis">${tots}</section>` : '') + `<section class="panel pf-sec">${secH('invoice', 'Libro de ventas de ' + esc(mes), `${int(filas.length)} ${filas.length === 1 ? 'renglón' : 'renglones'}`)}${tabla}</section>`;
  },
  mounted(root) {
    root.querySelector('[data-lv-csv]')?.addEventListener('click', () => {
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([LV.datos.csv], {type: 'text/csv;charset=utf-8'})); a.download = `libro-de-ventas-${PERIODO}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    });
  },
};

/* ---------- Datos fiscales (administración): emisor, imprenta, impuestos, números de control y verificación ---------- */
const DF = {rangos: null, verif: null};
V.datosFiscales = {
  need: async () => { await fcCargar(true); DF.rangos = (await agoraApi('workspace/fiscal/rangos').catch(() => ({rangos: []}))).rangos; },
  render() {
    const r = FC.res, p = r?.perfil || {}, ed = !!r?.puede?.configurar, dis = ed ? '' : 'disabled';
    const cabeza = head('Facturación', 'Datos fiscales', 'Los datos de la empresa que van en cada factura fiscal. Sin ellos, la subcuenta solo emite facturas simples.');
    if (!r) return cabeza + '<section class="panel"><p class="empty"><b>No se pudieron leer los datos fiscales</b>Vuelve a intentarlo.</p></section>';
    const v = (k, d = '') => esc(p[k] ?? d), imp = p.imprenta || {};
    const estado = p.completo ? `<p class="fc-aviso is-ok">${icon('check')}<span><b>Lista para facturar fiscalmente.</b>${p.emitidos ? ` ${int(p.emitidos)} documentos emitidos: cambiar estos datos solo afecta a los nuevos.` : ''}</span></p>`
      : `<p class="fc-aviso">${icon('info')}<span><b>Faltan datos para la factura fiscal:</b> ${esc((p.faltan || []).filter(x => x !== 'todo').join(', ') || 'todos')}.</span></p>`;
    const rangos = (DF.rangos || []);
    const libre = p.modo === 'FORMA_LIBRE';
    return cabeza + estado + `<form class="panel pf-sec form ag-cobros-form" data-df-form novalidate>${secH('shield', 'Empresa', ed ? 'Tal como aparecen en el RIF.' : 'Solo la administración los cambia.')}
      <div class="fc-cli"><label class="fld fc-cli-n">Razón social<input name="razon_social" maxlength="200" value="${v('razon_social')}" ${dis}></label><label class="fld">RIF<input name="rif" maxlength="20" value="${v('rif')}" placeholder="J-12345678-9" ${dis}></label>
      <label class="fld fc-cli-d">Domicilio fiscal<input name="domicilio" maxlength="400" value="${v('domicilio')}" ${dis}></label><label class="fld">Teléfono<input name="telefono" maxlength="40" value="${v('telefono')}" ${dis}></label><label class="fld">Correo<input name="correo" type="email" maxlength="190" value="${v('correo')}" ${dis}></label></div>
      <label class="fc-check"><input type="checkbox" name="contribuyente_especial" ${p.contribuyente_especial ? 'checked' : ''} ${dis}> Contribuyente especial</label>
      <fieldset class="bx"><legend>${icon('invoice')}Imprenta</legend>
        <div class="fc-tipo"><label><input type="radio" name="modo" value="IMPRENTA_DIGITAL" ${!libre ? 'checked' : ''} ${dis}><span><b>Imprenta digital</b><small>Asigna el número de control de cada factura (por ejemplo SERDIMPRE).</small></span></label><label><input type="radio" name="modo" value="FORMA_LIBRE" ${libre ? 'checked' : ''} ${dis}><span><b>Formas libres</b><small>Rangos de números de control entregados por la imprenta.</small></span></label></div>
        <div class="fc-fila3"><label class="fld">Nombre de la imprenta<input name="imp_nombre" maxlength="200" value="${esc(imp.nombre || '')}" placeholder="SERDIMPRE" ${dis}></label><label class="fld">RIF de la imprenta<input name="imp_rif" maxlength="20" value="${esc(imp.rif || '')}" ${dis}></label><label class="fld">Providencia<input name="imp_prov" maxlength="80" value="${esc(imp.providencia || '')}" ${dis}></label></div>
        <div class="fc-fila3"><label class="fld">Fecha de la providencia<input name="imp_fecha" type="date" value="${esc(imp.fecha || '')}" ${dis}></label><label class="fld">Serie (opcional)<input name="serie" maxlength="4" value="${v('serie')}" placeholder="A" ${dis}></label><span></span></div>
      </fieldset>
      <fieldset class="bx"><legend>${icon('coins')}Impuestos</legend>
        <div class="fc-fila3"><label class="fld">IVA general (%)<input name="iva_g" inputmode="decimal" value="${esc(NF.format(p.iva?.general ?? 16))}" ${dis}></label><label class="fld">IVA reducido (%)<input name="iva_r" inputmode="decimal" value="${esc(NF.format(p.iva?.reducida ?? 8))}" ${dis}></label><label class="fld">Adicional de lujo (%)<input name="iva_a" inputmode="decimal" value="${esc(NF.format(p.iva?.adicional_lujo ?? 15))}" ${dis}></label></div>
        <label class="fc-check"><input type="checkbox" name="igtf_on" ${p.igtf?.activo ? 'checked' : ''} ${dis}> Cobrar IGTF a los pagos en divisas (<input name="igtf" class="fc-mini" inputmode="decimal" value="${esc(NF.format(p.igtf?.alicuota ?? 3))}" ${dis}> %)</label>
      </fieldset>
      <label class="fld">Leyendas al pie de la factura (una por línea)<textarea name="leyendas" rows="2" maxlength="600" ${dis}>${v('leyendas')}</textarea></label>
      ${r.divisasDisponibles ? `<fieldset class="bx"><legend>${icon('rate')}Monedas en que factura</legend><div class="fc-check">${[['VES', 'Bolívares'], ['USD', 'Dólares'], ['EUR', 'Euros']].map(([k, t]) => `<label class="fc-check"><input type="checkbox" name="mon_${k}" ${(r.monedas || []).includes(k) ? 'checked' : ''} ${k === 'VES' || !ed ? 'disabled' : ''}> ${t}</label>`).join('')}</div><p class="fc-ayuda">En dólares o euros, cada factura lleva su equivalente en bolívares a la tasa BCV del día.</p></fieldset>` : `<p class="fc-ayuda">Las facturas se emiten en bolívares.</p>`}
      <p class="fld-err" role="alert"></p>${ed ? '<div class="form-ft"><button class="btn btn-cta" type="submit">Guardar datos fiscales</button></div>' : ''}</form>`
      + (libre ? `<section class="panel pf-sec">${secH('receipt', 'Números de control', 'Los rangos de formas libres que entregó la imprenta. Cada factura toma el siguiente.', ed ? `<button class="btn" type="button" data-df-rango>${icon('plus')}Registrar rango</button>` : '')}
        ${rangos.length ? `<div class="tw"><table data-xt-vivo><thead><tr><th>Rango</th><th>Imprenta</th><th class="n">Disponibles</th><th>Estado</th><th></th></tr></thead><tbody>${rangos.map(x => `<tr><td>${esc(x.prefijo)}-${esc(String(x.desde).padStart(8, '0'))} a ${esc(String(x.hasta).padStart(8, '0'))}</td><td>${esc(x.imprenta)}</td><td class="n">${int(x.disponibles)}</td><td>${esc(x.estado === 'ACTIVO' ? 'Activo' : x.estado === 'AGOTADO' ? 'Agotado' : 'Anulado')}</td><td>${ed && x.estado === 'ACTIVO' ? `<button class="btn btn-sm" type="button" data-df-anular="${x.id}">Anular</button>` : ''}</td></tr>`).join('')}</tbody></table></div>` : '<p class="empty"><b>Sin rangos registrados</b>Registra el rango que te entregó la imprenta antes de emitir.</p>'}</section>` : '')
      + (ed ? `<section class="panel pf-sec">${secH('shield', 'Verificación', 'Comprueba que ningún documento emitido se haya alterado y que la numeración no tenga saltos.', `<button class="btn" type="button" data-df-verif>${icon('shield')}Verificar ahora</button>`)}<div data-df-verif-r>${DF.verif ? (DF.verif.integro ? `<p class="fc-aviso is-ok">${icon('check')}<span>${int(DF.verif.documentos)} documentos revisados: todo en orden.${(DF.verif.avisos || []).length ? ` ${DF.verif.avisos.map(x => `${esc(x.documento)}: ${esc(x.aviso)}`).join('. ')}.` : ''}</span></p>` : `<p class="fc-aviso is-warn">${icon('warn')}<span>${DF.verif.problemas.map(x => `${esc(x.documento)}: ${esc(x.problema)}`).join(' · ')}</span></p>`) : ''}</div>${r.proteccion && !r.proteccion.ok ? `<p class="fc-ayuda">La protección de la base de datos no está activa. <button class="link-btn" type="button" data-df-proteger>Intentar activarla</button></p>` : ''}</section>` : '');
  },
  mounted(root) {
    const f = root.querySelector('[data-df-form]');
    if (f && FC.res?.puede?.configurar) f.onsubmit = async e => {
      e.preventDefault(); const err = f.querySelector('.fld-err'); err.textContent = ''; const b = f.querySelector('[type=submit]');
      const num = x => String(x || '').trim().replace(/\./g, '').replace(',', '.');
      const body = {razon_social: f.razon_social.value.trim(), rif: f.rif.value.trim().toUpperCase(), domicilio: f.domicilio.value.trim(), telefono: f.telefono.value.trim(), correo: f.correo.value.trim(),
        contribuyente_especial: f.contribuyente_especial.checked, modo: f.modo.value, serie: f.serie.value.trim(),
        imprenta: {nombre: f.imp_nombre.value.trim(), rif: f.imp_rif.value.trim().toUpperCase(), providencia: f.imp_prov.value.trim(), fecha: f.imp_fecha.value || ''},
        iva: {general: num(f.iva_g.value), reducida: num(f.iva_r.value), adicional_lujo: num(f.iva_a.value)}, igtf: {activo: f.igtf_on.checked, alicuota: num(f.igtf.value)}, leyendas: f.leyendas.value};
      busy(b, true, 'Guardando…');
      try {
        await agoraApi('workspace/fiscal/perfil', {method: 'PUT', body});
        if (FC.res?.divisasDisponibles) await agoraApi('workspace/fiscal/monedas', {method: 'PUT', body: {monedas: ['VES', 'USD', 'EUR'].filter(k => k === 'VES' || f['mon_' + k]?.checked)}});
        await fcCargar(true); repaint(); toast('Datos fiscales guardados.');
      }
      catch (x) { busy(b, false); err.textContent = x.message || 'No se pudieron guardar.'; }
    };
    root.querySelector('[data-df-rango]')?.addEventListener('click', () => {
      const s = openModal(modalHead('Registrar rango de números de control', 'Tal como lo entregó la imprenta autorizada.') + `<form class="form" novalidate><div class="fc-fila3"><label class="fld">Prefijo<input name="prefijo" value="00" maxlength="2" inputmode="numeric"></label><label class="fld">Desde<input name="desde" inputmode="numeric"></label><label class="fld">Hasta<input name="hasta" inputmode="numeric"></label></div>
        <div class="fc-fila3"><label class="fld">Imprenta<input name="imprenta" value="${esc(FC.res?.perfil?.imprenta?.nombre || '')}"></label><label class="fld">RIF de la imprenta<input name="rif_imprenta" value="${esc(FC.res?.perfil?.imprenta?.rif || '')}"></label><label class="fld">Providencia<input name="providencia" value="${esc(FC.res?.perfil?.imprenta?.providencia || '')}"></label></div>
        <label class="fld">Fecha de entrega<input name="fecha" type="date"></label><p class="fld-err" role="alert"></p><div class="form-ft"><button type="button" class="btn" data-close>Cancelar</button><button class="btn btn-cta" type="submit">Registrar</button></div></form>`, {wide: true});
      const g = s.querySelector('form');
      g.onsubmit = async e => { e.preventDefault(); const b = g.querySelector('[type=submit]'); busy(b, true, 'Registrando…');
        try { DF.rangos = (await agoraApi('workspace/fiscal/rangos', {method: 'POST', body: {prefijo: g.prefijo.value.trim(), desde: Number(g.desde.value), hasta: Number(g.hasta.value), imprenta: g.imprenta.value.trim(), rif_imprenta: g.rif_imprenta.value.trim().toUpperCase(), providencia: g.providencia.value.trim(), fecha: g.fecha.value}})).rangos; closeModal(); repaint(); toast('Rango registrado.'); }
        catch (x) { busy(b, false); g.querySelector('.fld-err').textContent = x.message; } };
    });
    root.querySelectorAll('[data-df-anular]').forEach(b => b.onclick = async () => { if (!confirm('¿Anular los números de control sin usar de este rango?')) return; try { DF.rangos = (await agoraApi('workspace/fiscal/rangos/anular', {method: 'POST', body: {id: Number(b.dataset.dfAnular)}})).rangos; repaint(); toast('Rango anulado.'); } catch (x) { toast(x.message); } });
    root.querySelector('[data-df-verif]')?.addEventListener('click', async e => { busy(e.currentTarget, true, 'Verificando…'); try { DF.verif = await agoraApi('workspace/fiscal/verificar'); } catch (x) { toast(x.message); } repaint(); });
    root.querySelector('[data-df-proteger]')?.addEventListener('click', async () => { try { const r = await agoraApi('workspace/fiscal/proteccion', {method: 'POST', body: {}}); await fcCargar(true); repaint(); toast(r.mensaje); } catch (x) { toast(x.message); } });
  },
};

/* ---------- Tasas del día (BCV) ---------- */
const TB_TASA = {datos: null};
V.tasasBcv = {
  need: async () => { await fcCargar().catch(() => null); TB_TASA.datos = await agoraApi('workspace/fiscal/tasas').catch(x => ({error: x.message})); },
  render() {
    const d = TB_TASA.datos, pu = FC.res?.puede || {};
    const cabeza = head('Facturación', 'Tasas del día', 'BCV dólar, BCV euro y USDT de Binance. Las facturas se emiten en bolívares: al facturar puedes escribir los precios en dólares o euros y elegir con qué tasa se pasan a Bs. Llegan solas cada hora; si alguna no llega, escríbela aquí.', pu.configurar ? `<button class="btn" type="button" data-tb-act>${icon('refresh')}Traer tasas</button>` : '');
    if (!d || d.error) return cabeza + `<section class="panel"><p class="empty"><b>No se pudieron leer las tasas</b>${esc(d?.error || '')}</p></section>`;
    // 2.12.0 · Tres tasas: BCV dólar (la de la factura fiscal), BCV euro y USDT de Binance. Cada una llega sola o se escribe a mano.
    const fuentes = d.fuentes || [{fuente: 'BCV', moneda: 'USD', nombre: 'BCV dólar', vigente: d.vigente}];
    const tarj = `<section class="ag-resumen-grid vg-kpis">${fuentes.map(f => { const v = f.vigente; return `<div class="ag-resumen ${v ? 'is-ok' : 'is-warn'}"><span class="ag-resumen-ic" aria-hidden="true">${icon('rate')}</span><span class="ag-resumen-t">${esc(f.nombre)}</span><strong class="ag-resumen-v">${v ? 'Bs. ' + esc(NF.format(v.tasa)) : '—'}</strong><span class="ag-resumen-d">${v ? `por ${f.moneda === 'EUR' ? '€' : 'US$'} 1 · del ${esc(fcFecha(v.fecha))}${v.origen === 'a mano' ? ' · a mano' : ''}` : 'Sin tasa de los últimos 5 días'}</span></div>`; }).join('')}</section>`;
    const form = puedeMod('tasasBcv', 'editar') ? `<form class="panel pf-sec form" data-tb-form novalidate>${secH('edit', 'Escribir una tasa', 'Solo si la automática no llegó. Usa la publicada por el BCV, o el precio de USDT que toma tu empresa.')}<div class="fc-fila3"><label class="fld">Tasa<select name="fuente">${fuentes.map(f => `<option value="${f.fuente}">${esc(f.nombre)}</option>`).join('')}</select></label><label class="fld">Fecha<input name="fecha" type="date" value="${esc(d.hoy)}" max="${esc(d.hoy)}"></label><label class="fld">Bs. por unidad<input name="tasa" inputmode="decimal" placeholder="245,6789"></label></div><p class="fld-err" role="alert"></p><div class="form-ft"><button type="submit" class="btn btn-cta">${icon('check')}Guardar tasa</button></div></form>` : '';
    const hist = (d.historial || []).length ? `<div class="tw"><table data-xt-vivo><thead><tr><th>Fecha</th><th class="n">BCV · Bs. por US$ 1</th><th>Origen</th></tr></thead><tbody>${d.historial.map(x => `<tr><td>${esc(fcFecha(x.fecha))}</td><td class="n">${esc(NF.format(x.tasa))}</td><td>${esc(x.origen)}</td></tr>`).join('')}</tbody></table></div>` : '<p class="empty"><b>Sin tasas en los últimos 30 días</b>Escríbela arriba o pulsa «Traer tasas».</p>';
    return cabeza + tarj + form + `<section class="panel pf-sec">${secH('history', 'Últimos 30 días')}${hist}</section>`;
  },
  mounted(root) {
    const f = root.querySelector('[data-tb-form]');
    if (f) f.onsubmit = async e => { e.preventDefault(); const b = f.querySelector('[type=submit]'); busy(b, true, 'Guardando…');
      try { TB_TASA.datos = await agoraApi('workspace/fiscal/tasas', {method: 'POST', body: {fuente: f.fuente?.value || 'BCV', fecha: f.fecha.value, tasa: f.tasa.value.trim()}}); FC.t = 0; repaint(); toast('Tasa guardada.'); }
      catch (x) { busy(b, false); f.querySelector('.fld-err').textContent = x.message; } };
    root.querySelector('[data-tb-act]')?.addEventListener('click', async e => { busy(e.currentTarget, true, 'Consultando…'); try { const r = await agoraApi('workspace/fiscal/tasas/actualizar', {method: 'POST', body: {}}); TB_TASA.datos = r; FC.t = 0; { const fall = Object.entries(r.resultado || {}).filter(([, x]) => !x.ok).map(([k]) => ({BCV: 'BCV dólar', BCV_EUR: 'BCV euro', USDT: 'USDT Binance'})[k] || k); toast(!fall.length ? 'Tasas actualizadas.' : `No llegó: ${fall.join(', ')}. Puedes escribirla a mano.`); } } catch (x) { toast(x.message); } repaint(); });
  },
};

IC.x = '<path d="M6 6l12 12M18 6L6 18"/>';
const fcOk = () => (!!ME || agoraReady()) && puede('facturas.ver');
MODS.facturas = {g: 'facturacion', view: 'facturas', name: 'Facturas', icon: 'invoice', path: '/facturas', c: 'var(--mod-oro)', periodo: true,
  desc: 'Facturas fiscales y simples, notas de crédito y débito.', ok: fcOk};
MODS.libroVentas = {g: 'facturacion', view: 'libroVentas', name: 'Libro de ventas', icon: 'receipt', path: '/libro-ventas', c: 'var(--mod-oro)', periodo: true,
  desc: 'El libro del mes para el contador.', ok: () => fcOk() && puede('libro.ventas')};
MODS.datosFiscales = {g: 'facturacion', view: 'datosFiscales', name: 'Datos fiscales', icon: 'shield', path: '/datos-fiscales', c: 'var(--mod-oro)',
  desc: 'Empresa, imprenta, impuestos y números de control.', ok: () => fcOk() && puede('fiscal.configurar')};
MODS.tasasBcv = {g: 'facturacion', view: 'tasasBcv', name: 'Tasas del día', icon: 'rate', path: '/tasas', c: 'var(--mod-oro)',
  desc: 'La tasa BCV para el equivalente en bolívares.', ok: fcOk};
/* ---------- 2.9.1 · Catálogo → Estudiantes ----------
   Cada venta registrada es un estudiante en un programa (también las cargadas por Excel). Su estado (Activo, En pausa,
   Retirado, Culminado) lo cambia la persona a mano: no depende de los cobros. Arriba, el desglose de lo filtrado
   (ventas activas y lo que suman, recurrencia mensual de los activos); abajo, los totales generales sin filtros.
   Filtros siempre visibles: cédula y vendedor (y estado). «Descargar Excel» baja solo lo filtrado. */
const ALUMNO = {activo: ['Activo', 'sc-ok', 'Activos'], pausa: ['En pausa', 'sc-warn', 'En pausa'], retirado: ['Retirado', 'sc-bad', 'Retirados'], culminado: ['Culminado', 'sc-info', 'Culminados']};
const EST = {f: {doc: '', vend: '', estado: ''}, qt: 0};
const estDe = v => ALUMNO[v.alumno] ? v.alumno : 'activo';
/** Lo que el estudiante paga al mes: la mensualidad (recurrente) o la cuota (pago único en cuotas). Pago único de una vez o venta única: 0. */
const estMensual = v => { const n = Number(v.monto) || 0, q = Number(v.cuotas) || 0, f = FREC_MES[v.frecuencia] || 1;
  if (v.cobro === 'recurrente') return n * f; if (v.cobro === 'unico' && q > 1) return n / q * f; return 0; };
const estValor = v => v.sinFin ? Number(v.monto) || 0 : Number(v.total ?? v.monto) || 0;
const estDoc = x => String(x || '').toLowerCase().replace(/[^0-9a-z]/g, '');
const estVend = v => String(v.vendedor || '').trim() || 'Sin vendedor';
const estBase = () => { const f = EST.f, d = estDoc(f.doc); return (FA.datos?.items || []).filter(v => (!d || estDoc(v.cliente?.documento).includes(d)) && (!f.vend || estVend(v) === f.vend)); };
const estFiltradas = () => estBase().filter(v => !EST.f.estado || estDe(v) === EST.f.estado);
const estPor = (l, fn) => vgPorMoneda(vgSuma(l, fn));
function estHtml() {
  const todas = FA.datos?.items || [];
  if (!FA.datos) return '<section class="panel est-sec"><p class="empty"><b>No se pudieron leer los estudiantes</b>Vuelve a intentarlo en un momento.</p></section>';
  const f = EST.f, base = estBase(), l = estFiltradas(), puedeEd = !!FA.datos.canEdit;
  const act = base.filter(v => estDe(v) === 'activo'), conRec = act.filter(v => estMensual(v) > 0);
  const recs = [...new Set(conRec.map(v => Math.round(estMensual(v) * 100)))];
  const recDet = !conRec.length ? 'Ningún activo con mensualidad' : recs.length === 1 ? `${int(conRec.length)} ${conRec.length === 1 ? 'activo' : 'activos'} × ${esc(vgMonto(recs[0] / 100, conRec[0].moneda))}` : `${int(conRec.length)} activos con mensualidad · promedio ${esc(vgMonto(conRec.reduce((t, v) => t + estMensual(v), 0) / conRec.length, conRec[0].moneda))}`;
  const pau = base.filter(v => estDe(v) === 'pausa'), ret = base.filter(v => estDe(v) === 'retirado'), cul = base.filter(v => estDe(v) === 'culminado');
  const card = (cls, ic, t, v, d) => `<div class="ag-resumen ${cls}"><span class="ag-resumen-ic" aria-hidden="true">${icon(ic)}</span><span class="ag-resumen-t">${t}</span><strong class="ag-resumen-v">${v}</strong><span class="ag-resumen-d">${d}</span></div>`;
  const quien = f.vend || f.doc ? ` de ${esc(f.vend || 'la cédula ' + f.doc)}` : '';
  const kpis = `<section class="ag-resumen-grid vg-kpis est-kpis" aria-label="Desglose de estudiantes">
    ${card('is-ok', 'users', 'Ventas activas' + quien, int(act.length), `Suman ${esc(estPor(act, estValor))}`)}
    ${card('', 'sync', 'Recurrencia mensual', `${esc(estPor(act, estMensual))}<small>/mes</small>`, recDet)}
    ${card(pau.length ? 'is-warn' : '', 'clock', 'En pausa', int(pau.length), pau.length ? `${esc(estPor(pau, estMensual))}/mes detenidos` : 'Nadie en pausa')}
    ${card('', 'check', 'Retirados y culminados', int(ret.length + cul.length), `${int(ret.length)} ${ret.length === 1 ? 'retirado' : 'retirados'} · ${int(cul.length)} ${cul.length === 1 ? 'culminado' : 'culminados'}`)}
  </section>`;
  const vends = [...new Set(todas.map(estVend))].sort((a, b) => a.localeCompare(b));
  const chip = (k, t, n) => `<button type="button" class="agency-chip-btn ${f.estado === k ? 'is-active' : ''}" data-est-f="${k}" aria-pressed="${f.estado === k}">${t} · ${int(n)}</button>`;
  const hay = f.doc || f.vend || f.estado;
  const filtros = `<section class="panel est-filtros" aria-label="Filtros de estudiantes">
    <label class="fld"><span class="fld-l">N.º de cédula</span><span class="search-in">${icon('search')}<input type="search" inputmode="numeric" data-est-doc value="${esc(f.doc)}" placeholder="Ej.: 12345678" autocomplete="off"></span></label>
    <label class="fld"><span class="fld-l">Vendedor</span><select data-est-vend><option value="">Todos los vendedores</option>${vends.map(x => `<option value="${esc(x)}" ${x === f.vend ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select></label>
    <div class="est-f-acts">${hay ? `<button type="button" class="btn" data-est-limpiar>Quitar filtros</button>` : ''}<span class="est-n">${int(l.length)} ${l.length === 1 ? 'estudiante' : 'estudiantes'} con estos filtros</span></div>
    <div class="agency-chips est-chips" role="group" aria-label="Estado del estudiante">${chip('', 'Todos', base.length)}${Object.entries(ALUMNO).map(([k, x]) => chip(k, x[2], base.filter(v => estDe(v) === k).length)).join('')}</div>
  </section>`;
  const estadoBtn = v => { const e = estDe(v); return puedeEd ? `<button type="button" class="sc ${ALUMNO[e][1]} est-b" data-est-alumno="${esc(v.id)}" aria-haspopup="true" aria-expanded="false" title="Cambiar estado">${ALUMNO[e][0]}${icon('chev')}</button>` : `<span class="sc ${ALUMNO[e][1]}">${ALUMNO[e][0]}</span>`; };
  const filas = [...l].sort((a, b) => String(b.fecha).localeCompare(String(a.fecha))).map(v => `<tr><td class="wrap"><span class="who-cell"><b>${esc(v.cliente?.nombre || '—')}</b><small>C.I. ${esc(v.cliente?.documento || '—')}</small></span></td><td class="wrap"><span class="who-cell"><b>${esc(v.producto || '—')}</b><small>vende ${esc(estVend(v))} · desde ${esc(vgFecha(v.fecha))}</small></span></td><td class="n">${esc(vgMonto(estValor(v), v.moneda))}</td><td class="n">${estMensual(v) ? esc(vgMonto(estMensual(v), v.moneda)) : '<span class="muted">—</span>'}</td><td>${estadoBtn(v)}</td></tr>`).join('');
  const actL = l.filter(v => estDe(v) === 'activo');
  const tabla = l.length ? `<div class="tw"><table class="est-t" data-xt-excel="est" data-xt-vivo data-mejorar><thead><tr><th>Estudiante</th><th>Programa</th><th class="n">Valor</th><th class="n">Mensualidad</th><th>Estado</th></tr></thead><tbody>${filas}</tbody>
    <tfoot><tr><td colspan="2"><b>Total de la vista</b> · ${int(l.length)} ${l.length === 1 ? 'estudiante' : 'estudiantes'} (${int(actL.length)} ${actL.length === 1 ? 'activo' : 'activos'})</td><td class="n"><b>${esc(estPor(l, estValor))}</b></td><td class="n"><b>${esc(estPor(actL, estMensual))}</b><small>de activos</small></td><td></td></tr></tfoot></table></div>`
    : `<p class="empty"><b>${todas.length ? 'Ningún estudiante coincide con los filtros' : 'Todavía no hay estudiantes'}</b>${todas.length ? 'Revisa la cédula o el vendedor, o quita los filtros.' : 'Cada venta registrada (o cargada por Excel en Migración de datos) aparece aquí como un estudiante.'}</p>`;
  const prog = new Map(); base.forEach(v => { const k = v.producto || 'Sin programa'; const p = prog.get(k) || {n: 0, act: 0, rec: {}, mon: v.moneda || 'USD'}; p.n++; if (estDe(v) === 'activo') { p.act++; const m = v.moneda || 'USD'; p.rec[m] = (p.rec[m] || 0) + estMensual(v); } prog.set(k, p); });
  const lado = `<section class="panel pf-sec vg-prox est-lado">${secH('receipt', 'Por programa', 'Activos y su recurrencia al mes, con los filtros puestos.')}
    ${prog.size ? `<ul class="vg-prox-l">${[...prog.entries()].sort((a, b) => b[1].act - a[1].act || b[1].n - a[1].n).map(([k, p]) => `<li><span class="vg-prox-f"><b>${int(p.act)}</b><small>activos</small></span><span class="vg-prox-t"><b>${esc(k)}</b><small>${int(p.n)} en total</small></span><strong>${esc(vgPorMoneda(p.rec))}</strong></li>`).join('')}</ul>` : '<p class="empty"><b>Sin programas</b>No hay estudiantes con estos filtros.</p>'}</section>`;
  const aT = todas.filter(v => estDe(v) === 'activo');
  const tot = (t, v) => `<div><dt>${t}</dt><dd>${v}</dd></div>`;
  const generales = `<section class="panel pf-sec est-tot">${secH('pie', 'Totales generales', 'Todos los estudiantes, sin filtros.')}
    <dl class="est-tot-g">${tot('Estudiantes', int(todas.length))}${Object.entries(ALUMNO).map(([k, x]) => tot(x[2], int(todas.filter(v => estDe(v) === k).length))).join('')}${tot('Valor de todas las ventas', esc(estPor(todas, estValor)))}${tot('Valor de las ventas activas', esc(estPor(aT, estValor)))}${tot('Recurrencia mensual de activos', esc(estPor(aT, estMensual)) + '/mes')}</dl></section>`;
  return `<div class="est-v" data-filtros-propios>${kpis}${filtros}<div class="vg-cols est-cols"><section class="panel pf-sec vg-tabla est-tabla">${secH('users', 'Estudiantes', `${int(l.length)} ${l.length === 1 ? 'estudiante' : 'estudiantes'} en la vista${puedeEd ? ' · toca el estado para cambiarlo' : ''}`)}${tabla}</section>${lado}</div>${generales}</div>`;
}
function estExcel() {
  const l = [...estFiltradas()].sort((a, b) => String(b.fecha).localeCompare(String(a.fecha)));
  if (!l.length) { toast('No hay estudiantes con estos filtros.'); return; }
  const r2 = n => Math.round(n * 100) / 100;
  const columnas = [['doc', 'Cédula'], ['nombre', 'Estudiante'], ['programa', 'Programa'], ['vendedor', 'Vendedor'], ['fecha', 'Desde'], ['valor', 'Valor'], ['mensual', 'Mensualidad'], ['moneda', 'Moneda'], ['estado', 'Estado'], ['correo', 'Correo'], ['telefono', 'Teléfono']].map(([clave, titulo]) => ({clave, titulo}));
  const filas = l.map(v => ({doc: v.cliente?.documento || '', nombre: v.cliente?.nombre || '', programa: v.producto || '', vendedor: estVend(v), fecha: v.fecha || '', valor: r2(estValor(v)), mensual: r2(estMensual(v)), moneda: v.moneda || 'USD', estado: ALUMNO[estDe(v)][0], correo: v.cliente?.correo || '', telefono: v.cliente?.telefono || ''}));
  const act = l.filter(v => estDe(v) === 'activo');
  filas.push({}, {doc: 'Total', nombre: `${l.length} estudiantes`, valor: r2(l.reduce((t, v) => t + estValor(v), 0))}, {doc: 'Activos', nombre: `${act.length} estudiantes`, valor: r2(act.reduce((t, v) => t + estValor(v), 0)), mensual: r2(act.reduce((t, v) => t + estMensual(v), 0))});
  const f = EST.f, sufijo = [f.vend, f.doc && 'ci-' + f.doc, f.estado && ALUMNO[f.estado][2]].filter(Boolean).join('-');
  const n = AgoraExcel.descargar(('estudiantes' + (sufijo ? '-' + sufijo : '') + '-' + vgHoy()).toLowerCase().replace(/\s+/g, '-'), [{nombre: 'Estudiantes', columnas, filas}]);
  toast(`Descargaste ${int(l.length)} ${l.length === 1 ? 'estudiante' : 'estudiantes'} en ${n}`);
  try { agoraApi('workspace/auditoria', {method: 'POST', body: {accion: 'descargo.excel', detalle: `Estudiantes · ${l.length} filas${sufijo ? ' · ' + sufijo : ''}`}}).catch(() => {}); } catch { /* sin registro */ }
}
/* «Excel» de arriba y el de la tabla de Estudiantes bajan lo filtrado, con columnas separadas y totales. */
window.AgoraXtExcel = Object.assign(window.AgoraXtExcel || {}, {est: estExcel});
function estMontar(root) {
  const v = root?.querySelector('.est-v'); if (!v) return;
  const foco = sel => { const n = $(sel); if (n) { n.focus(); n.setSelectionRange?.(n.value.length, n.value.length); } };
  const di = v.querySelector('[data-est-doc]');
  if (di) di.oninput = () => { EST.f.doc = di.value; clearTimeout(EST.qt); EST.qt = setTimeout(() => { repaint(); foco('[data-est-doc]'); }, 250); };
  v.querySelector('[data-est-vend]')?.addEventListener('change', e => { EST.f.vend = e.target.value; repaint(); });
  v.querySelectorAll('[data-est-f]').forEach(b => b.onclick = () => { EST.f.estado = b.dataset.estF; repaint(); });
  v.querySelector('[data-est-limpiar]')?.addEventListener('click', () => { EST.f = {doc: '', vend: '', estado: ''}; repaint(); });
  v.querySelectorAll('[data-est-alumno]').forEach(b => b.onclick = () => {
    const venta = (FA.datos?.items || []).find(x => x.id === b.dataset.estAlumno); if (!venta) return;
    const p = openPop(b, `<p class="xt-pop-h">Estado de ${esc(venta.cliente?.nombre || 'el estudiante')}</p>${Object.entries(ALUMNO).map(([k, x]) => `<button type="button" class="mg-op ${estDe(venta) === k ? 'is-on' : ''}" data-op="${k}"><span class="sc ${x[1]}">${x[0]}</span></button>`).join('')}`, 'xt-pop mg-hpop est-pop', {align: 'right'});
    if (!p) return;
    p.onclick = async e => {
      const k = e.target.closest('[data-op]')?.dataset.op; if (!k) return; closePop();
      if (k === estDe(venta)) return;
      busy(b, true, '…');
      try { await agoraApi('workspace/ventas/alumno', {method: 'POST', body: {ventaId: venta.id, estado: k}}); venta.alumno = k; if (typeof vgInvalidar === 'function') vgInvalidar(); repaint(); toast(`${venta.cliente?.nombre || 'Estudiante'}: ${ALUMNO[k][0].toLowerCase()}.`); }
      catch (x) { busy(b, false); toast(x.message); }
    };
  });
}
/** Pone Estudiantes debajo del encabezado del Catálogo (y le da encabezado al Catálogo sin reporte). */
/* 2.9.2 · Decisión del usuario: cada venta es un estudiante solo si la subcuenta es de academia o educación (su rubro). */
const esEducativa = () => /educaci|academ|escuela|colegio|instituto|universidad|formaci|capacitaci|liceo/i.test(String(ESPACIO?.rubro || ''));
function estInsertar(html) {
  const t = document.createElement('template'); t.innerHTML = html;
  let h = t.content.querySelector('.mod-h');
  if (!h) { const ref = t.content.querySelector('.prod-tabs'); const w = document.createElement('template'); w.innerHTML = head('Ventas', 'Catálogo', esEducativa() ? 'Tus programas, sus estudiantes y la recurrencia de los activos.' : 'Tus productos y servicios, con lo vendido en cada uno.'); h = w.content.firstElementChild; if (ref) ref.after(h); else t.content.prepend(h); }
  if (esEducativa()) { const w = document.createElement('template'); w.innerHTML = estHtml(); h.after(...w.content.childNodes); }
  return t.innerHTML;
}
if (typeof V === 'object' && V.tc_catalogo) {
  const base = V.tc_catalogo;
  V.tc_catalogo = {...base,
    need: () => Promise.allSettled([base.need ? base.need() : null, faCargar()]).then(r => { if (r[0].status === 'rejected') throw r[0].reason; }),
    render() { const html = base.render.call(base); return /data-placeholder/.test(html) || (typeof TB !== 'undefined' && TB.estado === 'error') ? html : estInsertar(html); },
    mounted(root) { base.mounted?.(root); estMontar(root); },
  };
}
/* ---------- 3. Ventas → pestaña "Ventas registradas" ---------- */
function vgDetalle(id) {
  const v = VG.datos?.items?.find(x => x.id === id); if (!v) return;
  const puede = VG.datos.canEdit;
  const s = openModal(modalHead(esc(v.cliente?.nombre || 'Venta'), `${esc(v.producto || 'Sin producto')} · ${esc(VG_COBRO[v.cobro]?.[0] || v.cobro)} · vendida el ${esc(vgFecha(v.fecha))}`) + `<div class="vg-det">
    <div class="vg-det-datos">${kv([['Monto', esc(vgMonto(v.monto, v.moneda)) + (v.cobro === 'recurrente' ? ` / ${esc(VG_FREC_CADA[v.frecuencia] || 'mes')}` : '')], ['Total', v.sinFin ? 'Sin fecha de fin' : esc(vgMonto(v.total, v.moneda))], ['Documento', esc(v.cliente?.documento || '—')], ['Correo', esc(v.cliente?.correo || '—')], ['Teléfono', esc(v.cliente?.telefono || '—')], ['Vendedor', esc(v.vendedor || '—')], ['Día de cobro', v.diaCobro ? esc(v.diaCobro) : '—'], ...(v.customFields || []).map(x => [esc(x.nombre), esc(x.valor || '—')]), ...vgFormatoFilas(v), ['Notas', esc(v.notas || '—')]])}</div>
    <div class="vg-det-plan"><p class="vg-r-l">Plan de cobros</p><div class="tw"><table><thead><tr><th>N.º</th><th>Fecha</th><th class="n">Monto</th><th>Estado</th></tr></thead><tbody>${(v.plan || []).map(c => { const venc = c.estado !== 'pagado' && c.fecha < vgHoy(); return `<tr><td>${c.n}</td><td>${esc(vgFecha(c.fecha))}</td><td class="n">${esc(vgMonto(c.monto, v.moneda))}</td><td>${puede ? `<button type="button" class="sc ${c.estado === 'pagado' ? 'sc-ok' : venc ? 'sc-warn' : 'sc-gray'} vg-cobro-b" data-cobro="${c.n}" data-pagado="${c.estado === 'pagado' ? 0 : 1}" title="${c.estado === 'pagado' ? 'Marcar como pendiente' : 'Marcar como pagado'}">${c.estado === 'pagado' ? 'Pagado' : venc ? 'Vencido' : 'Pendiente'}</button>` : `<span class="sc ${c.estado === 'pagado' ? 'sc-ok' : 'sc-gray'}">${c.estado === 'pagado' ? 'Pagado' : 'Pendiente'}</span>`}</td></tr>`; }).join('')}</tbody></table></div><p class="bx-help">${puede ? 'Toca el estado de un cobro para marcarlo pagado o pendiente. Su tarea se cierra sola.' : ''}</p></div>
  </div><div class="bx-foot"><p class="bx-help"></p><div class="acts"><button class="btn" type="button" data-close>Cerrar</button>${puede ? `<button class="btn btn-cta" type="button" data-editar>${icon('edit')}Editar venta</button>` : ''}</div></div>`, {wide: true});
  s.querySelector('[data-editar]')?.addEventListener('click', () => vgAbrir(null, {ventaId: v.id}));
  s.querySelector('[data-vg-ver-clave]')?.addEventListener('click', async e => { const b = e.currentTarget; busy(b, true, 'Abriendo…'); try { s.querySelector('[data-vg-clave]').textContent = (await agoraApi('workspace/ventas/clave?id=' + encodeURIComponent(v.id))).clave; b.remove(); } catch (x) { busy(b, false); toast(x.message); } });
  s.querySelectorAll('[data-cobro]').forEach(b => b.onclick = async () => {
    busy(b, true, '…');
    try { await agoraApi('workspace/ventas/cobro', {method: 'POST', body: {ventaId: v.id, n: +b.dataset.cobro, pagado: b.dataset.pagado === '1'}}); vgInvalidar(); await vgCargar(true); vgDetalle(v.id); repaint(); toast(b.dataset.pagado === '1' ? 'Cobro marcado como pagado.' : 'Cobro marcado como pendiente.'); }
    catch (x) { busy(b, false); toast(x.message); }
  });
}
/* 2.9.1 · Lo que se ve con los filtros puestos (estado y búsqueda): lo usan la tabla y la descarga. */
const vgVend = v => String(v.vendedor || '').trim() || 'Sin vendedor';
const vgProdDe = v => v.productoLista ?? (v.producto || ''); // 2.50.24 · el producto creado, no el texto que trajo la venta
const vgFiltradas = () => { const f = VG.filtro, q = norm(f.q || ''); return (VG.datos?.items || []).filter(v => (!f.estado || v.estado === f.estado) && (!f.vend || vgVend(v) === f.vend) && (!f.prod || vgProdDe(v) === f.prod) && (!q || norm(`${v.cliente?.nombre} ${v.cliente?.documento} ${v.producto} ${v.vendedor}`).includes(q))); };
function vgCsv() {
  const items = vgFiltradas(); if (!items.length) { toast('No hay ventas con estos filtros para exportar.'); return; }
  const seguro = x => { let t = String(x ?? ''); if (/^[=+\-@\t\r]/.test(t)) t = "'" + t; return /[";\n,]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t; };
  const filas = [['Fecha', 'Cliente', 'Documento', 'Correo', 'Teléfono', 'Producto', 'Rubro', 'Cobro', 'Frecuencia', 'Cuotas', 'Monto', 'Moneda', 'Total', 'Inicio', 'Vendedor', 'Estado', 'Notas']]
    .concat(items.map(v => [v.fecha, v.cliente?.nombre, v.cliente?.documento, v.cliente?.correo, v.cliente?.telefono, v.producto, v.rubro, VG_COBRO[v.cobro]?.[0] || v.cobro, v.frecuencia || '', v.cuotas ?? (v.sinFin ? 'sin fin' : ''), v.monto, v.moneda, v.sinFin ? '' : v.total, v.fechaInicio, v.vendedor, VG_ESTADO[v.estado]?.[0] || v.estado, v.notas]));
  const blob = new Blob(['﻿' + filas.map(r => r.map(seguro).join(';')).join('\r\n')], {type: 'text/csv;charset=utf-8'});
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `ventas-registradas-${VG.mes}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
function vgRegistradasHtml() {
  const d = VG.datos;
  const acts = `<button class="btn" type="button" data-vg-tarjetas>${icon('edit')}Editar Dashboard</button>` ; // 2.9.5: sin «Exportar CSV» aparte: «Excel» → «Descargar lo que ves»
  const cabeza = head('Ventas', 'Ventas registradas', 'Lo que se vende al ganar una oportunidad: cliente, producto, cobros y vendedor, en un solo registro.', acts);
  if (!d || VG.mes !== periodoVisible()) return cabeza + loading();
  const r = d.resumen || {}, mes = typeof mesNombre === 'function' ? mesNombre(VG.mes) : VG.mes;
  const f = VG.filtro, q = norm(f.q || '');
  const items = vgFiltradas();
  const tarjeta = (cls, ic, t, val, det, sub = '') => `<div class="ag-resumen ${cls}"><span class="ag-resumen-ic" aria-hidden="true">${icon(ic)}</span><span class="ag-resumen-t">${t}</span>${sub ? `<span class="ag-resumen-s">${sub}</span>` : ''}<strong class="ag-resumen-v">${val}</strong><span class="ag-resumen-d">${det}</span></div>`;
  const elegidas = tarjElegidas('ventas', VG_TARJETAS, VG_TARJ_DEFECTO);
  const kpis = elegidas.length ? `<section class="ag-resumen-grid vg-kpis" aria-label="Resumen de ${esc(mes)}">
    ${elegidas.map(id => { const x = VG_TARJETAS[id]; let v; try { v = x.f(d, r, mes); } catch { v = ['', '—', '']; } return tarjeta(v[0], x.ic, esc(x.t), v[1], v[2], esc(x.d || '')); }).join('')}
  </section>` : '';
  const pend = (d.pendientes || []).length ? `<section class="panel vg-pend">${secH('warn', `${d.pendientes.length === 1 ? 'Una venta ganada' : d.pendientes.length + ' ventas ganadas'} por completar`, 'Se ganaron pero falta el formulario de venta. Complétalas para que lleguen al contacto, Tareas y Cobros.')}
    <ul class="vg-pend-l">${d.pendientes.slice(0, 8).map(p => `<li><span><b>${esc(p.name)}</b><small>Ganada el ${esc(vgFecha(p.wonAt))}${p.monetaryValue ? ' · ' + esc(vgMonto(p.monetaryValue, ESPACIO?.moneda || 'USD')) : ''}</small></span>${d.canEdit ? `<button class="btn btn-sm btn-tint" type="button" data-vg-completar="${esc(p.id)}">Completar venta</button>` : ''}</li>`).join('')}</ul></section>` : '';
  const chip = (k, t, n) => `<button type="button" class="agency-chip-btn ${f.estado === k ? 'is-active' : ''}" data-vg-f="${k}" aria-pressed="${f.estado === k}">${t}${n != null ? ` · ${n}` : ''}</button>`;
  const cols = [
    {k: 'fecha', l: 'Fecha', f: v => `<span title="${esc(vgFecha(v))}">${esc(vgFecha(v).slice(0, 5))}</span>`},
    {k: 'cliente', l: 'Cliente', f: (c, v) => `<span class="who-cell"><b>${esc(c?.nombre || '—')}</b><small>${esc(c?.documento || c?.correo || c?.telefono || '')}</small></span>`},
    {k: 'producto', l: 'Producto', f: (p, v) => `<span class="who-cell"><b>${esc(p)}</b><small>${esc([v.rubro, v.vendedor ? 'vende ' + v.vendedor : ''].filter(Boolean).join(' · '))}</small></span>`},
    {k: 'cobro', l: 'Cobro', f: (c, v) => `<span class="sc ${VG_COBRO[c]?.[1] || 'sc-gray'}">${esc(VG_COBRO[c]?.[0] || c)}</span><small class="vg-sub">${c === 'recurrente' ? esc((VG_FREC.find(x => x[0] === v.frecuencia)?.[1] || '') + (v.cuotas ? ` · ${v.cuotas} cobros` : ' · sin fin')) : c === 'unico' && v.cuotas > 1 ? `${v.cuotas} cuotas` : c === 'venta' && v.cantidad > 1 ? `${v.cantidad} unidades` : ''}</small>`},
    {k: 'monto', l: 'Monto', n: 1, f: (m, v) => esc(vgMonto(m, v.moneda))},
    {k: 'estado', l: 'Estado', f: x => `<span class="sc ${VG_ESTADO[x]?.[1] || 'sc-gray'}">${esc(VG_ESTADO[x]?.[0] || x)}</span>`},
    {k: 'id', l: '', f: id => `<span class="vg-acc"><button class="icon-btn" type="button" data-vg-ver="${esc(id)}" aria-label="Ver cobros" title="Ver cobros">${icon('receipt')}</button>${d.canEdit ? `<button class="icon-btn" type="button" data-vg-editar="${esc(id)}" aria-label="Editar venta" title="Editar venta">${icon('edit')}</button>` : ''}</span>`},
  ];
  const vacio = d.items.length ? '<b>No hay ventas con estos filtros</b>Prueba con otro estado o quita la búsqueda.' : `<b>Todavía no hay ventas registradas en ${esc(mes)}</b>Cuando ganes una oportunidad, se abre el formulario de venta y la venta aparece aquí.`;
  const opciones = (l, sel, todos) => `<option value="">${todos}</option>` + [...new Set(l)].filter(Boolean).sort((a, b) => a.localeCompare(b)).map(x => `<option value="${esc(x)}" ${x === sel ? 'selected' : ''}>${esc(x)}</option>`).join('');
  const hayFiltro = f.estado || f.q || f.vend || f.prod;
  const tabla = `<section class="panel pf-sec vg-tabla" data-filtros-propios>${secH('receipt', 'Ventas de ' + esc(mes), `${int(items.length)} ${items.length === 1 ? 'venta' : 'ventas'} en la vista`)}
    <div class="vg-tools"><div class="agency-chips" role="group" aria-label="Estado">${chip('', 'Todas', d.items.length)}${chip('al_dia', 'Al día', d.items.filter(v => v.estado === 'al_dia').length)}${chip('vencida', 'Cobro vencido', d.items.filter(v => v.estado === 'vencida').length)}${chip('pagada', 'Pagadas', d.items.filter(v => v.estado === 'pagada').length)}</div>
      <div class="fa-fila"><label class="fld grow vg-buscar"><span class="sr-only">Buscar</span><span class="search-in">${icon('search')}<input type="search" data-vg-q value="${esc(f.q || '')}" placeholder="Cliente, documento, producto o vendedor" autocomplete="off"></span></label>
      <label class="fld"><span class="sr-only">Vendedor</span><select data-vg-vend>${opciones(d.items.map(vgVend), f.vend, 'Todos los vendedores')}</select></label>
      <label class="fld"><span class="sr-only">Producto</span><select data-vg-prod>${opciones(d.items.map(vgProdDe), f.prod, 'Todos los productos')}</select></label>
      ${hayFiltro ? `<button type="button" class="btn btn-sm" data-vg-limpiar>Quitar filtros</button>` : ''}</div></div>
    ${table(cols, items, {empty: vacio})}</section>`;
  const prox = d.proximos || [];
  const cobros = `<section class="panel pf-sec vg-prox">${secH('clock', 'Cobros próximos', 'Lo que vence en los próximos 31 días y lo atrasado.')}
    ${prox.length ? `<ul class="vg-prox-l">${prox.slice(0, 12).map(c => `<li class="${c.vencido ? 'is-venc' : ''}"><span class="vg-prox-f"><b>${esc(vgFecha(c.fecha).slice(0, 5))}</b><small>${c.vencido ? 'Vencido' : 'Vence'}</small></span><span class="vg-prox-t"><b>${esc(c.cliente)}</b><small>${esc(c.producto)}${c.de > 1 ? ` · cobro ${c.n}${c.sinFin ? '' : ' de ' + c.de}` : ''}</small></span><strong>${esc(vgMonto(c.monto, c.moneda))}</strong>${d.canEdit ? `<button class="icon-btn" type="button" data-vg-pagar="${esc(c.ventaId)}" data-n="${c.n}" aria-label="Marcar pagado" title="Marcar pagado">${icon('check')}</button>` : ''}</li>`).join('')}</ul>` : '<p class="empty"><b>Sin cobros próximos</b>Cuando registres ventas, sus cobros aparecen aquí.</p>'}</section>`;
  return cabeza + kpis + pend + `<div class="vg-cols">${tabla}${cobros}</div>`;
}
function vgRegistradasMontar(root) {
  root.querySelector('[data-vg-csv]')?.addEventListener('click', vgCsv);
  root.querySelector('[data-vg-tarjetas]')?.addEventListener('click', () => tarjEditar('ventas', VG_TARJETAS, VG_TARJ_DEFECTO, 'Ventas registradas', repaint));
  if (!TARJ.ventas?.cargado) tarjCargar('ventas').then(() => { if (TARJ.ventas?.mia || TARJ.ventas?.equipo) repaint(); });
  root.querySelectorAll('[data-vg-f]').forEach(b => b.onclick = () => { VG.filtro.estado = b.dataset.vgF; repaint(); });
  root.querySelector('[data-vg-vend]')?.addEventListener('change', e => { VG.filtro.vend = e.target.value; repaint(); });
  root.querySelector('[data-vg-prod]')?.addEventListener('change', e => { VG.filtro.prod = e.target.value; repaint(); });
  root.querySelector('[data-vg-limpiar]')?.addEventListener('click', () => { VG.filtro = {estado: '', q: '', vend: '', prod: ''}; repaint(); });
  const qi = root.querySelector('[data-vg-q]');
  if (qi) qi.oninput = () => { VG.filtro.q = qi.value; clearTimeout(VG.qt); VG.qt = setTimeout(() => { repaint(); const n = $('[data-vg-q]'); if (n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); } }, 220); };
  root.querySelectorAll('[data-vg-ver]').forEach(b => b.onclick = () => vgDetalle(b.dataset.vgVer));
  root.querySelectorAll('[data-vg-editar]').forEach(b => b.onclick = () => vgAbrir(null, {ventaId: b.dataset.vgEditar}));
  root.querySelectorAll('[data-vg-completar]').forEach(b => b.onclick = () => vgAbrir(b.dataset.vgCompletar, {nueva: true}));
  root.querySelectorAll('[data-vg-pagar]').forEach(b => b.onclick = async () => {
    busy(b, true, '');
    try { await agoraApi('workspace/ventas/cobro', {method: 'POST', body: {ventaId: b.dataset.vgPagar, n: +b.dataset.n, pagado: true}}); vgInvalidar(); await vgCargar(true); repaint(); toast('Cobro marcado como pagado.'); }
    catch (x) { busy(b, false); toast(x.message); }
  });
}
const vgConReporte = () => typeof TB !== 'undefined' && TB.estado === 'listo';
function vgVistaVentas() {
  if (!vgConReporte()) return 'registradas';
  const vista = store.get('vg.tab', '');
  return vista === 'reporte' || vista === 'registradas' ? vista : (ESPACIO?.permisos?.soloAsignado ? 'registradas' : 'reporte');
}
if (typeof V === 'object' && V.tc_ventas) {
  const base = V.tc_ventas;
  const tabs = t => !vgConReporte() ? '' : `<div class="vg-tabs" role="tablist" aria-label="Vistas de Ventas"><button type="button" role="tab" class="agency-chip-btn ${t === 'registradas' ? 'is-active' : ''}" aria-selected="${t === 'registradas'}" data-vg-tab="registradas">${icon('receipt')}Ventas registradas${VG.datos?.pendientes?.length ? ` <span class="vg-badge">${VG.datos.pendientes.length}</span>` : ''}</button><button type="button" role="tab" class="agency-chip-btn ${t === 'reporte' ? 'is-active' : ''}" aria-selected="${t === 'reporte'}" data-vg-tab="reporte">${icon('pie')}Reporte del mes</button></div>`;
  V.tc_ventas = {
    need: () => Promise.allSettled([base.need ? base.need() : null, vgCargar()]).then(r => { if (r[1].status === 'rejected' && vgVistaVentas() === 'registradas') throw r[1].reason; }),
    render() { const t = vgVistaVentas(); return tabs(t) + (t === 'reporte' ? base.render() : vgRegistradasHtml()); },
    mounted(root) {
      root.querySelectorAll('[data-vg-tab]').forEach(b => b.onclick = () => {
        if (b.dataset.vgTab === vgVistaVentas()) return;
        store.set('vg.tab', b.dataset.vgTab);
        render();
      });
      if (vgVistaVentas() === 'reporte') base.mounted?.(root); else vgRegistradasMontar(root);
    },
  };
}
/* Facturación con reporte: los cobros por recibir de las ventas registradas van en la columna de al lado (2.9.1, como en Ventas). */
window.agoraCobrosLado = () => {
  const p = VG.datos?.proximos || []; if (!p.length) return '';
  return `<section class="panel pf-sec vg-prox fa-lado">${secH('clock', 'Cobros por recibir', `${p.length} ${p.length === 1 ? 'cobro' : 'cobros'} de las ventas registradas · ${esc(vgPorMoneda(p.reduce((o, c) => { o[c.moneda] = (o[c.moneda] || 0) + c.monto; return o; }, {})))}`)}
    <ul class="vg-prox-l">${p.slice(0, 12).map(c => `<li class="${c.vencido ? 'is-venc' : ''}"><span class="vg-prox-f"><b>${esc(vgFecha(c.fecha).slice(0, 5))}</b><small>${c.vencido ? 'Vencido' : 'Vence'}</small></span><span class="vg-prox-t"><b>${esc(c.cliente)}</b><small>${esc(c.producto)}</small></span><strong>${esc(vgMonto(c.monto, c.moneda))}</strong>${faFacturaBtn({v: {id: c.ventaId}, c: {n: c.n}}).replace('btn btn-sm', 'btn btn-sm fa-lado-fac')}</li>`).join('')}</ul>
    <a class="btn btn-sm fa-lado-ir" href="${href('/ventas')}" data-vg-ir-ventas>${icon('receipt')}Ver en Ventas</a></section>`;
};
if (typeof V === 'object' && V.tc_facturas) {
  const base = V.tc_facturas;
  V.tc_facturas = {
    need: () => Promise.allSettled([base.need ? base.need() : null, vgCargar(), faFacturasCargar()]).then(r => { if (r[0].status === 'rejected') throw r[0].reason; }),
    render() { return base.render(); },
    mounted(root) {
      base.mounted?.(root);
      root?.addEventListener('click', e => { if (e.target.closest('[data-vg-ir-ventas]')) { try { store.set('vg.tab', 'registradas'); } catch { /* sin almacenamiento */ } } });
      faFacturarMontar(root);
    },
  };
}

/* ---------- 4. Ficha del contacto, Oportunidades → Ganadas y aviso de pendientes ---------- */
async function vgFicha(panel, contactId) {
  panel.dataset.vg = contactId;
  let d = VG.contacto[contactId];
  if (!d) { try { d = await agoraApi('workspace/ventas?contactoId=' + encodeURIComponent(contactId)); VG.contacto[contactId] = d; } catch { return; } }
  if (!panel.isConnected || panel.dataset.vg !== contactId) return;
  panel.querySelector('.vg-ficha')?.remove();
  const items = d.items || [];
  if (!items.length) return;
  const box = document.createElement('div'); box.className = 'vg-ficha';
  box.innerHTML = `<div class="section-label">Ventas registradas</div><ul class="vg-ficha-l">${items.map(v => { const prox = (v.plan || []).find(c => c.estado !== 'pagado'); return `<li><span><b>${esc(v.producto || 'Sin producto')}</b><small>${esc(vgMonto(v.monto, v.moneda))}${v.cobro === 'recurrente' ? ' / ' + esc(VG_FREC_CADA[v.frecuencia] || 'mes') : ''} · ${esc(vgFecha(v.fecha))}${prox ? ` · próximo cobro ${esc(vgFecha(prox.fecha))}` : ''}</small></span><span class="sc ${VG_ESTADO[v.estado]?.[1] || 'sc-gray'}">${esc(VG_ESTADO[v.estado]?.[0] || v.estado)}</span>${d.canEdit ? `<button type="button" class="icon-btn" data-vg-editar="${esc(v.id)}" aria-label="Editar venta" title="Editar venta">${icon('edit')}</button>` : ''}</li>`; }).join('')}</ul>`;
  box.querySelectorAll('[data-vg-editar]').forEach(b => b.onclick = () => vgAbrir(null, {ventaId: b.dataset.vgEditar}));
  (panel.querySelector('.record-columns') || panel.querySelector('.record-header'))?.after(box);
}
function vgChips(root) {
  const d = VG.datos; if (!d) return;
  const por = new Map((d.vinculos || []).map(x => [x.oportunidadId, x]));
  const pend = new Set((d.pendientes || []).map(p => p.id));
  root.querySelectorAll('[data-won-id]').forEach(row => {
    const id = row.dataset.wonId, marca = por.has(id) ? 'ok' : pend.has(id) ? 'pend' : '';
    if (row.dataset.vgChip === marca) return;
    row.dataset.vgChip = marca; row.querySelector('.vg-chip')?.remove();
    if (!marca) return;
    const el = document.createElement(marca === 'ok' ? 'span' : 'button');
    el.className = 'sc vg-chip ' + (marca === 'ok' ? 'sc-ok' : 'sc-warn');
    el.textContent = marca === 'ok' ? 'Venta registrada' : 'Venta por completar';
    if (marca === 'pend') { el.type = 'button'; el.title = 'Completar la venta'; el.onclick = e => { e.stopPropagation(); vgAbrir(id, {nueva: true}); }; }
    (row.querySelector('.won-row-info small') || row.querySelector('.won-row-info') || row).append(el);
  });
}
function vgAviso() {
  const n = VG.datos?.pendientes?.length || 0, viejo = document.getElementById('vg-aviso');
  if (!n || VG.avisoOculto || !vgPuede() || (typeof R !== 'undefined' && R?.view === 'tc_ventas')) { viejo?.remove(); return; }
  const html = `<span class="vg-aviso-ic" aria-hidden="true">${icon('warn')}</span><span><b>${n === 1 ? 'Una venta ganada' : n + ' ventas ganadas'} por completar</b><small>Falta el formulario de venta.</small></span><button type="button" class="btn btn-sm btn-cta" data-vg-aviso-ir>Completar</button><button type="button" class="x" data-vg-aviso-x aria-label="Ocultar aviso">${icon('plus')}</button>`;
  const el = viejo || Object.assign(document.createElement('div'), {id: 'vg-aviso', className: 'vg-aviso'});
  el.setAttribute('role', 'status');
  if (el.dataset.n !== String(n)) { el.innerHTML = html; el.dataset.n = String(n); }
  el.querySelector('[data-vg-aviso-ir]').onclick = () => { if (n === 1) vgAbrir(VG.datos.pendientes[0].id, {nueva: true}); else { try { store.set('vg.tab', 'registradas'); } catch { /* sin almacenamiento */ } go('/ventas'); } };
  el.querySelector('[data-vg-aviso-x]').onclick = () => { VG.avisoOculto = true; el.remove(); };
  if (!viejo) document.body.append(el);
}
/** Mira la pantalla: ficha abierta, lista de ganadas y aviso. Se llama tras cada cambio del DOM (rAF). */
function vgVigilar(force) {
  if (typeof document === 'undefined' || !document.getElementById) return;
  // El bundle pone su propio envoltorio de fetch (aviso de mantenimiento) después de entrar: si
  // la capa quedó por debajo, se vuelve a poner encima.
  vgInterceptar();
  if (typeof agoraReady !== 'function' || !agoraReady() || typeof AGENCY_CONTEXT !== 'undefined' && AGENCY_CONTEXT) { document.getElementById('vg-aviso')?.remove(); return; }
  const app = document.getElementById('app'); if (!app) return;
  const ficha = app.querySelector('#contact-record');
  if (ficha && ficha.querySelector('.record-header')) {
    const id = app.querySelector('[data-contact].selected')?.dataset.contact;
    if (id && (force || ficha.dataset.vg !== id || (!ficha.querySelector('.vg-ficha') && VG.contacto[id]?.items?.length))) vgFicha(ficha, id);
  }
  if (!VG.datos || Date.now() - VG.t > 60000 || force) { if (!VG.carga) vgCargar(force).then(() => { vgChips(app); vgAviso(); }).catch(() => {}); }
  else { vgChips(app); vgAviso(); }
}
function vgObservar() {
  if (VG.obs || typeof MutationObserver === 'undefined') return;
  const app = document.getElementById('app'); if (!app) return;
  VG.obs = new MutationObserver(() => { cancelAnimationFrame(VG.raf); VG.raf = requestAnimationFrame(() => vgVigilar(false)); });
  VG.obs.observe(app, {childList: true, subtree: true});
  vgVigilar(false);
}
if (typeof document !== 'undefined' && document.getElementById && typeof MutationObserver !== 'undefined') {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', vgObservar); else setTimeout(vgObservar, 0);
}
window.addEventListener?.('agora:opportunity-edited', () => { VG.t = 0; });
