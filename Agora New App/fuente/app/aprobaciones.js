/* © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt. */
"use strict";
/* Ágora · módulo aprobaciones. Fuente de public_html/assets/agora-app.js: se edita aquí y luego python3 tools/unir-app.py. */
/* 2.50.14 · Aprobaciones (idea del colega): el equipo pide un descuento especial, un permiso, una tarea u otra cosa
   y supervisión o administración responde. Servidor: Controllers/Aprobaciones.php. Nace apagado: lo enciende la agencia. */
const APR = {datos: null, pestana: '', pedido: false};
const APR_ESTADO = {pendiente: ['Pendiente', 'sc-warn'], aprobada: ['Aprobada', 'sc-ok'], rechazada: ['Rechazada', 'sc-bad'], retirada: ['Retirada', 'sc-gray']};
const APR_AYUDA = {descuento: 'Descuento en la mensualidad de diciembre', permiso: 'Permiso para una cita médica', tarea: 'Preparar las listas del curso', otro: 'Cambiar el horario de atención'};
const aprDia = d => { const [a, m, x] = String(d || '').split('-').map(Number); return a ? new Date(a, m - 1, x).toLocaleDateString('es-VE', {day: 'numeric', month: 'short'}).replace('.', '') : ''; };
const aprMonto = (n, m) => `${{USD: 'US$', VES: 'Bs', EUR: '€'}[m] || m} ${Number(n || 0).toLocaleString('es-VE', {minimumFractionDigits: 2, maximumFractionDigits: 2})}`;
const aprNumero = v => { const t = String(v || '').replace(/\s/g, ''); return t ? Number(/,\d{1,2}$/.test(t) || /^[1-9]\d{0,2}(\.\d{3})+$/.test(t) ? t.replace(/\./g, '').replace(',', '.') : t.replace(/,/g, '')) : NaN; };
const aprListas = () => { const d = APR.datos; return {recibidas: d.recibidas, enviadas: d.enviadas, todas: d.todas || []}; };

async function aprCargar() {
  const d = APR.datos = await agoraApi('workspace/aprobaciones'); APR_PENDIENTES = d.porAprobar;
  if (!APR.pestana || APR.pestana === 'todas' && !d.todas) APR.pestana = d.puedeAprobar ? 'recibidas' : 'enviadas';
}
function aprItem(s) {
  const [e, c] = APR_ESTADO[s.estado] || APR_ESTADO.pendiente, pend = s.estado === 'pendiente', d = s.datos;
  const que = s.tipo === 'descuento' ? `${d.cliente} · ${aprMonto(d.monto, d.moneda)} → ${aprMonto(d.final, d.moneda)}` : s.tipo === 'permiso' ? `Del ${aprDia(d.desde)} al ${aprDia(d.hasta)}` : s.detalle.replace(/\s+/g, ' ').slice(0, 160);
  return `<li><button type="button" class="bz-it" data-apr="${s.id}"><span class="bz-ic" aria-hidden="true">${icon({descuento: 'invoice', permiso: 'agenda', tarea: 'check'}[s.tipo] || 'aprob')}</span>
    <span class="bz-tx"><span class="bz-t">${esc(s.titulo)} <span class="sc ${c}">${e}</span>${pend && ['urgente', 'alta'].includes(s.prioridad) ? ` <span class="sc sc-bad">${esc(s.prioridadNombre)}</span>` : ''}</span>
      ${que ? `<span class="bz-ex">${esc(que)}</span>` : ''}<span class="bz-meta">${esc(s.tipoNombre)} · ${s.mia ? `Para ${esc(s.aprobador)}` : `De ${esc(s.solicitante)}`}</span></span>
    <span class="bz-f">${pend ? (s.vencida ? `<b class="apr-venc">Venció el ${esc(aprDia(s.vence))}</b>` : `Vence el ${esc(aprDia(s.vence))}`) : esc(chatCuando(s.resuelto || s.fecha))}</span></button></li>`;
}
function aprLista() {
  const l = aprListas()[APR.pestana];
  if (l.length) return `<ul class="bz-lista" role="list">${l.map(aprItem).join('')}</ul>`;
  const [t, x] = {recibidas: ['Nada por aprobar', 'Cuando alguien del equipo te pida un descuento o un permiso, llegará aquí y a la campana.'], enviadas: ['Aún no has pedido nada', 'Pide un descuento especial, un permiso u otra cosa y te avisamos cuando respondan.'], todas: ['Sin solicitudes', 'Aquí verás todas las solicitudes de la subcuenta.']}[APR.pestana];
  return `<div class="panel bz-vacio"><span class="bz-vacio-ic" aria-hidden="true">${icon('aprob')}</span><h2>${t}</h2><p>${x}</p></div>`;
}
async function aprGuardada(aviso) { closeModal(); toast(aviso); await aprCargar(); if (R?.view === 'aprobaciones') paint(V.aprobaciones.render()); }
function aprVer(id) {
  const s = [...APR.datos.recibidas, ...APR.datos.enviadas, ...(APR.datos.todas || [])].find(x => x.id === id);
  if (!s) { toast('Esa solicitud ya no está disponible.'); return; }
  const d = s.datos, [e] = APR_ESTADO[s.estado], f = [];
  if (s.tipo === 'descuento') f.push(['Cliente', d.cliente], ['Concepto', d.concepto], ['Monto', aprMonto(d.monto, d.moneda)], ['Descuento', `${d.forma === 'porcentaje' ? `${String(d.valor).replace('.', ',')} % · ` : ''}${aprMonto(d.rebaja, d.moneda)}`], ['Queda en', aprMonto(d.final, d.moneda)]);
  if (s.tipo === 'permiso') f.push(['Desde', aprDia(d.desde)], ['Hasta', aprDia(d.hasta)]);
  f.push(['Pide', s.solicitante], ['Responde', s.aprobador], ['Prioridad', s.prioridadNombre], ['Vence', aprDia(s.vence)]);
  if (s.resolvio) f.push([{aprobada: 'Aprobó', rechazada: 'Rechazó'}[s.estado] || 'Retiró', `${s.resolvio} · ${bzFecha(s.resuelto)}`]);
  if (s.comentario) f.push(['Respuesta', s.comentario]);
  if (s.resultado) f.push(['Resultado', s.resultado]);
  const m = openModal(modalHead(esc(s.titulo), `${esc(s.tipoNombre)} · ${esc(bzFecha(s.fecha))} · ${e}`) + `<form class="form apr-form" novalidate>${s.detalle ? `<p class="bz-texto">${esc(s.detalle).replace(/\n/g, '<br>')}</p>` : ''}
    <dl class="apr-dl" tabindex="-1" autofocus>${f.filter(x => x[1]).map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
    ${s.puedoResolver ? '<label class="fld">Respuesta<textarea name="comentario" rows="2" maxlength="600" placeholder="Obligatoria si la rechazas"></textarea></label>' : ''}<p class="fld-err" role="alert"></p>
    <div class="form-ft">${s.puedoRetirar ? '<button class="btn" type="button" data-apr-hacer="retirar">Retirar solicitud</button>' : ''}${s.puedoResolver ? '<button class="btn" type="button" data-apr-hacer="rechazar">Rechazar</button><button class="btn btn-cta" type="button" data-apr-hacer="aprobar">Aprobar</button>' : '<button class="btn btn-cta" type="button" data-close>Cerrar</button>'}</div></form>`, {wide: true});
  const fm = m.querySelector('form'), err = m.querySelector('.fld-err'); fm.onsubmit = ev => ev.preventDefault();
  m.querySelectorAll('[data-apr-hacer]').forEach(b => b.onclick = async () => {
    const accion = b.dataset.aprHacer, comentario = fm.comentario?.value.trim() || ''; err.textContent = '';
    if (accion === 'rechazar' && !comentario) { err.textContent = 'Escribe por qué la rechazas: le llega a quien la pidió.'; fm.comentario.focus(); return; }
    busy(b, true, 'Guardando…');
    try { await agoraApi('workspace/aprobaciones', {method: 'PUT', body: {id: s.id, accion, comentario}}); await aprGuardada({aprobar: 'Solicitud aprobada.', rechazar: 'Solicitud rechazada.', retirar: 'Solicitud retirada.'}[accion]); }
    catch (x) { busy(b, false); err.textContent = x.message; }
  });
}
function aprPedir() {
  const d = APR.datos, sel = (n, o, v) => `<select name="${n}">${o.map(([k, l]) => `<option value="${esc(k)}" ${k === v ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>`;
  if (!d.aprobadores.length) { toast('Todavía no hay nadie en esta subcuenta que pueda aprobar. Pídele a la administración que dé ese permiso en Usuarios.'); return; }
  const v = new Date(d.hoy + 'T12:00:00'); v.setDate(v.getDate() + 3);
  const s = openModal(modalHead('Pedir aprobación', 'Le llega a la campana de quien elijas y te avisamos cuando responda.') + `<form class="form apr-form" novalidate>
    <div class="grid g2"><label class="fld">Qué necesitas${sel('tipo', Object.entries(d.tipos), 'descuento')}</label><label class="fld">Quién aprueba${sel('aprobador', d.aprobadores.map(a => [String(a.id), a.nombre]))}</label></div>
    <label class="fld">Título<input name="titulo" maxlength="160" required></label>
    <fieldset class="apr-campos" data-apr-tipo="descuento"><div class="grid g3"><label class="fld">Cliente<input name="cliente" maxlength="160" required></label><label class="fld">Concepto<input name="concepto" maxlength="160" value="Mensualidad"></label>
      <label class="fld">Monto<input name="monto" inputmode="decimal" placeholder="120,00" required></label><label class="fld">Moneda${sel('moneda', [['USD', 'Dólares'], ['VES', 'Bolívares'], ['EUR', 'Euros']], 'USD')}</label>
      <label class="fld">Tipo de descuento${sel('forma', [['porcentaje', 'Porcentaje'], ['monto', 'Monto fijo']], 'porcentaje')}</label><label class="fld">Descuento<input name="valor" inputmode="decimal" placeholder="10" required></label></div><p class="apr-calc" aria-live="polite"></p></fieldset>
    <fieldset class="apr-campos" data-apr-tipo="permiso" hidden disabled><div class="grid g2"><label class="fld">Desde<input type="date" name="desde" value="${d.hoy}" required></label><label class="fld">Hasta<input type="date" name="hasta" value="${d.hoy}" required></label></div></fieldset>
    <div class="grid g2"><label class="fld">Vence<input type="date" name="vence" min="${d.hoy}" value="${agFechaInput(v)}" required></label><label class="fld">Prioridad${sel('prioridad', Object.entries(d.prioridades), 'normal')}</label></div>
    <label class="fld">Motivo<textarea name="detalle" rows="3" maxlength="2000"></textarea></label><p class="fld-err" role="alert"></p>
    <div class="form-ft"><button class="btn" type="button" data-close>Cancelar</button><button class="btn btn-cta" type="submit">Enviar solicitud</button></div></form>`, {wide: true});
  const f = s.querySelector('form'), err = f.querySelector('.fld-err'), calc = f.querySelector('.apr-calc');
  const pinta = () => {
    f.querySelectorAll('[data-apr-tipo]').forEach(x => { x.hidden = x.disabled = x.dataset.aprTipo !== f.tipo.value; }); f.titulo.placeholder = APR_AYUDA[f.tipo.value];
    const m = aprNumero(f.monto.value), n = aprNumero(f.valor.value), q = f.forma.value === 'monto' ? n : m * n / 100;
    calc.textContent = !(m > 0 && n > 0) ? '' : q > m ? 'El descuento es mayor que el monto.' : `Queda en ${aprMonto(m - q, f.moneda.value)}. Descuento de ${aprMonto(q, f.moneda.value)}.`;
  };
  f.addEventListener('input', pinta); f.addEventListener('change', pinta); pinta();
  f.onsubmit = async ev => {
    ev.preventDefault(); err.textContent = '';
    const tipo = f.tipo.value, falta = (c, t) => { err.textContent = t; c.focus(); };
    if (!f.titulo.value.trim()) return falta(f.titulo, 'Escribe un título corto.');
    let datos = {};
    if (tipo === 'descuento') {
      datos = {cliente: f.cliente.value.trim(), concepto: f.concepto.value.trim(), monto: aprNumero(f.monto.value), moneda: f.moneda.value, forma: f.forma.value, valor: aprNumero(f.valor.value)};
      if (!datos.cliente) return falta(f.cliente, 'Escribe a qué cliente es el descuento.');
      if (!(datos.monto > 0)) return falta(f.monto, 'Escribe el monto antes del descuento.');
      if (!(datos.valor > 0)) return falta(f.valor, 'Escribe cuánto es el descuento.');
    } else if (tipo === 'permiso') datos = {desde: f.desde.value, hasta: f.hasta.value};
    const b = f.querySelector('[type=submit]'); busy(b, true, 'Enviando…');
    try { APR.pestana = 'enviadas'; const r = await agoraApi('workspace/aprobaciones', {method: 'POST', body: {tipo, titulo: f.titulo.value.trim(), detalle: f.detalle.value.trim(), aprobador: Number(f.aprobador.value), vence: f.vence.value, prioridad: f.prioridad.value, datos}}); await aprGuardada(`Solicitud enviada a ${r.solicitud.aprobador}.`); }
    catch (x) { busy(b, false); err.textContent = x.message; }
  };
}
V.aprobaciones = {
  need: () => aprCargar(),
  render() {
    const d = APR.datos, cabeza = head('Comunicación interna', MODS.aprobaciones.name, '', d?.puedePedir ? `<button class="btn btn-cta" type="button" data-apr-pedir>${icon('plus')}Pedir aprobación</button>` : '');
    if (!d) return cabeza + loading();
    const t = [...(d.puedeAprobar ? [['recibidas', 'Por aprobar', d.porAprobar || null]] : []), ['enviadas', 'Enviadas'], ...(d.todas ? [['todas', 'Todas']] : [])];
    return cabeza + `<div class="bz" data-apr-raiz>${t.length > 1 ? seg('apr', t, APR.pestana, 'Solicitudes') : ''}${aprLista()}</div>`;
  },
  mounted(root) {
    if (!root.querySelector('[data-apr-raiz]')) return;
    root.addEventListener('click', e => {
      if (e.target.closest('[data-apr-pedir]')) { aprPedir(); return; }
      const sb = e.target.closest('[data-seg="apr"] .seg-b'); if (sb) { APR.pestana = sb.dataset.v; paint(V.aprobaciones.render()); return; }
      const it = e.target.closest('[data-apr]'); if (it) aprVer(Number(it.dataset.apr));
    });
    if (R.solicitud) { const id = R.solicitud; R.solicitud = 0; aprVer(id); }
  },
};
