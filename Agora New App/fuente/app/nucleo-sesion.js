/* © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt. */
"use strict";
/* Ágora · núcleo · sesión: Atenea, puentes de eventos con los módulos y arranque de la sesión y del espacio. Fuente de public_html/assets/agora-app.js: se edita aquí y luego python3 tools/unir-app.py. */

/* =====================================================================================
   Atenea: el agente, en el panel de la derecha
   -------------------------------------------------------------------------------------
   Lee lo que el sistema ya tiene cargado y responde sobre eso. Cuando el servidor exponga
   el agente de verdad (POST {AGORA_API}athena), basta con cambiar `preguntar`.
   ===================================================================================== */
var athEl = null, athLog = [];
const ATH_SUG = ['¿Cómo vamos este mes?', '¿Quién tiene conversaciones sin leer?', '¿Cuánto llevamos gastado en anuncios?', '¿Qué convenios están por firmar?'];

function abrirAthena(pregunta) {
  if (athEl) { if (!pregunta) return cerrarAthena(); }
  if (!athEl) {
    athEl = document.createElement('div');
    athEl.className = 'ath';
    athEl.setAttribute('role', 'dialog');
    athEl.setAttribute('aria-label', 'Atenea');
    athEl.innerHTML = `<div class="ath-h">${athenaAvatar('ath-av-g')}<div><b>Atenea</b><small>Tu agente: leo tus cifras y te las resumo</small></div><button class="x" type="button" data-ath-close aria-label="Cerrar">${icon('plus')}</button></div>
      <div class="ath-log" id="ath-log"></div>
      <div class="ath-sug" id="ath-sug">${ATH_SUG.map(s => `<button class="btn btn-sm" type="button" data-ath-sug="${esc(s)}">${esc(s)}</button>`).join('')}</div>
      <form class="ath-f"><label class="sr-only" for="ath-in">Pregúntale a Atenea</label><input id="ath-in" autocomplete="off" placeholder="Pregúntale sobre tus cifras…"><button class="btn btn-cta" type="submit" aria-label="Enviar">${icon('send')}</button></form>`;
    $('#layer').append(athEl);
    $('#b-ath')?.setAttribute('aria-expanded', 'true');
    athEl.querySelector('[data-ath-close]').onclick = cerrarAthena;
    athEl.querySelector('form').onsubmit = e => { e.preventDefault(); const i = athEl.querySelector('#ath-in'); const t = i.value.trim(); if (!t) return; i.value = ''; decir(t); };
    athEl.querySelectorAll('[data-ath-sug]').forEach(b => b.onclick = () => decir(b.dataset.athSug));
    if (!athLog.length) pintarAthena([{de: 'bot', html: `<p>Hola${ME?.nombre ? ', ' + esc(ME.nombre.split(' ')[0]) : ''}. Leo las cifras que tienes cargadas y te lo resumo.</p><p>Pregúntame por el mes, por la bandeja, por los anuncios o por los convenios.</p>`}]);
    else pintarAthena();
  }
  if (pregunta) decir(pregunta);
  athEl.querySelector('#ath-in')?.focus({preventScroll: true});
}
function cerrarAthena() {
  if (!athEl) return;
  const e = athEl; athEl = null;
  $('#b-ath')?.setAttribute('aria-expanded', 'false');
  if (reduced()) e.remove(); else { e.classList.add('out'); setTimeout(() => e.remove(), 220); }
}
function pintarAthena(nuevos) {
  if (nuevos) athLog = athLog.concat(nuevos);
  const log = athEl?.querySelector('#ath-log'); if (!log) return;
  log.innerHTML = athLog.map(m => m.de === 'me' ? `<div class="msg me">${esc(m.texto)}</div>` : `<div class="msg bot">${athenaAvatar('ath-av-s')}<div class="msg-tx">${m.html}</div></div>`).join('');
  log.scrollTop = log.scrollHeight;
}
function decir(texto) {
  pintarAthena([{de: 'me', texto}]);
  const log = athEl.querySelector('#ath-log');
  log.insertAdjacentHTML('beforeend', '<div class="msg bot typing" id="ath-typing"><i></i><i></i><i></i></div>');
  log.scrollTop = log.scrollHeight;
  setTimeout(() => {
    athEl?.querySelector('#ath-typing')?.remove();
    pintarAthena([{de: 'bot', html: responderAthena(texto)}]);
  }, 420);
}
/** La respuesta sale de lo que ya está cargado: nada se inventa ni sale a internet. */
function responderAthena(texto) {
  const q = norm(texto);
  const ir = (p, r) => `<div class="go"><a class="btn btn-sm btn-tint" href="${href(p)}" data-ath-go>${esc(r)}</a></div>`;
  if (/mes|vamos|resumen|negocio|mrr|ingreso/.test(q)) {
    const d = DATOS.resumen;
    if (!d) return `<p>Todavía no he leído el resumen del mes. Abre <b>Resumen</b> y vuelve a preguntarme.</p>${ir('/inicio', 'Abrir Resumen')}`;
    return `<p>En ${esc(mesNombre(PERIODO).toLowerCase())} el ingreso recurrente va en <b>${esc(usd(d.mrr))}</b>, con ${int(d.clientesActivos)} cliente${d.clientesActivos === 1 ? '' : 's'} activo${d.clientesActivos === 1 ? '' : 's'}.</p>
      <ul><li>Recaudado: ${esc(usd(d.recaudado))}</li><li>Egresos: ${esc(usd(d.egresos))}</li><li>Saldo de caja: ${esc(usd(d.caja))}</li></ul>
      <p>${Number(d.caja) < 0 ? 'La caja está en negativo: los egresos van por encima de lo cobrado.' : 'La caja está en positivo.'}</p>${ir('/inicio', 'Ver el resumen')}`;
  }
  if (/sin leer|no leida|bandeja|conversacion|sla|respuesta/.test(q)) {
    const d = DATOS.dia;
    if (!d) return `<p>Abre el <b>Dashboard</b> y vuelvo a mirar las cifras del día.</p>${ir('/comercial', 'Abrir el Dashboard')}`;
    const peor = (d.sinLeerPorAsesor || []).slice().sort((a, b) => b.n - a.n)[0];
    return `<p>Hoy hay <b>${int(d.sinLeer)}</b> conversaciones sin leer y <b>${int(d.slaIncumplido)}</b> fuera del tiempo de respuesta.</p>
      ${peor ? `<p>Quien más acumula es ${esc(peor.nombre)}, con ${int(peor.n)}.</p>` : ''}
      <p>El tiempo de respuesta promedio va en ${esc(d.slaPromedio)}.</p>${ir('/bandeja', 'Ir a la bandeja')}`;
  }
  if (/anuncio|meta|ads|publicidad|gastado|invers/.test(q)) {
    const a = DATOS.ads;
    if (!a) return `<p>Abre el <b>Dashboard</b> para que lea la inversión en anuncios.</p>${ir('/comercial', 'Abrir el Dashboard')}`;
    if (a.estado !== 'ok') return `<p>La conexión con Meta está vencida, así que no puedo darte el gasto de hoy. Hay que volver a conectarla en Ajustes.</p>${ir('/ajustes', 'Ir a Ajustes')}`;
    return `<p>Hoy llevas <b>${esc(usd(a.dia))}</b> invertidos y <b>${esc(usd(a.mes))}</b> en lo que va de ${esc(mesNombre(PERIODO).toLowerCase())}.</p>
      <ul><li>Impresiones: ${int(a.impresiones)}</li><li>Coste por conversión: ${esc(usd(a.costePorConversion))}</li></ul>${ir('/comercial', 'Ver el detalle')}`;
  }
  if (/convenio|contrato|firmar|firmado/.test(q)) {
    const c = DATA.contratos;
    if (!c) return `<p>Abre <b>Contratos</b> y te digo cómo van.</p>${ir('/contratos', 'Abrir Contratos')}`;
    const porFirmar = c.filter(x => x.estado === 'ENVIADO').length, firmados = c.filter(x => x.estado === 'FIRMADO').length;
    return `<p>Hay <b>${int(porFirmar)}</b> convenios por firmar y ${int(firmados)} ya firmados, de ${int(c.length)} en total.</p>${ir('/contratos', 'Ver los convenios')}`;
  }
  if (/tarea|pendiente|recordatorio/.test(q)) {
    const t = (DATOS.tareas || []).filter(x => x.estado !== 'hecha');
    return `<p>Quedan <b>${int(t.length)}</b> tareas abiertas; ${int(t.filter(x => x.vence && x.vence < hoyYMD()).length)} están vencidas.</p>${ir('/tareas', 'Ver las tareas')}`;
  }
  return `<p>De eso todavía no tengo dato. Puedo con el resumen del mes, la bandeja y el tiempo de respuesta, la inversión en anuncios, los convenios y las tareas.</p>`;
}

/* =====================================================================================
   Puentes de eventos con los módulos de Ágora
   ===================================================================================== */
const AG_TO_MOD = {dashboard: 'comercial', inbox: 'bandeja', contacts: 'contactos', board: 'oportunidades', settings: 'conexiones', help: 'ayuda'};

window.addEventListener('agora:toast', e => toast(String(e.detail || '')));
window.addEventListener('agora:unread', e => { unread = Number(e.detail) || 0; const b = $('#tb .crumb-here .nav-b'); if (b && R.mod === 'bandeja') b.textContent = int(unread);
  // 2.32.0 · el número de la Bandeja en la barra de abajo del teléfono
  const tab = document.querySelector('#tabbar a.tab-mod[href$="/bandeja"]');
  if (tab) {
    let badge = tab.querySelector('.tab-n');
    if (!badge && unread) {
      badge = document.createElement('b');
      badge.className = 'tab-n';
      tab.append(badge);
    }
    if (badge) {
      badge.hidden = !unread;
      badge.textContent = unread > 99 ? '99+' : String(unread);
      badge.setAttribute('aria-label', `${unread} mensajes sin leer`);
    }
  }
});
window.addEventListener('agora:won-alert', e => { wonPendientes = Number(e.detail?.count) || 0; });
window.addEventListener('agora:goto', e => {
  const d = e.detail || {};
  const mod = AG_TO_MOD[d.view];
  if (!mod || !moduleAllowed(mod)) return;
  if (ws) ws.pendingFilter = d.filter || null;
  closeAll(); go(MODS[mod].path);
});
window.addEventListener('agora:open-conversation', e => {
  const c = e.detail;
  if (!c?.id || !ws) return;
  ws.pendingConversation = c;
  closeAll(); go('/bandeja');
});
window.addEventListener('agora:logout', () => { AGORA_ME = null; AGORA_CONN = []; unread = 0; if (ws) ws.reset(); });
/* Un recordatorio puesto desde un chat se convierte en tarea: la lista se refresca. */
window.addEventListener('agora:reminder', e => {
  const r = e.detail || {};
  DATOS.tareas = null;
  toast(r.quitado ? 'Recordatorio quitado.' : `Recordatorio guardado para ${esc(r.cuando || 'la fecha elegida')}.`);
});

/* ---------- Controles propios del armazón ---------- */
document.addEventListener('change', e => {
  const selector = e.target.closest?.('[data-ventas-anio]');
  if (selector && esPeriodoVentasRegistradas()) ponerPeriodo(selector.value + periodoVisible().slice(4));
});
document.addEventListener('change', e => { if (['profile-sub-account', 'nav-sub-account'].includes(e.target?.id)) { if (!esSuperAdmin() || !e.target.value) { topbar(); return; } abrirCuentaAgencia(e.target.value); } });
document.addEventListener('click', e => {
  const menu = e.target.closest('[data-open-modules], [data-nav-search]');
  if (menu) { moduleMenu(menu); return; }
});
document.addEventListener('click', e => {
  const t = e.target;
  if (t?.closest?.('[data-agora-login]')) { closeAll(); toast('Usa el acceso unificado de Ágora.'); return; }
  if (t?.closest?.('#b-hist')) { historialPop(); return; }
  if (t?.closest?.('#b-notif')) { notifPop(); return; } // 2.20.0
  if (t?.closest?.('#b-ath')) { ayudaPop(); return; }
  if (t?.closest?.('[data-ath-go]')) { cerrarAthena(); return; }
  const mes = t?.closest?.('[data-mes]');
  if (mes) { ponerPeriodo(mes.dataset.mes); return; }
});

/* =====================================================================================
   Arranque de la sesión de Ágora y de la identidad del espacio
   ===================================================================================== */
/* 2.32.0 · Instalar Ágora desde el navegador (sin tienda): en Android con el aviso del sistema; en iPhone, con los pasos de Safari.
   En el teléfono, una vez por persona, un aviso discreto abajo («Ahora no» lo guarda). También en el menú de la cuenta. */
let INST_EVT = null;
const instalada = () => { try { return matchMedia('(display-mode: standalone)').matches || navigator.standalone === true; } catch { return false; } };
const esIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
addEventListener('beforeinstallprompt', e => { e.preventDefault(); INST_EVT = e; setTimeout(() => { if (AVISOS_LISTOS && !modal && instVentana()) return; instAviso(); }, 1500); }); // 2.44.0: la franja del teléfono queda de respaldo
let AVISOS_LISTOS = false; // 2.44.0 · ya pasó la ronda de avisos al entrar (si el navegador ofrece instalar después, se pregunta entonces)
addEventListener('appinstalled', () => { INST_EVT = null; document.getElementById('inst-bar')?.remove(); document.querySelector('.inst-prompt') && closeModal(); try { localStorage.setItem('agora.instalar.no', '1'); } catch {} });
async function instalar() {
  document.getElementById('inst-bar')?.remove();
  if (INST_EVT) { const ev = INST_EVT; INST_EVT = null; ev.prompt(); try { const r = await ev.userChoice; if (r?.outcome === 'accepted') toast('Ágora quedó instalada.'); } catch {} return; }
  const pasos = esIOS()
    ? '<ol class="inst-pasos"><li>Abre Ágora en <b>Safari</b>.</li><li>Toca <b>Compartir</b> (el cuadrado con la flecha hacia arriba).</li><li>Elige <b>«Añadir a pantalla de inicio»</b> y toca <b>Añadir</b>.</li></ol>'
    : '<ol class="inst-pasos"><li>Abre Ágora en <b>Chrome</b> (o Edge).</li><li>Toca el menú <b>⋮</b> (arriba a la derecha).</li><li>Elige <b>«Instalar app»</b> o <b>«Añadir a pantalla de inicio»</b>.</li></ol>';
  openModal(modalHead('Instalar Ágora', 'Sin tienda de aplicaciones: queda en tu pantalla de inicio y se abre como una app.') + `<div class="form">${pasos}<p class="dialog-copy">Se actualiza sola: cada vez que hay una versión nueva, la ves al abrirla.</p><div class="form-ft"><span class="grow"></span><button type="button" class="btn btn-cta" data-close>Entendido</button></div></div>`);
}
function instAviso() {
  try { if (instalada() || !(ME || AGORA_ME) || localStorage.getItem('agora.instalar.no')) return; } catch { return; }
  if (!matchMedia('(max-width: 760px)').matches || document.getElementById('inst-bar') || document.getElementById('vc-bar')) return;
  if (!INST_EVT && !esIOS()) return;
  const b = document.createElement('div'); b.id = 'inst-bar'; b.setAttribute('role', 'region'); b.setAttribute('aria-label', 'Instalar Ágora');
  b.innerHTML = `<span>${icon('download')}Instala Ágora en tu teléfono: se abre como una app, sin tienda.</span><div><button type="button" class="btn btn-sm" data-inst-no>Ahora no</button><button type="button" class="btn btn-sm btn-cta" data-inst-si>Instalar</button></div>`;
  document.body.appendChild(b);
  b.querySelector('[data-inst-si]').onclick = instalar;
  b.querySelector('[data-inst-no]').onclick = () => { b.remove(); try { localStorage.setItem('agora.instalar.no', '1'); } catch {} };
}
/* 2.44.0 · Ventana para instalar (pedido del usuario: «el prompt modal de instalar la app si no la tienen instalada ya»).
   Al entrar, en el ordenador y en el teléfono, si Ágora no está abierta como app y este navegador puede instalarla (ofrece el
   aviso del sistema, o es un iPhone/iPad). Si ya está instalada el navegador no lo ofrece, así que no se pregunta.
   «Ahora no» vale hasta la próxima vez que se entre (sessionStorage); «No volver a preguntar», para siempre en ese equipo. */
function instPuede() {
  try { if (instalada() || !(ME || AGORA_ME) || AGORA_ME?.viendoComo || localStorage.getItem('agora.instalar.no') || sessionStorage.getItem('agora.instalar.preguntado')) return false; } catch { return false; }
  if (navigator.webdriver) { try { if (localStorage.getItem('agora.instalar.auto') !== '1') return false; } catch { return false; } } // pruebas: no tapa las demás
  return !!INST_EVT || esIOS();
}
function instVentana() {
  if (!instPuede() || modal || document.getElementById('vc-bar') || window.AgoraTutorial?.activo()) return false;
  try { sessionStorage.setItem('agora.instalar.preguntado', '1'); } catch {}
  document.getElementById('inst-bar')?.remove();
  const tel = matchMedia('(max-width: 760px)').matches;
  const m = openModal(modalHead('Instala Ágora', tel ? 'Queda en tu pantalla de inicio y se abre como una app, sin tienda.' : 'Queda en tu escritorio y en el menú de inicio, y se abre en su propia ventana.') + `<div class="form" data-pm-no>
    <ul class="inst-ventajas"><li>A pantalla completa, sin la barra del navegador.</li><li>Los avisos llegan aunque la tengas cerrada${esIOS() ? ' (en iPhone, solo instalada)' : ''}.</li><li>Se actualiza sola.</li></ul>
    <div class="form-ft"><button type="button" class="btn" data-close>Ahora no</button><button type="button" class="btn btn-link" data-inst-nunca>No volver a preguntar</button><span class="grow"></span><button type="button" class="btn btn-cta" data-inst-si autofocus>${icon('download')}Instalar</button></div></div>`, {cls: 'modal bio-prompt inst-prompt'});
  m.querySelector('[data-inst-si]').onclick = () => { closeModal(); instalar(); };
  m.querySelector('[data-inst-nunca]').onclick = () => { try { localStorage.setItem('agora.instalar.no', '1'); } catch {} closeModal(); };
  return true;
}
/* 2.32.0 · Acceso biométrico (llave del equipo). Los datos biométricos nunca salen del teléfono: el equipo firma un reto
   del servidor y Ágora comprueba la firma con la llave pública que guardó al activarla. Se activa con la sesión abierta
   (aviso en el teléfono, una vez, o en el menú de la cuenta) y desde ahí ese equipo entra sin clave ni código. */
IC.finger = '<path d="M12 11v3a6 6 0 0 1-1.6 4"/><path d="M8.6 7.7A5 5 0 0 1 17 11v2.6a10 10 0 0 1-.9 4"/><path d="M7 11a5 5 0 0 1 .5-2.2"/><path d="M7 14.2a8 8 0 0 1-.7 3.3"/><path d="M5 8.3a8 8 0 0 1 14.2 1.2"/><path d="M9.8 20.6A9 9 0 0 0 12 15"/>';
const BIO = {
  b64e: b => { let s = ''; new Uint8Array(b).forEach(c => { s += String.fromCharCode(c); }); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); },
  b64d: t => { const s = atob(t.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((t.length + 3) % 4)); return Uint8Array.from(s, c => c.charCodeAt(0)); },
  get: k => { try { return localStorage.getItem('agora.bio.' + k) || ''; } catch { return ''; } },
  set: (k, v) => { try { v ? localStorage.setItem('agora.bio.' + k, v) : localStorage.removeItem('agora.bio.' + k); } catch {} },
  async hay() { try { return !!(window.PublicKeyCredential && PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable && await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable()); } catch { return false; } },
  nombreEquipo() { const ua = navigator.userAgent; const m = /iPhone|iPad|Android|Windows|Mac/.exec(ua); const n = {iPhone: 'iPhone', iPad: 'iPad', Android: 'Teléfono Android', Windows: 'Ordenador Windows', Mac: 'Mac'}[m?.[0]] || 'Este equipo'; return n + ' · ' + new Date().toLocaleDateString('es'); },
  error(x) { const n = x?.name; if (n === 'NotAllowedError' || n === 'AbortError') return 'Se canceló o el equipo no te reconoció.'; if (n === 'InvalidStateError') return 'Este equipo ya tiene el acceso biométrico activado.'; if (n === 'NotSupportedError' || n === 'SecurityError') return 'Este navegador no permite el acceso biométrico aquí.'; return x?.message || 'No se pudo usar el acceso biométrico.'; },
};
async function bioActivar() {
  document.getElementById('bio-bar')?.remove();
  const o = await api('biometria/opciones', {method: 'POST', body: {}});
  const pk = {...o, challenge: BIO.b64d(o.challenge), user: {...o.user, id: BIO.b64d(o.user.id)}, excludeCredentials: (o.excludeCredentials || []).map(c => ({...c, id: BIO.b64d(c.id)}))};
  let c; try { c = await navigator.credentials.create({publicKey: pk}); } catch (x) { throw new Error(BIO.error(x)); }
  const r = c.response, llave = r.getPublicKey?.(), alg = r.getPublicKeyAlgorithm?.();
  if (!llave || !r.getAuthenticatorData) throw new Error('Este navegador es muy antiguo para el acceso biométrico. Actualízalo y vuelve a intentarlo.');
  const d = await api('biometria', {method: 'POST', body: {id: c.id, clientDataJSON: BIO.b64e(r.clientDataJSON), authenticatorData: BIO.b64e(r.getAuthenticatorData()), publicKey: BIO.b64e(llave), alg, nombre: BIO.nombreEquipo()}});
  BIO.set('activa', c.id); BIO.set('no', '');
  return d;
}
async function bioEntrar(recordar = true) {
  const o = await api('biometria/opciones-entrar', {method: 'POST', body: {}});
  let c; try { c = await navigator.credentials.get({publicKey: {...o, challenge: BIO.b64d(o.challenge)}}); } catch (x) { throw new Error(BIO.error(x)); }
  const r = c.response;
  try { return await api('biometria/entrar', {method: 'POST', body: {id: c.id, clientDataJSON: BIO.b64e(r.clientDataJSON), authenticatorData: BIO.b64e(r.authenticatorData), signature: BIO.b64e(r.signature), recordar}}); }
  catch (x) { if (x.status === 401 && /ya no tiene el acceso biométrico/.test(x.message || '')) BIO.set('activa', ''); throw x; }
}
async function bioVentana() {
  const hay = await BIO.hay();
  const pintar = eqs => {
    const mio = BIO.get('activa').slice(-12), aqui = eqs.some(e => e.credencial === mio);
    if (mio && !aqui) BIO.set('activa', '');
    return modalHead('Acceso biométrico', 'Tus datos biométricos nunca salen del equipo: Ágora solo guarda una llave que el equipo usa después de reconocerte.') + `<div class="form" data-pm-no>
      ${eqs.length ? `<ul class="bio-lista">${eqs.map(e => `<li><span>${icon('finger')}<b>${esc(e.nombre)}</b>${e.credencial === mio ? ' <span class="sc sc-ok">Este equipo</span>' : ''}<small>${e.usado ? 'Usada el ' + esc(new Date(String(e.usado).replace(' ', 'T') + 'Z').toLocaleDateString('es-VE', {day: 'numeric', month: 'short', year: 'numeric'})) : 'Sin usar todavía'}</small></span><button type="button" class="btn btn-sm" data-bio-quitar="${e.id}">Quitar</button></li>`).join('')}</ul>` : '<p class="dialog-copy">Todavía no la activaste en ningún equipo.</p>'}
      ${!hay ? '<p class="dialog-copy">Este equipo o este navegador no tiene acceso biométrico disponible.</p>' : ''}
      <p class="fld-err" role="alert"></p>
      <div class="form-ft"><button type="button" class="btn" data-close>Cerrar</button><span class="grow"></span>${hay && !aqui ? `<button type="button" class="btn btn-cta" data-bio-activar>${icon('finger')}Activar en este equipo</button>` : ''}</div></div>`;
  };
  const enlazar = m => {
    const err = m.querySelector('.fld-err');
    m.querySelector('[data-bio-activar]')?.addEventListener('click', async e => { const b = e.currentTarget; busy(b, true, 'Esperando la verificación…'); err.textContent = ''; try { const d = await bioActivar(); toast('Listo: acceso biométrico activado.'); m.innerHTML = pintar(d.equipos); enlazar(m); } catch (x) { busy(b, false); err.textContent = x.message; } });
    m.querySelectorAll('[data-bio-quitar]').forEach(b => b.addEventListener('click', async () => { busy(b, true, 'Quitando…'); try { const d = await api('biometria', {method: 'DELETE', body: {id: Number(b.dataset.bioQuitar)}}); toast('Equipo quitado.'); m.innerHTML = pintar(d.equipos); enlazar(m); } catch (x) { busy(b, false); err.textContent = x.message; } }));
  };
  let d; try { d = await api('biometria'); } catch (x) { toast(x.message); return; }
  const m = openModal(pintar(d.equipos)).querySelector('[role=dialog]'); enlazar(m);
}
/* Cada vez que se entra (al iniciar sesión o al abrir la app) se pregunta, si en este equipo no está activo en ese momento.
   «Ahora no» vale solo hasta la próxima vez que se entre. En el teléfono, o donde se haya pedido desde la entrada (2.50.17), y si el equipo tiene acceso biométrico. */
async function bioAviso() {
  try { if (!ME || AGORA_ME?.viendoComo || ME.viendoComo || sessionStorage.getItem('agora.bio.preguntado')) return false; } catch { return false; }
  let pedido = false; try { pedido = sessionStorage.getItem('agora.bio.pedido') === '1'; } catch { /* modo privado */ } // 2.50.17: lo pidió en la entrada; entonces también se ofrece en la computadora
  if ((!pedido && !matchMedia('(max-width: 760px)').matches) || document.getElementById('vc-bar') || modal) return false;
  if (!await BIO.hay()) return false;
  let eqs; try { eqs = (await api('biometria')).equipos || []; } catch { return false; }
  const mio = BIO.get('activa').slice(-12);
  if (mio && eqs.some(e => e.credencial === mio)) return false;
  if (mio) BIO.set('activa', '');
  try { sessionStorage.setItem('agora.bio.preguntado', '1'); sessionStorage.removeItem('agora.bio.pedido'); } catch {}
  if (modal || !ME) return false;
  const m = openModal(modalHead('Activa el acceso biométrico', 'Entra a Ágora en este equipo con un toque, sin clave ni código.') + `<div class="form" data-pm-no>
    <p class="dialog-copy">Tus datos biométricos no salen del equipo. Se quita desde el menú de tu cuenta.</p>
    <p class="fld-err" role="alert"></p>
    <div class="form-ft"><button type="button" class="btn" data-close>Ahora no</button><span class="grow"></span><button type="button" class="btn btn-cta" data-bio-si autofocus>${icon('finger')}Activar</button></div></div>`, {cls: 'modal bio-prompt'});
  const err = m.querySelector('.fld-err');
  m.querySelector('[data-bio-si]').onclick = async e => { const bt = e.currentTarget; busy(bt, true, 'Esperando la verificación…'); err.textContent = '';
    try { await bioActivar(); closeModal(); toast('Listo: acceso biométrico activado.'); } catch (x) { busy(bt, false); err.textContent = x.message; } };
  return true;
}
/* Un aviso a la vez: en el teléfono primero el acceso biométrico, luego los avisos push y, si no aplica, instalar (ventana). Espera a que termine un tutorial abierto. */
async function esperarAvisos() {
  for (let i = 0; i < 40 && (window.AgoraTutorial?.activo() || modal); i++) await new Promise(r => setTimeout(r, 1500));
}
async function avisosTelefono() {
  await esperarAvisos();
  // 2.34.0 · y los avisos push (teléfono y escritorio). En el ordenador solo se pregunta por los avisos.
  // 2.44.0 · Si no se preguntó nada, la ventana para instalar (ordenador y teléfono); la franja de abajo queda de respaldo en el teléfono.
  try {
    // 2.46.59 · Como el tutorial: con un navegador automatizado no se pregunta solo por la biometría ni los avisos (tapaba las pruebas)
    // salvo agora.avisos.auto. Instalar sigue igual: tiene su propio interruptor (agora.instalar.auto, en instPuede).
    let auto = !navigator.webdriver; if (!auto) { try { auto = localStorage.getItem('agora.avisos.auto') === '1'; } catch { /* modo privado */ } }
    // 2.50.17 · En el ordenador bioAviso solo pregunta si la persona tocó «Acceso biométrico» en la entrada.
    if (!matchMedia('(max-width: 760px)').matches) {
      if (auto && await bioAviso()) { await esperarAvisos(); await pushAviso(); return; }
      if (!auto || !await pushAviso()) instVentana(); return;
    }
    if (!auto) { if (!instVentana()) instAviso(); return; }
    if (await bioAviso()) { await esperarAvisos(); await pushAviso(); return; }
    if (await pushAviso()) return;
    if (!instVentana()) instAviso();
  } finally { AVISOS_LISTOS = true; }
}
/* 2.34.0 · Avisos push (pedido del usuario: «tienen que ser push al móvil y al escritorio también»). Web Push estándar, sin tiendas:
   el navegador entrega una suscripción, el servidor la guarda (push) y manda ahí cada notificación de la campana de esa persona
   (Services/Push::entregar, desde el cron). En iPhone solo funciona con Ágora instalada en la pantalla de inicio. */
IC.bellon = '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/><path d="M4 2C2.8 3.7 2 5.7 2 8"/><path d="M22 8c0-2.3-.8-4.3-2-6"/>';
const PUSH = {
  soporta: () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window,
  iosSinInstalar: () => /iPhone|iPad|iPod/.test(navigator.userAgent) && !navigator.standalone && !matchMedia('(display-mode: standalone)').matches,
  permiso: () => (window.Notification ? Notification.permission : 'denied'),
  async reg() { const r = await navigator.serviceWorker.getRegistration(); if (r) return r; await navigator.serviceWorker.register('/sw.js'); return navigator.serviceWorker.ready; },
  async sub() { try { return await (await PUSH.reg())?.pushManager.getSubscription() || null; } catch { return null; } },
  clave: t => { const b = atob((t + '='.repeat((4 - t.length % 4) % 4)).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from(b, c => c.charCodeAt(0)); },
  async hash(ep) { try { const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(ep)); return [...new Uint8Array(h)].map(x => x.toString(16).padStart(2, '0')).join('').slice(0, 16); } catch { return ''; } },
};
async function pushActivar(pedir = true) {
  if (!PUSH.soporta()) throw new Error(PUSH.iosSinInstalar() ? 'En iPhone, primero instala Ágora en la pantalla de inicio (Compartir → Agregar a inicio) y ábrela desde ahí.' : 'Este navegador no acepta avisos.');
  let p = PUSH.permiso();
  if (p === 'default' && pedir) p = await Notification.requestPermission();
  if (p !== 'granted') throw new Error(p === 'denied' ? 'Los avisos están bloqueados para Ágora en este navegador. Actívalos en los permisos del sitio (el ícono junto a la dirección) y vuelve a intentarlo.' : 'No diste permiso para los avisos.');
  const {clave} = await api('push/clave'), k = PUSH.clave(clave), reg = await PUSH.reg();
  let sub = await reg.pushManager.getSubscription();
  const kv = sub?.options?.applicationServerKey ? new Uint8Array(sub.options.applicationServerKey) : null;
  if (sub && kv && (kv.length !== k.length || kv.some((x, i) => x !== k[i]))) { await sub.unsubscribe().catch(() => {}); sub = null; }
  if (!sub) sub = await reg.pushManager.subscribe({userVisibleOnly: true, applicationServerKey: k});
  const j = sub.toJSON();
  return api('push', {method: 'POST', body: {endpoint: j.endpoint, keys: j.keys, equipo: BIO.nombreEquipo()}});
}
async function pushQuitarEste() {
  const sub = await PUSH.sub(); if (!sub) return;
  try { await api('push', {method: 'DELETE', body: {endpoint: sub.endpoint}}); } catch {}
  await sub.unsubscribe().catch(() => {});
}
function pushPuedeGestionar() {
  return !!ME && !AGORA_ME?.viendoComo && !ME.viendoComo;
}
function pushGuia() {
  if (!PUSH.soporta()) return PUSH.iosSinInstalar()
    ? 'Instala Ágora desde Compartir → Agregar a inicio y ábrela desde su ícono para activar los avisos.'
    : 'Este navegador no acepta avisos.';
  if (PUSH.permiso() === 'denied') return 'Permite las notificaciones de Ágora en los ajustes del sitio junto a la dirección y vuelve a intentarlo.';
  return '';
}
async function pushEquipo(equipos) {
  if (pushGuia() || PUSH.permiso() !== 'granted') return null;
  const sub = await PUSH.sub();
  if (!sub) return null;
  const hash = await PUSH.hash(sub.endpoint);
  return (equipos || (await api('push')).equipos).find(e => e.hash === hash) || null;
}
async function pushProbarEste(equipo, informar) {
  const pruebaId = crypto.randomUUID().replace(/-/g, '');
  let confirmar, espera;
  const resultado = new Promise(resolve => { confirmar = resolve; });
  const recibir = ({data}) => {
    if (data?.type === 'agora-prueba-resultado' && data.id === pruebaId) confirmar(data.mostrado === true);
  };
  navigator.serviceWorker.addEventListener('message', recibir);
  try {
    const r = await api('push/probar', {method: 'POST', body: {equipoId: equipo.id, pruebaId}});
    if (!r.enviados) throw new Error(r.fallos?.[0] || 'No se pudo enviar el aviso de prueba.');
    informar('Esperando confirmación de este equipo…');
    const mostrado = await Promise.race([resultado, new Promise(resolve => {
      espera = setTimeout(() => resolve(null), 12000);
    })]);
    if (mostrado === null) return 'El servicio aceptó la prueba, pero este equipo no confirmó la recepción.';
    if (!mostrado) return 'La prueba llegó, pero el navegador no pudo mostrarla. Revisa los permisos de notificación.';
    return 'El navegador mostró la prueba. Si no viste el aviso o no sonó, revisa los ajustes de notificaciones del sistema.';
  } finally {
    clearTimeout(espera);
    navigator.serviceWorker.removeEventListener('message', recibir);
  }
}
async function pushCampana(panel) {
  const activar = panel.querySelector('[data-ntf-push]');
  const probar = panel.querySelector('[data-ntf-probar]');
  const estado = panel.querySelector('[data-ntf-estado]');
  let equipo = null;
  const pintar = mensaje => {
    const guia = pushGuia();
    activar.hidden = !!equipo || !!guia;
    probar.disabled = !equipo;
    estado.textContent = mensaje || guia || (equipo ? 'Avisos activos en este equipo.' : 'Activa los avisos para enviar una notificación de prueba.');
  };
  panel.querySelector('[data-ntf-ajustes]').onclick = () => { closePop(); pushVentana(); };
  activar.onclick = async () => {
    busy(activar, true, 'Activando…');
    try {
      const {equipos} = await pushActivar();
      equipo = await pushEquipo(equipos);
      if (!equipo) throw new Error('No se pudo confirmar la activación en este equipo.');
      pintar();
      if (panel.isConnected) probar.focus();
    } catch (e) { pintar(e.message); }
    finally { busy(activar, false); }
  };
  probar.onclick = async () => {
    if (!equipo) return;
    busy(probar, true, 'Enviando…');
    estado.textContent = 'Enviando la prueba a este equipo…';
    try {
      estado.textContent = await pushProbarEste(equipo, mensaje => { estado.textContent = mensaje; });
    } catch (e) {
      estado.textContent = e.message;
      equipo = await pushEquipo().catch(() => equipo);
    } finally { busy(probar, false); pintar(estado.textContent); }
  };
  try { equipo = await pushEquipo(); pintar(); }
  catch { pintar('No se pudo comprobar el estado de los avisos.'); }
}
async function pushVentana() {
  const sub = await PUSH.sub(); let mio = sub ? await PUSH.hash(sub.endpoint) : '';
  const pintar = eqs => {
    const aqui = !!mio && eqs.some(e => e.hash === mio) && PUSH.permiso() === 'granted';
    const nota = pushGuia();
    return modalHead('Avisos en este equipo', 'Los mensajes y leads nuevos que te tocan, y lo demás de la campana, llegan a este teléfono o computadora aunque Ágora esté cerrada.') + `<div class="form" data-pm-no>
      ${eqs.length ? `<ul class="bio-lista">${eqs.map(e => `<li><span>${icon('bell')}<b>${esc(e.equipo)}</b>${e.hash === mio ? ' <span class="sc sc-ok">Este equipo</span>' : ''}<small>${e.ultimo ? 'Último aviso el ' + esc(new Date(String(e.ultimo).replace(' ', 'T') + 'Z').toLocaleString('es-VE', {day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit'})) : 'Sin avisos todavía'}</small></span><button type="button" class="btn btn-sm" data-push-quitar="${e.id}">Quitar</button></li>`).join('')}</ul>` : '<p class="dialog-copy">Todavía no recibes avisos en ningún equipo.</p>'}
      ${nota ? `<p class="dialog-copy">${esc(nota)}</p>` : ''}
      <p class="fld-err" role="alert"></p>
      <p class="dialog-copy" data-push-estado role="status">${!aqui && !nota ? 'Activa los avisos en este equipo para probarlos.' : ''}</p>
      <div class="form-ft"><button type="button" class="btn" data-close>Cerrar</button><span class="grow"></span><button type="button" class="btn" data-push-probar${aqui ? '' : ' disabled'}>Probar notificación</button>${PUSH.soporta() && PUSH.permiso() !== 'denied' && !aqui ? `<button type="button" class="btn btn-cta" data-push-activar>${icon('bell')}Activar en este equipo</button>` : ''}</div></div>`;
  };
  let d; try { d = await api('push'); } catch (x) { toast(x.message); return; }
  const m = openModal(pintar(d.equipos)).querySelector('[role=dialog]');
  const repintar = eqs => { m.innerHTML = pintar(eqs); enlazar(eqs); };
  const enlazar = eqs => {
    const err = m.querySelector('.fld-err');
    m.querySelector('[data-push-activar]')?.addEventListener('click', async e => { const b = e.currentTarget; busy(b, true, 'Activando…'); err.textContent = '';
      try { const r = await pushActivar(true); toast('Listo: avisos activados en este equipo.'); const s2 = await PUSH.sub(); mio = s2 ? await PUSH.hash(s2.endpoint) : ''; repintar(r.equipos); } catch (x) { busy(b, false); err.textContent = x.message; } });
    m.querySelector('[data-push-probar]').onclick = async e => {
      const b = e.currentTarget;
      const equipo = eqs.find(item => item.hash === mio);
      if (!equipo) return;
      const estado = m.querySelector('[data-push-estado]');
      busy(b, true, 'Enviando…');
      estado.textContent = 'Enviando la prueba a este equipo…';
      try { estado.textContent = await pushProbarEste(equipo, mensaje => { estado.textContent = mensaje; }); }
      catch (x) { estado.textContent = x.message; }
      finally { busy(b, false); }
    };
    m.querySelectorAll('[data-push-quitar]').forEach(b => b.addEventListener('click', async () => { busy(b, true, 'Quitando…');
      try { const r = await api('push', {method: 'DELETE', body: {id: Number(b.dataset.pushQuitar)}}); const s2 = await PUSH.sub(); if (s2 && !(r.equipos || []).some(x => x.hash === mio)) await s2.unsubscribe().catch(() => {}); toast('Equipo quitado.'); repintar(r.equipos); } catch (x) { busy(b, false); err.textContent = x.message; } }));
  };
  enlazar(d.equipos);
}
/* «Ahora no» pospone la invitación hasta la próxima vez que se abra Ágora. */
let pushInvitacionMostrada = false;
async function pushAviso() {
  if (!pushPuedeGestionar() || !PUSH.soporta() || pushInvitacionMostrada || modal || window.AgoraTutorial?.activo()) return false;
  if (navigator.webdriver) {
    try { if (sessionStorage.getItem('agora.push.preguntado')) return false; } catch { /* modo privado */ }
  }
  if (PUSH.permiso() === 'granted' && (await pushRenovar() || await pushEquipo().catch(() => null))) return false;
  if (!pushPuedeGestionar() || modal || window.AgoraTutorial?.activo()) return false;
  pushInvitacionMostrada = true;
  const guia = pushGuia();
  const m = openModal(modalHead('Activa los avisos', 'Entérate al momento de los mensajes y leads nuevos que te tocan, aunque Ágora esté cerrada.') + `<div class="form" data-pm-no>
    <p class="dialog-copy">${guia || 'También puedes activarlos y probarlos desde la campana de Notificaciones.'}</p>
    <p class="fld-err" role="alert"></p>
    <div class="form-ft"><button type="button" class="btn" data-close>${guia ? 'Entendido' : 'Ahora no'}</button>${guia ? '' : `<span class="grow"></span><button type="button" class="btn btn-cta" data-push-si autofocus>${icon('bell')}Activar</button>`}</div></div>`, {cls: 'modal bio-prompt push-prompt'});
  if (guia) return true;
  const err = m.querySelector('.fld-err');
  m.querySelector('[data-push-si]').onclick = async e => { const bt = e.currentTarget; busy(bt, true, 'Activando…'); err.textContent = '';
    try { await pushActivar(true); closeModal(); toast('Listo: avisos activados en este equipo.'); } catch (x) { busy(bt, false); err.textContent = x.message; } };
  return true;
}
/* 2.46.62 · «A veces no salen»: con el permiso ya dado, este equipo se vuelve a anotar en el servidor al entrar (aunque el teléfono
   muestre antes otra ventana), al volver a Ágora si pasaron 6 h y cuando el navegador cambia la suscripción. Así un equipo que el
   servidor dio de baja, o cuya suscripción cambió, vuelve a recibir avisos sin que la persona tenga que activarlos de nuevo. */
async function pushRenovar(forzar = false) {
  try {
    if (!pushPuedeGestionar() || !PUSH.soporta() || PUSH.permiso() !== 'granted') return false;
    const k = 'agora.push.renovado.' + ME.id; let antes = 0;
    try { antes = Number(localStorage.getItem(k)) || 0; } catch { /* modo privado */ }
    if (!forzar && Date.now() - antes < 6 * 3600e3) return false;
    await pushActivar(false);
    try { localStorage.setItem(k, String(Date.now())); } catch { /* modo privado */ }
    return true;
  } catch { return false; }
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') pushRenovar(); });
/* El trabajador de servicio avisa que llegó algo (la campana se actualiza) o que se tocó un aviso con Ágora abierta (ir sin recargar). */
navigator.serviceWorker?.addEventListener('message', e => {
  const d = e.data || {};
  if (d.type === 'agora-aviso') { NOTIF.enCurso = false; notifCargar(); }
  if (d.type === 'agora-push-renovar') pushRenovar(true);
  if (d.type === 'agora-ir' && typeof d.path === 'string' && /^\/[A-Za-z0-9/_-]{0,120}$/.test(d.path)) go(d.path);
});
/* «Entrar como»: operar con los permisos de la persona de la subcuenta. */
function entrarComo(u) {
  if (!esSuperAdmin()) return;
  const s = openModal(modalHead('Entrar como ' + esc(u.nombre), esc(ROLES_SISTEMA[u.rol]?.l || u.rol)) + `<div class="form"><p class="dialog-copy">Podrás ver y usar los módulos de <b>${esc(u.nombre)}</b> con sus permisos y datos. Cada acción queda registrada a tu nombre en la auditoría. Puedes volver a tu cuenta en cualquier momento. La sesión termina después de 2 horas.</p><p class="fld-err" role="alert"></p><div class="form-ft"><span class="grow"></span><button type="button" class="btn" data-close>Cancelar</button><button type="button" class="btn btn-cta" data-vc-ir>${icon('eye')}Entrar como ${esc(u.nombre)}</button></div></div>`);
  s.querySelector('[data-vc-ir]').onclick = async e => {
    const b = e.currentTarget; busy(b, true, 'Entrando…');
    try { await agoraApi('agency/entrar-como', {method: 'POST', body: {userId: u.id, tenantId: window.agoraWorkspace?.()}}); location.href = '/centro'; }
    catch (x) { busy(b, false); s.querySelector('.fld-err').textContent = x.message; }
  };
}
function vcFranja() {
  const v = AGORA_ME?.viendoComo; let bar = document.getElementById('vc-bar');
  document.body.classList.toggle('viendo-como', !!v);
  if (!v) { bar?.remove(); return; }
  if (!bar) { bar = document.createElement('div'); bar.id = 'vc-bar'; bar.setAttribute('role', 'status'); document.body.prepend(bar); }
  bar.innerHTML = `<span>${icon('eye')}Estás actuando como <b>${esc(v.nombre)}</b> · ${esc(ROLES_SISTEMA[v.rol]?.l || v.rol)} · ${esc(v.subcuenta)}</span><button type="button" class="btn btn-sm" data-vc-salir>Volver a mi cuenta</button>`;
  bar.querySelector('[data-vc-salir]').onclick = async e => {
    const boton = e.currentTarget;
    busy(boton, true, 'Saliendo…');
    try { await agoraApi('entrar-como/salir', {method: 'POST', body: {}}); location.href = '/usuarios'; }
    catch (error) {
      if (error.status === 409) { location.reload(); return; }
      busy(boton, false); toast(error.message);
    }
  };
}
async function bootAgora() {
  if (!AG_READY) return;
  try { AGORA_ME = await agoraApi('me'); } catch { AGORA_ME = null; }
  try { vcFranja(); } catch {}
  if (AGORA_ME?.suspendida) { AGORA_CONN = []; ws?.reset(); return; } // 2.50.7 · solo ve la pantalla de suspensión
  if (AGORA_ME?.claveTemporal && !AGORA_ME.viendoComo) setTimeout(claveCrearModal, 600); // 2.39.0 · entró con una clave temporal
  setTimeout(() => { avisosTelefono().catch(() => {}); }, 4000); // 2.32.0
  setTimeout(() => { pushRenovar(true); }, 2500); // 2.46.62 · cada entrada vuelve a anotar este equipo (si ya dio permiso)
  if (!AGORA_ME) { AGORA_CONN = []; ws?.reset(); return; }
  ws.setProfile(AGORA_ME);
  try {
    const {items, reason} = await agoraApi('workspace/connections');
    AGORA_CONN = Array.isArray(items) ? items : [];
    AGORA_REASON = reason || null;
    ws.setConnections(AGORA_CONN, AGORA_REASON);
  } catch { AGORA_CONN = []; ws.setConnections([]); }
  // En Agencia no hay subcuenta activa: la alerta de ventas se arranca al entrar a una.
  if (!(esSuperAdmin() && AGENCY_CONTEXT)) { try { AG.startWonAlert(); } catch { /* la alerta nunca estorba */ } }
}
/** Cambia al salir o al cambiar de subcuenta: una respuesta pedida con otra época se descarta (`const e = CUENTA_EPOCA; … if (e !== CUENTA_EPOCA) return`). */
var CUENTA_EPOCA = 0;
function resetAccountData() {
  NAV_EPOCH++; GEN++; CUENTA_EPOCA++;
  if(typeof GOV !== 'undefined') GOV={team:null,studio:null};
  if(typeof UI_TEXTS !== 'undefined') UI_TEXTS={global:{},tenant:{}};
  for (const controller of NAV_REQUESTS) controller.abort();
  NAV_REQUESTS.clear();
  disposeAgora(); closeAll(); cerrarAthena(); athLog = [];
  window.dispatchEvent(new Event('agora:account-changing'));
  DATA.reset();
  DATOS = {resumen:null,dia:null,ads:null,eficacia:null,tareas:null,auditoria:null,usuarios:null};
  PERMISOS_CONFIG = null; ESPACIO = null;
  unread = 0; wonPendientes = 0;
  if (ws) { ws.pendingFilter = null; ws.pendingConversation = null; ws.pendingOppTab = null; }
  if (TB) Object.assign(TB, {estado:'vacio',error:'',api:null,carga:null,cfg:{},notas:{}});
  Object.keys(state).forEach(k => delete state[k]);
  Object.assign(state, JSON.parse(JSON.stringify(INITIAL_VIEW_STATE)));
}
async function cambiarSubcuenta(id) {
  if (SWITCHING) return false;
  if (!esSuperAdmin() || !ws || !AGORA_CONN.some(c => String(c.id) === String(id))) { toast('Esta subcuenta no está autorizada para tu usuario.'); return false; }
  SWITCHING = true;
  resetAccountData();
  topbar(); paint(loading());
  try {
    const result = await agoraApi('workspace/active', {method:'POST', body:{connectionId:id}});
    if ((!result || typeof result !== 'object') || result.ok === false || (result.accountId != null && String(result.accountId) !== String(id))) throw new Error('El servidor no confirmó la subcuenta solicitada.');
    // Elegir otra vez la cuenta actual es válido; select solo notifica cambios reales.
    if (String(ws.current()) !== String(id) && !ws.select(id)) throw new Error('No se pudo seleccionar la subcuenta.');
    await bootEspacio();
    const recentKey = 'agency-recent:' + String(ME?.id || '');
    const previous = store.get(recentKey, []);
    store.set(recentKey, [String(id), ...(Array.isArray(previous) ? previous : []).filter(value => String(value) !== String(id))].slice(0,4));
    AGENCY_CONTEXT = false;
    SWITCHING = false;
    await loadUiTexts();
    go('/centro');
    try { AG.startWonAlert(); } catch { /* la navegación no depende del aviso */ }
    toast('Subcuenta activa: ' + (ws.name() || id));
    return true;
  } catch (err) {
    // Una respuesta perdida puede haber activado la cuenta en el servidor: se exige
    // una nueva selección confirmada, sin mostrar datos bajo una identidad dudosa.
    resetAccountData(); AGENCY_CONTEXT = true; SWITCHING = false;
    go('/agencia', {replace:true});
    toast('No se pudo confirmar el acceso. Selecciona la subcuenta para reintentar. ' + err.message);
    return false;
  } finally { SWITCHING = false; }
}
/** El nombre y el logo del cliente, que el SuperAdmin sube desde Usuarios y roles. */
async function bootEspacio() {
  try { ESPACIO = await agoraApi('workspace/branding'); }
  catch { ESPACIO = null; }
}

