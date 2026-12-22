/* © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt. */
/* 2.36.0 · Firma del convenio desde el enlace del cliente: resumen, PDF completo y firma dibujada (va en los lugares del documento que la piden).
   2.37.0 · Con el logo (y el color) de la subcuenta y el título de su plantilla (ASOCIM, IESO…).
   2.38.0 · Rediseño con la identidad de Ágora: pasos, total destacado, estados de éxito y error, copia firmada con certificado.
            El N.º de contrato solo se muestra en las plantillas que lo llevan (ASOCIM no).
   2.38.2 · Más sobria (sin bloque de total, candado ni «copias») y confirmación animada con las animaciones del ERP (lgPop, lnDraw, lgRise, grow). */
(async () => {
  const token = location.hash.slice(1), $ = s => document.querySelector(s), estado = $('#estado');
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const aviso = (t, cls = '') => { estado.textContent = t; estado.className = cls; };
  const ICO = {
    ok: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12.5l5 5L20 6.5"/></svg>',
    mal: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7.5v5.5M12 16.5h.01"/></svg>'
  };
  const final = (tipo, titulo, texto, pdf, datos) => {
    $('#cols').hidden = true; $('#pasos').hidden = tipo !== 'ok';
    const f = $('#fin'); f.hidden = false; f.className = 'card fin ' + tipo;
    $('#finIco').innerHTML = ICO[tipo]; $('#finTit').textContent = titulo; $('#finTxt').textContent = texto;
    if (datos) { $('#finDatos').innerHTML = datos; $('#finDatos').hidden = false; }
    if (pdf) { $('#finPdf').href = pdf; $('#finDoc').href = pdf + '&copia=documento'; $('#finAcc').hidden = false; }
  };
  let d;
  try { const r = await fetch('/api/sign?token=' + encodeURIComponent(token)); d = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(Error(d.error || 'No se pudo abrir el documento.'), {pausa: r.status === 403}); }
  catch (x) {
    $('#cabeza').hidden = true; document.title = 'Enlace de firma';
    if (x.pausa) { final('mal', 'Documento en pausa', x.message + ' Este mismo enlace volverá a servir cuando se reactive.'); return; } // 2.50.7
    final('mal', 'Este enlace ya no está disponible', (x.message || '') + ' Pide a quien te lo envió un enlace nuevo.');
    return;
  }
  const c = d.convenio, k = d.calculo, m = d.marca || {}, dato = (t, v, cls = '') => `<div${cls ? ` class="${cls}"` : ''}><dt>${esc(t)}</dt><dd>${esc(v)}</dd></div>`;
  if (m.logo) { const i = new Image(); i.alt = m.nombre || ''; i.src = m.logo; $('#marca').append(i); } else if (m.nombre) $('#marca').innerHTML = `<b>${esc(m.nombre)}</b>`;
  if (m.color) document.documentElement.style.setProperty('--marca', m.color);
  const titulo = c?.titulo || 'Convenio de pago', obj = ['ieso', 'streamingnet'].includes(c?.formato) ? 'contrato' : 'convenio', empresa = m.nombre || c?.empresa || '';
  $('#titulo').textContent = titulo; document.title = titulo + ' · Firma';
  $('#firmarTxt').textContent = 'Firmar el ' + obj; $('#acepto').textContent = c?.formato === 'streamingnet' ? 'Leí el contrato, confirmo mis datos y acepto sus condiciones.' : `Leí el ${obj}, confirmo mis datos y acepto las condiciones y el calendario de pagos.`;
  $('#verTxt').textContent = `Leer el ${obj} completo (PDF)`;
  $('#quien').innerHTML = empresa ? `<b>${esc(empresa)}</b> te envió este ${obj}, ${esc(String(d.cliente || '').split(' ')[0])}.` : esc(d.cliente);
  const usd = v => '$ ' + String(v).replace('.', ',');
  if (c?.formato === 'streamingnet') {
    $('#datos').innerHTML = dato('Titular', c.nombre) + dato('C.I. / R.I.F.', c.cedula)
      + [['Mensualidad', c.mensualidad && usd(c.mensualidad)], ['Número de contrato', c.numero], ['Número de factura o recibo', c.factura], ['Número de abonado', c.abonado]]
        .filter(([, valor]) => valor).map(([label, valor]) => dato(label, valor)).join('');
  } else if (c?.formato === 'ieso') {
    $('#datos').innerHTML = dato('Total del año', usd(c.total)) + dato('Cuota mensual', usd(c.cuota) + ' × 12') + dato('Afiliación', usd(c.afiliacion)) + dato('Titular', c.nombre) + dato('C.I.', c.cedula) + dato('Plan', c.plan) + (c.numero ? dato('Contrato N.º', c.numero) : '')
      + (c.afiliados?.length ? `<div class="ancho"><dt>Afiliados</dt><dd><ul class="lista">${c.afiliados.map(a => `<li>${esc(a.nombre)} · C.I. ${esc(a.cedula)}</li>`).join('')}</ul></dd></div>` : '');
  } else if (c) {
    $('#datos').innerHTML = dato('Cuota mensual', '$ ' + c.cuota) + dato('Duración', c.meses + (c.meses === 1 ? ' mes' : ' meses')) + dato('Nombre', c.nombre) + dato('Cédula', c.cedula) + dato('Precio del curso', '$ ' + c.precio) + (c.inscripcion !== '0' ? dato('Inscripción', '$ ' + c.inscripcion) : '') + dato('Modalidad de pago', c.modalidad, 'ancho');
  } else {
    $('#datos').innerHTML = dato('Total a pagar', 'USD ' + k.total_a_pagar) + dato('Cuotas', k.cuotas.length) + dato('Nombre', d.cliente);
  }
  const pdf = '/api/sign/pdf?token=' + encodeURIComponent(token);
  $('#ver').href = pdf; $('#ver').hidden = false; $('#resumen').removeAttribute('aria-busy');
  $('#pasos').hidden = false; $('#firmar').hidden = false;
  const paso = n => document.querySelectorAll('#pasos li').forEach(li => { const p = +li.dataset.p; li.className = p < n ? 'hecho' : p === n ? 'on' : ''; });
  const form = $('#firmar'), cv = $('#lienzo'), ph = $('#ph'), conFirma = !!(c && c.firma);
  if (!conFirma) { cv.closest('.pad').hidden = true; $('#padCab').hidden = true; $('#firmaAyuda').textContent = 'Escribe tu nombre completo para firmar.'; }
  form.addEventListener('focusin', () => paso(2), {once: true});
  const ctx = cv.getContext('2d'); let trazos = 0, dibujando = false, ult = null;
  const medir = () => { const r = cv.getBoundingClientRect(), dpr = Math.min(3, window.devicePixelRatio || 1); cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.lineCap = ctx.lineJoin = 'round'; ctx.lineWidth = 2.4; ctx.strokeStyle = '#282E49'; trazos = 0; ph.hidden = false; };
  medir(); let ancho = cv.getBoundingClientRect().width; addEventListener('resize', () => { const w = cv.getBoundingClientRect().width; if (Math.abs(w - ancho) > 2) { ancho = w; medir(); } });
  const pos = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  cv.addEventListener('pointerdown', e => { paso(2); dibujando = true; ult = pos(e); cv.setPointerCapture(e.pointerId); ph.hidden = true; ctx.beginPath(); ctx.arc(ult[0], ult[1], 1.1, 0, 7); ctx.fillStyle = ctx.strokeStyle; ctx.fill(); trazos++; });
  cv.addEventListener('pointermove', e => { if (!dibujando) return; const p = pos(e); ctx.beginPath(); ctx.moveTo(...ult); ctx.lineTo(...p); ctx.stroke(); ult = p; trazos++; });
  const fin = () => { dibujando = false; }; cv.addEventListener('pointerup', fin); cv.addEventListener('pointercancel', fin);
  $('#borrar').onclick = () => { ctx.clearRect(0, 0, cv.width, cv.height); medir(); };
  form.onsubmit = async e => {
    e.preventDefault(); const b = $('#firmarBtn');
    if (!form.elements.name.value.trim()) { form.elements.name.focus(); return aviso('Escribe tu nombre completo.', 'mal'); }
    if (conFirma && trazos < 8) return aviso('Dibuja tu firma en el recuadro.', 'mal');
    if (!form.elements.accept.checked) return aviso(`Para firmar, marca que leíste y aceptas el ${obj}.`, 'mal');
    b.disabled = true; $('#firmarTxt').textContent = 'Firmando…'; aviso('');
    try {
      const body = {token, name: form.elements.name.value.trim(), accept: true}; if (conFirma) body.firma = cv.toDataURL('image/png');
      const t = await (await fetch('/api/session/csrf', {credentials: 'same-origin', cache: 'no-store'})).json();
      const r = await fetch('/api/sign', {method: 'POST', credentials: 'same-origin', headers: {'Content-Type': 'application/json', 'X-CSRF-Token': t.csrf || ''}, body: JSON.stringify(body)}), res = await r.json().catch(() => ({}));
      if (!r.ok) throw Error(res.error || 'No se pudo firmar.');
      paso(4); $('#eyebrow').textContent = 'Firmado'; $('#quien').hidden = true;
      const cuando = new Date().toLocaleString('es-VE', {day: 'numeric', month: 'long', year: 'numeric', hour: 'numeric', minute: '2-digit'});
      final('ok', `${obj[0].toUpperCase() + obj.slice(1)} firmado`, `Gracias, ${body.name.split(' ')[0]}. ${empresa ? empresa + ' ya recibió tu firma.' : 'Tu firma quedó registrada.'}`, pdf,
        dato('Firmado por', body.name) + dato('Fecha', cuando, 'ancho'));
      scrollTo({top: 0, behavior: 'smooth'});
    } catch (x) { b.disabled = false; $('#firmarTxt').textContent = 'Firmar el ' + obj; aviso(x.message, 'mal'); }
  };
})();
