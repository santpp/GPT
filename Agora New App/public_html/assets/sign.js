/* © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt. */
/* 2.36.0 · Firma del convenio desde el enlace del cliente: resumen, PDF completo y firma dibujada (va en los lugares del documento que la piden).
   2.37.0 · Con el logo (y el color) de la subcuenta, el título de su plantilla (ASOCIM, IESO…) y «Powered by Ágora Digital». */
(async () => {
  const token = location.hash.slice(1), $ = s => document.querySelector(s), estado = $('#estado');
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const aviso = (t, cls = '') => { estado.textContent = t; estado.className = cls; };
  let d;
  try { const r = await fetch('/api/sign?token=' + encodeURIComponent(token)); d = await r.json(); if (!r.ok) throw Error(d.error || 'No se pudo abrir el convenio.'); }
  catch (x) { $('#quien').textContent = ''; aviso(x.message, 'mal'); return; }
  const c = d.convenio, k = d.calculo, m = d.marca || {}, dato = (t, v) => `<div><dt>${esc(t)}</dt><dd>${esc(v)}</dd></div>`;
  if (m.logo) { const i = new Image(); i.alt = m.nombre || ''; i.src = m.logo; $('#marca').append(i); } else if (m.nombre) $('#marca').innerHTML = `<b>${esc(m.nombre)}</b>`;
  if (m.color) document.documentElement.style.setProperty('--marca', m.color);
  const titulo = c?.titulo || 'Convenio de pago', obj = c?.formato === 'ieso' ? 'contrato' : 'convenio';
  $('#titulo').textContent = titulo; document.title = titulo + ' · Firma';
  $('#firmarBtn').textContent = 'Firmar el ' + obj; $('#acepto').textContent = `Leí el ${obj}, confirmo mis datos y acepto las condiciones y el calendario de pagos.`;
  $('#ver').textContent = `Leer el ${obj} completo (PDF)`;
  $('#quien').textContent = (m.nombre || c?.empresa ? (m.nombre || c.empresa) + ' · ' : '') + d.cliente;
  const usd = v => '$ ' + String(v).replace('.', ',');
  $('#datos').innerHTML = c?.formato === 'ieso'
    ? dato('Titular', c.nombre) + dato('C.I.', c.cedula) + dato('Plan', c.plan) + dato('Contrato N.º', c.numero || '—')
      + (c.afiliados?.length ? `<div style="grid-column:1/-1"><dt>Afiliados</dt><dd><ul class="lista">${c.afiliados.map(a => `<li>${esc(a.nombre)} · C.I. ${esc(a.cedula)}</li>`).join('')}</ul></dd></div>` : '')
      + dato('Cuota mensual', usd(c.cuota) + ' × 12') + dato('Afiliación', usd(c.afiliacion)) + dato('Total del año', usd(c.total))
    : c
    ? dato('Nombre', c.nombre) + dato('Cédula', c.cedula) + dato('Duración', c.meses + (c.meses === 1 ? ' mes' : ' meses')) + dato('Cuota mensual', '$ ' + c.cuota) + dato('Modalidad de pago', c.modalidad) + dato('Precio del curso', '$ ' + c.precio) + (c.inscripcion !== '0' ? dato('Inscripción', '$ ' + c.inscripcion) : '')
    : dato('Total a pagar', 'USD ' + k.total_a_pagar) + dato('Cuotas', k.cuotas.length);
  $('#ver').href = '/api/sign/pdf?token=' + encodeURIComponent(token);
  $('#resumen').hidden = false; $('#firmar').hidden = false;
  const form = $('#firmar'), cv = $('#lienzo'), ph = $('#ph'), conFirma = !!(c && c.firma);
  if (!conFirma) cv.closest('.pad').hidden = true, $('#borrar').hidden = true, form.querySelector('p').hidden = true;
  const ctx = cv.getContext('2d'); let trazos = 0, dibujando = false, ult = null;
  const medir = () => { const r = cv.getBoundingClientRect(), dpr = Math.min(3, window.devicePixelRatio || 1); cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.lineCap = ctx.lineJoin = 'round'; ctx.lineWidth = 2.4; ctx.strokeStyle = '#10153f'; trazos = 0; ph.hidden = false; };
  medir(); let ancho = cv.getBoundingClientRect().width; addEventListener('resize', () => { const w = cv.getBoundingClientRect().width; if (Math.abs(w - ancho) > 2) { ancho = w; medir(); } });
  const pos = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  cv.addEventListener('pointerdown', e => { dibujando = true; ult = pos(e); cv.setPointerCapture(e.pointerId); ph.hidden = true; ctx.beginPath(); ctx.arc(ult[0], ult[1], 1.1, 0, 7); ctx.fillStyle = ctx.strokeStyle; ctx.fill(); trazos++; });
  cv.addEventListener('pointermove', e => { if (!dibujando) return; const p = pos(e); ctx.beginPath(); ctx.moveTo(...ult); ctx.lineTo(...p); ctx.stroke(); ult = p; trazos++; });
  const fin = () => { dibujando = false; }; cv.addEventListener('pointerup', fin); cv.addEventListener('pointercancel', fin);
  $('#borrar').onclick = () => { ctx.clearRect(0, 0, cv.width, cv.height); medir(); };
  form.onsubmit = async e => {
    e.preventDefault(); const b = form.querySelector('[type=submit]');
    if (!form.elements.name.value.trim()) return aviso('Escribe tu nombre completo.', 'mal');
    if (conFirma && trazos < 8) return aviso('Dibuja tu firma en el recuadro.', 'mal');
    if (!form.elements.accept.checked) return aviso(`Para firmar, marca que leíste y aceptas el ${obj}.`, 'mal');
    b.disabled = true; aviso('Firmando…');
    try {
      const body = {token, name: form.elements.name.value.trim(), accept: true}; if (conFirma) body.firma = cv.toDataURL('image/png');
      const t = await (await fetch('/api/session/csrf', {credentials: 'same-origin', cache: 'no-store'})).json();
      const r = await fetch('/api/sign', {method: 'POST', credentials: 'same-origin', headers: {'Content-Type': 'application/json', 'X-CSRF-Token': t.csrf || ''}, body: JSON.stringify(body)}), res = await r.json();
      if (!r.ok) throw Error(res.error || 'No se pudo firmar.');
      form.hidden = true; $('#ver').hidden = true; aviso(`Listo. Tu ${obj} quedó firmado. Puedes cerrar esta página.`, 'ok');
    } catch (x) { b.disabled = false; aviso(x.message, 'mal'); }
  };
})();
