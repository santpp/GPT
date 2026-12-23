/* © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt. */
"use strict";
/* Ágora · módulo google. Fuente de public_html/assets/agora-app.js: se edita aquí y luego python3 tools/unir-app.py. */
/* =====================================================================================
   2.50.12 · Google desde la app (pedido del usuario)
   - Agencia → Centro de mando: ID de cliente y secreto de Google (entrada con Google y permiso para usar Meet).
   - Cada subcuenta: su Google Meet, desde Agencia → Subcuenta y desde Ajustes.
   El navegador solo recibe el ID, los 4 últimos del secreto y el correo conectado.
   ===================================================================================== */
async function agenciaGooglePintar(box) {
  if (!box) return;
  let s; try { s = await agoraApi('agency/google'); } catch { box.hidden = true; return; }
  if (!box.isConnected) return;
  const lista = !!s.id;
  box.hidden = false; box.className = 'agency-conn ' + (lista ? 'is-ok' : 'is-none');
  box.innerHTML = `<span class="agency-conn-ic">${icon('lock')}</span>
    <div class="agency-conn-tx"><b>Google</b><span>${lista ? `Entrar con Google ${s.entrada ? 'activado' : 'apagado'} · Google Meet ${s.meet ? 'listo para conectar en cada subcuenta' : 'sin el secreto'}` : 'Para entrar con Google y hacer videollamadas con Google Meet.'}</span></div>
    <div class="agency-conn-acts"><button class="btn btn-sm ${lista ? '' : 'btn-cta'}" type="button" data-google-editar>${lista ? 'Cambiar' : 'Configurar'}</button></div>`;
  box.querySelector('[data-google-editar]').onclick = () => agenciaGoogleEditar(s, () => agenciaGooglePintar(box));
}
function agenciaGoogleEditar(s, listo) {
  const dir = (t, l) => `<div class="goo-dir"><b>${t}</b>${l.map(u => `<div><code>${esc(u)}</code><button type="button" class="btn btn-sm" data-copia="${esc(u)}" aria-label="Copiar ${esc(u)}">Copiar</button></div>`).join('')}</div>`;
  const m = openModal(modalHead('Google', 'Se configura una sola vez para toda la agencia.') + `<form class="form" novalidate>
    <ol class="goo-pasos">
      <li>En <b>console.cloud.google.com</b> crea un proyecto y, en «Clientes», un cliente de tipo <b>Aplicación web</b>.</li>
      <li>Copia estas direcciones en ese cliente:<div class="goo-dirs">${dir('Orígenes de JavaScript', s.origenes)}${dir('URI de redireccionamiento', s.vueltas)}</div></li>
      <li>Para las videollamadas, en «Biblioteca» activa <b>Google Meet REST API</b>.</li>
      <li>Pega aquí los dos datos del cliente:</li>
    </ol>
    <label class="fld">ID de cliente<input name="id" required maxlength="200" autocomplete="off" spellcheck="false" value="${esc(s.id || '')}" placeholder="123456789-abc.apps.googleusercontent.com"></label>
    <label class="fld">Secreto del cliente<input name="secreto" type="password" maxlength="200" autocomplete="new-password" spellcheck="false" placeholder="${s.meet ? 'Guardado, termina en ' + esc(s.final) : 'Solo hace falta para Google Meet'}"></label>
    <label class="bx-check"><input type="checkbox" name="entrada" ${s.id && !s.entrada ? '' : 'checked'}> Mostrar «Google» en la pantalla para entrar. Solo entra quien ya tiene usuario en Ágora con ese correo.</label>
    <p class="fld-err" role="alert"></p>
    <div class="form-ft">${s.id && !s.archivo ? '<button class="btn btn-danger" type="button" data-quitar>Quitar</button>' : ''}<button class="btn" type="button" data-close>Cancelar</button><button class="btn btn-cta" type="submit">Guardar</button></div></form>`, {wide: true});
  const f = m.querySelector('form'), err = f.querySelector('.fld-err');
  m.querySelectorAll('[data-copia]').forEach(b => b.onclick = () => copy(b.dataset.copia));
  const enviar = async (b, body, ok) => {
    err.textContent = ''; busy(b, true, 'Guardando…');
    try { const r = await agoraApi('agency/google', {method: 'PUT', body}); closeModal(); toast(r.aviso || ok); listo(); }
    catch (x) { busy(b, false); err.textContent = x.message; }
  };
  f.onsubmit = e => {
    e.preventDefault();
    const id = f.elements.id.value.trim();
    if (!id) { err.textContent = 'Pega el ID de cliente.'; f.elements.id.focus(); return; }
    enviar(f.querySelector('[type=submit]'), {id, secreto: f.elements.secreto.value.trim(), entrada: f.elements.entrada.checked}, 'Google guardado.');
  };
  f.querySelector('[data-quitar]')?.addEventListener('click', e => {
    const b = e.currentTarget;
    if (!b.dataset.seguro) { b.dataset.seguro = '1'; b.textContent = 'Sí, quitar'; err.textContent = 'Nadie podrá entrar con Google y las videollamadas de todas las subcuentas dejarán de crear salas.'; return; }
    enviar(b, {quitar: true}, 'Google quitado.');
  });
}

/* Videollamadas de una subcuenta. `cuenta` = id desde Agencia; sin él, la subcuenta abierta (Ajustes). */
async function meetPintar(box, cuenta) {
  if (!box) return;
  const ruta = cuenta ? 'agency/accounts/meet' : 'workspace/meet', con = b => cuenta ? {...b, id: cuenta} : b;
  let s; try { s = await agoraApi(ruta + (cuenta ? '?id=' + encodeURIComponent(cuenta) : '')); }
  catch (x) { if (box.isConnected) box.innerHTML = `<p class="bx-help">${esc(x.message)}</p>`; return; }
  if (!box.isConnected) return;
  const estado = s.vencida ? ['La conexión venció', `Vuelve a conectar${s.correo ? ' ' + esc(s.correo) : ''} para seguir creando salas.`]
    : s.modo === 'google' ? ['Conectado con Google', `${s.correo ? esc(s.correo) + '. ' : ''}Cada videollamada crea una sala nueva.`]
    : s.modo === 'fijo' ? ['Enlace fijo', `${esc(s.enlace.replace('https://', ''))}. Todas las videollamadas usan la misma sala.`]
    : ['Sin configurar', 'Conecta la cuenta de Google de la empresa o usa un enlace fijo de Meet.'];
  box.innerHTML = `<div class="meet-est ${s.modo && !s.vencida ? 'is-ok' : ''}"><b>${estado[0]}</b><span>${estado[1]}</span></div>
    ${s.disponible ? '' : `<p class="bx-help">Para conectar con Google, ${s.agencia ? 'primero guarda los datos en Agencia → Centro de mando → Google.' : 'tu agencia tiene que activarlo primero.'} El enlace fijo funciona ya.</p>`}
    <div class="row">${s.disponible ? `<button type="button" class="btn btn-sm ${s.modo === 'google' && !s.vencida ? '' : 'btn-cta'}" data-meet="conectar">${s.modo === 'google' ? 'Conectar otra vez' : 'Conectar con Google'}</button>` : ''}
      <button type="button" class="btn btn-sm" data-meet="fijo">${s.modo === 'fijo' ? 'Cambiar enlace' : 'Usar un enlace fijo'}</button>${s.modo ? '<button type="button" class="btn btn-sm" data-meet="quitar">Quitar</button>' : ''}</div>
    <p class="fld-err" role="alert"></p>`;
  const err = box.querySelector('.fld-err');
  box.querySelector('[data-meet=conectar]')?.addEventListener('click', async e => {
    const b = e.currentTarget; busy(b, true, 'Abriendo Google…');
    try { const r = await agoraApi(ruta, {method: 'PUT', body: con({accion: 'conectar'})}); location.assign(r.ir); }
    catch (x) { busy(b, false); err.textContent = x.message; }
  });
  box.querySelector('[data-meet=quitar]')?.addEventListener('click', () => confirmModal('Quitar Google Meet', 'El botón de videollamada dejará de crear salas en esta subcuenta. Puedes volver a conectarlo cuando quieras.', 'Quitar',
    async () => { await agoraApi(ruta, {method: 'PUT', body: con({accion: 'quitar'})}); toast('Google Meet quitado.'); meetPintar(box, cuenta); }, true));
  box.querySelector('[data-meet=fijo]').onclick = () => {
    const m = openModal(modalHead('Enlace fijo de Google Meet', 'Créalo en meet.google.com con «Nueva reunión → Crear una reunión para más tarde».') + `<form class="form" novalidate>
      <label class="fld">Enlace<input name="enlace" required maxlength="200" autocomplete="off" spellcheck="false" value="${esc(s.modo === 'fijo' ? s.enlace : '')}" placeholder="meet.google.com/abc-defg-hij"></label>
      <p class="bx-help">Todos los clientes reciben la misma sala. Si dos coinciden, tú decides a quién dejas entrar.</p>
      <p class="fld-err" role="alert"></p><div class="form-ft"><button class="btn" type="button" data-close>Cancelar</button><button class="btn btn-cta" type="submit">Guardar</button></div></form>`);
    const f = m.querySelector('form');
    f.onsubmit = async e => { e.preventDefault(); const b = f.querySelector('[type=submit]'); busy(b, true, 'Guardando…');
      try { await agoraApi(ruta, {method: 'PUT', body: con({accion: 'fijo', enlace: f.elements.enlace.value.trim()})}); closeModal(); toast('Enlace guardado.'); meetPintar(box, cuenta); }
      catch (x) { busy(b, false); f.querySelector('.fld-err').textContent = x.message; } };
  };
}
/* Regreso de Google: google.html deja aquí el código y abre Ágora; se entrega una sola vez, con la sesión de quien empezó. */
async function googleTerminar() {
  let d = null;
  try { d = JSON.parse(sessionStorage.getItem('agora.google') || 'null'); sessionStorage.removeItem('agora.google'); } catch { /* sin almacenamiento */ }
  if (!d?.state || !ME) return;
  try {
    const r = await agoraApi('google/conectar', {method: 'POST', body: {code: d.code || '', state: d.state}});
    go(r.vuelve); toast(r.correo ? `Google Meet conectado con ${r.correo}.` : 'Google Meet conectado.');
  } catch (x) { openModal(modalHead('No se conectó Google Meet') + `<p style="margin:0">${esc(x.message)}</p><div class="form-ft"><button class="btn btn-cta" type="button" data-close>Entendido</button></div>`); }
}
