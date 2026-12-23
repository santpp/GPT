/* © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt. */
"use strict";
/* Ágora · módulos buzon y agenda. Fuente de public_html/assets/agora-app.js: se edita aquí y luego python3 tools/unir-app.py. */
/* =====================================================================================
   2.48.0 · Buzón de comunicados y Agenda interna (grupo «Comunicación interna», pedido del usuario).
   -------------------------------------------------------------------------------------
   Buzón: la administración o supervisión publica comunicados para todo el equipo o algunos roles;
   cada quien los ve en Recibidos y quien publica ve cuántos lo leyeron (Enviados).
   Agenda: reuniones del equipo de la subcuenta, con invitados, respuesta y aviso 15 min antes.
   Servidor: Controllers/Buzon.php (workspace/buzon*) y Controllers/Agenda.php (workspace/agenda*).
   Nacen apagados: la agencia los enciende por subcuenta (Agencia → Subcuenta → Módulos).
   ===================================================================================== */
const VIENDO_COMO = () => !!(AGORA_ME?.viendoComo || ME?.viendoComo);
const BUZON = {datos: null, pestana: 'recibidos'};
const BZ_ROLES = {ADMIN: 'Administración', SUPERVISOR: 'Supervisión', EJECUTIVO: 'Ejecutivos', REMITENTE: 'Remitentes', CONSULTA: 'Consulta', USUARIO: 'Usuarios', VISOR: 'Visores'};
const bzFecha = iso => { try { const d = new Date(iso); return chatCuando(iso) + (d.toDateString() === new Date().toDateString() ? '' : ' · ' + chatHora(iso)); } catch { return ''; } };
const bzPara = p => p === 'todos' ? 'Todo el equipo' : (p || []).map(r => BZ_ROLES[r] || r).join(', ');

async function bzCargar() {
  const d = await agoraApi('workspace/buzon');
  BUZON.datos = d; BUZON_SIN_LEER = d.sinLeer || 0;
  if (!d.puedePublicar && !d.enviados.length) BUZON.pestana = 'recibidos';
}
function bzItem(c, enviado) {
  const nuevo = !enviado && !c.leido;
  return `<li><button type="button" class="bz-it ${nuevo ? 'is-nuevo' : ''} ${c.importancia === 'alta' ? 'is-alta' : ''}" data-bz="${c.id}" data-bz-env="${enviado ? 1 : 0}">
    <span class="bz-ic" aria-hidden="true">${icon('megafono')}</span>
    <span class="bz-tx"><span class="bz-t">${nuevo ? '<span class="bz-punto" aria-label="Sin leer"></span>' : ''}${esc(c.titulo)}${c.importancia === 'alta' ? ' <span class="sc sc-warn">Importante</span>' : ''}</span>
      <span class="bz-ex">${esc(String(c.cuerpo).replace(/\s+/g, ' ').slice(0, 160))}</span>
      <span class="bz-meta">${enviado ? `Para ${esc(bzPara(c.para))} · Leído por ${c.leidos} de ${c.destinatarios}` : esc(c.autor)}</span></span>
    <span class="bz-f">${esc(chatCuando(c.fecha))}</span></button></li>`;
}
function bzLista() {
  const d = BUZON.datos, env = BUZON.pestana === 'enviados', l = env ? d.enviados : d.recibidos;
  if (!l.length) return `<div class="panel bz-vacio"><span class="bz-vacio-ic" aria-hidden="true">${icon(env ? 'megafono' : 'buzon')}</span>
    <h2>${env ? 'Aún no publicas comunicados' : 'Tu buzón está al día'}</h2>
    <p>${env ? 'Lo que publiques aparece aquí con cuántas personas lo leyeron.' : 'Cuando la administración publique un comunicado para ti, llegará aquí y a la campana.'}</p>
    ${d.puedePublicar ? '<button class="btn btn-cta" type="button" data-bz-nuevo>Nuevo comunicado</button>' : ''}</div>`;
  return `<ul class="bz-lista" role="list">${l.map(c => bzItem(c, env)).join('')}</ul>`;
}
function bzVer(id, enviado) {
  const d = BUZON.datos, c = (enviado ? d.enviados : d.recibidos).find(x => x.id === id) || d.recibidos.find(x => x.id === id) || d.enviados.find(x => x.id === id);
  if (!c) { toast('Ese comunicado ya no está disponible.'); return; }
  const puedeRetirar = !VIENDO_COMO() && (c.propio || d.puedeRetirar);
  const s = openModal(modalHead(esc(c.titulo), `${esc(c.autor)} · ${esc(bzFecha(c.fecha))}`) + `<div class="bz-cuerpo">
    ${c.importancia === 'alta' ? '<p><span class="sc sc-warn">Importante</span></p>' : ''}<div class="bz-texto">${chatTexto(c.cuerpo).replace(/\n/g, '<br>')}</div>
    <p class="bz-meta">Para ${esc(bzPara(c.para))}${c.destinatarios != null ? ` · Leído por ${c.leidos} de ${c.destinatarios}` : ''}</p></div>
    <div class="form-ft">${puedeRetirar ? '<button class="btn" type="button" data-bz-retirar>Retirar comunicado</button>' : ''}<button class="btn btn-cta" type="button" data-close>Cerrar</button></div>`, {wide: true});
  s.querySelector('[data-bz-retirar]')?.addEventListener('click', async e => {
    if (!confirm('¿Retirar este comunicado? Deja de verse para todo el equipo.')) return;
    busy(e.currentTarget, true, 'Retirando…');
    try { await agoraApi('workspace/buzon', {method: 'DELETE', body: {id: c.id}}); closeModal(); toast('Comunicado retirado.'); await bzCargar(); paint(V.buzon.render()); }
    catch (err) { busy(e.currentTarget, false); toast(err.message); }
  });
  if (!enviado && !c.leido && !VIENDO_COMO()) {
    agoraApi('workspace/buzon/leido', {method: 'POST', body: {id: c.id}}).then(() => {
      c.leido = new Date().toISOString(); BUZON.datos.sinLeer = BUZON_SIN_LEER = Math.max(0, BUZON_SIN_LEER - 1);
      NOTIF.items?.forEach?.(n => { if (n.enlace === '/buzon/' + c.id) n.leida = true; });
      const b = document.querySelector(`[data-bz="${c.id}"]`); b?.classList.remove('is-nuevo'); b?.querySelector('.bz-punto')?.remove();
      internoContar();
    }).catch(() => {});
  }
}
function bzNuevo() {
  const roles = BUZON.datos.roles || Object.keys(BZ_ROLES);
  const s = openModal(modalHead('Nuevo comunicado', 'Llega al buzón y a la campana de cada persona.') + `<form class="form" novalidate data-bz-form>
    <label class="fld">Título<input name="titulo" maxlength="160" required autofocus></label>
    <label class="fld">Mensaje<textarea name="cuerpo" rows="6" maxlength="4000" required></textarea></label>
    <fieldset class="fld bz-para"><legend>Para</legend>
      <label class="chk"><input type="radio" name="para" value="todos" checked> Todo el equipo</label>
      <label class="chk"><input type="radio" name="para" value="roles"> Solo algunos roles</label>
      <div class="bz-roles" hidden>${roles.map(r => `<label class="chk"><input type="checkbox" name="rol" value="${esc(r)}"> ${esc(BZ_ROLES[r] || r)}</label>`).join('')}</div></fieldset>
    <label class="chk"><input type="checkbox" name="alta"> Marcar como importante</label>
    <p class="fld-err" role="alert"></p>
    <div class="form-ft"><button class="btn" type="button" data-close>Cancelar</button><button class="btn btn-cta" type="submit">Publicar</button></div></form>`, {wide: true});
  const f = s.querySelector('form'), err = f.querySelector('.fld-err');
  f.addEventListener('change', () => { f.querySelector('.bz-roles').hidden = f.para.value !== 'roles'; });
  f.addEventListener('submit', async e => {
    e.preventDefault(); err.textContent = '';
    const titulo = f.titulo.value.trim(), cuerpo = f.cuerpo.value.trim();
    const para = f.para.value === 'todos' ? 'todos' : [...f.querySelectorAll('[name=rol]:checked')].map(x => x.value);
    if (!titulo) { err.textContent = 'Escribe un título.'; f.titulo.focus(); return; }
    if (!cuerpo) { err.textContent = 'Escribe el mensaje.'; f.cuerpo.focus(); return; }
    if (para !== 'todos' && !para.length) { err.textContent = 'Elige al menos un rol.'; return; }
    const b = f.querySelector('[type=submit]'); busy(b, true, 'Publicando…');
    try {
      const r = await agoraApi('workspace/buzon', {method: 'POST', body: {titulo, cuerpo, para, importancia: f.alta.checked ? 'alta' : 'normal'}});
      closeModal(); toast(`Comunicado publicado para ${r.comunicado.destinatarios} ${r.comunicado.destinatarios === 1 ? 'persona' : 'personas'}.`);
      BUZON.pestana = 'enviados'; await bzCargar(); paint(V.buzon.render());
    } catch (x) { busy(b, false); err.textContent = x.message; }
  });
}
V.buzon = {
  need: () => bzCargar(),
  render() {
    const d = BUZON.datos;
    const acts = d?.puedePublicar ? `<button class="btn btn-cta" type="button" data-bz-nuevo>${icon('plus')}Nuevo comunicado</button>` : '';
    const cabeza = head('Comunicación interna', MODS.buzon.name, '', acts);
    if (!d) return cabeza + loading();
    const tabs = d.puedePublicar || d.enviados.length
      ? seg('bz', [['recibidos', 'Recibidos', d.sinLeer || null], ['enviados', 'Enviados']], BUZON.pestana, 'Comunicados') : '';
    return cabeza + `<div class="bz" data-bz-raiz>${tabs}${bzLista()}</div>`;
  },
  mounted(root) {
    const r = root.querySelector('[data-bz-raiz]'); if (!r) return;
    root.addEventListener('click', e => {
      if (e.target.closest('[data-bz-nuevo]')) { bzNuevo(); return; }
      const sb = e.target.closest('[data-seg="bz"] .seg-b'); if (sb) { BUZON.pestana = sb.dataset.v; paint(V.buzon.render()); return; }
      const it = e.target.closest('[data-bz]'); if (it) bzVer(Number(it.dataset.bz), it.dataset.bzEnv === '1');
    });
    if (R.comunicado) { const id = R.comunicado; R.comunicado = 0; bzVer(id, !BUZON.datos.recibidos.some(c => c.id === id)); }
  },
};

/* ------------------------------------------------------------------ Agenda ------------------------------------------------------------------ */
const AGENDA = {datos: null, vista: 'semana', semana: null, rango: ''};
const agLunes = d => { const x = new Date(d); x.setHours(0, 0, 0, 0); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; };
const agDias = n => 864e5 * n;
const agHora = iso => new Date(iso).toLocaleTimeString('es-VE', {hour: 'numeric', minute: '2-digit'});
const agFechaLarga = iso => new Date(iso).toLocaleDateString('es-VE', {weekday: 'long', day: 'numeric', month: 'long'});
const agDosDig = n => String(n).padStart(2, '0');
const agFechaInput = d => `${d.getFullYear()}-${agDosDig(d.getMonth() + 1)}-${agDosDig(d.getDate())}`;
const agHoraInput = d => `${agDosDig(d.getHours())}:${agDosDig(d.getMinutes())}`;
const AG_RESP = {si: ['Asistirá', 'sc-ok'], no: ['No asistirá', 'sc-bad'], pendiente: ['Sin responder', 'sc-gray']};

async function agCargar() {
  if (!AGENDA.semana) AGENDA.semana = agLunes(new Date());
  const desde = AGENDA.vista === 'semana' ? AGENDA.semana : (() => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; })();
  const hasta = new Date(desde.getTime() + agDias(AGENDA.vista === 'semana' ? 7 : 31));
  AGENDA.datos = await agoraApi(`workspace/agenda?desde=${encodeURIComponent(desde.toISOString())}&hasta=${encodeURIComponent(hasta.toISOString())}`);
  AGENDA.desde = desde;
}
function agChip(r) {
  const c = r.estado === 'cancelada';
  return `<button type="button" class="ag-chip ${c ? 'is-cancelada' : ''} ${r.miRespuesta === 'pendiente' ? 'is-pend' : ''}" data-ag="${r.id}">
    <span class="ag-chip-h">${esc(agHora(r.inicio))} – ${esc(agHora(r.fin))}</span><span class="ag-chip-t">${esc(r.titulo)}</span>
    ${c ? '<span class="sc sc-bad">Cancelada</span>' : r.miRespuesta === 'pendiente' ? '<span class="sc sc-warn">Responder</span>' : ''}</button>`;
}
function agSemana() {
  const hoy = new Date().toDateString();
  return `<div class="ag-semana">${Array.from({length: 7}, (_, i) => {
    const d = new Date(AGENDA.desde.getTime() + agDias(i)); d.setHours(0, 0, 0, 0);
    const del = AGENDA.datos.reuniones.filter(r => new Date(r.inicio).toDateString() === d.toDateString());
    return `<section class="ag-dia ${d.toDateString() === hoy ? 'is-hoy' : ''}" aria-label="${esc(d.toLocaleDateString('es-VE', {weekday: 'long', day: 'numeric', month: 'long'}))}">
      <header><span class="ag-dia-n">${esc(d.toLocaleDateString('es-VE', {weekday: 'short'}).replace('.', ''))}</span><b>${d.getDate()}</b></header>
      <div class="ag-dia-l">${del.map(agChip).join('') || '<span class="ag-libre">Libre</span>'}</div></section>`;
  }).join('')}</div>`;
}
function agProximas() {
  const l = AGENDA.datos.reuniones.filter(r => new Date(r.fin) > new Date());
  if (!l.length) return agVacio('No tienes reuniones en los próximos 30 días');
  let dia = '';
  return `<div class="panel ag-prox">${l.map(r => {
    const k = new Date(r.inicio).toDateString(), t = k !== dia ? `<h3 class="ag-prox-d">${esc(chatDia(r.inicio))}</h3>` : ''; dia = k;
    return t + agChip(r);
  }).join('')}</div>`;
}
const agVacio = t => `<div class="panel bz-vacio"><span class="bz-vacio-ic" aria-hidden="true">${icon('agenda')}</span><h2>${esc(t)}</h2>
  <p>Las reuniones a las que te inviten aparecen aquí y te avisamos 15 minutos antes.</p>${AGENDA.datos?.puedeCrear ? '<button class="btn btn-cta" type="button" data-ag-nueva>Nueva reunión</button>' : ''}</div>`;
async function agRecargar() { await agCargar(); paint(V.agenda.render()); }
function agVer(id) {
  const r = AGENDA.datos.reuniones.find(x => x.id === id);
  if (!r) { toast('Esa reunión no está en este período.'); return; }
  const inv = r.invitados.map(i => `<li><span>${esc(i.nombre)}</span><span class="sc ${AG_RESP[i.respuesta][1]}">${AG_RESP[i.respuesta][0]}</span></li>`).join('');
  const responder = r.estado === 'programada' && r.miRespuesta && !VIENDO_COMO()
    ? `<div class="ag-resp" role="group" aria-label="Tu respuesta"><button class="btn ${r.miRespuesta === 'si' ? 'is-on' : ''}" type="button" data-ag-resp="si" aria-pressed="${r.miRespuesta === 'si'}">Asistiré</button><button class="btn ${r.miRespuesta === 'no' ? 'is-on' : ''}" type="button" data-ag-resp="no" aria-pressed="${r.miRespuesta === 'no'}">No asistiré</button></div>` : '';
  const s = openModal(modalHead(esc(r.titulo), `${esc(agFechaLarga(r.inicio))} · ${esc(agHora(r.inicio))} – ${esc(agHora(r.fin))}`) + `<div class="ag-det">
    ${r.estado === 'cancelada' ? `<p><span class="sc sc-bad">Cancelada</span>${r.motivo ? ' ' + esc(r.motivo) : ''}</p>` : ''}
    <dl><dt>Organiza</dt><dd>${esc(r.organizador)}</dd>${r.lugar ? `<dt>Lugar</dt><dd>${esc(r.lugar)}</dd>` : ''}
    ${r.enlace ? `<dt>Enlace</dt><dd><a class="btn btn-sm btn-tint" href="${esc(r.enlace)}" target="_blank" rel="noopener noreferrer">Unirse a la reunión</a></dd>` : ''}</dl>
    ${r.descripcion ? `<p class="ag-desc">${esc(r.descripcion).replace(/\n/g, '<br>')}</p>` : ''}
    <h3>Invitados</h3>${inv ? `<ul class="ag-inv" role="list">${inv}</ul>` : '<p class="bz-meta">Sin invitados.</p>'}${responder}</div>
    <div class="form-ft">${r.puedeCancelar ? '<button class="btn" type="button" data-ag-cancelar>Cancelar reunión</button>' : ''}${r.puedeEditar ? '<button class="btn" type="button" data-ag-editar>Editar</button>' : ''}<button class="btn btn-cta" type="button" data-close>Cerrar</button></div>`, {wide: true});
  s.addEventListener('click', async e => {
    const b = e.target.closest('[data-ag-resp]');
    if (b) {
      busy(b, true, 'Guardando…');
      try { await agoraApi('workspace/agenda/respuesta', {method: 'POST', body: {id: r.id, respuesta: b.dataset.agResp}}); closeModal(); toast(b.dataset.agResp === 'si' ? 'Confirmaste tu asistencia.' : 'Avisamos que no asistirás.'); await agRecargar(); }
      catch (x) { busy(b, false); toast(x.message); }
      return;
    }
    if (e.target.closest('[data-ag-editar]')) { agForm(r); return; }
    if (e.target.closest('[data-ag-cancelar]')) {
      const motivo = prompt('¿Cancelar la reunión? Escribe el motivo (opcional). Avisamos a los invitados.', '');
      if (motivo === null) return;
      try { await agoraApi('workspace/agenda', {method: 'DELETE', body: {id: r.id, motivo: motivo.trim()}}); closeModal(); toast('Reunión cancelada.'); await agRecargar(); }
      catch (x) { toast(x.message); }
    }
  });
}
function agForm(r = null) {
  const eq = (AGENDA.datos.equipo || []).filter(p => p.id !== AGENDA.datos.yo), sel = new Set((r?.invitados || []).map(i => i.id));
  const ini = r ? new Date(r.inicio) : (() => { const d = new Date(); d.setMinutes(0, 0, 0); d.setHours(d.getHours() + 1); return d; })();
  const fin = r ? new Date(r.fin) : new Date(ini.getTime() + 36e5);
  const s = openModal(modalHead(r ? 'Editar reunión' : 'Nueva reunión', r ? 'Si cambias la hora, los invitados vuelven a confirmar.' : 'Los invitados reciben el aviso en la campana.') + `<form class="form" novalidate>
    <label class="fld">Título<input name="titulo" maxlength="160" required value="${esc(r?.titulo || '')}" autofocus></label>
    <div class="ag-fechas"><label class="fld">Día<input name="dia" type="date" required value="${agFechaInput(ini)}"></label>
      <label class="fld">Empieza<input name="hi" type="time" required value="${agHoraInput(ini)}"></label>
      <label class="fld">Termina<input name="hf" type="time" required value="${agHoraInput(fin)}"></label></div>
    <label class="fld">Lugar (opcional)<input name="lugar" maxlength="160" value="${esc(r?.lugar || '')}" placeholder="Sala, oficina o «En línea»"></label>
    <label class="fld">Enlace de la videollamada (opcional)<input name="enlace" type="url" maxlength="300" value="${esc(r?.enlace || '')}" placeholder="https://"></label>
    <label class="fld">Descripción (opcional)<textarea name="descripcion" rows="3" maxlength="2000">${esc(r?.descripcion || '')}</textarea></label>
    <fieldset class="fld ag-invitar"><legend>Invitados <span class="bz-meta" data-ag-n></span></legend>
      ${eq.length > 6 ? '<input type="search" class="ag-buscar" placeholder="Buscar en el equipo" aria-label="Buscar en el equipo">' : ''}
      ${eq.length ? `<label class="chk ag-todos"><input type="checkbox" data-ag-todos> Todo el equipo</label><div class="ag-gente">${eq.map(p => `<label class="chk" data-ag-p="${esc(p.nombre.toLowerCase())}"><input type="checkbox" name="inv" value="${p.id}" ${sel.has(p.id) ? 'checked' : ''}> ${esc(p.nombre)} <span class="bz-meta">${esc(BZ_ROLES[p.rol] || p.rol)}</span></label>`).join('')}</div>` : '<p class="bz-meta">No hay otras personas activas en la subcuenta.</p>'}</fieldset>
    <p class="fld-err" role="alert"></p>
    <div class="form-ft"><button class="btn" type="button" data-close>Cancelar</button><button class="btn btn-cta" type="submit">${r ? 'Guardar cambios' : 'Crear reunión'}</button></div></form>`, {wide: true});
  const f = s.querySelector('form'), err = f.querySelector('.fld-err');
  const contar = () => { const n = f.querySelectorAll('[name=inv]:checked').length; f.querySelector('[data-ag-n]').textContent = n ? `· ${n}` : ''; };
  contar();
  f.addEventListener('change', e => {
    if (e.target.matches('[data-ag-todos]')) f.querySelectorAll('[name=inv]').forEach(x => { if (!x.closest('[hidden]')) x.checked = e.target.checked; });
    contar();
  });
  f.querySelector('.ag-buscar')?.addEventListener('input', e => { const q = e.target.value.trim().toLowerCase(); f.querySelectorAll('[data-ag-p]').forEach(l => { l.hidden = !!q && !l.dataset.agP.includes(q); }); });
  f.addEventListener('submit', async e => {
    e.preventDefault(); err.textContent = '';
    const titulo = f.titulo.value.trim();
    if (!titulo) { err.textContent = 'Escribe un título.'; f.titulo.focus(); return; }
    const i = new Date(`${f.dia.value}T${f.hi.value}`), t = new Date(`${f.dia.value}T${f.hf.value}`);
    if (isNaN(i) || isNaN(t)) { err.textContent = 'Revisa el día y las horas.'; return; }
    if (t <= i) { err.textContent = 'La reunión debe terminar después de empezar.'; f.hf.focus(); return; }
    const enlace = f.enlace.value.trim();
    if (enlace && !/^https:\/\//i.test(enlace)) { err.textContent = 'El enlace debe empezar con https://'; f.enlace.focus(); return; }
    const body = {titulo, inicio: i.toISOString(), fin: t.toISOString(), lugar: f.lugar.value.trim(), enlace, descripcion: f.descripcion.value.trim(),
      invitados: [...f.querySelectorAll('[name=inv]:checked')].map(x => Number(x.value))};
    if (r) Object.assign(body, {id: r.id, version: r.version});
    const b = f.querySelector('[type=submit]'); busy(b, true, 'Guardando…');
    try {
      const res = await agoraApi('workspace/agenda', {method: r ? 'PUT' : 'POST', body});
      closeModal();
      toast(res.choques?.length ? `Guardada. Ojo: ${res.choques.slice(0, 3).join(', ')} ${res.choques.length === 1 ? 'tiene' : 'tienen'} otra reunión a esa hora.` : r ? 'Reunión actualizada.' : 'Reunión creada.');
      AGENDA.semana = agLunes(i); if (AGENDA.vista === 'semana') AGENDA.desde = AGENDA.semana;
      await agRecargar();
    } catch (x) { busy(b, false); err.textContent = x.message; }
  });
}
V.agenda = {
  need: () => agCargar(),
  render() {
    const d = AGENDA.datos;
    const acts = d?.puedeCrear ? `<button class="btn btn-cta" type="button" data-ag-nueva>${icon('plus')}Nueva reunión</button>` : '';
    const cabeza = head('Comunicación interna', MODS.agenda.name, '', acts);
    if (!d) return cabeza + loading();
    const fin = new Date(AGENDA.desde.getTime() + agDias(6));
    const rango = `${AGENDA.desde.toLocaleDateString('es-VE', {day: 'numeric', month: 'short'})} – ${fin.toLocaleDateString('es-VE', {day: 'numeric', month: 'short', year: 'numeric'})}`;
    const nav = AGENDA.vista === 'semana' ? `<div class="ag-nav"><button class="btn btn-sm" type="button" data-ag-mover="-1" aria-label="Semana anterior">‹</button>
      <button class="btn btn-sm" type="button" data-ag-hoy>Hoy</button><button class="btn btn-sm" type="button" data-ag-mover="1" aria-label="Semana siguiente">›</button><b class="ag-rango">${esc(rango)}</b></div>` : '';
    const sinNada = AGENDA.vista === 'semana' && !d.reuniones.length;
    return cabeza + `<div class="ag-agenda" data-ag-raiz><div class="ag-barra">${seg('ag', [['semana', 'Semana'], ['proximas', 'Próximas']], AGENDA.vista, 'Vista de la agenda')}${nav}</div>
      ${AGENDA.vista === 'semana' ? agSemana() + (sinNada ? `<p class="bz-meta ag-nota">Sin reuniones esta semana.</p>` : '') : agProximas()}</div>`;
  },
  mounted(root) {
    if (!root.querySelector('[data-ag-raiz]')) return;
    root.addEventListener('click', async e => {
      if (e.target.closest('[data-ag-nueva]')) { agForm(); return; }
      const sb = e.target.closest('[data-seg="ag"] .seg-b');
      if (sb) { AGENDA.vista = sb.dataset.v; await agRecargar(); return; }
      const mv = e.target.closest('[data-ag-mover]');
      if (mv) { AGENDA.semana = new Date(AGENDA.semana.getTime() + agDias(7 * Number(mv.dataset.agMover))); AGENDA.semana = agLunes(new Date(AGENDA.semana.getTime() + 36e5 * 12)); await agRecargar(); return; }
      if (e.target.closest('[data-ag-hoy]')) { AGENDA.semana = agLunes(new Date()); await agRecargar(); return; }
      const it = e.target.closest('[data-ag]'); if (it) agVer(Number(it.dataset.ag));
    });
    if (R.reunion) {
      const id = R.reunion; R.reunion = 0;
      agoraApi(`workspace/agenda?id=${id}`).then(x => {
        const r = x.reuniones?.[0]; if (!r) { toast('Esa reunión ya no está disponible.'); return; }
        if (!AGENDA.datos.reuniones.some(y => y.id === r.id)) AGENDA.datos.reuniones.push(r);
        agVer(r.id);
      }).catch(x => toast(x.message));
    }
  },
};

/* Contador del Buzón en la barra: comunicados sin leer (avisos de la campana de tipo «buzon»). */
function internoContar() {
  const n = (typeof NOTIF !== 'undefined' && Array.isArray(NOTIF.items)) ? NOTIF.items.filter(x => x.tipo === 'buzon' && !x.leida).length : BUZON_SIN_LEER;
  BUZON_SIN_LEER = n;
  document.querySelectorAll('[data-buzon-n]').forEach(b => { b.textContent = n > 99 ? '99+' : String(n); b.hidden = !n; });
}
