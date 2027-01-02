/* © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt. */
"use strict";
/* Ágora · módulo tablero. Fuente de public_html/assets/agora-app.js: se edita aquí y luego python3 tools/unir-app.py. */


/* =====================================================================================
   El periodo: un mes, el mismo para el Resumen y para ARP Comercial
   ===================================================================================== */
var PERIODO = (() => {
  const guardado = store.get('periodo', '');
  if (/^\d{4}-\d{2}$/.test(guardado)) return guardado;
  const h = new Date();
  return `${h.getFullYear()}-${String(h.getMonth() + 1).padStart(2, '0')}`;
})();
const VENTAS_DESDE = '2026-01-01';
const esPeriodoVentasRegistradas = () => R?.mod === 'ventas' && vgVistaVentas() === 'registradas';
const mesVentaValido = ym => /^\d{4}-(0[1-9]|1[0-2])$/.test(ym) && ym >= VENTAS_DESDE.slice(0, 7);
const periodoVisible = () => esPeriodoVentasRegistradas() && !mesVentaValido(PERIODO) ? mesActualYM() : PERIODO;
const mesActualYM = () => { const h = new Date(); return `${h.getFullYear()}-${String(h.getMonth() + 1).padStart(2, '0')}`; };
const mesNombre = ym => { const [y, m] = String(ym).split('-'); return `${cap(MESES[Number(m) - 1] || '')} ${y}`; };
const mesCorto = ym => { const [, m] = String(ym).split('-'); return cap((MESES[Number(m) - 1] || '').slice(0, 3)); };
const mesSuma = (ym, n) => { const [y, m] = ym.split('-').map(Number); const d = new Date(y, m - 1 + n, 1); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; };
/** En curso el mes corriente; por delante, el que todavía no empieza. */
const mesEstado = ym => ym === mesActualYM() ? 'curso' : (ym > mesActualYM() ? 'proximo' : 'cerrado');
function ponerPeriodo(ym) {
  if (ym === PERIODO || (esPeriodoVentasRegistradas() && !mesVentaValido(ym))) return;
  PERIODO = ym; store.set('periodo', ym);
  if (typeof TB !== 'undefined' && TB.estado === 'listo') TB.irAlMes(ym);
  render();
}

/* =====================================================================================
   Montaje de un módulo de Ágora dentro del lienzo
   ===================================================================================== */
var agHost = null;
function disposeAgora() {
  if (!agHost) return;
  try { agHost.agoraLiveDispose?.(); } catch { /* soltar nunca debe trabar la vista */ }
  agHost = null;
}
const agoraGate = what => `<section class="panel"><p class="empty"><b>No se puede abrir ${esc(what)}</b>Tu sesión no tiene acceso a este módulo o el servidor de Operación Comercial no reconoce la sesión unificada. Contacta al administrador.</p></section>`;
const AG_RENDER = {dashboard: 'renderDashboard', inbox: 'renderLiveInbox', contacts: 'renderContacts', board: 'renderBoard', settings: 'renderIntegrations', help: 'renderHelp'};

function agoraView(id, {eyebrow, title, lede, what, own = false, acts = () => ''}) {
  V['ag_' + id] = {
    render() {
      if (!AG_READY) return head(eyebrow, title, lede) + `<section class="panel"><p class="empty"><b>Falta el paquete de módulos</b>No se cargó <code>assets/agora-modulos.js</code>. Revisa que esté junto a esta página.</p></section>`;
      if (!AGORA_ME) return head(eyebrow, title, lede) + agoraGate(what);
      return (own ? '' : head(eyebrow, title, lede, acts())) + `<section id="view" class="ag" data-view="${esc(id)}"></section>`;
    },
    mounted(app) {
      if (!agoraReady()) return;
      const host = app.querySelector('#view');
      if (!host) return;
      agHost = host;
      host.dataset.periodo = PERIODO;
      try { AG[AG_RENDER[id]](host); }
      catch (x) { host.innerHTML = `<p class="empty"><b>No se pudo abrir el módulo</b>${esc(x.message || 'Error inesperado')}</p>`; }
    },
  };
}

agoraView('dashboard', {eyebrow: 'Operación', title: 'Dashboard', lede: 'Las cifras del día, la inversión en anuncios y la rentabilidad del mes.', what: 'el tablero comercial', own: true});
// 2.34.3 · Bandeja sin cabecera (el nombre ya está arriba): las conversaciones van primero, como en Mobile (decisión del usuario).
agoraView('inbox', {eyebrow: 'Atención', title: 'Bandeja de conversaciones', lede: 'Todos los canales en una sola lista, con recordatorios de seguimiento.', what: 'las conversaciones', own: true});
agoraView('contacts', {eyebrow: 'Cartera', title: 'Contactos', lede: 'Las fichas de la subcuenta, con su historial y sus etiquetas.', what: 'los contactos'});
agoraView('board', {eyebrow: 'Embudo', title: 'Oportunidades', lede: 'De la conexión al cierre: cada oportunidad abierta, a la vista.', what: 'las oportunidades'});
agoraView('settings', {eyebrow: 'Administración', title: 'Ajustes', lede: 'Las cuentas conectadas, el equipo importado y los avisos.', what: 'los ajustes'});
agoraView('help', {
  eyebrow: 'Manual', title: 'Ayuda', lede: 'Lo básico para trabajar en el sistema.', what: 'el manual',
  acts: () => `<a class="btn btn-tint" href="/assets/manual-erp.pdf" download>${icon('download')}Descargar</a>`, // 2.25.0: el PDF del manual del ERP
});

/* Vista de configuración: los paneles editoriales viven aquí, no en Inicio. */
const renderAjustesOriginal = V.ag_settings.render;
V.ag_settings.render = function () {
  const base = renderAjustesOriginal.call(this);
  if (!AGORA_ME) return base;
  return base + `<div class="settings-branding mt">
    ${identidadEspacio()}
    ${esSuperAdmin() ? `<div class="mt">${editorIdentidadEspacio()}</div>` : ''}
  </div>`;
};
const needAjustesOriginal = V.ag_settings.need;
V.ag_settings.need = () => Promise.all([
  needAjustesOriginal ? needAjustesOriginal() : Promise.resolve(),
  cargarResumen().catch(() => null),
]);

/* =====================================================================================
   Lo que el tablero comercial necesita del armazón
   -------------------------------------------------------------------------------------
   Los módulos de Ágora van en otro paquete, así que las piezas de dibujo y el formato
   del dinero se les prestan por aquí. También guardan lo que leen, para que Atenea pueda
   responder sobre ello sin volver a preguntarle al servidor.
   ===================================================================================== */
/* ---------- 2.37.0 · Filtro general por ejecutivo del Dashboard (pedido del usuario) ----------
   Quien ve a todo el equipo elige una persona y TODAS las cifras del Dashboard (del día, del mes, ruedas, eficacia)
   se piden con ?asesor=<id en la cuenta>: el servidor las arma exactamente como las ve esa persona.
   Se recuerda por subcuenta mientras dure la sesión del navegador. */
const DASH_AS = {lista: null, tenant: null};
const dashAsClave = () => 'agora.dash.asesor.' + (ws?.current?.() || '');
function dashAsesor() { try { return sessionStorage.getItem(dashAsClave()) || ''; } catch { return ''; } }
function dashAsesorNombre() { const id = dashAsesor(); return id ? (DASH_AS.lista || []).find(x => x.id === id)?.nombre || '' : ''; }
async function dashAsesorBarra(nodo, recargar) {
  if (!nodo || !window.AgoraUI.verDetalle()) return;
  const t = ws?.current?.() || '';
  if (DASH_AS.tenant !== t || !DASH_AS.lista) { DASH_AS.tenant = t; DASH_AS.lista = null; try { const r = await agoraApi('workspace/dashboard/asesores'); DASH_AS.lista = r.puede ? (r.asesores || []) : []; } catch { DASH_AS.lista = []; } }
  if (!DASH_AS.lista.length || !nodo.isConnected) return;
  const actual = dashAsesor(); if (actual && !DASH_AS.lista.some(x => x.id === actual)) { try { sessionStorage.removeItem(dashAsClave()); } catch { /* */ } }
  nodo.innerHTML = `<label class="dash-as"><span class="sr-only">Ejecutivo</span><select data-dash-asesor aria-label="Ver las cifras de">${[['', 'Todo el equipo'], ...DASH_AS.lista.map(x => [x.id, x.nombre])].map(([v, n]) => `<option value="${esc(v)}" ${v === dashAsesor() ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select></label>`;
  nodo.hidden = false;
  nodo.querySelector('select').onchange = e => { try { e.target.value ? sessionStorage.setItem(dashAsClave(), e.target.value) : sessionStorage.removeItem(dashAsClave()); } catch { /* */ } recargar?.(); };
}
/** Agrega ?asesor= a las lecturas del Dashboard mientras el Dashboard está abierto. Lo aplica la capa de fetch de vgInterceptar
    (que se vuelve a poner encima cuando el paquete cambia fetch). */
function dashAsesorUrl(input, init) {
  try {
    const id = typeof R === 'object' && R?.mod === 'comercial' ? dashAsesor() : '';
    const metodo = String((init && init.method) || 'GET').toUpperCase();
    if (id && metodo === 'GET' && typeof input === 'string' && /\/api\/workspace\/(dashboard|board-month|dia|ads|eficacia|pulse)(\?|$)/.test(input) && !/[?&]asesor=/.test(input)) return input + (input.includes('?') ? '&' : '?') + 'asesor=' + encodeURIComponent(id);
  } catch { /* nunca rompe una petición */ }
  return input;
}
window.AgoraUI = {
  // 2.41.0 · Solo lectura, para el motor de redundancias (tests/redundancias.py): pantallas que esta persona puede abrir.
  rutas: () => Object.entries(MODS).filter(([k, m]) => m.path && !m.path.includes(':') && moduleAllowed(k)).map(([, m]) => m.path),
  donut, barras, lineaArea, usd, firmado, mesNombre, mesCorto,
  asesorBarra: dashAsesorBarra, asesorNombre: dashAsesorNombre, // 2.37.0
  // 2.18.11: el detalle de las ruedas del Dashboard (quiénes y cuáles) solo para administración; el servidor tampoco lo manda a quien ve solo lo suyo.
  yo: () => String(AGORA_ME?.user?.name || ME?.nombre || ''), // 2.19.1: iniciales de quien envía desde Ágora
  verDetalle: () => !!ME && ['MASTER', 'SUPERADMIN', 'ADMIN', 'SUPERVISOR'].includes(ME.rol), // 2.19.0: también Supervisor (pedido del usuario)
  irConversacion: id => { if (!id) return; closeModal(); if (ws) ws.pendingConversation = {id, explicit: true}; go('/bandeja'); },
  irContacto: id => { if (!id) return; closeModal(); if (ws) ws.pendingContact = id; go(MODS.contactos.path); },
  modal: (titulo, sub, cuerpo) => openModal(`${modalHead(esc(titulo), esc(sub))}<div class="dn-det">${cuerpo}</div>`, {wide: true}),
  guardarDia: d => { DATOS.dia = d; },
  guardarAds: a => { DATOS.ads = a; },
  guardarEficacia: e => { DATOS.eficacia = e; },
};

/* =====================================================================================
   Eventos de los módulos nuevos
   ===================================================================================== */
document.addEventListener('click', e => {
  const t = e.target, c = s => t.closest?.(s);
  let el;
  if (c('[data-tarea-nueva]')) { tareaModal(); return; }
  if ((el = c('[data-tarea-hecha]'))) { cambiarTarea(el.dataset.tareaHecha, 'hecha'); return; }
  if ((el = c('[data-tarea-abrir]'))) { cambiarTarea(el.dataset.tareaAbrir, 'pendiente'); return; }
  if ((el = c('[data-tarea-chat]'))) {
    const id = el.dataset.tareaChat;
    if (id && ws) { ws.pendingConversation = {id, explicit: true}; go('/bandeja'); }
    else go('/con-convenio');
    return;
  }
  if ((el = c('[data-aud]'))) { auditoriaDetalle(el.dataset.aud); return; }
  if (c('[data-aud-recargar]')) { DATOS.auditoria = null; render(); return; }
  if ((el = c('[data-aud-mas]'))) { audMas(el); return; }
  if (c('[data-aud-exportar]')) { exportarAuditoria(); return; }
  if ((el = c('[data-aud-contacto]'))) { closeModal(); go('/con-convenio'); return; }
  if (c('[data-agencia-panel]') || c('[data-agency-return]')) { volverAgencia(); return; }
  if (c('[data-usuario-nuevo]')) { usuarioModal(); return; }
  if ((el = c('[data-usuario]'))) { usuarioMenu(el.dataset.usuario, el); return; }
  if ((el = c('[data-equipo-actualizar]'))) { busy(el, true, 'Actualizando…'); cargarEquipoCuenta(true).then(async d => { await cargarUsuarios(true); repaint(); toast(`Equipo actualizado: ${(d?.items || []).length} personas en la cuenta.`); }).catch(x => { busy(el, false); toast(x.message); }); return; }
  if (c('[data-logo-quitar]')) {
    confirmModal('Quitar el logo', 'El espacio volverá a mostrar solo el nombre.', 'Quitar', async () => {
      await agoraApi('workspace/branding', {method: 'POST', body: {nombre: ESPACIO?.nombre || '', logo: null}});
      ESPACIO = {...(ESPACIO || {}), logo: null};
      if (DATOS.resumen?.espacios) DATOS.resumen.espacios = DATOS.resumen.espacios.map(e => String(e.id) === String(ESPACIO.id ?? DATOS.resumen.espacios[0]?.id) ? {...e, logo: null} : e);
      topbar(); repaint(); toast('Logo quitado.');
    }, true);
    return;
  }
});
document.addEventListener('submit', e => {
  const f = e.target.closest('.ident-f');
  if (!f) return;
  e.preventDefault();
  guardarIdentidad(f);
});
/* Vista previa inmediata del logo elegido (se guarda solo al pulsar Guardar identidad). */
document.addEventListener('change', async e => {
  const input = e.target.closest?.('.ident-f input[name=logo]');
  const file = input?.files?.[0];
  if (!file) return;
  const form = input.form, fb = form.querySelector('.ident-logo-fb'), prev = form.querySelector('.ident-prev');
  try {
    const r = await logoPng(file);
    form.__logoPng = {file, data: r.data};
    if (prev) prev.innerHTML = `<img src="${esc(r.data)}" alt="Vista previa del logo" width="${r.w}" height="${r.h}">`;
    if (fb) { fb.textContent = logoNota(r); fb.className = 'fld-feedback ident-logo-fb is-ok'; }
  } catch (x) {
    input.value = ''; form.__logoPng = null;
    if (fb) { fb.textContent = x.message; fb.className = 'fld-feedback ident-logo-fb is-bad'; }
  }
});
/* La paleta se ve en vivo mientras se elige; si no se guarda, al salir de la pantalla vuelve la de la cuenta. */
document.addEventListener('focusin', e => { const f = e.target.closest?.('.ident-f'); if (f && !f.__pal) { f.__pal = true; paletaConectar(f, true); } });

/** El informe del mes, en un archivo que se abre en cualquier hoja de cálculo. */
function exportarAuditoria() {
  const items = DATOS.auditoria || [];
  if (!items.length) { toast('No hay movimientos que exportar.'); return; }
  bajarCsv(`auditoria-${PERIODO}.csv`, [
    ['Fecha', 'Persona', 'Acción', 'Módulo', 'Sobre qué', 'Detalle', 'IP'],
    ...items.map(e => [fstamp(e.at), e.actor, e.accionTexto, e.moduloTexto, e.objeto || '', e.detalle || '', e.ip || '']),
  ]);
}
function bajarCsv(nombre, filas) {
  const texto = filas.map(f => f.map(c => `"${String(c ?? '').replace(/^[\s\u0000-\u001f]*[=+@-]/, "'$&").replace(/"/g, '""')}"`).join(';')).join('\r\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob(['﻿' + texto], {type: 'text/csv;charset=utf-8'}));
  a.download = nombre;
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  toast('Archivo descargado.');
}

/* =====================================================================================
   Dashboard · los módulos de gestión del reporte mensual
   -------------------------------------------------------------------------------------
   El Dashboard de Agora se monta aquí tal como vino: su memoria de datos por mes,
   sus componentes, sus gráficos y sus vistas. Lo que cambia es el envoltorio —la barra
   superior, el período, los permisos y la auditoría los pone Agora Digital App— y la
   pantalla de inicio, que se reordena como Reporte de Gestión Comercial.

   Todo vive dentro de montarTablero(D, A) para no chocar con los nombres del panel
   (table, panel, metric, head, seg…), que allí se vuelven a declarar a propósito.
   ===================================================================================== */
const TB_MODS = ['resumen', 'equipo', 'marketing', 'tendencias', 'ventas', 'facturas', 'costos', 'catalogo', 'calidad', 'configuracion'];
const TB_PATH = {resumen: '/inicio', equipo: '/equipo', marketing: '/publicidad', tendencias: '/tendencias', ventas: '/ventas',
  facturas: '/facturacion', costos: '/costos', catalogo: '/catalogo', calidad: '/calidad', configuracion: '/configuracion'};
const tbPath = id => TB_PATH[id] || '/inicio';
const tbRuta = id => href(tbPath(id));
const tbVista = id => 'tc_' + id;

var TB = {
  estado: 'vacio',          // vacio · cargando · listo · error
  error: '',
  api: null,                // lo que devuelve montarTablero
  carga: null,              // promesa en curso
  cfg: {},                  // configuración mensual guardada en el servidor
  notas: {},                // observaciones de calidad marcadas como resueltas
  /* El tablero cambió de mes por su cuenta: se refleja en la barra superior. */
  alMes(ym) { if (ym && ym !== PERIODO) { PERIODO = ym; store.set('periodo', ym); } },
  /* Cambió el mes en la barra superior: se lo lleva al tablero. */
  irAlMes(ym) { if (TB.api) TB.api.irAlMes(ym); },
  repintar() { repaint(); },
  region() {
    const host = $('#region'); if (!host || !TB.api) return;
    const v = TB.api.V[TB.api.vista()];
    if (v && v.region) host.innerHTML = v.region();
  },
};

/* Un módulo del tablero se ofrece si hay sesión; cuando los datos ya están, se
   esconden los que ese reporte no trae (facturación, costos, calidad de datos). */
function tableroHay(id) {
  if (!ME && !AGORA_ME) return false;
  if (id === 'ventas') return puede('datos.consultar') && (tableroCan('ver.ventas') || tableroCan('ver.ventas.propias'));
  /* Los módulos del reporte mensual solo existen si la subcuenta tiene un reporte cargado y la persona ve cifras del equipo.
     2.8.9: Gestión Comercial, Equipo y Costos se arman sin reporte (ventas registradas y cuenta), así que se ofrecen igual. */
  if (['resumen', 'equipo', 'costos', 'facturas', 'tendencias', 'calidad', 'catalogo'].includes(id)) return puede('equipo.metricas') && puede('finanzas');
  if (id === 'configuracion') return puede('ajustes.editar');
  return puede('equipo.metricas') && puede('finanzas') && hayReporte();
}
const enTablero = () => R && typeof R.view === 'string' && R.view.indexOf('tc_') === 0;

function tableroCan(permiso) {
  if (SIN_ROL) return true;
  const rol = (AGORA_ME && AGORA_ME.rol) || (ME && ME.rol) || 'CONSULTA';
  const T = {
    'ver.ventas': ['MASTER', 'SUPERADMIN', 'ADMIN', 'SUPERVISOR'],
    'ver.ventas.propias': ['MASTER', 'SUPERADMIN', 'ADMIN', 'SUPERVISOR', 'EJECUTIVO'],
    'ver.configuracion': ['MASTER', 'SUPERADMIN', 'ADMIN', 'SUPERVISOR'],
    'editar.configuracion': ['MASTER', 'SUPERADMIN', 'ADMIN'],
    'editar.exportar': ['MASTER', 'SUPERADMIN', 'ADMIN', 'SUPERVISOR'],
    'editar.observaciones': ['MASTER', 'SUPERADMIN', 'ADMIN', 'SUPERVISOR'],
  };
  return (T[permiso] || []).indexOf(rol) >= 0;
}

/* El puente con el sistema: sesión, permisos, configuración, observaciones y auditoría. */
const TB_A = {
  session: () => {
    const u = AGORA_ME || ME || {};
    return {uid: u.id || u.uid || '', nombre: u.nombre || u.name || 'Equipo', correo: u.correo || u.email || '',
      rol: u.rol || 'CONSULTA', asesora: u.asesora || u.nombre || ''};
  },
  can: tableroCan,
  config: () => JSON.parse(JSON.stringify(TB.cfg || {})),
  async setConfig(clave, valor) {
    const r = await agoraApi('workspace/config-mensual', {method: 'PUT', body: {periodo: clave, config: valor}});
    TB.cfg = (r && r.config) || Object.assign({}, TB.cfg, {[clave]: valor});
    TB_A.record('Guardó la configuración del mes', 'Gestión comercial', clave);
    return true;
  },
  notes: () => Object.assign({}, TB.notas),
  async setNote(id, resuelta) {
    const r = await agoraApi('workspace/observaciones', {method: 'POST', body: {id, resuelta}});
    TB.notas = (r && r.observaciones) || Object.assign({}, TB.notas,
      {[id]: resuelta ? {resuelta: true, por: TB_A.session().nombre, ts: new Date().toISOString()} : null});
    if (!resuelta) delete TB.notas[id];
    return true;
  },
  editOpen: () => tableroCan('editar.configuracion'),
  record(accion, modulo, detalle) {
    try { agoraApi('workspace/auditoria', {method: 'POST', body: {accion, modulo, detalle}}).catch(() => {}); } catch (e) { /* la auditoría no detiene el trabajo */ }
  },
};

async function cargarTablero() {
  if (TB.estado === 'listo' || TB.estado === 'sin-datos') return TB.api;
  if (TB.carga) return TB.carga;
  const epoch = NAV_EPOCH;
  TB.estado = 'cargando';
  TB.carga = (async () => {
    try {
      if (!(puede('equipo.metricas') && puede('finanzas'))) { TB.estado = 'sin-datos'; TB.error = ''; return null; }
      const d = await agoraApi('workspace/reporte');
      checkContext(epoch);
      TB.cfg = d.configuracion || {};
      TB.notas = d.observaciones || {};
      if (!Object.keys(d.reports || {}).length) { TB.estado='sin-datos'; TB.error=''; return null; }
      TB.api = montarTablero(d, TB_A);
      /* Si el mes elegido no tiene reporte de gestión, se abre el más reciente que sí
         lo tiene: la pantalla de inicio debe mostrar siempre un reporte completo. */
      if (TB.api.hayReporte(PERIODO)) TB.api.irAlMes(PERIODO);
      else TB.alMes(TB.api.mesActual());
      TB.estado = 'listo'; TB.error = '';
      tableroEstado();
    } catch (e) {
      if (epoch !== NAV_EPOCH) throw staleContext();
      TB.estado = 'error'; TB.error = e && e.message ? e.message : 'No se pudo cargar el reporte.';
      throw e;
    } finally { if (epoch === NAV_EPOCH) TB.carga = null; }
    return TB.api;
  })();
  return TB.carga;
}

/* Cada módulo del tablero se registra como una vista del panel. Mientras el reporte
   viaja se muestra el esqueleto de carga; si falla, el aviso con su reintento. */
TB_MODS.forEach(id => {
  const inicio = id === 'resumen';
  V[tbVista(id)] = {
    // Agora New App: el resumen es solo de la dueña; sin él, el módulo abre igual. 2.8.8/2.8.9: sin reporte, Gestión Comercial y Equipo se arman con datos vivos (TB_VIVO).
    need: () => (inicio ? Promise.all([cargarTablero(), cargarResumen().catch(() => null)]) : cargarTablero()).then(r => TB.estado === 'sin-datos' && TB_VIVO[id] ? TB_VIVO[id].need().then(() => r) : r),
    render() {
      if (TB.estado === 'sin-datos' && TB_VIVO[id]) return TB_VIVO[id].render();
      if (TB.estado === 'sin-datos') return head('Gestión comercial', esc(MODS[R.mod]?.name || 'Reporte'))+'<section class="panel"><p class="empty"><b>Esta subcuenta todavía no tiene reportes</b>Administración puede importar un reporte JSON desde Ajustes.</p><a class="btn" href="'+href('/ajustes')+'">Abrir Ajustes</a></section>';
      if (TB.estado === 'error') return failed(TB.error);
      if (TB.estado !== 'listo') return loading();
      if (!TB.api.disponible(id)) return head('Gestión comercial', esc(MODS[R.mod]?.name || 'Módulo')) + '<section class="panel"><p class="empty"><b>No hay datos disponibles para este módulo</b>El módulo sigue visible. Revisa la carga de información de esta subcuenta.<br><a class="btn" href="' + href('/centro') + '">Volver al inicio</a></p></section>';
      TB.api.vista(id);
      const html = TB.api.V[id].render();
      return inicio ? html.replace('<!--identidad-del-espacio-->', '') : html;
    },
    mounted(root) { if (TB.estado === 'listo') TB.api.acomodar(); else if (TB.estado === 'sin-datos' && TB_VIVO[id]) TB_VIVO[id].montar(root); },
  };
});

/* La identidad del espacio encabeza el reporte: quién responde por el sistema y qué
   empresas se atienden. Se arma fuera del tablero porque son datos del propio espacio. */
function identidadEspacio() {
  const d = DATOS.resumen;
  if (!d) return '';
  const responsables = panel('Responsables del espacio', 'Quiénes tienen el control total del espacio.',
    `<ul class="mini-list">${(d.superadmins || []).map(u => `<li><span class="who-cell"><b>${esc(u.nombre)}</b><small>${esc(u.correo)}</small></span><span class="sc sc-info">SuperAdmin</span></li>`).join('') || '<li><span class="muted">Todavía no hay nadie asignado.</span></li>'}</ul>`,
    esSuperAdmin() ? `<a class="btn btn-sm btn-tint" href="${href('/usuarios')}">${icon('plus')}Agregar</a>` : '');
  const espacios = (d.espacios || []).length
    ? panel('Espacios atendidos', 'Cada subcuenta con su logo y el plan de servicio que tiene contratado.',
      `<div class="esp-grid">${d.espacios.map(e => {
        const actual = String(e.id) === String(ESPACIO?.id ?? d.espacios?.[0]?.id);
        const empresa = (actual && ESPACIO?.nombre) || e.nombre || 'Empresa sin nombre';
        const sub = (actual && ESPACIO?.subcuenta) || e.subcuenta || (ws && ws.name()) || 'Subcuenta sin nombre';
        const logo = (actual && ESPACIO?.logo !== undefined) ? ESPACIO.logo : e.logo;
        return `<article class="esp-card">
          <span class="esp-mark">${logo ? `<img src="${esc(logo)}" alt="Logo de ${esc(empresa)}" loading="lazy">` : esc(initials(empresa))}</span>
          <div class="tx"><b>${esc(empresa)}</b><span class="esp-subcuenta">${esc(sub)}</span><small>${esc(e.plan || 'Sin plan contratado')}${e.precio != null ? ` · ${esc(usd(e.precio))} al mes` : ''}</small></div>
        </article>`;
      }).join('')}</div>`,
      esSuperAdmin() ? `<a class="btn btn-sm" href="${href('/usuarios')}">${icon('palette')}Identidad y logos</a>` : '')
    : '';
  return `<div class="grid g2 hx-ident">${responsables}${espacios}</div>`;
}

/* Los filtros de cada módulo viven en el mismo registro que los del panel, así los
   botones de orden, página y búsqueda que ya existen siguen funcionando igual. */
function tableroEstado() {
  if (TB.estado !== 'listo') return;
  const st = TB.api.state;
  Object.keys(st).forEach(k => { if (TB_MODS.indexOf(k) >= 0) state[tbVista(k)] = st[k]; });
}

/* ---------- Resumen de la agencia (tarjetas de indicadores) ----------
   Todo sale de agency/accounts: estado, venceDias, usuarios, usuariosActivos,
   ingresos30d (oportunidades ganadas en 30 días, en la moneda de cada subcuenta)
   y conveniosPorFirmar (convenios enviados sin firma). */
const AGENCIA_SIMBOLO = {USD: 'US$', EUR: '€', VES: 'Bs.'};
function agenciaEnRiesgo(a) {
  const d = agenciaVence(a);
  return agenciaEstado(a) !== 'activa' || (d !== null && d <= AGENCIA_UMBRAL_VENCE);
}
function agenciaMontosPorMoneda(lista) {
  const t = {};
  for (const a of lista) { const m = a.moneda || 'USD', v = Number(a.cobroMensual) || 0; t[m] = (t[m] || 0) + v; }
  const partes = Object.entries(t).filter(([, v]) => v > 0).sort((x, y) => y[1] - x[1]);
  return partes.length ? partes.map(([m, v]) => `${AGENCIA_SIMBOLO[m] || m} ${NF.format(v)}`) : [`${AGENCIA_SIMBOLO.USD} 0`];
}
function agenciaResumenHtml(accounts) {
  if (!Array.isArray(accounts)) return '';
  const total = accounts.length;
  const activas = accounts.filter(a => agenciaEstado(a) === 'activa').length;
  const riesgo = accounts.filter(agenciaEnRiesgo);
  const conCobro = riesgo.filter(a => Number(a.cobroMensual) > 0);
  const sinCobro = accounts.filter(a => a.cobroMensual === null || a.cobroMensual === undefined).length;
  const montos = agenciaMontosPorMoneda(riesgo);
  const totalMes = agenciaMontosPorMoneda(accounts);
  const pendSub = accounts.filter(a => agenciaEstado(a) === 'pendiente').length;
  const pendConv = accounts.reduce((s, a) => s + (Number(a.conveniosPorFirmar) || 0), 0);
  const usuarios = accounts.reduce((s, a) => s + (Number(a.usuarios) || 0), 0);
  const usuariosAct = accounts.reduce((s, a) => s + (Number(a.usuariosActivos ?? a.usuarios) || 0), 0);
  const pct = total ? Math.round(activas / total * 100) : 0;
  const tarjeta = (cls, ic, titulo, valor, detalle, filtro) => `<${filtro ? `button type="button" data-kpi-filter="${filtro}"` : 'div'} class="ag-resumen ${cls}">
      <span class="ag-resumen-ic" aria-hidden="true">${icon(ic)}</span>
      <span class="ag-resumen-t">${titulo}</span>
      <strong class="ag-resumen-v">${valor}</strong>
      <span class="ag-resumen-d">${detalle}</span>
    </${filtro ? 'button' : 'div'}>`;
  return `<section class="ag-resumen-grid" aria-label="Resumen de la agencia">
    ${tarjeta('is-ok', 'check', 'Subcuentas activas', `${activas}<small> de ${total}</small>`,
      `<span class="ag-resumen-bar" aria-hidden="true"><i style="width:${pct}%"></i></span>${pct} % funcionando`, 'activa')}
    ${tarjeta(conCobro.length ? 'is-risk' : riesgo.length ? 'is-warn' : '', 'warn', 'Ingresos en riesgo', montos.map(m => esc(m) + '<small>/mes</small>').join('<br>'),
      `${riesgo.length ? `${riesgo.length} ${riesgo.length === 1 ? 'subcuenta en riesgo' : 'subcuentas en riesgo'}` : 'Ninguna subcuenta en riesgo'} · cobras ${totalMes.map(esc).join(' + ')} al mes${sinCobro ? ` · ${sinCobro} sin cobro anotado` : ''}`, riesgo.length ? 'riesgo' : '')}
    ${tarjeta(pendSub + pendConv ? 'is-warn' : '', 'clock', 'Por aprobar', String(pendSub + pendConv),
      `${pendSub} ${pendSub === 1 ? 'subcuenta por activar' : 'subcuentas por activar'} · ${pendConv} ${pendConv === 1 ? 'convenio por firmar' : 'convenios por firmar'}`, pendSub ? 'pendiente' : '')}
    ${tarjeta('', 'users', 'Usuarios de la agencia', NI.format(usuarios),
      `${NI.format(usuariosAct)} con acceso · ${NI.format(usuarios - usuariosAct)} sin acceso`, '')}
  </section>
  <p class="ag-resumen-note"><b>¿De dónde salen estos números?</b> Los ingresos son lo que cada subcuenta te paga al mes por su plan y sus servicios; se anotan en Administrar → Cobros. Una subcuenta está en riesgo si está inactiva, pendiente o si su licencia vence en ${AGENCIA_UMBRAL_VENCE} días o menos. Toca una tarjeta para ver esas subcuentas.</p>`;
}

/* ---------- 3. Tablero del Inicio ---------- */
const tbTarjeta = (cls, ic, titulo, valor, detalle, link) => `<${link ? `a href="${href(link)}"` : 'div'} class="ag-resumen ${cls}">
    <span class="ag-resumen-ic" aria-hidden="true">${icon(ic)}</span><span class="ag-resumen-t">${titulo}</span>
    <strong class="ag-resumen-v">${valor}</strong><span class="ag-resumen-d">${detalle}</span></${link ? 'a' : 'div'}>`;
/* Catálogo de tarjetas. "mod" decide si la persona la puede ver (permiso y módulo encendido). */
const TB_TARJETAS = {
  conversaciones: {t: 'Conversaciones', ic: 'chat', mod: 'bandeja', d: 'Todas las conversaciones y cuántas faltan por leer.'},
  sinLeer: {t: 'Sin leer', ic: 'bell', mod: 'bandeja', d: 'Conversaciones que esperan respuesta.'},
  contactos: {t: 'Contactos', ic: 'users', mod: 'contactos', d: 'Fichas guardadas en la subcuenta.'},
  oportunidades: {t: 'Oportunidades abiertas', ic: 'trend', mod: 'oportunidades', d: 'Negocios en curso y el dinero en juego.'},
  ganadas: {t: 'Ventas ganadas', ic: 'check', mod: 'oportunidades', d: 'Oportunidades ganadas y su valor.'},
  ventasMes: {t: 'Ventas del mes', ic: 'coins', mod: 'comercial', d: 'Lo vendido este mes y el avance de la meta.'},
  tareas: {t: 'Tareas pendientes', ic: 'clock', mod: 'tareas', d: 'Seguimientos por hacer del equipo.'},
  convenios: {t: 'Convenios por firmar', ic: 'invoice', mod: 'convenios', d: 'Convenios enviados que esperan firma.'},
  productos: {t: 'Productos activos', ic: 'wallet', mod: 'productos', d: 'Lo que tienes a la venta, por rubro.'},
  recurrentes: {t: 'Planes recurrentes', ic: 'sync', mod: 'productos', d: 'Productos de cobro recurrente y su valor al mes.'},
  ventasUnicas: {t: 'Pagos y ventas únicas', ic: 'receipt', mod: 'productos', d: 'Productos de pago único y de venta única.'},
};
const TB_DEFECTO = {
  servicios: ['conversaciones', 'oportunidades', 'ganadas', 'tareas'],
  productos: ['ventasMes', 'productos', 'ventasUnicas', 'sinLeer'],
  suscripciones: ['recurrentes', 'ganadas', 'sinLeer', 'tareas'],
  mixto: ['ventasMes', 'oportunidades', 'productos', 'tareas'],
};
const tbDefecto = () => TB_DEFECTO[cuentaPerfil()?.negocio] || TB_DEFECTO.servicios;
function tbConfig() {
  const c = personalCfg()?.tablero;
  return {visible: c?.visible !== false, titulo: c?.titulo || '', tarjetas: Array.isArray(c?.tarjetas) && c.tarjetas.length ? c.tarjetas.filter(id => TB_TARJETAS[id]) : tbDefecto()};
}
const tbVisible = id => { const m = TB_TARJETAS[id]?.mod; return !!m && !!MODS[m] && moduleAllowed(m) && !moduloOculto(m); };
function tableroInicioHtml() {
  /* 2.6.1 · un solo tablero: Inicio muestra el resumen de hoy (tres cifras reales) y lleva a ARP Comercial. */
  if (MODS.comercial && moduleAllowed('comercial') && !moduloOculto('comercial')) {
    const mio = !!ESPACIO?.permisos?.soloAsignado;
    return `<section class="tb-inicio inicio-resumen" aria-labelledby="inicio-resumen-t"><header class="inicio-resumen-h"><h2 id="inicio-resumen-t">${mio ? 'Lo tuyo hoy' : 'Resumen del día'}</h2><span class="inicio-resumen-acc"><button type="button" class="btn btn-sm" data-ir-editar aria-label="Editar Dashboard" title="Editar Dashboard">${icon('edit')}<span class="inicio-editar-text">Editar Dashboard</span></button><a class="btn btn-sm inicio-resumen-ver" href="${href(MODS.comercial.path)}" aria-label="Ir a Dashboard"><span class="ir-largo">Ir a Dashboard</span><span class="ir-corto">Dashboard</span>${icon('chevR')}</a></span></header>
      <div class="inicio-resumen-g">${iniCifras(tarjElegidas('inicio', INI_TARJETAS, INI_DEFECTO))}</div></section>`;
  }
  const c = tbConfig(); if (!c.visible) return '';
  const ids = c.tarjetas.filter(tbVisible);
  if (!ids.length) return esAdmin() ? `<section class="tb-inicio is-empty"><p>No hay tarjetas para mostrar en tu tablero. <a href="${href('/personalizar')}">Elige tus tarjetas</a>.</p></section>` : '';
  return `<section class="tb-inicio" aria-labelledby="tb-inicio-t"><div class="tb-inicio-h"><h2 id="tb-inicio-t">${esc(c.titulo || 'Tu tablero')}<span>${perfilEt('negocio', cuentaPerfil()?.negocio) ? esc(perfilTexto(cuentaPerfil(), true)) : 'Cifras de hoy'}</span></h2>${esAdmin() ? `<a class="btn btn-sm" href="${href('/personalizar')}">${icon('gear')}Personalizar</a>` : ''}</div>
    <div class="ag-resumen-grid tb-grid" data-tb>${ids.map(id => tbTarjeta('', TB_TARJETAS[id].ic, esc(TB_TARJETAS[id].t), '<span class="sk w40"></span>', '<span class="sk w80"></span>', MODS[TB_TARJETAS[id].mod].path).replace('class="ag-resumen ', `data-tb-id="${id}" class="ag-resumen `)).join('')}</div></section>`;
}
async function tbDatos() {
  if (TABLERO_DATOS && Date.now() - TABLERO_T < 60000) return TABLERO_DATOS;
  const intento = p => p.then(v => v, () => null);
  const ids = tbConfig().tarjetas.filter(tbVisible);
  const quiere = (...k) => k.some(x => ids.includes(x));
  const [dash, won, mes, tareas, catalogo, contratos] = await Promise.all([
    quiere('conversaciones', 'sinLeer', 'contactos', 'oportunidades') ? intento(agoraApi(dashPedido())) : null,
    quiere('ganadas') ? intento(agoraApi('workspace/won')) : null,
    quiere('ventasMes') ? intento(agoraApi('workspace/board-month?period=' + mesActualYM())) : null,
    quiere('tareas') ? intento(agoraApi('workspace/tareas')) : null,
    quiere('productos', 'recurrentes', 'ventasUnicas') ? intento(cargarCatalogo()) : null,
    quiere('convenios') ? intento(loadContratos()) : null,
  ]);
  TABLERO_DATOS = {dash, won, mes, tareas, catalogo, contratos}; TABLERO_T = Date.now();
  return TABLERO_DATOS;
}
function tbValor(id, d) {
  const mon = ESPACIO?.moneda || 'USD', sinDato = ['—', 'Sin datos por ahora'];
  switch (id) {
    case 'conversaciones': return d.dash ? [int(d.dash.conversations?.total || 0), `${int(d.dash.conversations?.unread || 0)} sin leer`] : sinDato;
    case 'sinLeer': return d.dash ? [int(d.dash.conversations?.unread || 0), d.dash.conversations?.unread ? 'Responde primero las más viejas' : 'Todo al día'] : sinDato;
    case 'contactos': return d.dash ? [int(d.dash.contacts || 0), 'Fichas en la subcuenta'] : sinDato;
    case 'oportunidades': return d.dash ? [int(d.dash.opportunities?.count || 0), `${agenciaMonto(d.dash.opportunities?.value || 0, mon)} en juego`] : sinDato;
    case 'ganadas': return d.won ? [int(d.won.totals?.count || 0), `${agenciaMonto(d.won.totals?.sum || 0, mon)} en total`] : sinDato;
    case 'ventasMes': { const s = d.mes?.sales, g = d.mes?.goal; return s ? [agenciaMonto(s.total || 0, mon), g?.progress != null ? `${Math.round(g.progress)} % de la meta del mes` : `${int(s.closings || 0)} cierres · sin meta cargada`] : sinDato; }
    case 'tareas': { const n = d.tareas?.resumen?.pendientes ?? (Array.isArray(d.tareas?.items) ? d.tareas.items.filter(t => t.estado !== 'hecha').length : null); return n == null ? sinDato : [int(n), n ? 'Por hacer' : 'Nada pendiente']; }
    case 'convenios': { const c = Array.isArray(d.contratos) ? d.contratos : null; return c ? [int(c.filter(x => x.estado === 'ENVIADO').length), `${int(c.filter(x => x.estado === 'FIRMADO').length)} firmados`] : sinDato; }
    case 'productos': { const c = d.catalogo; if (!c) return sinDato; const a = c.productos.filter(p => p.activo !== false); return [int(a.length), `${int(c.rubros.length)} ${c.rubros.length === 1 ? 'rubro' : 'rubros'}`]; }
    case 'recurrentes': { const c = d.catalogo; if (!c) return sinDato; const r = c.productos.filter(p => p.activo !== false && p.cobro === 'recurrente'); return [int(r.length), r.length ? `${porMoneda(r, mensualDe)} al mes por cliente` : 'Ninguno todavía']; }
    case 'ventasUnicas': { const c = d.catalogo; if (!c) return sinDato; const a = c.productos.filter(p => p.activo !== false); return [int(a.filter(p => p.cobro !== 'recurrente').length), `${int(a.filter(p => p.cobro === 'unico').length)} de pago único · ${int(a.filter(p => p.cobro === 'venta').length)} de venta`]; }
  }
  return sinDato;
}
async function tableroLlenar(root) {
  const box = root?.querySelector('[data-tb]'); if (!box) return;
  const epoch = NAV_EPOCH;
  const d = await tbDatos().catch(() => null); if (!d || epoch !== NAV_EPOCH || !box.isConnected) return;
  box.querySelectorAll('[data-tb-id]').forEach(el => {
    const [v, n] = tbValor(el.dataset.tbId, d);
    el.querySelector('.ag-resumen-v').textContent = v; el.querySelector('.ag-resumen-d').textContent = n;
  });
}
if (V.centro) V.centro.mounted = root => { tableroLlenar(root); };

/* ---------- ARP Comercial a la medida ---------- */
const ARP_SECCIONES = [
  {id: 'dia', t: 'Tu día', re: /^tu d[ií]a/i, cifras: ['Leads de hoy', 'Conversaciones', 'Sin leer', 'Esperando respuesta', 'Contactos', 'Oportunidades abiertas']},
  {id: 'ventasAnio', t: 'Ventas del mes y del año', re: /^ventas del mes y del a/i, cifras: ['Ventas del mes', 'Tendencia del año']},
  {id: 'operacion', t: 'Operación del día', re: /^operaci[oó]n del d[ií]a/i, cifras: ['Tiempo de respuesta promedio (SLA)', 'Sin leer ahora', 'Leads del día', 'Primera respuesta más lenta', 'Conversaciones atendidas', 'Sin leer por asesor', 'Fuente de los leads', 'Leads por ejecutivo']},
  /* 2.10.0: {id: 'anuncios' se mudó (Costos / Oportunidades → Embudos) */
  /* 2.10.0: {id: 'embudo' se mudó (Costos / Oportunidades → Embudos) */
  {id: 'rentabilidad', t: 'Rentabilidad del mes', re: /^rentabilidad/i, cifras: ['Ganancia después de publicidad y comisiones', 'Ventas ganadas del mes', 'Mis ventas del mes', 'Ganancia real del mes', 'Costo por cierre', 'Ventas por cada 100 invertido', 'Costos de mercadeo y ventas', 'Comisiones del equipo']},
  {id: 'equipo', t: 'Desempeño del equipo de ventas', re: /^desempe[ñn]o del equipo/i, cifras: []},
  {id: 'eficacia', t: 'Eficacia de ventas', re: /^eficacia de ventas/i, cifras: ['Tiempo de cierre promedio', 'Valor cerrado', 'Velocidad de venta', 'Ticket promedio', 'Tasa de cierre', 'Por ejecutivo']},
];
const MESES_RE = /\b(de\s+)?(enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|setiembre|octubre|noviembre|diciembre)(\s+(de\s+)?\d{4})?/gi;
/** Clave estable de una cifra: sin acentos, sin el mes y sin lo que va entre paréntesis (salvo SLA). */
const arpClave = (sec, txt) => sec + ':' + norm(String(txt || '').replace(/\((?!sla)[^)]*\)/gi, '').replace(MESES_RE, ' en el mes ').replace(/invertido en el mes.*/i, 'invertido en el mes')).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').replace(/-en-el-mes$/, '').slice(0, 70);
function arpPersonalizar(root) {
  if (R.view !== 'ag_dashboard') return;
  if (typeof kpiArp === 'function') kpiArp(root); // 2.1.17: nombres y metas de los indicadores (04k)
  const cfg = personalCfg()?.arp; if (!cfg) return;
  const base = root.querySelector(':scope > .tv3 > div:not(.mod-h), :scope .tv3 > div:not(.mod-h)'); if (!base) return;
  const ocultas = new Set(cfg.ocultas || []), apagadas = new Set(cfg.secciones || []);
  const orden = [...(cfg.orden || []).filter(id => ARP_SECCIONES.some(s => s.id === id)), ...ARP_SECCIONES.map(s => s.id).filter(id => !(cfg.orden || []).includes(id))];
  // Segmentos: cada cabecera de sección con todo lo que sigue hasta la próxima cabecera.
  base.classList.add('arp-flex');
  let actual = 'inicio', n = 0;
  const marcar = el => { el.dataset.arpSec = actual; el.style.order = String((orden.indexOf(actual) + 1) * 100 + (n++ % 100)); el.classList.toggle('arp-off', apagadas.has(actual)); };
  for (const hijo of [...base.children]) {
    const filas = [...hijo.children].filter(c => c.classList.contains('t-sec-row'));
    if (hijo.classList.contains('t-sec-row') || filas.length) {
      if (filas.length) {
        hijo.classList.add('arp-contents');
        for (const c of [...hijo.children]) { if (c.classList.contains('t-sec-row')) { actual = ARP_SECCIONES.find(s => s.re.test(c.querySelector('h2')?.textContent.trim() || ''))?.id || actual; n = 0; } marcar(c); }
        continue;
      }
      actual = ARP_SECCIONES.find(s => s.re.test(hijo.querySelector('h2')?.textContent.trim() || ''))?.id || actual; n = 0;
    }
    marcar(hijo);
  }
  // Cifras sueltas: tarjetas, cifras grandes y paneles.
  root.querySelectorAll('.micro, .hero, .panel').forEach(el => {
    const sec = el.closest('[data-arp-sec]')?.dataset.arpSec; if (!sec) return;
    const h = el.matches('.panel') ? el.querySelector(':scope > .panel-h h2') : el.querySelector('h3, .t-label');
    const txt = h?.dataset.kpiOrig || h?.textContent; // 2.1.17: si un KPI renombró la cifra, se usa el rótulo original
    if (txt) el.classList.toggle('arp-off', ocultas.has(arpClave(sec, txt)));
  });
}
/* ---------- 2.8.4 · Tarjetas a elección en una vista (como editar los widgets de un tablero) ----------
   Cada persona elige qué tarjetas ver y en qué orden; se guarda en el servidor (la sigue en cualquier equipo).
   La administración puede guardar su elección como la vista por defecto del equipo. Sin elección: la del equipo o la de fábrica. */
const TARJ = {};
async function tarjCargar(vista, force) {
  if (TARJ[vista]?.cargado && !force) return;
  if (esSuperAdmin() && AGENCY_CONTEXT) { TARJ[vista] = {mia: null, equipo: null, cargado: true}; return; } // 2.50.20: en Agencia no hay subcuenta elegida (la marca también está puesta para quien no es dueño: hay que mirar las dos cosas)
  try { const r = await agoraApi(`workspace/preferencias?vista=${encodeURIComponent(vista)}`); TARJ[vista] = {mia: r.mia, equipo: r.equipo, cargado: true}; }
  catch { TARJ[vista] = {mia: null, equipo: null, cargado: true}; }
}
const TARJ_VISTA_MOD = {}; // 2.18.1: qué vista de tarjetas arma la cuadrícula de cada módulo (para ordenar los widgets con ellas)
function tarjElegidas(vista, catalogo, defecto) {
  if (R?.mod && !/graf/.test(vista) && !TARJ_VISTA_MOD[R.mod]) TARJ_VISTA_MOD[R.mod] = vista;
  const p = TARJ[vista], val = l => Array.isArray(l) ? l.filter(id => catalogo[id]) : null;
  return val(p?.mia?.tarjetas) ?? val(p?.equipo?.tarjetas) ?? defecto.filter(id => catalogo[id]);
}
function tarjEditar(vista, catalogo, defecto, titulo, alGuardar) {
  // 2.18.1 · los widgets del módulo entran en la misma lista: se ordenan, se muestran o se ocultan junto con las tarjetas
  const wgx = (() => { try { return window.AgoraWidgets?.entradas?.(vista) || {}; } catch { return {}; } })();
  catalogo = {...catalogo, ...wgx};
  let sel = [...tarjElegidas(vista, catalogo, defecto)];
  { const guard = TARJ[vista]?.mia?.tarjetas ?? TARJ[vista]?.equipo?.tarjetas ?? []; Object.keys(wgx).forEach(k => { if (!sel.includes(k) && !guard.includes('Z' + k)) sel.push(k); }); }
  const admin = puede('ajustes.editar'), propia = !!TARJ[vista]?.mia;
  const s = openModal(modalHead('Editar Dashboard', `Elige qué datos ver arriba de ${esc(titulo)} y en qué orden. Solo cambia tu vista${admin ? ', salvo que la guardes para el equipo' : ''}.`) + `<div class="tarj-ed"></div>
    ${admin ? `<label class="bx-check tarj-eq"><input type="checkbox" data-tarj-eq> Guardar también como vista del equipo (la ven quienes no hayan elegido la suya)</label>` : ''}
    <p class="fld-err" role="alert"></p>
    <div class="form-ft tarj-ft"><button class="btn" type="button" data-tarj-def>${icon('refresh')}${propia ? 'Volver a la vista del equipo' : 'Restaurar'}</button><span class="grow"></span><button class="btn" type="button" data-close>Cancelar</button><button class="btn btn-cta" type="button" data-tarj-ok>Guardar</button></div>`, {wide: true});
  const caja = s.querySelector('.tarj-ed');
  const pintar = () => {
    const resto = Object.keys(catalogo).filter(id => !sel.includes(id));
    const fila = (id, on, i) => { const x = catalogo[id]; return `<li class="pz-item ${on ? 'is-on' : ''}"><label class="pz-check"><input type="checkbox" data-tarj="${id}" ${on ? 'checked' : ''}><span class="pz-ic" aria-hidden="true">${icon(x.ic)}</span><span><b>${esc(x.t)}</b><small>${esc(x.d)}</small></span></label>${on ? pzFlechas('data-tarj-mover', id, i, sel.length, x.t) : ''}</li>`; };
    caja.innerHTML = `<p class="pz-l">A la vista · ${sel.length} de ${Object.keys(catalogo).length} · usa las flechas para ordenar</p>
      <ol class="pz-list">${sel.map((id, i) => fila(id, true, i)).join('') || '<li class="pz-vacio">No elegiste tarjetas: la vista se mostrará sin cifras arriba.</li>'}</ol>
      <p class="pz-l">Disponibles</p><ul class="pz-list">${resto.map(id => fila(id, false, 0)).join('') || '<li class="pz-vacio">Ya están todas a la vista.</li>'}</ul>`;
    caja.querySelectorAll('[data-tarj]').forEach(c => c.onchange = () => {
      const id = c.dataset.tarj;
      if (c.checked) sel.push(id);
      else sel = sel.filter(x => x !== id);
      s.querySelector('.fld-err').textContent = ''; pintar();
    });
    caja.querySelectorAll('[data-tarj-mover]').forEach(b => b.onclick = () => { const [id, d] = b.dataset.tarjMover.split('|'), i = sel.indexOf(id), j = i + +d; if (j < 0 || j >= sel.length) return; [sel[i], sel[j]] = [sel[j], sel[i]]; pintar(); caja.querySelector(`[data-tarj-mover="${id}|${d}"]`)?.focus(); });
  };
  pintar();
  const guardar = async (tarjetas, equipo) => agoraApi('workspace/preferencias', {method: 'PUT', body: {vista, tarjetas: tarjetas === null ? null : [...tarjetas, ...Object.keys(wgx).filter(k => !tarjetas.includes(k)).map(k => 'Z' + k)], equipo}});
  s.querySelector('[data-tarj-def]').onclick = async e => {
    const b = e.currentTarget; busy(b, true);
    try { await guardar(null, false); await tarjCargar(vista, true); closeModal(); alGuardar(); toast(propia ? 'Volviste a la vista del equipo.' : 'Tarjetas restauradas.'); }
    catch (x) { busy(b, false); s.querySelector('.fld-err').textContent = x.message; }
  };
  s.querySelector('[data-tarj-ok]').onclick = async e => {
    const b = e.currentTarget; busy(b, true, 'Guardando…');
    try { await guardar(sel, false); if (s.querySelector('[data-tarj-eq]')?.checked) await guardar(sel, true); await tarjCargar(vista, true); closeModal(); alGuardar(); toast('Tarjetas guardadas.'); }
    catch (x) { busy(b, false); s.querySelector('.fld-err').textContent = x.message; }
  };
}
/* 2.8.7 · Cifras a elegir en «Resumen de hoy» del Inicio (fuente: lo que se pide a la cuenta). */
const iniN = x => x == null ? '—' : NI.format(x);
const INI_TARJETAS = {
  sinleer: {ir: {mod: 'bandeja', filtro: 'unread', ayuda: 'Abrir la bandeja con las sin leer'}, t: 'Conversaciones sin leer', ic: 'bell', fuente: 'dash', d: 'Las que nadie ha abierto todavía.', f: d => [iniN(d.conversations?.unread), d.conversations?.total != null ? `de ${iniN(d.conversations.total)} conversaciones` : '']},
  espera: {ir: {mod: 'bandeja', filtro: 'waiting', ayuda: 'Abrir la bandeja con las que esperan respuesta'}, t: 'Esperando respuesta', ic: 'clock', fuente: 'dash', d: 'Conversaciones donde el cliente escribió último.', f: d => [iniN(d.conversations?.waiting), 'el cliente escribió último']},
  opp: {ir: {mod: 'oportunidades', ayuda: 'Abrir las oportunidades'}, t: 'Oportunidades abiertas', ic: 'trend', fuente: 'dash', d: 'Negocios en curso y el dinero en juego.', f: d => [iniN(d.opportunities?.count), d.opportunities?.value != null ? `${d.opportunities.sampled ? 'al menos ' : ''}${usd(d.opportunities.value)} en juego` : '']},
  conversaciones: {ir: {mod: 'bandeja', ayuda: 'Abrir la bandeja'}, t: 'Conversaciones', ic: 'chat', fuente: 'dash', d: 'Todas las conversaciones de la bandeja.', f: d => [iniN(d.conversations?.total), `${iniN(d.conversations?.unread)} sin leer`]},
  contactos: {ir: {mod: 'contactos', ayuda: 'Abrir los contactos'}, t: 'Contactos', ic: 'users', fuente: 'dash', d: 'Fichas en la cuenta.', f: d => [iniN(d.contacts), 'fichas en la cuenta']},
  leadsHoy: {ir: {mod: 'contactos', since: 'hoy', ayuda: 'Ver los contactos que entraron hoy'}, t: 'Leads de hoy', ic: 'spark', fuente: 'dash', d: 'Contactos nuevos que entraron hoy.', f: d => [iniN(d.leads?.today), d.leads?.mine != null && d.leads?.linked ? `${iniN(d.leads.mine)} asignados a ti` : 'entraron hoy']},
  conversacionesDia: {ir: {mod: 'comercial', ayuda: 'Ver la operación del día'}, t: 'Conversaciones del día', ic: 'chat', fuente: 'dia', d: 'Conversaciones con movimiento hoy.', f: d => [iniN(d.conversacionesDia), `${iniN(d.atendidas)} atendidas`]},
  respuesta: {ir: {mod: 'comercial', ayuda: 'Ver los tiempos de respuesta por asesor'}, t: 'Tiempo de respuesta', ic: 'clock', fuente: 'dia', d: 'Lo que tarda en promedio la primera respuesta.', f: d => [d.slaPromedio || '—', d.slaMetaTexto ? `meta: ${d.slaMetaTexto}` : 'promedio de hoy']},
  fueraTiempo: {ir: {mod: 'bandeja', filtro: 'waiting', ayuda: 'Abrir la bandeja con las que esperan respuesta'}, t: 'Fuera de tiempo', ic: 'warn', fuente: 'dia', d: 'Conversaciones que pasaron la meta de respuesta.', f: d => [iniN(d.slaIncumplido), d.slaIncumplidoAyer != null ? `ayer: ${iniN(d.slaIncumplidoAyer)}` : '']},
  tareas: {ir: {mod: 'tareas', ayuda: 'Abrir las tareas'}, t: 'Tareas pendientes', ic: 'check', fuente: 'tareas', d: 'Seguimientos por hacer.', f: d => { const n = d.resumen?.pendientes; return [iniN(n), n ? 'por hacer' : 'nada pendiente']; }},
  ganadas: {ir: {mod: 'oportunidades', pestana: 'won', ayuda: 'Abrir las ventas ganadas'}, t: 'Ventas ganadas del mes', ic: 'coins', fuente: 'won', d: 'Oportunidades ganadas este mes y su valor.', f: d => [iniN(d.totals?.count), `${usd(d.totals?.sum || 0)} en total`]},
};
const INI_DEFECTO = ['sinleer', 'espera', 'opp'];
/* 2.11.6 · «Hoy» es el día de quien mira, igual que en Mobile: el tablero de la cuenta recibe la zona horaria del dispositivo.
   Sin ella, el servidor contaba «Leads de hoy» con el día en hora universal (de 8 de la noche a 8 de la noche en Venezuela). */
/* 2.46.59 · Las cifras piden el Dashboard con los mismos datos que la pantalla del Dashboard (incluye «Leads entrantes sin asignar»,
   2.46.34), así diagnostico.js comparte una sola consulta a la cuenta en vez de dos. */
const dashPedido = (pre = 'workspace/dashboard?') => pre + dashZona('') + '&includeUnassigned=1';
function dashZona(sep) {
  let tz = ''; try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch { /* sin zona: el servidor usa la universal */ }
  const d = new Date(), hoy = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  return `${sep}from=${hoy}&to=${hoy}${tz ? '&tz=' + encodeURIComponent(tz) : ''}`;
}
/* 2.12.3 · «Editar Dashboard» en TODO módulo con cifras que todavía no lo tenía (Dashboard y vistas armadas con el reporte
   mensual). Lee las tarjetas que hay en pantalla; cada persona elige cuáles ver y en qué orden (o la administración, para el equipo).
   Se guarda el orden completo y lo oculto con «X» delante: una tarjeta que aparezca después (otro período, otro mes) se muestra al final. */
const TG_SEL = '.g-hero > .hero, .g-hero .micro, .grid:has(> .micro) > .micro, .ag-resumen-grid > .ag-resumen';
const tgRotulo = t => (t.querySelector(':scope > h3, :scope > div > .t-label, :scope > .t-label, :scope > .ag-resumen-t')?.textContent || '').replace(/\s+/g, ' ').trim();
const tgId = r => { const w = r.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\b(hoy|del periodo|de hoy)\b/gi, ' ').replace(/[^A-Za-z ]/g, ' ').trim().split(/\s+/).filter(Boolean);
  return (w.map((x, i) => i ? x[0].toUpperCase() + x.slice(1).toLowerCase() : x.toLowerCase()).join('') || 'tarjeta').slice(0, 29).padEnd(2, 'x'); };
const tgVista = () => ('g_' + String(R?.mod || R?.view || 'x').toLowerCase().replace(/[^a-z]/g, '_')).slice(0, 30);
function tgTarjetas(main) {
  const out = [], vistos = new Set();
  main.querySelectorAll(TG_SEL).forEach(t => { if (t.closest('[data-wg]')) return; /* 2.15.0: los widgets tienen su editor */ const r = tgRotulo(t); if (!r) return; let id = tgId(r); while (vistos.has(id)) id = (id + 'b').slice(-29); vistos.add(id); out.push({t, id, r}); });
  return out;
}
/* 2.12.6 · Estilo de las cifras (idea del usuario): rótulo, una línea de descripción breve, la cifra y su nota; ícono de línea pequeño arriba a la derecha.
   Las cifras de las pantallas de Mobile (Tablero) y del reporte no traen descripción: se ponen aquí por su rótulo. */
const CIFRA_DESC = {'Leads de hoy': 'Leads del día', 'Leads asignados a mí': 'Leads del día asignados a ti', 'Leads asignados a mí en el periodo': 'Leads del periodo asignados a ti', 'Leads nuevos': 'Leads del período', 'Leads del período': 'Leads del período', 'Conversaciones': 'Conversaciones de la cuenta',
  'Leads entrantes sin asignar': 'Contactos nuevos del período que siguen sin responsable',
  'Sin leer': 'Conversaciones pendientes de lectura', 'Sin leer ahora': 'Pendientes de lectura ahora', 'Esperando respuesta': 'Conversaciones pendientes de respuesta',
  'Contactos': 'Contactos de la cuenta', 'Oportunidades abiertas': 'Oportunidades actualmente abiertas', 'Ganadas en la cuenta este mes': 'Oportunidades ganadas en el mes',
  'Mis ventas del mes': 'Tus ventas registradas', 'Ganancia real del mes': 'Después de costos fijos', 'Ganancia después de publicidad y comisiones': 'Ventas menos publicidad y comisiones',
  'Costos de mercadeo y ventas': 'Publicidad y comisiones del mes', 'Ventas por cada 100 invertido': 'Retorno de lo invertido', 'Costo por cierre': 'Inversión por venta cerrada',
  'Tiempo de respuesta promedio': 'Primera respuesta, en promedio', 'Leads del día': 'Contactos nuevos de hoy', 'Primera respuesta más lenta': 'La que más tardó',
  'Conversaciones atendidas': 'Con respuesta del equipo', 'Tasa de cierre': 'Ganadas sobre las trabajadas', 'Ticket promedio': 'Por venta cerrada', 'Valor cerrado': 'Suma de lo ganado',
  'Velocidad de venta': 'Días hasta el cierre', 'Coste por lead': 'Inversión por contacto nuevo', 'Coste por conversión': 'Inversión por conversión', 'Impresiones': 'Veces que se vio el anuncio',
  'Retorno por cada 100': 'Ventas por cada 100 invertido', 'Tiempo de cierre promedio': 'Días hasta el cierre, en promedio', 'Comisiones del equipo': 'Del mes, según las ventas'};
function cajaDescripciones(main) {
  main.querySelectorAll('.micro > h3, .g-hero > .hero .t-label').forEach(h => {
    const cel = h.closest('.micro, .hero'); if (!cel || cel.querySelector('.ag-resumen-s')) return;
    const r = (h.textContent || '').replace(/\s*\(.*\)$/, '').trim(), d = CIFRA_DESC[r]; if (!d) return;
    h.insertAdjacentHTML('afterend', `<span class="ag-resumen-s">${esc(d)}</span>`);
  });
}
/* Sin huecos: las cifras de la última fila de cada caja se estiran hasta llenar el ancho (también al ocultar o reordenar). */
function cajaRellenar(main) {
  main.querySelectorAll('.ag-resumen-grid, .g-hero, .grid:has(> .micro), .gc-caja-g, .inicio-resumen-g').forEach(caja => {
    if (!caja.offsetParent || caja.matches('[data-wg]')) return;
    const celdas = [...caja.querySelectorAll(':scope > .ag-resumen, :scope > .hero, :scope > .micro, :scope > .grid > .micro, :scope > .inicio-resumen-c')]
      .filter(c => c.style.display !== 'none' && c.offsetParent !== null);
    celdas.forEach(c => c.style.removeProperty('grid-column')); caja.style.removeProperty('grid-template-columns'); caja.querySelectorAll(':scope > .grid').forEach(g => g.style.removeProperty('grid-template-columns'));
    if (caja.matches('.inicio-resumen-g,.ag-resumen-grid,.gc-caja-g,.grid:has(> .micro)') && !caja.matches('.wg-ggrid')) {
      const hero = !caja.closest('.operations-home .tb-inicio') && celdas.length === 3 && celdas.every(c => c.parentElement === caja);
      caja.toggleAttribute('data-erp-mobile-three', hero);
      celdas.forEach((celda, i) => celda.toggleAttribute('data-erp-mobile-primary', hero && i === 0));
      if (innerWidth <= 600) return;
    }
    /* 2.45.0 · Orden de tarjetas del colega (pedido del usuario): máximo 3 por fila; con 4 tarjetas, dos filas de 2; la última fila
       se reparte el ancho por igual. En el teléfono, una columna (CSS). */
    if (innerWidth > 700 && celdas.length > 3) { const n = celdas.length, c = n === 4 ? 2 : 3; caja.style.setProperty('grid-template-columns', `repeat(${c},minmax(0,1fr))`, 'important'); }
    const cols = getComputedStyle(caja).gridTemplateColumns.split(' ').filter(Boolean).length;
    if (celdas.length > 1 && celdas.length < cols) { caja.style.setProperty('grid-template-columns', `repeat(${celdas.length},minmax(0,1fr))`, 'important'); return; } // una sola fila: columnas iguales
    const ord = celdas.map((c, i) => ({c, o: Number(c.style.order || 0), i})).sort((a, b) => a.o - b.o || a.i - b.i).map(x => x.c);
    const W = caja.getBoundingClientRect().width, sueltas = ord.filter(c => c.getBoundingClientRect().width < W * 0.9); // la que ya ocupa toda la fila no cuenta
    const resto = cols > 1 ? sueltas.length % cols : 0; if (!resto) return;
    const ult = sueltas.slice(-resto), base = Math.floor(cols / resto), extra = cols % resto;
    if (extra) {
      // 2.18.7 · pedido del usuario: las de la última fila se reparten el ancho por igual (antes una quedaba más ancha).
      // La caja pasa a cols×resto columnas: cada tarjeta conserva su ancho y las de la última fila miden cols columnas cada una.
      const rejilla = c => { let p = c.parentElement; while (p && p !== caja && getComputedStyle(p).display === 'contents') p = p.parentElement; return p; };
      const padre = rejilla(ult[0]), hijos = ord.filter(c => rejilla(c) === padre);
      if (padre && ult.every(c => rejilla(c) === padre) && getComputedStyle(padre).display === 'grid') {
        const colW = (padre.getBoundingClientRect().width) / cols, spans = hijos.map(c => Math.max(1, Math.round(c.getBoundingClientRect().width / colW)));
        padre.style.setProperty('grid-template-columns', `repeat(${cols * resto},minmax(0,1fr))`, 'important');
        hijos.forEach((c, k) => c.style.setProperty('grid-column', `span ${ult.includes(c) ? cols : Math.min(cols, spans[k]) * resto}`, 'important'));
        return;
      }
    }
    ult.forEach((c, k) => c.style.setProperty('grid-column', `span ${base + (k < extra ? 1 : 0)}`, 'important'));
  });
}
addEventListener('resize', () => { const m = document.querySelector('main#app'); if (m) cajaRellenar(m); });
/* 2.12.7 · Celdas vivas (idea del usuario): línea superior azul de Ágora que se vuelve vino al pasar por la celda,
   botón «Editar» en cada cifra (abre «Editar Dashboard» con esa cifra marcada) y entrada escalonada con las animaciones del sistema. */
const CEL_SEL = '.ag-resumen-grid > .ag-resumen, .gc-caja-g > .ag-resumen, .g-hero > .hero, .g-hero .micro, .grid:has(> .micro) > .micro, .inicio-resumen-c';
const celRotulo = c => (c.querySelector('.ag-resumen-t, :scope > h3, .t-label, .inicio-resumen-l')?.textContent || '').replace(/\s*\(.*\)$/, '').trim();
function celEditar(main, nombre) {
  const b = main.querySelector('[data-tg-editar]') || [...main.querySelectorAll('button')].find(x => x.offsetParent && /Editar Dashboard/.test(x.textContent));
  if (!b) return; b.click();
  // 2.18.10 · pedido del usuario: «Editar» de una tarjeta edita SOLO esa tarjeta (mostrar u ocultar y su lugar); la lista completa queda en «Editar Dashboard»
  const enfocar = () => {
    const modal = document.querySelector('#layer .modal'); if (!modal) return false;
    const it = [...modal.querySelectorAll('.tarj-ed .pz-item')].find(li => (li.textContent || '').trim().startsWith(nombre)); if (!it) return false;
    modal.classList.add('tarj-una'); modal.querySelectorAll('.tarj-ed .pz-foco').forEach(x => x !== it && x.classList.remove('pz-foco')); it.classList.add('pz-foco');
    const h = modal.querySelector('.modal-h h2');
    if (h && !h.dataset.una) { h.dataset.una = '1'; h.textContent = `Editar «${nombre}»`; const p = modal.querySelector('.modal-h p'); if (p) p.textContent = 'Muéstrala u ocúltala y elige su lugar en el tablero. Para ver todas las tarjetas, usa «Editar Dashboard».'; }
    if (!modal.querySelector('.tarj-una-acc')) {
      modal.querySelector('.tarj-ed').insertAdjacentHTML('afterend', `<div class="tarj-una-acc"><button type="button" class="btn btn-sm" data-una="-99">Al principio</button><button type="button" class="btn btn-sm" data-una="-1">Subir</button><button type="button" class="btn btn-sm" data-una="1">Bajar</button><button type="button" class="btn btn-sm" data-una="99">Al final</button></div>`);
      modal.querySelectorAll('[data-una]').forEach(btn => btn.onclick = () => {
        const d = +btn.dataset.una, paso = d < 0 ? '-1' : '1';
        for (let k = 0; k < Math.min(Math.abs(d), 60); k++) {
          enfocar(); const f = modal.querySelector('.tarj-ed .pz-foco'), m = f?.querySelector(`[data-tarj-mover$="|${paso}"], [data-tg-mov$="|${paso}"]`);
          if (!m || m.disabled) break; m.click();
        }
        enfocar();
      });
      new MutationObserver(() => enfocar()).observe(modal.querySelector('.tarj-ed'), {childList: true, subtree: true});
    }
    return true;
  };
  let n = 0; const marcar = () => { if (!enfocar()) { if (++n < 30) setTimeout(marcar, 100); } };
  marcar();
}
function cajaVivo(main) {
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const puede = !!(main.querySelector('[data-tg-editar]') || [...main.querySelectorAll('button')].some(x => /Editar Dashboard/.test(x.textContent)));
  main.querySelectorAll(CEL_SEL).forEach((c, i) => {
    const nuevo = !c.dataset.cel; c.dataset.cel = '1'; c.classList.add('cel');
    const nombre = celRotulo(c);
    if (puede && nombre && !c.querySelector('[data-cel-ed]') && !c.closest('[data-wg]') && !c.matches('[data-wgc]')) {
      let acc = c.querySelector(':scope > .cel-acc');
      if (!acc) { acc = document.createElement('span'); acc.className = 'cel-acc'; c.append(acc); }
      const tag = c.matches('button, a') ? 'span' : 'button';
      acc.insertAdjacentHTML('beforeend', `<${tag} class="cel-ed"${tag === 'span' ? ' role="button" tabindex="0"' : ' type="button"'} data-cel-ed title="Editar ${esc(nombre)}" aria-label="Editar ${esc(nombre)}">Editar</${tag}>`);
      const ed = acc.querySelector('[data-cel-ed]');
      const abrir = e => { e.preventDefault(); e.stopPropagation(); celEditar(main, nombre); };
      ed.addEventListener('click', abrir); ed.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') abrir(e); });
    }
    if (!nuevo) return;
    const on = () => c.classList.add('is-hot'), off = () => c.classList.remove('is-hot');
    c.addEventListener('pointerenter', on); c.addEventListener('pointerleave', off); c.addEventListener('focusin', on); c.addEventListener('focusout', off);
    if (!quieto) c.animate([{opacity: 0, transform: 'translateY(6px)'}, {opacity: 1, transform: 'none'}], {duration: 320, delay: Math.min(i, 8) * 40, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'backwards'});
  });
}
let TG_PEND = '';
const tgVisible = (tile, position, hidden) => position < 0 ? tile.dataset.tgDefault !== 'off' : !hidden;
function tgAplicar(main = document.querySelector('main#app')) {
  if (!main || !R || !ME) return;
  try { cajaDescripciones(main); } catch {}
  queueMicrotask(() => { try { cajaRellenar(main); } catch {} try { cajaVivo(main); } catch {} });
  const otro = [...main.querySelectorAll('button')].some(b => !b.hasAttribute('data-tg-editar') && !b.hasAttribute('data-wg-dashbtn') && /Editar Dashboard/.test(b.textContent)); // 2.18.0: el de widgets no cuenta
  const tarj = otro ? [] : tgTarjetas(main), boton = main.querySelector('[data-tg-editar]');
  if (tarj.length < 2) { boton?.remove(); return; }
  const vista = tgVista();
  if (!TARJ[vista]?.cargado) { if (TG_PEND !== vista) { TG_PEND = vista; tarjCargar(vista).then(() => { TG_PEND = ''; tgAplicar(); }); } return; }
  const guard = TARJ[vista].mia?.tarjetas ?? TARJ[vista].equipo?.tarjetas ?? null;
  const orden = Array.isArray(guard) ? guard.map(x => x.replace(/^X/, '')) : [], ocultas = new Set(Array.isArray(guard) ? guard.filter(x => x.startsWith('X')).map(x => x.slice(1)) : []);
  tarj.forEach(({t, id}, k) => {
    const i = orden.indexOf(id);
    t.style.order = String(i >= 0 ? i : 500 + k);
    if (tgVisible(t, i, ocultas.has(id))) t.style.removeProperty('display');
    else t.style.setProperty('display', 'none', 'important');
  });
  if (!boton) {
    /* 2.46.59 · Siempre dentro de .acts (la crea si falta, como «Descargar»): si no, el orden de los dos botones dependía de cuál llegaba primero. */
    const h = main.querySelector('.mod-h');
    let lugar = h?.querySelector(':scope > .acts');
    if (h && !lugar) { lugar = document.createElement('div'); lugar.className = 'acts'; h.append(lugar); }
    lugar ||= main.querySelector('#period-bar')?.parentElement;
    if (!lugar) return;
    lugar.insertAdjacentHTML('beforeend', `<button type="button" class="btn" data-tg-editar>${icon('edit')}Editar Dashboard</button>`);
    main.querySelector('[data-tg-editar]').onclick = () => tgEditar(main);
  }
}
function tgEditar(main) {
  const vista = tgVista(), tarj = tgTarjetas(main), admin = puede('ajustes.editar'), guard = TARJ[vista]?.mia?.tarjetas ?? TARJ[vista]?.equipo?.tarjetas ?? [];
  const orden = guard.map(x => x.replace(/^X/, '')), ocultas = new Set(guard.filter(x => x.startsWith('X')).map(x => x.slice(1)));
  let lista = tarj.map(({t, id, r}, k) => {
    const i = orden.indexOf(id);
    return {id, r, on: tgVisible(t, i, ocultas.has(id)), o: i >= 0 ? i : 500 + k};
  }).sort((a, b) => a.o - b.o);
  const s = openModal(modalHead('Editar Dashboard', `Elige qué cifras ver y en qué orden (cada una se ordena dentro de su grupo). Solo cambia tu vista${admin ? ', salvo que la guardes para el equipo' : ''}.`) + `<div class="tarj-ed"></div>
    ${admin ? '<label class="bx-check tarj-eq"><input type="checkbox" data-tarj-eq> Guardar también como vista del equipo</label>' : ''}<p class="fld-err" role="alert"></p>
    <div class="form-ft tarj-ft"><button class="btn" type="button" data-tg-def>${icon('refresh')}Restaurar</button><span class="grow"></span><button class="btn" type="button" data-close>Cancelar</button><button class="btn btn-cta" type="button" data-tg-ok>${icon('check')}Guardar</button></div>`);
  const caja = s.querySelector('.tarj-ed');
  const pintar = () => {
    caja.innerHTML = `<p class="pz-l">${lista.filter(x => x.on).length} de ${lista.length} a la vista · usa las flechas para ordenar</p><ol class="pz-list">${lista.map((x, i) => `<li class="pz-item ${x.on ? 'is-on' : ''}"><label class="pz-check"><input type="checkbox" data-tg-on="${i}" ${x.on ? 'checked' : ''}><span>${esc(x.r)}</span></label><span class="pz-flechas"><button type="button" class="icon-btn" data-tg-mov="${i}|-1" aria-label="Subir ${esc(x.r)}" ${i ? '' : 'disabled'}>${icon('chev')}</button><button type="button" class="icon-btn pz-abajo" data-tg-mov="${i}|1" aria-label="Bajar ${esc(x.r)}" ${i < lista.length - 1 ? '' : 'disabled'}>${icon('chev')}</button></span></li>`).join('')}</ol>`;
    caja.querySelectorAll('[data-tg-on]').forEach(c => c.onchange = () => { lista[+c.dataset.tgOn].on = c.checked; pintar(); });
    caja.querySelectorAll('[data-tg-mov]').forEach(b => b.onclick = () => { const [i, d] = b.dataset.tgMov.split('|').map(Number), j = i + d; if (j < 0 || j >= lista.length) return; [lista[i], lista[j]] = [lista[j], lista[i]]; pintar(); caja.querySelector(`[data-tg-mov="${j}|${d}"]`)?.focus(); });
  };
  pintar();
  const guardar = (tarjetas, equipo) => agoraApi('workspace/preferencias', {method: 'PUT', body: {vista, tarjetas, equipo}});
  const fin = async (msg) => { await tarjCargar(vista, true); closeModal(); tgAplicar(main); toast(msg); };
  s.querySelector('[data-tg-def]').onclick = async e => { busy(e.currentTarget, true); try { await guardar(null, false); await fin('Vista restaurada.'); } catch (x) { busy(e.currentTarget, false); s.querySelector('.fld-err').textContent = x.message; } };
  s.querySelector('[data-tg-ok]').onclick = async e => { const b = e.currentTarget; busy(b, true, 'Guardando…');
    const ids = lista.map(x => (x.on ? '' : 'X') + x.id);
    try { await guardar(ids, false); if (s.querySelector('[data-tarj-eq]')?.checked) await guardar(ids, true); await fin('Dashboard guardado.'); } catch (x) { busy(b, false); s.querySelector('.fld-err').textContent = x.message; } };
}
let TG_OBS = null, TG_RAF = 0;
function tgVigilar() {
  const main = document.querySelector('main#app'); if (!main || TG_OBS) return;
  // 2.18.13: se aplica en el mismo instante en que cambia la pantalla (antes de pintarla), no 250 ms después: así nunca se ven las tarjetas sin arreglar.
  // tgAplicar no vuelve a tocar lo que ya arregló, así que no se repite sin fin. Queda el repaso de 250 ms por si algo llega tarde.
  TG_OBS = new MutationObserver(() => { try { tgAplicar(main); } catch {} clearTimeout(TG_RAF); TG_RAF = setTimeout(() => tgAplicar(main), 250); });
  TG_OBS.observe(main, {childList: true, subtree: true});
}
/* 2.11.6 · Criterio único de atajos: toda tarjeta de cifras cuyo dato vive en otro módulo lleva a ese módulo
   (rótulo con chevron, toda la tarjeta es el enlace), con el filtro puesto cuando el módulo lo admite y solo si la persona puede abrirlo. */
function tarjIr(r) {
  if (ws) { if (r.filtro) ws.pendingFilter = r.filtro; if (r.pestana) ws.pendingOppTab = r.pestana; if (r.since) ws.contactSince = r.since; }
  go(MODS[r.mod].path);
  // La bandeja se dibuja dos veces al entrar (cargando y con datos): el filtro se vuelve a poner cuando ya está lista.
  if (r.filtro) { const fin = Date.now() + 6000; const poner = () => {
    if (R?.mod !== r.mod || Date.now() > fin) return;
    const btn = document.querySelector(`#view [data-live-filter="${r.filtro}"]`), act = document.querySelector('#view [data-live-filter][aria-pressed="true"]');
    if (btn && act?.dataset.liveFilter === 'all') btn.click();
    setTimeout(poner, 300);
  }; setTimeout(poner, 300); }
}
/* Atajos de las tarjetas del Dashboard (vienen de las pantallas de Mobile: se reconocen por su rótulo). */
const TB_ATAJOS = (() => {
  const b = {mod: 'bandeja', ayuda: 'Abrir la bandeja'}, sl = {mod: 'bandeja', filtro: 'unread', ayuda: 'Ver las conversaciones sin leer'},
    es = {mod: 'bandeja', filtro: 'waiting', ayuda: 'Ver las conversaciones que esperan respuesta'}, ct = {mod: 'contactos', ayuda: 'Abrir los contactos'},
    op = {mod: 'oportunidades', ayuda: 'Abrir las oportunidades'}, gn = {mod: 'oportunidades', pestana: 'won', ayuda: 'Abrir las ventas ganadas'},
    vt = {mod: 'ventas', ayuda: 'Abrir las ventas del mes'}, co = {mod: 'costos', ayuda: 'Abrir los costos del mes'};
  return {'Conversaciones': b, 'Conversaciones atendidas': b, 'Primera respuesta más lenta': b, 'Sin leer': sl, 'Sin leer ahora': sl, 'Esperando respuesta': es,
    'Contactos': ct, 'Leads del día': {...ct, since: 'hoy', ayuda: 'Ver los contactos de hoy'}, 'Oportunidades abiertas': op,
    'Ganadas en la cuenta este mes': gn, 'Valor cerrado': gn, 'Ticket promedio': gn, 'Tasa de cierre': gn, 'Velocidad de venta': gn,
    'Mis ventas del mes': vt, 'Ganancia real del mes': co, 'Costos de mercadeo y ventas': co, 'Ventas por cada 100 invertido': co,
    'Retorno por cada 100': co, 'Coste por lead': co, 'Coste por conversión': co, 'Costo por cierre': co,
    'Tiempo de respuesta promedio': b, 'Ganancia después de publicidad y comisiones': co, 'Tiempo de cierre promedio': gn,
    'Comisiones del equipo': {mod: 'equipo', ayuda: 'Abrir las comisiones del equipo'}};
})();
function tbAtajos(root) {
  if (R?.view !== 'ag_dashboard') return;
  root.querySelectorAll('.micro:not([data-tb-ir]), .hero:not([data-tb-ir])').forEach(m => {
    const h = m.querySelector(':scope > h3, :scope > div > .t-label'); if (!h || m.querySelector('.sk')) return;
    m.dataset.tbIr = '0';
    const txt = h.textContent.trim().replace(/\s*\(.*\)$/, '');
    if (txt === 'Leads entrantes sin asignar') return;
    // La tarjeta grande dice «Leads de hoy» o «Leads del período»: lleva a Contactos (los de hoy, si es hoy).
    const r = /^Leads/.test(txt) ? (/hoy/i.test(txt) ? TB_ATAJOS['Leads del día'] : TB_ATAJOS['Contactos']) : TB_ATAJOS[txt];
    if (!r || !MODS[r.mod] || !moduleAllowed(r.mod)) return;
    m.dataset.tbIr = '1'; m.classList.add('is-link'); m.setAttribute('role', 'link'); m.tabIndex = 0; m.title = r.ayuda;
    m.setAttribute('aria-label', `${h.textContent.trim()}: ${r.ayuda}`); h.insertAdjacentHTML('beforeend', icon('chevR'));
    const ir = e => { if (e.target.closest('button, a, input, select, .goal')) return; e.preventDefault(); tarjIr(r); };
    m.addEventListener('click', ir); m.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') ir(e); });
  });
}
/* 2.8.16 · cada cifra lleva a su módulo (con el filtro puesto cuando el módulo lo admite), si la persona puede abrirlo. */
const iniDestino = id => { const r = INI_TARJETAS[id]?.ir; return r && MODS[r.mod] && moduleAllowed(r.mod) ? r : null; };
const iniCifras = ids => ids.length ? ids.map(id => { const r = iniDestino(id), dentro = `<span class="ag-resumen-ic" aria-hidden="true">${icon(INI_TARJETAS[id].ic || 'pie')}</span><span class="inicio-resumen-l">${esc(INI_TARJETAS[id].t)}${r ? icon('chevR') : '<span class="ic" aria-hidden="true"></span>'}</span>${INI_TARJETAS[id].d ? `<span class="ag-resumen-s">${esc(INI_TARJETAS[id].d)}</span>` : ''}<strong class="inicio-resumen-v"><span class="sk w40"></span></strong><span class="inicio-resumen-d"><span class="sk w60"></span></span>`;
  return r ? `<a class="inicio-resumen-c is-link" data-ir="${id}" data-ir-go="${id}" href="${href(MODS[r.mod].path)}" title="${esc(r.ayuda)}" aria-label="${esc(INI_TARJETAS[id].t)}: ${esc(r.ayuda)}">${dentro}</a>` : `<div class="inicio-resumen-c" data-ir="${id}">${dentro}</div>`; }).join('') : '<p class="inicio-resumen-x">No elegiste cifras. Usa «Elegir cifras» para agregar alguna.</p>';
/* Catálogo de tarjetas de Ventas registradas: cada una se calcula con las ventas del mes que ya están en pantalla. */
const vgSuma = (items, fn) => items.reduce((o, v) => { const n = Number(fn(v)) || 0; if (n) o[v.moneda || 'USD'] = (o[v.moneda || 'USD'] || 0) + n; return o; }, {});
/** 2.50.28 · Montos por moneda → un solo total en US$ con la tasa BCV del día. `faltan` = monedas sin tasa: no se suman, se avisan. */
function vgEnUsd(porMoneda) {
  let usdT = 0; const otras = [], faltan = [];
  for (const [m, n] of Object.entries(porMoneda || {})) {
    if (!Number(n)) continue;
    if (m === 'USD' || m === 'USDT') { usdT += Number(n); continue; }
    const tasa = Number(finTasaSugerida(m)) || 0;
    if (tasa > 0) { usdT += Number(n) / tasa; otras.push(m); } else faltan.push(m);
  }
  const nom = l => l.map(m => ({VES: 'bolívares', EUR: 'euros'})[m] || m).join(' y ');
  return {usd: Math.round(usdT * 100) / 100, otras, faltan, nota: [otras.length ? `${nom(otras)} a la tasa BCV de hoy` : '', faltan.length ? `sin contar lo vendido en ${nom(faltan)}: falta la tasa del día` : ''].filter(Boolean).join('; ')};
}
const vgTop = (items, k) => { const m = new Map(); items.forEach(v => { const n = (typeof k === 'function' ? k(v) : v[k]) || ''; if (n) m.set(n, (m.get(n) || 0) + 1); }); return [...m.entries()].sort((a, b) => b[1] - a[1])[0] || null; };
const VG_TARJETAS = {
  cantidad: {t: 'Ventas del mes', ic: 'receipt', d: 'Cuántas ventas se registraron en el mes.', f: (d, r, mes) => ['', int(r.cantidad || 0), esc(mes)]},
  vendido: {t: 'Vendido', ic: 'coins', d: 'Primer cobro o valor de cada venta.', f: (d, r) => ['is-ok', esc(vgPorMoneda(r.vendido)), 'Primer cobro o valor de cada venta']},
  cobrado: {t: 'Cobrado en el mes', ic: 'check', d: 'Cobros marcados como pagados en el mes.', f: (d, r) => ['', esc(vgPorMoneda(r.cobrado)), 'Cobros marcados como pagados']},
  porCobrar: {t: 'Por cobrar en el mes', ic: 'clock', d: 'Lo que falta cobrar este mes y lo vencido.', f: (d, r) => { const venc = Object.values(r.vencido || {}).some(x => x > 0); return [venc ? 'is-warn' : '', esc(vgPorMoneda(r.porCobrar)), venc ? `Vencido: ${esc(vgPorMoneda(r.vencido))}` : 'Nada vencido']; }},
  vencido: {t: 'Cobros vencidos', ic: 'warn', d: 'Dinero atrasado y cuántas ventas lo tienen.', f: (d, r) => { const n = d.items.filter(v => v.estado === 'vencida').length; return [n ? 'is-warn' : '', esc(vgPorMoneda(r.vencido)), n ? `${int(n)} ${n === 1 ? 'venta' : 'ventas'} con cobro vencido` : 'Nada vencido']; }},
  ticket: {t: 'Ticket promedio', ic: 'wallet', d: 'Lo vendido dividido entre las ventas del mes.', f: (d, r) => { const o = {}; Object.entries(r.vendido || {}).forEach(([m, v]) => { const n = d.items.filter(x => (x.moneda || 'USD') === m).length; if (n) o[m] = v / n; }); return ['', esc(vgPorMoneda(o)), 'Por venta']; }},
  mensual: {t: 'Ingreso recurrente al mes', ic: 'sync', d: 'Lo que suman al mes las ventas recurrentes (semanal, anual… llevado a un mes).', f: d => { const rec = d.items.filter(v => v.cobro === 'recurrente'); return ['is-ok', esc(vgPorMoneda(vgSuma(rec, v => (Number(v.monto) || 0) * (FREC_MES[v.frecuencia] || 1)))), `${int(rec.length)} ${rec.length === 1 ? 'venta recurrente' : 'ventas recurrentes'}`]; }},
  recurrentes: {t: 'Ventas recurrentes', ic: 'sync', d: 'Cuántas ventas son de cobro recurrente.', f: d => { const n = d.items.filter(v => v.cobro === 'recurrente').length, t = d.items.length; return ['', int(n), t ? `${Math.round(100 * n / t)} % de las ventas` : 'Sin ventas']; }},
  unicas: {t: 'Pagos y ventas únicas', ic: 'receipt', d: 'Ventas de pago único o de venta única.', f: d => { const u = d.items.filter(v => v.cobro !== 'recurrente'); return ['', int(u.length), esc(vgPorMoneda(vgSuma(u, v => v.total ?? v.monto)))]; }},
  noRecurrentes: {t: 'Ventas no recurrentes', ic: 'receipt', d: 'Ventas de pago único (un pago, o repartido en cuotas).', f: d => { const u = d.items.filter(v => v.cobro === 'unico'); return ['', int(u.length), esc(vgPorMoneda(vgSuma(u, v => v.total ?? v.monto)))]; }},
  ventaUnica: {t: 'Ventas únicas', ic: 'wallet', d: 'Se venden y se cobran en el momento.', f: d => { const u = d.items.filter(v => v.cobro === 'venta'); return ['', int(u.length), esc(vgPorMoneda(vgSuma(u, v => v.total ?? v.monto)))]; }},
  pagadas: {t: 'Ventas pagadas', ic: 'check', d: 'Ventas con todos sus cobros pagados.', f: d => { const n = d.items.filter(v => v.estado === 'pagada').length; return ['', int(n), `de ${int(d.items.length)} del mes`]; }},
  clientes: {t: 'Clientes', ic: 'users', d: 'Clientes distintos que compraron en el mes.', f: d => { const n = new Set(d.items.map(v => v.contactoId ? 'c:' + v.contactoId : norm(v.cliente?.documento || v.cliente?.correo || v.cliente?.nombre || v.id))).size; /* 2.9.0: el contacto de la cuenta identifica al cliente */ return ['', int(n), n && d.items.length > n ? `${int(d.items.length - n)} compraron más de una vez` : 'Una compra cada uno']; }},
  vendedor: {t: 'Quien más vendió', ic: 'team', d: 'La persona con más ventas en el mes.', f: d => { const x = vgTop(d.items, 'vendedor'); return ['', x ? esc(x[0]) : '—', x ? `${int(x[1])} ${x[1] === 1 ? 'venta' : 'ventas'}` : 'Sin vendedor indicado']; }},
  producto: {t: 'Lo más vendido', ic: 'wallet', d: 'El producto o servicio con más ventas en el mes.', f: d => { const x = vgTop(d.items, 'producto'); return ['', x ? esc(x[0]) : '—', x ? `${int(x[1])} ${x[1] === 1 ? 'venta' : 'ventas'}` : 'Sin ventas']; }},
  porCompletar: {t: 'Ventas por completar', ic: 'warn', d: 'Oportunidades ganadas a las que les falta el formulario de venta.', f: d => { const n = (d.pendientes || []).length; return [n ? 'is-warn' : '', int(n), n ? 'Falta el formulario de venta' : 'Todo completo']; }},
};
const VG_TARJ_DEFECTO = ['cantidad', 'vendido', 'cobrado', 'porCobrar'];
/* ---------- 2.8.13 · Dashboard: «Ventas del mes y del año» ----------
   Cada mes sale del reporte mensual si lo trae; si no, de lo vendido en las ventas registradas. La meta, de Configuración mensual.
   Solo para quien ve cifras del equipo. */
const VT = {carga: null, t: 0, datos: null};
const vtPuede = () => esSuperAdmin() || (puede('equipo.metricas') && puede('finanzas'));
async function vtCargar(mesPedido) {
  const ymP = /^\d{4}-\d{2}$/.test(mesPedido || '') && mesPedido <= mesActualYM() ? mesPedido : mesActualYM(); // 2.9.7: Gestión Comercial pide el mes que se está viendo
  if (VT.datos && VT.datos.ym === ymP && Date.now() - VT.t < 60000) return VT.datos;
  if (VT.carga && VT.cargaYm === ymP) return VT.carga;
  VT.cargaYm = ymP;
  VT.carga = (async () => {
    const ym = ymP, y = Number(ym.slice(0, 4));
    await Promise.all([cargarTablero().catch(() => null), faCargar(), mesCfgCargar(ym, true)]);
    const rep = TB.estado === 'listo' && TB.api?.ventasDelAnio ? {[y]: TB.api.ventasDelAnio(y), [y - 1]: TB.api.ventasDelAnio(y - 1)} : {};
    const reg = {}; (FA.datos?.items || []).forEach(v => { const k = String(v.fecha).slice(0, 7); reg[k] = (reg[k] || 0) + (Number(v.monto) || 0); });
    const fuente = {reporte: [], registradas: []};
    const valor = (yy, m) => { const k = `${yy}-${String(m + 1).padStart(2, '0')}`; if (k > ym) return null; const r = rep[yy]?.[m]; if (r != null) { fuente.reporte.push(k); return r; } if (reg[k] != null) { fuente.registradas.push(k); return reg[k]; } return null; };
    const anio = yy => Array.from({length: 12}, (_, m) => valor(yy, m));
    VT.datos = {ym, y, act: anio(y), ant: anio(y - 1), meta: mesCfg('teamGoal'), fuente}; VT.t = Date.now();
    return VT.datos;
  })().finally(() => { VT.carga = null; });
  return VT.carga;
}
/** Gráfica de líneas: año actual (línea con área), año anterior (punteada) y meta (raya). */
function vtGrafica({labels, values, prev, meta, alto = 260}) {
  const W = 620, H = alto, L = 58, R = 18, T = 22, B = 36, iw = W - L - R, ih = H - T - B;
  const todos = [...values, ...prev, meta].filter(v => typeof v === 'number');
  if (!todos.length) return '<p class="empty"><b>Sin datos para graficar</b>Aparecen al registrar ventas o cargar el reporte.</p>';
  const tope = Math.max(...todos) * 1.15 || 1, paso = Math.pow(10, Math.floor(Math.log10(tope))) * (tope / Math.pow(10, Math.floor(Math.log10(tope))) > 5 ? 2 : tope / Math.pow(10, Math.floor(Math.log10(tope))) > 2 ? 1 : .5), max = Math.ceil(tope / paso) * paso;
  const x = i => L + (labels.length === 1 ? iw / 2 : i * iw / (labels.length - 1)), y = v => T + ih - (v / max) * ih;
  const k = v => v >= 1000 ? `${new Intl.NumberFormat('es-VE', {maximumFractionDigits: 1}).format(v / 1000)} mil` : NI.format(Math.round(v));
  let g = '';
  for (let v = 0; v <= max + 1e-9; v += paso) g += `<line class="vt-grid" x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}"/><text class="vt-ax" x="${L - 8}" y="${y(v) + 4}" text-anchor="end">${k(v)}</text>`;
  labels.forEach((l, i) => { g += `<text class="vt-ax" x="${x(i)}" y="${H - 10}" text-anchor="middle">${esc(l)}</text>`; });
  const tramo = arr => { const out = []; let cur = []; arr.forEach((v, i) => { if (typeof v === 'number') cur.push([x(i), y(v)]); else if (cur.length) { out.push(cur); cur = []; } }); if (cur.length) out.push(cur); return out; };
  tramo(prev).forEach(t => { g += `<polyline class="vt-prev" points="${t.map(p => p.join(',')).join(' ')}"/>`; });
  tramo(values).forEach(t => { if (t.length > 1) g += `<polygon class="vt-area" points="${t[0][0]},${y(0)} ${t.map(p => p.join(',')).join(' ')} ${t.at(-1)[0]},${y(0)}"/>`; g += `<polyline class="vt-line" points="${t.map(p => p.join(',')).join(' ')}"/>`; });
  if (typeof meta === 'number' && meta > 0) g += `<line class="vt-meta" x1="${L}" x2="${W - R}" y1="${y(meta)}" y2="${y(meta)}"/><text class="vt-meta-t" x="${L + 6}" y="${y(meta) - 7}">Meta del mes</text>`;
  const ult = values.reduce((n, v, i) => typeof v === 'number' ? i : n, -1);
  values.forEach((v, i) => { if (typeof v === 'number') g += `<circle class="vt-pt ${i === ult ? 'is-last' : ''}" cx="${x(i)}" cy="${y(v)}" r="${i === ult ? 6 : 4.5}"><title>${esc(labels[i])}: ${esc(usd(v))}${typeof prev[i] === 'number' ? ` · año anterior ${esc(usd(prev[i]))}` : ''}</title></circle>`; });
  return `<svg class="vt-chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(labels.map((l, i) => `${l}: ${typeof values[i] === 'number' ? usd(values[i]) : 'sin dato'}`).join(', '))}">${g}</svg>`;
}
const vtMesCorto = m => mesNombre(`2000-${String(m + 1).padStart(2, '0')}`).slice(0, 3);
function vtFuenteTxt(f) {
  const et = k => `${vtMesCorto(Number(k.slice(5, 7)) - 1).toLowerCase()} ${k.slice(2, 4)}`, abs = k => Number(k.slice(0, 4)) * 12 + Number(k.slice(5, 7));
  const rangos = l => { const o = [...new Set(l)].sort(), out = []; o.forEach(k => { const r = out.at(-1); if (r && abs(k) === abs(r[1]) + 1) r[1] = k; else out.push([k, k]); }); return out.map(([a, b]) => a === b ? et(a) : `${et(a)} a ${et(b)}`).join(', '); };
  const p = [f.reporte.length ? `reporte mensual (${rangos(f.reporte)})` : '', f.registradas.length ? `ventas registradas (${rangos(f.registradas)})` : ''].filter(Boolean);
  return p.length ? 'Fuente: ' + p.join(' y ') + '.' : '';
}
/** 2.9.6 · De dónde sale la cifra del mes, para que no choque con «Ganadas en la cuenta» (lo marcado como ganado en la cuenta). */
function vtDeDonde(d) {
  const f = d.fuente || {};
  if ((f.reporte || []).includes(d.ym)) return ' · según el reporte mensual';
  if ((f.registradas || []).includes(d.ym)) return ' · según las ventas registradas';
  return '';
}
function vtHtml(d, partes = ['mes', 'anio']) {
  const m = Number(d.ym.slice(5, 7)) - 1, mesL = mesNombre(d.ym).split(' ')[0].toLowerCase();
  const v = d.act[m], va = d.ant[m], meta = d.meta;
  const seis = Array.from({length: 6}, (_, i) => { const a = d.y * 12 + m - 5 + i, yy = Math.floor(a / 12), mm = a % 12; const arr = yy === d.y ? d.act : yy === d.y - 1 ? d.ant : []; return {l: vtMesCorto(mm), v: arr[mm] ?? null, p: yy === d.y ? d.ant[mm] ?? null : null}; });
  const dif = typeof v === 'number' && typeof va === 'number' ? v - va : null, falta = typeof meta === 'number' && meta > 0 ? meta - (v || 0) : null;
  const frase = [dif != null ? `<span class="${dif >= 0 ? 'up' : 'down'}">${dif >= 0 ? '+' : '−'}${esc(usd(Math.abs(dif)))}</span> respecto a ${mesL} de ${d.y - 1}.` : `Sin datos de ${mesL} de ${d.y - 1} para comparar.`, falta == null ? 'Sin meta cargada en Configuración mensual.' : falta > 0 ? `Faltan <b>${esc(usd(falta))}</b> para alcanzar la meta del mes${vtDeDonde(d).replace(' · ', ', ')}.` : `Meta del mes cumplida por <b>${esc(usd(-falta))}</b>${vtDeDonde(d).replace(' · ', ', ')}.`].join(' ');
  const mesPanel = `<section class="panel vt-panel"><div class="panel-h"><div><h2 class="t-panel">Ventas del mes</h2><p>Lo vendido en ${mesL} frente al año anterior y a la meta.</p></div></div><div class="vt-main">
    <div class="vt-txt"><p class="vt-label">Ventas de ${mesL} de ${d.y}${vtDeDonde(d)}</p><p class="vt-big">${typeof v === 'number' ? esc(usd(v)) : '—'}</p><p class="vt-sent">${frase}</p>
      <dl class="vt-cmp"><div><dt><i class="vt-sw is-act"></i>${esc(mesNombre(d.ym))}</dt><dd class="vt-cmp-t">Ventas de cada mes</dd></div><div><dt><i class="vt-sw is-prev"></i>${esc(mesNombre(d.ym).replace(String(d.y), String(d.y - 1)))}</dt><dd>${typeof va === 'number' ? esc(usd(va)) : '—'}</dd></div><div><dt><i class="vt-sw is-meta"></i>Meta del mes</dt><dd>${typeof meta === 'number' && meta > 0 ? esc(usd(meta)) : '—'}</dd></div></dl></div>
    <div class="vt-c">${vtGrafica({labels: seis.map(x => x.l), values: seis.map(x => x.v), prev: seis.map(x => x.p), meta})}</div></div></section>`;
  const meses = d.act.slice(0, m + 1).map((x, i) => ({i, v: x, p: d.ant[i]})).filter(x => typeof x.v === 'number');
  const comp = meses.filter(x => typeof x.p === 'number'), arriba = comp.filter(x => x.v > x.p).length;
  const mejor = meses.reduce((a, x) => !a || x.v > a.v ? x : a, null), bajo = meses.reduce((a, x) => !a || x.v < a.v ? x : a, null);
  const prom = meses.length ? meses.reduce((t, x) => t + x.v, 0) / meses.length : null;
  const anioPanel = `<section class="panel vt-panel"><div class="panel-h"><div><h2 class="t-panel">Tendencia del año</h2><p>${d.y} mes a mes, frente a ${d.y - 1}.</p></div></div><div class="vt-main">
    <div class="vt-txt">${comp.length ? `<p class="vt-label">Meses con ventas por encima de ${d.y - 1}</p><p class="vt-big">${int(arriba)} de ${int(comp.length)}</p>` : `<p class="vt-label">Meses con ventas en ${d.y}</p><p class="vt-big">${int(meses.length)}</p>`}
      <p class="vt-sent">${mejor ? `El mejor mes fue <b>${esc(mesNombre(`${d.y}-${String(mejor.i + 1).padStart(2, '0')}`).split(' ')[0].toLowerCase())}</b>${bajo && bajo.i !== mejor.i ? ` y el más bajo, <b>${esc(mesNombre(`${d.y}-${String(bajo.i + 1).padStart(2, '0')}`).split(' ')[0].toLowerCase())}</b>` : ''}.` : 'Todavía no hay ventas este año.'}</p>
      <dl class="vt-cmp"><div><dt>Mejor mes</dt><dd>${mejor ? esc(usd(mejor.v)) : '—'}</dd></div><div><dt>Mes más bajo</dt><dd>${bajo ? esc(usd(bajo.v)) : '—'}</dd></div><div><dt>Promedio mensual</dt><dd>${prom != null ? esc(usd(prom)) : '—'}</dd></div></dl></div>
    <div class="vt-c">${vtGrafica({labels: Array.from({length: 12}, (_, i) => vtMesCorto(i)), values: d.act, prev: d.ant, meta: null})}<div class="vt-leyenda"><span><i class="vt-sw is-act"></i>${d.y}</span><span><i class="vt-sw is-prev"></i>${d.y - 1}</span><small>${esc(vtFuenteTxt(d.fuente))}</small></div></div></div></section>`;
  return (partes.includes('mes') ? mesPanel : '') + (partes.includes('anio') ? anioPanel : '');
}
function vtInyectar(root) {
  if (R?.view !== 'ag_dashboard' || !vtPuede()) return;
  const body = root.querySelector('#dashboard-body'); if (!body || body.querySelector('[data-vt]') || !body.querySelector('.t-sec-row, .t-sec')) return;
  const sec = document.createElement('div'); sec.dataset.vt = '1'; sec.className = 'vt-sec';
  sec.innerHTML = `<div class="t-sec-row"><div><h2 class="t-sec">Ventas del mes y del año</h2><p>Del reporte mensual cuando lo trae; si no, de las ventas registradas. «Ganadas en la cuenta» (arriba) cuenta solo lo marcado como ganado en la cuenta.</p></div></div><div class="vt-cuerpo"><section class="panel"><span class="sk w80"></span><span class="sk w60"></span></section></div>`;
  body.append(sec);
  vtCargar().then(d => { const c = sec.querySelector('.vt-cuerpo'); if (c && sec.isConnected) c.innerHTML = vtHtml(d); }).catch(() => { const c = sec.querySelector('.vt-cuerpo'); if (c) c.innerHTML = '<section class="panel"><p class="empty"><b>No se pudieron leer las ventas</b>Vuelve a abrir el tablero en un momento.</p></section>'; });
}
/* ---------- 2.10.0 · Secciones que salieron del Dashboard (pedido del usuario: mover, no copiar) ----------
   «Inversión en anuncios» va al final de Costos (con o sin reporte) y «Embudo por etapa» al final de Oportunidades → Embudos.
   Mismos datos que tenían en el Tablero: workspace/ads (+ campañas de Meta) y las oportunidades abiertas por etapa de workspace/dashboard. */
function coAdsInyectar(root) {
  if (R?.view !== 'tc_costos' || !root || root.querySelector('[data-co-ads]') || !conectada() || typeof window.AgoraPintarAds !== 'function') return;
  const cab = root.querySelector('.hx-top, .mod-h'); if (!cab?.parentElement) return;
  const sec = document.createElement('div'); sec.dataset.coAds = '1'; sec.className = 'vt-sec gc-graf co-ads';
  sec.innerHTML = '<section class="panel"><span class="sk w80"></span><span class="sk w60"></span></section>';
  cab.parentElement.append(sec);
  const mes = (typeof VG !== 'undefined' && VG.mes && TB.estado !== 'listo' ? VG.mes : PERIODO) || mesActualYM(), hoy = hoyYMD();
  (async () => {
    let a = null;
    try { a = await agoraApi(`workspace/ads?period=${encodeURIComponent(mes)}&date=${hoy}`); } catch { a = null; }
    if (a && a.estado === 'ok' && !(a.campanas || []).length) {
      try { const cm = await agoraApi(`workspace/campanas?mes=${encodeURIComponent(mes)}`); if (Array.isArray(cm?.campanas)) a.campanas = cm.campanas.filter(c => Number(c.inversion) > 0).map(c => ({nombre: c.nombre, gasto: c.inversion, conversiones: c.resultados})); } catch { /* sin campañas */ }
    }
    if (!sec.isConnected) return;
    if (!a) { sec.remove(); return; }
    window.AgoraPintarAds(sec, a, mesNombre(mes).toLowerCase());
  })();
}
if (V.tc_costos) { const m0 = V.tc_costos.mounted; V.tc_costos.mounted = function (root) { m0?.call(this, root); try { coAdsInyectar(root || document.getElementById('app')); } catch {} }; }
const OPE = {d: null, t: 0, p: null};
function opEmbudoInyectar(root) {
  if (R?.view !== 'ag_board' || !root) return;
  const pane = root.querySelector('#opp-pane'); if (!pane) return;
  const enEmbudos = root.querySelector('.opp-tabs button')?.classList.contains('on') !== false && !!pane.querySelector('.kanban');
  let sec = root.querySelector('[data-op-embudo]');
  if (!enEmbudos) { if (sec) sec.hidden = true; return; }
  if (sec) { sec.hidden = false; if (sec.nextElementSibling) root.append(sec); return; }
  sec = document.createElement('div'); sec.dataset.opEmbudo = '1'; sec.className = 'vt-sec gc-graf op-embudo';
  sec.innerHTML = `<div class="t-sec-row"><div><h2 class="t-sec">Embudo por etapa</h2><p>Cuánto hay en juego en cada etapa de tus embudos.</p></div></div><section class="panel"><span class="sk w80"></span><span class="sk w60"></span></section>`;
  root.append(sec);
  const pintar = d => {
    const o = d?.opportunities; const p = sec.querySelector('section.panel'); if (!p) return;
    if (!o) { sec.remove(); return; }
    const st = Array.isArray(o.stages) ? o.stages : [], porValor = st.some(x => Number(x.value) > 0);
    const filas = [...st].sort((a, b) => porValor ? (Number(b.value) || 0) - (Number(a.value) || 0) : (Number(b.count) || 0) - (Number(a.count) || 0))
      .map(x => ({l: x.name, v: porValor ? Number(x.value) || 0 : Number(x.count) || 0, texto: (porValor ? usd(Number(x.value) || 0) + ' · ' : '') + `${int(Number(x.count) || 0)} oportunidad${Number(x.count) === 1 ? '' : 'es'}`}));
    p.outerHTML = panel('Oportunidades abiertas', 'Ordenadas por monto, de la etapa con más dinero a la que menos.', filas.length ? barras(filas) + (o.sampled ? '<p class="src">Se resumen las oportunidades abiertas más recientes.</p>' : '') : '<p class="empty"><b>Sin oportunidades abiertas</b>Todavía no hay oportunidades abiertas en esta cuenta.</p>');
  };
  if (OPE.d && Date.now() - OPE.t < 60000) { pintar(OPE.d); return; }
  OPE.p ??= agoraApi(dashPedido()).then(d => { OPE.d = d; OPE.t = Date.now(); return d; }).catch(() => null).finally(() => { OPE.p = null; });
  OPE.p.then(d => { if (sec.isConnected) pintar(d); });
}

/* ---------- 5. Tablero del Inicio: la tarjeta de ventas lee las ventas registradas ---------- */
if (typeof TB_TARJETAS === 'object' && typeof tbValor === 'function' && typeof tbDatos === 'function') {
  TB_TARJETAS.ventasRegistradas = {t: 'Ventas registradas', ic: 'receipt', mod: 'ventas', d: 'Ventas del mes registradas al ganar, y lo que falta por cobrar.'};
  const datosBase = tbDatos, valorBase = tbValor;
  tbDatos = async function () {
    const d = await datosBase();
    if (d && !('ventas' in d)) { const ids = tbConfig().tarjetas.filter(tbVisible); d.ventas = ids.some(x => x === 'ventasMes' || x === 'ventasRegistradas') ? await agoraApi('workspace/ventas?mes=' + mesActualYM()).catch(() => null) : null; }
    return d;
  };
  tbValor = function (id, d) {
    const r = d?.ventas?.resumen;
    if (id === 'ventasRegistradas') return r ? [int(r.cantidad || 0), r.cantidad ? `${vgPorMoneda(r.vendido)} · por cobrar ${vgPorMoneda(r.porCobrar)}` : 'Ninguna este mes'] : ['—', 'Sin datos por ahora'];
    if (id === 'ventasMes' && r && r.cantidad > 0 && !d.mes?.sales?.total) return [vgPorMoneda(r.vendido), `${int(r.cantidad)} ${r.cantidad === 1 ? 'venta registrada' : 'ventas registradas'}`];
    return valorBase(id, d);
  };
}
/* ---------- Inicio: tarjetas con semáforo ---------- */
function kpiCfgCargar(force) {
  if (KPI_CFG && !force && Date.now() - KPI_CFG_T < 60000) return Promise.resolve(KPI_CFG);
  KPI_CFG_P ??= agoraApi('workspace/indicadores?period=' + mesActualYM()).then(d => { KPI_CFG = {kpis: d.config?.kpis || [], fuentes: d.fuentes || []}; KPI_CFG_T = Date.now(); return KPI_CFG; }).finally(() => { KPI_CFG_P = null; });
  return KPI_CFG_P;
}
const kpiHref = k => { const mod = KPI_FUENTE[k.fuente === 'personalizado' ? k.formula?.a : k.fuente]?.[1]; return MODS[mod] && moduleAllowed(mod) && !moduloOculto(mod) ? MODS[mod].path : null; };
function kpiTarjeta(k, val, cargando) {
  const st = cargando ? null : kpiEstado(k, val), link = kpiHref(k), tag = link ? `a href="${href(link)}"` : 'div';
  return `<${tag} class="kpi-card ${st ? 'kpi-' + st.e : ''}" data-kpi-card="${esc(k.id)}"><span class="kpi-card-t">${esc(k.nombre)}</span>
    <strong class="kpi-card-v">${cargando ? '<span class="sk w60"></span>' : esc(kpiFmt(k, val))}</strong>
    <span class="kpi-barra" aria-hidden="true"><i style="width:${st ? Math.max(4, Math.min(100, st.r)) : 0}%"></i></span>
    <span class="kpi-card-d">${cargando ? '<span class="sk w80"></span>' : `${esc(kpiMetaTxt(k))}${st ? ` · <b>${Math.round(st.r)} % · ${esc(KPI_ESTADOS[st.e])}</b>` : ''}`}</span>${cargando ? '' : (f => f ? `<span class="kpi-card-d">${esc(f)}</span>` : '')(kpiFalta(k, val, st))}</${link ? 'a' : 'div'}>`;
}
async function kpiInicio(root) {
  if (!root || !agoraReady() || root.querySelector('.kpi-inicio')) return;
  const ancla = root.querySelector('.tb-inicio') || root.querySelector('.operations-heading'); if (!ancla) return;
  const epoch = NAV_EPOCH;
  const cfg = await kpiCfgCargar().catch(() => null); if (!cfg || epoch !== NAV_EPOCH || !ancla.isConnected || root.querySelector('.kpi-inicio')) return;
  /* 2.6.0 · solo los indicadores con meta: sin meta no hay avance que mostrar. */
  const lista = cfg.kpis.filter(k => k.activo && k.inicio && k.meta != null && k.meta !== ''); if (!lista.length) return;
  ancla.insertAdjacentHTML('afterend', `<section class="kpi-inicio" aria-labelledby="kpi-inicio-t"><div class="tb-inicio-h"><h2 id="kpi-inicio-t">Indicadores clave<span>Tu avance contra la meta</span></h2>${esAdmin() || esSuperAdmin() ? `<a class="btn btn-sm" href="${href('/personalizar')}" data-kpi-ir>${icon('tune')}Ajustar metas</a>` : ''}</div><div class="kpi-grid">${lista.map(k => kpiTarjeta(k, null, true)).join('')}</div></section>`);
  root.querySelector('[data-kpi-ir]')?.addEventListener('click', () => { PZ_TAB = 'indicadores'; });
  const v = await kpiValores(lista).catch(() => null);
  const box = root.querySelector('.kpi-inicio .kpi-grid'); if (!box || epoch !== NAV_EPOCH) return;
  box.innerHTML = lista.map(k => kpiTarjeta(k, kpiValor(k, v || {}), false)).join('');
  box.insertAdjacentHTML('afterend', kpiReco(lista, v || {}));
}
/** 2.6.1 · llena el resumen de hoy del Inicio con las cifras del tablero (la misma lectura, guardada un minuto).
    2.8.7 · cada persona elige qué cifras ver («Elegir cifras»); solo se pide a la cuenta lo que hace falta. */
async function inicioResumen(root) {
  const box = root?.querySelector('.inicio-resumen'); if (!box || !ws?.current()) return;
  const epoch = NAV_EPOCH;
  box.addEventListener('click', e => {
    const a = e.target.closest('[data-ir-go]'); if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return;
    const r = iniDestino(a.dataset.irGo); if (!r) return; e.preventDefault();
    tarjIr(r);
  });
  box.querySelector('[data-ir-editar]')?.addEventListener('click', () => tarjEditar('inicio', INI_TARJETAS, INI_DEFECTO, 'Resumen del día', () => { if (root.isConnected) { box.querySelector('.inicio-resumen-g').innerHTML = iniCifras(tarjElegidas('inicio', INI_TARJETAS, INI_DEFECTO)); inicioResumenLlenar(box, epoch); } }));
  if (!TARJ.inicio?.cargado) { await tarjCargar('inicio'); if (epoch !== NAV_EPOCH || !box.isConnected) return; box.querySelector('.inicio-resumen-g').innerHTML = iniCifras(tarjElegidas('inicio', INI_TARJETAS, INI_DEFECTO)); }
  inicioResumenLlenar(box, epoch);
}
async function inicioResumenLlenar(box, epoch) {
  const ids = tarjElegidas('inicio', INI_TARJETAS, INI_DEFECTO); if (!ids.length) return;
  const cid = encodeURIComponent(ws.current()), fuentes = new Set(ids.map(id => INI_TARJETAS[id].fuente)), intento = p => p.then(v => v, () => null);
  const [dash, dia, tareas, won] = await Promise.all([
    fuentes.has('dash') ? intento(agoraApi(dashPedido(`workspace/dashboard?connectionId=${cid}&`))) : null,
    fuentes.has('dia') ? intento(agoraApi(`workspace/dia?connectionId=${cid}`)) : null,
    fuentes.has('tareas') ? intento(agoraApi('workspace/tareas')) : null,
    fuentes.has('won') ? intento(agoraApi(`workspace/won?connectionId=${cid}`)) : null,
  ]);
  if (epoch !== NAV_EPOCH || !box.isConnected) return;
  const datos = {dash, dia, tareas, won};
  if (!Object.values(datos).some(Boolean)) { box.querySelector('.inicio-resumen-g').innerHTML = sinEnlace() // 2.12.14 · M3
    ? '<p class="inicio-resumen-x"><b>Tu usuario no está enlazado con la cuenta.</b> Por eso no ves las cifras de hoy. Pídele a quien administra tu subcuenta que te enlace en Usuarios y roles.</p>'
    : '<p class="inicio-resumen-x">No se pudieron leer las cifras de hoy. Ábrelas en el Dashboard.</p>'; return; }
  ids.forEach(id => {
    const c = box.querySelector(`[data-ir="${id}"]`); if (!c) return;
    const x = INI_TARJETAS[id], d = datos[x.fuente]; let v = ['—', 'Sin dato por ahora'];
    if (d) { try { v = x.f(d); } catch { v = ['—', '']; } }
    c.querySelector('.inicio-resumen-v').textContent = v[0]; c.querySelector('.inicio-resumen-d').textContent = v[1] || '';
  });
}
if (V.centro) { const montar = V.centro.mounted; V.centro.mounted = function (root) { montar?.call(this, root); inicioResumen(root); kpiInicio(root); }; }
/* ---------- ARP Comercial: nombre propio y chip de meta (capa sobre agora-modulos.js) ---------- */
function kpiArp(root) {
  if (!root || !agoraReady()) return;
  if (!KPI_CFG || Date.now() - KPI_CFG_T > 120000) { if (!KPI_CFG_P) kpiCfgCargar(true).then(() => root.isConnected && kpiArp(root)).catch(() => {}); if (!KPI_CFG) return; }
  const lista = KPI_CFG.kpis.filter(k => k.activo && KPI_ARP[k.fuente]); if (!lista.length) return;
  if (!KPI_VAL && !KPI_VAL_P) kpiValores(KPI_CFG.kpis).then(() => root.isConnected && kpiArp(root)).catch(() => {});
  root.querySelectorAll('.micro, .hero').forEach(el => {
    const h = el.querySelector(':scope > h3, .t-label'); if (!h) return;
    const orig = h.dataset.kpiOrig || h.textContent.trim();
    const k = lista.find(x => KPI_ARP[x.fuente].test(orig)); if (!k) return;
    const def = kpiFuente(k.fuente)?.nombre;
    if (el.matches('.micro') && h.matches('h3') && !h.children.length) {
      const quiero = k.nombre && k.nombre !== def ? k.nombre : orig;
      if (h.textContent !== quiero) { h.dataset.kpiOrig = orig; h.textContent = quiero; h.title = quiero !== orig ? 'Antes: ' + orig : ''; }
    }
    const st = KPI_VAL ? kpiEstado(k, kpiValor(k, KPI_VAL)) : null;
    let chip = el.querySelector(':scope > .kpi-chip');
    if (k.meta == null || k.meta === '') { chip?.remove(); return; }
    const falta = st ? kpiFalta(k, kpiValor(k, KPI_VAL), st) : '', txt = `${kpiMetaTxt(k)}${st ? ` · ${Math.round(st.r)} %` : ''}${falta ? ' · ' + falta.toLowerCase().replace('us$', 'US$') : ''}`, cls = `kpi-chip ${st ? 'kpi-' + st.e : ''}`;
    if (!chip) { chip = document.createElement('span'); el.append(chip); }
    if (chip.className !== cls) chip.className = cls;
    if (chip.textContent !== txt) { chip.textContent = txt; chip.title = st ? KPI_ESTADOS[st.e] : 'Sin dato para comparar'; }
  });
}
