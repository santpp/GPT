/* © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt. */
"use strict";
/* Ágora · núcleo · puente con la agencia: textos, consumos, accesos, errores y reportes, Estudio, estado y borrado de subcuentas. Fuente de public_html/assets/agora-app.js: se edita aquí y luego python3 tools/unir-app.py. */

/* ---------- Puente con Agora Digital App ---------- */
let vistaActual = 'resumen';
const claveMes = ym => { const y = +String(ym).slice(0, 4), m = +String(ym).slice(5, 7) - 1; return isFinite(y) && m >= 0 && m <= 11 ? absOf(y, m) : null; };

return {
  V, state, CHARTS,
  vista(id) { if (id) vistaActual = id; return vistaActual; },
  mesActual: () => keyOf(DY, P),
  /* 2.1.17: los programas del catálogo del reporte, para pasarlos a Productos y servicios. */
  catalogoFilas: () => ((D.catalog && D.catalog.rows) || []).map(r => ({codigo: String(r[0] || ''), nombre: String(r[1] || ''), mensual: typeof r[2] === 'number' ? r[2] : null, duracion: String(r[3] || '')})),
  hayReporte: ym => !!REPS[String(ym)],
  acomodar() { placeThumbs(document); },
  /* 2.8.13: ventas por mes de un año, según el histórico del reporte (null donde no hay dato). */
  ventasDelAnio: y => MES.map((_, i) => { const v = hv(y, i).v; return typeof v === 'number' ? v / 100 : null; }), // el reporte guarda céntimos
  mesLargo: () => `${MES[P].toLowerCase()} de ${DY}`,
  claveConfig: () => cfgKey(P),
  /* El mes lo manda la barra superior: se acomoda sin repintar (el panel ya repinta). */
  irAlMes(ym) {
    const a = claveMes(ym); if (a == null) return;
    const lim = Math.max(MINA, Math.min(MAXA, a));
    if (lim === absOf(DY, P)) return;
    DY = Math.floor(lim / 12); P = lim % 12;
    applyPeriod();
    if (HAS.facturas) { state.facturas.mes = invMonths.includes(P + 1) ? String(P + 1) : ''; state.facturas.p = 0; }
  },
  irAbsoluto(a) { setAbs(a, true); },
  disponible(id) {
    if (id === 'configuracion') return can('ver.configuracion');
    if (id === 'ventas') return HAS.ventas && (can('ver.ventas') || can('ver.ventas.propias'));
    if (id === 'facturas') return !!HAS.facturas;
    if (id === 'costos') return !!HAS.costos;
    if (id === 'calidad') return !!HAS.calidad;
    return true;
  },
  exportar(clave) {
    if (clave === 'ventas') return csv('gestion-ventas-' + cur.mes.toLowerCase(), SALE_COLS, sortRows(V.ventas.filtered(), state.ventas), 'Ventas');
    if (clave === 'facturas') return csv('gestion-facturacion-' + DY, INV_COLS, sortRows(V.facturas.filtered(), state.facturas).map(r => ({...r, mes: MES[r.mes - 1]})), 'Facturación');
  },
  /* 2.1.17 · datos: filas completas y filtradas para el Excel de las tablas dinámicas (04h). */
  puedeExportar: () => can('editar.exportar'),
  filas(vista) {
    const k = {tc_ventas: 'ventas', tc_facturas: 'facturas'}[vista]; if (!k || !can('editar.exportar')) return null;
    const cols = k === 'ventas' ? (PROPIAS ? SALE_COLS.filter(c => c.k !== 'hoja') : SALE_COLS) : INV_COLS;
    return {columnas: cols.map(c => ({clave: c.k, titulo: c.l})), filas: sortRows(V[k].filtered(), state[k]).map(r => Object.fromEntries(cols.map(c => [c.k, c.money ? (r[c.k] == null ? '' : r[c.k] / 100) : k === 'facturas' && c.k === 'mes' ? MES[r.mes - 1] : (r[c.k] ?? '')])))};
  },
  explicar(el) { openModal(modalHead(esc(el.dataset.wl || 'De dónde sale')) + `<p style="margin:0">${esc(el.dataset.what)}</p>`); },
  graficoGrande(el) {
    const par = CHARTS[el.dataset.chart]; if (!par) return;
    const [fn, opts] = par;
    const t = el.closest('.panel') && el.closest('.panel').querySelector('.t-panel');
    openModal(modalHead(esc(t ? t.textContent : 'Gráfico'), 'Pasa el cursor sobre el gráfico para ver cada valor.')
      + `<div class="chart-big">${logoGrafica()}${(opts.series ? lineLegendHtml() : '') + fn({...opts, big: 1, h: 420})}</div>`, {wide: true});
  },
  detalleFila(clave) {
    const tipo = clave.slice(0, clave.indexOf(':')), id = clave.slice(clave.indexOf(':') + 1);
    if (tipo === 'sale') {
      const r = SALES.find(x => x.id === id); if (!r) return;
      openModal(modalHead(esc(r.cliente), `${esc(r.producto)} · ${esc(CAT[r.producto] || '')}`)
        + `<dl class="kv">${SALE_COLS.filter(c => r[c.k] != null && r[c.k] !== '').map(c => `<dt>${esc(c.l)}</dt><dd>${c.money ? usd(r[c.k]) : c.k === 'fecha' ? esc(dmy(r.fecha)) : esc(r[c.k])}</dd>`).join('')}</dl>`);
    } else if (tipo === 'inv') {
      const r = INV[+id]; if (!r) return;
      openModal(modalHead(esc(r.cliente), `${esc(r.programa || 'Sin programa')} · ${esc(r.familia)}`)
        + `<dl class="kv">${INV_COLS.filter(c => r[c.k] != null && r[c.k] !== '').map(c => `<dt>${esc(c.l)}</dt><dd>${c.money ? usd(r[c.k]) : c.k === 'mes' ? MES[r.mes - 1] : c.k === 'fecha' ? esc(dmy(r.fecha)) : esc(r[c.k])}</dd>`).join('')}</dl>`);
    } else if (tipo === 'adv') {
      const h = hojaOf(id);
      if (!h) return toast('No tienes acceso a las ventas de esa persona.');
      Object.assign(state.ventas, {hoja: PROPIAS ? '' : h, producto: '', q: '', p: 0}); go('ventas');
    } else if (tipo === 'prog') {
      const hay = SALES.some(r => r.producto === id);
      Object.assign(state.ventas, {hoja: '', producto: hay ? id : '', q: hay ? '' : id, p: 0}); go('ventas');
    }
  },
  /* Guardar la configuración del mes: mismas validaciones del tablero comercial. */
  async guardarConfig(f) {
    if (!can('editar.configuracion')) throw new Error('Tu rol no puede cambiar la configuración del mes.');
    const get = (n, nombre, o) => parseIn(f.elements[n] ? f.elements[n].value : '', nombre, o);
    const cfg = {
      umbrales: {verde: get('u.verde', 'Verde desde', {max: 1000}), ambar: get('u.ambar', 'Ámbar desde', {max: 1000}),
        pendienteMax: get('u.pendienteMax', 'Pendiente por cobrar máximo', {max: 100}), ocupacionMin: get('u.ocupacionMin', 'Ocupación mínima', {max: 100}),
        cacMax: get('u.cacMax', 'Costo de adquisición máximo'), margenMin: get('u.margenMin', 'Margen mínimo', {max: 100})},
      finanzas: {publicidad: get('f.publicidad', 'Publicidad y mercadeo'), gastosOperativos: get('f.gastosOperativos', 'Gastos operativos'),
        gastosVenta: get('f.gastosVenta', 'Gastos de venta'), costoAdquisicion: get('f.costoAdquisicion', 'Costos de adquisición directos'),
        costoMercadeoVentas: get('f.costoMercadeoVentas', 'Total de costos de mercadeo y ventas')},
      asesoras: {},
    };
    if (cfg.umbrales.verde != null && cfg.umbrales.ambar != null && cfg.umbrales.ambar > cfg.umbrales.verde) throw new Error('El umbral ámbar no puede ser mayor que el verde.');
    ADV.forEach((a, i) => {
      const n = cleanName(a.name);
      const o = {metaEstudiantes: get(`a${i}.metaEstudiantes`, `Meta en estudiantes de ${n}`, {int: true}), metaMonto: get(`a${i}.metaMonto`, `Meta en dólares de ${n}`),
        metaAcumEstudiantes: get(`a${i}.metaAcumEstudiantes`, `Meta acumulada en estudiantes de ${n}`, {int: true}), metaAcumMonto: get(`a${i}.metaAcumMonto`, `Meta acumulada en dólares de ${n}`)};
      if (Object.values(o).some(v => v != null)) cfg.asesoras[advKey(a.name)] = o;
    });
    await A.setConfig(cfgKey(P), cfg);
  },
};
}


/* Gobierno SaaS: las API son la autoridad; la demo aplica las mismas fronteras. */
var GOV = {team:null,studio:null};
var UI_TEXTS = {global:{},tenant:{}};
const originalUiText = new WeakMap();
const originalUiAttributes = new WeakMap();
async function loadUiTexts() {
  if (AGORA_ME?.suspendida) return;
  try { const d=await agoraApi('ui/texts'); UI_TEXTS={global:d.global||{},tenant:d.tenant||{}}; }
  catch { UI_TEXTS={global:{},tenant:{}}; }
}
function applyUiTexts(root=document.body) {
  if(!root) return;
  const replacements={...UI_TEXTS.global,...UI_TEXTS.tenant};

  for(const el of root.querySelectorAll('[placeholder],[title],[aria-label]')) {
    if(el.closest('[data-no-text-edit]'))continue;
    const saved=originalUiAttributes.get(el)||{};
    for(const attr of ['placeholder','title','aria-label']) {
      if(!el.hasAttribute(attr))continue;
      const current=el.getAttribute(attr), previous=saved[attr];
      const original=previous && previous.rendered===current?previous.original:current;
      const value=Object.prototype.hasOwnProperty.call(replacements,original)?String(replacements[original]):original;
      saved[attr]={original,rendered:value};
      if(current!==value)el.setAttribute(attr,value);
    }
    originalUiAttributes.set(el,saved);
  }
  const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
  let node;
  while((node=walker.nextNode())) {
    if(node.parentElement?.closest('script,style,textarea,input,code,pre,[data-no-text-edit]'))continue;
    const previous=originalUiText.get(node);
    const original=previous && previous.rendered===node.nodeValue ? previous.original : node.nodeValue;
    const key=original.trim();
    const value=Object.prototype.hasOwnProperty.call(replacements,key)?original.replace(key,()=>String(replacements[key])):original;
    originalUiText.set(node,{original,rendered:value});
    if(node.nodeValue!==value)node.nodeValue=value;
  }
}
function updateProfileIdentity(user) {
  ME={...ME,...user};
  if(AGORA_ME){ Object.assign(AGORA_ME,user); AGORA_ME.user={...AGORA_ME.user,id:user.id,name:user.nombre,email:user.correo}; ws?.setProfile(AGORA_ME); }
}
function profileEditForm() {
  const demo = window.__DEMO__ ? 'En la demo, el correo nuevo sirve para entrar hasta que recargues la página.' : 'Si cambias el correo, el servidor confirma que es tuyo antes de usarlo para entrar.';
  return `<section class="panel pf-sec profile-details" data-no-text-edit><header class="pf-sec-h"><span class="pf-sec-ic" aria-hidden="true">${icon('user')}</span><div><h2>Datos personales</h2><p>Así te ven en la agencia y en los registros.</p></div></header>
    <form id="personal-details" class="pf-form">
      <div class="pf-fields">
        <label class="fld">Nombre y apellido<input name="nombre" required maxlength="120" autocomplete="name" value="${esc(ME?.nombre||'')}"></label>
        <label class="fld"><span>Teléfono <span class="pf-opt">(opcional)</span></span><input name="telefono" type="tel" maxlength="40" autocomplete="tel" placeholder="Ej.: 0414 123 4567" value="${esc(ME?.telefono||'')}"></label>
        <label class="fld pf-wide">Correo electrónico<input name="correo" type="email" required maxlength="254" autocomplete="email" value="${esc(ME?.correo||'')}"></label>
        <div class="pf-confirm pf-wide" data-pf-confirm hidden><label class="fld">Escribe tu clave actual para cambiar el correo<input type="password" name="clave_actual" autocomplete="current-password"></label></div>
      </div>
      <p class="fld-err" role="status"></p>
      <div class="pf-foot"><p class="pf-hint">${demo}</p><button type="submit" class="btn btn-cta" disabled>Guardar cambios</button></div>
    </form></section>`;
}
const originalProfileRender=V.perfil.render, originalProfileMounted=V.perfil.mounted;
V.perfil.render=function(){return originalProfileRender.call(this)};
V.perfil.mounted=function(root){
  originalProfileMounted.call(this,root);
  const form=root.querySelector('#personal-details');
  const correo0=form.correo.value, inicial=new URLSearchParams(new FormData(form)).toString(), guardar=form.querySelector('button[type=submit]'), confirmar=form.querySelector('[data-pf-confirm]');
  form.addEventListener('input',()=>{confirmar.hidden=form.correo.value.trim()===correo0;guardar.disabled=new URLSearchParams(new FormData(form)).toString()===inicial;});
  form.addEventListener('submit',async e=>{
    e.preventDefault();const button=form.querySelector('button[type=submit]'),error=form.querySelector('.fld-err');busy(button,true,'Guardando…');
    try {const d=await agoraApi('profile',{method:'PUT',body:Object.fromEntries(new FormData(form))});if(!d.usuario)throw new Error('El servidor no confirmó tu perfil.');updateProfileIdentity(d.usuario);repaint();toast('Datos personales actualizados.');}
    catch(err){error.textContent=err.message;}finally{busy(button,false);}
  });
};
function agencyRouteDenied(){return `<section class="panel"><p class="empty"><b>Acceso restringido</b>Esta función no está habilitada para tu rol.<br><a class="btn" href="${href(homePath())}">Volver al inicio</a></p></section>`}
V.agencyTeam={
  need:async()=>{if(!esSuperAdmin())return;const d=await agoraApi('agency/team');if(!Array.isArray(d.items))throw new Error('Falta conectar el servicio de usuarios de Agencia.');GOV.team=d.items;},
  render(){
    if(!esSuperAdmin())return agencyRouteDenied();
    const agencyRoles = ['MASTER', 'SUPERADMIN'];
    const rows = GOV.team ? GOV.team.filter(u => agencyRoles.includes(String(u.rol || '').toUpperCase())) : null;
    const table=rows?`<div class="tw"><table><thead><tr><th>Persona de Agencia</th><th>Rol de Agencia</th><th>Subcuentas asignadas</th><th>Estado</th><th>Acciones</th></tr></thead><tbody>${rows.map(u=>`<tr><td><b>${esc(u.nombre)}</b><br><small>${esc(u.correo)}</small></td><td><span class="sc ${u.rol==='MASTER'?'sc-brand':'sc-info'}">${esc(u.rol==='MASTER'?'Master · Dueño':'Superadmin de Agencia')}</span></td><td>${u.rol==='MASTER'?'Todas las subcuentas':(u.tenants||[]).map(id=>esc(AGORA_CONN.find(c=>Number(c.id)===Number(id))?.name||String(id))).join('<br>')||'<span class="src">Sin subcuentas</span>'}</td><td><span class="sc ${u.activo?'sc-success':'sc-danger'}">${u.activo?'Activo':'Inactivo'}</span></td><td>${u.rol==='MASTER'||(!esMaster()&&u.rol==='SUPERADMIN')?'<span class="src">Perfil protegido</span>':`<button type="button" class="btn btn-sm" data-team-edit="${esc(u.id)}">Editar acceso</button>${esMaster()&&u.activo?` <button type="button" class="btn btn-sm btn-danger" data-team-revoke="${esc(u.id)}">${icon('lock')}Revocar</button>`:''}`}</td></tr>`).join('')}</tbody></table></div>`:loading();
    return launcherFrame('agencia',head(AG_GOB_NOMBRE,'Gestión de usuarios','Aquí manejas al equipo que administra la agencia (Master y Superadmin). Las personas de cada empresa se manejan dentro de su subcuenta.')+`<section class="panel pf-sec">${secH('team','Equipo de la agencia',rows?`${rows.length} ${rows.length===1?'persona':'personas'} con rol Master o Superadmin. Edita su rol o las subcuentas a las que entran.`:'Cargando el equipo…')}${table}</section>`);
  },
  mounted(root){root.querySelector('[data-team-new]')?.addEventListener('click',()=>agencyTeamForm());root.querySelectorAll('[data-team-edit]').forEach(b=>b.onclick=()=>agencyTeamForm(GOV.team.find(u=>String(u.id)===b.dataset.teamEdit)));root.querySelectorAll('[data-team-revoke]').forEach(b=>b.onclick=()=>{const u=GOV.team?.find(x=>String(x.id)===b.dataset.teamRevoke);if(u)agenciaRevocarEquipo(u);});}
};
function agencyTeamForm(user=null){
  const roles=['SUPERADMIN'];
  const formHost=openModal(modalHead(user?'Editar usuario de Agencia':'Agregar usuario de Agencia')+`<form id="agency-team-form" data-no-text-edit><div class="grid g2"><label class="fld">Nombre<input name="nombre" required maxlength="120" value="${esc(user?.nombre||'')}"></label><label class="fld">Correo institucional<input name="correo" required type="email" value="${esc(user?.correo||'')}"></label><label class="fld">Rol de Agencia<select name="rol">${roles.map(r=>`<option value="${r}" ${r===user?.rol?'selected':''}>${r==='SUPERADMIN'?'Superadmin de Agencia':r}</option>`).join('')}</select></label>${!user?`<label class="fld">${window.__DEMO__?'Contraseña de prueba':'Contraseña temporal'}<input name="clave" type="password" required minlength="12" autocomplete="new-password"></label>`:''}</div><fieldset class="tenant-choices"><legend>Subcuentas asignadas</legend>${AGORA_CONN.map(c=>`<label><input type="checkbox" name="tenant" value="${esc(c.id)}" ${(user?.tenants||[]).map(String).includes(String(c.id))?'checked':''}>${esc(c.name)}</label>`).join('')}</fieldset><p class="src">Los Superadmins pertenecen al equipo central de la Agencia y supervisan las subcuentas seleccionadas. Los administradores y usuarios de clientes se gestionan en sus respectivas subcuentas.</p><label class="fld"><span><input type="checkbox" name="activo" ${user?.activo===false?'':'checked'}> Usuario activo</span></label><p class="fld-err" role="status"></p><div class="form-ft"><button type="button" class="btn" data-close>Cancelar</button><button type="submit" class="btn btn-cta">Guardar usuario de agencia</button></div></form>`);
  const form=formHost.querySelector('form');form.onsubmit=async e=>{
    e.preventDefault();const f=new FormData(form),ids=f.getAll('tenant').map(Number),role=f.get('rol'),error=form.querySelector('.fld-err'),button=form.querySelector('[type=submit]');
    if(!ids.length){error.textContent='Selecciona al menos una subcuenta asignada.';return;}
    busy(button,true,'Guardando…');
    try{await agoraApi('agency/team',{method:user?'PUT':'POST',body:{id:user?.id,nombre:f.get('nombre'),correo:f.get('correo'),rol:role,tenants:ids,activo:f.has('activo'),...(!user?{clave:f.get('clave')}:{})}});GOV.team=null;closeModal();render();toast('Usuario de agencia guardado.');}
    catch(err){error.textContent=err.message;}finally{busy(button,false);}
  };
}
V.agencyTexts={
  render(){
    if(!esMaster())return agencyRouteDenied();
    return launcherFrame('agencia',`<div data-no-text-edit>${head('Master · Dueño','Editor de textos','Cambia el texto visible de la interfaz, sin modificar registros de clientes ni código.')}<section class="panel"><form id="text-editor"><label class="fld">Aplicar a<select name="scope"><option value="global">Todo el ecosistema</option>${AGORA_CONN.map(c=>`<option value="${esc(c.id)}">Solo ${esc(c.name)}</option>`).join('')}</select></label><label class="fld">Texto original exacto<textarea name="original" required maxlength="500" rows="2" placeholder="Por ejemplo: Todas las subcuentas"></textarea></label><label class="fld">Texto nuevo<textarea name="replacement" maxlength="2000" rows="3"></textarea></label><p class="src">Se modifica texto visible, nunca HTML ni scripts. La coincidencia debe ser exacta; puedes restablecer el texto original. Los cambios de una subcuenta prevalecen sobre los globales.</p><p class="fld-err" role="status"></p><div class="form-ft"><button class="btn" name="restore" type="submit" value="1">Restablecer original</button><button class="btn btn-cta" type="submit">Guardar texto</button></div></form></section></div>`);
  },mounted(root){const form=root.querySelector('#text-editor');if(!form)return;form.onsubmit=async e=>{e.preventDefault();const button=e.submitter;busy(button,true);try{await agoraApi('ui/texts',{method:button?.name==='restore'?'DELETE':'PUT',body:Object.fromEntries(new FormData(form))});await loadUiTexts();toast('Texto actualizado.');}catch(err){form.querySelector('.fld-err').textContent=err.message;}finally{busy(button,false)}};}
};
var AGENCY_AUDIT_LOGS = window.__DEMO__ ? [
  {id:'log_1',fecha:'2026-11-07 10:45:12',admin:'Dueño de Ágora',correo:'demo.agencia@agora.test',rolAdmin:'MASTER',accion:'subcuenta.aprobada',tipo:'Aprobación',entidad:'Nova Logistics SpA',codigo:'NOV-OPS',detalle:'Aprobación formal de alta y habilitación operativa.',anterior:'Pendiente',nuevo:'Activa',ip:'190.24.112.45'},
  {id:'log_2',fecha:'2026-11-07 09:20:05',admin:'Dueño de Ágora',correo:'demo.agencia@agora.test',rolAdmin:'MASTER',accion:'rol.cambiado',tipo:'Cambio de Rol',entidad:'Supervisor de Agencia',codigo:'super.agora@agora.test',detalle:'Promoción de privilegios directivos a nivel de Agencia.',anterior:'ADMIN',nuevo:'SUPERADMIN',ip:'190.24.112.45'},
  {id:'log_3',fecha:'2026-11-06 18:32:40',admin:'Supervisor de Agencia',correo:'super.agora@agora.test',rolAdmin:'SUPERADMIN',accion:'subcuenta.estado',tipo:'Estado',entidad:'Innova Market',codigo:'INN-RET',detalle:'Pausa preventiva de subcuenta por ajuste de facturación.',anterior:'Activa',nuevo:'Inactiva',ip:'186.91.43.12'},
  {id:'log_4',fecha:'2026-11-06 15:10:18',admin:'Dueño de Ágora',correo:'demo.agencia@agora.test',rolAdmin:'MASTER',accion:'subcuenta.creada',tipo:'Alta',entidad:'Salud Vital SpA',codigo:'SAL-VIT',detalle:'Creación de subcuenta con plan Enterprise (8 licencias).',anterior:'—',nuevo:'Pendiente',ip:'190.24.112.45'},
  {id:'log_5',fecha:'2026-11-05 16:44:00',admin:'Dueño de Ágora',correo:'demo.agencia@agora.test',rolAdmin:'MASTER',accion:'plan.asignado',tipo:'Plan',entidad:'StreamingNet',codigo:'STR-VEN',detalle:'Actualización de módulos activos y pase a Plan Comercial.',anterior:'Básico',nuevo:'Comercial',ip:'190.24.112.45'},
  {id:'log_6',fecha:'2026-11-05 11:15:33',admin:'Supervisor de Agencia',correo:'super.agora@agora.test',rolAdmin:'SUPERADMIN',accion:'usuario.creado',tipo:'Usuario',entidad:'Rosa Natalia Ortega',codigo:'rortega@asocim.org',detalle:'Alta de usuario administrativo asignado a subcuenta ASOCIM.',anterior:'—',nuevo:'EJECUTIVO',ip:'186.91.43.12'},
  {id:'log_7',fecha:'2026-11-04 14:02:11',admin:'Dueño de Ágora',correo:'demo.agencia@agora.test',rolAdmin:'MASTER',accion:'subcuenta.aprobada',tipo:'Aprobación',entidad:'ASOCIM · Admisiones',codigo:'ASO-ADM',detalle:'Aprobación de renovación anual y auditoría completada.',anterior:'Pendiente',nuevo:'Activa',ip:'190.24.112.45'}
] : [];

/* Agora New App · Consumos de la agencia: la misma pantalla de Ágora Mobile (assets/motor/consumption.js).
   Token de agencia y Company ID se escriben ahí y se guardan cifrados en el servidor. Solo dueños. */
V.agencyConsumos = {
  render() {
    if (!esSuperAdmin()) return agencyRouteDenied();
    return launcherFrame('agencia', head(AG_GOB_NOMBRE, 'Consumos', 'Lo que gasta cada subcuenta en la cuenta este mes y su plan. El token de agencia se escribe aquí y no vuelve a mostrarse.') + '<section class="panel cons-erp"><div id="cons-root" data-view="consumption"></div></section>');
  },
  mounted(root) {
    const box = root.querySelector('#cons-root'); if (!box) return;
    import('/assets/motor/consumption.js?v=2.50.15').then(m => m.renderConsumption(box)).catch(() => { box.innerHTML = '<p class="empty">No se pudo abrir Consumos. Recarga la página.</p>'; });
  },
};
/* 2.18.0 · Consolidado de la agencia: las mismas cifras en todas las subcuentas (lo arma assets/widgets.js). */
V.agencyConsolidado = {
  render() {
    if (!esSuperAdmin()) return agencyRouteDenied();
    return launcherFrame('agencia', head(AG_GOB_NOMBRE, 'Consolidado', 'Las mismas cifras en todas tus subcuentas, mes a mes. Cada subcuenta en su moneda; los totales no mezclan monedas.') + '<section class="panel" id="wg-consol"><p class="wg-motivo">Cargando…</p></section>');
  },
  mounted(root) { try { window.AgoraWidgets?.consolidado(root.querySelector('#wg-consol')); } catch (e) { console.warn('consolidado', e); } },
};
/* 2.18.15 · Accesos con código (pedido del usuario, solo dueños): quién pidió o usó un código de 6 dígitos, de qué subcuenta,
   desde qué IP y navegador. Nunca se ve el código (ni se guarda). Se conserva 6 meses. */
const ACC = {dias: 7, evento: '', q: '', datos: null};
const ACC_EV = {
  enviado: ['Código enviado', 'sc-gray'], reenviado: ['Pidió otro código', 'sc-gray'], correcto: ['Código correcto', 'sc-ok'],
  incorrecto: ['Código equivocado', 'sc-warn'], vencido: ['Código vencido o ya usado', 'sc-warn'], invalido: ['Código sin pedido válido', 'sc-bad'], no_enviado: ['No se pudo enviar', 'sc-bad'],
  sin_cuenta: ['Pidió cambiar la clave de un correo sin cuenta', 'sc-bad'], dueno_bloqueado: ['Pidió cambiar la clave de un dueño', 'sc-bad'],
};
function accNavegador(ua) {
  ua = String(ua || ''); if (!ua) return '—';
  const nav = /Edg\//.test(ua) ? 'Edge' : /OPR\/|Opera/.test(ua) ? 'Opera' : /SamsungBrowser/.test(ua) ? 'Samsung Internet' : /Firefox\//.test(ua) ? 'Firefox' : /Chrome\//.test(ua) ? 'Chrome' : /Safari\//.test(ua) ? 'Safari' : 'Otro navegador';
  const so = /iPhone/.test(ua) ? 'iPhone' : /iPad/.test(ua) ? 'iPad' : /Android/.test(ua) ? 'Android' : /Windows/.test(ua) ? 'Windows' : /Mac OS X|Macintosh/.test(ua) ? 'Mac' : /Linux/.test(ua) ? 'Linux' : '';
  return so ? `${nav} en ${so}` : nav;
}
async function accCargar() {
  const q = new URLSearchParams({dias: String(ACC.dias)}); if (ACC.evento) q.set('evento', ACC.evento); if (ACC.q) q.set('q', ACC.q);
  ACC.datos = await agoraApi('agency/accesos?' + q.toString());
}
V.agencyAccesos = {
  need: async () => { if (!window.__DEMO__) await accCargar(); },
  render() {
    if (!esSuperAdmin()) return agencyRouteDenied();
    const d = ACC.datos || {items: [], ips: []}, items = d.items || [];
    const fecha = iso => { const t = new Date(iso); return isNaN(t) ? '—' : t.toLocaleString('es-VE', {day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit'}); };
    const filtros = `<div class="acc-fil">
      <label class="fld acc-f"><span>Periodo</span><select data-acc-dias>${[[1, 'Últimas 24 horas'], [7, 'Últimos 7 días'], [30, 'Últimos 30 días'], [90, 'Últimos 90 días'], [180, 'Últimos 6 meses']].map(([v, t]) => `<option value="${v}" ${ACC.dias === v ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
      <label class="fld acc-f"><span>Qué pasó</span><select data-acc-ev><option value="">Todo</option>${Object.entries(ACC_EV).map(([k, [t]]) => `<option value="${k}" ${ACC.evento === k ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></label>
      <label class="fld acc-f acc-q"><span>Buscar</span><input type="search" data-acc-q value="${esc(ACC.q)}" placeholder="Persona, correo, subcuenta o IP" maxlength="80"></label>
    </div>`;
    const ips = (d.ips || []).length ? `<section class="panel acc-ips">${secH('shield', 'IP con más movimientos', 'Si una IP pide códigos de varias cuentas o se equivoca muchas veces, conviene revisarla.')}
      <ul class="acc-ip-l">${d.ips.map(x => `<li><button type="button" class="acc-ip" data-acc-ip="${esc(x.ip)}"><b>${esc(x.ip)}</b><span>${int(x.n)} ${x.n === 1 ? 'movimiento' : 'movimientos'} · ${int(x.cuentas)} ${x.cuentas === 1 ? 'cuenta' : 'cuentas'}${x.malos ? ` · <em class="${x.malos >= 3 ? 'acc-alerta' : ''}">${int(x.malos)} ${x.malos === 1 ? 'código equivocado' : 'códigos equivocados'}</em>` : ''}</span></button></li>`).join('')}</ul></section>` : '';
    const filas = items.map(r => { const [t, c] = ACC_EV[r.evento] || [r.evento, 'sc-gray'];
      return `<tr><td data-l="Fecha">${esc(fecha(r.fecha))}</td><td data-l="Persona"><b>${esc(r.nombre || r.correo || 'Sin identificar')}</b>${r.nombre && r.correo ? `<small class="acc-sub">${esc(r.correo)}</small>` : ''}</td>
        <td data-l="Subcuenta">${esc(r.subcuenta || '—')}</td><td data-l="Qué pasó"><span class="sc ${c}">${esc(t)}</span>${r.uso === 'reset' && !['sin_cuenta', 'dueno_bloqueado'].includes(r.evento) ? '<small class="acc-sub">Cambio de clave</small>' : ''}</td>
        <td data-l="IP"><button type="button" class="acc-ipb" data-acc-ip="${esc(r.ip)}" title="Ver todo lo de esta IP">${esc(r.ip || '—')}</button></td><td data-l="Navegador">${esc(accNavegador(r.navegador))}</td></tr>`; }).join('');
    const tabla = items.length ? `<div class="tw acc-tw"><table><thead><tr><th>Fecha</th><th>Persona</th><th>Subcuenta</th><th>Qué pasó</th><th>IP</th><th>Navegador</th></tr></thead><tbody>${filas}</tbody></table></div>${d.mas ? '<p class="acc-mas">Se muestran los 300 más recientes. Acota el periodo o busca para ver otros.</p>' : ''}`
      : `<p class="empty empty-sobrio">No hay pedidos de código en este periodo${ACC.evento || ACC.q ? ' con este filtro' : ''}.</p>`;
    return launcherFrame('agencia', head(AG_GOB_NOMBRE, 'Accesos con código', '') + filtros + ips + `<section class="panel acc-lista">${secH('team', 'Pedidos y usos de código', 'Nunca se muestra el código. Se guardan 6 meses.')}${tabla}</section>`);
  },
  mounted(root) {
    let t = 0;
    const ir = async () => { const enQ = document.activeElement?.matches?.('[data-acc-q]'); try { await accCargar(); } catch (x) { toast(x.message); } repaint();
      if (enQ) { const n = document.querySelector('[data-acc-q]'); if (n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); } } };
    root.querySelector('[data-acc-dias]')?.addEventListener('change', e => { ACC.dias = +e.target.value; ir(); });
    root.querySelector('[data-acc-ev]')?.addEventListener('change', e => { ACC.evento = e.target.value; ir(); });
    const q = root.querySelector('[data-acc-q]');
    q?.addEventListener('input', () => { clearTimeout(t); t = setTimeout(() => { ACC.q = q.value.trim(); ir(); }, 450); });
    root.querySelectorAll('[data-acc-ip]').forEach(b => b.onclick = () => { ACC.q = b.dataset.accIp; ir(); });
  },
};
/* 2.19.0 · Reportar un problema (cualquier persona con sesión). Manda su texto, la pantalla, la versión y los últimos
   errores que vio este navegador (código y referencia, de AgoraDiag). Nada de claves, tokens ni datos de clientes. */
function reportarProblema() {
  const D = window.AgoraDiag, extra = D ? D.paraReporte() : {errores: [], lentas: [], pantalla: location.pathname, dispositivo: ''};
  const hora = iso => { const t = new Date(iso); return isNaN(t) ? '' : t.toLocaleTimeString('es-VE', {hour: 'numeric', minute: '2-digit'}); };
  const lista = extra.errores.length ? `<p class="rp-l">Se adjuntan los últimos errores de esta pantalla:</p><ul class="rp-err">${extra.errores.slice(-6).reverse().map(e => `<li><b>${esc(e.codigo)}</b><span>${esc(e.mensaje || '')}</span><small>${esc(hora(e.hora))}${e.referencia ? ` · ref. ${esc(e.referencia)}` : ''}</small></li>`).join('')}</ul>`
    : '<p class="rp-l">No se vio ningún error en esta pantalla. Cuéntanos qué pasó.</p>';
  const s = openModal(modalHead('Reportar un problema', 'Lo recibe quien administra Ágora. Van la pantalla, la versión y los errores que viste; nunca tus claves ni datos de clientes.') + `<div class="rp">
    <label class="fld">¿Qué pasó?<textarea name="descripcion" rows="4" maxlength="1000" placeholder="Por ejemplo: al guardar la venta salió un error y no se guardó."></textarea></label>
    ${lista}<p class="fld-err" role="alert"></p>
    <div class="form-ft"><button class="btn" type="button" data-close>Cancelar</button><button class="btn btn-cta" type="button" data-rp-ok>${icon('send')}Enviar reporte</button></div></div>`);
  s.querySelector('[data-rp-ok]').onclick = async e => {
    const b = e.currentTarget, err = s.querySelector('.fld-err'); busy(b, true, 'Enviando…');
    try {
      const r = await agoraApi('reportes', {method: 'POST', body: {descripcion: s.querySelector('[name=descripcion]').value, pantalla: extra.pantalla, version: APP_VERSION_ACTUAL(), dispositivo: extra.dispositivo, errores: extra.errores, lentas: extra.lentas}});
      closeModal(); toast(`Reporte enviado (${r.referencia}). Gracias.`);
    } catch (x) { busy(b, false); err.textContent = x.message; }
  };
}
/* 2.23.0 · «Enviar reporte» en el propio mensaje de error (pedido del usuario). Si un mensaje que aparece en pantalla corresponde a una
   falla registrada por diagnostico.js en los últimos 30 s (con su código), se le pone al lado un botón que manda el reporte de una vez,
   con lo mismo que «Reportar un problema» (pantalla, versión, últimos errores con código y referencia, consultas lentas), sin pedir texto.
   No sale en la entrada (sin sesión), en un 401, en avisos que escribe la pantalla sin falla detrás (validaciones) ni dentro de la propia
   ventana de reporte. Mira las cajas de error conocidas y cualquier texto corto que acabe de cambiar (también en las pantallas de la Bandeja). */
const RP_FRASES = [/No se pudo mostrar esta información/, /No se pudo completar/, /Sin conexión/];
const RP_ENVIADOS = new Map();
const rpNorm = t => String(t || '').replace(/\s+/g, ' ').trim().toLowerCase();
function rpError(txt) {
  const D = window.AgoraDiag; if (!D || !txt) return null;
  const t = rpNorm(txt), ahora = Date.now();
  const rec = D.errores.filter(e => ahora - Date.parse(e.hora) < 30000 && e.status !== 401 && !/^\/?entrar/.test(e.ruta || ''));
  for (let i = rec.length - 1; i >= 0; i--) { const m = rpNorm(rec[i].mensaje); if (m.length >= 6 && m !== 'respuesta sin detalle' && (t.includes(m) || (t.length >= 12 && m.includes(t)))) return rec[i]; }
  if (rec.length && RP_FRASES.some(r => r.test(txt))) return rec[rec.length - 1];
  return null;
}
function rpTexto(el) { let t = ''; el.childNodes.forEach(n => { if (!(n.nodeType === 1 && n.matches('[data-rp-auto], .rp-ok'))) t += n.textContent; }); return t.trim(); }
function rpPoner(el) {
  if (!ME || !el.isConnected || el.querySelector('[data-rp-auto], .rp-ok') || el.closest('.rp, #lg, [data-rp-no]')) return;
  const txt = rpTexto(el); if (!txt || txt.length > 400) return;
  const e = rpError(txt); if (!e) return;
  const clave = e.referencia || e.codigo + '|' + e.hora, ya = RP_ENVIADOS.get(clave);
  /* 2.41.0 · un solo botón por error en cada zona (el motor de redundancias encontró dos: el aviso y su contenedor) */
  const zona = el.id === 'toast' ? el : (el.closest('#layer .modal, main, #layer') || document);
  if ([...zona.querySelectorAll('[data-rp-clave], .rp-ok')].some(x => x.dataset.rpClave === clave || x.contains(el) || el.contains(x) || x.parentElement?.contains(el) || el.contains(x.parentElement))) return;
  el.insertAdjacentHTML('beforeend', ya ? ` <span class="rp-ok">Reporte enviado · ${esc(ya)}</span>` : ` <button type="button" class="rp-auto" data-rp-auto data-rp-clave="${esc(clave)}">${icon('send')}Enviar reporte</button>`);
  if (el.id === 'toast') { clearTimeout(toastT); el.classList.add('on'); toastT = setTimeout(() => el.classList.remove('on'), 8000); }
}
async function rpEnviar(b) {
  const el = b.parentElement, D = window.AgoraDiag, extra = D ? D.paraReporte() : {errores: [], lentas: [], pantalla: location.pathname, dispositivo: ''};
  b.disabled = true; b.lastChild.textContent = 'Enviando…';
  try {
    const r = await agoraApi('reportes', {method: 'POST', body: {descripcion: `Enviado desde el mensaje de error: «${rpTexto(el).slice(0, 400)}»`, pantalla: extra.pantalla, version: APP_VERSION_ACTUAL(), dispositivo: extra.dispositivo, errores: extra.errores, lentas: extra.lentas}});
    RP_ENVIADOS.set(b.dataset.rpClave, r.referencia);
    document.querySelectorAll(`[data-rp-auto][data-rp-clave="${CSS.escape(b.dataset.rpClave)}"]`).forEach(x => x.outerHTML = `<span class="rp-ok">Reporte enviado · ${esc(r.referencia)}</span>`);
  } catch (x) { b.disabled = false; b.lastChild.textContent = 'No se pudo enviar. Reintentar'; }
}
function rpVigilar() {
  if (rpVigilar.ya) return; rpVigilar.ya = true;
  document.addEventListener('click', e => { const b = e.target.closest('[data-rp-auto]'); if (b) { e.preventDefault(); e.stopPropagation(); rpEnviar(b); } }, true);
  let pend = new Set(), cola = 0; const recientes = new Map(); // textos que cambiaron hace menos de 3 s: se miran otra vez si el error llega después
  const revisar = () => {
    cola = 0; if (!ME || !window.AgoraDiag?.errores.length) { pend.clear(); return; }
    document.querySelectorAll('.fld-err, [role=alert], .panel .empty, [id$=feedback], #toast').forEach(rpPoner);
    const ahora = Date.now(); pend.forEach(el => recientes.set(el, ahora));
    recientes.forEach((t, el) => { if (ahora - t > 3000 || !el.isConnected) { recientes.delete(el); return; } if (el.nodeType === 1 && el.children.length <= 3 && !el.matches('main, body, #app, #layer, nav, ul, ol, table, tbody, tr, select, option, button, a, input, textarea')) rpPoner(el); });
    pend.clear();
  };
  // El error se registra a veces un instante después de que la pantalla escribió el mensaje: al registrarse, se vuelve a mirar.
  addEventListener('agora:error', () => { if (!cola) cola = requestAnimationFrame(revisar); });
  new MutationObserver(ms => {
    for (const m of ms) { const t = m.type === 'characterData' ? m.target.parentElement : m.target; if (t && !t.closest('[data-rp-auto], .rp-ok')) pend.add(t); }
    if (!cola) cola = requestAnimationFrame(revisar);
  }).observe(document.body, {childList: true, subtree: true, characterData: true});
}
function APP_VERSION_ACTUAL() { const m = document.querySelector('script[src*="agora-app.js"]')?.getAttribute('src')?.match(/v=([\d.]+)/); return m ? m[1] : ''; }

/* 2.19.0 · Agencia → Errores y reportes (solo dueños): los reportes del equipo con sus errores y, si coinciden por referencia,
   el error del servidor que los causó; los errores del servidor; y el diccionario (cada código con su razón y qué hacer). */
const ERR = {pest: 'reportes', dias: 7, q: '', estado: '', datos: null, dic: null};
async function errCargar() {
  const q = new URLSearchParams({dias: String(ERR.dias)}); if (ERR.q) q.set('q', ERR.q); if (ERR.estado) q.set('estado', ERR.estado);
  ERR.datos = await agoraApi('agency/errores?' + q.toString());
  if (ERR.pest === 'diccionario' && !ERR.dic) ERR.dic = await agoraApi('agency/errores/diccionario');
}
const ERR_EST = {nuevo: ['Nuevo', 'sc-warn'], revisado: ['Revisado', 'sc-gray'], resuelto: ['Resuelto', 'sc-ok']};
V.agencyErrores = {
  need: async () => { if (!window.__DEMO__) await errCargar(); },
  render() {
    if (!esSuperAdmin()) return agencyRouteDenied();
    const d = ERR.datos || {resumen: {}, reportes: [], errores: []}, r = d.resumen || {};
    const fecha = iso => { const t = new Date(iso); return isNaN(t) ? '—' : t.toLocaleString('es-VE', {day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit'}); };
    const quien = x => `${esc(x.nombre || x.correo || 'Sin identificar')}${x.subcuenta ? ` · ${esc(x.subcuenta)}` : ''}`;
    const cod = e => `<span class="er-cod" title="${esc(e.explicacion?.titulo || '')}">${esc(e.codigo)}</span>`;
    const expl = x => x ? `<p class="er-razon"><b>${esc(x.titulo)}.</b> ${esc(x.razon)}${x.hacer ? ` <span>Qué hacer: ${esc(x.hacer)}</span>` : ''}</p>` : '';
    const tec = l => l?.tecnico ? `<details class="er-tec"><summary>Detalle técnico</summary><code>${esc(l.tecnico)}</code></details>` : '';
    const resumen = `<div class="agency-kpis er-res">
      <div><small>Reportes nuevos</small><strong>${int(r.reportesNuevos || 0)}</strong><span class="src">Sin revisar</span></div>
      <div><small>Errores</small><strong>${int(r.errores || 0)}</strong><span class="src">En el periodo</span></div>
      <div><small>Errores del servidor</small><strong style="color:${r.graves ? 'var(--bad, #b42318)' : 'inherit'}">${int(r.graves || 0)}</strong><span class="src">Los que hay que revisar primero</span></div>
      <div><small>El más frecuente</small><strong class="er-top">${esc(r.frecuentes?.[0]?.codigo || '—')}</strong><span class="src">${esc(r.frecuentes?.[0] ? `${r.frecuentes[0].titulo} · ${int(r.frecuentes[0].n)} veces` : 'Sin errores')}</span></div></div>`;
    const tabs = `<div class="er-tabs" role="tablist">${[['reportes', 'Reportes del equipo'], ['servidor', 'Errores'], ['diccionario', 'Diccionario']].map(([k, t]) => `<button type="button" role="tab" class="er-tab ${ERR.pest === k ? 'on' : ''}" aria-selected="${ERR.pest === k}" data-er-pest="${k}">${t}</button>`).join('')}</div>`;
    const filtros = ERR.pest === 'diccionario' ? '' : `<div class="acc-fil">
      <label class="fld acc-f"><span>Periodo</span><select data-er-dias>${[[1, 'Últimas 24 horas'], [7, 'Últimos 7 días'], [30, 'Últimos 30 días'], [90, 'Últimos 90 días'], [180, 'Últimos 6 meses']].map(([v, t]) => `<option value="${v}" ${ERR.dias === v ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
      ${ERR.pest === 'reportes' ? `<label class="fld acc-f"><span>Estado</span><select data-er-estado><option value="">Todos</option>${Object.entries(ERR_EST).map(([k, [t]]) => `<option value="${k}" ${ERR.estado === k ? 'selected' : ''}>${t}</option>`).join('')}</select></label>` : ''}
      <label class="fld acc-f acc-q"><span>Buscar</span><input type="search" data-er-q value="${esc(ERR.q)}" placeholder="Código, referencia, persona, subcuenta o pantalla" maxlength="80"></label></div>`;
    let cuerpo = '';
    if (ERR.pest === 'reportes') {
      cuerpo = (d.reportes || []).length ? (d.reportes || []).map(x => `<article class="panel er-rep">
        <header class="er-rep-h"><div><b>${esc(x.referencia)}</b> · ${esc(fecha(x.fecha))}<p>${quien(x)}${x.pantalla ? ` · en <code>${esc(x.pantalla)}</code>` : ''}</p></div>
          <label class="er-est"><select data-er-rep="${x.id}" aria-label="Estado del reporte">${Object.entries(ERR_EST).map(([k, [t]]) => `<option value="${k}" ${x.estado === k ? 'selected' : ''}>${t}</option>`).join('')}</select></label></header>
        ${x.descripcion ? `<p class="er-desc">${esc(x.descripcion)}</p>` : '<p class="er-desc er-vacio">Sin descripción.</p>'}
        ${x.errores.length ? `<ul class="er-lista">${x.errores.map(e => `<li>${cod(e)}<div><span>${esc(e.mensaje || '')}</span>${expl(e.explicacion)}
          ${e.referencia ? `<small>Referencia ${esc(e.referencia)} · ${e.servidor ? '<b class="er-ok">coincide con un error guardado en el servidor</b>' : 'sin error guardado en el servidor'}</small>` : ''}
          ${e.servidor ? `<div class="er-match"><small>${esc(e.servidor.metodo)} <code>${esc(e.servidor.ruta)}</code> · ${esc(fecha(e.servidor.fecha))} · IP ${esc(e.servidor.ip || '—')}</small>${tec(e.servidor)}</div>` : ''}</div></li>`).join('')}</ul>` : ''}
        ${x.lentas?.length ? `<p class="er-lentas">Consultas lentas: ${x.lentas.map(l => `<code>${esc(l.ruta)}</code> ${int(l.ms)} ms`).join(' · ')}</p>` : ''}
        <p class="er-pie">Versión ${esc(x.version || '—')} · ${esc(x.dispositivo || '—')} · IP ${esc(x.ip || '—')}</p></article>`).join('') + (d.masReportes ? '<p class="acc-mas">Se muestran los 100 más recientes.</p>' : '')
        : `<p class="empty empty-sobrio">No hay reportes en este periodo${ERR.q || ERR.estado ? ' con este filtro' : ''}.</p>`;
    } else if (ERR.pest === 'servidor') {
      const errs = d.errores || [];
      cuerpo = errs.length ? `<section class="panel"><div class="tw acc-tw"><table><thead><tr><th>Fecha</th><th>Código</th><th>Qué pasó</th><th>Dónde</th><th>Persona</th><th>Referencia</th></tr></thead><tbody>${errs.map(e => `<tr>
        <td data-l="Fecha">${esc(fecha(e.fecha))}</td><td data-l="Código">${cod(e)}<small class="acc-sub">${esc(e.explicacion?.titulo || '')}</small></td>
        <td data-l="Qué pasó">${esc(e.mensaje)}${tec(e)}</td><td data-l="Dónde"><code>${esc(e.metodo)} ${esc(e.ruta)}</code></td>
        <td data-l="Persona">${quien(e)}</td><td data-l="Referencia"><button type="button" class="acc-ipb" data-er-ref="${esc(e.referencia)}">${esc(e.referencia)}</button></td></tr>`).join('')}</tbody></table></div>${d.masErrores ? '<p class="acc-mas">Se muestran los 200 más recientes.</p>' : ''}</section>`
        : `<p class="empty empty-sobrio">No hay errores en este periodo${ERR.q ? ' con este filtro' : ''}.</p>`;
    } else {
      const dic = ERR.dic || {areas: [], tipos: [], especificos: []};
      const tabla = (t, filas) => `<section class="panel">${secH('info', t)}<div class="tw acc-tw"><table><thead><tr><th>Código</th><th>Qué es</th><th>Razón</th><th>Qué hacer</th></tr></thead><tbody>${filas.map(f => `<tr><td data-l="Código"><span class="er-cod">${esc(f.codigo)}</span></td><td data-l="Qué es">${esc(f.titulo)}</td><td data-l="Razón">${esc(f.razon)}</td><td data-l="Qué hacer">${esc(f.hacer)}</td></tr>`).join('')}</tbody></table></div></section>`;
      cuerpo = `<section class="panel">${secH('info', 'Cómo se lee un código', 'AG-ÁREA-NNN: el área es la parte de Ágora donde pasó; NNN, el tipo de fallo; una letra al final indica un error concreto.')}
        <ul class="er-areas">${dic.areas.map(a => `<li><b>${esc(a.area)}</b><span>${esc(a.nombre)}</span></li>`).join('')}</ul></section>
        ${tabla('Errores concretos', dic.especificos)}${tabla('Tipos de fallo', dic.tipos)}`;
    }
    return launcherFrame('agencia', head(AG_GOB_NOMBRE, 'Errores y reportes', '') + resumen + tabs + filtros + cuerpo);
  },
  mounted(root) {
    let t = 0;
    const ir = async () => { const enQ = document.activeElement?.matches?.('[data-er-q]'); try { await errCargar(); } catch (x) { toast(x.message); } repaint();
      if (enQ) { const n = document.querySelector('[data-er-q]'); if (n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); } } };
    root.querySelectorAll('[data-er-pest]').forEach(b => b.onclick = () => { ERR.pest = b.dataset.erPest; ir(); });
    root.querySelector('[data-er-dias]')?.addEventListener('change', e => { ERR.dias = +e.target.value; ir(); });
    root.querySelector('[data-er-estado]')?.addEventListener('change', e => { ERR.estado = e.target.value; ir(); });
    const q = root.querySelector('[data-er-q]');
    q?.addEventListener('input', () => { clearTimeout(t); t = setTimeout(() => { ERR.q = q.value.trim(); ir(); }, 450); });
    root.querySelectorAll('[data-er-ref]').forEach(b => b.onclick = () => { ERR.q = b.dataset.erRef; ERR.pest = 'reportes'; ir(); });
    root.querySelectorAll('[data-er-rep]').forEach(sel => sel.onchange = async () => {
      try { await agoraApi('agency/errores/reporte', {method: 'PUT', body: {id: +sel.dataset.erRep, estado: sel.value}}); toast('Reporte actualizado.'); await errCargar(); repaint(); } catch (x) { toast(x.message); }
    });
  },
};
V.agencyActivity = {
  need:async()=>{if(!window.__DEMO__){const d=await agoraApi('agency/activity');AGENCY_AUDIT_LOGS=d.items||[];}},
  render() {
    if(!esSuperAdmin()) return agencyRouteDenied();
    const logs = AGENCY_AUDIT_LOGS;
    const approvals = logs.filter(l => l.accion === 'subcuenta.aprobada').length;
    const roleChanges = logs.filter(l => l.accion === 'rol.cambiado').length;
    const total = logs.length;

    const kpis = `
      <div class="agency-kpis" style="margin-top:0;margin-bottom:20px">
        <div><small>Eventos de Auditoría</small><strong>${total}</strong><span class="src">Acciones administrativas</span></div>
        <div><small>Aprobaciones de Subcuenta</small><strong style="color:var(--brand)">${approvals}</strong><span class="src">Altas y validaciones</span></div>
        <div><small>Modificaciones de Rol</small><strong style="color:#d97706">${roleChanges}</strong><span class="src">Permisos directivos</span></div>
      </div>
    `;

    const filterBar = `
      <div class="agency-filter-bar" style="margin-bottom:14px">
        <div class="agency-search-wrap">
          <span class="search-in">${icon('search')}<input type="search" id="activity-search" placeholder="Buscar por administrador, subcuenta o acción…" autocomplete="off" aria-label="Buscar en log"></span>
        </div>
        <div class="agency-status-filters" role="group" aria-label="Filtro rápido por tipo de acción">
          <button type="button" class="agency-status-btn is-active" data-act-filter="all">Todos <span class="agency-filter-count">${total}</span></button>
          <button type="button" class="agency-status-btn" data-act-filter="aprobada">Aprobaciones <span class="agency-filter-count">${approvals}</span></button>
          <button type="button" class="agency-status-btn" data-act-filter="rol">Cambios de Rol <span class="agency-filter-count">${roleChanges}</span></button>
          <button type="button" class="agency-status-btn" data-act-filter="subcuenta">Subcuentas</button>
        </div>
      </div>
    `;

    const tableRows = logs.map(l => `
      <tr class="activity-row" data-type="${esc(l.accion)}" data-text="${esc((l.admin + ' ' + l.correo + ' ' + l.entidad + ' ' + l.codigo + ' ' + l.detalle + ' ' + l.tipo).toLowerCase())}">
        <td style="font-family:ui-monospace,monospace;font-size:11px;white-space:nowrap;color:var(--muted)">${esc(l.fecha)}</td>
        <td><b>${esc(l.admin)}</b><br><small style="color:var(--muted)">${esc(l.correo)}</small> <span class="sc ${l.rolAdmin==='MASTER'?'sc-brand':'sc-info'}" style="font-size:9.5px;padding:1px 5px">${esc(l.rolAdmin)}</span></td>
        <td><span class="sc ${l.tipo==='Aprobación'?'sc-success':(l.tipo==='Cambio de Rol'?'sc-warning':'sc-info')}">${esc(l.tipo)}</span></td>
        <td><b>${esc(l.entidad)}</b><br><small style="font-family:monospace;color:var(--muted)">${esc(l.codigo)}</small></td>
        <td>${esc(l.detalle)}<br><small style="color:var(--muted)">Estado: <s>${esc(l.anterior)}</s> → <b>${esc(l.nuevo)}</b></small></td>
        <td style="font-family:ui-monospace,monospace;font-size:11px;color:var(--muted)">${esc(l.ip)}</td>
      </tr>
    `).join('');

    const emptyNotice = `<p class="agency-filter-empty" id="activity-empty" hidden>No hay registros de auditoría que coincidan con la búsqueda.<br><button type="button" class="btn btn-sm" id="activity-reset" style="margin-top:8px">Restablecer filtros</button></p>`;

    const table = `<div class="tw"><table><thead><tr><th>Fecha y Hora</th><th>Administrador</th><th>Acción</th><th>Subcuenta / Destino</th><th>Detalle del Cambio</th><th>IP Origen</th></tr></thead><tbody id="activity-tbody">${tableRows}</tbody></table></div>${emptyNotice}`;

    const acts = `<button type="button" class="btn" id="activity-export">${icon('invoice')}Exportar CSV</button><button type="button" class="btn btn-cta" id="activity-refresh">${icon('receipt')}Actualizar</button>`;

    return launcherFrame('agencia', head(AG_GOB_NOMBRE, 'Registro de actividad', 'Todo lo que hacen los administradores de la agencia queda anotado aquí y no se puede borrar: aprobaciones de subcuentas, cambios de rol y licencias.', acts) + `<section class="panel pf-sec">${secH('shield','Movimientos','Filtra por tipo o busca por persona, subcuenta o detalle. Toca un movimiento para ver qué cambió.')}${kpis}${filterBar}${table}</section>`);
  },
  mounted(root) {
    const searchInput = root.querySelector('#activity-search');
    const filterBtns = root.querySelectorAll('[data-act-filter]');
    const rows = root.querySelectorAll('.activity-row');
    const emptyNotice = root.querySelector('#activity-empty');
    const resetBtn = root.querySelector('#activity-reset');
    const exportBtn = root.querySelector('#activity-export');
    const refreshBtn = root.querySelector('#activity-refresh');

    let currentFilter = 'all';
    let currentQuery = '';

    const applyFilters = () => {
      let visible = 0;
      rows.forEach(r => {
        const type = r.dataset.type || '';
        const text = r.dataset.text || '';

        let matchType = true;
        if (currentFilter === 'aprobada') matchType = type.includes('aprobada');
        else if (currentFilter === 'rol') matchType = type.includes('rol');
        else if (currentFilter === 'subcuenta') matchType = type.includes('subcuenta');

        const matchQuery = !currentQuery || text.includes(currentQuery);

        if (matchType && matchQuery) {
          r.style.display = '';
          visible++;
        } else {
          r.style.display = 'none';
        }
      });

      if (emptyNotice) emptyNotice.hidden = visible > 0;
    };

    if (searchInput) {
      searchInput.addEventListener('input', e => {
        currentQuery = (e.target.value || '').trim().toLowerCase();
        applyFilters();
      });
    }

    filterBtns.forEach(b => {
      b.addEventListener('click', () => {
        filterBtns.forEach(x => x.classList.remove('is-active'));
        b.classList.add('is-active');
        currentFilter = b.dataset.actFilter || 'all';
        applyFilters();
      });
    });

    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        if (searchInput) searchInput.value = '';
        currentQuery = '';
        filterBtns.forEach(b => b.classList.toggle('is-active', b.dataset.actFilter === 'all'));
        currentFilter = 'all';
        applyFilters();
      });
    }

    if (exportBtn) {
      exportBtn.addEventListener('click', () => {
        const csvRows = [
          ['Fecha', 'Administrador', 'Correo', 'Rol Admin', 'Accion', 'Tipo', 'Entidad', 'Codigo', 'Detalle', 'Estado Anterior', 'Estado Nuevo', 'IP'],
          ...AGENCY_AUDIT_LOGS.map(l => [
            l.fecha, l.admin, l.correo, l.rolAdmin, l.accion, l.tipo, l.entidad, l.codigo, l.detalle, l.anterior, l.nuevo, l.ip
          ])
        ];
        bajarCsv('log-actividad-agencia-' + (new Date().toISOString().slice(0,10)) + '.csv', csvRows);
        toast('Registro de actividad exportado en CSV.');
      });
    }

    if (refreshBtn) {
      refreshBtn.addEventListener('click', () => {
        toast('Registro de actividad actualizado.');
        render();
      });
    }
  }
};

V.agencyStudio={
  need:async()=>{if(!esSuperAdmin())return;const d=await agoraApi('agency/studio');if(!Array.isArray(d.items)||typeof d.configured!=='boolean')throw new Error('Falta conectar el servicio de Estudio IA.');GOV.studio=d;},
  render(){
    if(!esSuperAdmin())return agencyRouteDenied();
    const data=GOV.studio;
    return launcherFrame('agencia',head('Desarrollo por subcuenta','Estudio IA','Prepara una solicitud para una única subcuenta y revisa su alcance antes de conectar el servicio.')+`<section class="panel"><p class="integration-notice">${data?.configured?'Servicio configurado: revisa su estado en el servidor.':'Sin conexión a IA: se guardan borradores; no se genera, ejecuta ni publica código.'}</p><form id="studio-request"><label class="fld">Subcuenta destino<select name="tenantId" required><option value="">Seleccionar…</option>${AGORA_CONN.map(c=>`<option value="${esc(c.id)}">${esc(c.name)}</option>`).join('')}</select></label><label class="fld">Cambio solicitado<textarea name="prompt" rows="5" minlength="10" maxlength="8000" required placeholder="Describe el módulo, el cambio y cómo comprobarlo en esta subcuenta."></textarea></label><p class="src">Flujo previsto: borrador → propuesta de cambios → pruebas aisladas → revisión → publicación por subcuenta → reversión disponible. El núcleo compartido queda fuera del alcance de una solicitud local.</p><p class="fld-err" role="status"></p><button type="submit" class="btn btn-cta">Guardar solicitud</button><button class="btn" type="button" disabled title="Requiere el worker y un entorno de pruebas configurados">Ejecutar pruebas</button><button class="btn" type="button" disabled title="Requiere revisión, versión y destino de publicación">Publicar</button></form></section><section class="panel"><h2>Solicitudes</h2>${!data?loading():data.items?.length?data.items.map(j=>`<article class="studio-job"><b>${esc(AGORA_CONN.find(c=>Number(c.id)===Number(j.tenantId))?.name||j.tenantId)}</b><span class="sc sc-info">${esc(j.status)}</span><p>${esc(j.prompt)}</p><small>${esc(j.createdAt)}</small></article>`).join(''):'<p class="src">No hay solicitudes registradas.</p>'}</section>`);
  },mounted(root){const form=root.querySelector('#studio-request');if(!form)return;form.onsubmit=async e=>{e.preventDefault();const button=form.querySelector('[type=submit]');busy(button,true);try{await agoraApi('agency/studio',{method:'POST',body:Object.fromEntries(new FormData(form))});GOV.studio=null;render();toast('Borrador registrado. No se ejecutó código.');}catch(err){form.querySelector('.fld-err').textContent=err.message;}finally{busy(button,false)}};}
};

function syncAgencyRail(){
 const layout=document.querySelector('.launch-layout:has(.launch-rail)');
 if(!layout || innerWidth<=760)return;
 const rect=layout.getBoundingClientRect(), width=parseFloat(getComputedStyle(layout).gridTemplateColumns);
 layout.style.setProperty('--agency-rail-left',rect.left+'px');
 layout.style.setProperty('--agency-rail-width',width+'px');
 layout.style.setProperty('--agency-rail-top',Math.max(12,(document.querySelector('#tb')?.getBoundingClientRect().bottom||64)+12)+'px');
}
window.addEventListener('resize',syncAgencyRail);

// Los módulos cargados de forma asíncrona reciben también las etiquetas del Master.
let uiTextFrame=0;
const uiTextObserver=new MutationObserver(()=>{
 if(uiTextFrame)return;
 uiTextFrame=requestAnimationFrame(()=>{uiTextFrame=0;applyUiTexts();});
});
uiTextObserver.observe(document.body,{subtree:true,childList:true,characterData:true});
/* Estudio: archivos editables y datos en un espacio local por persona/subcuenta. */
const STUDIO = {tenant:'',tab:'codigo',selected:'',identity:'',work:null};
const STUDIO_EXT=/\.(html?|css|js|ts|jsx|tsx|php|sql|json|csv|txt|md|svg)$/i;
function studioPath(value){
 const name=String(value||'').trim();
 if(!name || name.length>180 || name.startsWith('/') || name.includes('\\') || name.split('/').some(p=>!p||p==='.'||p==='..'||p.startsWith('.')) || !STUDIO_EXT.test(name))throw new Error('Usa una ruta relativa, sin carpetas ocultas, y una extensión de código, JSON, CSV o texto.');
 return name;
}
function studioAllowed(id){return esSuperAdmin()&&AGORA_CONN.some(c=>String(c.id)===String(id));}
function studioKey(){if(!studioAllowed(STUDIO.tenant))throw new Error('Selecciona una subcuenta asignada.');return 'agora:studio:v1:'+String(ME.id)+':'+STUDIO.tenant;}
function studioLoad(){
 const key=studioKey();
 if(STUDIO.identity===key&&STUDIO.work)return STUDIO.work;
 let work={files:[],data:null};
 try{const saved=localStorage.getItem(key);if(saved)work=studioValidateBundle(JSON.parse(saved));}catch{toast('No se pudo recuperar el espacio local. Puedes importar una copia exportada.');}
 STUDIO.identity=key;STUDIO.work=work;STUDIO.selected='';return work;
}
function studioValidateBundle(raw){
 if(!raw||!Array.isArray(raw.files)||raw.files.length>40)throw new Error('Paquete inválido: máximo 40 archivos.');
 const seen=new Set();let total=0;
 const files=raw.files.map(f=>{const path=studioPath(f.path);if(seen.has(path)||typeof f.content!=='string'||f.content.length>500000)throw new Error('Archivo duplicado o demasiado grande.');seen.add(path);total+=f.content.length;return {path,content:f.content};});
 if(total>2000000)throw new Error('El espacio supera 2 MB de texto.');
 const data=raw.data==null?null:studioData(raw.data);
 return {files,data};
}
function studioSave(work){const valid=studioValidateBundle(work);const key=studioKey();localStorage.setItem(key,JSON.stringify(valid));STUDIO.work=valid;STUDIO.identity=key;}
function studioCSV(text){
 const rows=[];let row=[],cell='',quoted=false,after=false;
 text=text.replace(/^\uFEFF/,'');
 for(let i=0;i<text.length;i++){
  const c=text[i];
  if(quoted){if(c==='"'){if(text[i+1]==='"'){cell+='"';i++;}else{quoted=false;after=true;}}else cell+=c;continue;}
  if(after && c!==','&&c!=='\r'&&c!=='\n')throw new Error('CSV inválido después de una comilla.');
  if(c==='"'){if(cell)throw new Error('CSV: comilla inesperada.');quoted=true;}
  else if(c===','){row.push(cell);cell='';after=false;}
  else if(c==='\n'||c==='\r'){if(c==='\r'&&text[i+1]==='\n')i++;row.push(cell);rows.push(row);row=[];cell='';after=false;}
  else cell+=c;
 }
 if(quoted)throw new Error('CSV: faltan comillas de cierre.');
 if(cell||row.length||after){row.push(cell);rows.push(row);}
 if(rows.length<2)throw new Error('CSV: incluye encabezados y al menos una fila.');
 const headers=rows.shift();if(headers.some(h=>!h.trim())||new Set(headers).size!==headers.length)throw new Error('CSV: encabezados vacíos o duplicados.');
 return rows.map(r=>{if(r.length!==headers.length)throw new Error('CSV: las filas tienen distinta cantidad de columnas.');return Object.fromEntries(headers.map((h,i)=>[h,r[i]]));});
}
function studioData(rows){
 if(!Array.isArray(rows)||rows.length>5000||rows.some(r=>!r||Array.isArray(r)||typeof r!=='object'))throw new Error('Usa un arreglo JSON de objetos, con máximo 5000 filas.');
 const keys=new Set();for(const r of rows)for(const [k,v] of Object.entries(r)){keys.add(k);if(v!==null&&typeof v==='object')throw new Error('Los datos deben ser tabulares, sin objetos anidados.');}
 if(keys.size>60||JSON.stringify(rows).length>2000000)throw new Error('Máximo 60 columnas y 2 MB de datos.');
 return rows;
}
function studioDownload(name,body,type='application/json'){
 const blob=new Blob([body],{type}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function studioToCSV(rows){
 const keys=[...new Set(rows.flatMap(r=>Object.keys(r)))];
 const cell=v=>'"'+String(v??'').replace(/^[\s\u0000-\u001f]*[=+@-]/,"'$&").replace(/"/g,'""')+'"';
 return [keys.map(cell).join(','),...rows.map(r=>keys.map(k=>cell(r[k])).join(','))].join('\r\n');
}
function studioTextPanel(){return !esMaster()?'<p class="empty">La edición de textos está reservada al Master.</p>':`<form id="text-editor"><h2>Textos de la interfaz</h2><label class="fld">Alcance<select name="scope"><option value="${esc(STUDIO.tenant)}">Esta subcuenta</option><option value="global">Todo el ecosistema</option></select></label><div class="grid g2"><label class="fld">Texto original exacto<textarea name="original" required maxlength="500" rows="3"></textarea></label><label class="fld">Texto nuevo<textarea name="replacement" maxlength="2000" rows="3"></textarea></label></div><p class="src">La edición de textos es una herramienta del Estudio. No modifica datos de clientes ni ejecuta código.</p><p class="fld-err" role="status"></p><div class="form-ft"><button class="btn" name="restore" type="submit">Restablecer</button><button class="btn btn-cta" type="submit">Guardar texto</button></div></form>`;}
const studioTextMounted=V.agencyTexts.mounted;
const studioAiRender=V.agencyStudio.render,studioAiMounted=V.agencyStudio.mounted,studioAiNeed=V.agencyStudio.need;
V.agencyStudio.need=async()=>{if(STUDIO.tab==='ia')await studioAiNeed();};
function studioPanel(){
 const work=studioLoad();
 if(STUDIO.tab==='textos')return studioTextPanel();
 if(STUDIO.tab==='datos'){
 const rows=work.data||[],keys=[...new Set(rows.flatMap(r=>Object.keys(r)))];
 return `<h2>Importar y exportar datos</h2><p class="src">JSON tabular o CSV separado por comas. Revisa la vista previa antes de guardar. Estos datos permanecen en el Estudio; no se insertan en la base operativa.</p><label class="btn">${icon('upload')}Importar datos<input type="file" id="studio-data-import" accept=".json,.csv" hidden></label><button class="btn" data-studio-export="json" ${rows.length?'':'disabled'}>Exportar JSON</button><button class="btn" data-studio-export="csv" ${rows.length?'':'disabled'}>Exportar CSV</button><label class="fld">Datos editables (JSON)<textarea id="studio-data-editor" rows="12" spellcheck="false">${esc(JSON.stringify(rows,null,2))}</textarea></label><button class="btn" id="studio-data-preview">Validar y previsualizar</button><button class="btn btn-cta" id="studio-data-save">Guardar datos en Estudio</button><div id="studio-data-preview-area">${studioTable(rows,keys)}</div>`;
 }
 const selected=work.files.find(f=>f.path===STUDIO.selected);
 return `<div class="studio-files"><div><h2>Archivos</h2><label class="btn">${icon('upload')}Adjuntar archivos<input type="file" id="studio-files" multiple accept=".html,.css,.js,.ts,.jsx,.tsx,.php,.sql,.json,.csv,.txt,.md,.svg" hidden></label><p class="src">Hasta 40 archivos de texto. Los archivos adjuntos pueden abrirse, editarse y descargarse.</p><div class="studio-file-list">${work.files.map(f=>`<button class="btn ${selected?.path===f.path?'btn-cta':''}" data-studio-file="${esc(f.path)}">${esc(f.path)}</button>`).join('')||'<p>Aún no hay archivos.</p>'}</div></div><form id="studio-code-form"><h2>${selected?'Editar archivo':'Crear archivo'}</h2><label class="fld">Ruta relativa<input name="path" required value="${esc(selected?.path||'')}" placeholder="modulos/inicio.js"></label><label class="fld">Código o contenido<textarea name="content" rows="20" spellcheck="false" class="studio-code">${esc(selected?.content||'')}</textarea></label><div class="form-ft"><button class="btn" type="button" id="studio-new-file">Nuevo</button><button class="btn" type="button" id="studio-file-download">Descargar contenido</button><button class="btn btn-cta" type="submit">Guardar archivo</button></div><p class="src">Se edita una copia local. Guardar no ejecuta el archivo ni modifica el servidor.</p></form></div>`;
}
function studioTable(rows,keys=[...new Set(rows.flatMap(r=>Object.keys(r)))]){return `<p>${rows.length} filas · ${keys.length} columnas · Vista previa de las primeras 20 filas.</p><div class="tw"><table><thead><tr>${keys.map(k=>`<th>${esc(k)}</th>`).join('')}</tr></thead><tbody>${rows.slice(0,20).map(r=>`<tr>${keys.map(k=>`<td>${esc(String(r[k]??''))}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;}
V.agencyStudio.render=function(){
 if(!esSuperAdmin())return agencyRouteDenied();
 if(!studioAllowed(STUDIO.tenant))STUDIO.tenant='';
 const tabs=[['codigo','Código y archivos'],['textos','Textos'],['datos','Datos'],['ia','Asistente IA']];
 if(STUDIO.tab==='ia')return studioAiRender.call(this).replace('<section class="panel">',`<section class="panel"><button class="btn" id="studio-back">← Volver al Estudio</button>`);
 return launcherFrame('agencia',head('Herramientas de Agencia','Estudio','Código, textos y datos en un espacio de trabajo por subcuenta.')+`<section class="panel pf-sec" data-no-text-edit>${secH('spark','Espacio de trabajo','Elige la subcuenta, edita sus archivos, textos y datos, y exporta una copia cuando termines.')}<div class="studio-toolbar"><label class="fld">Subcuenta destino<select id="studio-tenant"><option value="">Seleccionar…</option>${AGORA_CONN.map(c=>`<option value="${esc(c.id)}" ${String(c.id)===STUDIO.tenant?'selected':''}>${esc(c.name)}</option>`).join('')}</select></label><button class="btn" id="studio-export" ${STUDIO.tenant?'':'disabled'}>Exportar espacio</button><label class="btn ${STUDIO.tenant?'':'is-off'}" ${STUDIO.tenant?'':'aria-disabled="true" title="Elige primero la subcuenta" data-studio-pide'}>Importar espacio<input id="studio-bundle" type="file" accept=".json" ${STUDIO.tenant?'':'disabled'} hidden></label></div><p class="integration-notice">Archivos y datos guardados en este navegador, separados por usuario y subcuenta. Exporta una copia para trasladarlos. Publicación al servidor y conexión IA pendientes de integración.</p><nav class="studio-tabs" aria-label="Herramientas del Estudio">${tabs.map(([id,label])=>`<button class="btn ${STUDIO.tab===id?'btn-cta':''}" data-studio-tab="${id}" aria-pressed="${STUDIO.tab===id}">${label}</button>`).join('')}</nav><p id="studio-message" role="status" aria-live="polite"></p>${STUDIO.tenant?studioPanel():'<p class="empty">Selecciona la subcuenta en la que quieres trabajar.</p>'}</section>`);
};
V.agencyStudio.mounted=function(root){
 const report=err=>{const el=root.querySelector('#studio-message');if(el)el.textContent=err.message||String(err);else toast(err.message||String(err));};
 let dirty=false;root.querySelectorAll('textarea,#studio-code-form input').forEach(el=>el.addEventListener('input',()=>dirty=true));
 const leave=()=>!dirty||window.confirm('Hay cambios sin guardar. ¿Quieres descartarlos?');
 root.querySelectorAll('[data-studio-tab]').forEach(b=>b.onclick=()=>{if(leave()){STUDIO.tab=b.dataset.studioTab;render();}});
 const tenant=root.querySelector('#studio-tenant');if(tenant)tenant.onchange=()=>{if(!leave()){tenant.value=STUDIO.tenant;return;}STUDIO.tenant=tenant.value;STUDIO.identity='';repaint();};
 if(STUDIO.tab==='ia'){studioAiMounted(root);root.querySelector('#studio-back').onclick=()=>{STUDIO.tab='codigo';repaint();};return;}
 if(!STUDIO.tenant)return;
 const context=studioKey(),work=studioLoad();
 const stillCurrent=()=>{if(studioKey()!==context||!root.isConnected)throw new Error('El contexto cambió. Vuelve a importar en la subcuenta correcta.');};
 const read=async file=>{if(!file||file.size>2000000)throw new Error('Selecciona un archivo de hasta 2 MB.');const text=await file.text();stillCurrent();return text;};
 root.querySelector('#studio-export').onclick=()=>{try{studioDownload('estudio-'+STUDIO.tenant+'.json',JSON.stringify({format:'agora-studio-v1',tenantId:STUDIO.tenant,...studioLoad()},null,2));}catch(e){report(e);}};
 root.querySelector('#studio-bundle').onchange=async e=>{try{if(!leave())return;const raw=JSON.parse(await read(e.target.files[0]));if(raw.format!=='agora-studio-v1'||String(raw.tenantId)!==STUDIO.tenant)throw new Error('El paquete no corresponde a esta subcuenta.');const next=studioValidateBundle(raw);if(!window.confirm('Importar reemplazará los archivos y datos de este espacio local. ¿Continuar?'))return;studioSave(next);repaint();toast('Espacio importado.');}catch(err){report(err);}finally{e.target.value='';}};
 if(STUDIO.tab==='textos'){studioTextMounted(root);return;}
 if(STUDIO.tab==='datos'){
  const editor=root.querySelector('#studio-data-editor');
  root.querySelector('#studio-data-import').onchange=async e=>{try{const file=e.target.files[0],text=await read(file);const rows=studioData(/\.csv$/i.test(file.name)?studioCSV(text):JSON.parse(text));editor.value=JSON.stringify(rows,null,2);dirty=true;root.querySelector('#studio-data-preview-area').innerHTML=studioTable(rows);report('Importación validada. Pulsa Guardar datos para conservarla.');}catch(err){report(err);}finally{e.target.value='';}};
  root.querySelector('#studio-data-preview').onclick=()=>{try{root.querySelector('#studio-data-preview-area').innerHTML=studioTable(studioData(JSON.parse(editor.value)));report('Datos válidos.');}catch(e){report(e);}};
  root.querySelector('#studio-data-save').onclick=()=>{try{studioSave({...work,data:studioData(JSON.parse(editor.value))});dirty=false;repaint();toast('Datos guardados en Estudio.');}catch(e){report(e);}};
  root.querySelectorAll('[data-studio-export]').forEach(b=>b.onclick=()=>{try{const rows=studioData(JSON.parse(editor.value)),csv=b.dataset.studioExport==='csv';studioDownload('datos-'+STUDIO.tenant+(csv?'.csv':'.json'),csv?studioToCSV(rows):JSON.stringify(rows,null,2),csv?'text/csv;charset=utf-8':'application/json');}catch(e){report(e);}});return;
 }
 root.querySelectorAll('[data-studio-file]').forEach(b=>b.onclick=()=>{if(leave()){STUDIO.selected=b.dataset.studioFile;repaint();}});
 root.querySelector('#studio-new-file').onclick=()=>{if(leave()){STUDIO.selected='';repaint();}};
 const form=root.querySelector('#studio-code-form');
 form.onsubmit=e=>{e.preventDefault();try{const f=Object.fromEntries(new FormData(form));f.path=studioPath(f.path);const files=work.files.slice(),index=files.findIndex(x=>x.path===f.path);if(index>=0&&f.path!==STUDIO.selected)throw new Error('Esa ruta ya existe. Ábrela para editarla.');if(index>=0)files[index]=f;else files.push(f);studioSave({...work,files});STUDIO.selected=f.path;dirty=false;repaint();toast('Archivo guardado en Estudio.');}catch(err){report(err);}};
 root.querySelector('#studio-file-download').onclick=()=>{try{const f=Object.fromEntries(new FormData(form));studioDownload(studioPath(f.path).split('/').pop(),f.content,'text/plain;charset=utf-8');}catch(e){report(e);}};
 root.querySelector('#studio-files').onchange=async e=>{try{if(!leave())return;const incoming=[];for(const file of e.target.files)incoming.push({path:studioPath(file.name),content:await read(file)});const paths=new Set(work.files.map(f=>f.path));if(incoming.some(f=>paths.has(f.path)))throw new Error('Ya existe un archivo con ese nombre. No se reemplazó ninguno.');studioSave({...work,files:[...work.files,...incoming]});STUDIO.selected=incoming[0]?.path||'';repaint();toast('Archivos adjuntados.');}catch(err){report(err);}finally{e.target.value='';}};
};
// Compatibilidad de enlaces antiguos: textos abre ahora una herramienta del Estudio.
V.agencyTexts={need:V.agencyStudio.need,render(){STUDIO.tab='textos';return V.agencyStudio.render();},mounted:V.agencyStudio.mounted};

/* 2.1.19: «Importar espacio» sin subcuenta elegida avisa qué falta (antes no hacía nada). */
if(typeof document!=='undefined')document.addEventListener('click',e=>{if(e.target.closest?.('[data-studio-pide]')){e.preventDefault();toast('Elige primero la subcuenta del espacio de trabajo.');document.getElementById('studio-tenant')?.focus();}});

/* ---------- Estado de la subcuenta (desactivar / reactivar) ---------- */
function agenciaCambiarEstado(a, estado) {
  const reactivar = estado === 'activa';
  dialogoConfirmarAccionCritica({
    titulo: reactivar ? 'Reactivar subcuenta' : 'Suspender subcuenta',
    subtitulo: 'Cambia el acceso de todo el equipo de esta empresa',
    itemTipo: 'Subcuenta', itemNombre: `${a.nombre || a.name} (${a.codigo || a.id})`,
    consecuencias: reactivar
      ? ['El equipo de la subcuenta vuelve a entrar con normalidad.', 'Los contratos enviados que no hayan vencido se pueden abrir y firmar otra vez.', 'El cambio queda en el registro de actividad de la agencia.']
      : ['Se cierra la sesión de todo su equipo en este momento.', 'Pueden volver a entrar, pero solo verán que el espacio está suspendido.', 'Los contratos enviados a sus clientes no se podrán abrir ni firmar hasta reactivarla.', 'Los datos se conservan; puedes reactivarla cuando quieras.', 'El cambio queda en el registro de actividad de la agencia.'],
    textoConfirmar: reactivar ? 'Reactivar' : 'Suspender subcuenta', peligro: !reactivar,
    onConfirm: async () => {
      await agoraApi('agency/accounts', {method: 'PUT', body: {id: a.id, nombre: a.nombre, subcuenta: a.subcuenta || a.name, codigo: a.codigo, rubro: a.rubro || '', moneda: a.moneda || 'USD', notas: a.notas || '', estado}});
      await Promise.all([cargarAgencia(), cargarActividadAgencia()]);
      repaint(); toast(reactivar ? 'Subcuenta reactivada.' : 'Subcuenta suspendida. Se cerraron las sesiones de su equipo.');
    },
  });
}

/* 2.17.0 · Eliminar una subcuenta (solo el dueño Master), con operación aritmética. */
function agenciaBorrarSubcuenta(a) {
  if (!esMaster()) return;
  const nombre = a.nombre || a.name || 'la subcuenta';
  confirmarOperacion({
    titulo: 'Eliminar subcuenta', boton: 'Eliminar para siempre',
    aviso: `Vas a borrar <b>${esc(nombre)}</b>${a.codigo ? ` (${esc(a.codigo)})` : ''} y todo lo que tiene. <b>No se puede deshacer.</b>`,
    consecuencias: ['Se borran sus usuarios y se cierran sus sesiones.', 'Se borran ventas, cobros, facturas, contratos, reportes, tableros y widgets.', 'Se quita la conexión con la cuenta (lo que vive en la cuenta no se toca).', 'Queda anotado en el registro de actividad de la agencia.'],
    pedir: () => agoraApi('agency/accounts/borrar/desafio', {method: 'POST', body: {id: a.id}}),
    hacer: async (token, respuesta) => {
      await agoraApi('agency/accounts', {method: 'DELETE', body: {id: a.id, token, respuesta}});
      await Promise.all([cargarAgencia(), cargarActividadAgencia()]);
      toast(`Se eliminó la subcuenta «${nombre}».`); go('/agencia');
    },
  });
}
/* 2.17.0 · Eliminar un usuario de subcuenta (desde Agencia o desde Usuarios y roles), con operación aritmética. */
function usuarioBorrar(u, {cuentaId, alTerminar} = {}) {
  const desdeAgencia = !!cuentaId;
  confirmarOperacion({
    titulo: 'Eliminar usuario', boton: 'Eliminar usuario',
    aviso: `Vas a borrar a <b>${esc(u.nombre)}</b> (${esc(u.correo || '')}). <b>No se puede deshacer.</b> Si solo quieres que deje de entrar, usa «Suspender».`,
    consecuencias: ['Si tiene usuario en la cuenta conectada, se elimina allí primero.', 'Se cierran sus sesiones en Ágora. Sus ventas y contratos se conservan.'],
    campos: `<label class="fld">¿Reasignar los leads de los últimos 14 días?<select name="reasignar" required><option value="">Elige una opción</option><option value="si">Sí, repartir por turnos entre los ejecutivos</option><option value="no">No, eliminar sin reasignar</option></select></label><p class="bx-help" data-avance role="status" aria-live="polite"></p>`,
    pedir: () => desdeAgencia ? agoraApi('agency/users/borrar/desafio', {method: 'POST', body: {accountId: cuentaId, userId: u.id}}) : agoraApi('workspace/usuarios/borrar/desafio', {method: 'POST', body: {id: u.id}}),
    hacer: async (token, respuesta, s) => {
      const reasignar = s.querySelector('[name="reasignar"]').value === 'si';
      const avance = s.querySelector('[data-avance]');
      const path = desdeAgencia ? 'agency/users/borrar' : 'workspace/usuarios';
      const ids = desdeAgencia ? {accountId: cuentaId, userId: u.id} : {id: u.id};
      avance.textContent = reasignar ? 'Buscando leads para repartir…' : 'Verificando el usuario en la cuenta…';
      let total = 0;
      while (modal === s) {
        try {
          const r = await agoraApi(path, {method: desdeAgencia ? 'POST' : 'DELETE', body: {...ids, token, respuesta, reasignar}});
          total = r.reasignados;
          if (!r.pendiente) {
            toast(`Se eliminó a ${u.nombre}.${reasignar ? ` Leads reasignados: ${total}.` : ''}`);
            await alTerminar?.();
            return;
          }
          avance.textContent = `Leads reasignados: ${total}. El reparto sigue en curso…`;
        } catch (x) {
          if (x.status !== 429 || !x.retryAfter || x.retryAfter > 30) throw x;
          avance.textContent = `Leads reasignados: ${total}. El reparto sigue en curso…`;
          await new Promise(resolve => setTimeout(resolve, x.retryAfter * 1000));
        }
      }
    },
  });
}
