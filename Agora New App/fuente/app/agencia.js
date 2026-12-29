/* © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt. */
"use strict";
/* Ágora · módulo agencia. Fuente de public_html/assets/agora-app.js: se edita aquí y luego python3 tools/unir-app.py. */


/* ---------- Roles (espejo de Seguridad/Roles.php) ---------- */
const PERMISOS = {MASTER: ['ver', 'editar', 'enviar', 'revocar', 'usuarios'], SUPERADMIN: ['ver', 'editar', 'enviar', 'revocar', 'usuarios'], ADMIN: ['ver', 'editar', 'enviar', 'revocar', 'usuarios'], SUPERVISOR: ['ver', 'editar'], EJECUTIVO: ['ver', 'editar', 'enviar', 'revocar'], CONSULTA: ['ver'], REMITENTE: ['ver', 'editar', 'enviar', 'revocar'], VISOR: ['ver']};
const ROLES = {
  MASTER:{l:'Master · Dueño'}, SUPERADMIN:{l:'Superadmin de Agencia'}, USUARIO:{l:'Usuario de subcuenta'},
  ADMIN: {l: 'Administración', d: 'Todo, incluidas las personas y el registro. Ve todos los convenios.'},
  REMITENTE: {l: 'Remitente', d: 'Crea, edita, envía y revoca los convenios que tiene asignados.'},
  VISOR: {l: 'Consulta', d: 'Solo consulta los convenios que tiene asignados.'},
};
let ME = null;
let NAV_EPOCH = 0;
let SWITCHING = false;
const NAV_REQUESTS = new Set();
async function navigationFetch(url, options) {
  const controller = new AbortController();
  NAV_REQUESTS.add(controller);
  const timeout = setTimeout(() => controller.abort(), 20000);
  try { return await fetch(url, {...options, signal:controller.signal}); }
  finally { clearTimeout(timeout); NAV_REQUESTS.delete(controller); }
}
const staleContext = () => Object.assign(new Error('La subcuenta cambió. Vuelve a abrir el módulo.'), {staleContext: true});
function checkContext(epoch) { if (epoch !== NAV_EPOCH) throw staleContext(); }

var SIN_ROL = false; /* 2.30.0 · al calcular si un módulo aplica a la subcuenta sin mirar el rol (el rol es solo una plantilla) */
const can = p => SIN_ROL || !!ME && (PERMISOS[ME.rol] || (ME.rol === 'USUARIO' ? ['ver'] : [])).includes(p);

const ESTADO = {
  BORRADOR: {l: 'Borrador', c: 'sc-gray', plural: 'Borradores'},
  ENVIADO: {l: 'Enviado', c: 'sc-info', plural: 'Enviados'},
  FIRMADO: {l: 'Firmado', c: 'sc-ok', plural: 'Firmados'},
  REVOCADA: {l: 'Revocado', c: 'sc-bad', plural: 'Revocados'},
};
// 2.38.2 · Estado del contrato: Borrador → Enviado → Visto (el cliente abrió el enlace) → Firmado (o Revocado).
// Se muestra con una marca pequeña de color y el nombre, sin píldora (pedido del usuario).
const CT_EST = {BORRADOR: 'Borrador', ENVIADO: 'Enviado', VISTO: 'Visto', FIRMADO: 'Firmado', REVOCADA: 'Revocado'};
const ctEstado = (e, visto) => e === 'ENVIADO' && visto ? 'VISTO' : e;
const chip = (e, visto) => { const k = ctEstado(e, visto); return `<span class="ct-est ct-${k.toLowerCase()}"${k === 'VISTO' ? ` title="Lo abrió el ${esc(fstamp(visto))}"` : ''}><i aria-hidden="true"></i>${esc(CT_EST[k] || k)}</span>`; };
const vistoDe = d => d.visto && +d.visto.version === +d.version ? d.visto.en : null;
/** Recorrido del contrato para la tarjeta «Estado» del detalle: Enviado · Visto · Firmado. */
const ctRecorrido = (e, visto) => { const k = ctEstado(e, visto), paso = {BORRADOR: 0, ENVIADO: 1, VISTO: 2, FIRMADO: 3}[k] ?? 0;
  return `<span class="ct-box"><span class="ct-big ct-${k.toLowerCase()}">${esc(CT_EST[k] || k)}</span><span class="ct-track ct-${k.toLowerCase()}" aria-hidden="true">${['Enviado', 'Visto', 'Firmado'].map((t, i) => `<span class="${i < paso ? 'on' : ''}"><i></i>${t}</span>`).join('')}</span></span>`; };
const EVENTOS = {CREADO: 'Convenio creado', ENVIADO: 'Convenio enviado', FIRMADO: 'Convenio firmado', REVOCADO: 'Enlace revocado', ENLACE_NUEVO: 'Enlace de firma nuevo', NUEVA_VERSION: 'Nueva versión', CLIENTE_EDITADO: 'Datos del cliente corregidos', ENLACES_REVOCADOS: 'Enlaces anteriores anulados'};

/* =====================================================================================
   Las dos APIs
   -------------------------------------------------------------------------------------
   Cada sistema conserva sus rutas. Las bases salen de assets/config.js, así el mismo
   paquete sirve si los dos viven en el mismo dominio o en dominios distintos.
   ===================================================================================== */
const CONTRATOS_API = (window.CONTRATOS_API || '/api/');
const AGORA_API = (window.AGORA_API || '/api/');

/* =====================================================================================
   Acceso a Ágora
   ===================================================================================== */
/* Los formularios y modales de autenticación separados se retiraron en v1.3.5.
   El único punto de entrada es /entrar, respaldado por /api/login y sesión compartida. */
/* =====================================================================================
   La subcuenta en uso
   ===================================================================================== */
const agAccountViews = ['ag_dashboard', 'ag_inbox', 'ag_contacts', 'ag_board'];
function accountSwitch() { return ''; }

/* ---------- Lo que el panel no cubre: limpiar filtros, CSV, mes, observaciones ---------- */
document.addEventListener('click', e => {
  if (!enTablero() || TB.estado !== 'listo') return;
  const t = e.target, c = s => t.closest(s), para = () => e.stopPropagation();
  let el;
  if ((el = c('[data-period]'))) { para(); TB.api.irAbsoluto(+el.dataset.period); return; }
  if ((el = c('.seg-b')) && el.closest('.seg') && el.closest('.seg').dataset.seg === 'sev') {
    para();
    const sg = el.closest('.seg');
    sg.querySelectorAll('.seg-b').forEach(b => { const on = b === el; b.classList.toggle('is-on', on); b.setAttribute('aria-checked', String(on)); });
    placeThumbs(sg.parentElement, true);
    TB.api.state.calidad.sev = el.dataset.v; TB.region(); return;
  }
  if ((el = c('[data-note]'))) {
    para();
    const id = el.dataset.note, hecha = el.dataset.done === '1';
    busy(el, true);
    TB_A.setNote(id, hecha)
      .then(() => { TB.region(); toast(hecha ? 'Observación marcada como resuelta' : 'Observación reabierta'); })
      .catch(x => { busy(el, false); toast(x.message || 'No se pudo guardar la observación.'); });
    return;
  }
  if ((el = c('[data-csv]'))) { para(); TB.api.exportar(el.dataset.csv); return; }
  if (c('[data-print]')) { para(); print(); return; }
  if (c('[data-cfg-reset]')) {
    para();
    confirmModal('Volver a los valores del archivo',
      `Se borran las metas, los umbrales y los costos manuales de ${TB.api.mesLargo()}. Gestión Comercial vuelve a usar los valores del reporte. Queda en la auditoría.`,
      'Restablecer', async () => { await TB_A.setConfig(TB.api.claveConfig(), {}); repaint(); toast('Configuración restablecida'); }, true);
    return;
  }
  if (c('[data-clear]')) {
    para();
    const st = state[R.view];
    if (st) { Object.keys(st).forEach(k => { if (['p', 'sk', 'sd', 'tab'].indexOf(k) < 0) st[k] = ''; }); st.p = 0; }
    repaint(); return;
  }
}, true);

document.addEventListener('submit', e => {
  const f = e.target.closest('form[data-form="config"]');
  if (!f || !enTablero() || TB.estado !== 'listo') return;
  e.preventDefault(); e.stopPropagation();
  const err = f.querySelector('.fld-err'), btn = f.querySelector('[type=submit]');
  busy(btn, true, 'Guardando…');
  TB.api.guardarConfig(f)
    .then(() => { busy(btn, false); if (err) err.textContent = ''; repaint(); toast('Configuración del mes guardada'); })
    .catch(x => { busy(btn, false); if (err) err.textContent = x.message; else toast(x.message); });
}, true);

document.addEventListener('dblclick', e => {
  if (!enTablero() || TB.estado !== 'listo') return;
  const t = e.target;
  if (t.closest('input, select, button, a')) return;
  const ch = t.closest('[data-chart]'), w = t.closest('[data-what]'), tr = t.closest('tr[data-row]');
  if (!ch && !w && !tr) return;
  e.preventDefault(); getSelection() && getSelection().removeAllRanges();
  if (ch) return TB.api.graficoGrande(ch);
  if (w) return TB.api.explicar(w);
  TB.api.detalleFila(tr.dataset.row);
});
/* =====================================================================================
   Agencia · herramientas unificadas (v2.1)
   Integra las funciones de la rama 1.4.2 (filtros avanzados, avisos de vencimiento,
   panel de seguridad, ficha de auditoría, informe de subcuentas, revocación de accesos
   y confirmación de acciones críticas) usando SOLO datos devueltos por el servidor.
   ===================================================================================== */

Object.assign(IC, {
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  tune: '<path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/>',
  eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',
  eyeOff: '<path d="M3 3l18 18"/><path d="M10.6 6.1A9.7 9.7 0 0 1 12 6c6 0 9.5 6 9.5 6a17 17 0 0 1-3 3.6M6.4 7.4A16.5 16.5 0 0 0 2.5 12S6 18 12 18a9 9 0 0 0 4.2-1"/><path d="M9.9 10a3 3 0 0 0 4.1 4.1"/>',
  tick: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  arrowR: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  briefcase: '<rect x="3" y="7" width="18" height="13" rx="2.5"/><path d="M9 7V5.5A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.5V7M3 12.5h18"/>',
});
const AGENCIA_UMBRAL_VENCE = 15; // días antes del vencimiento en que se avisa

/* ---------- Datos de agencia ---------- */
const agenciaEstado = a => { const s = String(a?.estado || 'activa').toLowerCase(); return s === 'activa' || s === 'activo' ? 'activa' : s.startsWith('pend') ? 'pendiente' : 'inactiva'; };
const agenciaVence = a => (a && a.venceDias !== null && a.venceDias !== undefined && a.venceDias !== '') ? Number(a.venceDias) : null;
function agenciaVenceTexto(a) {
  const d = agenciaVence(a);
  if (d === null) return 'Sin vencimiento';
  if (d < 0) return `Vencida hace ${-d} ${-d === 1 ? 'día' : 'días'}`;
  if (d === 0) return 'Vence hoy';
  if (d === 1) return 'Vence mañana';
  return `Vence en ${d} días`;
}
async function cargarActividadAgencia() {
  if (window.__DEMO__) return;
  try { const d = await agoraApi('agency/activity'); AGENCY_AUDIT_LOGS = Array.isArray(d.items) ? d.items : []; }
  catch { AGENCY_AUDIT_LOGS = []; }
}
const logAntes = l => l.anterior ?? l.antes ?? '—';
const logDespues = l => l.nuevo ?? l.despues ?? '—';
/* Acciones del registro en palabras sencillas (el servidor guarda códigos como "rol.cambiado"). */
const ACCION_LEGIBLE = {
  'rol.cambiado': 'Cambió un rol', 'subcuenta.estado': 'Cambió el estado de una subcuenta', 'subcuenta.creada': 'Creó una subcuenta', 'subcuenta.conexion': 'Cambió la conexión con la cuenta', 'subcuenta.conexion.probada': 'Probó la conexión con la cuenta', 'agencia.conexion': 'Cambió la conexión de la agencia', 'subcuenta.cobros': 'Anotó cobros de una subcuenta', 'facturas.importadas': 'Importó facturas', 'usuario.enlace': 'Cambió el enlace de una persona con la cuenta', 'contacto.creado': 'Creó un contacto', 'equipo.actualizado': 'Actualizó el equipo de la cuenta', 'usuario.creado': 'Agregó una persona', 'usuario.actualizado': 'Cambió los datos de una persona', 'usuario.revocado': 'Quitó el acceso a una persona', 'perfil.actualizado': 'Actualizó su perfil', 'identidad.actualizada': 'Cambió la identidad de la subcuenta', creo: 'Creó', edito: 'Editó', elimino: 'Eliminó', envio: 'Envió', firmo: 'Firmó', entro: 'Entró', salio: 'Salió', asigno: 'Asignó', exporto: 'Exportó', bloqueo: 'Bloqueó', sesion: 'Inicio de sesión', agencia: 'Cambio de la agencia', invoice: 'Facturas', report: 'Reporte mensual', contact: 'Contacto', task: 'Tarea', 'agencia.conexion.probada': 'Probó la conexión de la agencia', 'agencia.conexion.quitada': 'Quitó el token de agencia',
  'subcuenta.actualizada': 'Editó una subcuenta', 'subcuenta.cobros': 'Actualizó los cobros de una subcuenta', 'subcuenta.tipo': 'Cambió el tipo de cuenta de una subcuenta', 'productos.actualizados': 'Actualizó los productos y rubros', 'ventas.productos.unidos': 'Unió productos duplicados', 'ventas.productos.separados': 'Deshizo la unión de productos', 'personalizacion.actualizada': 'Personalizó el tablero y los módulos', 'etiquetas.actualizadas': 'Actualizó las etiquetas del CRM', 'usuario.creado': 'Agregó a una persona',
  'usuario.editado': 'Editó a una persona', 'usuario.actualizado': 'Editó a una persona', 'usuario.revocado': 'Quitó el acceso a una persona',
  'clave.cambiada': 'Cambió una clave', 'permisos.actualizados': 'Cambió permisos', 'estado.actualizado': 'Cambió un estado',
  'texto.editado': 'Editó un texto del panel', 'textos.actualizados': 'Editó textos del panel', 'perfil.actualizado': 'Actualizó su perfil',
  'google.app': 'Configuró Google', 'google.quitado': 'Quitó Google', 'meet.conectado': 'Conectó Google Meet', 'meet.fijo': 'Puso un enlace fijo de Meet', 'meet.quitado': 'Quitó Google Meet',
  'consumos.regla': 'Asignó un gasto a una subcuenta', 'consumos.regla.quitada': 'Quitó una regla de gastos',
  entro: 'Entró', salio: 'Salió', creo: 'Creó un registro', edito: 'Editó un registro', elimino: 'Eliminó un registro', envio: 'Envió un mensaje', firmo: 'Firmó', asigno: 'Asignó', exporto: 'Descargó datos', bloqueo: 'Bloqueó un acceso',
  'identidad.actualizada': 'Cambió la imagen de la empresa', 'configuracion.actualizada': 'Cambió la configuración', 'ia.borrador': 'Pidió un borrador con IA',
};
const accionLegible = a => ACCION_LEGIBLE[a] || (String(a || 'Movimiento').replace(/[._]+/g, ' ').replace(/^./, c => c.toUpperCase()));
const ACCIONES_CRITICAS = /revoc|estado|rol|elimin|desactiv|clave|permiso|bloque/i;

/* ---------- Filtros ---------- */
function agenciaFiltrosNuevos() {
  return {estado: 'all', q: '', fechaCampo: 'creacion', desde: '', hasta: '', vence: 'all', rubros: new Set(), volumen: 'all', riesgo: false};
}
let AGENCIA_FILTROS = agenciaFiltrosNuevos();
function agenciaCoincide(a, f = AGENCIA_FILTROS) {
  const st = agenciaEstado(a);
  if (f.estado !== 'all' && st !== f.estado) return false;
  if (f.q) {
    const text = [a.nombre, a.subcuenta, a.name, a.codigo, a.rubro, a.plan].filter(Boolean).join(' ').toLowerCase();
    if (!text.includes(f.q)) return false;
  }
  if (f.rubros.size && !f.rubros.has(String(a.rubro || 'Otro'))) return false;
  if (f.riesgo && !agenciaEnRiesgo(a)) return false;
  const d = agenciaVence(a);
  if (f.vence === 'vencida' && !(d !== null && d < 0)) return false;
  if (f.vence === 'critico' && !(d !== null && d >= 0 && d <= 7)) return false;
  if (f.vence === 'proximo' && !(d !== null && d > 7 && d <= 30)) return false;
  if (f.vence === 'lejano' && !(d !== null && d > 30)) return false;
  if (f.vence === 'sin' && d !== null) return false;
  const n = Number(a.usuarios || 0);
  if (f.volumen === '0' && n !== 0) return false;
  if (f.volumen === '1-5' && (n < 1 || n > 5)) return false;
  if (f.volumen === '6-20' && (n < 6 || n > 20)) return false;
  if (f.volumen === '20+' && n <= 20) return false;
  const fecha = f.fechaCampo === 'acceso' ? a.ultimoAcceso : a.fechaCreacion;
  if ((f.desde || f.hasta) && !fecha) return false;
  if (f.desde && fecha < f.desde) return false;
  if (f.hasta && fecha > f.hasta) return false;
  return true;
}
function agenciaChipsActivos(f = AGENCIA_FILTROS) {
  const chips = [];
  if (f.riesgo) chips.push(['riesgo', 'Solo subcuentas en riesgo']);
  if (f.desde || f.hasta) chips.push(['fecha', `${f.fechaCampo === 'acceso' ? 'Último acceso' : 'Creadas'}: ${f.desde || '…'} a ${f.hasta || '…'}`]);
  const venceTxt = {vencida: 'Vencidas', critico: 'Vencen en 7 días o menos', proximo: 'Vencen en 8 a 30 días', lejano: 'Vencen en más de 30 días', sin: 'Sin vencimiento'};
  if (f.vence !== 'all') chips.push(['vence', venceTxt[f.vence]]);
  f.rubros.forEach(r => chips.push(['rubro:' + r, 'Rubro: ' + r]));
  const volTxt = {'0': 'Sin usuarios', '1-5': '1 a 5 usuarios', '6-20': '6 a 20 usuarios', '20+': 'Más de 20 usuarios'};
  if (f.volumen !== 'all') chips.push(['volumen', volTxt[f.volumen]]);
  return chips;
}
function agenciaQuitarChip(id, f = AGENCIA_FILTROS) {
  if (id === 'fecha') { f.desde = ''; f.hasta = ''; }
  else if (id === 'riesgo') f.riesgo = false;
  else if (id === 'vence') f.vence = 'all';
  else if (id === 'volumen') f.volumen = 'all';
  else if (id.startsWith('rubro:')) f.rubros.delete(id.slice(6));
}

function agenciaPanelFiltrosHtml(accounts) {
  const f = AGENCIA_FILTROS;
  const rubros = [...new Set(accounts.map(a => String(a.rubro || 'Otro')))].sort((x, y) => x.localeCompare(y, 'es'));
  const chip = (attr, value, label, on) => `<button type="button" class="agency-chip-btn ${on ? 'is-active' : ''}" ${attr}="${esc(value)}" aria-pressed="${on}">${esc(label)}</button>`;
  return `<div class="agency-filters-overlay" data-adv-overlay hidden></div>
    <aside class="agency-filters-drawer" data-adv-drawer aria-label="Filtros avanzados" aria-hidden="true" inert>
      <div class="agency-drawer-header"><h3 class="agency-drawer-title">${icon('tune')}<span>Filtros avanzados</span></h3><button type="button" class="btn btn-sm" data-adv-close aria-label="Cerrar filtros">${icon('plus')}</button></div>
      <div class="agency-drawer-body">
        <fieldset class="agency-filter-group"><legend class="agency-filter-label">Rango de fechas</legend>
          <div class="seg-mini" role="radiogroup" aria-label="Fecha a filtrar">
            <label><input type="radio" name="adv-campo" value="creacion" ${f.fechaCampo === 'creacion' ? 'checked' : ''}> Creación</label>
            <label><input type="radio" name="adv-campo" value="acceso" ${f.fechaCampo === 'acceso' ? 'checked' : ''}> Último acceso</label>
          </div>
          <div class="grid g2"><label class="fld">Desde<input type="date" data-adv-desde value="${esc(f.desde)}"></label><label class="fld">Hasta<input type="date" data-adv-hasta value="${esc(f.hasta)}"></label></div>
          <div class="agency-filter-chips-grid">${chip('data-adv-rapido', '7', 'Últimos 7 días', false)}${chip('data-adv-rapido', '30', 'Últimos 30 días', false)}${chip('data-adv-rapido', 'anio', 'Este año', false)}${chip('data-adv-rapido', 'todo', 'Todo', false)}</div>
        </fieldset>
        <fieldset class="agency-filter-group"><legend class="agency-filter-label">Vencimiento de licencia</legend>
          <div class="agency-filter-chips-grid">${[['all', 'Todos'], ['vencida', 'Vencidas'], ['critico', '≤ 7 días'], ['proximo', '8 a 30 días'], ['lejano', '> 30 días'], ['sin', 'Sin fecha']].map(([v, l]) => chip('data-adv-vence', v, l, f.vence === v)).join('')}</div>
        </fieldset>
        <fieldset class="agency-filter-group"><legend class="agency-filter-label">Rubro</legend>
          <div class="agency-filter-chips-grid">${rubros.map(r => chip('data-adv-rubro', r, r, f.rubros.has(r))).join('') || '<span class="src">Sin rubros registrados</span>'}</div>
        </fieldset>
        <fieldset class="agency-filter-group"><legend class="agency-filter-label">Usuarios de la subcuenta</legend>
          <div class="agency-filter-chips-grid">${[['all', 'Cualquiera'], ['0', 'Ninguno'], ['1-5', '1 a 5'], ['6-20', '6 a 20'], ['20+', 'Más de 20']].map(([v, l]) => chip('data-adv-vol', v, l, f.volumen === v)).join('')}</div>
        </fieldset>
      </div>
      <div class="agency-drawer-footer"><button type="button" class="btn btn-sm" data-adv-reset>Limpiar</button><span class="src" data-adv-count role="status"></span><button type="button" class="btn btn-sm btn-cta" data-adv-apply>Ver resultados</button></div>
    </aside>`;
}

/* Conecta barra de búsqueda, estados rápidos, panel lateral y chips. */
function agenciaFiltrosMounted(root, accounts, alFiltrar) {
  const f = AGENCIA_FILTROS;
  const cards = [...root.querySelectorAll('.agency-card[data-id]')];
  const byId = new Map(accounts.map(a => [String(a.id), a]));
  const empty = root.querySelector('#agency-filter-empty');
  const chipsBar = root.querySelector('[data-adv-chips]');
  const badges = root.querySelectorAll('[data-adv-badge]');
  const search = root.querySelector('#agency-search-input');
  const searchToggle = root.querySelector('[data-agency-search]');
  const drawer = root.querySelector('[data-adv-drawer]'), overlay = root.querySelector('[data-adv-overlay]');
  const count = root.querySelector('[data-adv-count]');
  const draft = () => ({...f, rubros: new Set(f.rubros)});
  let work = draft(), drawerTrigger;

  const apply = () => {
    let visible = 0;
    cards.forEach(c => { const ok = agenciaCoincide(byId.get(c.dataset.id), f); c.hidden = !ok; if (ok) visible++; });
    if (empty) empty.hidden = visible > 0 || !cards.length;
    const chips = agenciaChipsActivos(f);
    badges.forEach(badge => { badge.textContent = String(chips.length); badge.hidden = !chips.length; });
    searchToggle?.classList.toggle('has-query', Boolean(f.q));
    searchToggle?.setAttribute('aria-label', f.q ? 'Buscar subcuentas (búsqueda activa)' : 'Buscar subcuentas');
    if (chipsBar) {
      chipsBar.hidden = !chips.length;
      chipsBar.innerHTML = chips.length ? `<span class="agency-chips-label">Filtros activos</span>${chips.map(([id, l]) => `<span class="agency-active-chip"><span>${esc(l)}</span><button type="button" data-chip-off="${esc(id)}" aria-label="Quitar filtro ${esc(l)}">${icon('plus')}</button></span>`).join('')}<button type="button" class="link-btn" data-chip-clear>Limpiar todos</button>` : '';
      chipsBar.querySelectorAll('[data-chip-off]').forEach(b => b.onclick = () => { agenciaQuitarChip(b.dataset.chipOff, f); apply(); });
      chipsBar.querySelector('[data-chip-clear]')?.addEventListener('click', () => { Object.assign(f, agenciaFiltrosNuevos(), {estado: f.estado, q: f.q}); apply(); });
    }
    alFiltrar?.();
  };
  const preview = () => { if (count) { const n = accounts.filter(a => agenciaCoincide(a, work)).length; count.textContent = `${n} ${n === 1 ? 'coincidencia' : 'coincidencias'}`; } };
  const syncDrawer = () => {
    drawer.querySelectorAll('[data-adv-vence]').forEach(b => { const on = b.dataset.advVence === work.vence; b.classList.toggle('is-active', on); b.setAttribute('aria-pressed', on); });
    drawer.querySelectorAll('[data-adv-vol]').forEach(b => { const on = b.dataset.advVol === work.volumen; b.classList.toggle('is-active', on); b.setAttribute('aria-pressed', on); });
    drawer.querySelectorAll('[data-adv-rubro]').forEach(b => { const on = work.rubros.has(b.dataset.advRubro); b.classList.toggle('is-active', on); b.setAttribute('aria-pressed', on); });
    drawer.querySelector('[data-adv-desde]').value = work.desde; drawer.querySelector('[data-adv-hasta]').value = work.hasta;
    drawer.querySelectorAll('[name=adv-campo]').forEach(r => { r.checked = r.value === work.fechaCampo; });
    preview();
  };
  const open = e => {
    drawerTrigger = e.currentTarget;
    work = draft();
    syncDrawer();
    overlay.hidden = false;
    drawer.inert = false;
    drawer.setAttribute('aria-hidden', 'false');
    requestAnimationFrame(() => {
      if (drawer.inert) return;
      drawer.classList.add('is-open');
      drawer.querySelector('button')?.focus();
    });
  };
  const close = () => { drawer.classList.remove('is-open'); drawer.setAttribute('aria-hidden', 'true'); drawer.inert = true; overlay.hidden = true; drawerTrigger?.focus(); };

  root.querySelectorAll('[data-adv-toggle]').forEach(button => button.addEventListener('click', open));
  drawer?.querySelector('[data-adv-close]')?.addEventListener('click', close);
  overlay?.addEventListener('click', close);
  drawer?.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); close(); } });
  drawer?.querySelectorAll('[name=adv-campo]').forEach(r => r.onchange = () => { work.fechaCampo = r.value; preview(); });
  drawer?.querySelector('[data-adv-desde]')?.addEventListener('input', e => { work.desde = e.target.value; preview(); });
  drawer?.querySelector('[data-adv-hasta]')?.addEventListener('input', e => { work.hasta = e.target.value; preview(); });
  drawer?.querySelectorAll('[data-adv-rapido]').forEach(b => b.onclick = () => {
    const hoy = new Date(), iso = d => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
    const v = b.dataset.advRapido;
    if (v === 'todo') { work.desde = ''; work.hasta = ''; }
    else if (v === 'anio') { work.desde = hoy.getFullYear() + '-01-01'; work.hasta = iso(hoy); }
    else { work.desde = iso(new Date(hoy.getTime() - Number(v) * 86400000)); work.hasta = iso(hoy); }
    syncDrawer();
  });
  drawer?.querySelectorAll('[data-adv-vence]').forEach(b => b.onclick = () => { work.vence = b.dataset.advVence; syncDrawer(); });
  drawer?.querySelectorAll('[data-adv-vol]').forEach(b => b.onclick = () => { work.volumen = b.dataset.advVol; syncDrawer(); });
  drawer?.querySelectorAll('[data-adv-rubro]').forEach(b => b.onclick = () => { const r = b.dataset.advRubro; work.rubros.has(r) ? work.rubros.delete(r) : work.rubros.add(r); syncDrawer(); });
  drawer?.querySelector('[data-adv-reset]')?.addEventListener('click', () => { work = {...agenciaFiltrosNuevos(), estado: f.estado, q: f.q}; syncDrawer(); });
  drawer?.querySelector('[data-adv-apply]')?.addEventListener('click', () => { Object.assign(f, work); apply(); close(); });

  const showSearch = visible => {
    search.closest('.agency-search-wrap').classList.toggle('is-open', visible);
    searchToggle.setAttribute('aria-expanded', String(visible));
  };
  if (search) {
    search.value = f.q;
    search.addEventListener('input', () => { f.q = search.value.trim().toLowerCase(); apply(); });
    if (searchToggle) {
      showSearch(Boolean(f.q));
      searchToggle.onclick = () => {
        const opening = searchToggle.getAttribute('aria-expanded') === 'false';
        showSearch(opening);
        if (opening) search.focus();
      };
      search.addEventListener('keydown', e => {
        if (e.key !== 'Escape' || !searchToggle.offsetWidth) return;
        e.preventDefault();
        showSearch(false);
        searchToggle.focus();
      });
    }
  }
  const estados = root.querySelectorAll('[data-agency-filter]');
  const marcarEstado = () => estados.forEach(b => { const on = b.dataset.agencyFilter === f.estado; b.classList.toggle('is-active', on); b.setAttribute('aria-pressed', on); });
  estados.forEach(b => b.onclick = () => { f.estado = b.dataset.agencyFilter; marcarEstado(); apply(); });
  root.querySelector('#agency-filter-reset')?.addEventListener('click', () => { AGENCIA_FILTROS = agenciaFiltrosNuevos(); Object.assign(f, AGENCIA_FILTROS); AGENCIA_FILTROS = f; if (search) search.value = ''; marcarEstado(); apply(); });
  root.querySelector('[data-agency-quick]')?.addEventListener('click', e => {
    const tipo = e.currentTarget.dataset.agencyQuick;
    if (tipo === 'vence') { f.vence = accounts.some(a => (agenciaVence(a) ?? 1) < 0) ? 'vencida' : 'critico'; }
    else { f.estado = 'pendiente'; marcarEstado(); }
    apply();
  });
  root.querySelectorAll('[data-kpi-filter]').forEach(b => b.onclick = () => {
    const tipo = b.dataset.kpiFilter;
    if (tipo === 'riesgo') { f.riesgo = true; f.estado = 'all'; } else { f.riesgo = false; f.estado = tipo; }
    marcarEstado(); apply();
    root.querySelector('#agency-cards-grid')?.scrollIntoView({behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start'});
  });
  marcarEstado(); apply();
}

function agenciaCarruselMounted(root) {
  const grid = root.querySelector('#agency-cards-grid');
  const controls = root.querySelector('[data-agency-carousel]');
  const prev = controls.querySelector('[data-agency-prev]');
  const next = controls.querySelector('[data-agency-next]');
  const mode = controls.querySelector('[data-agency-mode]');
  const position = controls.querySelector('[data-agency-position]');
  let cards = [], index = 0;
  const update = () => {
    const pager = controls.querySelector('[data-agency-pager]');
    pager.hidden = grid.classList.contains('is-list') || cards.length < 2;
    controls.hidden = !cards.length;
    mode.hidden = cards.length < 2 && !grid.classList.contains('is-list');
    const value = cards.length ? `${index + 1} de ${cards.length}` : '';
    if (position.textContent !== value) position.textContent = value;
    prev.setAttribute('aria-disabled', String(index <= 0));
    next.setAttribute('aria-disabled', String(index >= cards.length - 1));
  };
  const reset = () => {
    cards = [...grid.querySelectorAll('.agency-card:not([hidden])')];
    grid.classList.toggle('has-multiple', cards.length > 1);
    grid.scrollLeft = 0;
    index = 0;
    update();
  };
  grid.addEventListener('scroll', () => {
    if (!cards.length || grid.classList.contains('is-list')) return;
    const left = grid.getBoundingClientRect().left;
    let nearest = Infinity;
    cards.forEach((card, i) => {
      const gap = Math.abs(card.getBoundingClientRect().left - left);
      if (gap < nearest) { nearest = gap; index = i; }
    });
    update();
  }, {passive: true});
  const goTo = i => {
    if (!cards[i]) return;
    grid.scrollTo({
      left: grid.scrollLeft + cards[i].getBoundingClientRect().left - grid.getBoundingClientRect().left,
      behavior: reduced() ? 'instant' : 'smooth',
    });
  };
  prev.onclick = () => goTo(index - 1);
  next.onclick = () => goTo(index + 1);
  grid.addEventListener('animationend', e => {
    if (e.target === grid && e.animationName === 'launch-in') grid.classList.remove('is-switching-view');
  });
  mode.onclick = () => {
    const list = grid.classList.toggle('is-list');
    mode.textContent = list ? 'Ver tarjetas' : 'Ver lista';
    reset();
    grid.classList.remove('is-switching-view');
    if (!reduced()) {
      void grid.offsetWidth;
      grid.classList.add('is-switching-view');
    }
  };
  return reset;
}

/* ---------- Aviso de vencimientos y pendientes ---------- */
function agenciaAvisoHtml(accounts) {
  const porVencer = accounts.filter(a => { const d = agenciaVence(a); return d !== null && d <= AGENCIA_UMBRAL_VENCE; });
  const pendientes = accounts.filter(a => agenciaEstado(a) === 'pendiente');
  if (!porVencer.length && !pendientes.length) return '';
  const vencidas = porVencer.filter(a => agenciaVence(a) < 0).length;
  const partes = [];
  if (porVencer.length) partes.push(`${porVencer.length} ${porVencer.length === 1 ? 'licencia vence' : 'licencias vencen'} en ${AGENCIA_UMBRAL_VENCE} días o menos${vencidas ? ` (${vencidas} ya ${vencidas === 1 ? 'vencida' : 'vencidas'})` : ''}: ${porVencer.slice(0, 3).map(a => esc(a.nombre || a.name)).join(', ')}${porVencer.length > 3 ? '…' : ''}`);
  if (pendientes.length) partes.push(`${pendientes.length} ${pendientes.length === 1 ? 'subcuenta pendiente' : 'subcuentas pendientes'} de activar`);
  return `<div class="agency-alert-banner ${vencidas ? 'is-bad' : ''}" role="status"><div class="agency-alert-info"><span class="agency-alert-dot" aria-hidden="true"></span><span>${partes.join(' · ')}</span></div><button type="button" class="btn btn-sm" data-agency-quick="${porVencer.length ? 'vence' : 'pendiente'}">${porVencer.length ? 'Ver vencimientos' : 'Ver pendientes'}</button></div>`;
}

/* ---------- Tareas de agencia (2.1.8) ----------
   Micromódulo del Centro de mando. Las tareas salen de los datos de cada subcuenta
   (licencias, aprobaciones, convenios, cobros, estado) y desaparecen solas al resolverse. */
function agenciaTareas(accounts) {
  const t = [], nom = a => a.nombre || a.name || 'Subcuenta';
  for (const a of accounts || []) {
    const st = agenciaEstado(a), d = agenciaVence(a), conv = Number(a.conveniosPorFirmar) || 0;
    if (d !== null && d < 0) t.push({p: 0, ic: 'warn', cls: 'is-bad', titulo: `Renovar la licencia de ${nom(a)}`, detalle: agenciaVenceTexto(a), accion: 'detalle', id: a.id, boton: 'Administrar'});
    else if (d !== null && d <= AGENCIA_UMBRAL_VENCE) t.push({p: d <= 7 ? 0 : 1, ic: 'clock', cls: d <= 7 ? 'is-bad' : 'is-warn', titulo: `Renovar la licencia de ${nom(a)}`, detalle: agenciaVenceTexto(a), accion: 'detalle', id: a.id, boton: 'Administrar'});
    if (st === 'pendiente') t.push({p: 1, ic: 'check', cls: 'is-warn', titulo: `Aprobar la subcuenta ${nom(a)}`, detalle: 'Está esperando tu aprobación para empezar a operar.', accion: 'detalle', id: a.id, boton: 'Revisar'});
    if (conv) t.push({p: 1, ic: 'invoice', cls: 'is-warn', titulo: `${conv} ${conv === 1 ? 'convenio por firmar' : 'convenios por firmar'} en ${nom(a)}`, detalle: 'Entra a la subcuenta para revisarlos y enviarlos a firma.', accion: st === 'activa' ? 'abrir' : 'detalle', id: a.id, boton: st === 'activa' ? 'Ir a subcuenta' : 'Administrar'});
    if (a.cobroMensual === null || a.cobroMensual === undefined) t.push({p: 2, ic: 'coins', cls: '', titulo: `Anotar lo que te paga ${nom(a)}`, detalle: 'No tiene plan ni servicios registrados; así no suma en los ingresos.', accion: 'cobros', id: a.id, boton: 'Anotar cobro'});
    if (st === 'inactiva') t.push({p: 2, ic: 'pause', cls: '', titulo: `Revisar ${nom(a)}`, detalle: 'Está inactiva: nadie puede entrar ni operar en ella.', accion: 'detalle', id: a.id, boton: 'Administrar'});
  }
  return t.sort((x, y) => x.p - y.p);
}
function agenciaTareasHtml(accounts) {
  if (!Array.isArray(accounts)) return '';
  const tareas = agenciaTareas(accounts), urgentes = tareas.filter(x => x.p === 0).length, max = 5;
  const prio = ['Urgente', 'Pronto', 'Cuando puedas'];
  const item = (x, i) => `<li class="ag-task ${x.cls}" ${i >= max ? 'data-task-extra hidden' : ''}><span class="ag-task-ic" aria-hidden="true">${icon(x.ic)}</span><span class="ag-task-tx"><b>${esc(x.titulo)}</b><small><span class="ag-task-prio">${prio[x.p]}</span> · ${esc(x.detalle)}</small></span><button type="button" class="btn btn-sm" data-task="${x.accion}" data-id="${esc(x.id)}">${x.boton}</button></li>`;
  return `<section class="panel pf-sec ag-tasks">
    ${secH('check', `Tareas de agencia <span class="ag-tasks-n">${tareas.length}</span>`, tareas.length ? (urgentes ? `${urgentes} ${urgentes === 1 ? 'tarea urgente' : 'tareas urgentes'}. Empieza por ${urgentes === 1 ? 'ella' : 'ellas'}.` : 'Nada urgente. Resuélvelas cuando puedas.') : 'Se arman solas con lo que necesita cada subcuenta.')}
    ${tareas.length ? `<ol class="ag-task-list">${tareas.map(item).join('')}</ol>${tareas.length > max ? `<button type="button" class="btn btn-sm ag-tasks-more" data-task-more aria-expanded="false">Ver las ${tareas.length} tareas</button>` : ''}` : `<p class="ag-tasks-empty">${icon('check')}<span><b>Todo al día.</b> No hay licencias por vencer, aprobaciones ni cobros pendientes.</span></p>`}
  </section>`;
}
function agenciaTareasMounted(root) {
  root.querySelectorAll('[data-task]').forEach(b => b.onclick = () => {
    const a = AGENCY_ACCOUNTS?.find(x => String(x.id) === String(b.dataset.id)); if (!a) return;
    if (b.dataset.task === 'abrir') abrirCuentaAgencia(a.id);
    else if (b.dataset.task === 'cobros' && esMaster()) agenciaCobrosEditar(a);
    else agenciaDetalle(a);
  });
  root.querySelector('[data-task-more]')?.addEventListener('click', e => {
    const abrir = e.currentTarget.getAttribute('aria-expanded') !== 'true';
    root.querySelectorAll('[data-task-extra]').forEach(li => li.hidden = !abrir);
    e.currentTarget.setAttribute('aria-expanded', String(abrir)); e.currentTarget.textContent = abrir ? 'Ver menos' : `Ver las ${root.querySelectorAll('.ag-task').length} tareas`;
  });
}

/* ---------- Panel de seguridad (actividad crítica reciente) ---------- */
function haceCuanto(fecha) {
  const t = Date.parse(String(fecha || '').replace(' ', 'T') + (/[zZ+]/.test(String(fecha)) ? '' : 'Z'));
  if (!Number.isFinite(t)) return esc(String(fecha || ''));
  const s = Math.max(0, Math.round((Date.now() - t) / 1000));
  if (s < 60) return 'Hace un momento';
  if (s < 3600) return `Hace ${Math.round(s / 60)} min`;
  if (s < 86400) return `Hace ${Math.round(s / 3600)} h`;
  const d = Math.round(s / 86400); return d === 1 ? 'Ayer' : `Hace ${d} días`;
}
function agenciaSeguridadHtml() {
  const logs = Array.isArray(AGENCY_AUDIT_LOGS) ? AGENCY_AUDIT_LOGS : [];
  const criticos = logs.filter(l => ACCIONES_CRITICAS.test(String(l.accion || '')));
  const plegado = store.get('agencia_seguridad_plegada', false) === true;
  const items = (criticos.length ? criticos : logs).slice(0, 5);
  return `<section class="panel pf-sec security-snapshot">
    ${secH('shield', 'Seguridad de la agencia', logs.length ? (criticos.length ? `${criticos.length} de los últimos ${logs.length} movimientos merecen tu atención: cambios de rol, de clave, de estado o de permisos.` : `Todo en orden: ninguno de los últimos ${logs.length} movimientos es delicado.`) : 'Todavía no hay movimientos anotados en la agencia.', `<a class="btn btn-sm" href="${href('/agencia/actividad')}">Ver todo</a><button type="button" class="btn btn-sm" data-sec-toggle aria-expanded="${!plegado}">${plegado ? 'Mostrar' : 'Ocultar'}</button>`)}
    <ol class="security-list" ${plegado ? 'hidden' : ''}>${items.map(l => `<li><button type="button" class="security-item" data-log="${esc(l.id)}"><span class="security-dot ${ACCIONES_CRITICAS.test(String(l.accion)) ? 'is-crit' : ''}" aria-hidden="true"></span><span class="security-tx"><b>${esc(l.accionTexto && !/^[a-z_.]+$/.test(l.accionTexto) ? l.accionTexto : accionLegible(l.accion || l.accionTexto))}</b><small>${esc(l.admin || l.actor || 'Sistema')} · ${esc(l.entidad || l.objeto || '')}</small></span><time>${haceCuanto(l.at || l.fecha)}</time></button></li>`).join('') || '<li class="src">Sin actividad reciente.</li>'}</ol>
  </section>`;
}
function agenciaSeguridadMounted(root) {
  const t = root.querySelector('[data-sec-toggle]'), list = root.querySelector('.security-list');
  t?.addEventListener('click', () => { const ocultar = !list.hidden; list.hidden = ocultar; store.set('agencia_seguridad_plegada', ocultar); t.textContent = ocultar ? 'Mostrar' : 'Ocultar'; t.setAttribute('aria-expanded', String(!ocultar)); });
  root.querySelectorAll('[data-log]').forEach(b => b.onclick = () => fichaForenseAuditoria(b.dataset.log));
}
function fichaForenseAuditoria(id) {
  const l = (AGENCY_AUDIT_LOGS || []).find(x => String(x.id) === String(id));
  if (!l) return toast('El evento ya no está en memoria. Recarga el registro.');
  let detalle = l.detalle;
  if (typeof detalle === 'string' && /^[{[]/.test(detalle)) { try { detalle = JSON.stringify(JSON.parse(detalle), null, 2); } catch { /* texto plano */ } }
  const fila = (k, v) => `<div><dt>${k}</dt><dd>${v}</dd></div>`;
  openModal(modalHead('Ficha de auditoría', 'Evento #' + esc(l.id)) + `<dl class="forensic">
      ${fila('Fecha (UTC)', `<code>${esc(l.fecha || l.at || '')}</code>`)}
      ${fila('Responsable', esc(l.admin || l.actor || 'Sistema') + (l.correo ? `<br><small>${esc(l.correo)}</small>` : ''))}
      ${fila('Acción', `<code>${esc(l.accion)}</code>`)}
      ${fila('Módulo', esc(l.tipo || l.modulo || '—'))}
      ${fila('Objeto', esc(l.entidad || l.objeto || '—'))}
      ${fila('Antes → después', `${esc(logAntes(l))} → <b>${esc(logDespues(l))}</b>`)}
      ${fila('Dirección IP', `<code>${esc(l.ip || 'No registrada')}</code>`)}
    </dl>${detalle && detalle !== '[]' && detalle !== '{}' ? `<details class="mt"><summary>Detalle técnico</summary><pre class="forensic-pre">${esc(String(detalle))}</pre></details>` : ''}
    <div class="form-ft"><button type="button" class="btn" data-close>Cerrar</button></div>`, {wide: true});
}

/* ---------- Informe de subcuentas (vista previa, CSV e impresión) ---------- */
function exportarInformeSubcuentas(accounts = AGENCY_ACCOUNTS || []) {
  const lista = accounts.filter(a => agenciaCoincide(a));
  const total = lista.length, cuenta = st => lista.filter(a => agenciaEstado(a) === st).length;
  const porVencer = lista.filter(a => { const d = agenciaVence(a); return d !== null && d <= 30; }).length;
  const ahora = new Date();
  const fecha = ahora.toLocaleDateString('es-VE', {year: 'numeric', month: 'long', day: 'numeric'}) + ' · ' + ahora.toLocaleTimeString('es-VE', {hour: '2-digit', minute: '2-digit'});
  const estadoTx = {activa: 'Activa', inactiva: 'Suspendida', pendiente: 'Pendiente'};
  const filas = lista.map(a => ({nombre: a.nombre || a.name || '', codigo: a.codigo || '', rubro: a.rubro || 'Otro', estado: estadoTx[agenciaEstado(a)], plan: a.plan || 'Sin plan', cobro: a.cobroMensual === null || a.cobroMensual === undefined ? '' : (Number(a.cobroMensual) || 0).toFixed(2), cobroTx: agenciaCobroTexto(a), vence: a.vence ? `${a.vence} (${agenciaVenceTexto(a)})` : 'Sin vencimiento', usuarios: Number(a.usuarios || 0), ultimo: a.ultimoAcceso || 'Sin accesos', moneda: a.moneda || 'USD', urg: (agenciaVence(a) ?? 99) <= 7}));
  const html = `<div class="report-sheet" id="report-sheet">
      <header class="report-h"><div><span class="report-eyebrow">Ágora Digital App · Agencia</span><h2>Informe de subcuentas</h2><p>${total === (accounts || []).length ? 'Todas las subcuentas' : `${total} de ${(accounts || []).length} subcuentas (filtros aplicados)`}</p></div><div class="report-meta"><div>${esc(fecha)}</div><div>Generado por ${esc(ME?.nombre || 'Agencia')}</div></div></header>
      <div class="report-kpis"><div><small>Total</small><b>${total}</b></div><div class="ok"><small>Activas</small><b>${cuenta('activa')}</b></div><div class="warn"><small>Vencen en 30 días</small><b>${porVencer}</b></div><div><small>Suspendidas o pendientes</small><b>${cuenta('inactiva') + cuenta('pendiente')}</b></div></div>
      <div class="tw"><table><thead><tr><th>Empresa</th><th>Rubro</th><th>Estado</th><th>Plan</th><th class="num">Cobro mensual</th><th>Vencimiento</th><th class="num">Usuarios</th><th>Último acceso</th></tr></thead><tbody>${filas.map(r => `<tr><td><b>${esc(r.nombre)}</b><br><small><code>${esc(r.codigo)}</code></small></td><td>${esc(r.rubro)}</td><td>${esc(r.estado)}</td><td>${esc(r.plan)}</td><td class="num">${esc(r.cobroTx)}</td><td class="${r.urg ? 'is-urgent' : ''}">${esc(r.vence)}</td><td class="num">${r.usuarios}</td><td>${esc(r.ultimo)}</td></tr>`).join('') || '<tr><td colspan="7">No hay subcuentas con estos filtros.</td></tr>'}</tbody></table></div>
      <footer class="report-f">Datos registrados en el servidor de Ágora Digital App al momento de generar el informe. Documento interno.</footer>
    </div>`;
  const s = openModal(modalHead('Informe de subcuentas', 'Vista previa · respeta los filtros aplicados') + html + `<div class="form-ft"><button type="button" class="btn" data-close>Cerrar</button><button type="button" class="btn" data-rep-csv>${icon('download')}Descargar CSV</button><button type="button" class="btn btn-cta" data-rep-print>${icon('download')}Imprimir o guardar PDF</button></div>`, {wide: true});
  s.querySelector('[data-rep-csv]').onclick = () => {
    const q = v => { let t = String(v ?? ''); if (/^[\s\u0000-\u001f]*[=+@-]/.test(t)) t = "'" + t; return `"${t.replace(/"/g, '""')}"`; };
    const cols = [['nombre', 'Empresa'], ['codigo', 'Código'], ['rubro', 'Rubro'], ['estado', 'Estado'], ['plan', 'Plan'], ['cobro', 'Cobro mensual'], ['vence', 'Vencimiento'], ['usuarios', 'Usuarios'], ['ultimo', 'Último acceso'], ['moneda', 'Moneda']];
    const text = '﻿' + [cols.map(c => q(c[1])).join(';'), ...filas.map(r => cols.map(c => q(r[c[0]])).join(';'))].join('\r\n');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], {type: 'text/csv;charset=utf-8'})); a.download = `subcuentas-${new Date().toISOString().slice(0, 10)}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    toast('CSV descargado.');
  };
  s.querySelector('[data-rep-print]').onclick = () => { document.documentElement.classList.add('printing-report'); const off = () => { document.documentElement.classList.remove('printing-report'); removeEventListener('afterprint', off); }; addEventListener('afterprint', off); window.print(); };
}

/* ---------- Cobros de cada subcuenta a la agencia (2.1.2) ----------
   Plan y servicios que paga la subcuenta, en su moneda. El servidor guarda centavos,
   calcula el cobro mensual equivalente (anual/12, trimestral/3, semestral/6; el pago
   único no suma) y audita cada cambio. Solo el Master edita. */
const AGENCIA_FRECUENCIAS = [['mensual', 'Mensual', 1], ['trimestral', 'Trimestral', 3], ['semestral', 'Semestral', 6], ['anual', 'Anual', 12], ['unico', 'Pago único', 0]];
const agenciaMonto = (v, moneda = 'USD') => `${AGENCIA_SIMBOLO[moneda] || moneda} ${NF.format(Number(v) || 0)}`;
function agenciaCobroTexto(a) {
  if (a?.cobroMensual === null || a?.cobroMensual === undefined) return 'Sin cobros registrados';
  return `${agenciaMonto(a.cobroMensual, a.moneda)}/mes`;
}
/** "1.234,56" o "1234.56" → "1234.56"; null si no es un monto válido. */
function agenciaLeerMonto(t) {
  let s = String(t ?? '').trim().replace(/\s/g, '');
  if (s === '') return '0';
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
  else if ((s.match(/\./g) || []).length > 1 || /^[1-9]\d{0,2}\.\d{3}$/.test(s)) s = s.replace(/\./g, ''); // «1.500» son mil quinientos
  return /^\d{1,9}(\.\d{1,2})?$/.test(s) ? s : null;
}
const agenciaMensual = (monto, f) => { const m = (AGENCIA_FRECUENCIAS.find(x => x[0] === f) || [])[2] || 0; return m ? (Number(monto) || 0) / m : 0; };

function agenciaCobrosResumenHtml(a) {
  const c = a.cobros;
  if (!c) return `<p class="dialog-copy">Cobros: <b>sin registrar</b>. ${esMaster() ? 'Registra el plan y los servicios que te paga esta subcuenta.' : ''}</p>`;
  const fx = f => (AGENCIA_FRECUENCIAS.find(x => x[0] === f) || [, f])[1];
  const activos = c.servicios.filter(s => s.activo);
  return `<div class="ag-cobros-res">
    <div class="ag-cobros-tot"><small>Cobro mensual equivalente</small><b>${esc(agenciaMonto(a.cobroMensual, a.moneda))}</b></div>
    <ul>
      <li><span>${esc(a.plan || 'Plan')}</span><b>${esc(agenciaMonto(c.plan.monto, a.moneda))} · ${esc(fx(c.plan.frecuencia))}</b></li>
      ${c.servicios.map(s => `<li class="${s.activo ? '' : 'is-off'}"><span>${esc(s.nombre)}${s.activo ? '' : ' (pausado)'}</span><b>${esc(agenciaMonto(s.monto, a.moneda))} · ${esc(fx(s.frecuencia))}</b></li>`).join('')}
    </ul>
    <p class="ag-cobros-pie">${activos.length} ${activos.length === 1 ? 'servicio activo' : 'servicios activos'}${c.actualizado ? ` · Actualizado ${esc(String(c.actualizado).slice(0, 10))}` : ''}</p>
  </div>`;
}

function agenciaCobrosEditar(a) {
  if (!esMaster()) { toast('Solo el Master puede cambiar los cobros.'); return; }
  const c = a.cobros || {plan: {monto: 0, frecuencia: 'mensual'}, servicios: []};
  const opciones = sel => AGENCIA_FRECUENCIAS.map(([v, t]) => `<option value="${v}" ${v === sel ? 'selected' : ''}>${t}</option>`).join('');
  const montoTx = v => Number(v) ? NF.format(Number(v)) : '';
  const fila = (s = {}) => `<div class="ag-serv" data-serv="${esc(s.id || '')}">
      <label class="fld ag-serv-n">Servicio<input data-k="nombre" maxlength="120" value="${esc(s.nombre || '')}" placeholder="Gestión de redes"></label>
      <label class="fld ag-serv-m">Monto<input data-k="monto" inputmode="decimal" value="${esc(montoTx(s.monto))}" placeholder="0,00"></label>
      <label class="fld ag-serv-f">Frecuencia<select data-k="frecuencia">${opciones(s.frecuencia || 'mensual')}</select></label>
      <label class="ag-serv-on"><input type="checkbox" data-k="activo" ${s.activo === false ? '' : 'checked'}><span>Activo</span></label>
      <button type="button" class="icon-btn ag-serv-x" data-quitar aria-label="Quitar servicio">${icon('x')}</button>
    </div>`;
  const s = openModal(modalHead('Cobros y fecha de corte · ' + esc(a.nombre || a.name), `Lo que te paga esta subcuenta, en ${esc(a.moneda || 'USD')}, y hasta cuándo tiene la licencia. Puedes cambiarlo cuando quieras.`) + `
    <form class="form ag-cobros-form" novalidate>
      <fieldset class="bx ag-cobros-corte"><legend>${icon('calendar')}Fecha de corte</legend>
        <p class="ag-cobros-ayuda">Es el día en que vence la licencia de esta subcuenta. Con esta fecha se arman los avisos de vencimiento y las Tareas de agencia.</p>
        <div class="ag-corte-fila">
          <label class="fld">Vence el<input type="date" name="corte" value="${esc(String(a.vence || '').slice(0, 10))}"></label>
          <div class="ag-corte-atajos" role="group" aria-label="Mover la fecha de corte"><button type="button" class="btn btn-sm" data-corte-mas="1">+1 mes</button><button type="button" class="btn btn-sm" data-corte-mas="3">+3 meses</button><button type="button" class="btn btn-sm" data-corte-mas="12">+1 año</button><button type="button" class="btn btn-sm" data-corte-quitar>Sin fecha</button></div>
        </div>
        <p class="ag-corte-tx" data-corte-tx></p>
      </fieldset>
      <fieldset class="bx ag-cobros-plan"><legend>${icon('wallet')}Plan</legend>
        <label class="fld">Nombre del plan<input name="nombrePlan" maxlength="80" value="${esc(a.plan || '')}" placeholder="Plan Oro"></label>
        <label class="fld">Monto<input name="planMonto" inputmode="decimal" value="${esc(montoTx(c.plan.monto))}" placeholder="0,00"></label>
        <label class="fld">Frecuencia<select name="planFrecuencia">${opciones(c.plan.frecuencia)}</select></label>
      </fieldset>
      <fieldset class="bx ag-cobros-servs"><legend>${icon('coins')}Servicios adicionales</legend>
        <div data-servs>${c.servicios.map(fila).join('')}</div>
        <button type="button" class="btn btn-sm" data-agregar>${icon('plus')}Agregar servicio</button>
      </fieldset>
      <div class="ag-cobros-tot is-live"><small>Cobro mensual equivalente</small><b data-total>—</b><span>Anual ÷ 12, semestral ÷ 6, trimestral ÷ 3. El pago único no suma al mes.</span></div>
      <p class="fld-err" role="alert"></p>
      <div class="form-ft"><button type="button" class="btn" data-close>Cancelar</button><button type="submit" class="btn btn-cta">Guardar</button></div>
    </form>`, {wide: true});
  const form = s.querySelector('form'), lista = s.querySelector('[data-servs]'), err = s.querySelector('.fld-err');
  const leer = () => {
    const planMonto = agenciaLeerMonto(form.planMonto.value);
    const servicios = [...lista.querySelectorAll('.ag-serv')].map(r => ({
      id: r.dataset.serv || undefined, nombre: r.querySelector('[data-k=nombre]').value.trim(),
      monto: agenciaLeerMonto(r.querySelector('[data-k=monto]').value), frecuencia: r.querySelector('[data-k=frecuencia]').value,
      activo: r.querySelector('[data-k=activo]').checked, fila: r,
    }));
    return {planMonto, servicios};
  };
  const total = () => {
    const {planMonto, servicios} = leer();
    const t = agenciaMensual(planMonto, form.planFrecuencia.value) + servicios.filter(x => x.activo).reduce((n, x) => n + agenciaMensual(x.monto, x.frecuencia), 0);
    s.querySelector('[data-total]').textContent = agenciaMonto(t, a.moneda) + '/mes';
  };
  s.querySelector('[data-agregar]').onclick = () => { lista.insertAdjacentHTML('beforeend', fila()); lista.lastElementChild.querySelector('input').focus(); total(); };
  lista.addEventListener('click', e => { const b = e.target.closest('[data-quitar]'); if (b) { b.closest('.ag-serv').remove(); total(); } });
  form.addEventListener('input', total); form.addEventListener('change', total); total();
  // Fecha de corte: atajos que suman meses desde la fecha actual (o desde hoy si no hay) y texto con los días que faltan.
  const corteTx = () => {
    const v = form.corte.value, el = s.querySelector('[data-corte-tx]');
    if (!v) { el.textContent = 'Sin fecha de corte: esta subcuenta no generará avisos de vencimiento.'; el.className = 'ag-corte-tx'; return; }
    const hoy = new Date(); const base = Date.UTC(hoy.getFullYear(), hoy.getMonth(), hoy.getDate());
    const [y, m, d] = v.split('-').map(Number), dias = Math.round((Date.UTC(y, m - 1, d) - base) / 86400000);
    el.textContent = `${agenciaFechaLarga(v)} · ${agenciaVenceTexto({venceDias: dias})}`;
    el.className = 'ag-corte-tx ' + (dias <= 7 ? 'is-bad' : dias <= AGENCIA_UMBRAL_VENCE ? 'is-warn' : 'is-ok');
  };
  s.querySelectorAll('[data-corte-mas]').forEach(b => b.onclick = () => {
    const hoy = new Date(), v = form.corte.value;
    const [y, m, d] = v ? v.split('-').map(Number) : [hoy.getFullYear(), hoy.getMonth() + 1, hoy.getDate()];
    const meses = Number(b.dataset.corteMas), dest = new Date(Date.UTC(y, m - 1 + meses, 1));
    const fin = new Date(Date.UTC(dest.getUTCFullYear(), dest.getUTCMonth() + 1, 0)).getUTCDate();
    dest.setUTCDate(Math.min(d, fin)); form.corte.value = dest.toISOString().slice(0, 10); corteTx();
  });
  s.querySelector('[data-corte-quitar]').onclick = () => { form.corte.value = ''; corteTx(); };
  form.corte.addEventListener('input', corteTx); corteTx();
  form.onsubmit = async e => {
    e.preventDefault(); err.textContent = '';
    form.querySelectorAll('[aria-invalid]').forEach(x => x.removeAttribute('aria-invalid'));
    const {planMonto, servicios} = leer();
    const marcar = (el, msg) => { el.setAttribute('aria-invalid', 'true'); el.focus(); err.textContent = msg; };
    if (planMonto === null) return marcar(form.planMonto, 'El monto del plan no es válido. Usa números con hasta dos decimales, por ejemplo 120,50.');
    for (const x of servicios) {
      if (!x.nombre) return marcar(x.fila.querySelector('[data-k=nombre]'), 'Escribe el nombre del servicio o quítalo.');
      if (x.monto === null) return marcar(x.fila.querySelector('[data-k=monto]'), `El monto de "${x.nombre}" no es válido.`);
    }
    const btn = form.querySelector('[type=submit]'); busy(btn, true, 'Guardando…');
    try {
      await agoraApi('agency/billing', {method: 'PUT', body: {id: a.id, corte: form.corte.value || null, nombrePlan: form.nombrePlan.value.trim(), plan: {monto: planMonto, frecuencia: form.planFrecuencia.value}, servicios: servicios.map(({fila: _f, ...x}) => x)}});
      await Promise.all([cargarAgencia(), cargarActividadAgencia()]);
      closeModal(); repaint(); toast('Cobros y fecha de corte guardados. Los avisos y los indicadores ya usan los datos nuevos.');
    } catch (x) { busy(btn, false); err.textContent = x.message || 'No se pudieron guardar los cobros.'; }
  };
}

/* =====================================================================================
   2.1.15 · Módulo ARP con el mismo esqueleto de la agencia
   -------------------------------------------------------------------------------------
   Los módulos de Ágora (ARP Comercial, Bandeja, Contactos, Oportunidades, Ajustes y Ayuda)
   se pintan desde agora-modulos.js. Aquí no se toca su lógica: solo se les pone la misma
   estructura visual de la agencia (icono de sección en recuadro vino, cabecera con ayuda,
   tarjetas con icono) y la paleta de colores de la cuenta.
   ===================================================================================== */

/* Icono de cada bloque según su título. Lo más específico va primero. */
const ARP_ICONOS = [
  [/tu d[ií]a|hoy|calendario|cita/i, 'calendar'],
  [/operaci[oó]n/i, 'pulse'],
  [/sin leer|conversaci|bandeja|mensaje|esperando respuesta|chat|whatsapp/i, 'chat'],
  [/fuente|canal|origen/i, 'split'],
  [/tiempo|sla|primera respuesta|velocidad|d[ií]as al cierre|cierre promedio|demora/i, 'clock'],
  [/inversi|anuncio|campa|publicidad|impresi|clic|meta ads/i, 'rocket'],
  [/coste|costo|gasto|comisi|ganancia|rentab|retorno|dinero|ticket|monto|valor|precio|presupuesto/i, 'coins'],
  [/equipo|ejecutiv|asesor|desempe|responsable/i, 'team'],
  [/oportunidad|embudo|etapa|ganad|venta|cierre|tasa/i, 'trend'],
  [/meta|avance|objetivo/i, 'check'],
  [/lead|contacto|persona|cartera/i, 'users'],
  [/aviso|novedad|notific|dispositivo/i, 'bell'],
  [/cuenta|conexi|integraci|acceso|clave/i, 'lock'],
  [/copia|respaldo|seguridad/i, 'shield'],
  [/identidad|logo|color|paleta/i, 'palette'],
  [/ayuda|manual|gu[ií]a/i, 'info'],
];
const arpIcono = texto => (ARP_ICONOS.find(([re]) => re.test(texto || '')) || [null, 'pie'])[1];
const arpTile = (texto, cls) => `<span class="${cls}" aria-hidden="true">${icon(IC[arpIcono(texto)] ? arpIcono(texto) : 'pie')}</span>`;

/** Pone el esqueleto de la agencia sobre lo que acaba de pintar un módulo ARP. Es idempotente. */
function arpEsqueleto(root) {
  if (!root || !root.classList?.contains('ag')) return;
  // 2.12.3 · Pedido del usuario: los gráficos de ventas van solo en Gestión Comercial, no en el Tablero.
  root.querySelector('#dashboard-body > [data-vt]')?.remove();
  try { opEmbudoInyectar(root); } catch { /* el embudo es un extra: nunca traba la vista */ }
  arpPersonalizar(root);
  tbAtajos(root);
  // Cabeceras de sección: icono + título + ayuda (igual que secH en la agencia).
  root.querySelectorAll('.t-sec-row:not([data-arp])').forEach(row => {
    row.dataset.arp = '1'; row.classList.add('arp-sec');
    row.insertAdjacentHTML('afterbegin', arpTile(row.querySelector('h2')?.textContent, 'arp-sec-ic'));
  });
  root.querySelectorAll('h2.t-sec:not([data-arp])').forEach(h => {
    h.dataset.arp = '1';
    if (h.closest('.t-sec-row')) return;
    const row = document.createElement('div'); row.className = 'arp-sec arp-sec-solo'; row.dataset.arp = '1';
    h.replaceWith(row); row.insertAdjacentHTML('afterbegin', arpTile(h.textContent, 'arp-sec-ic')); const box = document.createElement('div'); box.append(h); row.append(box);
  });
  // Paneles: icono en recuadro junto al título, como las secciones de la agencia.
  root.querySelectorAll('.panel-h:not([data-arp])').forEach(ph => {
    ph.dataset.arp = '1';
    const h = ph.querySelector('h2'); if (!h) return;
    ph.classList.add('arp-ph'); ph.insertAdjacentHTML('afterbegin', arpTile(h.textContent, 'arp-ph-ic'));
  });
  // Tarjetas de cifras: icono + rótulo arriba, cifra grande y nota (como el resumen de la agencia).
  // 2.12.6 · La tarjeta grande del Tablero también lleva su ícono de línea, como las demás cifras.
  root.querySelectorAll('.hero:not([data-arp-ic])').forEach(h => { h.dataset.arpIc = '1'; const l = h.querySelector('.t-label'); if (l && !h.querySelector('.arp-mic-ic')) l.insertAdjacentHTML('beforebegin', arpTile(l.textContent, 'arp-mic-ic')); });
  root.querySelectorAll('.micro:not([data-arp])').forEach(m => {
    m.dataset.arp = '1';
    const h = m.querySelector(':scope > h3'); if (!h || m.querySelector('.sk')) return;
    m.classList.add('arp-mic'); h.insertAdjacentHTML('beforebegin', arpTile(h.textContent, 'arp-mic-ic'));
  });
  // Entrada escalonada de los bloques, igual que las tarjetas de la agencia.
  // Solo en la primera carga de la pantalla: las actualizaciones automáticas no vuelven a animar.
  // 2.46.59 · El escalón sale del lugar del bloque en la pantalla, no de la tanda en que apareció (antes cambiaba según lo que tardara cada dato).
  const primera = performance.now() - ARP_T < 1800;
  const todos = [...root.querySelectorAll('.micro, .hero, .panel, .board-column, .integration-card, .live-inbox-layout > section, .records-layout > *')];
  todos.forEach((el, i) => {
    if (el.hasAttribute('data-arp-in')) return;
    el.dataset.arpIn = primera ? '1' : '0'; if (primera) el.style.setProperty('--arp-i', String(Math.min(i, 12)));
  });
}
let ARP_OBS = null, ARP_RAF = 0, ARP_T = 0;
function arpVigilar() {
  ARP_T = performance.now();
  const view = document.getElementById('view');
  if (!view || !view.classList.contains('ag')) return;
  arpEsqueleto(view);
  if (ARP_OBS && ARP_OBS.__view === view) return;
  ARP_OBS?.disconnect();
  ARP_OBS = new MutationObserver(() => { cancelAnimationFrame(ARP_RAF); ARP_RAF = requestAnimationFrame(() => arpEsqueleto(view)); });
  ARP_OBS.__view = view;
  ARP_OBS.observe(view, {childList: true, subtree: true});
}

/* =====================================================================================
   Paleta de colores por cuenta (2.1.15)
   -------------------------------------------------------------------------------------
   Cada subcuenta puede elegir su color principal (botones, iconos, estado actual) y su
   color de acento (resaltes). Se guarda con la identidad del espacio. La agencia sigue
   siempre con los colores de Ágora: la paleta solo se aplica dentro de la subcuenta.
   ===================================================================================== */
const PALETAS = [
  ['agora', 'Ágora', '#AD103C', '#FABD4B'],
  ['azul', 'Azul profundo', '#282E49', '#FABD4B'],
  ['oceano', 'Océano', '#0B6E99', '#36C2B4'],
  ['esmeralda', 'Esmeralda', '#0F7B5F', '#E2B33C'],
  ['morado', 'Morado', '#5B3FA8', '#F08BB4'],
  ['naranja', 'Naranja', '#C2410C', '#2E3A59'],
  ['grafito', 'Grafito', '#3F3F46', '#AD103C'],
];
const HEX = /^#[0-9a-f]{6}$/i;
const hexRgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const rgbHex = rgb => '#' + rgb.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('').toUpperCase();
const luz = h => { const c = hexRgb(h).map(v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; };
const contraste = (a, b) => { const x = luz(a), y = luz(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
const mezclar = (h, con, t) => { const a = hexRgb(h), b = hexRgb(con); return rgbHex(a.map((v, i) => v + (b[i] - v) * t)); };
/** Normaliza una paleta: dos colores #RRGGBB o nada. */
function paletaLimpia(p) {
  if (!p || typeof p !== 'object') return null;
  const principal = HEX.test(p.principal || '') ? p.principal.toUpperCase() : null;
  const acento = HEX.test(p.acento || '') ? p.acento.toUpperCase() : null;
  return principal ? {principal, acento: acento || '#FABD4B'} : null;
}
/** El principal debe leerse sobre blanco (claro) y sobre negro (oscuro): se ajusta solo si hace falta. */
function paletaTonos(p) {
  let claro = p.principal, oscuro = p.principal;
  for (let i = 0; i < 12 && contraste(claro, '#FFFFFF') < 4.5; i++) claro = mezclar(claro, '#000000', .1);
  for (let i = 0; i < 12 && contraste(oscuro, '#1C1C1E') < 4.5; i++) oscuro = mezclar(oscuro, '#FFFFFF', .14);
  const tinta = c => contraste(c, '#FFFFFF') >= 4.5 ? '#FFFFFF' : '#1D1D1F';
  return {claro, oscuro, tintaClaro: tinta(claro), tintaOscuro: tinta(oscuro), acento: p.acento};
}
const PALETA_VARS = ['--brand', '--brand-ink', '--brand-soft', '--gold', '--mod-vino', '--focus', '--iso'];
/** Aplica (o quita) la paleta de la cuenta activa. Se llama en cada pintado y al cambiar de tema. */
function aplicarPaleta(forzada) {
  const root = document.documentElement;
  const enCuenta = !!ME && !(esSuperAdmin() && AGENCY_CONTEXT);
  // 2.12.0: solo los colores de Ágora. Las paletas guardadas se conservan en la base, pero ya no se aplican ni se eligen.
  const p = null; void forzada; void enCuenta;
  if (!p) { PALETA_VARS.forEach(v => root.style.removeProperty(v)); delete root.dataset.paleta; return; }
  const t = paletaTonos(p), oscuro = root.dataset.theme === 'dark';
  const brand = oscuro ? t.oscuro : t.claro;
  root.style.setProperty('--brand', brand);
  root.style.setProperty('--brand-ink', oscuro ? t.tintaOscuro : t.tintaClaro);
  root.style.setProperty('--brand-soft', `color-mix(in srgb, ${brand} ${oscuro ? 18 : 10}%, transparent)`);
  root.style.setProperty('--mod-vino', brand);
  root.style.setProperty('--gold', t.acento);
  root.style.setProperty('--focus', `color-mix(in srgb, ${brand} 45%, transparent)`);
  // La marca Ágora conserva su vino: la paleta de la cuenta nunca pinta el logo de Ágora.
  root.style.setProperty('--iso', oscuro ? '#F0477A' : '#AD103C');
  root.dataset.paleta = 'cuenta';
}
/** Recuadro del formulario de identidad para elegir la paleta, con vista previa en vivo. */
function paletaBx(actual) {
  return ''; // 2.12.0: sin «Colores de la cuenta»: toda subcuenta usa la escala de Ágora.
  const p = paletaLimpia(actual) || {principal: PALETAS[0][2], acento: PALETAS[0][3]};
  const elegida = PALETAS.find(x => x[2] === p.principal && x[3] === p.acento)?.[0] || 'propia';
  return `<fieldset class="bx bx-wide pal-bx">
    <legend>${icon('palette')}Colores de la cuenta</legend>
    <p class="bx-help">Se usan en los botones, los iconos y los resaltes de esta subcuenta. La agencia sigue con los colores de Ágora.</p>
    <div class="pal-presets" role="radiogroup" aria-label="Paletas sugeridas">
      ${PALETAS.map(([id, nombre, a, b]) => `<button type="button" class="pal-op${id === elegida ? ' is-on' : ''}" role="radio" aria-checked="${id === elegida}" data-pal="${id}" data-a="${a}" data-b="${b}"><span class="pal-sw" style="--a:${a};--b:${b}" aria-hidden="true"></span><span>${nombre}</span></button>`).join('')}
    </div>
    <div class="pal-row">
      <label class="fld pal-fld">Color principal<span class="pal-in"><input type="color" name="palPrincipal" value="${p.principal}"><input type="text" name="palPrincipalHex" value="${p.principal}" maxlength="7" spellcheck="false" aria-label="Código del color principal" inputmode="text"></span></label>
      <label class="fld pal-fld">Color de acento<span class="pal-in"><input type="color" name="palAcento" value="${p.acento}"><input type="text" name="palAcentoHex" value="${p.acento}" maxlength="7" spellcheck="false" aria-label="Código del color de acento" inputmode="text"></span></label>
      <div class="pal-prev" aria-hidden="true"><span class="pal-prev-ic">${icon('trend')}</span><span class="pal-prev-btn">Guardar</span><span class="pal-prev-chip">Activa</span><span class="pal-prev-bar"><i></i></span></div>
    </div>
    <p class="pal-aviso" role="status"></p>
    <input type="hidden" name="paleta" value="${esc(JSON.stringify(p))}">
  </fieldset>`;
}
/** Conecta el recuadro de paleta de un formulario. `vivo` aplica la paleta a la pantalla mientras se elige. */
function paletaConectar(form, vivo = false) {
  const bx = form?.querySelector('.pal-bx'); if (!bx) return;
  const el = n => form.elements.namedItem(n);
  const pintar = () => {
    const p = {principal: el('palPrincipal').value.toUpperCase(), acento: el('palAcento').value.toUpperCase()};
    el('paleta').value = JSON.stringify(p);
    const t = paletaTonos(p);
    bx.style.setProperty('--pal-a', t.claro); bx.style.setProperty('--pal-ink', t.tintaClaro); bx.style.setProperty('--pal-b', p.acento);
    const aviso = bx.querySelector('.pal-aviso');
    aviso.textContent = t.claro !== p.principal ? `Ajustamos el principal a ${t.claro} para que el texto se lea bien sobre fondo claro.` : '';
    bx.querySelectorAll('.pal-op').forEach(b => { const on = b.dataset.a === p.principal && b.dataset.b === p.acento; b.classList.toggle('is-on', on); b.setAttribute('aria-checked', String(on)); });
    if (vivo) aplicarPaleta(p);
  };
  bx.addEventListener('click', e => {
    const b = e.target.closest('.pal-op'); if (!b) return;
    el('palPrincipal').value = b.dataset.a; el('palPrincipalHex').value = b.dataset.a;
    el('palAcento').value = b.dataset.b; el('palAcentoHex').value = b.dataset.b; pintar();
  });
  [['palPrincipal', 'palPrincipalHex'], ['palAcento', 'palAcentoHex']].forEach(([c, h]) => {
    el(c).addEventListener('input', () => { el(h).value = el(c).value.toUpperCase(); pintar(); });
    el(h).addEventListener('input', () => { const v = el(h).value.trim(); const x = v.startsWith('#') ? v : '#' + v; if (HEX.test(x)) { el(c).value = x.toLowerCase(); pintar(); } });
  });
  pintar();
}

/* =====================================================================================
   Logos de empresa (2.1.15): solo PNG, proporción revisada y sin pixelado
   -------------------------------------------------------------------------------------
   - Se acepta únicamente PNG (se revisa el tipo y la firma del archivo, no solo el nombre).
   - Mínimo 256 px en el lado largo y 64 px en el corto; proporción entre 1:3 y 6:1.
   - Se recortan los bordes transparentes para que el logo llene su recuadro.
   - Si es muy grande se reduce a 1024 px en el lado largo con suavizado de alta calidad,
     y se guarda como PNG con transparencia. Así se ve nítido en pantallas de alta densidad.
   ===================================================================================== */
const LOGO_REGLAS = {maxBytes: 2 * 1024 * 1024, minLargo: 256, minCorto: 64, maxLado: 1024, minProp: 1 / 3, maxProp: 6};
const LOGO_AYUDA = 'Solo PNG (ideal con fondo transparente), de al menos 256 px en el lado más largo y hasta 2 MB. Lo ajustamos para que se vea nítido.';
async function logoPng(file) {
  const R = LOGO_REGLAS;
  if (!file) throw new Error('Elige un archivo PNG.');
  if (file.type !== 'image/png' || !/\.png$/i.test(file.name || '.png')) throw new Error('El logo debe ser un archivo PNG. Guárdalo como .png e inténtalo de nuevo.');
  if (!file.size || file.size > R.maxBytes) throw new Error(`El archivo pesa ${Math.round((file.size || 0) / 1024)} KB. El máximo es 2 MB.`);
  const firma = new Uint8Array(await file.slice(0, 8).arrayBuffer());
  if (![0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A].every((b, i) => firma[i] === b)) throw new Error('El archivo dice ser PNG pero no lo es. Expórtalo de nuevo como PNG.');
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('No se pudo leer la imagen.')); i.src = url; });
    let w = img.naturalWidth, h = img.naturalHeight;
    if (!w || !h) throw new Error('No se pudo leer el tamaño de la imagen.');
    if (w > 8000 || h > 8000 || w * h > 20000000) throw new Error(`La imagen mide ${w} × ${h} px. El máximo es 8000 px por lado.`);
    // Recorte de bordes transparentes (y de un fondo blanco liso no, para no comernos el diseño).
    const c0 = document.createElement('canvas'); c0.width = w; c0.height = h;
    const x0 = c0.getContext('2d', {willReadFrequently: true}); x0.drawImage(img, 0, 0);
    const px = x0.getImageData(0, 0, w, h).data;
    let top = h, left = w, right = -1, bottom = -1;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (px[(y * w + x) * 4 + 3] > 8) { if (x < left) left = x; if (x > right) right = x; if (y < top) top = y; if (y > bottom) bottom = y; }
    if (right < 0) throw new Error('El logo está completamente transparente.');
    const pad = Math.round(Math.max(right - left + 1, bottom - top + 1) * .02);
    left = Math.max(0, left - pad); top = Math.max(0, top - pad); right = Math.min(w - 1, right + pad); bottom = Math.min(h - 1, bottom + pad);
    const cw = right - left + 1, ch = bottom - top + 1;
    const largo = Math.max(cw, ch), corto = Math.min(cw, ch), prop = cw / ch;
    if (largo < R.minLargo || corto < R.minCorto) throw new Error(`El logo mide ${cw} × ${ch} px sin bordes. Se vería pixelado: súbelo de al menos 256 px en el lado más largo (ideal 1024 px).`);
    if (prop > R.maxProp || prop < R.minProp) throw new Error(`La proporción del logo (${cw} × ${ch} px) es muy ${prop > 1 ? 'alargada' : 'alta'}. Usa una versión entre 1:3 y 6:1, por ejemplo el isotipo o el logo apilado.`);
    // Reducción en pasos de mitad: más nítida que un solo salto grande.
    const k = Math.min(1, R.maxLado / largo);
    let src = document.createElement('canvas'); src.width = cw; src.height = ch;
    src.getContext('2d').drawImage(c0, left, top, cw, ch, 0, 0, cw, ch);
    let sw = cw, sh = ch; const tw = Math.max(1, Math.round(cw * k)), th = Math.max(1, Math.round(ch * k));
    while (sw / 2 >= tw && sh / 2 >= th) {
      const c = document.createElement('canvas'); c.width = Math.round(sw / 2); c.height = Math.round(sh / 2);
      const x = c.getContext('2d'); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; x.drawImage(src, 0, 0, c.width, c.height);
      src = c; sw = c.width; sh = c.height;
    }
    const out = document.createElement('canvas'); out.width = tw; out.height = th;
    const xo = out.getContext('2d'); xo.imageSmoothingEnabled = true; xo.imageSmoothingQuality = 'high'; xo.drawImage(src, 0, 0, tw, th);
    const data = out.toDataURL('image/png');
    if (!data.startsWith('data:image/png;base64,')) throw new Error('No se pudo preparar el logo.');
    if (data.length > 2900000) throw new Error('El logo quedó muy pesado. Prueba con una versión más simple o con menos colores.');
    return {data, w: tw, h: th, original: {w, h}, recorte: {w: cw, h: ch}, prop};
  } finally { URL.revokeObjectURL(url); }
}
const logoProp = r => { const p = r.prop; return p >= 1 ? `${(Math.round(p * 10) / 10).toString().replace('.', ',')}:1` : `1:${(Math.round(10 / p) / 10).toString().replace('.', ',')}`; };
const logoNota = r => `PNG listo: ${r.w} × ${r.h} px · proporción ${logoProp(r)}${r.original.w !== r.recorte.w || r.original.h !== r.recorte.h ? ' · bordes vacíos recortados' : ''}.`;

/* =====================================================================================
   2.1.16 · Cada negocio a su manera
   -------------------------------------------------------------------------------------
   1. Tipo de cuenta: la agencia define, al crear o editar la subcuenta, qué tipo de cliente
      es (servicios, producto…), qué vende y cómo cobra (recurrente, pago único, venta única).
   2. Productos y servicios: rubros y productos manuales con su sistema de cobro.
   3. Personalizar: el administrador elige las tarjetas del tablero del Inicio, qué secciones
      y cifras muestra el ARP Comercial (y en qué orden), las etiquetas y embudos del CRM y
      qué módulos se ven en su subcuenta.
   Todo se guarda en el servidor por subcuenta (agora_settings), sin migraciones.
   ===================================================================================== */

/* ---------- 1. Tipo de cuenta ---------- */
const PERFIL_OPC = {
  tipoCliente: [['servicios', 'Cliente de servicios', 'La agencia le presta servicios: mercadeo, atención, gestión.'], ['producto', 'Cliente de producto', 'Usa el producto o la licencia de Ágora.'], ['mixto', 'Servicios y producto', 'Usa la licencia y además contrata servicios.'], ['interna', 'Cuenta interna', 'Es de la propia agencia; no se le cobra.']],
  negocio: [['servicios', 'Servicios'], ['productos', 'Productos'], ['mixto', 'Servicios y productos'], ['suscripciones', 'Suscripciones o planes']],
  cobro: [['recurrente', 'Cobro recurrente', 'Cobra cada cierto tiempo, por ejemplo cada mes.'], ['unico', 'Pago único', 'Cobra una sola vez por el servicio.'], ['venta', 'Venta única', 'Vende y cobra en el momento, sin repetir.'], ['mixto', 'Mixto', 'Combina cobros recurrentes y ventas.']],
};
const FRECUENCIAS_P = [['semanal', 'Semanal'], ['quincenal', 'Quincenal'], ['mensual', 'Mensual'], ['trimestral', 'Trimestral'], ['semestral', 'Semestral'], ['anual', 'Anual']];
const FREC_MES = {semanal: 52 / 12, quincenal: 2, mensual: 1, trimestral: 1 / 3, semestral: 1 / 6, anual: 1 / 12};
const FREC_CADA = {semanal: 'semana', quincenal: 'quincena', mensual: 'mes', trimestral: 'trimestre', semestral: 'semestre', anual: 'año'};
const perfilEt = (k, v) => (PERFIL_OPC[k].find(x => x[0] === v) || [])[1] || '';
/** "Cliente de servicios · Cobro recurrente mensual · día 5". */
function perfilTexto(p, corto = false) {
  if (!p) return 'Sin definir';
  const cobro = perfilEt('cobro', p.cobro) + (p.frecuencia && ['recurrente', 'mixto'].includes(p.cobro) ? ' ' + (FRECUENCIAS_P.find(x => x[0] === p.frecuencia)?.[1] || '').toLowerCase() : '');
  return corto ? `${perfilEt('tipoCliente', p.tipoCliente)} · ${cobro}` : `${perfilEt('tipoCliente', p.tipoCliente)} · vende ${perfilEt('negocio', p.negocio).toLowerCase()} · ${cobro}${p.diaCobro ? ` · día ${p.diaCobro}` : ''}`;
}
/** Recuadro "Tipo de cuenta" del formulario de la subcuenta (patrón .bx). */
function perfilBx(p, compacto = false) {
  const v = p || {tipoCliente: 'servicios', negocio: 'servicios', cobro: 'recurrente', frecuencia: 'mensual', diaCobro: null, factura: false};
  const radios = (k, cols) => `<div class="pfl-ops pfl-${cols}" role="radiogroup">${PERFIL_OPC[k].map(([id, t, d]) => `<label class="pfl-op"><input type="radio" name="pf_${k}" value="${id}" ${v[k] === id ? 'checked' : ''}><span ${compacto && d ? `title="${esc(d)}"` : ''}><b>${esc(t)}</b>${d && !compacto ? `<small>${esc(d)}</small>` : ''}</span></label>`).join('')}</div>`;
  return `<fieldset class="bx bx-wide pfl-bx">
    <legend>${icon('split')}Tipo de cuenta</legend>
    <p class="bx-help">Define qué tipo de cliente es y cómo cobra. Con esto se arma su tablero inicial y sus productos; la subcuenta lo puede ajustar después en Personalizar.</p>
    <div class="pfl-grid ${compacto ? 'is-compacto' : ''}">
      <div class="pfl-col"><p class="pfl-l">¿Qué le das a esta empresa?</p>${radios('tipoCliente', compacto ? 4 : 2)}</div>
      <div class="pfl-col"><p class="pfl-l">¿Cómo cobra esta empresa a sus clientes?</p>${radios('cobro', compacto ? 4 : 2)}</div>
    </div>
    <div class="bx-row pfl-row">
      <label class="fld">Qué vende<select name="pf_negocio">${PERFIL_OPC.negocio.map(([id, t]) => `<option value="${id}" ${v.negocio === id ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></label>
      <label class="fld" data-pfl-frec>Frecuencia del cobro<select name="pf_frecuencia">${FRECUENCIAS_P.map(([id, t]) => `<option value="${id}" ${(v.frecuencia || 'mensual') === id ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
      <label class="fld">Día de cobro<input name="pf_dia" inputmode="numeric" maxlength="2" placeholder="1 a 28" value="${v.diaCobro || ''}"></label>
      <label class="bx-check pfl-fact"><input type="checkbox" name="pf_factura" ${v.factura ? 'checked' : ''}> Emite factura</label>
    </div>
  </fieldset>`;
}
function perfilConectar(form) {
  const frec = form.querySelector('[data-pfl-frec]'); if (!frec) return;
  const sync = () => { const c = form.querySelector('[name=pf_cobro]:checked')?.value; frec.hidden = !['recurrente', 'mixto'].includes(c); };
  form.querySelectorAll('[name=pf_cobro]').forEach(r => r.addEventListener('change', sync)); sync();
}
/** Lee el recuadro. Devuelve {perfil} o {error}. */
function perfilLeer(form) {
  const val = n => form.querySelector(`[name=${n}]:checked`)?.value || form.elements.namedItem(n)?.value || '';
  const dia = String(form.elements.namedItem('pf_dia')?.value || '').trim();
  if (dia && !(/^\d{1,2}$/.test(dia) && +dia >= 1 && +dia <= 28)) return {error: 'El día de cobro va del 1 al 28.'};
  const cobro = val('pf_cobro') || 'recurrente';
  return {perfil: {tipoCliente: val('pf_tipoCliente') || 'servicios', negocio: val('pf_negocio') || 'servicios', cobro, frecuencia: ['recurrente', 'mixto'].includes(cobro) ? val('pf_frecuencia') || 'mensual' : null, diaCobro: dia ? Number(dia) : null, factura: !!form.elements.namedItem('pf_factura')?.checked, notas: ''}};
}
/** Editar solo el tipo de cuenta desde Administrar subcuenta. */
function perfilEditar(a) {
  if (!esSuperAdmin() || !a) return;
  const s = openModal(modalHead('Tipo de cuenta · ' + esc(a.nombre || a.name), 'Qué tipo de cliente es y cómo cobra. Puedes cambiarlo cuando quieras.') +
    `<form class="bx-form" novalidate><div class="bx-grid">${perfilBx(a.perfil)}</div><p class="fld-err" role="alert"></p>
     <div class="bx-foot"><p class="bx-help">Cambiarlo no borra datos: solo ajusta el tablero inicial de la subcuenta.</p><div class="acts"><button class="btn" type="button" data-close>Cancelar</button><button class="btn btn-cta" type="submit">Guardar tipo de cuenta</button></div></div></form>`, {wide: true});
  const f = s.querySelector('form'), err = s.querySelector('.fld-err');
  perfilConectar(f);
  f.onsubmit = async e => {
    e.preventDefault(); const r = perfilLeer(f); if (r.error) { err.textContent = r.error; return; }
    const b = f.querySelector('[type=submit]'); busy(b, true, 'Guardando…');
    try {
      await agoraApi('agency/accounts', {method: 'PUT', body: {id: a.id, nombre: a.nombre, subcuenta: a.subcuenta || a.name, codigo: a.codigo, rubro: a.rubro || 'Otro', moneda: a.moneda || 'USD', estado: a.estado || 'activa', notas: a.notas || '', perfil: r.perfil}});
      closeModal(); await cargarAgencia(); repaint(); toast('Tipo de cuenta guardado.');
    } catch (x) { busy(b, false); err.textContent = x.message; }
  };
}

/* ---------- Datos de la subcuenta activa ---------- */
let CATALOGO = null, CATALOGO_P = null, TABLERO_DATOS = null, TABLERO_T = 0;
window.addEventListener?.('agora:account-changing', () => { CATALOGO = null; CATALOGO_P = null; TABLERO_DATOS = null; TABLERO_T = 0; PZ = null; PZ_CRM = null; });
const personalCfg = () => ESPACIO?.personal || null;
const cuentaPerfil = () => ESPACIO?.perfil || null;
function cargarCatalogo(force) {
  if (CATALOGO && !force) return Promise.resolve(CATALOGO);
  CATALOGO_P ??= agoraApi('workspace/productos').then(d => { CATALOGO = {rubros: d.rubros || [], productos: d.productos || [], canEdit: !!d.canEdit, actualizado: d.actualizado || null}; return CATALOGO; }).finally(() => { CATALOGO_P = null; });
  return CATALOGO_P;
}
async function guardarPersonal(config) {
  const d = await agoraApi('workspace/personalizar', {method: 'PUT', body: {config}});
  if (ESPACIO) ESPACIO.personal = d.config || config;
  TABLERO_DATOS = null;
  return d;
}
/** Módulos que nunca se ocultan: sin ellos no se puede volver a encender nada. */
var MODULOS_FIJOS = ['centro', 'personalizar', 'usuarios', 'conexiones', 'ayuda'];
/* Se llama antes de que este bloque corra (la primera ruta): por eso no depende de constantes. */
function moduloOculto(id) {
  if (['centro', 'personalizar', 'usuarios', 'conexiones', 'ayuda'].includes(id)) return false;
  const o = ESPACIO?.personal?.modulos?.ocultos;
  return Array.isArray(o) && o.includes(id);
}
/* 2.35.0 · Interruptor de Agencia: módulos que los dueños apagaron para esta subcuenta. Nadie los ve (dueños tampoco); se encienden en Agencia → Subcuenta → Módulos. */
function agenciaApagado(id) {
  if (['centro', 'personalizar', 'usuarios', 'conexiones', 'ayuda'].includes(id)) return false;
  const l = ESPACIO?.agenciaModulos;
  return Array.isArray(l) && l.includes(id);
}
const moduloSinActivar = () => `<section class="panel"><p class="empty"><b>${esc(MODS[R.mod]?.name || 'Este módulo')} no está activo en esta subcuenta</b>${esSuperAdmin() ? 'Puedes encenderlo en Agencia → Subcuentas → Módulos.' : 'Si lo necesitas, pídelo a Ágora Digital.'}<br><a class="btn btn-cta" href="${href('/centro')}">${icon('home')}Volver al inicio</a></p></section>`;
const moduloApagado = () => `<section class="panel"><p class="empty"><b>${esc(MODS[R.mod]?.name || 'Módulo')} está apagado</b>Quien administra esta subcuenta lo ocultó en Personalizar → Módulos.<br><a class="btn btn-cta" href="${href('/centro')}">${icon('home')}Volver al inicio</a>${esAdmin() ? `<a class="btn" href="${href('/personalizar')}">${icon('gear')}Ir a Personalizar</a>` : ''}</p></section>`;

/* ---------- 2.8.6 · Estudio: «Próximamente» (riel de agencia, herramientas y Personalizar). La ruta muestra el aviso. ---------- */
if (typeof V === 'object' && V.agencyStudio) {
  const proximamente = {need: async () => {}, mounted() {}, render: () => launcherFrame('agencia', head('Herramientas de Agencia', 'Estudio', 'Textos del panel, importaciones y borradores con IA.') + `<section class="panel"><p class="empty"><b>Próximamente</b>Estudio todavía no está disponible. Avisaremos cuando se pueda usar.<br><a class="btn btn-cta" href="${href('/agencia/control')}">${icon('chevR')}Volver a la agencia</a></p></section>`)};
  V.agencyStudio = proximamente; if (V.agencyTexts) V.agencyTexts = proximamente;
}
/* =====================================================================================
   2.1.17 · Experiencia de agencia dentro de la subcuenta (equipo experiencia)
   -------------------------------------------------------------------------------------
   Capa ligera sobre lo que ya pinta cada módulo. No cambia su lógica ni sus datos:
   - Paneles y tarjetas de cifras con icono, como el Centro de mando (reusa arpTile de 04f).
   - Entrada suave y escalonada de los bloques, solo al llegar a la pantalla (no al filtrar).
   - Tablas digeribles: números a la derecha con cifras tabulares, estados como píldoras,
     etiquetas por celda para verlas como tarjetas en el celular. El motor de búsqueda,
     orden y Excel es de AgoraTabla (equipo datos): aquí solo se da formato, con clases xp-*.
   - Esqueleto donde un módulo muestra "Cargando…".
   - Franja "¿De dónde salen estos datos?" en los módulos que vienen del reporte mensual,
     con el camino para corregirlos (Configuración mensual o volver a importar).
   - Edición de tareas (PUT workspace/tareas/{id}) con el formulario de recuadros .bx.
   Todo es idempotente: cada nodo tratado queda marcado con data-xp*.
   ===================================================================================== */

/* Iconos extra para títulos que no cubre ARP_ICONOS. Lo más específico va primero. */
const XP_ICONOS = [
  [/program|cat[aá]logo|producto|rubro|acr[oó]nimo/i, 'receipt'],
  [/factur|libro|registro documental/i, 'invoice'],
  [/tendencia|mes a mes|a[nñ]o a a[nñ]o|hist[oó]ric/i, 'pulse'],
  [/observaci|calidad|corregir|revisar/i, 'warn'],
  [/n[oó]mina|cargo/i, 'team'],
  [/herramienta|servicio/i, 'gear'],
  [/periodo|per[ií]odo/i, 'calendar'],
  [/umbral|sem[aá]foro/i, 'pulse'],
  [/rol|permiso|usuario|persona/i, 'users'],
  [/convenio|contrato/i, 'invoice'],
  [/auditor|registro|movimiento|actividad/i, 'history'],
  [/tarea|pendiente|seguimiento|abierta|hecha|resuelta/i, 'check'],
  [/vencid|atrasad|para hoy/i, 'clock'],
  [/borrador|firmad|enviad|por firmar/i, 'invoice'],
];
const xpIcono = t => {
  const x = XP_ICONOS.find(([re]) => re.test(t || '')); if (x) return x[1];
  const a = typeof arpIcono === 'function' ? arpIcono(t) : 'pie';
  // Sin coincidencia: el icono del módulo, para que todo el bloque hable el mismo idioma.
  return a === 'pie' && MODS[R?.mod]?.icon ? MODS[R.mod].icon : a;
};
const xpTile = (t, cls) => `<span class="${cls}" aria-hidden="true">${icon(IC[xpIcono(t)] ? xpIcono(t) : 'pie')}</span>`;

/* Módulos cuyas cifras vienen del reporte mensual importado: cómo se corrigen. */
const XP_ORIGEN = {
  inicio: {txt: 'Las cifras salen del reporte mensual. Metas, umbrales y costos manuales se cambian en Configuración mensual; lo demás, volviendo a importar el reporte corregido.', cfg: 1},
  equipo: {txt: 'Montos, inscritos y comisiones vienen del reporte de cada asesora. Las metas por asesora se cambian en Configuración mensual; los montos, volviendo a importar el reporte.', cfg: 1},
  publicidad: {txt: 'Campañas, canales y cupos vienen del reporte mensual. La inversión en publicidad se ajusta en Configuración mensual; lo demás, volviendo a importar.', cfg: 1},
  ventas: {txt: 'Estas ventas vienen de las hojas de cada asesora en el reporte mensual. Para corregir una, vuelve a importar el reporte; las ventas nuevas se registran como venta ganada en Oportunidades o se cargan por Excel en Migración de datos.', opp: 1, mig: 1},
  facturacion: {txt: 'Estos registros vienen de los libros mensuales de facturación. Para corregir uno, vuelve a importar el libro del mes.'},
  costos: {txt: 'Los costos vienen de la estructura de costo del reporte. Puedes reemplazar publicidad, gastos y totales del mes en Configuración mensual sin tocar el archivo.', cfg: 1},
  catalogo: {txt: 'El catálogo del reporte es de solo lectura. Lo que vendes, con su precio y forma de cobro, se edita en Productos y servicios (o por Excel en Migración de datos).', prod: 1, mig: 1},
  tendencias: {txt: 'El histórico mes a mes viene del reporte. Para corregir un mes, vuelve a importar su reporte.'},
  calidad: {txt: 'Marca cada observación como resuelta aquí mismo. Si el dato estaba mal, corrígelo volviendo a importar el reporte del mes.'},
};
/** El reporte mensual se vuelve a importar en Ajustes. La Migración de datos (equipo datos, /migracion)
    carga contactos, oportunidades, productos y ventas por Excel: se ofrece donde aplica, si existe. */
const xpMigracion = () => !!(MODS.migracion && moduleAllowed('migracion') && !moduloOculto('migracion'));
function xpOrigenHtml(mod) {
  const o = XP_ORIGEN[mod]; if (!o) return '';
  const admin = typeof esAdmin === 'function' && esAdmin();
  const btn = (p, ic, l, cta) => `<a class="btn btn-sm ${cta ? 'btn-tint' : ''}" href="${href(p)}">${icon(ic)}${esc(l)}</a>`;
  const acts = [
    o.cfg && admin && MODS.configuracion && moduleAllowed('configuracion') ? btn('/configuracion', 'edit', 'Configuración mensual', 1) : '',
    o.prod && MODS.productos && moduleAllowed('productos') ? btn('/productos', 'edit', 'Productos y servicios', 1) : '',
    o.opp && MODS.oportunidades && moduleAllowed('oportunidades') ? btn('/oportunidades', 'trend', 'Ir a Oportunidades') : '',
    o.mig && admin && xpMigracion() ? btn('/migracion', 'upload', 'Migración de datos') : '',
    admin && MODS.conexiones && moduleAllowed('conexiones') ? btn('/ajustes', 'upload', 'Importar reporte en Ajustes') : '',
  ].join('');
  // En el celular queda plegada (solo el título) para no empujar el contenido hacia abajo.
  const abierta = !(typeof matchMedia === 'function' && matchMedia('(max-width: 640px)').matches);
  return `<details class="xp-origen" data-xp-origen="${esc(mod)}" ${abierta ? 'open' : ''}><summary><span class="xp-origen-ic" aria-hidden="true">${icon('info')}</span><b>¿Cómo corrijo estos datos?</b></summary>
    <p>${esc(o.txt)}${admin ? '' : ' Si ves un error, avísale a quien administra la subcuenta.'}</p>${acts ? `<div class="xp-origen-acts">${acts}</div>` : ''}</details>`;
}

/* Estados que se muestran como píldora (color + texto). */
const XP_TONO = (() => {
  const t = {};
  const add = (tono, xs) => xs.split('|').forEach(x => { t[x] = tono; });
  add('ok', 'hecha|hecho|pagado|pagada|cobrado|cobrada|activa|activo|firmado|firmada|resuelta|resuelto|ganada|ganado|al día|en meta|aprobado|aprobada|completado|completada|conectado|conectada');
  add('warn', 'pendiente|por firmar|por cobrar|en riesgo|parcial|por vencer|por aprobar|ámbar|media');
  add('bad', 'vencido|vencida|revocado|revocada|perdida|perdido|crítico|crítica|inactiva|inactivo|atrasado|atrasada|rechazado|rechazada|alta|bloqueado|bloqueada|desactivada|desactivado');
  add('info', 'enviado|enviada|abierta|abierto|en curso|nuevo|nueva|recurrente|mensual|pago único|baja');
  add('gray', 'borrador|previsto|prevista|variable|fijo|fija|sin asignar|cerrado|cerrada|archivado|venta única');
  return t;
})();
const XP_COL_ESTADO = /^(estado|situaci[oó]n|tipo|cobro|forma de cobro|prioridad)$/i;
const XP_NUM = /^[-+−]?\s*(US\$|USD|Bs\.?S?|\$|€)?\s*[-+−]?\d[\d.]*(,\d+)?\s*(%|mil|pts?)?$/i;

/** Da formato a una tabla: columnas numéricas, píldoras de estado y etiquetas por celda. */
function xpTabla(tb) {
  if (tb.closest('.scrim, .modal, [data-wg]') || tb.classList.contains('perm')) return;
  const filas = [...tb.tBodies].flatMap(b => [...b.rows]).filter(r => !r.querySelector('td[colspan]'));
  const ths = tb.tHead ? [...(tb.tHead.rows[tb.tHead.rows.length - 1]?.cells || [])] : [];
  const primera = !tb.dataset.xp;
  if (primera) {
    tb.dataset.xp = '1'; tb.classList.add('xp-tbl');
    const cols = Math.max(ths.length, ...filas.slice(0, 3).map(r => r.cells.length), 0);
    // Pocas columnas y sin campos: en el celular se ve como tarjetas. Si no, desplazamiento contenido.
    const conCampos = !!tb.querySelector('input, select, textarea');
    tb.classList.add(cols && cols <= 6 && !conCampos && !tb.classList.contains('heat') && ths.length ? 'xp-cards' : 'xp-scroll');
  }
  // Columnas numéricas que no vienen marcadas (.n): se alinean a la derecha si casi todo es número.
  const numCol = ths.map((th, i) => {
    if (th.classList.contains('n')) return true;
    const vals = filas.map(r => r.cells[i]).filter(Boolean).map(c => (c.childElementCount ? (c.firstChild?.textContent || '') : c.textContent).trim()).filter(v => v && v !== '—');
    return vals.length > 0 && vals.filter(v => XP_NUM.test(v)).length / vals.length >= .8;
  });
  ths.forEach((th, i) => { if (numCol[i]) th.classList.add('xp-n'); });
  const estadoCol = ths.map(th => XP_COL_ESTADO.test((th.textContent || '').replace(/[↑↓]/g, '').trim()));
  filas.forEach(r => {
    if (r.dataset.xp) return; r.dataset.xp = '1';
    [...r.cells].forEach((td, i) => {
      const th = ths[i]; const l = th ? (th.textContent || '').replace(/[↑↓]/g, '').trim() : '';
      if (l) td.dataset.th = l;
      if (numCol[i]) td.classList.add('xp-n');
      if (!td.childElementCount) {
        const v = (td.textContent || '').trim(), tono = XP_TONO[v.toLowerCase()];
        if (v && v.length <= 24 && (tono && (estadoCol[i] || ['ok', 'warn', 'bad'].includes(tono) && !numCol[i] && i > 0))) {
          td.innerHTML = `<span class="sc sc-${tono} xp-chip">${esc(v)}</span>`;
        }
      }
    });
  });
}

/** Tareas: botón Editar junto a "Marcar hecha" / "Reabrir". */
function xpTareasEditar(root) {
  if (R.view !== 'tareas') return;
  root.querySelectorAll('[data-tarea-hecha], [data-tarea-abrir]').forEach(b => {
    const td = b.closest('td'); if (!td || td.querySelector('[data-xp-tarea]')) return;
    const id = b.dataset.tareaHecha || b.dataset.tareaAbrir;
    td.classList.add('xp-acts'); if (!b.title) b.title = b.getAttribute('aria-label') || b.textContent.trim();
    b.insertAdjacentHTML('beforebegin', `<button class="btn btn-sm xp-edit" type="button" data-xp-tarea="${esc(id)}" aria-label="Editar tarea" title="Editar tarea">${icon('edit')}</button>`);
  });
}

let XP_RUTA = '', XP_SK = false, XP_OBS = null, XP_RAF = 0;
const xpEnCuenta = () => !!ME && !!R?.mod && !(typeof esSuperAdmin === 'function' && esSuperAdmin() && AGENCY_CONTEXT);

/** Aplica la experiencia de agencia a lo que acaba de pintar un módulo. */
function xpEsqueleto() {
  const app = document.getElementById('app'); if (!app) return;
  const raiz = document.documentElement, cuenta = xpEnCuenta();
  if (cuenta) { raiz.dataset.xp = 'cuenta'; app.dataset.xpMod = R.mod; } else { delete raiz.dataset.xp; delete app.dataset.xpMod; }
  // "Cargando…" de cualquier módulo (incluido el paquete ARP): esqueleto en vez de texto.
  app.querySelectorAll('p, span, div, li, small, td').forEach(el => {
    if (el.dataset.xpCarga || el.childElementCount || !/^Cargando[^.]{0,50}(…|\.\.\.)?$/.test((el.textContent || '').trim())) return;
    el.dataset.xpCarga = '1'; el.classList.add('xp-cargando'); el.setAttribute('role', 'status');
  });
  if (!cuenta) return;
  const vista = app.lastElementChild; if (!vista) return;
  const ag = vista.querySelector('#view.ag');
  // Franja de origen de los datos, debajo de la cabecera del módulo.
  if (XP_ORIGEN[R.mod] && typeof TB !== 'undefined' && TB.estado === 'listo' && !vista.querySelector('[data-xp-origen]')) {
    const h = vista.querySelector(':scope > .mod-h') || vista.querySelector('.mod-h');
    if (h) h.insertAdjacentHTML('afterend', xpOrigenHtml(R.mod));
  }
  if (!ag) {
    // Paneles: icono en recuadro junto al título (como secH en la agencia).
    vista.querySelectorAll('.panel > .panel-h:not([data-xp])').forEach(ph => {
      ph.dataset.xp = '1'; const h = ph.querySelector('h2'); if (!h || ph.querySelector('.arp-ph-ic')) return;
      ph.classList.add('xp-ph'); ph.insertAdjacentHTML('afterbegin', xpTile(h.textContent, 'arp-ph-ic'));
    });
    // Tarjetas de cifras: icono + rótulo arriba, como las tarjetas de resumen de la agencia.
    vista.querySelectorAll('.micro:not([data-xp])').forEach(m => {
      const h = m.querySelector(':scope > h3'); if (!h || m.querySelector('.sk')) return;
      m.dataset.xp = '1'; if (m.querySelector('.arp-mic-ic')) return;
      m.classList.add('xp-mic'); h.insertAdjacentHTML('beforebegin', xpTile(h.textContent, 'arp-mic-ic'));
    });
  }
  // Contactos sin ficha abierta: estado vacío con explicación.
  vista.querySelectorAll('.records-record').forEach(rr => {
    const vacia = !rr.textContent.trim() && !rr.querySelector('img, form, button');
    rr.classList.toggle('xp-vacio', vacia);
  });
  vista.querySelectorAll('table').forEach(xpTabla);
  xpTareasEditar(vista);
  // Entrada escalonada: al llegar a la pantalla o cuando el esqueleto da paso a los datos.
  const ruta = R.mod + '|' + path(), conSk = !!vista.querySelector('.sk');
  const animar = ruta !== XP_RUTA || (XP_SK && !conSk);
  XP_RUTA = ruta; XP_SK = conSk;
  if (!ag && animar && !conSk) {
    let i = 0;
    vista.querySelectorAll(':scope > .mod-h, :scope > .xp-origen, :scope > .grid > *, :scope > .panel, :scope > section, :scope > form > .grid > *, :scope > form > .panel, :scope > .ag-resumen-grid > *, :scope > .tb-inicio, :scope > .hx').forEach(el => {
      if (el.dataset.xpIn) return; el.dataset.xpIn = '1'; el.style.setProperty('--xp-i', String(Math.min(i++, 10)));
    });
  }
}
function xpVigilar() {
  const app = document.getElementById('app'); if (!app || XP_OBS) return;
  XP_OBS = new MutationObserver(() => {
    cancelAnimationFrame(XP_RAF);
    XP_RAF = requestAnimationFrame(() => { XP_OBS.disconnect(); try { xpEsqueleto(); } catch (e) { console.warn('[experiencia]', e); } XP_OBS.observe(app, {childList: true, subtree: true}); });
  });
  XP_OBS.observe(app, {childList: true, subtree: true});
  xpEsqueleto();
}
if (typeof document !== 'undefined' && document.readyState !== undefined) {
  if (document.readyState === 'loading') document.addEventListener?.('DOMContentLoaded', xpVigilar); else setTimeout(xpVigilar, 0);
}

/* =====================================================================================
   Tareas: crear y editar con el mismo formulario de recuadros (.bx)
   ===================================================================================== */
function xpTareaModal(previa) {
  const hoy = hoyYMD(), editar = !!previa?.id;
  /* 2.4.0 · en una subcuenta conectada cada tarea va en la ficha de un contacto de la cuenta (una sola tarea, sin dobles). */
  const pideContacto = !editar && conectada() && !previa?.contactId;
  let elegido = previa?.contactId ? {id: previa.contactId, name: previa.contacto || ''} : null;
  const tz = (() => { const o = -new Date().getTimezoneOffset(), a = Math.abs(o); return (o < 0 ? '-' : '+') + String(Math.floor(a / 60)).padStart(2, '0') + ':' + String(a % 60).padStart(2, '0'); })();
  const requestId = 'tarea' + Date.now().toString(36) + Math.random().toString(36).slice(2, 12) + Math.random().toString(36).slice(2, 8);
  const s = openModal(modalHead(editar ? 'Editar tarea' : 'Nueva tarea', editar ? 'Corrige lo que haga falta. El cambio queda en la auditoría.' : 'Queda a nombre de quien la tiene que hacer, con su fecha.') +
    `<form class="bx-form" novalidate><div class="bx-grid">
      <fieldset class="bx bx-wide"><legend>${icon('check')}Tarea</legend>
        <label class="fld"><span class="fld-l">¿Qué hay que hacer? <span class="req" aria-hidden="true">*</span></span><input name="titulo" maxlength="250" required autofocus value="${esc(previa?.titulo || '')}" placeholder="Llamar para confirmar la inscripción"></label>
        <label class="fld">Detalle<textarea name="detalle" maxlength="2000" rows="2" placeholder="Opcional">${esc(previa?.detalle || '')}</textarea></label>
      </fieldset>
      ${pideContacto ? `<fieldset class="bx bx-wide"><legend>${icon('user')}Contacto</legend>
        <label class="fld"><span class="fld-l">¿De quién es la tarea? <span class="req" aria-hidden="true">*</span></span><input name="contactoBuscar" type="search" autocomplete="off" placeholder="Busca por nombre, teléfono o correo"></label>
        <div class="tarea-contactos" data-contactos role="listbox" aria-label="Contactos encontrados"></div>
        <p class="bx-help" data-contacto-elegido>La tarea queda en la ficha de ese contacto, y aquí en Tareas.</p>
      </fieldset>` : ''}
      <fieldset class="bx"><legend>${icon('calendar')}Cuándo</legend>
        <div class="bx-row">
          <label class="fld">Fecha<input name="vence" type="date" value="${esc(previa?.vence || (editar ? '' : hoy))}"></label>
          <label class="fld">Hora<input name="hora" type="time" value="${esc(previa?.hora || (editar ? '' : '09:00'))}"></label>
        </div>
      </fieldset>
      <fieldset class="bx"><legend>${icon('team')}${editar ? 'Estado' : 'Responsable'}</legend>
        ${editar
          ? `<label class="fld">Estado<select name="estado"><option value="pendiente" ${previa.estado !== 'hecha' ? 'selected' : ''}>Pendiente</option><option value="hecha" ${previa.estado === 'hecha' ? 'selected' : ''}>Hecha</option></select></label><p class="bx-help">Responsable: <b>${esc(previa.responsable || 'Sin asignar')}</b></p>`
          : (DATOS.equipoTareas || []).length ? `<label class="fld">Responsable<select name="responsableId">${DATOS.equipoTareas.map(p => `<option value="${esc(p.id)}" ${String(p.id) === String(AGORA_ME?.user?.id ?? AGORA_ME?.id) ? 'selected' : ''}>${esc(p.nombre)}</option>`).join('')}</select></label>` : `<p class="bx-help">Queda a tu nombre: <b>${esc(quienSoy())}</b></p>`}
      </fieldset>
    </div><p class="fld-err" role="alert"></p>
    <div class="bx-foot"><p class="bx-help">${editar && previa.contacto ? 'Contacto: ' + esc(previa.contacto) : 'Los campos con <span class="req">*</span> son obligatorios.'}</p><div class="acts"><button class="btn" type="button" data-close>Cancelar</button><button class="btn btn-cta" type="submit">${editar ? 'Guardar cambios' : 'Guardar tarea'}</button></div></div></form>`, {wide: true});
  const f = s.querySelector('form'), err = f.querySelector('.fld-err');
  if (pideContacto) {
    const caja = f.querySelector('[data-contactos]'), nota = f.querySelector('[data-contacto-elegido]'); let turno = 0, reloj = null;
    const buscar = async q => {
      const mio = ++turno; caja.innerHTML = '<p class="bx-help">Buscando…</p>';
      try {
        const path = `workspace/contacts?connectionId=${encodeURIComponent(ws.current())}${q ? '&query=' + encodeURIComponent(q) : ''}`;
        const vigente = () => mio === turno && f.isConnected && q === f.contactoBuscar.value.trim();
        const d = q ? await AG.buscarEnVivo(() => agoraApi(path), vigente, segundos => {
          caja.innerHTML = `<p class="bx-help" role="status">Buscando…</p>`;
        }) : await agoraApi(path);
        if (!vigente()) return;
        const items = (d.items || []).slice(0, 8);
        caja.innerHTML = items.length ? items.map(c => `<button type="button" role="option" class="tarea-contacto" data-id="${esc(c.id)}" data-nombre="${esc(c.name || c.email || c.phone || 'Contacto')}"><b>${esc(c.name || 'Sin nombre')}</b><small>${esc([c.phone, c.email].filter(Boolean).join(' · '))}</small></button>`).join('') : '<p class="bx-help">Nadie coincide. Prueba con otro nombre, teléfono o correo.</p>';
      } catch (x) { if (mio === turno && q === f.contactoBuscar.value.trim()) caja.innerHTML = `<p class="bx-help">${esc(x.message)}</p>`; }
    };
    f.contactoBuscar.addEventListener('input', () => { clearTimeout(reloj); reloj = setTimeout(() => buscar(f.contactoBuscar.value.trim()), 350); });
    caja.addEventListener('click', e => { const b = e.target.closest('.tarea-contacto'); if (!b) return; elegido = {id: b.dataset.id, name: b.dataset.nombre}; caja.querySelectorAll('.tarea-contacto').forEach(x => x.classList.toggle('is-on', x === b)); nota.innerHTML = `Contacto elegido: <b>${esc(elegido.name)}</b>. La tarea queda en su ficha, y aquí en Tareas.`; err.textContent = ''; });
    buscar('');
  }
  f.onsubmit = async ev => {
    ev.preventDefault();
    const fd = Object.fromEntries(new FormData(f)); delete fd.contactoBuscar;
    if (!String(fd.titulo || '').trim()) { err.textContent = 'Escribe qué hay que hacer.'; f.titulo.focus(); return; }
    if (pideContacto && !elegido) { err.textContent = 'Elige el contacto de la tarea.'; f.contactoBuscar.focus(); return; }
    if (!editar && fd.vence && fd.vence < hoy) { err.textContent = 'La fecha no puede ser anterior a hoy.'; return; }
    const b = f.querySelector('[type=submit]'); busy(b, true, 'Guardando…');
    try {
      if (editar) await agoraApi(`workspace/tareas/${encodeURIComponent(previa.id)}`, {method: 'PUT', body: {...fd, tz, titulo: fd.titulo.trim(), ...(previa.version ? {version: previa.version} : {})}});
      else await agoraApi('workspace/tareas', {method: 'POST', body: {...fd, tz, requestId, titulo: fd.titulo.trim(), origen: previa?.origen || 'manual', contactId: elegido?.id || previa?.contactId || null, contacto: elegido?.name || previa?.contacto || '', conversationId: previa?.conversationId || null}});
      closeModal(); await cargarTareas(true); repaint(); toast(editar ? 'Tarea actualizada.' : 'Tarea guardada.');
    } catch (x) { busy(b, false); err.textContent = x.message; }
  };
}
// Todas las llamadas existentes (botón, paleta de comandos, recordatorios) usan ya este formulario.
if (typeof tareaModal === 'function') tareaModal = xpTareaModal;
document.addEventListener?.('click', e => {
  const b = e.target.closest?.('[data-xp-tarea]'); if (!b) return;
  const t = (DATOS.tareas || []).find(x => String(x.id) === b.dataset.xpTarea);
  if (t) xpTareaModal(t); else toast('No encontramos esa tarea. Recarga la página.');
});
/* =====================================================================================
   2.1.19 · Tablas editables y «Agregar manual»
   -------------------------------------------------------------------------------------
   Cada tabla de datos (los «trackers»: facturación, ventas, costos, catálogo, equipo, tareas,
   productos…) tiene una sola lista de columnas que manda en todo:
     · lo que se ve en la tabla (nombre, orden, columnas ocultas y columnas propias),
     · el Excel que se descarga, la plantilla vacía y la carga masiva,
     · el formulario de «Agregar manual».
   Dos fuentes, según el tipo de tabla:
     · Tablas de registros (Contactos, Oportunidades, Productos, Ventas registradas, Tareas): las
       columnas son los campos de Migración de datos (workspace/campos). Agregar manual crea el
       registro de verdad (workspace/migracion/importar, una fila) y la carga masiva es la de Migración.
     · Tablas del reporte (Facturación, Ventas del mes, Costos, Catálogo, Equipo…): las columnas viven en
       workspace/tablas (ver servidor Controllers/Tablas.php). Las filas agregadas a mano y las cargadas
       por Excel se guardan aparte y se muestran en la tabla del mes con la marca «A mano».
   Se engancha en AgoraTabla.mejorar (04h): TablaEd.preparar() transforma la tabla antes de que la
   barra la lea, y TablaEd.* da el editor de columnas, el menú de cada columna y el menú Excel.
   ===================================================================================== */
const TE_COLS = ['inicio', 'ventas', 'facturacion', 'costos', 'catalogo', 'equipo', 'publicidad', 'tendencias', 'calidad', 'productos', 'tareas', 'convenios', 'conConvenio', 'contactos', 'oportunidades'];
const TE_MANUAL = ['ventas', 'facturacion', 'costos', 'catalogo', 'equipo', 'publicidad', 'productos', 'tareas', 'contactos', 'oportunidades'];
const TE_TIPOS = {texto: 'Texto', numero: 'Número', fecha: 'Fecha', correo: 'Correo', telefono: 'Teléfono', lista: 'Lista de opciones', si_no: 'Sí o no'};
const TE_LOTE = 500;
const TE = {cache: {}, cargando: {}, errores: {}};
window.addEventListener?.('agora:account-changing', () => { TE.cache = {}; TE.cargando = {}; TE.errores = {}; });

const teNorm = s => String(s ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '');
const teHash = s => { let a = 5381, b = 52711; for (const ch of String(s)) { const c = ch.codePointAt(0); a = (((a << 5) + a) + c) >>> 0; b = (((b << 5) + b) ^ c) >>> 0; } return (a.toString(36) + b.toString(36)).replace(/[^a-z0-9]/g, '').padEnd(10, '0').slice(0, 10); };
const tePeriodo = mod => {
  const periodo = mod === R?.mod ? periodoVisible() : PERIODO;
  return MODS[mod]?.periodo && /^\d{4}-\d{2}$/.test(periodo || '') ? periodo : '';
};
const teAdmin = () => { try { return esAdmin(); } catch { return false; } };
const tePuedeEscribir = () => { const rol = (typeof AGORA_ME !== 'undefined' && AGORA_ME?.rol) || (typeof ME !== 'undefined' && ME?.rol) || ''; return rol !== 'USUARIO' && rol !== 'CONSULTA'; };
const teTituloTh = th => { if (!th) return ''; const c = th.cloneNode(true); c.querySelectorAll('.te-thm, .sr-only, svg').forEach(x => x.remove()); return (c.textContent || '').replace(/[↑↓]/g, '').replace(/\s+/g, ' ').trim(); };
const teEsAccion = t => !t || /^acciones?$/i.test(t);
/** Módulo de registros de la tabla (o del encabezado), o null si es una tabla del reporte. */
function teRegistro(t, mod = R?.mod) {
  const m = typeof MIG_DE_MOD !== 'undefined' ? MIG_DE_MOD[mod] : null;
  if (!m || m === 'usuarios') return null;
  if (mod === 'ventas') { const raiz = t || document.getElementById('app'); if (!(t ? t.closest('.vg-tabla') : raiz?.querySelector('.vg-tabla'))) return null; }
  return m;
}
/** Formato legible de un valor guardado. */
function teFmt(c, v) {
  if (v == null || v === '') return '';
  if (c?.tipo === 'si_no' || typeof v === 'boolean') return v === true || v === 'true' ? 'Sí' : v === false || v === 'false' ? 'No' : String(v);
  if (c?.tipo === 'numero' && typeof v === 'number') return v.toLocaleString('es-VE', {maximumFractionDigits: 2});
  if (c?.tipo === 'fecha' && /^\d{4}-\d{2}-\d{2}$/.test(v)) { const [y, m, d] = v.split('-'); return `${d}/${m}/${y}`; }
  return String(v);
}
/** [valor, error] de una celda según su tipo (la misma regla de Migración y del servidor). */
function teCelda(c, v) {
  if (typeof migCelda === 'function') return migCelda({tipo: c.tipo, requerido: !!c.requerido, opciones: c.opciones}, v);
  if (v == null || v === '') return [null, c.requerido ? 'Es obligatorio.' : null];
  return [String(v), null];
}

/* ---------- Datos del servidor: columnas, filas manuales y valores, por módulo y mes ---------- */
function teLlave(mod) { return mod + '|' + tePeriodo(mod); }
function teCargar(mod, force) {
  const k = teLlave(mod);
  if (TE.cache[k] && !force) return Promise.resolve(TE.cache[k]);
  if (TE.cargando[k]) return TE.cargando[k];
  const per = tePeriodo(mod);
  TE.cargando[k] = agoraApi(`workspace/tablas?modulo=${encodeURIComponent(mod)}${per ? '&periodo=' + per : ''}`)
    .then(d => { TE.cache[k] = {tablas: d.tablas || {}, filas: d.filas || {}, valores: d.valores || {}, canEdit: !!d.canEdit}; delete TE.errores[k]; return TE.cache[k]; })
    .catch(e => { TE.errores[k] = e.message || 'No se pudo cargar'; TE.cache[k] = {tablas: {}, filas: {}, valores: {}, canEdit: false, error: true}; return TE.cache[k]; })
    .finally(() => { delete TE.cargando[k]; });
  return TE.cargando[k];
}
/** Vuelve a pintar el módulo para que la tabla tome los cambios. */
function teRefrescar() {
  try { if (typeof R !== 'undefined' && String(R.view).startsWith('tc_') && typeof TB !== 'undefined' && TB.api && document.getElementById('region') && !document.querySelector('#app .vg-tabla')) { TB.region(); return; } } catch { /* sigue con el repintado completo */ }
  try { repaint(); } catch { render(); }
}
