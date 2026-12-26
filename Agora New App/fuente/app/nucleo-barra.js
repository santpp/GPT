/* © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt. */
"use strict";
/* Ágora · núcleo · barra: vistas, barra de arriba, cuenta y tema, menú de módulos, historial y notificaciones. Fuente de public_html/assets/agora-app.js: se edita aquí y luego python3 tools/unir-app.py. */

/* =====================================================================================
   Vistas
   ===================================================================================== */
const state = {
  contratos: {q: '', estado: '', p: 0, sk: 'creado_en', sd: -1},
  contactos: {tab: 'clientes', q: '', p: 0, sk: 'ultimo', sd: -1, consulta: '', resultados: null, aviso: '', buscando: false, error: ''},
  nuevo: null,
  detalle: {verPdf: true}, // 2.39.1 · la vista previa se ve abierta
  personas: {q: '', p: 0},
  registro: {q: '', tipo: '', p: 0},
  tareas: {q: '', estado: 'abiertas', resp: '', p: 0, sk: 'vence', sd: 1},
  auditoria: {q: '', modulo: '', actor: '', p: 0},
  usuarios: {q: '', rol: '', p: 0},
};
const INITIAL_VIEW_STATE = JSON.parse(JSON.stringify(state));
const erpPagina = normal => matchMedia('(max-width: 600px)').matches ? Math.min(8, normal) : normal;

/* ---------- Cuenta, tema y clave ---------- */
const ACENTOS = [['vino', 'Vino de marca', '#AD103C'], ['azul', 'Azul profundo', '#282E49'], ['oro', 'Oro', '#C9971F'], ['apple', 'Azul sistema', '#0071E3'], ['grafito', 'Grafito', '#6E6E73']];
function applyTheme() {
  const t = store.get('tema', 'auto'), dark = t === 'dark' || (t === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
  const root = document.documentElement;
  root.dataset.theme = dark ? 'dark' : 'light';
  const acento = store.get('acento', 'vino');
  root.dataset.accent = 'vino'; // 2.12.0: solo los colores de Ágora (el usuario quitó los colores a elegir)
  root.classList.toggle('nav-side', menuModo() === 'side' && !!ME);
  const b = $('#b-theme'); if (b) b.innerHTML = icon(dark ? 'sun' : 'moon');
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', dark ? '#000000' : '#F5F5F7');
  try { aplicarPaleta(); } catch { /* aún no hay sesión */ }
}
matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', applyTheme);
function toggleTheme() { store.set('tema', document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'); applyTheme(); toast(document.documentElement.dataset.theme === 'dark' ? 'Tema oscuro' : 'Tema claro'); }
/* 2.47.0 · Menú «Tú» del colega (pedido del usuario): tarjeta de la persona arriba (foto o iniciales, nombre y correo) y secciones
   Cuenta, Preferencias, Accesos y Soporte; cada fila con icono, texto, valor actual y flecha. Se conservan los data-* de antes y
   «Fijar menú lateral» (decisión 2.41.1) en Preferencias. El atajo del buscador es Ctrl F (sin Ctrl K). */
const TEMA_TX = {auto: 'Automático', light: 'Claro', dark: 'Oscuro'};
IC.lang = '<path d="M4 5h9M8.5 3v2M6 5c.8 3.4 3 6 6 7.5"/><path d="M11 5c-.8 3.6-3.4 6.6-7 8"/><path d="M12.5 21l4-10 4 10M14 17.5h5"/>';
function cuentaOpcionesHtml(agencia) {
  const bloqueada = ESPACIO?.bloqueado === true, puedeBloquear = esSuperAdmin();
  const menu = menuModo();
  const fila = (attrs, ic, rotulo, valor = '', fin = 'chev') => `<button class="cu-f" type="button" ${attrs}><span class="cu-ic" aria-hidden="true">${icon(ic)}</span><span class="cu-tx">${rotulo}</span>${valor ? `<span class="cu-v">${valor}</span>` : ''}${fin === 'chev' ? `<span class="cu-chev" aria-hidden="true">${icon('chevR')}</span>` : fin ? `<kbd>${fin}</kbd>` : ''}</button>`;
  const dato = (ic, rotulo, valor) => `<div class="cu-f is-dato"><span class="cu-ic" aria-hidden="true">${icon(ic)}</span><span class="cu-tx">${rotulo}</span><span class="cu-v">${valor}</span></div>`;
  const enlace = (ruta, ic, texto) => `<a class="cu-f" href="${href(ruta)}"><span class="cu-ic" aria-hidden="true">${icon(ic)}</span><span class="cu-tx">${texto}</span><span class="cu-chev" aria-hidden="true">${icon('chevR')}</span></a>`;
  const grupo = (t, filas) => filas.trim() ? `<section class="cu-s" aria-label="${t}"><h2 class="cu-t">${t}</h2><div class="cu-g">${filas}</div></section>` : '';
  const tema = store.get('tema', 'auto');
  const temaOps = ['auto', 'light', 'dark'].map(v => `<button type="button" class="cu-op ${tema === v ? 'is-on' : ''}" data-tema="${v}" role="radio" aria-checked="${tema === v}">${icon(v === 'auto' ? 'auto' : v === 'light' ? 'sun' : 'moon')}<span>${TEMA_TX[v]}</span></button>`).join('');
  return `<div class="cu" aria-label="Opciones de tu cuenta">
    ${grupo('Cuenta', `
      ${fila('data-pf-details aria-expanded="false" aria-controls="pf-datos"', 'user', 'Editar datos personales')}
      <div id="pf-datos" hidden>${profileEditForm()}</div>
      ${esSuperAdmin() ? dato('lock', 'Contraseña y seguridad<small>La clave de dueño se cambia desde la terminal del servidor.</small>', '') : fila('data-clave', 'lock', 'Contraseña y seguridad')}
      ${ME ? fila('data-push', 'bell', 'Avisos en este equipo') : ''}
      ${ME && window.PublicKeyCredential ? fila('data-biometria', 'finger', 'Acceso biométrico') : ''}`)}
    ${grupo('Preferencias', `
      ${fila('data-cu-tema aria-expanded="false" aria-controls="cu-tema"', tema === 'dark' ? 'moon' : tema === 'light' ? 'sun' : 'auto', 'Tema', `<span data-cu-tema-v>${TEMA_TX[tema] || TEMA_TX.auto}</span>`)}
      <div class="cu-temas" id="cu-tema" role="radiogroup" aria-label="Tema" hidden>${temaOps}</div>
      <label class="cu-f ap-fijar"><span class="cu-ic" aria-hidden="true">${icon('sidebar')}</span><span class="cu-tx ap-fijar-t">Fijar menú lateral<small>${menu === 'side' ? 'Los módulos quedan a la izquierda.' : 'Los módulos se abren desde el botón Inicio.'}</small></span><span class="pz-sw"><input type="checkbox" role="switch" data-menu-lateral ${menu === 'side' ? 'checked' : ''}><i aria-hidden="true"></i></span></label>
      ${dato('lang', 'Idioma', 'Español')}
      ${!instalada() ? fila('data-instalar', 'download', 'Instalar Ágora en este equipo') : ''}`)}
    ${grupo('Accesos', `
      ${fila('data-buscar', 'search', 'Buscar o ir a…', '', `${MODK} F`)}
      ${enlace(homePath(), 'home', 'Ir al inicio')}
      ${esSuperAdmin() && !AGENCY_CONTEXT ? fila('data-agency-back', 'briefcase', 'Volver a Agencia') : ''}
      ${agencia ? enlace('/agencia/funciones', 'briefcase', 'Funciones de Agencia') : ''}
      ${!agencia && moduleAllowed('contactos') ? enlace(MODS.contactos.path, 'users', 'Contactos') : ''}
      ${!agencia && moduleAllowed('conexiones') ? enlace(MODS.conexiones.path, 'gear', 'Ajustes') : ''}`)}
    ${grupo('Soporte', `
      ${ME ? fila('data-ayuda', 'help', 'Atenea, ayuda y manual') : ''}
      ${fila('data-keys', 'keyboard', 'Atajos del teclado', '', '?')}
      ${ME ? fila('data-reportar', 'warn', 'Reportar un problema') : ''}`)}
    ${ESPACIO ? `<section class="cu-s" aria-label="Estado del espacio"><h2 class="cu-t">Estado del espacio</h2><div class="cu-g cu-est">
      <div class="cu-f is-dato"><span class="cu-ic" aria-hidden="true">${icon(bloqueada ? 'lock' : 'shield')}</span><span class="cu-tx">${bloqueada ? 'Bloqueado' : 'Activo'}<small>${bloqueada ? 'El equipo ve la pantalla de mantenimiento. Quien administra sigue entrando.' : 'El equipo entra con normalidad.'}</small></span><span class="lt ${bloqueada ? 'lt-bad' : 'lt-ok'}"><i aria-hidden="true"></i></span></div>
      ${puedeBloquear ? fila('data-bloqueo', bloqueada ? 'unlock' : 'lock', bloqueada ? 'Reabrir el espacio' : 'Bloquear el espacio', '', '') : '<p class="cu-nota">Solo quien administra lo cambia.</p>'}
    </div></section>` : ''}
    <div class="cu-g cu-salir">${fila('data-logout', 'logout', 'Cerrar sesión', '', '')}</div>
  </div>`;
}
function cuentaOpcionesMounted(el) {
  const bloqueada = ESPACIO?.bloqueado === true;
  aparienciaMounted(el);
  const tg = el.querySelector('[data-cu-tema]'), panel = el.querySelector('#cu-tema');
  tg?.addEventListener('click', () => { const abrir = panel.hidden; panel.hidden = !abrir; tg.setAttribute('aria-expanded', String(abrir)); tg.classList.toggle('is-open', abrir); });
  el.querySelectorAll('[data-tema]').forEach(b => b.addEventListener('click', () => {
    const v = el.querySelector('[data-cu-tema-v]'); if (v) v.textContent = TEMA_TX[b.dataset.tema];
    const ic = tg?.querySelector('.cu-ic'); if (ic) ic.innerHTML = icon(b.dataset.tema === 'dark' ? 'moon' : b.dataset.tema === 'light' ? 'sun' : 'auto');
  }));
  el.querySelector('[data-agency-back]')?.addEventListener('click', volverAgencia);
  el.querySelector('[data-buscar]')?.addEventListener('click', () => { closePop(); openCmd(); });
  el.querySelector('[data-ayuda]')?.addEventListener('click', () => { closePop(); ayudaPop(); });
  el.querySelector('[data-reportar]')?.addEventListener('click', () => { closePop(); reportarProblema(); });
  el.querySelector('[data-instalar]')?.addEventListener('click', () => { closePop(); instalar(); }); // 2.32.0
  el.querySelector('[data-biometria]')?.addEventListener('click', () => { closePop(); bioVentana(); }); // 2.32.0
  el.querySelector('[data-push]')?.addEventListener('click', () => { closePop(); pushVentana(); }); // 2.34.0
  const editar = el.querySelector('[data-pf-details]'), datos = el.querySelector('#pf-datos');
  editar.addEventListener('click', () => {
    datos.hidden = !datos.hidden;
    editar.setAttribute('aria-expanded', String(!datos.hidden));
  });
  const bl = el.querySelector('[data-bloqueo]');
  if (bl) bl.onclick = async e => {
    const b = e.currentTarget; busy(b, true, 'Guardando…');
    try {
      await agoraApi('admin/maintenance', {method: 'POST', body: {on: !bloqueada}});
      ESPACIO = {...(ESPACIO || {}), bloqueado: !bloqueada};
      repaint(); toast(bloqueada ? 'El espacio quedó abierto.' : 'El espacio quedó bloqueado.');
    } catch (x) { busy(b, false); toast(x.message); }
  };
}
function aparienciaHtml() {
  const tema = store.get('tema', 'auto'), menu = menuModo(), acento = store.get('acento', 'vino');
  const vista = (v, rotulo, ico) => `<button type="button" class="ap-theme ${tema === v ? 'is-on' : ''}" data-tema="${v}" role="radio" aria-checked="${tema === v}"><span class="ap-prev ap-prev-${v}" aria-hidden="true"><i></i><b></b></span><span class="ap-l">${icon(ico)}${rotulo}</span></button>`;
  return `<section class="ap" aria-label="Apariencia"><h4>Apariencia</h4>
    <div class="ap-themes" role="radiogroup" aria-label="Tema">${vista('auto', 'Automático', 'auto')}${vista('light', 'Claro', 'sun')}${vista('dark', 'Oscuro', 'moon')}</div>
    <label class="ap-fijar"><span class="ap-fijar-t">${icon('sidebar')}<span>Fijar menú lateral<small>${menu === 'side' ? 'Los módulos quedan a la izquierda.' : 'Los módulos se abren desde el botón Inicio.'}</small></span></span><span class="pz-sw"><input type="checkbox" role="switch" data-menu-lateral ${menu === 'side' ? 'checked' : ''}><i aria-hidden="true"></i></span></label>
</section>`;
}
function aparienciaMounted(el) {
  /* 2.41.1 · «Fijar menú lateral» vive aquí, en el menú de Usuario (pedido del usuario). Sin fijar: menú desplegable (por defecto). */
  el.querySelectorAll('[data-menu-lateral]').forEach(c => c.onchange = () => {
    store.set('menuModo', c.checked ? 'side' : 'top'); applyTheme(); topbar(); try { sideNav(); } catch {}
    const sm = c.closest('.ap-fijar')?.querySelector('small'); if (sm) sm.textContent = c.checked ? 'Los módulos quedan a la izquierda.' : 'Los módulos se abren desde el botón Inicio.';
  });
  el.querySelectorAll('[data-tema]').forEach(b => b.onclick = () => {
    store.set('tema', b.dataset.tema); applyTheme();
    el.querySelectorAll('[data-tema]').forEach(x => { const on = x === b; x.classList.toggle('is-on', on); x.setAttribute('aria-checked', String(on)); });
  });
  el.querySelectorAll('[data-acento]').forEach(b => b.onclick = () => {
    store.set('acento', b.dataset.acento); applyTheme();
    el.querySelectorAll('[data-acento]').forEach(x => { const on = x === b; x.classList.toggle('is-on', on); x.setAttribute('aria-checked', String(on)); });
  });
}
function claveModal() {
  const s = openModal(modalHead('Cambiar mi clave', 'Al cambiarla se cierran tus otras sesiones.') + `<form class="form" novalidate><label class="fld">Clave actual<input name="a" type="password" autocomplete="current-password" autofocus></label><label class="fld">Clave nueva (mínimo 12 caracteres)<input name="b" type="password" autocomplete="new-password"></label><label class="fld">Repite la clave nueva<input name="c" type="password" autocomplete="new-password"></label><p class="fld-err" role="alert"></p><div class="form-ft"><button class="btn" type="button" data-close>Cancelar</button><button class="btn btn-cta" type="submit">Cambiar clave</button></div></form>`);
  const f = s.querySelector('form');
  f.onsubmit = async e => {
    e.preventDefault(); const err = f.querySelector('.fld-err');
    if (f.b.value.length < 12) { err.textContent = 'La clave nueva debe tener al menos 12 caracteres.'; return; }
    if (f.b.value !== f.c.value) { err.textContent = 'Las claves nuevas no coinciden.'; return; }
    const b = f.querySelector('[type=submit]'); busy(b, true, 'Cambiando…');
    try { await api('clave', {method: 'POST', body: {clave_actual: f.a.value, clave_nueva: f.b.value}}); closeModal(); ME=null; AGORA_ME=null; go('/entrar'); toast('Clave cambiada. Inicia sesión de nuevo.'); } catch (x) { busy(b, false); err.textContent = x.message; }
  };
}
function keysModal() {
  const mods = ALL().slice(0, 10);
  openModal(modalHead('Atajos de teclado', 'Funcionan cuando no estás escribiendo en un campo.') + `<div class="keys"><div><h3>Ir a</h3><dl>${mods.map((id, i) => `<dt><kbd>${(i + 1) % 10}</kbd></dt><dd>${esc(MODS[id].name)}</dd>`).join('')}</dl></div>
    <div><h3>Acciones</h3><dl><dt><kbd>${MODK} F</kbd></dt><dd>Buscar módulos y acciones (otra vez: buscar en la página)</dd><dt><kbd>J</kbd></dt><dd>Preguntarle a Atenea</dd>${can('editar') ? '<dt><kbd>N</kbd></dt><dd>Nuevo convenio</dd>' : ''}<dt><kbd>/</kbd></dt><dd>Buscar en la vista</dd><dt><kbd>D</kbd></dt><dd>Tema claro u oscuro</dd><dt><kbd>Esc</kbd></dt><dd>Cerrar</dd><dt><kbd>?</kbd></dt><dd>Esta ayuda</dd></dl></div></div>`);
}

/* =====================================================================================
   La barra de arriba
   ===================================================================================== */
const LOGO_ESPACIO = () => ESPACIO?.logo
  ? `<img class="esp-logo" src="${esc(ESPACIO.logo)}" alt="${esc(ESPACIO.nombre || 'Logo del cliente')}">`
  : '';

/** La ubicación: texto plano (grupo / módulo) con su contador. 2.45.0 · Como la del colega: ya no abre el menú, eso lo hace el botón Inicio. */
function crumb() {
  /* En las pantallas de inicio (Inicio de la subcuenta y Subcuentas de la agencia) no se repite «/ Inicio»: ya lo dice el botón. */
  if (R.mod === 'centro' || R.view === 'agencia') return '';
  const m = R.grupo && GRUPOS[R.grupo] ? {...GRUPOS[R.grupo], n: null} : MODS[R.mod];
  const agNombres = {perfil: 'Tú', agencyAccount: 'Subcuenta', agencyControl: AG_GOB_NOMBRE, agencyFunctions: 'Funciones de Agencia', agencia: 'Subcuentas', agencyTeam: 'Gestión de usuarios', agencyActivity: 'Registro de actividad',
    agencyConsumos: 'Consumos', agencyConsolidado: 'Consolidado', agencyAccesos: 'Accesos con código', agencyErrores: 'Errores y reportes', agencyTexts: 'Textos del panel', agencyStudio: 'Estudio IA'};
  if (!m) { const t = agNombres[R.view]; if (!t) return ''; const sup = R.view !== 'agencia' && R.view !== 'perfil' ? `<a class="crumb crumb-g" href="${href('/agencia')}">Agencia</a><span class="crumb-sep" aria-hidden="true">/</span>` : '';
    return `${sup}<span class="crumb crumb-here" aria-current="location"><span>${esc(t)}</span></span>`; }
  const n = moduleAllowed(R.mod) && m.n ? m.n() : null;
  const g = !R.grupo && m.g && GRUPOS[m.g] && !m.fijo && norm(GRUPOS[m.g].name) !== norm(m.name) ? `<a class="crumb crumb-g" href="${href('/modulos/' + GRUPOS[m.g].slug)}">${esc(GRUPOS[m.g].name)}</a><span class="crumb-sep" aria-hidden="true">/</span>` : '';
  return `${g}<span class="crumb crumb-here" aria-current="location"><span>${esc(m.name)}</span>${n ? `<b class="nav-b" aria-label="${int(n)} pendientes">${int(n)}</b>` : ''}</span>`;
}

/** Los meses: el anterior, el de ahora y el que viene, con su estado. */
function periodBar() {
  if (!MODS[R.mod]?.periodo) return '';
  const periodo = periodoVisible(), registradas = esPeriodoVentasRegistradas();
  const meses = [mesSuma(periodo, -1), periodo, mesSuma(periodo, 1)];
  const anio = periodo.slice(0, 4), primerAnio = Number(VENTAS_DESDE.slice(0, 4));
  const ultimoAnio = Number(mesActualYM().slice(0, 4)) + 1;
  const anios = registradas ? Array.from({length: Math.max(0, ultimoAnio - primerAnio + 1)}, (_, i) => String(ultimoAnio - i)) : [];
  if (registradas && !anios.includes(anio)) anios.unshift(anio);
  const punto = ym => mesEstado(ym) === 'curso' ? '<i class="pt pt-curso" aria-hidden="true"></i>' : mesEstado(ym) === 'proximo' ? '<i class="pt pt-prox" aria-hidden="true"></i>' : '';
  const desactivado = ym => registradas && !mesVentaValido(ym) ? ' disabled' : '';
  return `<nav class="per" aria-label="Periodo">
    ${registradas
      ? `<select class="per-year" data-ventas-anio aria-label="Año de ventas">${anios.map(y => `<option value="${y}"${y === anio ? ' selected' : ''}>${y}</option>`).join('')}</select>`
      : `<button class="per-b" type="button" data-mes="${mesSuma(periodo, -12)}" title="Un año atrás" aria-label="Un año atrás">${icon('chevL')}</button>`}
    ${meses.map(ym => `<button class="per-b ${ym === periodo ? 'is-on' : ''}" type="button" data-mes="${ym}" aria-current="${ym === periodo}" aria-label="${mesNombre(ym)}"${desactivado(ym)}>${mesCorto(ym)}${registradas && ym === periodo ? ' ' + ym.slice(0, 4) : ''}${punto(ym)}</button>`).join('')}
    <button class="per-b" type="button" data-mes="${mesActualYM()}" title="Volver al mes en curso" aria-label="Mes en curso">${icon('home')}</button>
  </nav>`;
}

/** Los accesos fijos de la derecha, como en el ecosistema. */
/* El retrato de Atenea. Va embebido para que el archivo de pruebas de una sola pieza
   lo lleve consigo; en el paquete también está suelto en assets/athena.webp. */
const ATHENA_IMG = 'data:image/webp;base64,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';
const athenaAvatar = (cls = '') => `<img class="ath-av ${cls}" src="${ATHENA_IMG}" alt="" width="28" height="28">`;

/* 2.47.0 · Íconos del colega en la barra: Mensajes del equipo (con su contador) cuando la subcuenta tiene Comunicación interna.
   2.48.0: también el Buzón de comunicados. */
/* 2.50.3 · Del colega (2.49.0–2.52.4). Tasa del día en el cintillo (pedido del usuario, como la referencia SAE Plus). Por defecto el dólar oficial del BCV;
   la persona puede cambiar a USDT Binance o a euro BCV y la elección queda guardada en este navegador.
   Los datos salen de las tasas que ya trae el servidor (workspace/fiscal/tasas: BCV vía ve.dolarapi.com con la página del BCV de respaldo,
   USDT de Binance P2P). Sin conexión se muestra el último dato guardado, con su fecha. Sin subcuenta abierta no se muestra. */
const TASA = {datos: null, t: 0, cargando: false, error: '', guardada: 0};
const TASA_F = {
  BCV: {corto: 'BCV', nombre: 'Dólar BCV', simb: '$', origen: 'Banco Central de Venezuela'},
  BCV_EUR: {corto: 'Euro BCV', nombre: 'Euro BCV', simb: '€', origen: 'Banco Central de Venezuela'},
  USDT: {corto: 'Binance', nombre: 'USDT Binance', simb: '$', origen: 'Binance P2P (USDT/VES)'}};
function tasaFuente() { try { const f = localStorage.getItem('agora.tasa.fuente'); return TASA_F[f] ? f : 'BCV'; } catch { return 'BCV'; } }
const tasaDe = f => (TASA.datos?.fuentes || []).find(x => x.fuente === f)?.vigente || null;
const tasaNum = n => Number(n).toLocaleString('es-VE', {minimumFractionDigits: 2, maximumFractionDigits: 2});
const tasaFecha = f => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(f || ''); return m ? `${m[3]}/${m[2]}/${m[1]}` : ''; };
function tasaCargar(forzar = false) {
  const clave = String(ESPACIO?.id ?? ESPACIO?.nombre ?? '');
  if (clave !== TASA.clave) { TASA.clave = clave; TASA.t = 0; if (TASA.error) TASA.datos = null; }
  if (TASA.cargando || (!forzar && TASA.t && Date.now() - TASA.t < (TASA.datos && !TASA.guardada ? 30 * 60e3 : 15e3))) return;
  TASA.cargando = true;
  agoraApi('workspace/fiscal/tasas').then(d => {
    TASA.datos = d; TASA.error = ''; TASA.guardada = 0;
    try { localStorage.setItem('agora.tasa.ultima', JSON.stringify({fuentes: d.fuentes || [], t: Date.now()})); } catch { /* modo privado */ }
  }).catch(e => {
    TASA.error = String(e?.message || 'sin conexión');
    if (e?.status) { TASA.datos = null; return; } /* sin subcuenta abierta o sin permiso: no se muestra */
    if (!TASA.datos) { try { const u = JSON.parse(localStorage.getItem('agora.tasa.ultima') || 'null'); if (u?.fuentes) { TASA.datos = {fuentes: u.fuentes}; TASA.guardada = u.t || 0; } } catch { /* nada guardado */ } }
  }).finally(() => { TASA.t = Date.now(); TASA.cargando = false; tasaPintar(); });
}
function tasaBoton() {
  if (!TASA.datos) return '';
  const f = tasaFuente(), F = TASA_F[f], v = tasaDe(f);
  const valor = v ? `1 ${F.simb} = ${tasaNum(v.tasa)} Bs` : 'Sin tasa de hoy';
  /* 2.49.1 · Jerarquía: arriba, pequeño, qué tasa es y de qué día; abajo, grande, la cifra en bolívares. */
  return `<button type="button" class="tb-tasa-b${TASA.guardada ? ' is-vieja' : ''}" data-tasa-abrir aria-haspopup="dialog" aria-expanded="false" title="Tasa del día: ${esc(F.nombre)}${v ? ` del ${tasaFecha(v.fecha)}` : ''}. Toca para cambiar de tasa." aria-label="Tasa del día, ${esc(F.nombre)}: ${esc(valor)}. Cambiar de tasa">
    <span class="tb-tasa-k">${esc(F.nombre)}</span><span class="tb-tasa-v">${v ? `${tasaNum(v.tasa)} <small>Bs</small>` : 'Sin tasa de hoy'}</span>${icon('chev')}</button>`; /* 2.50.0 · del mismo alto que el resto de la barra */
}
function tasaChip() { if (esSuperAdmin() && AGENCY_CONTEXT) return '<div class="tb-tasa" id="tb-tasa" hidden></div>'; /* en la Agencia no hay subcuenta abierta */
  setTimeout(() => tasaCargar(), 0); return `<div class="tb-tasa" id="tb-tasa"${TASA.datos ? '' : ' hidden'}>${tasaBoton()}</div>`; }
function tasaPintar() { const c = document.getElementById('tb-tasa'); if (!c) return; c.innerHTML = tasaBoton(); c.hidden = !TASA.datos; const p = document.getElementById('tasa-pop'); if (p) tasaPop(); }
function tasaCerrar(volver = true) { const p = document.getElementById('tasa-pop'); if (!p) return; p.remove(); const b = document.querySelector('[data-tasa-abrir]'); if (b) { b.setAttribute('aria-expanded', 'false'); if (volver) b.focus(); } }
/* 2.52.4 · Pedido del usuario: al tocar la tasa, debajo sale una calculadora para pasar de dólares (o euros, si eligió Euro BCV)
   a bolívares con la tasa marcada. Funciona en los dos sentidos: escribe en cualquiera de los dos campos y el otro se calcula.
   El monto se recuerda mientras la ventana está abierta, aunque cambie de tasa. */
const tasaLeer = t => { let x = String(t || '').replace(/[^\d.,-]/g, ''); x = montoTexto2(x); const n = parseFloat(x); return Number.isFinite(n) ? n : null; };
function tasaCalc() {
  const f = tasaFuente(), F = TASA_F[f], v = tasaDe(f);
  if (!v || !(+v.tasa > 0)) return `<div class="tasa-calc"><p class="tasa-t">Calculadora</p><p class="tasa-c-nota">Sin tasa de hoy para ${esc(F.nombre)}: elige otra para calcular.</p></div>`;
  const c = TASA.calc ??= {lado: 'm', monto: 1}, t = +v.tasa;
  const m = c.lado === 'm' ? c.monto : (c.monto == null ? null : c.monto / t), bs = c.lado === 'b' ? c.monto : (c.monto == null ? null : c.monto * t);
  const val = n => n == null ? '' : tasaNum(n), mon = F.simb === '€' ? 'Euros' : 'Dólares';
  return `<div class="tasa-calc" data-tasa-calc><p class="tasa-t">Calculadora</p>
    <div class="tasa-c-g">
      <label class="tasa-c-f"><span>${mon} (${F.simb})</span><input id="tasa-c-m" type="text" inputmode="decimal" autocomplete="off" data-tasa-c="m" value="${val(m)}" placeholder="0,00"></label>
      <span class="tasa-c-eq" aria-hidden="true">=</span>
      <label class="tasa-c-f"><span>Bolívares (Bs)</span><input id="tasa-c-b" type="text" inputmode="decimal" autocomplete="off" data-tasa-c="b" value="${val(bs)}" placeholder="0,00"></label>
    </div>
    <p class="tasa-c-nota" aria-live="polite">Con ${esc(F.nombre)}: 1 ${F.simb} = ${tasaNum(t)} Bs</p></div>`;
}
document.addEventListener('input', e => {
  const i = e.target.closest?.('#tasa-pop [data-tasa-c]'); if (!i) return;
  const v = tasaDe(tasaFuente()); if (!v || !(+v.tasa > 0)) return;
  const n = tasaLeer(i.value); TASA.calc = {lado: i.dataset.tasaC, monto: n};
  const otro = document.querySelector(`#tasa-pop [data-tasa-c="${i.dataset.tasaC === 'm' ? 'b' : 'm'}"]`);
  if (otro) otro.value = n == null ? '' : tasaNum(i.dataset.tasaC === 'm' ? n * v.tasa : n / v.tasa);
});
document.addEventListener('focusout', e => { const i = e.target.closest?.('#tasa-pop [data-tasa-c]'); if (i) { const n = tasaLeer(i.value); if (n != null) i.value = tasaNum(n); } });
function tasaPop() {
  const b = document.querySelector('[data-tasa-abrir]'); if (!b) return;
  let p = document.getElementById('tasa-pop');
  if (!p) { p = document.createElement('div'); p.id = 'tasa-pop'; p.className = 'tasa-pop'; p.setAttribute('role', 'dialog'); p.setAttribute('aria-label', 'Tasa del día'); document.body.appendChild(p); }
  const act = tasaFuente();
  const fila = f => { const F = TASA_F[f], v = tasaDe(f);
    return `<button type="button" role="radio" class="tasa-op" data-tasa-f="${f}" aria-checked="${f === act}"><span class="tasa-op-n">${esc(F.nombre)}<small>${esc(F.origen)}</small></span><span class="tasa-op-v">${v ? `${tasaNum(v.tasa)} Bs<small>al ${tasaFecha(v.fecha)}${v.origen === 'a mano' ? ' · escrita a mano' : ''}</small>` : '<small>Sin dato reciente</small>'}</span></button>`; };
  const aviso = TASA.guardada ? `<p class="tasa-aviso">Sin conexión con el servidor. Se muestra el último dato guardado el ${new Date(TASA.guardada).toLocaleString('es-VE', {day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit'})}.</p>` : '';
  p.innerHTML = `<p class="tasa-t">Tasa del día</p><div role="radiogroup" aria-label="Elige qué tasa ver">${['BCV', 'BCV_EUR', 'USDT'].map(fila).join('')}</div>${aviso}${tasaCalc()}
    <p class="tasa-pie">El servidor la actualiza solo cada día. Si una tasa no llega, quien tenga permiso puede escribirla en <a href="${href(MODS.tasasBcv?.path || '/tasas')}">Tasas del día</a>.</p>`;
  const r = b.getBoundingClientRect(), w = Math.min(340, innerWidth - 16);
  p.style.width = w + 'px'; p.style.top = Math.round(r.bottom + 8) + 'px';
  p.style.left = Math.round(Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2))) + 'px';
  b.setAttribute('aria-expanded', 'true');
}
document.addEventListener('click', e => {
  const ab = e.target.closest('[data-tasa-abrir]');
  if (ab) { if (document.getElementById('tasa-pop')) tasaCerrar(false); else { TASA.calc = null; tasaPop(); document.querySelector('#tasa-pop .tasa-op[aria-checked="true"]')?.focus(); tasaCargar(); } return; }
  const op = e.target.closest('#tasa-pop [data-tasa-f]');
  if (op) { try { localStorage.setItem('agora.tasa.fuente', op.dataset.tasaF); } catch { /* modo privado */ } tasaPintar(); document.querySelector(`#tasa-pop [data-tasa-f="${op.dataset.tasaF}"]`)?.focus(); return; } /* 2.52.4 · queda abierta para usar la calculadora */
  if (document.getElementById('tasa-pop') && !e.target.closest('#tasa-pop')) tasaCerrar(false);
});
document.addEventListener('keydown', e => {
  const p = document.getElementById('tasa-pop'); if (!p) return;
  if (e.key === 'Escape') { e.preventDefault(); tasaCerrar(); return; }
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { const ops = [...p.querySelectorAll('.tasa-op')], i = ops.indexOf(document.activeElement); if (i < 0) return; e.preventDefault(); ops[(i + (e.key === 'ArrowDown' ? 1 : ops.length - 1)) % ops.length].focus(); }
});
addEventListener('resize', () => { if (document.activeElement?.closest?.('#tasa-pop')) return; tasaCerrar(false); }); /* 2.52.4 · en teléfono el teclado de la calculadora cambia el alto: no cerrar */
function internoBotones() {
  if (!ME || esSuperAdmin() && !ESPACIO) return '';
  const n = CHAT_SIN_LEER, b = BUZON_SIN_LEER;
  return (moduleAllowed('comunicacion') ? `<a class="tb-ic tb-int" id="b-msj" href="${href('/comunicacion')}" ${R?.view === 'comunicacion' ? 'aria-current="page"' : ''} title="Mensajes del equipo" aria-label="Mensajes del equipo${n ? `, ${n} sin leer` : ''}">${icon('msj')}<span class="notif-n" ${n ? '' : 'hidden'}>${n > 99 ? '99+' : n || ''}</span></a>` : '')
    // 2.48.0 · Buzón de comunicados con su contador (comunicados sin leer, de la campana). 2.49.1: megáfono, para no confundirlo con los mensajes.
    + (moduleAllowed('buzon') ? `<a class="tb-ic tb-int" id="b-buzon" href="${href('/buzon')}" ${R?.view === 'buzon' ? 'aria-current="page"' : ''} title="Buzón de comunicados" aria-label="Buzón de comunicados${b ? `, ${b} sin leer` : ''}">${icon('megafono')}<span class="notif-n" data-buzon-n ${b ? '' : 'hidden'}>${b > 99 ? '99+' : b || ''}</span></a>` : '');
}
/* 2.48.0 · El grupo «Comunicación interna» deja de ser «Próximamente» en cuanto la subcuenta tiene uno de sus módulos. */
const internoActivo = () => ['comunicacion', 'buzon', 'agenda', 'aprobaciones'].some(k => MODS[k] && moduleAllowed(k));
function rightCluster() {
  /* 2.45.0 · El tema (claro u oscuro) vive solo en el menú de Usuario → Apariencia; «Inicio» ya es el botón de la izquierda. */
  const bloqueada = ESPACIO?.bloqueado === true;
  return `
    ${ME || AGORA_ME ? `<button class="tb-search" id="b-search" type="button" title="Buscar un módulo o una acción (${MODK} F)" aria-label="Buscar">${icon('search')}<span>Buscar</span><kbd>${MODK} F</kbd></button>` : ''}
    ${internoBotones()}
    <button class="tb-ic" id="b-hist" type="button" aria-haspopup="true" aria-expanded="false" title="Historial de lo que has visto">${icon('history')}</button>
    <span class="tb-notif-slot" id="tb-notif-right">${ME ? `<button class="tb-ic tb-notif" id="b-notif" type="button" aria-haspopup="true" aria-expanded="false" aria-controls="notif-panel" title="Notificaciones" aria-label="${notifEtiqueta()}"><span class="tb-notif-ic" aria-hidden="true">${icon('bell')}<span class="notif-n" ${NOTIF.n ? '' : 'hidden'}>${NOTIF.n > 99 ? '99+' : NOTIF.n}</span></span><span class="tb-notif-new" ${NOTIF.n ? '' : 'hidden'}>Notificación nueva</span></button>` : ''}</span>
    <button class="tb-ath" id="b-ath" type="button" aria-expanded="false" aria-controls="athena-options" title="Atenea y ayuda" aria-label="Atenea y ayuda"><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M9.6 9.4a2.5 2.5 0 1 1 3.7 2.2c-.9.5-1.3 1-1.3 2"/><path d="M12 16.8h.01"/></svg><span>Ayuda</span></button>
    ${ME ? `<a class="tb-you${bloqueada ? ' is-off' : ''}" id="b-acct" href="${href('/perfil')}"${R.view === 'perfil' ? ' aria-current="page"' : ''} title="Tu perfil y opciones">Tú</a>` : ''}`;
}

const cabeceraMovil = matchMedia('(max-width: 760px)');
function notifUbicar() {
  const campana = $('#b-notif');
  const destino = $(cabeceraMovil.matches ? '#tb-notif-left' : '#tb-notif-right');
  if (campana && destino && campana.parentElement !== destino) destino.append(campana);
}
cabeceraMovil.addEventListener('change', () => { closePop(); notifUbicar(); });

const quienSoy = () => ME ? ME.nombre : (AGORA_ME?.user?.email || '');

function topbar() {
  try { aplicarNombres(); } catch { /* aún no hay módulos */ }
  /* 2.45.0 · Botón Inicio (menú del colega, como el de Windows 11) y la ubicación en texto plano. */
  $('#tb').innerHTML = `<span class="tb-notif-slot" id="tb-notif-left"></span>
    <a class="brand" href="${href(homePath())}" title="Ir al inicio" aria-label="Ágora Digital App, ir al inicio">${LOGO}<small>Digital App</small></a>
    ${ME || AGORA_ME ? `<button class="tb-start" id="b-start" type="button" aria-haspopup="dialog" aria-expanded="${!!window.AgoraMenuInicio?.abiertoDesde('#b-start')}" aria-controls="mi-panel" title="Abrir el menú Inicio">${icon('home')}<span>Inicio</span></button>` : ''}
    ${(() => { const c = crumb(); return c ? `<span class="crumb-sep" aria-hidden="true">/</span>${c}` : ''; })()}
    ${''/* 2.1.11: la barra superior solo lleva la marca Ágora; el logo del cliente vive en su Inicio. */}
    <div class="tb-mid">${ME ? tasaChip() : ''}${periodBar()}</div>
    <div class="tb-r">${rightCluster()}</div>`;
  notifUbicar();
  // La barra móvil muestra los accesos habilitados y conserva el menú de módulos en «Más».
  const cur = k => R?.mod === k ? ' aria-current="page"' : '';
  const nombreTab = {bandeja: 'Conversaciones', ventas: 'Ventas'};
  const agency = esSuperAdmin() && (AGENCY_CONTEXT || path().startsWith('/agencia'));
  const more = `<button type="button" data-open-modules aria-haspopup="dialog" aria-expanded="${!!window.AgoraMenuInicio?.abiertoDesde('[data-open-modules]')}" aria-controls="mi-panel">${icon('menu')}<span class="tab-label">${agency ? 'Menú' : 'Más'}</span></button>`;
  const tu = `<a data-nav-profile aria-label="Tú" href="${href('/perfil')}"${R.view === 'perfil' ? ' aria-current="page"' : ''}>${personalAvatar()}<span class="tab-label">Tú</span></a>`;
  const modTab = k => { let n = 0; try { n = +(MODS[k].n?.() || 0); } catch {}
    return `<a href="${href(MODS[k].path)}"${cur(k)} class="tab-mod">${icon(MODS[k].icon)}<span class="tab-label">${nombreTab[k]}</span>${n ? `<b class="tab-n" aria-label="${n} ${k === 'bandeja' ? 'mensajes sin leer' : 'pendientes'}">${n > 99 ? '99+' : n}</b>` : ''}</a>`; };
  /* 2.48.0 · Orden del usuario en la subcuenta: Conversaciones y Ventas a la izquierda, Inicio en el centro, Tú y Más a la derecha.
     Si falta un módulo por permisos, su hueco queda vacío para que Inicio siga en el centro. */
  const tabs = agency ? [
    `<a href="${href('/agencia')}"${['agencia', 'agencyAccount', 'agencyFunctions'].includes(R.view) ? ' aria-current="page"' : ''}>${icon('users')}<span class="tab-label">Subcuentas</span></a>`,
    `<a href="${href('/agencia/actividad')}"${R.view === 'agencyActivity' ? ' aria-current="page"' : ''}>${icon('shield')}<span class="tab-label">Actividad</span></a>`,
    more, tu,
  ] : [...['bandeja', 'ventas'].map(k => MODS[k] && moduleAllowed(k) ? modTab(k) : '<span class="tab-hueco" aria-hidden="true"></span>'),
    `<a href="${href(homePath())}"${cur(homeMod())} class="tab-inicio">${icon('home')}<span class="tab-label">Inicio</span></a>`, tu, more];
  const tabbar = $('#tabbar');
  tabbar.style.setProperty('--tabs', tabs.length);
  tabbar.innerHTML = tabs.join('');
  const activeTab = [...tabbar.children].findIndex(tab => tab.getAttribute('aria-current') === 'page');
  tabbar.toggleAttribute('data-has-active', activeTab >= 0);
  if (activeTab >= 0) tabbar.style.setProperty('--tab-active', activeTab);
  $('#navigation-context')?.remove();
  sideNav();
  const abiertas = [
    ME ? (ROLES_SISTEMA?.[ME.rol]?.l || ROLES[ME.rol]?.l || 'Tu cuenta') : '',
  ].filter(Boolean);
  $('#foot').textContent = abiertas.join('   ·   ') || 'Sin sesión';
}

/* ---------- Barra lateral opcional (Cuenta → Apariencia → Menú de módulos) ---------- */
/* Barra lateral de la subcuenta: Inicio fijo arriba y los 6 módulos principales en
   acordeón. Solo un módulo abierto a la vez; al entrar se abre el que contiene la
   pantalla actual. El grupo abierto sobrevive al repintado (SIDE_ABIERTO). */
let SIDE_ABIERTO = null;
function sideNav() {
  const root = document.documentElement, side = $('#side');
  root.classList.toggle('nav-side', menuModo() === 'side' && !!ME);
  const visible = root.classList.contains('nav-side') && !!MODS[R.mod] && R.view !== 'agencia';
  root.classList.toggle('side-closed', !visible);
  if (!side) return;
  if (!visible) { side.innerHTML = ''; side.hidden = true; return; }
  side.hidden = false;
  const grupos = gruposMenu();
  const actual = R.grupo || (MODS[R.mod]?.fijo ? null : MODS[R.mod]?.g), lugar = R.grupo ? 'g:' + R.grupo : R.mod;
  if (SIDE_ABIERTO === null || (actual && side.dataset.mod !== lugar)) SIDE_ABIERTO = actual || (SIDE_ABIERTO ?? '');
  side.dataset.mod = lugar;
  const item = id => {
    const m = MODS[id], allowed = moduleAllowed(id), n = allowed ? m.n?.() : null;
    const on = id === modMenu() && !R.grupo;
    return `<a class="mdm-i ${on ? 'is-on' : ''}" href="${href(m.path)}" ${on ? 'aria-current="page"' : ''}><span class="mdm-ic" style="--c:${m.c}">${icon(m.icon)}</span><span class="tx"><b>${esc(m.name)}</b>${!allowed ? '<small>Acceso restringido</small>' : ''}</span>${n ? `<b class="nav-b">${int(n)}</b>` : ''}</a>`;
  };
  const home = MODS.centro && moduleAllowed('centro') ? `<nav class="side-home" aria-label="Inicio">${item('centro')}</nav>` : '';
  side.innerHTML = home + `<nav class="side-acc" aria-label="Módulos">${grupos.map(([g, ids]) => {
    const open = SIDE_ABIERTO === g, tiene = ids.includes(modMenu());
    const badge = ids.reduce((t, id) => t + (moduleAllowed(id) ? Number(MODS[id].n?.() || 0) : 0), 0);
    return `<section class="acc-g ${open ? 'is-open' : ''} ${tiene ? 'has-current' : ''}">
      <h2 class="acc-h"><a class="acc-b ${R.grupo === g ? 'is-on' : ''}" href="${href('/modulos/' + GRUPOS[g].slug)}" ${R.grupo === g ? 'aria-current="page"' : ''}>
        <span class="mdm-ic" style="--c:${GRUPOS[g].c}">${icon(GRUPOS[g].icon)}</span><span class="acc-t">${esc(GRUPOS[g].name)}</span>${badge ? `<b class="nav-b" aria-label="${int(badge)} pendientes">${int(badge)}</b>` : ''}</a><button type="button" class="acc-tg" id="acc-b-${g}" aria-expanded="${open}" aria-controls="acc-p-${g}" data-acc="${g}" aria-label="${open ? 'Plegar' : 'Desplegar'} ${esc(GRUPOS[g].name)} (${ids.length} submódulos)"><span class="acc-n" aria-hidden="true">${ids.length}</span><span class="acc-chev" aria-hidden="true">${icon('chev')}</span></button></h2>
      <div class="acc-p" id="acc-p-${g}" role="region" aria-labelledby="acc-b-${g}" ${open ? '' : 'inert'}><div class="acc-in">${ids.map(item).join('')}</div></div>
    </section>`;
  }).join('')}${internoActivo() ? '' : `<section class="acc-g acc-prox"><h2 class="acc-h"><span class="acc-b"><span class="mdm-ic" style="--c:var(--mod-azul)">${icon('msj')}</span><span class="acc-t">Comunicación interna<small>Próximamente</small></span></span></h2></section>`}</nav>`;
  side.querySelectorAll('[data-acc]').forEach(b => b.onclick = () => {
    const g = b.dataset.acc, abrir = SIDE_ABIERTO !== g;
    SIDE_ABIERTO = abrir ? g : '';
    side.querySelectorAll('.acc-g').forEach(sec => {
      const btn = sec.querySelector('[data-acc]'), on = abrir && btn.dataset.acc === g, panel = sec.querySelector('.acc-p');
      sec.classList.toggle('is-open', on); btn.setAttribute('aria-expanded', on); panel.inert = !on;
      btn.setAttribute('aria-label', btn.getAttribute('aria-label').replace(/^(Plegar|Desplegar)/, on ? 'Plegar' : 'Desplegar'));
    });
  });
}

/* ---------- El menú de módulos ----------
   2.45.0 · Pedido del usuario: se adopta el menú Inicio del colega (menu-inicio.js, como el de Windows 11) y se deroga
   el desplegable anterior (.wm-*). Se abre con el botón «Inicio» de arriba o «Menú» en el teléfono, sin atajos de teclado.
   El menú lateral sigue a elegir: «Fijar menú lateral» en el menú de Usuario (2.41.1). */
function menuModo() { return store.get('menuModo', 'top') === 'side' ? 'side' : 'top'; }
function moduleMenu(trigger) {
  if (SWITCHING) return;
  window.AgoraMenuInicio?.abrir(trigger);
}

function launcherRecent(agency = false) {
  const title = agency ? 'Subcuentas recientes' : 'Acceso reciente';
  let chips = '';
  if (agency) {
    const key = 'agency-recent:' + String(ME?.id || '');
    const saved = store.get(key, []);
    const ids = Array.isArray(saved) ? saved : [];
    chips = ids.map(id => AGENCY_ACCOUNTS?.find(a => String(a.id) === String(id))).filter(Boolean).slice(0,4).map(a => `<button class="launch-chip" type="button" data-agency-open="${esc(a.id)}">${icon('users')}${esc(a.nombre || a.name)}${icon('chevR')}</button>`).join('');
  } else {
    const saved = store.get(navigationHistoryKey(), []);
    const items = Array.isArray(saved) ? saved : [];
    const seen = new Set();
    chips = items.map(item => Object.entries(MODS).find(([id,m]) => id !== 'centro' && m.path === item.p)).filter(item => item && !seen.has(item[0]) && seen.add(item[0])).slice(0,4).map(([id,m]) => `<a class="launch-chip" href="${href(m.path)}" style="--module-color:${m.c}">${icon(m.icon)}<span class="launch-chip-label">${esc(m.name)}</span>${icon(moduleAllowed(id) ? 'chevR' : 'lock')}</a>`).join('');
  }
  return `<section class="launch-recent" aria-label="${title}"><h2>${title}</h2><div class="launch-chips">${chips || `<p class="launch-empty">${agency ? 'Las empresas que abras aparecerán aquí.' : 'Tus últimos módulos aparecerán aquí al comenzar a trabajar.'}</p>`}</div></section>`;
}
function launcherFrame(mode, content) {
  const agency = mode === 'agencia';
  /* 2.46.0 · Como el colega (pedido del usuario): la Agencia tampoco lleva riel lateral; Subcuentas y Centro de mando salen del menú Inicio. */
  return `<div class="launch-layout launch-no-rail"><div class="launch-content">${content}</div></div>`;
  const name = ME?.nombre || AGORA_ME?.user?.name || 'Mi cuenta';
  const groupIcons = {general:'home',ingresos:'invoice',clientes:'users',gestion:'stocks',contratos:'receipt',administracion:'gear'};
  return `<div class="launch-layout"><aside class="launch-rail" aria-label="Navegación de ${agency ? 'Agencia' : 'subcuenta'}"><div class="launch-brand launch-brand-logo" aria-label="Ágora Digital App">${LOGO}</div><p class="launch-rail-label">${agency ? 'Agencia' : esc(ws?.name() || 'Mi subcuenta')}</p><nav class="launch-primary"><a class="${R.view==='agencia'?'is-current':''}" href="${href(agency ? '/agencia' : '/centro')}" ${R.view==='agencia'?'aria-current="page"':''}><span class="mdm-ic" style="--c:var(--brand)">${icon(agency ? 'users' : 'home')}</span>${agency ? 'Subcuentas' : 'Inicio de subcuenta'}</a>${!agency && esSuperAdmin() ? `<button type="button" data-agency-return>${icon('users')}Ir a subcuentas</button>` : ''}${agency ? '' : Object.entries(GRUPOS).map(([id,g]) => `<button type="button" data-launch-group="group-${id}">${icon(groupIcons[id])}${esc(g.name)}</button>`).join('')}</nav><div class="launch-system"><p class="launch-rail-label">${AG_GOB_NOMBRE}</p><a href="${href('/agencia/control')}" ${R.view==='agencyControl'?'aria-current="page"':''}><span class="mdm-ic" style="--c:var(--mod-vino)">${icon('pie')}</span>Resumen</a><a href="${href('/agencia/usuarios')}" ${R.view==='agencyTeam'?'aria-current="page"':''}><span class="mdm-ic" style="--c:var(--mod-azul)">${icon('team')}</span>Gestión de usuarios</a><a href="${href('/agencia/actividad')}" ${R.view==='agencyActivity'?'aria-current="page"':''}><span class="mdm-ic" style="--c:var(--mod-seguridad)">${icon('shield')}</span>Registro de actividad</a><a href="${href('/agencia/accesos')}" ${R.view==='agencyAccesos'?'aria-current="page"':''}><span class="mdm-ic" style="--c:var(--mod-seguridad)">${icon('lock')}</span>Accesos con código</a><a href="${href('/agencia/errores')}" ${R.view==='agencyErrores'?'aria-current="page"':''}><span class="mdm-ic" style="--c:var(--mod-seguridad)">${icon('warn')}</span>Errores y reportes</a><a href="${href('/agencia/consumos')}" ${R.view==='agencyConsumos'?'aria-current="page"':''}><span class="mdm-ic" style="--c:var(--mod-oro)">${icon('wallet')}</span>Consumos</a><a href="${href('/agencia/consolidado')}" ${R.view==='agencyConsolidado'?'aria-current="page"':''}><span class="mdm-ic" style="--c:var(--mod-azul)">${icon('stocks')}</span>Consolidado</a>${!agency ? `<p class="launch-rail-label">Mi espacio</p><a href="${href('/ajustes')}">${icon('gear')}Ajustes</a><a href="${href('/ayuda')}">${icon('info')}Ayuda</a>` : ''}</div><a class="launch-person" href="${href('/perfil')}" ${R.view==='perfil'?'aria-current="page"':''}><span class="launch-avatar">${personalAvatar()}</span><span><b>${esc(name)}</b><small>${esSuperAdmin() ? (esMaster() ? 'Master · Dueño' : 'Superadmin de Agencia') : 'Mi perfil y cuenta'}</small></span>${icon('chevR')}</a></aside><div class="launch-content">${content}</div></div>`;
}
document.addEventListener('click', e => {
  const button = e.target.closest('[data-launch-group]');
  if (!button) return;
  const target = document.getElementById(button.dataset.launchGroup);
  if (target) { target.setAttribute('tabindex','-1'); target.focus({preventScroll:true}); target.scrollIntoView({behavior:reduced() ? 'instant' : 'smooth',block:'start'}); }
});
/* Inicio de la subcuenta: la marca, el acceso reciente y los 6 módulos principales.
   Cada módulo es un icono que abre su pantalla con los submódulos adentro. */
/* 2.45.1 · Comunicación interna: módulo a la vista en el Inicio con solo «Próximamente» (pedido del usuario), sin enlace ni submódulos. */
function moduloProximo(i) {
  return `<div class="mod-tile mod-tile-prox" style="--module-color:var(--mod-azul);--card-order:${i}" aria-disabled="true">
    <span class="mod-tile-ic">${icon('msj')}</span>
    <span class="mod-tile-tx"><h3>Comunicación interna</h3><p>Próximamente</p></span></div>`;
}
function moduloTile(g, ids, i) {
  const G = GRUPOS[g], habil = ids.filter(moduleAllowed).length;
  const badge = ids.reduce((t, id) => t + (moduleAllowed(id) ? Number(MODS[id].n?.() || 0) : 0), 0);
  /* Toda la tarjeta lleva al módulo (enlace que la cubre) y cada etiqueta, directo a su herramienta.
     2.47.0 · Vuelven la frase del grupo y «N submódulos», como en el Centro de mando del colega (pedido del usuario; deroga ese punto de 2.46.61). */
  return `<div class="mod-tile" style="--module-color:${G.c};--card-order:${i}">
    <a class="mod-tile-link" href="${href('/modulos/' + G.slug)}" aria-label="Entrar a ${esc(G.name)}"></a>
    <span class="mod-tile-ic">${icon(G.icon)}</span>${badge ? `<span class="operation-badge">${badge > 99 ? '99+' : int(badge)}</span>` : ''}
    <span class="mod-tile-end" aria-hidden="true">${icon('chevR')}</span>
    <span class="mod-tile-tx"><h3>${esc(G.name)}</h3>${G.desc ? `<p>${esc(G.desc)}</p>` : ''}</span>
    <span class="mod-tile-subs">${ids.map(id => moduleAllowed(id) ? `<a href="${href(MODS[id].path)}" data-mod-id="${id}">${esc(MODS[id].name)}${esNuevo(id) ? '<span class="ins-nuevo" title="Nuevo">Nuevo</span>' : ''}</a>` : `<span title="Sin acceso">${esc(MODS[id].name)}</span>`).join('')}</span>
    <span class="mod-tile-ft"><span>${ids.length} ${ids.length === 1 ? 'submódulo' : 'submódulos'}${habil < ids.length ? ` · ${habil} habilitados` : ''}</span></span>
  </div>`;
}
/* Marca del Inicio de subcuenta (2.1.10): logo de Ágora + logo de la empresa dueña de la subcuenta, lado a lado
   y a la misma altura óptica. El logo sale solo de Identidad del espacio (ESPACIO.logo); mientras no haya uno,
   se muestra la inicial y el nombre de la empresa en su lugar. */
function marcaInicio(account, saludo = '') {
  const nombre = ESPACIO?.nombre || 'la empresa';
  const logo = typeof ESPACIO?.logo === 'string' && /^(data:image\/|\/assets\/|https:\/\/)/.test(ESPACIO.logo) ? ESPACIO.logo : '';
  /* Sin logo cargado solo se ve la marca Ágora: el nombre o el código de la subcuenta nunca acompañan a la marca. */
  const ag = `<span class="home-brand-logo">${LOGO}<small class="home-brand-app">Digital App</small></span>`;
  if (!logo) return `<div class="home-brand home-brand-duo is-solo">${ag}${saludo}</div>`;
  return `<div class="home-brand home-brand-duo">${ag}${saludo}<span class="home-brand-client"><img src="${esc(logo)}" alt="Logo de ${esc(nombre)}" decoding="async"></span></div>`;
}
/* 2.47.0 · Portada del Centro de mando (del colega): franja vino, el isotipo en un círculo blanco y, debajo, la palabra Ágora + «Digital App»;
   si la subcuenta cargó su logo (Ajustes → Identidad del espacio), va al lado (regla 2.1.10). */
const LOGO_ISO = LOGO.replace('width="62" height="26"', 'aria-hidden="true" focusable="false"').replace('role="img" aria-label="Ágora" ', '').replace('viewBox="0 0 1427.98 591.9"', 'viewBox="0 0 534 591.9"');
const LOGO_PALABRA = LOGO.replace('width="62" height="26"', '').replace('viewBox="0 0 1427.98 591.9"', 'viewBox="600 40 830 512"');
function portadaInicio(account) {
  const logo = typeof ESPACIO?.logo === 'string' && /^(data:image\/|\/assets\/|https:\/\/)/.test(ESPACIO.logo) ? ESPACIO.logo : '';
  return `<div class="home-portada"><div class="hp-banda" aria-hidden="true"></div><div class="hp-sello" aria-hidden="true">${LOGO_ISO}</div>
    <div class="hp-marca"><span class="hp-palabra">${LOGO_PALABRA}</span><small class="hp-app">Digital App</small>${logo ? `<span class="hp-sep" aria-hidden="true"></span><span class="hp-cliente"><img src="${esc(logo)}" alt="Logo de ${esc(ESPACIO?.nombre || account)}" decoding="async"></span>` : ''}</div>
    <h1 class="sr-only">Inicio</h1></div>`;
}
function relojHoyTexto(d = new Date()) {
  const dia = d.toLocaleDateString('es-VE', {weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'});
  const hora = d.toLocaleTimeString('es-VE', {hour: 'numeric', minute: '2-digit', second: '2-digit', hour12: true});
  return `${dia.charAt(0).toUpperCase()}${dia.slice(1)} · ${hora}`;
}
setInterval(() => { const t = document.querySelector('[data-reloj-hoy]'); if (!t || document.hidden) return; const d = new Date(); t.textContent = relojHoyTexto(d); t.setAttribute('datetime', d.toISOString()); }, 1000);
/* 2.47.0 · Insignia «Nuevo» (del colega) en las etiquetas de los submódulos recién llegados: 30 días o hasta que la persona lo abre. */
const NOVEDADES = {comunicacion: '2026-12-14', buzon: '2026-12-14', agenda: '2026-12-14', aprobaciones: '2026-12-23'};
const esNuevo = id => { const t0 = Date.parse((NOVEDADES[id] || '') + 'T00:00:00'); return isFinite(t0) && Date.now() - t0 < 30 * 864e5 && !store.get('agora.nuevo.visto', {})?.[id]; };
function nuevoVisto(id) { if (!NOVEDADES[id]) return; const v = store.get('agora.nuevo.visto', {}) || {}; if (v[id]) return; v[id] = Date.now(); store.set('agora.nuevo.visto', v); }
V.centro = {
  render() {
    const grupos = gruposMenu(), ids = grupos.flatMap(([, x]) => x);
    const name = String(AGORA_ME?.user?.name || ME?.nombre || 'equipo').split(' ')[0];
    const account = ws?.name() || ESPACIO?.nombre || 'Tu subcuenta';
    try { localStorage.removeItem('agora_ultima_cuenta'); } catch { /* modo privado */ }
    /* 2.50.3 · Del colega (2.51.2–2.52.4): «Acceso reciente» en la línea de «Módulos», sin el contador; medidas en inicio-2512.css y colores en marca-2522.*. */
    /* 2.47.0 · Centro de mando del colega (pedido del usuario: «todo de esta sección»): portada vino con el isotipo, «CENTRO DE MANDO»
       y «Resumen del día» con la fecha y la hora (cada segundo). Sin el saludo ni «N módulos · N herramientas». */
    const content = `<div class="operations-home home-v2 home-cm-v home-249 home-2512"><header class="operations-heading home-portada-h">${portadaInicio(account)}<h2 class="operations-eyebrow home-cm"><span></span>Centro de mando</h2><p class="operations-lede home-hoy"><strong>Resumen del día:</strong><span class="home-hoy-f">${icon('clock')}<time data-reloj-hoy datetime="${new Date().toISOString()}">${relojHoyTexto()}</time></span></p></header>${tableroInicioHtml()}
      <section class="operations-group" aria-labelledby="group-modulos"><div class="home-mod-h"><h2 id="group-modulos">Módulos</h2>${launcherRecent()}</div><div class="mod-tiles">${grupos.map(([g, x], i) => moduloTile(g, x, i)).join('')}${internoActivo() ? '' : moduloProximo(grupos.length)}</div></section></div>`;
    return launcherFrame('centro', content);
  }
};
/* Pantalla de un módulo principal: sus submódulos como tarjetas. */
V.grupo = {
  render() {
    const g = R.grupo, G = GRUPOS[g];
    if (!G) return launcherFrame('centro', '<p class="empty">Ese módulo no existe.</p>');
    const ids = gruposMenu().find(([k]) => k === g)?.[1] || [];
    const otros = gruposMenu().filter(([k]) => k !== g);
    const content = `<div class="operations-home grupo-v"><nav class="grupo-crumbs" aria-label="Ruta"><a href="${href('/centro')}">${icon('home')}Inicio</a><span aria-hidden="true">${icon('chevR')}</span><b>${esc(G.name)}</b></nav>
      <header class="grupo-head" style="--module-color:${G.c}"><span class="grupo-ic">${icon(G.icon)}</span><div><p class="operations-eyebrow"><span></span>Módulo</p><h1>${esc(G.name)}</h1><p class="operations-lede">${esc(G.desc)}</p></div></header>
      <section class="operations-group" aria-label="Submódulos de ${esc(G.name)}"><h2>Submódulos<span>${ids.length}</span></h2><div class="operations-grid">${ids.map((id, i) => {
        const m = MODS[id], allowed = moduleAllowed(id), n = allowed ? m.n?.() : null;
        return `<a class="operation-card" href="${href(m.path)}" style="--module-color:${m.c};--card-order:${i}"><span class="operation-icon">${icon(m.icon)}</span>${n ? `<span class="operation-badge">${int(n)}</span>` : ''}<h3>${esc(m.name)}</h3><p>${esc(m.desc)}</p><span class="operation-open">${allowed ? 'Abrir' : 'Acceso restringido'} ${icon(allowed ? 'chevR' : 'lock')}</span></a>`;
      }).join('')}</div></section>
      <section class="grupo-otros" aria-label="Otros módulos"><h2>Otros módulos</h2><div>${otros.map(([k]) => `<a href="${href('/modulos/' + GRUPOS[k].slug)}" style="--module-color:${GRUPOS[k].c}"><span class="mdm-ic" style="--c:${GRUPOS[k].c}">${icon(GRUPOS[k].icon)}</span>${esc(GRUPOS[k].name)}</a>`).join('')}</div></section></div>`;
    return launcherFrame('centro', content);
  }
};

/* Perfil personal: foto por identidad; nunca por subcuenta compartida. */
function profilePhotoKey() {
  const email = String(AGORA_ME?.user?.email || ME?.correo || '').trim().toLowerCase();
  return 'agora_personal_photo_v2:' + String(AGORA_ME?.user?.id || ME?.id || email);
}
function profilePhoto() {
  if (!ME && !AGORA_ME) return '';
  try { const value = ME?.foto ?? (localStorage.getItem(profilePhotoKey()) || ''); return /^data:image\/jpeg;base64,[a-zA-Z0-9+/=]+$/.test(value) && value.length < 500000 ? value : ''; } catch { return ''; }
}
function personalAvatar() {
  const photo = profilePhoto();
  return photo ? `<img class="personal-avatar" src="${photo}" alt="Tu foto de perfil">` : icon('user');
}
async function prepareProfilePhoto(file) {
  if (!file || !['image/jpeg','image/png','image/webp'].includes(file.type)) throw new Error('Selecciona una imagen JPG, PNG o WebP.');
  if (file.size > 5 * 1024 * 1024) throw new Error('La foto debe pesar como máximo 5 MB.');
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    await new Promise((resolve,reject) => { img.onload=resolve; img.onerror=()=>reject(new Error('No se pudo leer esta imagen. Prueba con otra foto.')); img.src=url; });
    if (!img.naturalWidth || !img.naturalHeight || img.naturalWidth * img.naturalHeight > 20000000) throw new Error('Usa una imagen de hasta 20 megapíxeles.');
    const canvas = document.createElement('canvas'); canvas.width = canvas.height = 256;
    const ctx = canvas.getContext('2d'); if (!ctx) throw new Error('Tu navegador no pudo preparar la imagen.');
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0,0,256,256);
    const side = Math.min(img.naturalWidth,img.naturalHeight);
    ctx.drawImage(img,(img.naturalWidth-side)/2,(img.naturalHeight-side)/2,side,side,0,0,256,256);
    return canvas.toDataURL('image/jpeg',0.88);
  } finally { URL.revokeObjectURL(url); }
}
V.perfil = {
  render() {
    const name = ME?.nombre || AGORA_ME?.user?.name || 'Mi cuenta';
    const email = AGORA_ME?.user?.email || ME?.correo || '';
    const role = esMaster() ? 'Master · Dueño' : esSuperAdmin() ? 'Superadmin de Agencia' : ME?.rol === 'ADMIN' ? 'Administrador de subcuenta' : ROLES[ME?.rol]?.l || 'Equipo';
    const agencia = esSuperAdmin() && AGENCY_CONTEXT;
    const foto = profilePhoto();
    const espacio = agencia ? `Agencia${Array.isArray(AGENCY_ACCOUNTS) ? ` · ${AGENCY_ACCOUNTS.length} ${AGENCY_ACCOUNTS.length === 1 ? 'subcuenta' : 'subcuentas'}` : ''}` : (ws?.name?.() || 'Mi subcuenta');
    const contenido = `<div class="pf pf-you"><header class="pf-you-heading"><h1>Tú</h1></header>
      <div class="pf-grid">
        <aside class="panel pf-card" aria-label="Tu identidad">
          <div class="pf-avatar">${personalAvatar()}<label class="pf-cam" for="personal-photo-input" title="${foto ? 'Cambiar foto' : 'Agregar foto'}"><span class="sr-only">${foto ? 'Cambiar foto' : 'Agregar foto'}</span>${icon('upload')}</label></div>
          <input id="personal-photo-input" class="profile-file sr-only" type="file" accept="image/jpeg,image/png,image/webp">
          <h2 class="pf-name">${esc(name)}</h2>
          <p class="pf-mail">${icon('mail')}${esc(email)}</p>
          <span class="sc sc-info pf-role">${esc(role)}</span>
          <div class="pf-photo-acts"><label class="btn btn-sm btn-cta" for="personal-photo-input">${icon('upload')}${foto ? 'Cambiar foto' : 'Agregar foto'}</label><button class="btn btn-sm" type="button" data-photo-remove ${foto ? '' : 'disabled'}>Quitar foto</button></div>
          <p class="pf-hint">JPG, PNG o WebP de hasta 5 MB. La recortamos en cuadrado, al centro.${window.__DEMO__ ? ' En la demo se guarda mientras dure la sesión.' : ''}</p>
          <p id="profile-photo-status" class="pf-status" role="status" aria-live="polite"></p>
          <dl class="pf-meta"><div><dt>Espacio</dt><dd>${esc(espacio)}</dd></div><div><dt>Rol</dt><dd>${esc(role)}</dd></div></dl>
        </aside>
        <div class="pf-main">${cuentaOpcionesHtml(agencia)}</div>
      </div></div>`;
    return agencia ? launcherFrame('agencia', contenido) : contenido;
  },
  mounted(root) {
    const input = root.querySelector('#personal-photo-input'), status = root.querySelector('#profile-photo-status');
    input.addEventListener('change',async () => {
      const file = input.files?.[0]; if (!file) return;
      const key = profilePhotoKey(), epoch = NAV_EPOCH;
      input.disabled = true; status.textContent = 'Preparando tu foto…';
      try {
        const photo = await prepareProfilePhoto(file);
        if (key !== profilePhotoKey() || epoch !== NAV_EPOCH || (!ME && !AGORA_ME)) return;
        const saved=await agoraApi('profile',{method:'PUT',body:{foto:photo}});
        if(!saved.usuario)throw new Error('El servidor no confirmó la foto.');
        updateProfileIdentity(saved.usuario);
        if (R.view === 'perfil') repaint(); else topbar();
        toast('Foto de perfil actualizada.');
      } catch (err) { if (status.isConnected) status.textContent = err.message; }
      finally { input.disabled = false; input.value = ''; }
    });
    cuentaOpcionesMounted(root.querySelector('.cu'));
    root.querySelector('[data-photo-remove]').addEventListener('click',async () => {
      try { const saved=await agoraApi('profile',{method:'PUT',body:{foto:null}});if(!saved.usuario)throw new Error('Sin confirmación');updateProfileIdentity(saved.usuario);try{localStorage.removeItem(profilePhotoKey());}catch{}repaint(); toast('Foto de perfil eliminada.'); }
      catch { status.textContent = 'No se pudo quitar la foto del navegador. Inténtalo de nuevo.'; }
    });
  }
};

/* ---------- Historial: lo último que se ha visto ---------- */
function navigationHistoryKey() { return 'historial:' + String(AGORA_ME?.user?.id || ME?.id || 'anon') + ':' + String(ws?.current() || 'none'); }
function anotarHistorial() {
  if (!R.mod) return;
  const m = MODS[R.mod];
  const item = {p: path(), t: m.name, i: m.icon, c: m.c || 'var(--brand)', at: Date.now()};
  const prev = store.get(navigationHistoryKey(), []).filter(x => x.p !== item.p);
  store.set(navigationHistoryKey(), [item, ...prev].slice(0, 12));
}
function historialPop() {
  const items = store.get(navigationHistoryKey(), []).filter(x => x.p !== path() && Object.values(MODS).some(m => m.path === x.p));
  const el = openPop($('#b-hist'), items.length
    ? `<p class="mdm-gt">Lo último que has visto</p>${items.slice(0, 8).map(x => `<a class="mdm-i" href="${href(x.p)}"><span class="mdm-ic" style="--c:${x.c}">${icon(x.i)}</span><span class="tx"><b>${esc(x.t)}</b><small>${esc(when(new Date(x.at).toISOString()))}</small></span></a>`).join('')}`
    : '<p class="empty" style="padding:22px 16px"><b>Todavía no hay historial</b>Aquí queda lo último que abras.</p>', 'ctx hist', {align: 'right'});
  if (el) el.setAttribute('role', 'menu');
}

/* ---------- 2.20.0 · Notificaciones dentro de Ágora (campana de arriba) ----------
   Consulta cada 20 s mientras la pestaña está a la vista y al volver a ella; lo nuevo sale también como aviso corto.
   Los mensajes de clientes los prepara el cron después de cada pasada de la Bandeja; lo demás (convenio firmado, factura abierta,
   reporte, accesos sospechosos) sale al momento. */
var NOTIF = {n: 0, items: [], ultimo: 0, listo: false, timer: 0, enCurso: false};
function notifEtiqueta() {
  return NOTIF.n ? `Notificaciones, ${NOTIF.n} sin leer` : 'Notificaciones';
}
function notifBadge() {
  const b = document.getElementById('b-notif'); if (!b) return;
  const n = b.querySelector('.notif-n'); n.hidden = !NOTIF.n; n.textContent = NOTIF.n > 99 ? '99+' : String(NOTIF.n);
  b.querySelector('.tb-notif-new').hidden = !NOTIF.n;
  b.setAttribute('aria-label', notifEtiqueta());
}
async function notifCargar() {
  if (!ME || AGORA_ME?.suspendida || NOTIF.enCurso || document.visibilityState === 'hidden') return;
  NOTIF.enCurso = true;
  try {
    const d = await agoraApi('notificaciones' + (NOTIF.listo ? `?desde=${NOTIF.ultimo}` : ''));
    const nuevas = (d.items || []).filter(x => x.id > NOTIF.ultimo);
    if (NOTIF.listo && nuevas.length) { const x = nuevas[0]; toast(nuevas.length > 1 ? `${x.titulo} (y ${nuevas.length - 1} más)` : x.titulo); }
    NOTIF.items = [...nuevas, ...NOTIF.items.filter(x => !nuevas.some(y => y.id === x.id))].filter((x, i) => i < 30 || (i < 80 && !x.leida && x.tipo !== 'tarea')); // 2.50.22: los leads sin leer no salen de la lista
    NOTIF.ultimo = Math.max(NOTIF.ultimo, ...(d.items || []).map(x => x.id), 0); NOTIF.n = d.noLeidas || 0; NOTIF.listo = true;
    notifBadge();
    /* 2.47.0 · Contador de Mensajes de la cabecera, fuera del módulo (dentro lo lleva chatTick). */
    if (ESPACIO && moduleAllowed('comunicacion') && R?.view !== 'comunicacion') {
      try { CHAT_SIN_LEER = (await agoraApi('workspace/chat/canales')).sinLeer || 0; } catch {}
      msjBadge();
    }
    if (moduleAllowed('buzon') && R?.view !== 'buzon') internoContar(); // 2.48.0
    if (moduleAllowed('aprobaciones') && R?.view !== 'aprobaciones') APR_PENDIENTES = NOTIF.items.filter(x => x.tipo === 'aprobacion' && !x.leida).length;
  } catch {} finally { NOTIF.enCurso = false; }
}
function msjBadge() {
  const b = $('#b-msj'), n = CHAT_SIN_LEER; if (!b) return;
  const s = b.querySelector('.notif-n'); s.hidden = !n; s.textContent = n > 99 ? '99+' : n || '';
  b.setAttribute('aria-label', 'Mensajes del equipo' + (n ? `, ${n} sin leer` : ''));
}
function notifIniciar() {
  if (NOTIF.timer) return;
  NOTIF.timer = setInterval(notifCargar, 20000);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') notifCargar(); });
  notifCargar();
}
function notifIr(x) {
  const m = /^\/bandeja\?c=([A-Za-z0-9_-]{1,80})$/.exec(x.enlace || '');
  if (m) { if (ws) ws.pendingConversation = {id: m[1], explicit: true}; go('/bandeja'); return; }
  /* 2.33.0 · Lead nuevo: abre la ficha del contacto. */
  const c = /^\/contactos\?c=([A-Za-z0-9_-]{1,80})$/.exec(x.enlace || '');
  if (c) { if (ws) ws.pendingContact = c[1]; go(MODS.contactos.path); return; }
  if (x.enlace && x.enlace.startsWith('/')) go(x.enlace);
}
function ayudaPop() {
  const tutorial = R.view === 'perfil' ? 'perfil' : R.mod;
  const el = openPop($('#b-ath'), `<p class="mdm-gt">Atenea y ayuda</p>
    <button type="button" class="acct-op" data-ay="atenea">${icon('athena')}<span>Preguntarle a Atenea</span></button>
    ${window.AgoraTutorial?.hay(tutorial) ? `<button type="button" class="acct-op" data-ay="tutorial">${icon('info')}<span>Ver el tutorial de esta pantalla</span></button>` : ''}
    <button type="button" class="acct-op" data-ay="navegacion">${icon('inicio')}<span>Tutorial de navegación</span></button>
    <button type="button" class="acct-op" data-ay="manual">${icon('receipt')}<span>Ver el manual</span></button>
    <a class="acct-op" href="/assets/manual-erp.pdf" download data-ay="pdf">${icon('download')}<span>Descargar el manual (PDF)</span></a>`, 'ctx ayuda-pop', {align: 'right'});
  if (!el) return;
  el.id = 'athena-options';
  el.setAttribute('role', 'group');
  el.setAttribute('aria-label', 'Atenea y ayuda');
  el.querySelector('[data-ay="atenea"]').onclick = () => { closePop(); abrirAthena(); };
  el.querySelector('[data-ay="tutorial"]')?.addEventListener('click', () => { closePop(); window.AgoraTutorial.iniciar(tutorial, ME?.id); });
  el.querySelector('[data-ay="navegacion"]').onclick = () => { closePop(); window.AgoraTutorial?.iniciar('navegacion', ME?.id); };
  el.querySelector('[data-ay="manual"]').onclick = () => { closePop(); go(MODS.ayuda.path); };
  el.querySelector('[data-ay="pdf"]').onclick = () => closePop();
}
function notifAbrir(id) {
  const x = NOTIF.items.find(item => Number(item.id) === Number(id));
  closePop();
  if (!x) return;
  if (!x.leida) {
    x.leida = true;
    NOTIF.n = Math.max(0, NOTIF.n - 1);
    notifBadge();
    agoraApi('notificaciones/leidas', {method: 'POST', body: {ids: [x.id]}}).catch(() => {});
  }
  notifIr(x);
}
const NOTIF_ICONOS = {
  mensaje: 'chat', chat: 'chat', lead: 'user', buzon: 'mail', aprobacion: 'check', agenda: 'calendar', tarea: 'check',
  reporte: 'warn', 'factura.vista': 'invoice', 'convenio.firmado': 'receipt',
};
function notifFilas() {
  if (!NOTIF.items.length) return `<div class="ntf-vacio">${icon('bell')}<b>Sin notificaciones</b></div>`;
  const fecha = new Intl.DateTimeFormat('es-VE', {day: 'numeric', month: 'short'});
  const hora = new Intl.DateTimeFormat('es-VE', {hour: 'numeric', minute: '2-digit'});
  const hoy = new Date().toDateString();
  return NOTIF.items.map(x => {
    const t = new Date(x.fecha);
    const momento = Number.isNaN(t.getTime()) ? '' : (t.toDateString() === hoy ? hora : fecha).format(t);
    const glyph = Object.hasOwn(NOTIF_ICONOS, x.tipo) ? NOTIF_ICONOS[x.tipo] : 'bell';
    return `<button type="button" class="ntf-i${x.leida ? '' : ' nueva'}" data-ntf="${x.id}">
      <span class="ntf-i-ic" aria-hidden="true">${icon(glyph)}</span>
      <span class="ntf-i-cuerpo"><b>${esc(x.titulo)}</b>${x.texto ? `<span class="ntf-i-texto">${esc(x.texto)}</span>` : ''}</span>
      <span class="ntf-i-meta"><small>${esc(momento)}</small>${x.leida ? '' : '<span class="ntf-i-punto" role="img" aria-label="Sin leer"></span>'}</span>
    </button>`;
  }).join('');
}
function notifConteo() {
  return NOTIF.n ? `${NOTIF.n} sin leer` : 'Al día';
}
function notifPop() {
  const campana = $('#b-notif');
  const equipo = pushPuedeGestionar();
  const el = openPop(campana, `<div class="ntf-h">
    <div><h2 id="notif-titulo">Notificaciones</h2><p data-ntf-conteo>${notifConteo()}</p></div>
    <button type="button" class="ntf-cerrar" data-ntf-cerrar aria-label="Cerrar notificaciones">${icon('plus')}</button>
    <button type="button" class="ntf-todas" data-ntf-todas ${NOTIF.n ? '' : 'hidden'}>${icon('check')}Marcar todas como leídas</button>
  </div>
  <div class="ntf-l" data-pm-no aria-label="Avisos recientes">${notifFilas()}</div>
  ${equipo ? `<footer class="ntf-equipo"><div class="ntf-equipo-info"><span class="ntf-equipo-ic" aria-hidden="true">${icon('bell')}</span><div><b>Avisos en este equipo</b><p class="ntf-equipo-estado" data-ntf-estado role="status">Comprobando avisos…</p></div></div>
    <div class="ntf-equipo-acciones">
      <button type="button" class="btn btn-sm btn-tint" data-ntf-push hidden>Activar avisos</button>
      <button type="button" class="btn btn-sm btn-tint" data-ntf-probar disabled>Probar notificación</button>
      <button type="button" class="btn btn-sm" data-ntf-ajustes>Ajustes</button>
    </div></footer>` : ''}`, 'ntf', {align: cabeceraMovil.matches ? 'left' : 'right'});
  if (!el) return;
  el.id = 'notif-panel';
  el.setAttribute('role', 'region');
  el.setAttribute('aria-labelledby', 'notif-titulo');
  const cerrar = el.querySelector('[data-ntf-cerrar]');
  const cerrarConFoco = () => { closePop(); campana.focus(); };
  cerrar.onclick = cerrarConFoco;
  el.addEventListener('keydown', e => {
    if (e.key === 'Escape') { e.stopPropagation(); cerrarConFoco(); }
  });
  cerrar.focus({preventScroll: true});
  if (equipo) pushCampana(el);
  const todas = el.querySelector('[data-ntf-todas]');
  todas.onclick = async () => {
    todas.disabled = true;
    try {
      await agoraApi('notificaciones/leidas', {method: 'POST', body: {todas: true}});
      NOTIF.items.forEach(x => x.leida = true);
      NOTIF.n = 0;
      notifBadge();
      el.querySelector('[data-ntf-conteo]').textContent = notifConteo();
      el.querySelector('.ntf-l').innerHTML = notifFilas();
      todas.hidden = true;
      if (pop === el) cerrar.focus({preventScroll: true});
    } catch (x) { toast(x.message); }
    finally { todas.disabled = false; }
  };
  el.querySelector('.ntf-l').addEventListener('click', e => {
    const fila = e.target.closest('[data-ntf]');
    if (fila) notifAbrir(fila.dataset.ntf);
  });
}

/* ---------- Estado del espacio ---------- */

