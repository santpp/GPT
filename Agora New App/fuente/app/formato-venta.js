/* © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt. */
"use strict";
/* Ágora · módulo formato-venta. Fuente de public_html/assets/agora-app.js: se edita aquí y luego python3 tools/unir-app.py. */

/* ---------- 2.49.15 · Formulario «Venta ganada» de cada subcuenta ----------
   El general (el de ASOCIM) vive en nucleo-venta-ganada.js. StreamingNet usa ese mismo formulario más los datos de su planilla.
   Los campos los define el servidor (Services/FormatosVenta.php): aquí solo se dibujan y se revisan antes de enviar. */
const SN_PASOS = [['user', 'Cliente'], ['home', 'Dirección'], ['wallet', 'Servicio y cobro'], ['gear', 'Equipo'], ['edit', 'Contrato'], ['check', 'Resumen']];
const vgPasosDe = formato => formato === 'streamingnet' ? SN_PASOS : VG_PASOS;
const SN_EQUIPO = ['serial', 'mac', 'ip', 'vlan', 'usuario', 'clave'];
const SN_SUGERIDOS = {marca: ['TP-Link', 'ACL Fiber'], modelo: ['XC220-G3 (Wi-Fi 5)', 'ACLF628 (Wi-Fi 6)'], tipoServicio: ['INTERNET'], cuadrilla: ['CUADRILLA INSTALADA', 'CUADRILLA EXT.']};
/** Valores con los que abre: lo guardado; en una venta nueva, lo que casi siempre es igual. */
function snInicial(v, ct, c) {
  const doc = String(c.documento || ''), letra = (/^\s*([VEJGP])/i.exec(doc) || [])[1]?.toUpperCase(), d = v?.formato?.datos || {};
  const base = {nombres: v ? c.nombre : ct.firstName || c.nombre, apellidos: v ? '' : ct.lastName || '', tipoDocumento: letra || (v ? '' : 'V'), tipoCliente: letra ? (/[JG]/.test(letra) ? 'Jurídico' : 'Natural') : v ? '' : 'Natural'};
  const nueva = v ? {} : {grupoAfinidad: 'Hogar', estado: 'ARAGUA', municipio: 'SANTIAGO MARIÑO', tipoServicio: 'INTERNET', saldo: '0', fechaSaldo: vgHoy(), franquicia: 'STREAMINGNET, C.A.', estatus: 'Activo'};
  return {...base, ...nueva, cedula: doc.replace(/\D/g, ''), ...d};
}
/** Piezas del formulario de StreamingNet: secciones propias, reglas, lectura y lo que se oculta según las respuestas. */
function snFormato({campos, v, ct, c, fld}) {
  const ini = snInicial(v, ct, c), def = Object.fromEntries(campos.map(x => [x.clave, x])), n = k => 'fv_' + k;
  const campo = (k, extra = {}) => {
    const x = def[k], req = x.req, l = `${extra.nombre || x.nombre}${x.req ? '' : ' (opcional)'}`;
    if (x.tipo === 'lista') return `<label class="fld"><span class="fld-l">${l}${req ? ' <span class="req" aria-hidden="true">*</span>' : ''}</span><select name="${n(k)}">${ini[k] ? '' : '<option value="">Elige…</option>'}${x.opciones.map(o => `<option ${o === ini[k] ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select><small class="vg-err" data-err="${n(k)}"></small></label>`;
    return fld(n(k), l, ini[k] ?? '', {req, type: x.tipo === 'fecha' ? 'date' : 'text', max: x.max, modo: {numero: 'decimal', telefono: 'tel'}[x.tipo] || '', ...extra});
  };
  const marca = (k, t, ayuda) => `<label class="fld sn-ck"><span><input type="checkbox" name="${n(k)}" ${ini[k] ? 'checked' : ''}> ${t}</span><small class="vg-ayuda">${ayuda}</small></label>`;
  const dos = (...x) => `<div class="bx-row">${x.join('')}</div>`;
  const caja = (ic, t, x) => `<fieldset class="bx"><legend>${icon(ic)}${t}</legend>${x}</fieldset>`;
  const listas = Object.entries(SN_SUGERIDOS).map(([k, l]) => `<datalist id="sn-l-${k}">${l.map(o => `<option value="${esc(o)}">`).join('')}</datalist>`).join('');
  return {
    // En esta versión los pasos usan las mismas cajas del formulario general.
    cliente: renombrar => `<input type="hidden" name="nombre" value="${esc(c.nombre)}"><input type="hidden" name="documento" value="${esc(c.documento || '')}"><input type="hidden" name="empresa" value="${esc(c.empresa || '')}">
      ${caja('user', 'Cliente', `${dos(campo('tipoCliente'), campo('grupoAfinidad'))}${dos(campo('nombres'), campo('apellidos'))}${renombrar}
        <div class="sn-doc">${campo('tipoDocumento', {nombre: 'Documento'})}${fld('cedula', 'Número', ini.cedula, {req: true, max: 15, modo: 'numeric', ph: '12345678'})}</div>`)}
      ${caja('phone', 'Contacto', `${fld('telefono', 'Teléfono celular', c.telefono, {req: true, ph: '0424-1234567', max: 40, modo: 'tel'})}${fld('correo', 'Correo electrónico', c.correo, {req: true, type: 'email', ph: 'nombre@correo.com', max: 254, modo: 'email'})}
        ${dos(campo('telefono1'), campo('telefono2'))}${marca('sinTelefonos', 'No tiene más teléfonos', 'Los que dejes vacíos no se piden.')}`)}`,
    direccion: `${caja('home', 'Zona', `${dos(campo('estado'), campo('municipio'))}${dos(campo('sector'), campo('barrio'))}`)}
      ${caja('home', 'Dirección', `${fld('direccion', 'Dirección fiscal', c.direccion, {req: true, max: 254, ph: 'Calle, casa, edificio o piso'})}${campo('referencia', {ph: 'Cerca de qué queda'})}`)}`,
    servicio: `${campo('tipoServicio')}${dos(campo('saldo'), campo('fechaSaldo'))}`,
    equipo: `${caja('gear', 'Equipo', `${dos(campo('marca'), campo('modelo'))}${marca('equipoPendiente', 'El equipo todavía no está instalado', 'Registra la venta ahora y completa estos datos al instalarlo.')}`)}
      <div data-sn-equipo>${caja('edit', 'Datos de conexión', `${dos(campo('serial'), campo('mac', {ph: 'AA:BB:CC:DD:EE:FF'}))}${dos(campo('ip', {ph: '192.168.0.10'}), campo('vlan'))}${dos(campo('usuario'), campo('clave', {ayuda: ini.clave ? 'Ya hay una guardada. Escribe otra solo para cambiarla.' : 'Se guarda cifrada.'}))}`)}</div>${listas}`,
    contrato: caja('edit', 'Contrato', `${dos(campo('franquicia'), campo('estatus'))}${dos(campo('contratoFisico'), campo('factura'))}${dos(campo('abonado'), campo('abonadoAnterior'))}${campo('cuadrilla')}`),
    pasos: [[...['tipoCliente', 'grupoAfinidad', 'nombres', 'apellidos', 'tipoDocumento'].map(n), 'cedula', 'telefono', 'correo', n('telefono1'), n('telefono2')], ['direccion', ...['estado', 'municipio', 'sector', 'barrio', 'referencia'].map(n)],
      ['productoId', ...['tipoServicio', 'saldo', 'fechaSaldo'].map(n)], ['marca', 'modelo', ...SN_EQUIPO].map(n), ['notas', ...['franquicia', 'estatus', 'contratoFisico', 'factura', 'abonado', 'abonadoAnterior', 'cuadrilla'].map(n)]],
    montar(f, {val, prod, REGLAS}) {
      const on = k => !!f.elements.namedItem(n(k))?.checked, juridico = () => val(n('tipoCliente')) === 'Jurídico';
      const aplica = k => k === 'apellidos' ? !juridico() : /^telefono[12]$/.test(k) ? !on('sinTelefonos') : SN_EQUIPO.includes(k) ? !on('equipoPendiente') : true;
      // En una venta anterior o migrada, lo que ya faltaba puede seguir faltando; lo que estaba lleno no se vacía.
      const exige = antes => !v || !!String(antes ?? '').trim();
      for (const x of campos) REGLAS[n(x.clave)] = () => {
        const t = val(n(x.clave)), tel = x.tipo === 'telefono'; if (!aplica(x.clave) && !(tel && t)) return '';
        if (!t) return x.req && exige(ini[x.clave]) ? `Completa: ${x.clave === 'nombres' && juridico() ? 'Razón social' : x.nombre}.` : '';
        if (x.tipo === 'telefono' && !/^[0-9+() .-]{7,40}$/.test(t)) return 'Revisa el teléfono: solo números, espacios, +, guion y paréntesis.';
        if (x.tipo === 'mac' && t.replace(/[^0-9a-f]/gi, '').length !== 12) return 'La MAC lleva 12 letras y números. Ej.: AA:BB:CC:DD:EE:FF.';
        if (x.tipo === 'ip' && !/^(\d{1,3}\.){3}\d{1,3}$/.test(t) && !/^[0-9a-f:]+:[0-9a-f:]*$/i.test(t)) return 'Revisa la IP. Ej.: 192.168.0.10.';
        if (x.tipo === 'numero' && !/^-?\d{1,9}([.,]\d{1,2})?$/.test(t)) return 'Escribe solo el número. Usa 0 si no debe nada.';
        return '';
      };
      const mas = (k, antes, m) => { const r = REGLAS[k]; REGLAS[k] = () => !val(k) && exige(antes) ? m : r?.() || ''; };
      mas('cedula', ini.cedula, 'Escribe el número de cédula o RIF.'); mas('telefono', c.telefono, 'Escribe el teléfono celular.'); mas('correo', c.correo, 'Escribe el correo.'); mas('direccion', c.direccion, 'Escribe la dirección fiscal.'); mas('notas', v?.notas, 'Escribe las observaciones: referencia del pago, factibilidad o instalación.');
      const ced = REGLAS.cedula; REGLAS.cedula = () => ced() || (val('cedula') && !/^\d{5,10}$/.test(val('cedula').replace(/\D/g, '')) ? 'Revisa el número: van solo los dígitos.' : '');
      REGLAS.productoId = () => !prod() && exige(v?.producto) && !v?.producto ? 'Elige el producto. Si no está, créalo en Productos y servicios.' : '';
      for (const k of Object.keys(SN_SUGERIDOS)) f.elements.namedItem(n(k))?.setAttribute('list', 'sn-l-' + k);
      f.elements.namedItem(n('tipoDocumento')).addEventListener('change', e => { f.elements.namedItem(n('tipoCliente')).value = /[JG]/.test(e.target.value) ? 'Jurídico' : 'Natural'; });
      return {
        sync() {
          const j = juridico(), ap = f.elements.namedItem(n('apellidos')).closest('label'), nom = f.elements.namedItem(n('nombres'));
          ap.hidden = j; nom.closest('label').classList.toggle('bx-wide-f', j); nom.closest('label').querySelector('.fld-l').firstChild.textContent = j ? 'Razón social' : 'Nombres';
          f.querySelector('[data-sn-equipo]').hidden = on('equipoPendiente');
          const nombre = [val(n('nombres')), j ? '' : val(n('apellidos'))].filter(Boolean).join(' '), num = val('cedula').replace(/\D/g, '');
          f.elements.nombre.value = nombre; f.elements.documento.value = num ? `${val(n('tipoDocumento')) || 'V'}-${num}` : ''; if (j) f.elements.empresa.value = nombre;
        },
        valores: () => [val('nombre'), val(n('sector')), '', on('equipoPendiente') ? 'Por instalar' : [val(n('marca')), val(n('modelo'))].filter(Boolean).join(' ')],
        leer: () => ({datos: {...Object.fromEntries(campos.filter(x => aplica(x.clave) || x.tipo === 'telefono').map(x => [x.clave, val(n(x.clave))])), sinTelefonos: on('sinTelefonos'), equipoPendiente: on('equipoPendiente')}}),
      };
    },
  };
}
/** Datos del formulario propio para el detalle de la venta. */
const vgFormatoFilas = v => (VG.datos?.formato?.campos || []).filter(x => !['nombres', 'apellidos', 'tipoDocumento'].includes(x.clave) && v.formato?.datos?.[x.clave])
  .map(x => [esc(x.nombre), x.clave === 'clave' ? `<span data-vg-clave>Guardada</span>${puedeMod('ventas', 'editar') ? ' <button type="button" class="btn btn-sm" data-vg-ver-clave>Ver</button>' : ''}` : esc(x.tipo === 'fecha' ? vgFecha(v.formato.datos[x.clave]) : v.formato.datos[x.clave])])
  .concat(v.formato?.datos?.equipoPendiente ? [['Equipo', 'Por instalar']] : []);

/* ---------- Agencia → StreamingNet: clientes desde su planilla (solo dueños) ---------- */
const SN_RUTA = 'agency/accounts/clientes-streamingnet';
function agenciaClientesStreamingNet(a) {
  const m = openModal(modalHead('Migrar clientes de StreamingNet', esc(a.nombre || a.name || '')) + '<div data-snm></div>', {wide: true}), caja = m.querySelector('[data-snm]');
  const st = {archivo: '', cab: [], filas: [], rev: null, dec: {}};
  const inicio = (msg = '') => {
    caja.innerHTML = `<p class="bx-help">Sube la planilla de clientes. Los que ya están en Ágora se completan: no se duplican, no se borra nada y sus cobros quedan igual. Antes de guardar ves qué pasa con cada uno.</p>
      <label class="mg-drop" tabindex="0"><input type="file" accept=".xlsx" hidden><span class="mg-drop-ic" aria-hidden="true">${icon('upload')}</span><b>Arrastra la planilla aquí o toca para elegirla</b><small>Excel (.xlsx)</small></label>
      <p class="fld-err" role="alert">${esc(msg)}</p>`;
    const d = caja.querySelector('.mg-drop'), i = d.querySelector('input');
    i.onchange = () => i.files[0] && leer(i.files[0]);
    d.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); i.click(); } };
    d.ondragover = e => { e.preventDefault(); d.classList.add('is-over'); }; d.ondragleave = () => d.classList.remove('is-over');
    d.ondrop = e => { e.preventDefault(); if (e.dataTransfer.files[0]) leer(e.dataTransfer.files[0]); };
  };
  const espera = t => { caja.innerHTML = `<p class="bx-help" role="status">${t}</p>`; };
  const enviar = body => agoraApi(SN_RUTA, {method: 'POST', body: {id: a.id, cabeceras: st.cab, filas: st.filas, ...body}});
  const leer = async file => {
    espera('Leyendo la planilla…');
    try {
      const hojas = await AgoraExcel.leer(file), h = hojas.find(x => x.filas.some(r => r.some(c => migNorm(c) === 'nombrescliente')));
      if (!h) throw new Error('Este archivo no es la planilla de clientes de StreamingNet.');
      const i = h.filas.findIndex(r => r.some(c => migNorm(c) === 'nombrescliente'));
      st.archivo = file.name; st.base = i; st.cab = Array.from(h.filas[i], x => String(x ?? '')); st.filas = h.filas.slice(i + 1).map(r => Array.from(st.cab, (_, j) => r?.[j] ?? ''));
      while (st.filas.length && st.filas[st.filas.length - 1].every(c => c === '')) st.filas.pop(); // las hojas suelen traer filas vacías al final
      st.dec = {};
      await revisar();
    } catch (x) { if (m.isConnected) inicio(x.message); }
  };
  const revisar = async () => {
    let r, pagina = 1, fallos = 0;
    // Los contactos de la cuenta se leen por páginas; si la cuenta pide esperar, se reintenta y al final se sigue con lo leído.
    for (;;) {
      espera(pagina > 1 ? `Leyendo los contactos de la cuenta: ${int((pagina - 1) * 100)}${r?.cuenta.total ? ' de ' + int(r.cuenta.total) : ''}…` : 'Comparando con los clientes que ya están…');
      r = await enviar({modo: 'revisar', pagina, deTodosModos: fallos >= 5}); if (!m.isConnected) return;
      if (r.filas) break;
      fallos = r.cuenta.fallo && r.cuenta.pagina === pagina ? fallos + 1 : 0; pagina = r.cuenta.pagina;
      if (r.cuenta.fallo) await new Promise(z => setTimeout(z, 3000));
    }
    st.rev = r; st.prod = Object.fromEntries((r.servicios || []).map(x => [x.nombre, x.sugerido])); for (const f of r.filas) st.dec[f.n] = f.destino.tipo === 'duda' ? {tipo: 'omitir'} : {tipo: f.destino.tipo, id: f.destino.id};
    pintar();
  };
  const grupoDe = f => f.destino.tipo === 'venta' ? (f.llena.length ? 'completar' : 'igual') : f.destino.tipo;
  const GRUPOS_SN = [['duda', 'Decide tú', 'Se parecen a alguien que ya está, pero no es seguro. Si no eliges, quedan fuera.'], ['completar', 'Ya están: se completan', 'Solo se llenan los datos vacíos.'], ['contacto', 'Ya son contactos: se agrega su venta', 'El contacto no cambia.'], ['nueva', 'Nuevos', 'No aparecen en Ágora ni en la cuenta. Se registra su venta; el contacto no se crea en la cuenta.'], ['igual', 'Ya están completos', 'No hay nada que agregar.'], ['omitir', 'Quedan fuera', 'Corrige estos datos en la planilla y súbela otra vez: los demás no se repiten.']];
  const lista = (l, max = 4) => l.length > max ? `${l.slice(0, max).join(', ')} y ${l.length - max} más` : l.join(', ');
  const detalle = f => [f.destino.motivo, f.ya && norm(f.ya) !== norm(f.nombre) ? `Está como ${f.ya}.` : '', f.llena?.length ? `Se llena: ${lista(f.llena)}.` : '', f.distintos?.length ? `Distinto en la planilla, se deja como está: ${lista(f.distintos)}.` : '', f.malos?.length ? `No se entiende: ${lista(f.malos)}.` : '', f.faltan?.length ? `Por completar: ${lista(f.faltan)}.` : ''].filter(Boolean);
  const pintar = () => {
    const por = Object.fromEntries(GRUPOS_SN.map(([k]) => [k, st.rev.filas.filter(f => grupoDe(f) === k)]));
    const serv = (st.rev.servicios || []).map(x => ({...x, n: st.rev.filas.filter(f => f.servicio === x.nombre).length})).filter(x => x.n);
    caja.innerHTML = `<p class="bx-help"><b>${esc(st.archivo)}</b> · ${int(st.rev.filas.length)} clientes. Todavía no se guardó nada.</p>
      ${st.rev.cuenta.fallo ? `<p class="fc-aviso is-warn">${icon('warn')}<span>No se pudieron leer todos los contactos de la cuenta. Alguno podría salir como nuevo sin serlo. <button type="button" class="btn btn-sm" data-snm-otra>Leer otra vez</button></span></p>` : ''}
      ${serv.length ? `<section class="snm-g snm-prod"><h3>Productos de tu lista</h3><p class="bx-help">Di a cuál corresponde cada servicio de la planilla. ${st.rev.productos.length ? 'Si falta alguno, créalo primero en Productos y servicios.' : '<b>Esta subcuenta todavía no tiene productos:</b> créalos en Productos y servicios y vuelve a subir la planilla.'}</p><ul>${serv.map((x, i) => `<li><div><b>${esc(x.nombre)}</b><small>${int(x.n)} ${x.n === 1 ? 'cliente' : 'clientes'}</small></div><select data-snm-p="${i}" aria-label="Producto para ${esc(x.nombre)}"><option value="">Elige un producto</option>${st.rev.productos.map(p => `<option value="${esc(p.id)}" ${st.prod[x.nombre] === p.id ? 'selected' : ''}>${esc(p.nombre)}</option>`).join('')}</select></li>`).join('')}</ul></section>` : ''}
      ${GRUPOS_SN.filter(([k]) => por[k].length).map(([k, t, d]) => `<section class="snm-g"><h3>${t} <span>${int(por[k].length)}</span></h3><p class="bx-help">${d}</p><ul>${por[k].map(f => `<li><div><b>${esc(f.nombre || 'Sin nombre')}</b><small>Fila ${st.base + f.n + 2}${f.documento ? ' · ' + esc(f.documento) : ''}${f.producto ? ' · ' + esc(f.producto) : ''}${f.monto ? ' · ' + esc(vgMonto(f.monto, 'USD')) : ''}</small>${detalle(f).map(x => `<p>${esc(x)}</p>`).join('')}</div>
        ${k === 'duda' ? `<select data-snm-d="${f.n}" aria-label="Qué hacer con ${esc(f.nombre)}"><option value="omitir">Dejar fuera</option>${f.destino.opciones.map((o, i) => `<option value="${i}">Es ${esc(o.texto)}</option>`).join('')}${f.destino.puedeCrear ? '<option value="nueva">Es otra persona: crear aparte</option>' : ''}</select>` : ''}</li>`).join('')}</ul></section>`).join('')}
      <p class="fld-err" role="alert"></p><div class="form-ft"><button class="btn" type="button" data-snm-volver>Elegir otra planilla</button><button class="btn btn-cta" type="button" data-snm-ok></button></div>`;
    const ok = caja.querySelector('[data-snm-ok]');
    const contar = () => { const n = st.rev.filas.filter(f => st.dec[f.n].tipo !== 'omitir' && grupoDe(f) !== 'igual').length; const falta = st.rev.filas.some(f => f.servicio && st.dec[f.n].tipo !== 'omitir' && !st.prod[f.servicio]); ok.textContent = !n ? 'Nada que migrar' : falta ? 'Elige los productos' : `Migrar ${int(n)} ${n === 1 ? 'cliente' : 'clientes'}`; ok.disabled = !n || falta; };
    caja.querySelectorAll('[data-snm-p]').forEach(s => { s.onchange = () => { st.prod[serv[+s.dataset.snmP].nombre] = s.value; contar(); }; });
    caja.querySelectorAll('[data-snm-d]').forEach(s => { s.onchange = () => { const f = st.rev.filas.find(x => x.n === +s.dataset.snmD), o = f.destino.opciones[s.value]; st.dec[f.n] = o ? {tipo: o.tipo, id: o.id, otra: true} : {tipo: s.value, otra: true}; contar(); }; });
    caja.querySelector('[data-snm-volver]').onclick = () => inicio(); caja.querySelector('[data-snm-otra]')?.addEventListener('click', () => revisar().catch(x => inicio(x.message)));
    ok.onclick = async () => {
      busy(ok, true, 'Migrando…');
      try { fin(await enviar({modo: 'guardar', decisiones: st.dec, productos: Object.entries(st.prod).filter(([, id]) => id).map(([nombre, productoId]) => ({nombre, productoId}))})); }
      catch (x) { busy(ok, false); caja.querySelector('.fld-err').textContent = x.message; }
    };
    contar();
  };
  const fin = r => {
    vgInvalidar();
    caja.innerHTML = `<section class="snm-g"><h3>Listo</h3><ul><li><div><b>${int(r.completados)} ${r.completados === 1 ? 'cliente completado' : 'clientes completados'}</b><p>Ya estaban y se llenó lo que les faltaba.</p></div></li><li><div><b>${int(r.creados)} ${r.creados === 1 ? 'venta agregada' : 'ventas agregadas'}</b><p>Están en Ventas registradas de la subcuenta.</p></div></li>${r.avisos.map(x => `<li><div><b>${esc(x.nombre || 'Sin nombre')}</b><small>Fila ${st.base + x.fila}</small><p>${esc(x.mensaje)}</p></div></li>`).join('')}</ul></section>
      <div class="form-ft"><button class="btn btn-cta" type="button" data-close>Cerrar</button></div>`;
    toast('Migración terminada.');
  };
  inicio();
}

/* 2.49.19 · «Unir productos duplicados»: un toque y trabaja solo. Une lo seguro y pregunta lo dudoso. Solo StreamingNet, desde Agencia. */
function agenciaUnirProductos(a) {
  const m = openModal(modalHead('Unir productos duplicados', esc(a.nombre || a.name || '')) + '<div data-upd></div>', {wide: true}), caja = m.querySelector('[data-upd]');
  const pedir = body => agoraApi('agency/accounts/productos-streamingnet', {method: 'POST', body: {id: a.id, ...body}});
  const vs = n => `${int(n)} ${n === 1 ? 'venta' : 'ventas'}`;
  const correr = async () => {
    caja.innerHTML = '<p class="bx-help" role="status">Buscando duplicados…</p>';
    try { pintar(await pedir({modo: 'unir'})); }
    catch (x) { caja.innerHTML = `<p class="fld-err" role="alert">${esc(x.message)}</p><div class="form-ft"><button class="btn" type="button" data-close>Cerrar</button><button class="btn btn-cta" type="button" data-upd-otra>Buscar otra vez</button></div>`; caja.querySelector('[data-upd-otra]').onclick = correr; }
  };
  const pintar = r => {
    vgInvalidar(); if (typeof FA !== 'undefined') FA.datos = null;
    if (!m.isConnected) return;
    const nada = !r.ventas && !r.productos, faltan = r.dudas.length + r.repetidos.length;
    const titulo = r.deshecho ? 'Todo volvió a como estaba' : nada ? (faltan ? 'No hay nada seguro que unir' : 'No hay productos duplicados') : `Listo: ${vs(r.ventas)}${r.productos ? ` y ${int(r.productos)} ${r.productos === 1 ? 'producto repetido' : 'productos repetidos'}` : ''}`;
    const texto = r.deshecho ? 'Se separó lo que se había unido.' : nada ? (faltan ? 'Revisa lo de abajo.' : 'Todas las ventas tienen un producto de tu lista.') : 'Los montos, los cobros y lo pagado quedaron igual.';
    const producto = p => `${esc(p.nombre)} · ${esc(vgMonto(p.precio, p.moneda))} · ${vs(p.ventas)}${p.activo ? '' : ' · pausado'}`;
    caja.innerHTML = `<section class="snm-g"><h3>${titulo}</h3><p class="bx-help">${texto}</p>${r.hecho?.length ? `<ul>${r.hecho.map(x => `<li><div><b>${esc(x.de)}</b><p>Ahora es ${esc(x.a)}. ${x.ventas ? vs(x.ventas) + '.' : ''}${x.lista ? ' Se quitó de la lista porque estaba repetido.' : ''}</p></div></li>`).join('')}</ul>` : ''}</section>
      ${r.repetidos.length ? `<section class="snm-g"><h3>Repetidos con distinto precio o cobro <span>${int(r.repetidos.length)}</span></h3><p class="bx-help">El que no conserves sale de la lista y sus ventas pasan al otro.</p><ul>${r.repetidos.map(([x, y], i) => `<li><div><b>${producto(x)}</b><b>${producto(y)}</b></div><select data-upd-par="${i}" aria-label="Qué hacer con ${esc(x.nombre)}"><option value="">Dejar los dos</option><option value="0">Conservar ${esc(x.nombre)} (${esc(vgMonto(x.precio, x.moneda))})</option><option value="1">Conservar ${esc(y.nombre)} (${esc(vgMonto(y.precio, y.moneda))})</option></select></li>`).join('')}</ul></section>` : ''}
      ${r.dudas.length ? `<section class="snm-g"><h3>Decide tú <span>${int(r.dudas.length)}</span></h3><p class="bx-help">${r.lista.length ? 'Estos nombres no están en tu lista y no es seguro a cuál corresponden. Si falta el producto, créalo en Productos y servicios y vuelve a buscar.' : 'Esta subcuenta todavía no tiene productos. Créalos en Productos y servicios y vuelve a buscar.'}</p><ul>${r.dudas.map((x, i) => `<li><div><b>${esc(x.nombre)}</b><small>${vs(x.ventas)}</small></div><select data-upd-n="${i}" aria-label="Producto para ${esc(x.nombre)}"><option value="">Dejar para después</option>${r.lista.map(p => `<option value="${esc(p.id)}" ${p.id === x.sugerido && !r.deshecho ? 'selected' : ''}>${esc(p.nombre)}</option>`).join('')}</select></li>`).join('')}</ul></section>` : ''}
      <p class="fld-err" role="alert"></p><div class="form-ft">${r.deshacer ? '<button class="btn" type="button" data-upd-des>Deshacer la última unión</button>' : ''}${faltan ? '<button class="btn btn-cta" type="button" data-upd-ok>Unir lo elegido</button>' : '<button class="btn btn-cta" type="button" data-close>Cerrar</button>'}</div>`;
    const ok = caja.querySelector('[data-upd-ok]'), sel = [...caja.querySelectorAll('select')], des = caja.querySelector('[data-upd-des]');
    const contar = () => { if (ok) ok.disabled = !sel.some(s => s.value); }; sel.forEach(s => { s.onchange = contar; }); contar();
    const hacer = async (b, body, t) => { busy(b, true, t); try { pintar(await pedir(body)); } catch (x) { busy(b, false); caja.querySelector('.fld-err').textContent = x.message; } };
    if (ok) ok.onclick = () => hacer(ok, {modo: 'elegidas',
      uniones: [...caja.querySelectorAll('[data-upd-n]')].filter(s => s.value).map(s => ({nombre: r.dudas[+s.dataset.updN].nombre, productoId: s.value})),
      pares: [...caja.querySelectorAll('[data-upd-par]')].filter(s => s.value).map(s => { const p = r.repetidos[+s.dataset.updPar], q = +s.value; return {queda: p[q].id, sobra: p[1 - q].id}; })}, 'Uniendo…');
    if (des) des.onclick = () => hacer(des, {modo: 'deshacer'}, 'Deshaciendo…');
  };
  correr();
}
