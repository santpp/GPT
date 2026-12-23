/* © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt. */
"use strict";
/* Ágora · arranque: lo que necesita todos los módulos cargados; termina en render(). Fuente de public_html/assets/agora-app.js: se edita aquí y luego python3 tools/unir-app.py. */


/* =====================================================================================
   Armazón: barra superior con los módulos, pestañas en celular y pie
   ===================================================================================== */
let R = route(), GEN = 0;
if (ws) ws.onChange(() => {
  if (SWITCHING || (esSuperAdmin() && AGENCY_CONTEXT)) return;
  try { AG.startWonAlert(); } catch { /* nada */ }
  if (agAccountViews.includes(R.view)) render(); else topbar();
});
rpVigilar();
/* Producción: operaciones nativas, importación y listados acotados. */
if (!window.__DEMO__) {
  const usersRender=V.usuarios.render, usersMounted=V.usuarios.mounted;
  V.usuarios.render=function(){return usersRender.call(this)+`<section class="panel mt"><form id="server-user-search"><label class="fld">Buscar en todos los usuarios de esta subcuenta<input name="q" type="search" maxlength="120" value="${esc(USER_PAGE.q)}"></label><button class="btn" type="submit">Buscar en servidor</button></form><p class="src">${DATOS.usuarios?.length||0} visibles de ${USER_PAGE.total} resultados. Los filtros superiores se aplican a la página visible.</p>${USER_PAGE.next?'<button type="button" class="btn" id="users-next">Página siguiente</button>':''}</section>`;};
  V.usuarios.mounted=function(root){usersMounted?.call(this,root);root.querySelector('#server-user-search')?.addEventListener('submit',async e=>{e.preventDefault();USER_PAGE.q=new FormData(e.target).get('q');USER_PAGE.cursor='';await cargarUsuarios(true);repaint();});root.querySelector('#users-next')?.addEventListener('click',async()=>{USER_PAGE.cursor=USER_PAGE.next;await cargarUsuarios(true);repaint();});};
  V.ag_settings={
    render(){return head('Administración','Ajustes','El reporte mensual y el estado de la subcuenta.')+`<section class="panel"><h2>Reporte mensual</h2><p>Sube aquí el archivo del reporte de gestión del mes (formato JSON). Con él se arman Gestión Comercial, Equipo, Ventas, Facturación, Costos y Tendencias. Los contactos, oportunidades y productos se cargan con Excel en Migración de datos.</p><form id="native-import"><label class="fld">Archivo del reporte<input type="file" name="file" accept="application/json,.json" required></label><p class="fld-err" role="status"></p><div class="form-ft"><button class="btn btn-cta" type="submit">Validar e importar</button>${MODS.migracion && moduleAllowed('migracion') ? `<a class="btn" href="${href('/migracion')}">${icon('upload')}Ir a Migración de datos</a>` : ''}</div></form></section><section class="panel mt"><h2>Estado de la subcuenta</h2><p id="native-status" role="status">Comprobando…</p><p class="bx-help">La conexión con la cuenta la administra la agencia. Si falta o falla, pídele que la revise.</p><div class="form-ft" style="justify-content:flex-start"><button class="btn" type="button" id="native-refresh">${icon('refresh')}Comprobar otra vez</button></div></section><section class="panel mt"><h2>Videollamadas</h2><p>Google Meet para el botón de videollamada del chat.</p><div data-meet-caja><p class="bx-help" role="status">Cargando…</p></div></section>`;},
    mounted(root){meetPintar(root.querySelector('[data-meet-caja]'));const status=root.querySelector('#native-status');const refresh=async()=>{status.textContent='Comprobando…';try{const d=await agoraApi('admin/diagnostics');status.textContent=`Base de datos: conectada · Cuenta de la subcuenta: ${d.ghlConfigured?'conectada (bandeja, contactos, oportunidades y tareas en vivo)':'sin conectar'} · revisado a las ${new Date().toLocaleTimeString('es-VE',{hour:'2-digit',minute:'2-digit'})}`;}catch(e){status.textContent=e.message;}};root.querySelector('#native-refresh').onclick=refresh;refresh();root.querySelector('#native-import').onsubmit=async e=>{e.preventDefault();const f=e.target,file=f.querySelector('[type=file]').files[0],button=f.querySelector('[type=submit]'),out=f.querySelector('[role=status]');busy(button,true,'Importando…');try{if(!file||file.size>1800000)throw Error('Selecciona un archivo de máximo 1,8 MB.');const body=JSON.parse(await file.text());const result=await agoraApi('workspace/import',{method:'POST',body});out.textContent=result.period?'Reporte importado: '+result.period:`Importación completada: ${result.imported} registros.`;TB.estado='sin-cargar';DATOS.contactos=null;await bootEspacio();topbar();}catch(err){out.textContent=err.message;}finally{busy(button,false);}};}
  };
}

/* ---------- Botón «Excel» en el encabezado (2.9.5: el mismo en todas las vistas con tabla) ----------
   Menú: Descargar lo que ves (lo filtrado) · Descargar todo · Descargar plantilla · Cargar desde Excel · Ajustar columnas.
   Cada opción aparece si la vista la admite y si la persona puede usarla (las de cambiar datos, solo administración). */
AgoraTabla.alPintar(root => {
  if (R.view === 'migracion' || root.querySelector('.mg-hbtn')) return;
  const mod = MIG_DE_MOD[R.mod] && !(conectada() && EN_VIVO.includes(R.mod)) ? MIG_DE_MOD[R.mod] : null; // con la subcuenta conectada, esos datos viven en la cuenta
  const barra = () => root.querySelector('.xt-bar');
  if (!mod && !barra()) return;
  const h = root.querySelector('.mod-h'); if (!h) return;
  let acts = h.querySelector(':scope > .acts'); if (!acts) { acts = document.createElement('div'); acts.className = 'acts'; h.append(acts); }
  const b = document.createElement('button'); b.type = 'button'; b.className = 'btn mg-hbtn'; b.setAttribute('aria-haspopup', 'true'); b.setAttribute('aria-expanded', 'false');
  b.innerHTML = `${icon('download')}Descargar${icon('chev')}`; // 2.10.1: el ícono de descarga, como el «Excel» de las tablas b.title = 'Descargar o cargar con Excel';
  acts.prepend(b);
  b.onclick = () => {
    const bar = barra(), ed = bar?._ed || null, admin = esAdmin(), edita = !!ed?.puedeEditar?.();
    const op = (k, ic, t, d) => `<button type="button" class="mg-op" data-op="${k}">${icon(ic)}<span><b>${t}</b><small>${d}</small></span></button>`;
    const items = [
      bar?._descargar ? op('vista', 'download', 'Descargar lo que ves', 'Solo lo filtrado en pantalla') : '',
      mod && admin ? op('datos', 'download', 'Descargar todo', 'Sin filtros, con tus columnas') : '',
      (mod && admin && mod !== 'usuarios') || edita ? op('plantilla', 'invoice', 'Descargar plantilla', 'Vacía, lista para llenar') : '',
      (mod && admin && mod !== 'usuarios') || edita ? op('cargar', 'upload', 'Cargar desde Excel', 'Carga masiva con revisión') : '',
      (mod && admin) || edita ? op('campos', 'edit', 'Ajustar columnas', 'Orden, nombres y campos propios') : (bar ? op('columnas', 'sidebar', 'Elegir columnas', 'Cuáles se ven en la tabla') : ''),
    ].join('');
    const p = openPop(b, `<p class="xt-pop-h">${esc(MODS[R.mod]?.name || '')} en Excel</p>${items}`, 'xt-pop mg-hpop', {align: 'right'});
    if (!p) return;
    p.onclick = async e => {
      const k = e.target.closest('[data-op]')?.dataset.op; if (!k) return; closePop();
      try {
        if (k === 'vista') bar._descargar();
        else if (k === 'columnas') bar.querySelector('.xt-cols')?.click();
        else if (mod && admin && k === 'datos') { await camposDe(mod); await migDescargarDatos(mod); }
        else if (mod && admin && k === 'plantilla') { await camposDe(mod); await migDescargarPlantilla(mod); }
        else if (mod && admin) migracionIr(mod, k === 'cargar' ? 'cargar' : 'campos');
        else if (k === 'plantilla') await tePlantilla(ed);
        else if (k === 'cargar') teCargarExcel(ed);
        else if (k === 'campos') teEditorColumnas(ed);
      } catch (x) { toast(x.message); }
    };
  };
});
vgInterceptar();
var TB_VIVO = {
  configuracion: {need: () => Promise.all([vgCargar().catch(() => null)]).then(() => mesCfgCargar(null, true)), render: cfVivoHtml, montar: cfVivoMontar},
  tendencias: {need: () => Promise.all([vgCargar().catch(() => null), faCargar(), tarjCargar('tendencias')]), render: tdVivoHtml, montar: r => r?.querySelector('[data-td-tarjetas]')?.addEventListener('click', () => tarjEditar('tendencias', TD_TARJETAS, TD_DEFECTO, 'Tendencias', repaint))},
  calidad: {need: () => Promise.all([vgCargar().catch(() => null), faCargar(), cargarCatalogo().catch(() => null), tarjCargar('calidad')]), render: caVivoHtml, montar: r => r?.querySelector('[data-ca-tarjetas]')?.addEventListener('click', () => tarjEditar('calidad', CA_TARJETAS, CA_DEFECTO, 'Calidad de datos', repaint))},
  catalogo: {need: () => Promise.all([faCargar(), cargarCatalogo().catch(() => null)]), render: ctVivoHtml, montar() {}},
  facturas: {need: () => Promise.all([faCargar(), tarjCargar('facturas'), vgCargar().catch(() => null), faFacturasCargar()]), render: faVivoHtml, montar: faVivoMontar},
  costos: {need: coVivoNeed, render: coVivoHtml, montar: r => { r?.querySelector('[data-co-tarjetas]')?.addEventListener('click', () => tarjEditar('costos', CO_TARJETAS, CO_DEFECTO, 'Costos', repaint)); r?.querySelector('[data-co-editar]')?.addEventListener('click', coItemsEditar); }},
  resumen: {need: () => Promise.all([vgCargar().catch(() => null), tarjCargar('gestion')]).then(() => mesCfgCargar(VG.mes, true)), render: () => gcVivoHtml(), montar: r => gcVivoMontar(r)},
  equipo: {need: eqVivoNeed, render: eqVivoHtml, montar: r => r?.querySelector('[data-eq-tarjetas]')?.addEventListener('click', () => tarjEditar('equipo', EQ_TARJETAS, EQ_DEFECTO, 'Equipo', repaint))},
};
AgoraTabla.alPintar(root => {
  if (typeof R === 'undefined' || R.mod !== 'contactos' || !conectada() || !puedeMod('contactos', 'crear')) return; // 2.34.6: según el permiso, no el rol
  if (root.querySelector('.cn-hbtn')) return;
  const h = root.querySelector('.mod-h'); if (!h) return;
  let acts = h.querySelector(':scope > .acts'); if (!acts) { acts = document.createElement('div'); acts.className = 'acts'; h.append(acts); }
  const b = document.createElement('button'); b.type = 'button'; b.className = 'btn btn-cta cn-hbtn';
  b.innerHTML = `${icon('plus')}Nuevo contacto`; acts.append(b); b.onclick = contactoNuevoModal;
});

/* ---------- «Agregar manual» en el encabezado de los módulos de registros (también sin tabla) ---------- */
AgoraTabla.alPintar(root => {
  if (typeof R === 'undefined' || !TE_MANUAL.includes(R.mod) || !tePuedeEscribir() || !puedeMod(R.mod, 'crear')) return;
  if (['tareas', 'productos'].includes(R.mod)) return; // 2.4.0 · ya tienen «Nueva tarea» y «Nuevo producto»: un solo botón
  if (conectada() && EN_VIVO.includes(R.mod)) return;
  const reg = teRegistro(null, R.mod); if (!reg || (reg === 'productos' && !teAdmin())) return;
  if (root.querySelector('.te-hbtn')) return;
  const h = root.querySelector('.mod-h'); if (!h) return;
  let acts = h.querySelector(':scope > .acts'); if (!acts) { acts = document.createElement('div'); acts.className = 'acts'; h.append(acts); }
  const b = document.createElement('button'); b.type = 'button'; b.className = 'btn btn-cta te-hbtn';
  b.innerHTML = `${icon('plus')}Agregar manual`; b.title = 'Agregar un registro con el formulario de tus columnas';
  acts.append(b);
  b.onclick = () => teAgregarManual({tipo: 'campos', reg, modulo: R.mod, nombre: MODS[R.mod]?.name, cols: []});
});
applyTheme();
if (AG_READY && window.AGORA_MAINTENANCE !== false) { try { AG.installMaintenance(); } catch { /* sin vigilancia */ } }
(async () => {
  await Promise.all([bootContratos(), bootAgora()]);
  if (ME && AGORA_ME && !esSuperAdmin() && !AGORA_ME.suspendida) await bootEspacio();
  await loadUiTexts();
  const p = path();
  if (ME && AGORA_ME && esSuperAdmin() && !['/', '/entrar', '/agencia', '/perfil','/agencia/control','/agencia/usuarios','/agencia/actividad','/agencia/consumos','/agencia/consolidado','/agencia/accesos','/agencia/errores','/agencia/textos','/agencia/estudio-ia'].includes(p) && !/^\/agencia\/subcuenta\//.test(p) && !route().unknown && ws?.current()) {
    const activated = await cambiarSubcuenta(ws.current());
    if (activated) go(p, {replace:true});
    googleTerminar();
    return;
  }
  if (!ME || !AGORA_ME) {
    if (p !== '/entrar') { store.set('volver', p); history.replaceState(null, '', HASH ? location.pathname + '#/entrar' : '/entrar'); }
  } else if (p === '/entrar' || p === '/') {
    const back = store.get('volver', ''); store.set('volver', '');
    const target = esSuperAdmin() ? '/agencia' : (back && back !== '/entrar' && back !== '/' ? back : homePath());
    history.replaceState(null, '', HASH ? location.pathname + '#' + target : target);
  }
  googleTerminar(); // 2.50.12 · espera al servidor, así que siempre termina después de pintar
  render();
})();

/* 2.6.2 · En el teléfono, las tablas de más de tres columnas se leen como fichas: cada fila es un bloque y cada dato
   lleva el nombre de su columna. Aquí solo se pone ese nombre en cada celda (data-label); el cambio de forma es CSS. */
(function tablasComoFichas() {
  if (typeof MutationObserver === 'undefined' || typeof document === 'undefined') return;
  const NO = '.matriz, .heat, .cfg-t, .mg-mapa, .mg-errs, .prod-t';
  const pageSize = 8, pages = new WeakMap();
  function paginar(t) {
    const wrap = t.parentElement;
    if (!wrap?.classList.contains('tw') || wrap.nextElementSibling?.matches('.pager')) return;
    const rows = [...t.tBodies].flatMap(b => [...b.rows]).filter(r => !r.hidden);
    let pager = pages.get(t);
    if (rows.length <= pageSize || t.matches('[data-editable], .tabla-ed') || t.querySelector('tbody :is(input,textarea,select,[contenteditable="true"])')) {
      pager?.nav.remove();
      pages.delete(t);
      rows.forEach(r => r.removeAttribute('data-erp-mobile-hidden'));
      return;
    }
    if (!pager) {
      const nav = document.createElement('nav');
      nav.className = 'erp-mobile-pages';
      nav.setAttribute('aria-label', 'Páginas de registros');
      nav.innerHTML = '<button type="button" class="btn" data-step="-1">Anterior</button><span aria-live="polite"></span><button type="button" class="btn" data-step="1">Siguiente</button>';
      pager = { page: 0, nav };
      nav.addEventListener('click', e => {
        const button = e.target.closest('[data-step]');
        if (!button || button.disabled) return;
        pager.page += Number(button.dataset.step);
        paginar(t);
        if (button.disabled) nav.querySelector('button:not(:disabled)')?.focus({preventScroll: true});
        wrap.scrollIntoView({block:'start'});
      });
      pages.set(t, pager);
      wrap.after(nav);
    }
    const total = Math.ceil(rows.length / pageSize);
    pager.page = Math.min(pager.page, total - 1);
    const from = pager.page * pageSize;
    rows.forEach((r, i) => r.toggleAttribute('data-erp-mobile-hidden', i < from || i >= from + pageSize));
    const label = `${from + 1}–${Math.min(from + pageSize, rows.length)} de ${rows.length}`;
    const status = pager.nav.querySelector('span');
    if (status.textContent !== label) status.textContent = label;
    pager.nav.querySelector('[data-step="-1"]').disabled = pager.page === 0;
    pager.nav.querySelector('[data-step="1"]').disabled = pager.page >= total - 1;
  }
  const limpio = th => { const c = th.cloneNode(true); c.querySelectorAll('.te-thm, [aria-hidden="true"], .sr-only').forEach(x => x.remove()); return (c.textContent || '').replace(/[↑↓⋮▲▼]/g, '').replace(/\s+/g, ' ').trim(); };
  const marcar = root => {
    root.querySelectorAll('.tw table').forEach(t => {
      if (t.matches(NO)) return;
      const ths = [...(t.tHead?.rows[0]?.cells || [])];
      paginar(t);
      if (ths.length < 4) { t.classList.remove('t-fichas'); return; }
      const nombres = ths.map(limpio);
      t.classList.add('t-fichas');
      [...t.tBodies, ...(t.tFoot ? [t.tFoot] : [])].forEach(b => [...b.rows].forEach(r => {
        let i = 0;
        [...r.cells].forEach(td => { const span = td.colSpan || 1; if (span === 1 && nombres[i] && td.getAttribute('data-label') !== nombres[i]) td.setAttribute('data-label', nombres[i]); i += span; });
      }));
    });
  };
  let pend = 0;
  const arrancar = () => {
    const app = document.getElementById('app'); if (!app) return false;
    new MutationObserver(() => { if (pend) return; pend = requestAnimationFrame(() => { pend = 0; marcar(app); }); }).observe(app, {childList: true, subtree: true});
    marcar(app); return true;
  };
  if (!arrancar()) document.addEventListener('DOMContentLoaded', arrancar, {once: true});
})();

/** 2.39.1 · Vista previa del PDF dentro de la app (pedido del usuario: en el iPhone el marco decía «Open»).
 * <agora-pdf src="/api/...pdf"> dibuja cada página con pdf.js (en /assets/pdfjs, servido por nuestro servidor, sin CDN).
 * El documento queda en memoria por dirección: al repintar la pantalla no se vuelve a descargar. */
(() => {
  if (!window.customElements || customElements.get('agora-pdf')) return;
  const docs = new Map(); let lib = null;
  const cargarLib = () => lib || (lib = import('/assets/pdfjs/pdf.min.js?v=4.10.38').then(m => { m.GlobalWorkerOptions.workerSrc = '/assets/pdfjs/pdf.worker.min.js?v=4.10.38'; return m; }).catch(e => { lib = null; throw e; }));
  const abrir = src => {
    if (docs.has(src)) return docs.get(src);
    if (docs.size > 6) docs.clear();
    const p = (async () => {
      const [m, r] = await Promise.all([cargarLib(), fetch(src, {credentials: 'same-origin'})]);
      if (!r.ok) throw new Error('http ' + r.status);
      return m.getDocument({data: new Uint8Array(await r.arrayBuffer()), isEvalSupported: false, standardFontDataUrl: '/assets/pdfjs/standard_fonts/'}).promise;
    })();
    docs.set(src, p); p.catch(() => docs.delete(src)); return p;
  };
  class AgoraPdf extends HTMLElement {
    connectedCallback() {
      const src = this.getAttribute('src'); if (!src) return;
      const vez = this._vez = (this._vez || 0) + 1;
      this.setAttribute('aria-busy', 'true');
      this.innerHTML = '<div class="apdf-cargando" role="status"><span class="apdf-hoja" aria-hidden="true"><i></i><i></i><i></i><i></i></span><span>Preparando el documento…</span></div>';
      abrir(src).then(async doc => {
        const ancho = Math.max(240, this.clientWidth - 20), dpr = Math.min(2, window.devicePixelRatio || 1), hojas = [];
        for (let n = 1; n <= doc.numPages; n++) {
          if (vez !== this._vez || !this.isConnected) return;
          const pg = await doc.getPage(n), v0 = pg.getViewport({scale: 1}), vp = pg.getViewport({scale: ancho / v0.width * dpr});
          const cv = document.createElement('canvas'); cv.width = Math.floor(vp.width); cv.height = Math.floor(vp.height);
          cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', `Página ${n} de ${doc.numPages}`);
          await pg.render({canvasContext: cv.getContext('2d'), viewport: vp}).promise;
          hojas.push(cv);
          if (n === 1) { this.innerHTML = ''; }
          this.appendChild(cv);
        }
        this.removeAttribute('aria-busy');
      }).catch(() => {
        if (vez !== this._vez) return;
        this.removeAttribute('aria-busy');
        this.innerHTML = '<p class="apdf-error">No se pudo mostrar el documento aquí. Usa «Descargar PDF» para abrirlo.</p>';
      });
    }
    disconnectedCallback() { this._vez = (this._vez || 0) + 1; }
  }
  customElements.define('agora-pdf', AgoraPdf);
})();
