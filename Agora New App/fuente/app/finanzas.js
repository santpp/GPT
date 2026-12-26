/* © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt. */
"use strict";
/* Ágora · módulo finanzas. Fuente de public_html/assets/agora-app.js: se edita aquí y luego python3 tools/unir-app.py. */
/* Agora New App 2.50.0 · Finanzas y operaciones, traído de la versión 2.52.7 del colega (pedido del usuario: «Trae todo»).
   Las dos fechas de abajo vivían en Comunicación interna del colega; aquí son propias del módulo. */
const finYmd = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const finSumarDias = (ymd, n) => { const [y, m, d] = ymd.split('-').map(Number); return finYmd(new Date(y, m - 1, d + n)); };
/* =====================================================================================
   2.52.0 · Finanzas y operaciones (pedido del usuario: anexar los módulos de la v12.3 que la ARM no tenía)
   -------------------------------------------------------------------------------------
   Grupo nuevo «Finanzas y operaciones»: Gastos, Inversión, Caja, Cuentas por pagar, Matriz económica,
   Rentabilidad, Inversionistas, Utilidades y socios y Comisiones. Además, Pausas de clientes va en
   «Clientes y atención» y Plan de acción en «Gestión y resultados».
   Mismo diseño de la ARM: encabezado de módulo, «Cifras de» (3 por fila), filtros con etiqueta arriba,
   tablas con Excel y columnas, formularios en recuadros .bx. Lo que ya existía en la ARM no se duplicó
   (Resumen = Inicio, Ingresos = Ventas y Gestión Comercial, Facturación y Facturero = Cobros y Facturas,
   Productos y servicios, Agenda, Auditoría y Ajustes).
   Servidor: Controllers/Finanzas.php (rutas workspace/finanzas…). Archivo de pruebas: construccion/demo/09-finanzas.js.
   ===================================================================================== */
IC.caja = '<rect x="3" y="6.5" width="18" height="13" rx="2.5"/><path d="M3 10.5h18"/><path d="M8 6.5V5a1.5 1.5 0 0 1 1.5-1.5h5A1.5 1.5 0 0 1 16 5v1.5"/><path d="M15.5 15h2"/>';
IC.matriz = '<rect x="3.5" y="3.5" width="17" height="17" rx="2.5"/><path d="M3.5 9h17M3.5 14.5h17M9 3.5v17"/>';
IC.socios = '<circle cx="9" cy="8" r="3"/><path d="M3.5 19.5a5.5 5.5 0 0 1 11 0"/><path d="M16 5.5v6M13 8.5h6"/>';
IC.pausa = '<circle cx="12" cy="12" r="8.5"/><path d="M10 9v6M14 9v6"/>';
IC.plan = '<path d="M4 6.5h2M4 12h2M4 17.5h2"/><path d="M9 6.5h11M9 12h11M9 17.5h7"/>';
IC.deuda = '<rect x="4" y="3.5" width="16" height="17" rx="2.5"/><path d="M8 8h8M8 12h5"/><path d="M14.5 16.5l1.5 1.5 3-3"/>';
IC.clip = '<path d="M20 11.5l-7.8 7.8a5 5 0 0 1-7.1-7.1l8.2-8.2a3.3 3.3 0 0 1 4.7 4.7l-8.2 8.2a1.7 1.7 0 0 1-2.4-2.4l7.5-7.5"/>';
IC.retorno = '<path d="M4 17l5-5 4 4 7-7"/><path d="M4 21h16"/><path d="M15 9h5v5"/>';
IC.image = '<rect x="3.5" y="4.5" width="17" height="15" rx="2.5"/><circle cx="9" cy="10" r="1.75"/><path d="M20.5 15.5l-5-5-8.5 9"/>';
IC.recibo = '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6M9 16h3"/>';

/* El grupo va justo después de Facturación (el orden de GRUPOS es el orden del menú y del Inicio). */
(() => {
  const despues = Object.keys(GRUPOS).slice(Object.keys(GRUPOS).indexOf('facturacion') + 1);
  const guardados = despues.map(k => [k, GRUPOS[k]]); despues.forEach(k => delete GRUPOS[k]);
  GRUPOS.finanzas = {name: 'Finanzas y operaciones', slug: 'finanzas', icon: 'caja', c: 'var(--cat-finanzas)', desc: 'Gastos, inversión, caja, cuentas por pagar, matriz económica, rentabilidad, inversionistas, utilidades y comisiones.'};
  guardados.forEach(([k, v]) => { GRUPOS[k] = v; });
})();
const finVe = () => (!!ME || agoraReady());
/* El dinero lo ven administración, supervisión y los dueños (como en la v12.3). Con permisos por persona manda «Ver» de cada módulo. */
const finDinero = () => finVe() && puede('finanzas');
MODS.finGastos = {g: 'finanzas', view: 'finGastos', name: 'Gastos', icon: 'receipt', path: '/gastos', periodo: true,
  desc: 'En qué se va el dinero, contra el presupuesto, y lo que queda por pagar.', ok: finDinero, n: () => FIN.d ? finPorPagar('gasto').length || null : null};
MODS.finInversion = {g: 'finanzas', view: 'finInversion', name: 'Inversión', icon: 'rocket', path: '/inversion', periodo: true,
  desc: 'Captación, producto y equipos: lo invertido y lo que ha devuelto.', ok: finDinero};
MODS.finCaja = {g: 'finanzas', view: 'finCaja', name: 'Caja', icon: 'caja', path: '/caja', periodo: true,
  desc: 'Libro de caja: cada entrada y salida con el saldo, y cuántos meses aguanta.', ok: finDinero};
MODS.finDeudas = {g: 'finanzas', view: 'finDeudas', name: 'Cuentas por pagar', icon: 'deuda', path: '/cuentas-por-pagar',
  desc: 'Proveedores, comisiones del equipo e inversionistas: a quién se le debe y cuándo vence.', ok: finDinero, n: () => FIN.d ? finVencidas() || null : null};
MODS.finMatriz = {g: 'finanzas', view: 'finMatriz', name: 'Matriz económica', icon: 'matriz', path: '/matriz',
  desc: 'Presupuesto previsto contra lo real, mes a mes, con el flujo de caja.', ok: finDinero};
MODS.finRentabilidad = {g: 'finanzas', view: 'finRentabilidad', name: 'Rentabilidad', icon: 'pie', path: '/rentabilidad', periodo: true,
  desc: 'Estado de resultados del mes y sus márgenes.', ok: finDinero};
MODS.finInversionistas = {g: 'finanzas', view: 'finInversionistas', name: 'Inversionistas', icon: 'coins', path: '/inversionistas',
  desc: 'Quién puso dinero o pagó gastos de su bolsillo, cuánto se le debe y sus recibos.', ok: finDinero};
MODS.finUtilidades = {g: 'finanzas', view: 'finUtilidades', name: 'Utilidades y socios', icon: 'socios', path: '/utilidades', periodo: true,
  desc: 'Los socios, su participación y cómo se reparte la utilidad del mes.', ok: finDinero};
MODS.finComisiones = {g: 'finanzas', view: 'finComisiones', name: 'Comisiones', icon: 'team', path: '/comisiones', periodo: true,
  desc: 'Lo que se le paga al equipo por venta e implementación, pagado y pendiente.', ok: finDinero};
MODS.finPausas = {g: 'clientes', view: 'finPausas', name: 'Pausas de clientes', icon: 'pausa', path: '/pausas', periodo: true,
  desc: 'Clientes en pausa, los días sin servicio y el ingreso fijo detenido.', ok: () => finVe() && puede('datos.consultar')};
MODS.finPlan = {g: 'gestion', view: 'finPlan', name: 'Plan de acción', icon: 'plan', path: '/plan-de-accion',
  desc: 'Lo que se va a mover en los próximos 15, 30, 60 y 90 días.', ok: () => finVe() && puede('datos.consultar')};
const FIN_MODS = ['finGastos', 'finInversion', 'finCaja', 'finDeudas', 'finMatriz', 'finRentabilidad', 'finInversionistas', 'finUtilidades', 'finComisiones', 'finPausas', 'finPlan'];
/* Permisos por persona (Usuarios y roles → Permisos): acciones de cada módulo nuevo. «Eliminar» es anular con motivo. */
Object.assign(MOD_ACCIONES, {finGastos: ['crear', 'editar', 'eliminar', 'descargar'], finInversion: ['crear', 'editar', 'eliminar', 'descargar'], finCaja: ['crear', 'editar', 'eliminar', 'descargar'],
  finDeudas: ['editar', 'descargar'], finMatriz: ['editar', 'descargar'], finRentabilidad: ['descargar'], finInversionistas: ['crear', 'editar', 'eliminar', 'descargar'],
  finUtilidades: ['crear', 'editar', 'eliminar', 'descargar'], finComisiones: ['crear', 'editar', 'eliminar', 'descargar'], finPausas: ['crear', 'editar', 'eliminar', 'descargar'], finPlan: ['crear', 'editar', 'eliminar']});
FIN_MODS.forEach(m => { ACC_ROTULO[m] = {...(ACC_ROTULO[m] || {}), eliminar: ['finPausas', 'finPlan'].includes(m) ? 'Eliminar' : 'Anular'}; if (m === 'finDeudas') ACC_ROTULO[m].editar = 'Registrar pagos'; if (m === 'finMatriz') ACC_ROTULO[m].editar = 'Editar presupuesto'; });
TABLA_MODS.push(...FIN_MODS);

/* ---------- catálogos ---------- */
const FIN_GRUPO = {COGS: 'Costo de atender a los clientes', OPEX: 'Gasto operativo', BELOW: 'Impuestos y depreciación'};
const FIN_CAT_GASTO = {comisiones_venta: ['Comisiones de venta y afiliados', 'COGS'], materiales: ['Materiales y costo directo', 'COGS'], plataformas: ['Plataformas y mensajería (WhatsApp, IA)', 'COGS'],
  nomina: ['Nómina y honorarios', 'OPEX'], alquiler: ['Alquiler y servicios de la sede', 'OPEX'], software: ['Herramientas y licencias de software', 'OPEX'], publicidad: ['Publicidad y pauta', 'OPEX'],
  profesionales: ['Servicios profesionales (contador, legal)', 'OPEX'], internet: ['Internet y telefonía', 'OPEX'], bancarias: ['Comisiones bancarias y de pasarelas', 'OPEX'], formacion: ['Formación y certificaciones', 'OPEX'],
  otros: ['Otros gastos', 'OPEX'], impuestos: ['Impuestos y tasas', 'BELOW'], depreciacion: ['Depreciación de equipos', 'BELOW']};
const FIN_CAT_INV = {captacion: 'Captación de clientes', producto: 'Desarrollo de producto', equipos: 'Equipos y mobiliario', formacion_inv: 'Formación del equipo', otra_inv: 'Otra inversión'};
const FIN_CAT_ENT = {recurrente: 'Ingreso recurrente (mensualidades, planes)', unico: 'Ingreso por única vez (inscripciones, ventas)', otro: 'Otro ingreso'};
const FIN_METODOS = {efectivo: 'Efectivo', transferencia: 'Transferencia', pago_movil: 'Pago móvil', zelle: 'Zelle', binance: 'Binance', paypal: 'PayPal', tarjeta: 'Tarjeta', otro: 'Otro'};
const FIN_HORIZ = {D15: ['Próximos 15 días', '#AD103C'], D30: ['Próximos 30 días', '#282E49'], D60: ['Próximos 60 días', '#FABD4B'], D90: ['Próximos 90 días', '#AD103C']}; /* 2.52.2 · solo colores del manual de marca, sin repetir vecinos */
const FIN_ACC_EST = {pendiente: ['Pendiente', 'sc-gray'], en_curso: ['En curso', 'sc-warn'], hecha: ['Hecha', 'sc-ok']};
const FIN_PAUSA = {solicitud: 'A solicitud del cliente', falta_pago: 'Falta de pago', vacaciones: 'Vacaciones', otro: 'Otro motivo'};
const FIN_MONEDAS = ['USD', 'VES', 'EUR', 'USDT'];

/* ---------- datos ---------- */
const FIN = {d: null, p: null, err: '', f: {gas: {estado: '', cat: '', q: ''}, caja: {tipo: '', q: ''}, cxp: {quien: ''}, mx: {anio: null, modo: 'real'}, com: {persona: ''}}, mxEdit: {}};
function finCargar(force) {
  if (FIN.d && !force && FIN.clave === String(ESPACIO?.id ?? '')) return Promise.resolve(FIN.d);
  FIN.p ??= agoraApi('workspace/finanzas').then(d => { FIN.d = d; FIN.err = ''; FIN.clave = String(ESPACIO?.id ?? ''); return d; }).catch(e => { FIN.err = e.message; throw e; }).finally(() => { FIN.p = null; });
  return FIN.p;
}
const finRecargar = () => finCargar(true).then(() => repaint());
const finRegs = (tipo, conAnulados = false) => (FIN.d?.registros || []).filter(r => r.tipo === tipo && (conAnulados || !r.anulado));
const finPor = id => (FIN.d?.registros || []).find(r => r.id === id) || null;
const finHoy = () => FIN.d?.hoy || finYmd(new Date());
const finMesDe = f => String(f || '').slice(0, 7);
const finAcc = (mod, acc) => esSuperAdmin() || !!FIN.d?.puede?.[mod]?.[acc];
const finUsd = (v, dec = 2) => { const n = Number(v) || 0, t = new Intl.NumberFormat('es-VE', {minimumFractionDigits: dec, maximumFractionDigits: dec}).format(Math.abs(n)); return `${n < 0 && t.replace(/[0,.]/g, '') ? '−' : ''}US$ ${t}`; };
const finUsd0 = v => finUsd(v, 0);
const finPct = (v, dec = 1) => v == null || !isFinite(v) ? '—' : `${new Intl.NumberFormat('es-VE', {minimumFractionDigits: 0, maximumFractionDigits: dec}).format(v)} %`;
const finFecha = f => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(f || ''); return m ? `${m[3]}/${m[2]}/${m[1]}` : '—'; };
const finDias = (a, b) => Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 864e5);
const finFinMes = ym => { const [y, m] = ym.split('-').map(Number); return `${ym}-${String(new Date(Date.UTC(y, m, 0)).getUTCDate()).padStart(2, '0')}`; };
const finExtras = clase => (FIN.d?.config?.categoriasExtra || []).filter(c => c.clase === clase);
function finCats(clase) {
  if (clase === 'gasto') return [...Object.entries(FIN_CAT_GASTO).map(([id, [n, g]]) => ({id, nombre: n, grupo: g})), ...finExtras('gasto').map(c => ({id: c.id, nombre: c.nombre, grupo: c.grupo || 'OPEX'}))];
  if (clase === 'inversion') return [...Object.entries(FIN_CAT_INV).map(([id, n]) => ({id, nombre: n})), ...finExtras('inversion')];
  return Object.entries(FIN_CAT_ENT).map(([id, n]) => ({id, nombre: n.replace(/ \(.*\)$/, '')}));
}
const finCatNombre = (clase, id) => finCats(clase).find(c => c.id === id)?.nombre || 'Sin categoría';
const finGrupoDe = id => finCats('gasto').find(c => c.id === id)?.grupo || 'OPEX';
const finNombre = r => r ? `${r.datos.nombre || ''} ${r.datos.apellido || ''}`.trim() : '—';
function finPagadoPor(clave) {
  if (!clave || clave === 'empresa') return 'La empresa';
  const [k, id] = String(clave).split(':'); const r = finPor(Number(id)); return r ? finNombre(r) : (k === 'inv' ? 'Un inversionista' : 'Un socio');
}
const finEsAnulado = r => !!r.anulado;

/* ---------- cálculos (los mismos criterios de la v12.3) ----------
   · Un egreso por pagar no sale de la caja hasta «Registrar pago» (sale en la fecha del pago).
   · Un gasto o inversión que pagó un inversionista o un socio de su bolsillo NO sale de la caja: queda como deuda con esa persona.
   · Los aportes en efectivo o préstamo ENTRAN a la caja; los aportes en especie no. Los recibos (devoluciones y utilidades) SALEN.
   · Las comisiones salen de la caja cuando SE PAGAN. En resultados cuentan en el mes en que se generan (costo de atender). */
function finMovimientos() {
  const out = [];
  for (const r of finRegs('entrada')) out.push({fecha: r.fecha, tipo: 'entrada', clase: 'Cobro', sc: 'sc-ok', concepto: r.datos.concepto, sub: [r.datos.cliente, FIN_METODOS[r.datos.metodo], r.datos.referencia && 'ref. ' + r.datos.referencia].filter(Boolean).join(' · '), ent: r.usd, sal: 0, r});
  for (const r of finRegs('aporte')) if (r.datos.forma !== 'especie') out.push({fecha: r.fecha, tipo: 'aporte', clase: 'Aporte', sc: 'sc-info', concepto: r.datos.concepto, sub: `De ${finNombre(finPor(r.ref))}${r.datos.forma === 'prestamo' || r.datos.reembolsable ? ' · se le debe' : ' · no reembolsable'}`, ent: r.usd, sal: 0, r});
  for (const r of finRegs('egreso')) {
    if (!r.datos.pagado) continue;
    const esp = r.datos.pagadoPor && r.datos.pagadoPor !== 'empresa';
    out.push({fecha: r.datos.fechaPago || r.fecha, tipo: 'egreso', clase: esp ? 'Pagado por un tercero' : (r.datos.clase === 'inversion' ? 'Inversión' : 'Gasto'), sc: esp ? 'sc-gray' : (r.datos.clase === 'inversion' ? 'sc-info' : 'sc-bad'),
      concepto: r.datos.concepto, sub: `${finCatNombre(r.datos.clase, r.datos.categoria)}${r.datos.proveedor ? ' · a ' + r.datos.proveedor : ''}${esp ? ' · lo pagó ' + finPagadoPor(r.datos.pagadoPor) + ' de su bolsillo (no sale de la caja)' : ''}`, ent: 0, sal: esp ? 0 : r.usd, r});
  }
  for (const r of finRegs('comision')) if (r.datos.pagada) out.push({fecha: r.datos.fechaPago || r.fecha, tipo: 'comision', clase: 'Comisión', sc: 'sc-warn', concepto: r.datos.concepto, sub: `A ${finNombre(finPor(r.ref))}`, ent: 0, sal: r.usd, r});
  for (const r of finRegs('recibo')) out.push({fecha: r.fecha, tipo: 'recibo', clase: r.datos.tipoRecibo === 'utilidad' ? 'Pago de utilidad' : 'Pago a inversionista', sc: 'sc-info', concepto: r.datos.concepto, sub: `Recibo ${r.numero || ''} · a ${r.datos.beneficiario}`, ent: 0, sal: r.usd, r});
  return out.sort((a, b) => String(a.fecha).localeCompare(String(b.fecha)) || (b.ent - a.ent));
}
const finInicio = () => FIN.d?.config?.inicio || '0000-00';
function finLibro(ym) {
  const movs = finMovimientos().filter(m => finMesDe(m.fecha) >= finInicio());
  let saldo = Number(FIN.d?.config?.saldoInicial) || 0;
  for (const m of movs) if (finMesDe(m.fecha) < ym) saldo += m.ent - m.sal;
  const abre = saldo, filas = movs.filter(m => finMesDe(m.fecha) === ym).map(m => { saldo += m.ent - m.sal; return {...m, saldo}; });
  return {abre, cierra: saldo, filas, ent: filas.reduce((t, m) => t + m.ent, 0), sal: filas.reduce((t, m) => t + m.sal, 0)};
}
const finSaldo = ym => finLibro(ym).cierra;
function finKpi(ym) {
  const eg = finRegs('egreso').filter(r => finMesDe(r.fecha) === ym), ent = finRegs('entrada').filter(r => finMesDe(r.fecha) === ym);
  const com = finRegs('comision').filter(r => finMesDe(r.fecha) === ym);
  const sum = (l, f = r => r.usd) => l.reduce((t, r) => t + (Number(f(r)) || 0), 0);
  const gastos = eg.filter(r => r.datos.clase === 'gasto'), inv = eg.filter(r => r.datos.clase === 'inversion');
  const porGrupo = g => sum(gastos.filter(r => finGrupoDe(r.datos.categoria) === g));
  const ingresos = sum(ent), rec = sum(ent.filter(r => r.datos.categoria === 'recurrente')), uni = sum(ent.filter(r => r.datos.categoria === 'unico')), otros = ingresos - rec - uni;
  const comisiones = sum(com), cogs = porGrupo('COGS') + comisiones, opex = porGrupo('OPEX'), below = porGrupo('BELOW');
  const ebitda = ingresos - cogs - opex, antes = ebitda - below, inversion = sum(inv), resultado = antes - inversion;
  return {ingresos, rec, uni, otros, comisiones, cogs, opex, below, gasto: sum(gastos), ebitda, antes, inversion, resultado,
    margenBruto: ingresos ? (ingresos - cogs) / ingresos * 100 : null, margenOp: ingresos ? ebitda / ingresos * 100 : null, margenNeto: ingresos ? antes / ingresos * 100 : null, gastos, inv, ent, com};
}
const finMesesHasta = (ym, n) => Array.from({length: n}, (_, i) => mesSuma(ym, i - n + 1));
function finAguanta(ym) {
  // 2.50.20 · Promedia solo los meses que la caja tiene: con dos meses, dividir entre tres inflaba lo que aguanta.
  const con = finMesesHasta(ym, 3).filter(m => m >= finInicio()), saldo = finSaldo(ym), consumo = con.map(m => { const l = finLibro(m); return l.sal - l.ent; });
  const prom = consumo.reduce((t, v) => t + v, 0) / (con.length || 1);
  return {saldo, prom, meses: prom > 0 ? saldo / prom : null};
}
function finPresup(ym) { const y = ym.slice(0, 4); return FIN.d?.presupuesto?.[y] || {}; }
const finPrev = (clave, ym) => { const v = finPresup(ym)[`${clave}|${ym}`]; return v == null ? null : Number(v); };
const finPorPagar = clase => finRegs('egreso').filter(r => !r.datos.pagado && (!clase || r.datos.clase === clase));
const finVencidas = () => finPorPagar().filter(r => r.datos.vence && r.datos.vence < finHoy()).length;
function finInversionista(id) {
  const ap = finRegs('aporte').filter(r => r.ref === id), eg = finRegs('egreso').filter(r => r.datos.pagadoPor === 'inv:' + id), rc = finRegs('recibo').filter(r => r.datos.tipoRecibo === 'inversionista' && r.ref === id);
  const s = l => l.reduce((t, r) => t + (Number(r.usd) || 0), 0);
  const reemb = s(ap.filter(r => r.datos.reembolsable)), capital = s(ap.filter(r => !r.datos.reembolsable && r.datos.forma !== 'especie')), especie = s(ap.filter(r => r.datos.forma === 'especie'));
  const gastos = s(eg.filter(r => r.datos.clase === 'gasto')), inv = s(eg.filter(r => r.datos.clase === 'inversion')), devuelto = s(rc);
  return {reemb, capital, especie, gastos, inv, devuelto, aportado: reemb + capital + especie + gastos + inv, deuda: Math.max(0, reemb + gastos + inv - devuelto), n: ap.length + eg.length + rc.length, ap, eg, rc};
}
/* Reparto al centavo: cada socio su parte entera y los centavos que sobran a los restos más grandes. Meses con pérdida no se reparten. */
function finReparto(utilidad, socios) {
  const cents = Math.round((Number(utilidad) || 0) * 100), total = socios.reduce((t, s) => t + (Number(s.datos.participacion) || 0), 0);
  if (cents <= 0 || !socios.length) return {positivo: false, filas: socios.map(s => ({s, cents: 0})), repartido: 0, libre: Math.max(0, cents)};
  const base = socios.map(s => { const ex = cents * (Number(s.datos.participacion) || 0) / 10000; return {s, cents: Math.floor(ex), resto: ex - Math.floor(ex)}; });
  const objetivo = Math.round(cents * total / 10000); let falta = objetivo - base.reduce((t, x) => t + x.cents, 0);
  [...base].sort((a, b) => b.resto - a.resto).forEach(x => { if (falta > 0) { x.cents++; falta--; } });
  return {positivo: true, filas: base, repartido: objetivo, libre: cents - objetivo};
}
const finUtilMes = ym => finKpi(ym).resultado;

/* ---------- piezas de pantalla (las mismas de la ARM) ---------- */
const finHead = (titulo, lede, acts = '') => head('Finanzas y operaciones', titulo, lede, acts);
const finTarj = (cls, ic, t, val, det, sub = '') => `<div class="ag-resumen ${cls}"><span class="ag-resumen-ic" aria-hidden="true">${icon(ic)}</span><span class="ag-resumen-t">${t}</span>${sub ? `<span class="ag-resumen-s">${sub}</span>` : ''}<strong class="ag-resumen-v">${val}</strong><span class="ag-resumen-d">${det}</span></div>`;
/** «Cifras de …»: la caja del ecosistema (Gestión Comercial), 3 por fila, cada cifra con su descripción y su pie. */
const finCifras = (titulo, tarjetas) => `<section class="inicio-resumen gc-caja fin-cifras" aria-label="${esc(titulo)}"><header class="inicio-resumen-h"><h2>${esc(titulo)}</h2></header><div class="gc-caja-g">${tarjetas.join('')}</div></section>`;
const finSc = (t, c) => `<span class="sc ${c}">${esc(t)}</span>`;
const finVacio = (ic, t, d, acc = '') => `<div class="int-vacio fin-vacio">${icon(ic)}<b>${esc(t)}</b><p>${esc(d)}</p>${acc}</div>`;
const finTabla = (cols, filas, {pie = null, vacio = '', cls = '', nombre = ''} = {}) => filas.length
  ? `<div class="tw full"><table class="fin-t ${cls}"${nombre ? ` data-nombre="${esc(nombre)}"` : ''}><thead><tr>${cols.map(c => `<th${c.n ? ' class="n"' : ''}>${c.l}</th>`).join('')}</tr></thead><tbody>${filas.join('')}</tbody>${pie ? `<tfoot><tr>${pie.map((v, i) => `<td${cols[i]?.n ? ' class="n"' : ''}>${v}</td>`).join('')}</tr></tfoot>` : ''}</table></div>`
  : vacio;
const finMesTxt = ym => mesNombre(ym);
const finNoCarga = titulo => FIN.err ? finHead(titulo, '') + `<section class="panel"><p class="empty"><b>No se pudieron leer las finanzas</b>${esc(FIN.err)}<br><button class="btn btn-cta" type="button" data-fin="recargar">Volver a intentar</button></p></section>` : loading(titulo);
const finBtn = (act, txt, {cls = '', ic = '', id = '', extra = ''} = {}) => `<button type="button" class="btn ${cls}" data-fin="${act}"${id !== '' ? ` data-id="${esc(id)}"` : ''} ${extra}>${ic ? icon(ic) : ''}${txt}</button>`;
const finAccBtn = (act, txt, id, cls = '') => `<button type="button" class="btn btn-sm ${cls}" data-fin="${act}" data-id="${esc(id)}">${txt}</button>`;
/** Columnas por mes (SVG propio, sin bibliotecas): barras agrupadas y una línea opcional. */
function finColumnas(labels, series, linea = null, {alto = 200, fmt = finUsd0} = {}) {
  const W = 640, H = alto, pl = 56, pb = 26, pt = 12, n = labels.length; if (!n) return '';
  const vals = [...series.flatMap(s => s.v), ...(linea ? linea.v : [])].map(v => Number(v) || 0);
  let max = Math.max(1, ...vals), min = Math.min(0, ...vals); const paso = (() => { const r = (max - min) / 4, p = 10 ** Math.floor(Math.log10(r || 1)), f = r / p; return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * p; })();
  max = Math.ceil(max / paso) * paso; min = Math.floor(min / paso) * paso;
  const y = v => pt + (H - pt - pb) * (1 - (v - min) / ((max - min) || 1)), gw = (W - pl - 8) / n, bw = Math.max(4, Math.min(26, (gw - 8) / Math.max(1, series.length)));
  let g = ''; for (let v = min; v <= max + paso / 2; v += paso) g += `<line x1="${pl}" x2="${W - 4}" y1="${y(v)}" y2="${y(v)}" class="fin-g-l"/><text x="${pl - 6}" y="${y(v) + 4}" text-anchor="end" class="fin-g-t">${esc(fmt(v))}</text>`;
  labels.forEach((l, i) => {
    const x0 = pl + gw * i + (gw - bw * series.length) / 2;
    series.forEach((s, k) => { const v = Number(s.v[i]) || 0, a = y(Math.max(0, v)), b = y(Math.min(0, v)); g += `<rect x="${x0 + k * bw}" y="${a}" width="${bw - 2}" height="${Math.max(1, b - a)}" rx="3" fill="${s.c}"><title>${esc(l)} · ${esc(s.n)}: ${esc(fmt(v))}</title></rect>`; });
    g += `<text x="${pl + gw * i + gw / 2}" y="${H - 8}" text-anchor="middle" class="fin-g-t">${esc(l)}</text>`;
  });
  if (linea) g += `<polyline fill="none" stroke="${linea.c}" stroke-width="2.5" stroke-linejoin="round" points="${linea.v.map((v, i) => `${pl + gw * i + gw / 2},${y(Number(v) || 0)}`).join(' ')}"/>` + linea.v.map((v, i) => `<circle cx="${pl + gw * i + gw / 2}" cy="${y(Number(v) || 0)}" r="3.5" fill="${linea.c}"><title>${esc(labels[i])} · ${esc(linea.n)}: ${esc(fmt(v))}</title></circle>`).join('');
  const ley = [...series, ...(linea ? [linea] : [])].map(s => `<span><i style="background:${s.c}"></i>${esc(s.n)}</span>`).join('');
  return `<figure class="fin-graf"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(series.map(s => s.n).join(', '))} por mes">${g}</svg><figcaption class="fin-ley">${ley}</figcaption></figure>`;
}
const finBarra = (v, max, c = 'var(--brand)') => `<span class="fin-barra" aria-hidden="true"><i style="width:${Math.max(0, Math.min(100, 100 * (Number(v) || 0) / (max || 1)))}%;background:${c}"></i></span>`;

/* ---------- formularios (mismo esquema .bx de la ARM) ---------- */
const finFld = (label, control, {req = false, cls = '', ayuda = ''} = {}) => `<label class="fld ${cls}"><span class="fld-l">${label}${req ? ' <span class="req" aria-hidden="true">*</span>' : ''}</span>${control}${ayuda ? `<small class="fld-a">${ayuda}</small>` : ''}</label>`;
const finIn = (name, val = '', {ph = '', max = 160, type = 'text', mode = '', req = false, extra = ''} = {}) => `<input name="${name}" type="${type}" ${mode ? `inputmode="${mode}"` : ''} maxlength="${max}" value="${esc(val ?? '')}" ${ph ? `placeholder="${esc(ph)}"` : ''} ${req ? 'required' : ''} ${extra}>`;
const finSel = (name, opts, val = '', extra = '') => `<select name="${name}" ${extra}>${opts.map(([v, t]) => `<option value="${esc(v)}" ${String(v) === String(val ?? '') ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select>`;
const finMontoTxt = v => v == null || v === '' ? '' : NF.format(Number(v));
/** «1.234,56», «1.500», «1234.56» o «25,5» → número; null si está vacío. 2.50.20: un punto con tres cifras detrás separa miles
    («1.500» se guardaba como 1,50); en las tasas (`tasa`) el punto sigue siendo decimal, porque llevan tres o más. */
function finNum(t, {vacio = null, tasa = false} = {}) {
  let s = String(t ?? '').trim().replace(/\s|US\$|\$/g, ''); if (s === '') return vacio;
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.'); else if ((s.match(/\./g) || []).length > 1 || (!tasa && /^-?[1-9]\d{0,2}\.\d{3}$/.test(s))) s = s.replace(/\./g, '');
  return /^-?\d+(\.\d+)?$/.test(s) ? Number(s) : NaN;
}
/** Tasa sugerida (unidades de la moneda por 1 US$) con las tasas del día que ya trae el cintillo. */
function finTasaSugerida(mon) {
  if (mon === 'USD' || mon === 'USDT') return 1;
  const bcv = Number(typeof tasaDe === 'function' ? tasaDe('BCV')?.tasa : 0) || 0;
  if (mon === 'VES') return bcv || '';
  const eur = Number(typeof tasaDe === 'function' ? tasaDe('BCV_EUR')?.tasa : 0) || 0;
  return bcv && eur ? Math.round(bcv / eur * 10000) / 10000 : '';
}
/** Monto + moneda + tasa (la tasa solo si no es US$) con la equivalencia en vivo. */
const finDineroCampos = (v, et = 'Monto') => `<div class="bx-row">${finFld(et, finIn('monto', finMontoTxt(v.monto), {mode: 'decimal', ph: '0,00', max: 18}), {req: true})}
  ${finFld('Moneda', finSel('moneda', FIN_MONEDAS.map(m => [m, m === 'VES' ? 'Bolívares (VES)' : m === 'USDT' ? 'USDT' : m === 'EUR' ? 'Euros (EUR)' : 'Dólares (US$)']), v.moneda || 'USD'))}
  <span data-fin-tasa ${(v.moneda || 'USD') === 'USD' ? 'hidden' : ''}>${finFld('Tasa (por 1 US$)', finIn('tasa', v.tasa && v.moneda !== 'USD' ? String(v.tasa).replace('.', ',') : '', {mode: 'decimal', ph: 'Ej: 256,43', max: 18}))}</span></div><p class="fin-eq src" data-fin-eq role="status"></p>`;
function finDineroMontar(f) {
  const eq = f.querySelector('[data-fin-eq]'), caja = f.querySelector('[data-fin-tasa]'); if (!eq) return;
  const sync = () => {
    const mon = f.moneda.value, m = finNum(f.monto.value), t = mon === 'USD' ? 1 : finNum(f.tasa.value, {tasa: true});
    caja.hidden = mon === 'USD';
    eq.textContent = m == null ? '' : isNaN(m) ? 'Revisa el monto: usa solo números, con coma para los decimales.' : mon === 'USD' ? '' : !(t > 0) ? 'Escribe la tasa: cuántos ' + mon + ' vale 1 US$.' : `Equivale a ${finUsd(m / t)}.`;
  };
  f.moneda.addEventListener('change', () => { if (!f.tasa.value) { const s = finTasaSugerida(f.moneda.value); if (s) f.tasa.value = String(s).replace('.', ','); } sync(); });
  f.monto.addEventListener('input', sync); f.tasa.addEventListener('input', sync); sync();
}
const finDineroLeer = (f, out) => { out.monto = finNum(f.monto.value); out.moneda = f.moneda.value; out.tasa = out.moneda === 'USD' ? 1 : finNum(f.tasa.value, {tasa: true}); if (out.monto == null || isNaN(out.monto) || out.monto <= 0) throw new Error('Escribe el monto (mayor que cero).'); if (out.moneda !== 'USD' && !(out.tasa > 0)) throw new Error('Escribe la tasa de cambio: cuánto vale 1 US$ en ' + out.moneda + '.'); return out; };
const finPagoCampos = (v, {req = false} = {}) => `<div class="bx-row">${finFld('Método de pago', finSel('metodo', [['', 'Elige…'], ...Object.entries(FIN_METODOS)], v.metodo || ''), {req})}${finFld('Referencia', finIn('referencia', v.referencia, {ph: 'N.º de operación', max: 60}))}</div>`;
/**
 * Ventana con formulario. onSubmit(f) devuelve la promesa del guardado (o lanza un Error con el mensaje para la persona).
 * El botón principal queda ocupado mientras corre su propia petición.
 */
function finModal(titulo, sub, cuerpo, etiqueta, onSubmit, {wide = false, borrar = null, montar = null, pie = ''} = {}) {
  const s = openModal(modalHead(titulo, sub) + `<form class="bx-form fin-form" novalidate>${cuerpo}<p class="fld-err" role="alert"></p>
    <div class="bx-foot"><p class="bx-help">${pie || 'Los campos con <span class="req">*</span> son obligatorios. Los montos admiten coma para los decimales: 25,50.'}</p><div class="acts">${borrar ? `<button class="btn btn-danger" type="button" data-borrar>${esc(borrar.txt || 'Eliminar')}</button>` : ''}<button class="btn" type="button" data-close>Cancelar</button><button class="btn btn-cta" type="submit">${esc(etiqueta)}</button></div></div></form>`, {wide});
  const f = s.querySelector('form'), err = s.querySelector('.fld-err'), ok = f.querySelector('[type=submit]');
  s.querySelectorAll('[data-close]').forEach(b => b.onclick = () => closeModal());
  if (montar) montar(f, s);
  f.onsubmit = async e => {
    e.preventDefault(); err.textContent = ''; ok.disabled = true; ok.setAttribute('aria-busy', 'true');
    try { const msg = await onSubmit(f); closeModal(); if (msg) toast(msg); await finRecargar(); }
    catch (x) { err.textContent = x.message || 'No se pudo guardar.'; }
    finally { ok.disabled = false; ok.removeAttribute('aria-busy'); }
  };
  if (borrar) s.querySelector('[data-borrar]').onclick = async ev => { const b = ev.currentTarget; b.disabled = true; try { const msg = await borrar.fn(); closeModal(); if (msg) toast(msg); await finRecargar(); } catch (x) { err.textContent = x.message; } finally { b.disabled = false; } };
  return s;
}
const finApi = (ruta, metodo, body) => agoraApi('workspace/finanzas' + ruta, {method: metodo, body});

/* Registrar egreso: un solo formulario para gasto e inversión (v12.3 · F1). Cambiar de uno a otro conserva lo escrito. */
function finEgreso(r, clase = 'gasto') {
  const v = r ? {...r.datos, fecha: r.fecha} : {clase, fecha: finHoy(), moneda: 'USD', pagado: true, pagadoPor: 'empresa', fechaPago: finHoy()};
  const pagadores = [['empresa', 'La empresa'], ...finRegs('inversionista').map(x => ['inv:' + x.id, 'Inversionista · ' + finNombre(x)]), ...finRegs('socio').map(x => ['soc:' + x.id, 'Socio · ' + finNombre(x)])];
  const catOpts = cl => cl === 'gasto' ? Object.entries(FIN_GRUPO).map(([g, n]) => `<optgroup label="${esc(n)}">${finCats('gasto').filter(c => c.grupo === g).map(c => `<option value="${esc(c.id)}" ${v.categoria === c.id ? 'selected' : ''}>${esc(c.nombre)}</option>`).join('')}</optgroup>`).join('')
    : finCats('inversion').map(c => `<option value="${esc(c.id)}" ${v.categoria === c.id ? 'selected' : ''}>${esc(c.nombre)}</option>`).join('');
  const cuerpo = `<div class="seg fin-seg" role="radiogroup" aria-label="Tipo de egreso"><span class="seg-thumb"></span>${[['gasto', 'Gasto'], ['inversion', 'Inversión']].map(([k, t]) => `<button type="button" class="seg-b ${v.clase === k ? 'is-on' : ''}" role="radio" aria-checked="${v.clase === k}" data-clase="${k}">${t}</button>`).join('')}</div>
    <input type="hidden" name="clase" value="${esc(v.clase)}">
    <div class="bx-grid">
    <fieldset class="bx"><legend>${icon('receipt')}Egreso</legend>
      ${finFld('Concepto', finIn('concepto', v.concepto, {ph: 'Ej: Pago del contador', req: true, extra: 'autofocus'}), {req: true})}
      <div class="bx-row">${finFld('Categoría', `<select name="categoria" required>${catOpts(v.clase)}</select>`, {req: true})}${finFld('Fecha', finIn('fecha', v.fecha, {type: 'date', req: true}), {req: true})}</div>
      ${finDineroCampos(v)}
      <div class="bx-row">${finFld('A quién se le paga', finIn('proveedor', v.proveedor, {ph: 'Proveedor o beneficiario', max: 120}))}${finFld('N.º de factura del proveedor', finIn('factura', v.factura, {ph: 'Opcional', max: 40}))}</div>
    </fieldset>
    <fieldset class="bx"><legend>${icon('wallet')}Pago</legend>
      ${finFld('¿Quién lo pagó?', finSel('pagadoPor', pagadores, v.pagadoPor || 'empresa'), {ayuda: 'Si lo pagó un inversionista o un socio de su bolsillo, no sale de la caja: queda como deuda con esa persona.'})}
      <label class="bx-check" data-fin-pagado><input type="checkbox" name="pagado" ${v.pagado !== false ? 'checked' : ''}> Ya está pagado</label>
      <div data-si-pagado>${finPagoCampos(v)}${finFld('Fecha del pago', finIn('fechaPago', v.fechaPago || v.fecha, {type: 'date'}))}</div>
      <div data-si-debe>${finFld('Vence', finIn('vence', v.vence || '', {type: 'date'}), {req: true, ayuda: 'Queda en Cuentas por pagar y no sale de la caja hasta que pulses «Registrar pago».'})}</div>
      ${finFld('Nota', `<textarea name="nota" rows="2" maxlength="400" placeholder="Opcional">${esc(v.nota || '')}</textarea>`)}
    </fieldset></div>`;
  const mod = v.clase === 'inversion' ? 'finInversion' : 'finGastos';
  return finModal(r ? 'Editar egreso' : 'Registrar egreso', 'Gasto o inversión: quién lo pagó, a quién y si ya está pagado. Con servidor, después puedes adjuntar la factura y el comprobante.', cuerpo, r ? 'Guardar cambios' : 'Registrar egreso', async f => {
    const d = finDineroLeer(f, {clase: f.clase.value, categoria: f.categoria.value, concepto: f.concepto.value.trim(), fecha: f.fecha.value, pagadoPor: f.pagadoPor.value, proveedor: f.proveedor.value.trim(), factura: f.factura.value.trim(), nota: f.nota.value.trim()});
    if (!d.concepto) throw new Error('Escribe el concepto.'); if (!d.fecha) throw new Error('Elige la fecha.');
    d.pagado = d.pagadoPor !== 'empresa' || f.pagado.checked;
    if (d.pagado) { d.metodo = f.metodo.value || 'otro'; d.referencia = f.referencia.value.trim(); d.fechaPago = f.fechaPago.value || d.fecha; } else { d.vence = f.vence.value; if (!d.vence) throw new Error('Escribe cuándo vence: queda por pagar.'); }
    if (r) await finApi('/' + r.id, 'PUT', {datos: d}); else await finApi('', 'POST', {tipo: 'egreso', datos: d});
    return r ? 'Egreso actualizado.' : d.pagado ? 'Egreso registrado.' : 'Egreso registrado como por pagar.';
  }, {wide: true, montar: f => {
    finDineroMontar(f); placeThumbs(f.closest('.scrim'));
    const sync = () => { const terceros = f.pagadoPor.value !== 'empresa'; if (terceros) f.pagado.checked = true; f.pagado.disabled = terceros; const pg = f.pagado.checked; f.querySelector('[data-si-pagado]').hidden = !pg; f.querySelector('[data-si-debe]').hidden = pg; };
    f.pagadoPor.onchange = sync; f.pagado.onchange = sync; sync();
    f.querySelectorAll('[data-clase]').forEach(b => b.onclick = () => {
      if (f.clase.value === b.dataset.clase) return; f.clase.value = b.dataset.clase;
      f.querySelectorAll('[data-clase]').forEach(x => { x.classList.toggle('is-on', x === b); x.setAttribute('aria-checked', String(x === b)); });
      f.categoria.innerHTML = catOpts(b.dataset.clase); placeThumbs(f.closest('.scrim'), true);
    });
  }, borrar: r && finAcc(mod, 'eliminar') ? {txt: 'Anular', fn: () => { setTimeout(() => finAnular(r), 0); return null; }} : null});
}
function finPagar(r) {
  const esCom = r.tipo === 'comision';
  return finModal('Registrar pago', `${esc(r.datos.concepto)} · ${finUsd(r.usd)}${!esCom && r.datos.proveedor ? ' · a ' + esc(r.datos.proveedor) : ''}${esCom ? ' · a ' + esc(finNombre(finPor(r.ref))) : ''}`, `<div class="bx-grid fin-1"><fieldset class="bx"><legend>${icon('wallet')}Pago</legend>
    ${finFld('Fecha del pago', finIn('fechaPago', finHoy(), {type: 'date', req: true}), {req: true})}${finPagoCampos({}, {req: true})}</fieldset></div>`, 'Registrar pago', async f => {
    if (!f.metodo.value) throw new Error('Elige el método de pago.');
    await finApi(`/${r.id}/pagar`, 'POST', {fechaPago: f.fechaPago.value, metodo: f.metodo.value, referencia: f.referencia.value.trim()});
    return 'Pago registrado: ya sale de la caja en la fecha del pago.';
  });
}
function finAnular(r) {
  return finModal('Anular registro', `${esc(r.datos.concepto || r.datos.titulo || '')}${r.usd != null ? ' · ' + finUsd(r.usd) : ''}. Queda en la lista de anulados con tu nombre, la fecha y el motivo, y en la Auditoría.`,
    `<div class="bx-grid fin-1"><fieldset class="bx"><legend>${icon('warn')}Motivo</legend>${finFld('¿Por qué lo anulas?', `<textarea name="motivo" rows="3" maxlength="300" required autofocus placeholder="Ej: se registró dos veces"></textarea>`, {req: true})}</fieldset></div>`, 'Anular', async f => {
      const m = f.motivo.value.trim(); if (m.length < 4) throw new Error('Escribe el motivo (al menos 4 letras).');
      await finApi(`/${r.id}/anular`, 'POST', {motivo: m}); return 'Registro anulado.';
    });
}
/* Adjuntos: factura del proveedor, recibo o comprobante del pago (PDF o foto, hasta 6 MB). */
async function finAdjuntos(r) {
  const s = openModal(modalHead('Adjuntos', `${esc(r.datos.concepto || r.datos.beneficiario || '')} · PDF o foto de la factura, el recibo o el comprobante del pago.`) + `<div class="fin-adj" data-lista><p class="src">Cargando…</p></div>
    <form class="bx-form" novalidate><div class="bx-grid fin-1"><fieldset class="bx"><legend>${icon('clip')}Agregar archivo</legend>
      <div class="bx-row">${finFld('Qué es', finSel('clase', [['factura', 'Factura del proveedor'], ['recibo', 'Recibo'], ['comprobante', 'Comprobante del pago'], ['otro', 'Otro documento']], 'factura'))}
      ${finFld('Archivo', '<input type="file" name="archivo" accept="application/pdf,image/jpeg,image/png,image/webp,image/heic">', {req: true})}</div></fieldset></div>
      <p class="fld-err" role="alert"></p><div class="bx-foot"><p class="bx-help">PDF, JPG, PNG, WEBP o HEIC, hasta 6 MB.</p><div class="acts"><button class="btn" type="button" data-close>Cerrar</button><button class="btn btn-cta" type="submit">Adjuntar</button></div></div></form>`);
  const lista = s.querySelector('[data-lista]'), f = s.querySelector('form'), err = s.querySelector('.fld-err'), ok = f.querySelector('[type=submit]');
  s.querySelectorAll('[data-close]').forEach(b => b.onclick = () => { closeModal(); finRecargar(); });
  const puedeEd = finAcc(finModMovimiento(r), 'editar') || finAcc(finModMovimiento(r), 'crear');
  const pintar = items => {
    lista.innerHTML = items.length ? `<ul class="fin-adj-l">${items.map(a => `<li>${icon(a.mime === 'application/pdf' ? 'invoice' : 'image')}<span><b>${esc(a.nombre)}</b><small>${esc({factura: 'Factura del proveedor', recibo: 'Recibo', comprobante: 'Comprobante del pago', otro: 'Documento'}[a.clase] || 'Documento')} · ${esc(int(Math.max(1, Math.round(a.bytes / 1024))))} KB · ${esc(a.por || '')} · ${finFecha(a.en)}</small></span><button type="button" class="btn btn-sm" data-ver="${a.id}">Ver</button>${puedeEd ? `<button type="button" class="icon-btn con-tx" data-quitar="${a.id}">Quitar</button>` : ''}</li>`).join('')}</ul>` : '<p class="src">Todavía no hay archivos adjuntos.</p>';
    lista.querySelectorAll('[data-ver]').forEach(b => b.onclick = async () => { b.disabled = true; try { const a = await finApi('/adjuntos/' + b.dataset.ver, 'GET'); const bin = atob(a.contenido), u8 = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i); const url = URL.createObjectURL(new Blob([u8], {type: a.mime})); const w = window.open(url, '_blank', 'noopener'); if (!w) { const l = document.createElement('a'); l.href = url; l.download = a.nombre; l.click(); } setTimeout(() => URL.revokeObjectURL(url), 60000); } catch (x) { toast(x.message); } finally { b.disabled = false; } });
    lista.querySelectorAll('[data-quitar]').forEach(b => b.onclick = async () => { b.disabled = true; try { pintar((await finApi('/adjuntos/' + b.dataset.quitar, 'DELETE')).items); toast('Adjunto quitado.'); } catch (x) { toast(x.message); b.disabled = false; } });
  };
  if (!puedeEd) f.hidden = true;
  f.onsubmit = async e => {
    e.preventDefault(); err.textContent = ''; const file = f.archivo.files[0];
    if (!file) { err.textContent = 'Elige el archivo.'; return; } if (file.size > 6291456) { err.textContent = 'El archivo pasa de 6 MB. Usa uno más liviano.'; return; }
    ok.disabled = true; ok.setAttribute('aria-busy', 'true');
    try {
      const b64 = await new Promise((res, rej) => { const rd = new FileReader(); rd.onload = () => res(String(rd.result).split(',')[1] || ''); rd.onerror = () => rej(new Error('No se pudo leer el archivo.')); rd.readAsDataURL(file); });
      const mime = file.type || (/\.pdf$/i.test(file.name) ? 'application/pdf' : /\.heic$/i.test(file.name) ? 'image/heic' : '');
      pintar((await finApi(`/${r.id}/adjuntos`, 'POST', {nombre: file.name.slice(0, 150), mime, clase: f.clase.value, contenido: b64})).items); f.archivo.value = ''; toast('Archivo adjuntado.');
    } catch (x) { err.textContent = x.message; } finally { ok.disabled = false; ok.removeAttribute('aria-busy'); }
  };
  try { pintar((await finApi(`/${r.id}/adjuntos`, 'GET')).items); } catch (x) { lista.innerHTML = `<p class="fld-err">${esc(x.message)}</p>`; }
}
const finModMovimiento = r => r.tipo === 'egreso' ? (r.datos.clase === 'inversion' ? 'finInversion' : 'finGastos') : r.tipo === 'entrada' ? 'finCaja' : r.tipo === 'comision' || r.tipo === 'persona' ? 'finComisiones' : r.tipo === 'recibo' && r.datos.tipoRecibo === 'utilidad' ? 'finUtilidades' : r.tipo === 'socio' ? 'finUtilidades' : r.tipo === 'pausa' ? 'finPausas' : r.tipo === 'accion' ? 'finPlan' : 'finInversionistas';
/* Recibo de pago imprimible (devolución a un inversionista, utilidad, comisión o pago a proveedor). */
function finReciboVer(r) {
  const persona = r.tipo === 'recibo' ? r.datos.beneficiario : r.tipo === 'comision' ? finNombre(finPor(r.ref)) : (r.datos.proveedor || '—');
  const num = r.numero || (r.tipo === 'comision' ? 'C-' : 'E-') + String(r.id).padStart(6, '0');
  const fecha = r.tipo === 'recibo' ? r.fecha : (r.datos.fechaPago || r.fecha);
  const empresa = ESPACIO?.nombre || 'La empresa';
  const html = `<div class="fin-recibo" id="fin-recibo"><header><div><small>Recibo de pago</small><h2>${esc(num)}</h2></div><div class="fin-rc-f"><small>Fecha</small><b>${finFecha(fecha)}</b></div></header>
    <dl><dt>Pagado por</dt><dd>${esc(empresa)}</dd><dt>Pagado a</dt><dd>${esc(persona)}</dd><dt>Concepto</dt><dd>${esc(r.datos.concepto || '')}</dd>
    <dt>Monto</dt><dd><b>${r.datos.moneda && r.datos.moneda !== 'USD' ? `${esc(NF.format(r.datos.monto))} ${esc(r.datos.moneda)} · ` : ''}${finUsd(r.usd)}</b></dd><dt>Método</dt><dd>${esc(FIN_METODOS[r.datos.metodo] || '—')}${r.datos.referencia ? ' · ref. ' + esc(r.datos.referencia) : ''}</dd></dl>
    ${r.anulado ? `<p class="fin-rc-anul">ANULADO · ${esc(r.anulado.motivo)}</p>` : ''}<footer><span>Recibí conforme</span><span>Entregué conforme</span></footer></div>`;
  const s = openModal(modalHead('Recibo de pago', 'Imprímelo o guárdalo como PDF desde la ventana de impresión.') + html + `<div class="bx-foot"><p class="bx-help">${r.adjuntos ? `Tiene ${int(r.adjuntos)} ${r.adjuntos === 1 ? 'adjunto' : 'adjuntos'}.` : ''}</p><div class="acts"><button class="btn" type="button" data-close>Cerrar</button><button class="btn btn-cta" type="button" data-imprimir>${icon('download')}Imprimir</button></div></div>`);
  s.querySelectorAll('[data-close]').forEach(b => b.onclick = () => closeModal());
  s.querySelector('[data-imprimir]').onclick = () => {
    const w = window.open('', '_blank', 'width=720,height=800'); if (!w) { toast('Permite las ventanas emergentes para imprimir.'); return; }
    w.document.write(`<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Recibo ${esc(num)}</title><style>body{font:14px/1.5 system-ui,sans-serif;color:#1d1d1f;margin:32px}header{display:flex;justify-content:space-between;border-bottom:2px solid #AD103C;padding-bottom:12px;margin-bottom:16px}h2{margin:0;color:#AD103C}small{color:#6e6e73;display:block}dl{display:grid;grid-template-columns:140px 1fr;gap:8px 16px}dt{color:#6e6e73}dd{margin:0}footer{display:flex;justify-content:space-around;margin-top:72px}footer span{border-top:1px solid #999;padding-top:6px;min-width:200px;text-align:center}.fin-rc-anul{color:#C0392B;font-weight:700}<\/style><\/head><body>${s.querySelector('#fin-recibo').innerHTML}<p style="margin-top:40px;color:#6e6e73;font-size:12px">Ágora Digital App</p><\/body><\/html>`);
    w.document.close(); w.focus(); setTimeout(() => w.print(), 200);
  };
}

/* ---------- fichas y otros formularios ---------- */
function finEntrada(r) {
  const v = r ? {...r.datos, fecha: r.fecha} : {fecha: finHoy(), moneda: 'USD', categoria: 'recurrente', clase: 'cobro'};
  return finModal(r ? 'Editar ingreso' : 'Registrar ingreso', 'Dinero que entra a la caja: cobros de clientes y otros ingresos. Cuenta en Rentabilidad, Utilidades y la Matriz.', `<div class="bx-grid">
    <fieldset class="bx"><legend>${icon('trend')}Ingreso</legend>
      ${finFld('Concepto', finIn('concepto', v.concepto, {ph: 'Ej: Mensualidades de diciembre', req: true, extra: 'autofocus'}), {req: true})}
      <div class="bx-row">${finFld('Tipo de ingreso', finSel('categoria', Object.entries(FIN_CAT_ENT), v.categoria))}${finFld('Fecha', finIn('fecha', v.fecha, {type: 'date'}), {req: true})}</div>
      ${finFld('Cliente', finIn('cliente', v.cliente, {ph: 'Opcional', max: 120}))}
    </fieldset>
    <fieldset class="bx"><legend>${icon('wallet')}Cobro</legend>${finDineroCampos(v)}${finPagoCampos(v)}${finFld('Nota', `<textarea name="nota" rows="2" maxlength="400" placeholder="Opcional">${esc(v.nota || '')}</textarea>`)}</fieldset></div>`,
  r ? 'Guardar cambios' : 'Registrar ingreso', async f => {
    const d = finDineroLeer(f, {clase: 'cobro', categoria: f.categoria.value, concepto: f.concepto.value.trim(), fecha: f.fecha.value, cliente: f.cliente.value.trim(), metodo: f.metodo.value || 'otro', referencia: f.referencia.value.trim(), nota: f.nota.value.trim()});
    if (!d.concepto) throw new Error('Escribe el concepto.');
    if (r) await finApi('/' + r.id, 'PUT', {datos: d}); else await finApi('', 'POST', {tipo: 'entrada', datos: d});
    return r ? 'Ingreso actualizado.' : 'Ingreso registrado en la caja.';
  }, {wide: true, montar: finDineroMontar, borrar: r && finAcc('finCaja', 'eliminar') ? {txt: 'Anular', fn: () => { setTimeout(() => finAnular(r), 0); return null; }} : null});
}
const finPersonaCampos = v => `<div class="bx-row">${finFld('Nombre', finIn('nombre', v.nombre, {req: true, max: 60, extra: 'autofocus'}), {req: true})}${finFld('Apellido', finIn('apellido', v.apellido, {max: 60}))}</div>
  <div class="bx-row">${finFld('Cédula o RIF', finIn('documento', v.documento, {ph: 'V-00.000.000', max: 20}))}${finFld('Teléfono', finIn('telefono', v.telefono, {ph: '0412-0000000', max: 30, mode: 'tel'}))}</div>
  ${finFld('Correo', finIn('correo', v.correo, {type: 'email', max: 90}))}`;
const finPersonaLeer = f => ({nombre: f.nombre.value.trim(), apellido: f.apellido.value.trim(), documento: f.documento.value.trim(), telefono: f.telefono.value.trim(), correo: f.correo.value.trim()});
function finInversionistaForm(r) {
  const v = r ? r.datos : {}; const s = r ? finInversionista(r.id) : null;
  return finModal(r ? 'Editar inversionista' : 'Agregar inversionista', 'Personas que pusieron dinero en la empresa o pagan gastos de su bolsillo.', `<div class="bx-grid fin-1"><fieldset class="bx"><legend>${icon('user')}Datos</legend>${finPersonaCampos(v)}
    ${finFld('Nota (acuerdo, condiciones de devolución)', `<textarea name="nota" rows="2" maxlength="300">${esc(v.nota || '')}</textarea>`)}</fieldset></div>`, r ? 'Guardar cambios' : 'Agregar inversionista', async f => {
    const d = {...finPersonaLeer(f), nota: f.nota.value.trim()}; if (!d.nombre) throw new Error('Escribe el nombre.');
    if (r) await finApi('/' + r.id, 'PUT', {datos: d}); else await finApi('', 'POST', {tipo: 'inversionista', datos: d}); return r ? 'Inversionista actualizado.' : 'Inversionista agregado.';
  }, {borrar: r && !s.n && finAcc('finInversionistas', 'eliminar') ? {fn: async () => { await finApi('/' + r.id, 'DELETE'); return 'Inversionista eliminado.'; }} : null});
}
function finAporteForm(invId) {
  const invs = finRegs('inversionista'); if (!invs.length) { toast('Primero agrega un inversionista.'); return finInversionistaForm(null); }
  const v = {fecha: finHoy(), moneda: 'USD', forma: 'efectivo'};
  return finModal('Registrar aporte', 'Dinero, préstamo o bienes que aporta un inversionista. El efectivo y el préstamo entran a la caja; los bienes no.', `<div class="bx-grid">
    <fieldset class="bx"><legend>${icon('coins')}Aporte</legend>
      ${finFld('Inversionista', finSel('inversionista', invs.map(x => [x.id, finNombre(x)]), invId || invs[0].id), {req: true})}
      ${finFld('Concepto', finIn('concepto', '', {ph: 'Ej: Préstamo para equipos', req: true}), {req: true})}
      <div class="bx-row">${finFld('Forma', finSel('forma', [['efectivo', 'Efectivo o transferencia'], ['prestamo', 'Préstamo (se le devuelve)'], ['especie', 'En especie (bienes)']], v.forma))}${finFld('Fecha', finIn('fecha', v.fecha, {type: 'date'}), {req: true})}</div>
      <label class="bx-check" data-fin-reemb><input type="checkbox" name="reembolsable"> Se le devuelve (queda como deuda)</label>
    </fieldset>
    <fieldset class="bx"><legend>${icon('wallet')}Monto</legend>${finDineroCampos(v)}<div data-fin-metodo>${finPagoCampos(v)}</div></fieldset></div>`, 'Registrar aporte', async f => {
    const d = finDineroLeer(f, {inversionista: Number(f.inversionista.value), concepto: f.concepto.value.trim(), forma: f.forma.value, fecha: f.fecha.value, reembolsable: f.forma.value === 'prestamo' || f.reembolsable.checked, metodo: f.metodo.value || 'otro', referencia: f.referencia.value.trim()});
    if (!d.concepto) throw new Error('Escribe el concepto.');
    await finApi('', 'POST', {tipo: 'aporte', datos: d}); return 'Aporte registrado.';
  }, {wide: true, montar: f => { finDineroMontar(f); const sync = () => { f.querySelector('[data-fin-reemb]').hidden = f.forma.value === 'prestamo'; f.querySelector('[data-fin-metodo]').hidden = f.forma.value === 'especie'; }; f.forma.onchange = sync; sync(); }});
}
function finReciboForm(tipo, refId, sugerido = 0, periodo = '') {
  const lista = tipo === 'utilidad' ? finRegs('socio') : finRegs('inversionista'); if (!lista.length) { toast(tipo === 'utilidad' ? 'Primero agrega un socio.' : 'Primero agrega un inversionista.'); return; }
  const sel = lista.find(x => x.id === refId) || lista[0];
  return finModal(tipo === 'utilidad' ? 'Pagar utilidad' : 'Pagarle al inversionista', 'Se emite un recibo con número y sale de la caja en la fecha del pago.', `<div class="bx-grid">
    <fieldset class="bx"><legend>${icon('recibo')}Recibo</legend>
      ${finFld(tipo === 'utilidad' ? 'Socio' : 'Inversionista', finSel('ref', lista.map(x => [x.id, finNombre(x)]), sel.id), {req: true})}
      ${finFld('Concepto', finIn('concepto', tipo === 'utilidad' ? `Utilidad de ${periodo ? finMesTxt(periodo).toLowerCase() : 'el período'}` : 'Devolución de aporte', {req: true}), {req: true})}
      ${finFld('Fecha', finIn('fecha', finHoy(), {type: 'date'}), {req: true})}
    </fieldset>
    <fieldset class="bx"><legend>${icon('wallet')}Pago</legend>${finDineroCampos({monto: sugerido > 0 ? Math.round(sugerido * 100) / 100 : '', moneda: 'USD'})}${finPagoCampos({}, {req: true})}</fieldset></div>`, 'Emitir recibo', async f => {
    const ref = Number(f.ref.value), x = finPor(ref);
    const d = finDineroLeer(f, {tipoRecibo: tipo, ref, beneficiario: finNombre(x), concepto: f.concepto.value.trim(), fecha: f.fecha.value, metodo: f.metodo.value, referencia: f.referencia.value.trim(), periodo});
    if (!d.metodo) throw new Error('Elige el método de pago.');
    const debe = tipo === 'utilidad' ? null : finInversionista(ref).deuda, usd = Math.round(d.monto / (d.tasa || 1) * 100) / 100, llave = `${ref}|${usd}`;
    if (debe !== null && usd > debe + 0.004 && f.dataset.pasa !== llave) { f.dataset.pasa = llave; throw new Error(`Se le deben ${finUsd(debe)} y vas a pagarle ${finUsd(usd)}. Si es correcto, toca «Emitir recibo» otra vez.`); }
    const res = await finApi('', 'POST', {tipo: 'recibo', datos: d}); setTimeout(() => { const it = res.item; if (it) finReciboVer(it); }, 400); return `Recibo ${res.item?.numero || ''} emitido.`;
  }, {wide: true, montar: finDineroMontar});
}
function finSocioForm(r) {
  const v = r ? r.datos : {}; const otros = finRegs('socio').filter(s => !r || s.id !== r.id).reduce((t, s) => t + (Number(s.datos.participacion) || 0), 0), libre = Math.max(0, 10000 - otros);
  const bpTxt = bp => new Intl.NumberFormat('es-VE', {maximumFractionDigits: 2}).format((bp || 0) / 100);
  return finModal(r ? 'Editar socio' : 'Agregar socio', `Los demás socios tienen ${bpTxt(otros)} %. Puedes asignar hasta ${bpTxt(libre)} %.`, `<div class="bx-grid fin-1"><fieldset class="bx"><legend>${icon('socios')}Socio</legend>
    ${!r && finRegs('inversionista').length ? finFld('Copiar datos de un inversionista (opcional)', finSel('copiar', [['', '—'], ...finRegs('inversionista').map(x => [x.id, finNombre(x)])], '')) : ''}
    ${finPersonaCampos(v)}${finFld('Participación en la utilidad (%)', finIn('participacion', r ? bpTxt(v.participacion) : bpTxt(libre), {mode: 'decimal', ph: 'Ej: 33,33', max: 6, req: true}), {req: true, ayuda: 'Hasta 2 decimales. Lo que quede sin asignar se queda en la empresa.'})}
    ${finFld('Nota (acuerdo entre socios)', `<textarea name="nota" rows="2" maxlength="300">${esc(v.nota || '')}</textarea>`)}</fieldset></div>`, r ? 'Guardar cambios' : 'Agregar socio', async f => {
    const p = finNum(f.participacion.value); if (p == null || isNaN(p) || p < 0 || p > 100) throw new Error('Escribe la participación entre 0 y 100 %.');
    const d = {...finPersonaLeer(f), participacion: Math.round(p * 100), nota: f.nota.value.trim()}; if (!d.nombre) throw new Error('Escribe el nombre.');
    if (r) await finApi('/' + r.id, 'PUT', {datos: d}); else await finApi('', 'POST', {tipo: 'socio', datos: d}); return r ? 'Socio actualizado.' : 'Socio agregado.';
  }, {montar: f => { if (f.copiar) f.copiar.onchange = () => { const x = finPor(Number(f.copiar.value)); if (!x) return; ['nombre', 'apellido', 'documento', 'telefono', 'correo'].forEach(k => { f[k].value = x.datos[k] || ''; }); }; },
    borrar: r && finAcc('finUtilidades', 'eliminar') ? {fn: async () => { await finApi('/' + r.id, 'DELETE'); return 'Socio eliminado.'; }} : null});
}
function finPersonaForm(r) {
  const v = r ? r.datos : {modalidad: 'comision', pctRec: 10, pctUni: 10, tarifa: 0};
  return finModal(r ? 'Editar persona' : 'Agregar persona', 'Asesores e implementadores que cobran por comisión o por implementación.', `<div class="bx-grid fin-1"><fieldset class="bx"><legend>${icon('team')}Persona</legend>
    <div class="bx-row">${finFld('Nombre', finIn('nombre', v.nombre, {req: true, max: 80, extra: 'autofocus'}), {req: true})}${finFld('Rol', finIn('rol', v.rol, {ph: 'Ej: Asesora comercial', max: 60}))}</div>
    ${finFld('Cómo cobra', finSel('modalidad', [['comision', 'Comisión por venta'], ['implementacion', 'Pago por implementación'], ['mixta', 'Las dos']], v.modalidad))}
    <div class="bx-row">${finFld('% sobre ventas recurrentes', finIn('pctRec', String(v.pctRec ?? 0).replace('.', ','), {mode: 'decimal', max: 6}))}${finFld('% sobre ventas únicas', finIn('pctUni', String(v.pctUni ?? 0).replace('.', ','), {mode: 'decimal', max: 6}))}${finFld('Tarifa por implementación (US$)', finIn('tarifa', finMontoTxt(v.tarifa || 0), {mode: 'decimal', max: 12}))}</div></fieldset></div>`,
  r ? 'Guardar cambios' : 'Agregar persona', async f => {
    const d = {nombre: f.nombre.value.trim(), rol: f.rol.value.trim(), modalidad: f.modalidad.value, pctRec: finNum(f.pctRec.value, {vacio: 0}), pctUni: finNum(f.pctUni.value, {vacio: 0}), tarifa: finNum(f.tarifa.value, {vacio: 0})};
    if (!d.nombre) throw new Error('Escribe el nombre.'); if ([d.pctRec, d.pctUni, d.tarifa].some(x => isNaN(x) || x < 0)) throw new Error('Revisa los porcentajes y la tarifa.');
    if (r) await finApi('/' + r.id, 'PUT', {datos: d}); else await finApi('', 'POST', {tipo: 'persona', datos: d}); return r ? 'Persona actualizada.' : 'Persona agregada.';
  }, {borrar: r && finAcc('finComisiones', 'eliminar') ? {fn: async () => { await finApi('/' + r.id, 'DELETE'); return 'Persona eliminada.'; }} : null});
}
function finComisionForm(r, personaId) {
  const ps = finRegs('persona'); if (!ps.length) { toast('Primero agrega a la persona del equipo.'); return finPersonaForm(null); }
  const v = r ? {...r.datos, fecha: r.fecha, persona: r.ref} : {fecha: finHoy(), moneda: 'USD', tipoCom: 'venta', persona: personaId || ps[0].id};
  return finModal(r ? 'Editar comisión' : 'Registrar comisión', 'Lo que se le debe a una persona del equipo por una venta, una implementación o un bono. Sale de la caja cuando se paga.', `<div class="bx-grid">
    <fieldset class="bx"><legend>${icon('team')}Comisión</legend>
      <div class="bx-row">${finFld('Persona', finSel('persona', ps.map(x => [x.id, x.datos.nombre]), v.persona), {req: true})}${finFld('Tipo', finSel('tipoCom', [['venta', 'Comisión por venta'], ['implementacion', 'Implementación'], ['bono', 'Bono']], v.tipoCom))}</div>
      ${finFld('Concepto', finIn('concepto', v.concepto, {ph: 'Ej: Inscripciones del diplomado', req: true}), {req: true})}
      <div class="bx-row">${finFld('Cliente o venta', finIn('cliente', v.cliente, {max: 120, ph: 'Opcional'}))}${finFld('Fecha', finIn('fecha', v.fecha, {type: 'date'}), {req: true})}</div>
    </fieldset>
    <fieldset class="bx"><legend>${icon('coins')}Cálculo</legend>
      <div class="bx-row">${finFld('Base (monto de la venta)', finIn('base', v.base ? finMontoTxt(v.base) : '', {mode: 'decimal', max: 18, ph: 'Opcional'}))}${finFld('% de comisión', finIn('pct', v.pct ? String(v.pct).replace('.', ',') : '', {mode: 'decimal', max: 6, ph: 'Opcional'}))}</div>
      ${finDineroCampos(v, 'Monto a pagar')}
      ${r ? '' : `<label class="bx-check"><input type="checkbox" name="pagada"> Ya se pagó</label><div data-si-pagada hidden>${finPagoCampos({})}</div>`}
    </fieldset></div>`, r ? 'Guardar cambios' : 'Registrar comisión', async f => {
    const d = {persona: Number(f.persona.value), tipoCom: f.tipoCom.value, concepto: f.concepto.value.trim(), cliente: f.cliente.value.trim(), fecha: f.fecha.value, base: finNum(f.base.value, {vacio: 0}), pct: finNum(f.pct.value, {vacio: 0})};
    if (!f.monto.value && d.base > 0 && d.pct > 0) f.monto.value = String(Math.round(d.base * d.pct) / 100).replace('.', ',');
    finDineroLeer(f, d); if (!d.concepto) throw new Error('Escribe el concepto.');
    if (r) { d.pagada = !!r.datos.pagada; d.fechaPago = r.datos.fechaPago; d.metodo = r.datos.metodo; d.referencia = r.datos.referencia; await finApi('/' + r.id, 'PUT', {datos: d}); return 'Comisión actualizada.'; }
    if (f.pagada.checked) { d.pagada = true; d.metodo = f.metodo.value || 'otro'; d.referencia = f.referencia.value.trim(); d.fechaPago = d.fecha; }
    await finApi('', 'POST', {tipo: 'comision', datos: d}); return 'Comisión registrada.';
  }, {wide: true, montar: f => {
    finDineroMontar(f);
    const calc = () => { const b = finNum(f.base.value), p = finNum(f.pct.value); if (b > 0 && p > 0) { f.monto.value = String(Math.round(b * p) / 100).replace('.', ','); f.monto.dispatchEvent(new Event('input')); } };
    f.base.oninput = calc; f.pct.oninput = calc;
    f.persona.onchange = () => { const x = finPor(Number(f.persona.value)); if (x && !f.pct.value) { f.pct.value = String(f.tipoCom.value === 'venta' ? x.datos.pctUni || '' : '').replace('.', ','); } if (x && f.tipoCom.value === 'implementacion' && x.datos.tarifa && !f.monto.value) { f.monto.value = finMontoTxt(x.datos.tarifa); f.monto.dispatchEvent(new Event('input')); } };
    if (f.pagada) f.pagada.onchange = () => { f.querySelector('[data-si-pagada]').hidden = !f.pagada.checked; };
  }, borrar: r && finAcc('finComisiones', 'eliminar') ? {txt: 'Anular', fn: () => { setTimeout(() => finAnular(r), 0); return null; }} : null});
}
function finPausaForm(r) {
  const v = r ? r.datos : {desde: finHoy(), motivo: 'solicitud'};
  return finModal(r ? 'Editar pausa' : 'Registrar pausa', 'Un cliente que deja de recibir el servicio por un tiempo: a su pedido, por falta de pago o por vacaciones.', `<div class="bx-grid fin-1"><fieldset class="bx"><legend>${icon('pausa')}Pausa</legend>
    <div class="bx-row">${finFld('Cliente', finIn('cliente', v.cliente, {req: true, max: 120, extra: 'autofocus'}), {req: true})}${finFld('Motivo', finSel('motivo', Object.entries(FIN_PAUSA), v.motivo))}</div>
    <div class="bx-row">${finFld('Desde', finIn('desde', v.desde, {type: 'date'}), {req: true})}${finFld('Hasta', finIn('hasta', v.hasta || '', {type: 'date'}), {ayuda: 'Vacío = sigue en pausa.'})}${finFld('Ingreso fijo mensual detenido (US$)', finIn('montoMensual', v.montoMensual ? finMontoTxt(v.montoMensual) : '', {mode: 'decimal', max: 14, ph: '0,00'}))}</div>
    ${finFld('Nota', `<textarea name="nota" rows="2" maxlength="300">${esc(v.nota || '')}</textarea>`)}</fieldset></div>`, r ? 'Guardar cambios' : 'Registrar pausa', async f => {
    const d = {cliente: f.cliente.value.trim(), motivo: f.motivo.value, desde: f.desde.value, hasta: f.hasta.value || null, montoMensual: finNum(f.montoMensual.value, {vacio: 0}), nota: f.nota.value.trim()};
    if (!d.cliente) throw new Error('Escribe el cliente.'); if (isNaN(d.montoMensual)) throw new Error('Revisa el ingreso fijo mensual.');
    if (r) await finApi('/' + r.id, 'PUT', {datos: d}); else await finApi('', 'POST', {tipo: 'pausa', datos: d}); return r ? 'Pausa actualizada.' : 'Pausa registrada.';
  }, {borrar: r && finAcc('finPausas', 'eliminar') ? {fn: async () => { await finApi('/' + r.id, 'DELETE'); return 'Pausa eliminada.'; }} : null});
}
function finAccionForm(r, horizonte = 'D30') {
  const v = r ? r.datos : {horizonte, estado: 'pendiente', vence: finSumarDias(finHoy(), {D15: 15, D30: 30, D60: 60, D90: 90}[horizonte] || 30)};
  return finModal(r ? 'Editar tarea del plan' : 'Nueva tarea del plan', 'Lo que se va a mover en los próximos 90 días, con responsable y fecha límite.', `<div class="bx-grid fin-1"><fieldset class="bx"><legend>${icon('plan')}Tarea</legend>
    ${finFld('Tarea', finIn('titulo', v.titulo, {req: true, ph: 'Ej: Llamar a los clientes con más de 30 días de atraso', extra: 'autofocus'}), {req: true})}
    <div class="bx-row">${finFld('Horizonte', finSel('horizonte', Object.entries(FIN_HORIZ).map(([k, [t]]) => [k, t]), v.horizonte))}${finFld('Responsable', finIn('responsable', v.responsable, {max: 80, ph: 'Nombre'}))}</div>
    <div class="bx-row">${finFld('Fecha límite', finIn('vence', v.vence, {type: 'date'}), {req: true})}${finFld('Estado', finSel('estado', Object.entries(FIN_ACC_EST).map(([k, [t]]) => [k, t]), v.estado))}</div>
    ${finFld('Nota', `<textarea name="nota" rows="2" maxlength="400">${esc(v.nota || '')}</textarea>`)}</fieldset></div>`, r ? 'Guardar cambios' : 'Agregar tarea', async f => {
    const d = {titulo: f.titulo.value.trim(), horizonte: f.horizonte.value, responsable: f.responsable.value.trim(), vence: f.vence.value, estado: f.estado.value, nota: f.nota.value.trim()};
    if (!d.titulo) throw new Error('Escribe la tarea.'); if (!d.vence) throw new Error('Elige la fecha límite.');
    if (r) await finApi('/' + r.id, 'PUT', {datos: d}); else await finApi('', 'POST', {tipo: 'accion', datos: d}); return r ? 'Tarea actualizada.' : 'Tarea agregada al plan.';
  }, {montar: f => { if (!r) f.horizonte.onchange = () => { f.vence.value = finSumarDias(finHoy(), {D15: 15, D30: 30, D60: 60, D90: 90}[f.horizonte.value]); }; },
    borrar: r && finAcc('finPlan', 'eliminar') ? {fn: async () => { await finApi('/' + r.id, 'DELETE'); return 'Tarea eliminada.'; }} : null});
}
function finCajaConfig() {
  const c = FIN.d?.config || {};
  return finModal('Saldo inicial de la caja', 'El efectivo con el que arrancó la caja y desde qué mes se lleva. Todo lo anterior a ese mes no cuenta en el saldo.', `<div class="bx-grid fin-1"><fieldset class="bx"><legend>${icon('caja')}Caja</legend>
    <div class="bx-row">${finFld('Saldo inicial (US$)', finIn('saldoInicial', finMontoTxt(c.saldoInicial || 0), {mode: 'decimal', max: 18}), {req: true})}${finFld('Desde el mes', finIn('inicio', c.inicio || '', {type: 'month'}), {ayuda: 'Vacío = desde el primer movimiento.'})}</div></fieldset></div>`, 'Guardar', async f => {
    const s = finNum(f.saldoInicial.value, {vacio: 0}); if (isNaN(s)) throw new Error('Revisa el saldo inicial.');
    await finApi('/config', 'PUT', {saldoInicial: s, inicio: f.inicio.value || null}); return 'Saldo inicial guardado.';
  });
}
function finConceptoForm(clase) {
  return finModal(clase === 'inversion' ? 'Agregar concepto de inversión' : 'Agregar concepto de gasto', 'Queda disponible en el formulario de egresos, en el presupuesto y en la Matriz.', `<div class="bx-grid fin-1"><fieldset class="bx"><legend>${icon('plus')}Concepto</legend>
    ${finFld('Nombre', finIn('nombre', '', {req: true, max: 80, ph: clase === 'inversion' ? 'Ej: Ferias y eventos' : 'Ej: Alquiler de equipos', extra: 'autofocus'}), {req: true})}
    ${clase === 'gasto' ? finFld('Segmento', finSel('grupo', Object.entries(FIN_GRUPO), 'OPEX')) : ''}</fieldset></div>`, 'Agregar', async f => {
    const nombre = f.nombre.value.trim(); if (!nombre) throw new Error('Escribe el nombre.');
    const id = 'x_' + (norm(nombre).replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 24) || 'concepto') + '_' + Math.random().toString(36).slice(2, 5);
    const l = [...(FIN.d?.config?.categoriasExtra || []), {id, nombre, clase, grupo: clase === 'gasto' ? f.grupo.value : null}];
    await finApi('/config', 'PUT', {categoriasExtra: l}); return 'Concepto agregado.';
  });
}

/* ---------- filas de egresos (Gastos, Inversión y Cuentas por pagar) ---------- */
function finEstadoEgreso(r) {
  if (r.anulado) return finSc('Anulado', 'sc-gray');
  if (r.datos.pagado) return finSc(r.datos.pagadoPor && r.datos.pagadoPor !== 'empresa' ? 'Pagado por un tercero' : 'Pagado', 'sc-ok');
  const v = r.datos.vence, h = finHoy();
  return v && v < h ? `${finSc('Vencido', 'sc-bad')}<small>hace ${int(finDias(v, h))} d · ${finFecha(v)}</small>` : `${finSc('Por pagar', 'sc-warn')}<small>vence ${finFecha(v)}</small>`;
}
function finAccEgreso(r, mod) {
  if (r.anulado) return `<small class="muted">Anulado por ${esc(r.anulado.por)}: ${esc(r.anulado.motivo)}</small>`;
  const b = [];
  if (!r.datos.pagado && (finAcc(mod, 'editar') || finAcc('finDeudas', 'editar'))) b.push(`<button type="button" class="btn btn-sm btn-cta" data-fin="pagar" data-id="${r.id}">Registrar pago</button>`);
  b.push(finAccBtn('adjuntos', `${icon('clip')}${r.adjuntos ? int(r.adjuntos) : 'Adjuntos'}`, r.id));
  if (r.datos.pagado) b.push(finAccBtn('recibo-ver', 'Recibo', r.id));
  if (finAcc(mod, 'editar')) b.push(finAccBtn('egreso-editar', 'Editar', r.id));
  return `<span class="fin-acts">${b.join('')}</span>`;
}
const finFilaEgreso = (r, mod) => `<tr class="${r.anulado ? 'is-off' : ''}"><td>${finFecha(r.fecha)}</td>
  <td><b>${esc(r.datos.concepto)}</b><small>${[r.datos.proveedor && (r.datos.pagado ? 'Se le pagó a ' : 'Se le debe a ') + esc(r.datos.proveedor), r.datos.factura && 'Factura ' + esc(r.datos.factura), r.datos.pagadoPor && r.datos.pagadoPor !== 'empresa' && 'Lo pagó ' + esc(finPagadoPor(r.datos.pagadoPor)), r.datos.pagado && r.datos.metodo && esc(FIN_METODOS[r.datos.metodo] || '') + (r.datos.referencia ? ' · ref. ' + esc(r.datos.referencia) : '')].filter(Boolean).join(' · ')}</small></td>
  <td>${esc(finCatNombre(r.datos.clase, r.datos.categoria))}</td>
  <td class="n">${finUsd(r.usd)}${r.datos.moneda && r.datos.moneda !== 'USD' ? `<small>${esc(NF.format(r.datos.monto))} ${esc(r.datos.moneda)}</small>` : ''}</td>
  <td>${finEstadoEgreso(r)}</td><td class="n">${finAccEgreso(r, mod)}</td></tr>`;
const FIN_COL_EGRESO = [{l: 'Fecha'}, {l: 'Concepto'}, {l: 'Categoría'}, {l: 'Monto', n: 1}, {l: 'Estado'}, {l: '<span class="sr-only">Acciones</span>', n: 1}];
/* 2.50.20 · Cada módulo con su filtro: una categoría de Gastos dejaba Inversión vacía. */
function finFiltroDe(clase) { if (FIN.gasDe !== clase) { FIN.gasDe = clase; FIN.f.gas = {estado: '', cat: '', q: ''}; } }
function finFiltrosEgreso(clase) {
  const f = FIN.f.gas;
  return `<div class="tools fin-tools"><label class="fld">Estado${finSel('estado', [['', 'Todos'], ['pagado', 'Pagados'], ['por_pagar', 'Por pagar'], ['anulado', 'Anulados']], f.estado, 'data-fin-f="gas.estado"')}</label>
    <label class="fld">Categoría${finSel('cat', [['', 'Todas'], ...finCats(clase).map(c => [c.id, c.nombre])], f.cat, 'data-fin-f="gas.cat"')}</label>
    <label class="fld grow">Buscar<span class="search-in">${icon('search')}<input type="search" data-fin-q="gas.q" value="${esc(f.q)}" placeholder="Concepto, proveedor o factura" autocomplete="off"></span></label></div>`;
}
const finFiltrarEgresos = l => { const f = FIN.f.gas, q = norm(f.q); return l.filter(r => (f.estado === 'anulado' ? r.anulado : !r.anulado && (!f.estado || r.estado === f.estado)) && (!f.cat || r.datos.categoria === f.cat) && (!q || norm(`${r.datos.concepto} ${r.datos.proveedor} ${r.datos.factura}`).includes(q))); };

/* ---------- Gastos ---------- */
V.finGastos = {need: () => finCargar(), render() {
  finFiltroDe('gasto');
  if (!FIN.d) return finNoCarga('Gastos');
  const p = PERIODO, k = finKpi(p), mes = finMesTxt(p), cats = finCats('gasto');
  const pres = cats.reduce((t, c) => t + (finPrev('cat:' + c.id, p) || 0), 0), gastado = k.gasto + k.comisiones, ej = pres ? gastado / pres * 100 : null; // 2.50.20 · con las comisiones, igual que la tabla
  const pp = finPorPagar('gasto'), ppV = pp.filter(r => r.datos.vence < finHoy());
  const acts = `${finAcc('finGastos', 'crear') ? finBtn('egreso-nuevo', 'Registrar egreso', {cls: 'btn-cta', ic: 'plus', extra: 'data-clase="gasto"'}) : ''}`;
  const tarj = [
    finTarj('', 'receipt', 'Gasto total del mes', finUsd(k.gasto), pres ? `Presupuesto ${finUsd0(pres)}` : 'Sin presupuesto para el mes', 'Todo lo gastado en el mes, pagado o por pagar.'),
    finTarj(ej == null ? '' : ej > 100 ? 'is-bad' : ej > 90 ? 'is-warn' : 'is-ok', 'pie', 'Gasto contra presupuesto', finPct(ej, 0), ej == null ? 'Define el presupuesto en la Matriz económica' : ej > 100 ? `Te pasaste ${finUsd0(gastado - pres)}` : `Quedan ${finUsd0(pres - gastado)}`, 'Más de 100 % significa que te pasaste del presupuesto.'),
    finTarj(ppV.length ? 'is-bad' : pp.length ? 'is-warn' : 'is-ok', 'deuda', 'Gastos por pagar', finUsd(pp.reduce((t, r) => t + r.usd, 0)), pp.length ? `${int(pp.length)} por pagar · ${int(ppV.length)} vencidos` : 'Nada pendiente', 'No salen de la caja hasta registrar el pago.'),
    finTarj('', 'team', 'Costo de atender a los clientes', finUsd(k.cogs), `Incluye ${finUsd0(k.comisiones)} de comisiones`, 'Comisiones, materiales y plataformas.'),
    finTarj('', 'gear', 'Gasto operativo', finUsd(k.opex), 'Nómina, sede, herramientas, publicidad…', 'Lo que cuesta operar cada mes.'),
    finTarj('', 'invoice', 'Impuestos y depreciación', finUsd(k.below), 'Debajo de la ganancia operativa', 'No entran en el margen operativo.')];
  const lista = finFiltrarEgresos(finRegs('egreso', true).filter(r => r.datos.clase === 'gasto' && finMesDe(r.fecha) === p));
  const tabla = finTabla(FIN_COL_EGRESO, lista.map(r => finFilaEgreso(r, 'finGastos')), {nombre: 'Gastos de ' + mes, pie: ['', `${int(lista.length)} ${lista.length === 1 ? 'egreso' : 'egresos'}`, '', finUsd(lista.filter(r => !r.anulado).reduce((t, r) => t + r.usd, 0)), '', ''],
    vacio: finVacio('receipt', `Sin gastos en ${mes}`, FIN.f.gas.estado || FIN.f.gas.cat || FIN.f.gas.q ? 'Prueba con otro filtro.' : 'Registra cada gasto con «Registrar egreso»: se suma al gasto del mes y al resultado.', finAcc('finGastos', 'crear') ? finBtn('egreso-nuevo', 'Registrar egreso', {cls: 'btn-sm btn-cta', extra: 'data-clase="gasto"'}) : '')});
  const filasP = Object.entries(FIN_GRUPO).flatMap(([g, gn]) => {
    const cs = cats.filter(c => c.grupo === g); const real = id => k.gastos.filter(r => r.datos.categoria === id).reduce((t, r) => t + r.usd, 0) + (id === 'comisiones_venta' ? k.comisiones : 0);
    const gB = cs.reduce((t, c) => t + (finPrev('cat:' + c.id, p) || 0), 0), gR = cs.reduce((t, c) => t + real(c.id), 0);
    return [`<tr class="fin-grp"><td colspan="6"><b>${esc(gn)}</b><small>${finUsd0(gR)} de ${finUsd0(gB)}</small></td></tr>`, ...cs.map(c => {
      const b = finPrev('cat:' + c.id, p) || 0, rv = real(c.id), ex = b ? rv / b * 100 : null; if (!b && !rv) return '';
      const st = ex == null ? ['Sin presupuesto', 'sc-gray'] : ex > 110 ? ['Pasado', 'sc-bad'] : ex > 100 ? ['Al límite', 'sc-warn'] : ['Dentro', 'sc-ok'];
      return `<tr><td>${esc(c.nombre)}${c.id === 'comisiones_venta' && k.comisiones ? '<small>Incluye las comisiones del equipo</small>' : ''}</td><td class="n">${finUsd0(b)}</td><td class="n">${finUsd0(rv)}</td><td class="n ${rv > b ? 'txt-bad' : ''}">${b || rv ? (rv - b > 0 ? '+' : '') + finUsd0(rv - b) : '—'}</td><td>${finBarra(ex || 0, 100, ex > 100 ? 'var(--bad, #C0392B)' : 'var(--brand)')}<small>${finPct(ex, 0)}</small></td><td>${finSc(st[0], st[1])}</td></tr>`;
    })];
  }).filter(Boolean);
  const meses = finMesesHasta(p, 6);
  const graf = finColumnas(meses.map(mesCorto), Object.entries(FIN_GRUPO).map(([g, n], i) => ({n, c: ['#AD103C', '#282E49', '#FABD4B'][i], v: meses.map(m => { const kk = finKpi(m); return g === 'COGS' ? kk.cogs : g === 'OPEX' ? kk.opex : kk.below; })})), {n: 'Presupuesto', c: '#000000', v: meses.map(m => cats.reduce((t, c) => t + (finPrev('cat:' + c.id, m) || 0), 0))});
  return `<div class="fin-v">${finHead('Gastos', `En qué se va el dinero en ${esc(mes)}, comparado con lo presupuestado. Lo que no está pagado queda por pagar y no sale de la caja.`, acts)}
    ${finCifras('Cifras de ' + mes, tarj)}
    <section class="panel pf-sec" data-filtros-propios>${secH('receipt', 'Gastos registrados en ' + esc(mes), 'Cada gasto con su factura, quién lo pagó y si ya está pagado.')}${finFiltrosEgreso('gasto')}${tabla}</section>
    <section class="panel pf-sec mt">${secH('pie', 'Presupuesto contra real por categoría', pres ? 'El presupuesto se edita en la Matriz económica (modo Previsto).' : 'Todavía no hay presupuesto para este mes: ponlo en la Matriz económica.', `<a class="btn btn-sm" href="${href('/matriz')}" data-fin-mx-previsto>${icon('edit')}Editar presupuesto</a>`)}
      ${filasP.length ? `<div class="tw full"><table class="fin-t matriz fin-pres"><thead><tr><th>Categoría</th><th class="n">Presupuesto</th><th class="n">Real</th><th class="n">Diferencia</th><th>Ejecución</th><th>Estado</th></tr></thead><tbody>${filasP.join('')}</tbody><tfoot><tr><td>Total</td><td class="n">${finUsd0(pres)}</td><td class="n">${finUsd0(k.gasto + k.comisiones)}</td><td class="n">${(k.gasto + k.comisiones - pres > 0 ? '+' : '') + finUsd0(k.gasto + k.comisiones - pres)}</td><td></td><td></td></tr></tfoot></table></div>` : finVacio('pie', 'Sin presupuesto ni gastos', 'Cuando haya presupuesto o gastos en el mes, aquí se comparan por categoría.')}</section>
    <section class="panel pf-sec mt">${secH('stocks', 'Gasto por mes contra presupuesto', 'Los últimos 6 meses.')}${graf}</section></div>`;
}, mounted: r => finMontar(r)};

/* ---------- Inversión ---------- */
V.finInversion = {need: () => finCargar(), render() {
  finFiltroDe('inversion');
  if (!FIN.d) return finNoCarga('Inversión');
  const p = PERIODO, mes = finMesTxt(p), k = finKpi(p), ini = FIN.d.config?.inicio || (finRegs('egreso').map(r => finMesDe(r.fecha)).sort()[0] || p);
  const desde = []; for (let m = ini; m <= p && desde.length < 120; m = mesSuma(m, 1)) desde.push(m);
  const acum = desde.reduce((t, m) => t + finKpi(m).inversion, 0), ebitdaAcum = desde.reduce((t, m) => t + finKpi(m).ebitda, 0);
  const roi = acum ? (ebitdaAcum - acum) / acum * 100 : null, prom3 = finMesesHasta(p, 3).reduce((t, m) => t + finKpi(m).ebitda, 0) / 3, falta = acum - ebitdaAcum;
  const pp = finPorPagar('inversion');
  const tarj = [
    finTarj('', 'rocket', 'Inversión del mes', finUsd(k.inversion), `${int(k.inv.length)} ${k.inv.length === 1 ? 'registro' : 'registros'}`, 'Captación, producto, equipos y formación.'),
    finTarj('', 'stocks', 'Inversión acumulada', finUsd(acum), `Desde ${finMesTxt(ini).toLowerCase()}`, 'Todo lo invertido hasta este mes.'),
    finTarj('', 'pulse', 'Ganancia operativa acumulada', finUsd(ebitdaAcum), 'Lo que la operación ha devuelto', 'Ingresos menos costos y gastos, sin impuestos ni inversión.'),
    finTarj(roi == null ? '' : roi >= 0 ? 'is-ok' : 'is-warn', 'retorno', 'Retorno de la inversión', finPct(roi, 0), roi == null ? 'Sin inversión todavía' : roi >= 0 ? 'Ya se recuperó' : 'Todavía no se recupera', '(Ganancia operativa acumulada − inversión) ÷ inversión.'),
    finTarj(falta <= 0 ? 'is-ok' : '', 'history', 'Meses para recuperarla', falta <= 0 ? 'Recuperada' : prom3 > 0 ? new Intl.NumberFormat('es-VE', {maximumFractionDigits: 1}).format(falta / prom3) : 'N/D', falta <= 0 ? '' : prom3 > 0 ? `Faltan ${finUsd0(falta)}` : 'La ganancia operativa de los últimos 3 meses no alcanza', 'Lo que falta entre la ganancia operativa promedio de 3 meses.'),
    finTarj(pp.length ? 'is-warn' : 'is-ok', 'deuda', 'Inversión por pagar', finUsd(pp.reduce((t, r) => t + r.usd, 0)), pp.length ? `${int(pp.length)} por pagar` : 'Nada pendiente', 'Queda en Cuentas por pagar.')];
  const lista = finFiltrarEgresos(finRegs('egreso', true).filter(r => r.datos.clase === 'inversion' && finMesDe(r.fecha) <= p)).sort((a, b) => String(b.fecha).localeCompare(a.fecha));
  const meses = finMesesHasta(p, 6);
  return `<div class="fin-v">${finHead('Inversión', 'Lo invertido en captación de clientes, producto y equipos, y lo que la operación ha devuelto.', finAcc('finInversion', 'crear') ? finBtn('egreso-nuevo', 'Registrar inversión', {cls: 'btn-cta', ic: 'plus', extra: 'data-clase="inversion"'}) + (finAcc('finMatriz', 'editar') ? finBtn('concepto', 'Agregar concepto', {extra: 'data-clase="inversion"'}) : '') : '')}
    ${finCifras('Cifras de ' + mes, tarj)}
    <section class="panel pf-sec">${secH('stocks', 'Inversión contra ganancia operativa', 'Los últimos 6 meses.')}${finColumnas(meses.map(mesCorto), [{n: 'Inversión', c: '#282E49', v: meses.map(m => finKpi(m).inversion)}, {n: 'Ganancia operativa', c: '#FABD4B', v: meses.map(m => finKpi(m).ebitda)}])}</section>
    <section class="panel pf-sec mt" data-filtros-propios>${secH('rocket', 'Inversiones registradas', `Hasta ${esc(mes.toLowerCase())}, de la más reciente a la más vieja.`)}${finFiltrosEgreso('inversion')}
      ${finTabla(FIN_COL_EGRESO, lista.map(r => finFilaEgreso(r, 'finInversion')), {nombre: 'Inversiones', pie: ['', `${int(lista.length)} registros`, '', finUsd(lista.filter(r => !r.anulado).reduce((t, r) => t + r.usd, 0)), '', ''], vacio: finVacio('rocket', 'Sin inversiones', 'Registra lo invertido en captación, producto o equipos.')})}</section></div>`;
}, mounted: r => finMontar(r)};

/* ---------- Caja ---------- */
V.finCaja = {need: () => finCargar(), render() {
  if (!FIN.d) return finNoCarga('Caja');
  const p = PERIODO, mes = finMesTxt(p), L = finLibro(p), ag = finAguanta(p), f = FIN.f.caja, q = norm(f.q);
  const tarj = [
    finTarj(L.cierra < 0 ? 'is-bad' : 'is-ok', 'caja', 'Efectivo en caja', finUsd(L.cierra), `Al cierre de ${mes.toLowerCase()}`, 'Saldo inicial + todo lo que entró − todo lo que salió.'),
    finTarj('', 'trend', 'Entradas del mes', finUsd(L.ent), `${int(L.filas.filter(m => m.ent).length)} movimientos`, 'Cobros, otros ingresos y aportes en efectivo.'),
    finTarj('', 'receipt', 'Salidas del mes', finUsd(L.sal), `${int(L.filas.filter(m => m.sal).length)} movimientos`, 'Gastos e inversión pagados, comisiones y recibos.'),
    finTarj(L.ent - L.sal < 0 ? 'is-warn' : 'is-ok', 'pulse', 'Flujo neto del mes', (L.ent - L.sal >= 0 ? '+' : '−') + finUsd(Math.abs(L.ent - L.sal)), L.ent - L.sal < 0 ? 'La caja bajó' : 'La caja subió', 'Entradas menos salidas.'),
    finTarj(ag.meses == null ? 'is-ok' : ag.meses < 3 ? 'is-bad' : ag.meses < 6 ? 'is-warn' : 'is-ok', 'history', 'Meses que aguanta la caja', ag.meses == null ? 'Se paga sola' : new Intl.NumberFormat('es-VE', {maximumFractionDigits: 1}).format(Math.max(0, ag.meses)), ag.meses == null ? 'Entra más de lo que sale' : `Consumo neto promedio ${finUsd0(ag.prom)} al mes`, 'Efectivo entre el consumo neto de los últimos 3 meses.'),
    finTarj('', 'wallet', 'Saldo al inicio del mes', finUsd(L.abre), FIN.d.config?.inicio ? `Caja desde ${finMesTxt(FIN.d.config.inicio).toLowerCase()}` : 'Caja desde el primer movimiento', 'El cierre del mes anterior.')];
  const porMetodo = {}; L.filas.filter(m => m.ent && m.r.datos.metodo).forEach(m => { porMetodo[m.r.datos.metodo] = (porMetodo[m.r.datos.metodo] || 0) + m.ent; });
  const maxM = Math.max(1, ...Object.values(porMetodo));
  const metodos = Object.keys(porMetodo).length ? `<ul class="fin-met">${Object.entries(porMetodo).sort((a, b) => b[1] - a[1]).map(([k, v]) => `<li><span>${esc(FIN_METODOS[k] || k)}</span>${finBarra(v, maxM, 'var(--brand)')}<b>${finUsd(v)}</b></li>`).join('')}</ul>` : '<p class="src">Sin entradas en el mes.</p>';
  const vis = L.filas.filter(m => (!f.tipo || (f.tipo === 'ent' ? m.ent > 0 : m.sal > 0)) && (!q || norm(`${m.concepto} ${m.sub} ${m.clase}`).includes(q)));
  const filas = [...(!f.tipo && !q ? [`<tr class="fin-abre"><td>${finFecha(p + '-01')}</td><td><span class="muted">Saldo inicial</span></td><td><b>Saldo al inicio de ${esc(mes.toLowerCase())}</b></td><td class="n"></td><td class="n"></td><td class="n"><b class="${L.abre < 0 ? 'txt-bad' : ''}">${finUsd(L.abre)}</b></td><td></td></tr>`] : []),
    ...vis.map(m => `<tr><td>${finFecha(m.fecha)}</td><td>${finSc(m.clase, m.sc)}</td><td><b>${esc(m.concepto)}</b>${m.sub ? `<small>${esc(m.sub)}</small>` : ''}</td><td class="n">${m.ent ? `<span class="txt-ok">+${finUsd(m.ent)}</span>` : ''}</td><td class="n">${m.sal ? `<span class="txt-bad">−${finUsd(m.sal)}</span>` : m.clase === 'Pagado por un tercero' ? '<small>0,00</small>' : ''}</td><td class="n"><span class="${m.saldo < 0 ? 'txt-bad' : ''}">${finUsd(m.saldo)}</span></td>
      <td class="n"><span class="fin-acts">${m.tipo === 'entrada' && finAcc('finCaja', 'editar') ? finAccBtn('entrada-editar', 'Editar', m.r.id) : ''}${['egreso', 'comision', 'recibo'].includes(m.tipo) ? finAccBtn('recibo-ver', 'Recibo', m.r.id) : ''}${finAccBtn('adjuntos', icon('clip') + (m.r.adjuntos ? int(m.r.adjuntos) : ''), m.r.id)}</span></td></tr>`)];
  const meses = finMesesHasta(p, 6), libros = meses.map(finLibro);
  return `<div class="fin-v">${finHead('Caja', `Cada entrada y salida de dinero de ${esc(mes.toLowerCase())}, en orden de fecha, con el saldo después de cada movimiento.`, `${finAcc('finCaja', 'crear') ? finBtn('entrada-nueva', 'Registrar ingreso', {cls: 'btn-cta', ic: 'plus'}) : ''}${finAcc('finCaja', 'editar') ? finBtn('caja-config', 'Saldo inicial') : ''}`)}
    ${finCifras('Cifras de ' + mes, tarj)}
    <div class="fin-2"><section class="panel pf-sec">${secH('stocks', 'Entradas, salidas y caja por mes', 'Los últimos 6 meses.')}${finColumnas(meses.map(mesCorto), [{n: 'Entradas', c: '#282E49', v: libros.map(l => l.ent)}, {n: 'Salidas', c: '#AD103C', v: libros.map(l => l.sal)}], {n: 'Efectivo en caja', c: '#FABD4B', v: libros.map(l => l.cierra)})}</section>
      <section class="panel pf-sec">${secH('wallet', 'Cobrado por método', 'Lo que entró en el mes, según cómo se cobró.')}${metodos}</section></div>
    <section class="panel pf-sec mt" data-filtros-propios>${secH('caja', 'Libro de caja de ' + esc(mes), 'Un gasto por pagar no aparece hasta que se registra su pago. Lo que pagó un inversionista o un socio de su bolsillo se muestra en cero: no sale de la caja.')}
      <div class="tools fin-tools"><label class="fld">Mostrar${finSel('tipo', [['', 'Todo'], ['ent', 'Entradas'], ['sal', 'Salidas']], f.tipo, 'data-fin-f="caja.tipo"')}</label><label class="fld grow">Buscar<span class="search-in">${icon('search')}<input type="search" data-fin-q="caja.q" value="${esc(f.q)}" placeholder="Cliente, proveedor o concepto" autocomplete="off"></span></label></div>
      ${finTabla([{l: 'Fecha'}, {l: 'Movimiento'}, {l: 'Concepto'}, {l: 'Entrada', n: 1}, {l: 'Salida', n: 1}, {l: 'Saldo', n: 1}, {l: '<span class="sr-only">Acciones</span>', n: 1}], filas, {nombre: 'Libro de caja ' + mes, pie: ['', `${int(vis.length)} movimientos`, 'Totales del mes', `+${finUsd(L.ent)}`, `−${finUsd(L.sal)}`, finUsd(L.cierra), ''], vacio: finVacio('caja', 'Sin movimientos', 'Ningún movimiento coincide con el filtro.')})}</section></div>`;
}, mounted: r => finMontar(r)};

/* ---------- Cuentas por pagar ---------- */
V.finDeudas = {need: () => finCargar(), render() {
  if (!FIN.d) return finNoCarga('Cuentas por pagar');
  const h = finHoy(), quien = FIN.f.cxp.quien;
  const eg = finPorPagar().sort((a, b) => String(a.datos.vence).localeCompare(b.datos.vence)), com = finRegs('comision').filter(r => !r.datos.pagada).sort((a, b) => String(a.fecha).localeCompare(b.fecha));
  const invs = finRegs('inversionista').map(x => ({x, s: finInversionista(x.id)})).filter(o => o.s.deuda > 0.004);
  const sum = l => l.reduce((t, r) => t + (Number(r.usd) || 0), 0);
  const tProv = sum(eg), tCom = sum(com), tInv = invs.reduce((t, o) => t + o.s.deuda, 0);
  const venc = eg.filter(r => r.datos.vence < h), prox = eg.filter(r => r.datos.vence >= h && finDias(h, r.datos.vence) <= 7);
  const tarj = [
    finTarj(tProv + tCom + tInv ? 'is-warn' : 'is-ok', 'deuda', 'Total por pagar', finUsd(tProv + tCom + tInv), 'Proveedores, equipo e inversionistas', 'Todo lo que la empresa debe hoy.'),
    finTarj(venc.length ? 'is-bad' : 'is-ok', 'warn', 'Vencido', finUsd(sum(venc)), venc.length ? `${int(venc.length)} ${venc.length === 1 ? 'pago vencido' : 'pagos vencidos'}` : 'Nada vencido', 'Egresos cuya fecha de vencimiento ya pasó.'),
    finTarj(prox.length ? 'is-warn' : '', 'agenda', 'Vence en 7 días', finUsd(sum(prox)), `${int(prox.length)} ${prox.length === 1 ? 'pago' : 'pagos'}`, 'Para planificar la caja de la semana.'),
    finTarj('', 'receipt', 'A proveedores', finUsd(tProv), `${int(eg.length)} gastos e inversiones`, 'Egresos registrados como por pagar.'),
    finTarj('', 'team', 'Al equipo', finUsd(tCom), `${int(com.length)} comisiones pendientes`, 'Comisiones generadas y todavía no pagadas.'),
    finTarj('', 'coins', 'A inversionistas', finUsd(tInv), `${int(invs.length)} ${invs.length === 1 ? 'inversionista' : 'inversionistas'}`, 'Préstamos y gastos que pagaron de su bolsillo, menos lo devuelto.')];
  const tramos = [['Al día', r => r.datos.vence >= h], ['1 a 30 días', r => r.datos.vence < h && finDias(r.datos.vence, h) <= 30], ['31 a 60 días', r => finDias(r.datos.vence, h) > 30 && finDias(r.datos.vence, h) <= 60], ['Más de 60 días', r => finDias(r.datos.vence, h) > 60]];
  const maxT = Math.max(1, ...tramos.map(([, fn]) => sum(eg.filter(fn))));
  const antig = `<ul class="fin-met">${tramos.map(([t, fn], i) => { const l = eg.filter(fn); return `<li><span>${t}</span>${finBarra(sum(l), maxT, ['#282E49', '#FABD4B', '#AD103C', '#000000'][i])}<b>${finUsd(sum(l))}</b><small>${int(l.length)}</small></li>`; }).join('')}</ul>`;
  const fProv = eg.map(r => `<tr><td>${finEstadoEgreso(r)}</td><td><b>${esc(r.datos.concepto)}</b><small>${esc(finCatNombre(r.datos.clase, r.datos.categoria))}${r.datos.factura ? ' · factura ' + esc(r.datos.factura) : ''}</small></td><td>${esc(r.datos.proveedor || '—')}</td><td>${finFecha(r.fecha)}</td><td class="n">${finUsd(r.usd)}</td><td class="n">${finAccEgreso(r, r.datos.clase === 'inversion' ? 'finInversion' : 'finGastos')}</td></tr>`);
  const fCom = com.map(r => `<tr><td>${finSc('Pendiente', 'sc-warn')}</td><td><b>${esc(r.datos.concepto)}</b><small>${esc(r.datos.cliente || '')}</small></td><td>${esc(finNombre(finPor(r.ref)))}</td><td>${finFecha(r.fecha)}</td><td class="n">${finUsd(r.usd)}</td><td class="n">${finAcc('finComisiones', 'editar') || finAcc('finDeudas', 'editar') ? `<button type="button" class="btn btn-sm btn-cta" data-fin="pagar" data-id="${r.id}">Registrar pago</button>` : ''}</td></tr>`);
  const fInv = invs.map(({x, s}) => `<tr><td>${finSc('Se le debe', 'sc-info')}</td><td><b>${esc(finNombre(x))}</b><small>Préstamos ${finUsd0(s.reemb)} · gastos asumidos ${finUsd0(s.gastos + s.inv)} · devuelto ${finUsd0(s.devuelto)}</small></td><td>Inversionista</td><td>—</td><td class="n">${finUsd(s.deuda)}</td><td class="n">${finAcc('finInversionistas', 'crear') ? `<button type="button" class="btn btn-sm btn-cta" data-fin="inv-pagar" data-id="${x.id}">Pagarle</button>` : ''}</td></tr>`);
  const filas = [...(!quien || quien === 'prov' ? fProv : []), ...(!quien || quien === 'equipo' ? fCom : []), ...(!quien || quien === 'inv' ? fInv : [])];
  return `<div class="fin-v">${finHead('Cuentas por pagar', 'A quién le debe la empresa, cuánto y cuándo vence. Al registrar el pago, sale de la caja en la fecha del pago.')}
    ${finCifras('Cifras de hoy', tarj)}
    <section class="panel pf-sec">${secH('history', 'Antigüedad de lo vencido', 'Gastos e inversiones por pagar según los días que llevan vencidos.')}${antig}</section>
    <section class="panel pf-sec mt" data-filtros-propios>${secH('deuda', 'Lo que se debe', 'De lo que vence primero a lo que vence después.')}
      <div class="tools fin-tools"><label class="fld">A quién${finSel('quien', [['', 'Todos'], ['prov', 'Proveedores'], ['equipo', 'Equipo (comisiones)'], ['inv', 'Inversionistas']], quien, 'data-fin-f="cxp.quien"')}</label></div>
      ${finTabla([{l: 'Estado'}, {l: 'Concepto'}, {l: 'A quién'}, {l: 'Fecha'}, {l: 'Monto', n: 1}, {l: '<span class="sr-only">Acciones</span>', n: 1}], filas, {nombre: 'Cuentas por pagar', vacio: finVacio('deuda', 'Nada por pagar', 'Cuando registres un egreso «por pagar» o una comisión pendiente, aparece aquí.')})}</section></div>`;
}, mounted: r => finMontar(r)};

/* ---------- Matriz económica (presupuesto previsto contra real, mes a mes) ---------- */
function finRealAnio(anio) {
  const m = {}, sum = (k, v) => { m[k] = (m[k] || 0) + (Number(v) || 0); };
  for (const r of finRegs('entrada')) if (r.fecha?.startsWith(anio)) sum(`ing:${r.datos.categoria || 'otro'}|${finMesDe(r.fecha)}`, r.usd);
  for (const r of finRegs('egreso')) if (r.fecha?.startsWith(anio)) sum(`${r.datos.clase === 'inversion' ? 'inv' : 'cat'}:${r.datos.categoria}|${finMesDe(r.fecha)}`, r.usd);
  /* Las comisiones del equipo cuentan en «Comisiones de venta y afiliados» (costo de atender), en el mes en que se generan. */
  for (const r of finRegs('comision')) if (r.fecha?.startsWith(anio)) sum(`cat:comisiones_venta|${finMesDe(r.fecha)}`, r.usd);
  return m;
}
function finMxSecciones() {
  return [
    {t: 'Ingresos', signo: 1, filas: finCats('entrada').map(c => ({k: 'ing:' + c.id, n: c.nombre}))},
    ...Object.entries(FIN_GRUPO).map(([g, n]) => ({t: n, signo: -1, g, filas: finCats('gasto').filter(c => c.grupo === g).map(c => ({k: 'cat:' + c.id, n: c.nombre}))})),
    {t: 'Inversión', signo: -1, g: 'INV', filas: finCats('inversion').map(c => ({k: 'inv:' + c.id, n: c.nombre}))}];
}
const finMxPrev = (k, ym) => { const e = FIN.mxEdit[`${k}|${ym}`]; if (e !== undefined) { const v = finNum(e); return v == null || isNaN(v) ? null : v; } return finPrev(k, ym); };
V.finMatriz = {need: () => finCargar(), render() {
  if (!FIN.d) return finNoCarga('Matriz económica');
  const hoyY = Number(finHoy().slice(0, 4)), anio = String(FIN.f.mx.anio || hoyY), modo = FIN.f.mx.modo, hoyM = finHoy().slice(0, 7);
  const meses = Array.from({length: 12}, (_, i) => `${anio}-${String(i + 1).padStart(2, '0')}`);
  const real = finRealAnio(anio), puedeEd = finAcc('finMatriz', 'editar') && modo === 'previsto';
  const R = (k, ym) => real[`${k}|${ym}`] || 0, P = (k, ym) => finMxPrev(k, ym) || 0;
  const val = (k, ym) => modo === 'real' ? R(k, ym) : modo === 'previsto' ? P(k, ym) : R(k, ym) - P(k, ym);
  const fmt = (v, signo) => {
    if (modo !== 'dif') return v ? finUsd0(v) : '<span class="muted">—</span>';
    if (!v) return '<span class="muted">—</span>';
    const malo = signo > 0 ? v < 0 : v > 0; return `<span class="${malo ? 'txt-bad' : 'txt-ok'}">${v > 0 ? '+' : '−'}${finUsd0(Math.abs(v))}</span>`;
  };
  const secs = finMxSecciones(), tot = {}; let cuerpo = '';
  for (const s of secs) {
    const sub = meses.map(ym => s.filas.reduce((t, f) => t + val(f.k, ym), 0));
    tot[s.g || 'ING'] = sub;
    cuerpo += `<tr class="fin-grp"><th scope="rowgroup" colspan="14">${esc(s.t)}</th></tr>`;
    for (const f of s.filas) {
      const fila = meses.map(ym => val(f.k, ym)), anual = fila.reduce((t, v) => t + v, 0);
      if (modo === 'real' && !anual && !s.filas.length) continue;
      cuerpo += `<tr><th scope="row">${esc(f.n)}</th>${meses.map((ym, i) => puedeEd
        ? `<td class="n"><input class="fin-mx-in" inputmode="decimal" maxlength="14" data-k="${esc(f.k)}|${ym}" value="${esc(FIN.mxEdit[`${f.k}|${ym}`] ?? finMontoTxt(finPrev(f.k, ym) ?? ''))}" aria-label="${esc(f.n)}, ${esc(mesNombre(ym))}" placeholder="0"></td>`
        : `<td class="n">${fmt(fila[i], s.signo)}</td>`).join('')}<td class="n"><b>${fmt(anual, s.signo)}</b></td></tr>`;
    }
    cuerpo += `<tr class="fin-sub"><th scope="row">Total ${esc(s.t.toLowerCase())}</th>${sub.map(v => `<td class="n"><b>${fmt(v, s.signo)}</b></td>`).join('')}<td class="n"><b>${fmt(sub.reduce((t, v) => t + v, 0), s.signo)}</b></td></tr>`;
  }
  const ebitda = meses.map((_, i) => tot.ING[i] - tot.COGS[i] - tot.OPEX[i]), resultado = meses.map((_, i) => ebitda[i] - tot.BELOW[i] - tot.INV[i]);
  const filaCalc = (n, l, d) => `<tr class="fin-res"><th scope="row">${n}<small>${d}</small></th>${l.map(v => `<td class="n"><b>${fmt(v, 1)}</b></td>`).join('')}<td class="n"><b>${fmt(l.reduce((t, v) => t + v, 0), 1)}</b></td></tr>`;
  cuerpo += `<tr class="fin-grp"><th scope="rowgroup" colspan="14">Resultado</th></tr>` + filaCalc('Ganancia operativa', ebitda, 'Ingresos − costo de atender − gasto operativo') + filaCalc('Resultado del mes', resultado, 'Después de impuestos, depreciación e inversión');
  /* Flujo de caja: solo lo real (lo que de verdad entró y salió), hasta el mes en curso. */
  const libros = meses.map(ym => ym <= hoyM ? finLibro(ym) : null);
  const filaFlujo = (n, fn, cls = '') => `<tr class="${cls}"><th scope="row">${n}</th>${libros.map(l => `<td class="n">${l ? `<span class="${fn(l) < 0 ? 'txt-bad' : ''}">${finUsd0(fn(l))}</span>` : '<span class="muted">—</span>'}</td>`).join('')}<td class="n"></td></tr>`;
  const flujo = `<tr class="fin-grp"><th scope="rowgroup" colspan="14">Flujo de caja (real)</th></tr>` + filaFlujo('Saldo al inicio', l => l.abre) + filaFlujo('Entradas', l => l.ent) + filaFlujo('Salidas', l => l.sal) + filaFlujo('Saldo al cierre', l => l.cierra, 'fin-sub');
  const pend = Object.keys(FIN.mxEdit).length;
  const anios = [hoyY - 1, hoyY, hoyY + 1];
  const tools = `<div class="tools fin-tools"><label class="fld">Año${finSel('anio', anios.map(y => [y, String(y)]), anio, 'data-fin-f="mx.anio"')}</label>
    <div class="fld"><span class="fld-l" id="fin-mx-ver">Ver</span><div class="fin-seg" role="group" aria-labelledby="fin-mx-ver">${[['real', 'Real'], ['previsto', 'Previsto'], ['dif', 'Diferencia']].map(([k, t]) => `<button type="button" data-fin="mx-modo" data-modo="${k}" aria-pressed="${modo === k}">${t}</button>`).join('')}</div></div>
    ${puedeEd ? `<div class="fin-mx-save"><span class="src" data-fin-mx-pend>${pend ? `${int(pend)} ${pend === 1 ? 'cambio' : 'cambios'} sin guardar` : 'Escribe el monto previsto de cada mes.'}</span>${finBtn('mx-descartar', 'Descartar', {cls: 'btn-sm', extra: pend ? '' : 'disabled'})}${finBtn('mx-guardar', 'Guardar presupuesto', {cls: 'btn-sm btn-cta', extra: pend ? '' : 'disabled'})}</div>` : ''}</div>`;
  const ayuda = modo === 'real' ? 'Lo que de verdad entró y se gastó cada mes (los gastos cuentan en el mes de su fecha, pagados o no).' : modo === 'previsto' ? (finAcc('finMatriz', 'editar') ? 'El presupuesto de cada concepto, mes a mes. Lo que escribas aquí alimenta el «Presupuesto contra real» de Gastos.' : 'El presupuesto de cada concepto, mes a mes.') : 'Real menos previsto: en verde lo que salió mejor de lo previsto y en rojo lo que salió peor.';
  const acts = finAcc('finMatriz', 'editar') ? finBtn('concepto', 'Agregar concepto de gasto', {ic: 'plus', extra: 'data-clase="gasto"'}) + finBtn('concepto', 'Agregar concepto de inversión', {ic: 'plus', extra: 'data-clase="inversion"'}) : '';
  const ingA = tot.ING.reduce((t, v) => t + v, 0), resA = resultado.reduce((t, v) => t + v, 0);
  const tarj = [
    finTarj('', 'trend', modo === 'previsto' ? 'Ingresos previstos del año' : modo === 'dif' ? 'Ingresos: real − previsto' : 'Ingresos del año', modo === 'dif' ? fmt(ingA, 1) : finUsd0(ingA), `${anio}`, 'Suma de los 12 meses.'),
    finTarj('', 'receipt', modo === 'previsto' ? 'Costos y gastos previstos' : modo === 'dif' ? 'Costos y gastos: real − previsto' : 'Costos y gastos del año', modo === 'dif' ? fmt(tot.COGS.concat(tot.OPEX, tot.BELOW).reduce((t, v) => t + v, 0), -1) : finUsd0(tot.COGS.concat(tot.OPEX, tot.BELOW).reduce((t, v) => t + v, 0)), 'Costo de atender, gasto operativo, impuestos', 'Sin la inversión.'),
    finTarj(resA < 0 && modo !== 'dif' ? 'is-warn' : '', 'pulse', modo === 'previsto' ? 'Resultado previsto' : modo === 'dif' ? 'Resultado: real − previsto' : 'Resultado del año', modo === 'dif' ? fmt(resA, 1) : finUsd0(resA), 'Después de la inversión', 'Ingresos − costos y gastos − inversión.')];
  return `<div class="fin-v">${finHead('Matriz económica', 'Presupuesto previsto contra lo real, concepto por concepto y mes a mes, con el flujo de caja.', acts)}
    ${finCifras('Cifras de ' + anio, tarj)}
    <section class="panel pf-sec" data-filtros-propios>${secH('matriz', 'Matriz de ' + anio, ayuda)}${tools}
      <div class="tw full fin-mx-w"><table class="fin-t matriz fin-mx ${puedeEd ? 'is-ed' : ''}" data-nombre="Matriz económica ${esc(anio)}"><thead><tr><th scope="col">Concepto</th>${meses.map(ym => `<th scope="col" class="n${ym === hoyM ? ' is-hoy' : ''}">${esc(mesCorto(ym))}</th>`).join('')}<th scope="col" class="n">Año</th></tr></thead>
      <tbody>${cuerpo}${modo === 'real' ? flujo : ''}</tbody></table></div></section></div>`;
}, mounted: r => finMontar(r)};

/* ---------- Rentabilidad (estado de resultados) ---------- */
V.finRentabilidad = {need: () => finCargar(), render() {
  if (!FIN.d) return finNoCarga('Rentabilidad');
  const p = PERIODO, mes = finMesTxt(p), k = finKpi(p), a = finKpi(mesSuma(p, -1)), pct = v => k.ingresos ? finPct(v / k.ingresos * 100, 1) : '—';
  const varTxt = (x, y, bueno = 1) => { if (!y && !x) return '<span class="muted">—</span>'; const d = x - y, malo = bueno > 0 ? d < 0 : d > 0; return `<span class="${d ? (malo ? 'txt-bad' : 'txt-ok') : ''}">${d >= 0 ? '+' : '−'}${finUsd0(Math.abs(d))}${y ? `<small>${finPct(Math.abs(d) / Math.abs(y) * 100, 0)}</small>` : ''}</span>`; };
  const fila = (n, x, y, {b = 1, cls = '', d = '', menos = false} = {}) => `<tr class="${cls}"><th scope="row">${menos ? '− ' : ''}${n}${d ? `<small>${d}</small>` : ''}</th><td class="n">${finUsd(x)}</td><td class="n">${finUsd(y)}</td><td class="n">${varTxt(x, y, b)}</td><td class="n">${pct(x)}</td></tr>`;
  const pl = [fila('Ingresos recurrentes', k.rec, a.rec), fila('Ingresos por única vez', k.uni, a.uni), fila('Otros ingresos', k.otros, a.otros), fila('Ingresos totales', k.ingresos, a.ingresos, {cls: 'fin-sub'}),
    fila('Costo de atender a los clientes', k.cogs, a.cogs, {b: -1, menos: true, d: `Incluye ${finUsd0(k.comisiones)} de comisiones del equipo`}), fila('Ganancia bruta', k.ingresos - k.cogs, a.ingresos - a.cogs, {cls: 'fin-sub', d: 'Margen bruto ' + finPct(k.margenBruto, 1)}),
    fila('Gasto operativo', k.opex, a.opex, {b: -1, menos: true}), fila('Ganancia operativa', k.ebitda, a.ebitda, {cls: 'fin-sub', d: 'Margen operativo ' + finPct(k.margenOp, 1)}),
    fila('Impuestos y depreciación', k.below, a.below, {b: -1, menos: true}), fila('Resultado antes de invertir', k.antes, a.antes, {cls: 'fin-sub', d: 'Margen neto ' + finPct(k.margenNeto, 1)}),
    fila('Inversión', k.inversion, a.inversion, {b: -1, menos: true}), fila('Resultado del mes', k.resultado, a.resultado, {cls: 'fin-res'})];
  const tarj = [
    finTarj('', 'trend', 'Ingresos del mes', finUsd(k.ingresos), `Recurrentes ${finUsd0(k.rec)} · únicos ${finUsd0(k.uni)}`, 'Todo lo cobrado y registrado como ingreso.'),
    finTarj(k.margenBruto == null ? '' : k.margenBruto < 30 ? 'is-warn' : 'is-ok', 'pie', 'Margen bruto', finPct(k.margenBruto, 1), `Ganancia bruta ${finUsd0(k.ingresos - k.cogs)}`, 'Lo que queda de cada dólar después de atender a los clientes.'),
    finTarj(k.ebitda < 0 ? 'is-bad' : 'is-ok', 'pulse', 'Ganancia operativa', finUsd(k.ebitda), 'Margen operativo ' + finPct(k.margenOp, 1), 'Ingresos − costo de atender − gasto operativo.'),
    finTarj(k.antes < 0 ? 'is-bad' : '', 'invoice', 'Resultado antes de invertir', finUsd(k.antes), 'Margen neto ' + finPct(k.margenNeto, 1), 'Después de impuestos y depreciación.'),
    finTarj('', 'rocket', 'Inversión del mes', finUsd(k.inversion), k.ingresos ? pct(k.inversion) + ' de los ingresos' : 'Sin ingresos en el mes', 'Captación, producto y equipos.'),
    finTarj(k.resultado < 0 ? 'is-bad' : 'is-ok', 'coins', 'Resultado del mes', finUsd(k.resultado), k.resultado < 0 ? 'Pérdida: no hay utilidad para repartir' : 'Utilidad para repartir entre socios', 'Lo que queda después de todo, incluida la inversión.')];
  const cats = {}; k.gastos.forEach(r => { cats[r.datos.categoria] = (cats[r.datos.categoria] || 0) + r.usd; }); if (k.comisiones) cats.comisiones_venta = (cats.comisiones_venta || 0) + k.comisiones;
  const top = Object.entries(cats).sort((x, y) => y[1] - x[1]).slice(0, 8), maxC = Math.max(1, ...top.map(x => x[1]));
  const meses = finMesesHasta(p, 6), ks = meses.map(finKpi);
  return `<div class="fin-v">${finHead('Rentabilidad', `El estado de resultados de ${esc(mes.toLowerCase())}: de los ingresos a lo que queda después de costos, gastos e inversión.`)}
    ${finCifras('Cifras de ' + mes, tarj)}
    <section class="panel pf-sec">${secH('pie', 'Estado de resultados', `${esc(mes)} comparado con ${esc(finMesTxt(mesSuma(p, -1)).toLowerCase())}.`)}
      <div class="tw full"><table class="fin-t matriz fin-pl" data-nombre="Estado de resultados ${esc(mes)}"><thead><tr><th scope="col">Concepto</th><th scope="col" class="n">${esc(mesCorto(p))}</th><th scope="col" class="n">${esc(mesCorto(mesSuma(p, -1)))}</th><th scope="col" class="n">Variación</th><th scope="col" class="n">% de ingresos</th></tr></thead><tbody>${pl.join('')}</tbody></table></div></section>
    <div class="fin-2 mt"><section class="panel pf-sec">${secH('stocks', 'Ingresos, costos y resultado', 'Los últimos 6 meses.')}${finColumnas(meses.map(mesCorto), [{n: 'Ingresos', c: '#282E49', v: ks.map(x => x.ingresos)}, {n: 'Costos y gastos', c: '#AD103C', v: ks.map(x => x.cogs + x.opex + x.below)}], {n: 'Resultado', c: '#FABD4B', v: ks.map(x => x.resultado)})}</section>
      <section class="panel pf-sec">${secH('receipt', 'Dónde se va el dinero', 'Las categorías con más gasto en el mes.')}${top.length ? `<ul class="fin-met">${top.map(([id, v]) => `<li><span>${esc(finCatNombre('gasto', id))}</span>${finBarra(v, maxC, 'var(--brand)')}<b>${finUsd0(v)}</b><small>${pct(v)}</small></li>`).join('')}</ul>` : '<p class="src">Sin gastos en el mes.</p>'}</section></div></div>`;
}, mounted: r => finMontar(r)};

/* ---------- Inversionistas ---------- */
function finEstadoCuenta(x) {
  const s = finInversionista(x.id);
  const movs = [...s.ap.map(r => ({f: r.fecha, t: r.datos.forma === 'especie' ? 'Aporte en bienes' : r.datos.reembolsable ? 'Préstamo' : 'Aporte de capital', c: r.datos.concepto, v: r.usd, e: r.datos.reembolsable ? 'Se le debe' : 'No se devuelve', cls: r.datos.reembolsable ? 'sc-info' : 'sc-gray', r})),
    ...s.eg.map(r => ({f: r.fecha, t: r.datos.clase === 'inversion' ? 'Inversión que pagó' : 'Gasto que pagó', c: r.datos.concepto, v: r.usd, e: 'Se le debe', cls: 'sc-info', r})),
    ...s.rc.map(r => ({f: r.fecha, t: 'Se le pagó', c: `${r.datos.concepto} · recibo ${r.numero || ''}`, v: -r.usd, e: 'Devuelto', cls: 'sc-ok', r}))].sort((a, b) => String(a.f).localeCompare(b.f));
  const s2 = openModal(modalHead('Estado de cuenta', `${esc(finNombre(x))}${x.datos.documento ? ' · ' + esc(x.datos.documento) : ''}`) + `<div class="fin-ec">
    <dl class="fin-ec-r"><div><dt>Aportó en total</dt><dd>${finUsd(s.aportado)}</dd></div><div><dt>Se le ha devuelto</dt><dd>${finUsd(s.devuelto)}</dd></div><div><dt>Se le debe hoy</dt><dd><b>${finUsd(s.deuda)}</b></dd></div></dl>
    ${movs.length ? `<div class="tw full"><table class="fin-t"><thead><tr><th>Fecha</th><th>Movimiento</th><th>Concepto</th><th class="n">Monto</th><th>Efecto</th><th class="n"><span class="sr-only">Recibo</span></th></tr></thead><tbody>${movs.map(m => `<tr><td>${finFecha(m.f)}</td><td>${esc(m.t)}</td><td>${esc(m.c)}</td><td class="n ${m.v < 0 ? 'txt-ok' : ''}">${m.v < 0 ? '−' : ''}${finUsd(Math.abs(m.v))}</td><td>${finSc(m.e, m.cls)}</td><td class="n">${m.r.tipo === 'recibo' ? `<button type="button" class="icon-btn con-tx" data-ec-recibo="${m.r.id}">Recibo</button>` : m.r.tipo === 'aporte' && finAcc('finInversionistas', 'eliminar') ? `<button type="button" class="btn btn-sm" data-ec-anular="${m.r.id}">Anular</button>` : ''}</td></tr>`).join('')}</tbody></table></div>` : '<p class="src">Todavía no tiene movimientos.</p>'}</div>
    <div class="bx-foot"><p class="bx-help">Préstamos y gastos que pagó de su bolsillo se le deben; los aportes de capital y los bienes no se devuelven.</p><div class="acts"><button class="btn" type="button" data-close>Cerrar</button></div></div>`, {wide: true});
  s2.querySelectorAll('[data-close]').forEach(b => b.onclick = () => closeModal());
  s2.querySelectorAll('[data-ec-anular]').forEach(b => b.onclick = () => { const r = finPor(Number(b.dataset.ecAnular)); closeModal(); if (r) setTimeout(() => finAnular(r), 0); }); // 2.50.20 · un aporte mal escrito se corrige anulándolo
  s2.querySelectorAll('[data-ec-recibo]').forEach(b => b.onclick = () => { const r = finPor(Number(b.dataset.ecRecibo)); closeModal(); if (r) setTimeout(() => finReciboVer(r), 0); });
}
V.finInversionistas = {need: () => finCargar(), render() {
  if (!FIN.d) return finNoCarga('Inversionistas');
  const invs = finRegs('inversionista').map(x => ({x, s: finInversionista(x.id)})), T = k => invs.reduce((t, o) => t + o.s[k], 0);
  const rc = finRegs('recibo', true).filter(r => r.datos.tipoRecibo === 'inversionista').sort((a, b) => String(b.fecha).localeCompare(a.fecha));
  const cr = finAcc('finInversionistas', 'crear'), ed = finAcc('finInversionistas', 'editar');
  const tarj = [
    finTarj('', 'coins', 'Aportado en total', finUsd(T('aportado')), `${int(invs.length)} ${invs.length === 1 ? 'inversionista' : 'inversionistas'}`, 'Capital, préstamos, bienes y gastos que pagaron de su bolsillo.'),
    finTarj(T('deuda') > 0 ? 'is-warn' : 'is-ok', 'deuda', 'Se les debe', finUsd(T('deuda')), 'Préstamos y gastos asumidos, menos lo devuelto', 'Lo que la empresa tiene que devolverles.'),
    finTarj('', 'recibo', 'Devuelto', finUsd(T('devuelto')), `${int(rc.filter(r => !r.anulado).length)} recibos`, 'Pagos hechos a inversionistas con recibo.'),
    finTarj('', 'stocks', 'Capital no reembolsable', finUsd(T('capital')), 'No se devuelve', 'Aportes en efectivo que quedan como capital.'),
    finTarj('', 'caja', 'Aportes en bienes', finUsd(T('especie')), 'No entran a la caja', 'Equipos u otros bienes valorados en dólares.'),
    finTarj('', 'receipt', 'Gastos que pagaron', finUsd(T('gastos') + T('inv')), 'De su bolsillo', 'Gastos e inversiones que no salieron de la caja.')];
  const filas = invs.map(({x, s}) => `<tr><td><b>${esc(finNombre(x))}</b><small>${[x.datos.documento, x.datos.telefono, x.datos.correo].filter(Boolean).map(esc).join(' · ')}</small></td><td class="n">${finUsd(s.reemb + s.capital)}</td><td class="n">${finUsd(s.especie)}</td><td class="n">${finUsd(s.gastos + s.inv)}</td><td class="n">${finUsd(s.devuelto)}</td><td class="n"><b class="${s.deuda > 0 ? '' : 'muted'}">${finUsd(s.deuda)}</b></td>
    <td class="n"><span class="fin-acts">${finAccBtn('inv-estado', 'Estado de cuenta', x.id)}${cr ? finAccBtn('aporte', 'Aporte', x.id) : ''}${cr && s.deuda > 0.004 ? `<button type="button" class="btn btn-sm btn-cta" data-fin="inv-pagar" data-id="${x.id}">Pagarle</button>` : ''}${ed ? finAccBtn('inv-editar', 'Editar', x.id) : ''}</span></td></tr>`);
  const filasR = rc.map(r => `<tr class="${r.anulado ? 'is-off' : ''}"><td>${finFecha(r.fecha)}</td><td><b>${esc(r.numero || '')}</b></td><td>${esc(r.datos.beneficiario)}</td><td>${esc(r.datos.concepto)}</td><td class="n">${finUsd(r.usd)}</td><td class="n"><span class="fin-acts">${r.anulado ? finSc('Anulado', 'sc-gray') : finAccBtn('recibo-ver', 'Ver', r.id) + finAccBtn('adjuntos', icon('clip') + (r.adjuntos ? int(r.adjuntos) : ''), r.id) + (finAcc('finInversionistas', 'eliminar') ? finAccBtn('anular', 'Anular', r.id) : '')}</span></td></tr>`);
  return `<div class="fin-v">${finHead('Inversionistas', 'Quién puso dinero en la empresa o pagó gastos de su bolsillo, cuánto se le debe y sus recibos.', cr ? finBtn('inv-nuevo', 'Agregar inversionista', {cls: 'btn-cta', ic: 'plus'}) : '')}
    ${finCifras('Cifras de hoy', tarj)}
    <section class="panel pf-sec">${secH('coins', 'Inversionistas', 'Préstamos y gastos que pagaron se les deben; el capital y los bienes no se devuelven.')}
      ${finTabla([{l: 'Inversionista'}, {l: 'Dinero aportado', n: 1}, {l: 'En bienes', n: 1}, {l: 'Gastos que pagó', n: 1}, {l: 'Devuelto', n: 1}, {l: 'Se le debe', n: 1}, {l: '<span class="sr-only">Acciones</span>', n: 1}], filas, {nombre: 'Inversionistas', pie: [`${int(invs.length)} en total`, finUsd(T('reemb') + T('capital')), finUsd(T('especie')), finUsd(T('gastos') + T('inv')), finUsd(T('devuelto')), finUsd(T('deuda')), ''], vacio: finVacio('coins', 'Sin inversionistas', 'Agrega a las personas que pusieron dinero o pagan gastos de su bolsillo.', cr ? finBtn('inv-nuevo', 'Agregar inversionista', {cls: 'btn-sm btn-cta'}) : '')})}</section>
    <section class="panel pf-sec mt">${secH('recibo', 'Recibos de pago a inversionistas', 'Cada devolución lleva su número de recibo.')}
      ${finTabla([{l: 'Fecha'}, {l: 'Recibo'}, {l: 'Pagado a'}, {l: 'Concepto'}, {l: 'Monto', n: 1}, {l: '<span class="sr-only">Acciones</span>', n: 1}], filasR, {nombre: 'Recibos a inversionistas', vacio: finVacio('recibo', 'Sin recibos', 'Cuando le pagues a un inversionista, aquí queda el recibo.')})}</section></div>`;
}, mounted: r => finMontar(r)};

/* ---------- Utilidades y socios ---------- */
const finPagadoUtil = (socioId, periodo) => finRegs('recibo').filter(r => r.datos.tipoRecibo === 'utilidad' && r.ref === socioId && r.datos.periodo === periodo).reduce((t, r) => t + r.usd, 0);
V.finUtilidades = {need: () => finCargar(), render() {
  if (!FIN.d) return finNoCarga('Utilidades y socios');
  const p = PERIODO, mes = finMesTxt(p), socios = finRegs('socio'), util = finUtilMes(p), rep = finReparto(util, socios);
  const asign = socios.reduce((t, s) => t + (Number(s.datos.participacion) || 0), 0), bp = v => new Intl.NumberFormat('es-VE', {maximumFractionDigits: 2}).format((v || 0) / 100) + ' %';
  const pagado = socios.reduce((t, s) => t + finPagadoUtil(s.id, p), 0), pendiente = rep.filas.reduce((t, x) => t + Math.max(0, x.cents / 100 - finPagadoUtil(x.s.id, p)), 0);
  const anio = p.slice(0, 4), mesesA = []; for (let m = `${anio}-01`; m <= p; m = mesSuma(m, 1)) mesesA.push(m);
  const utilA = mesesA.reduce((t, m) => t + Math.max(0, finUtilMes(m)), 0);
  const cr = finAcc('finUtilidades', 'crear'), ed = finAcc('finUtilidades', 'editar');
  const tarj = [
    finTarj(util < 0 ? 'is-bad' : 'is-ok', 'coins', 'Utilidad del mes', finUsd(util), util < 0 ? 'Pérdida: no se reparte' : 'Resultado después de la inversión', 'La misma cifra de «Resultado del mes» en Rentabilidad.'),
    finTarj('', 'socios', 'A repartir entre socios', finUsd(rep.repartido / 100), `${bp(asign)} asignado`, 'La utilidad por la participación de cada socio.'),
    finTarj('', 'caja', 'Se queda en la empresa', finUsd(rep.libre / 100), asign < 10000 ? `${bp(10000 - asign)} sin asignar` : 'Todo está asignado', 'La parte que no es de ningún socio.'),
    finTarj('', 'recibo', 'Pagado a socios', finUsd(pagado), `De la utilidad de ${mes.toLowerCase()}`, 'Recibos de utilidad de este mes.'),
    finTarj(pendiente > 0.004 ? 'is-warn' : 'is-ok', 'deuda', 'Por pagar a socios', finUsd(pendiente), pendiente > 0.004 ? 'Falta pagarles' : 'Nada pendiente', 'Lo que le toca a cada socio menos lo ya pagado.'),
    finTarj('', 'stocks', `Utilidad de ${anio}`, finUsd(utilA), `Enero a ${mes.toLowerCase().split(' ')[0]}`, 'Solo los meses con ganancia.')];
  const filas = rep.filas.map(({s, cents}) => { const pg = finPagadoUtil(s.id, p), pe = Math.max(0, cents / 100 - pg); return `<tr><td><b>${esc(finNombre(s))}</b><small>${[s.datos.documento, s.datos.correo].filter(Boolean).map(esc).join(' · ')}</small></td><td class="n">${bp(s.datos.participacion)}${finBarra(s.datos.participacion, 10000, 'var(--brand)')}</td><td class="n">${finUsd(cents / 100)}</td><td class="n">${finUsd(pg)}</td><td class="n"><b class="${pe > 0.004 ? '' : 'muted'}">${finUsd(pe)}</b></td>
    <td class="n"><span class="fin-acts">${cr && pe > 0.004 ? `<button type="button" class="btn btn-sm btn-cta" data-fin="util-pagar" data-id="${s.id}" data-monto="${pe.toFixed(2)}">Pagar utilidad</button>` : ''}${ed ? finAccBtn('socio-editar', 'Editar', s.id) : ''}</span></td></tr>`; });
  const meses = finMesesHasta(p, 6);
  const repMes = meses.map(m => { const u = finUtilMes(m); return `<tr><th scope="row">${esc(finMesTxt(m))}</th><td class="n"><span class="${u < 0 ? 'txt-bad' : ''}">${finUsd(u)}</span></td>${finReparto(u, socios).filas.map(x => `<td class="n">${x.cents ? finUsd(x.cents / 100) : '<span class="muted">—</span>'}</td>`).join('')}</tr>`; });
  const rc = finRegs('recibo', true).filter(r => r.datos.tipoRecibo === 'utilidad').sort((a, b) => String(b.fecha).localeCompare(a.fecha)).slice(0, 50);
  return `<div class="fin-v">${finHead('Utilidades y socios', `Los socios, su participación y cómo se reparte la utilidad de ${esc(mes.toLowerCase())}. Los meses con pérdida no se reparten.`, cr ? finBtn('socio-nuevo', 'Agregar socio', {cls: 'btn-cta', ic: 'plus'}) : '')}
    ${finCifras('Cifras de ' + mes, tarj)}
    <section class="panel pf-sec">${secH('socios', 'Reparto de ' + esc(mes.toLowerCase()), 'Cada socio recibe su parte al centavo; los centavos que sobran van a los restos más grandes.')}
      ${finTabla([{l: 'Socio'}, {l: 'Participación', n: 1}, {l: 'Le toca', n: 1}, {l: 'Pagado', n: 1}, {l: 'Por pagar', n: 1}, {l: '<span class="sr-only">Acciones</span>', n: 1}], filas, {nombre: 'Reparto ' + mes, pie: [`${int(socios.length)} socios`, bp(asign), finUsd(rep.repartido / 100), finUsd(pagado), finUsd(pendiente), ''], vacio: finVacio('socios', 'Sin socios', 'Agrega a los socios con su participación para repartir la utilidad.', cr ? finBtn('socio-nuevo', 'Agregar socio', {cls: 'btn-sm btn-cta'}) : '')})}</section>
    <div class="fin-2 mt"><section class="panel pf-sec">${secH('stocks', 'Utilidad por mes', 'Los últimos 6 meses.')}${finColumnas(meses.map(mesCorto), [{n: 'Utilidad', c: '#282E49', v: meses.map(finUtilMes)}])}</section>
      <section class="panel pf-sec">${secH('matriz', 'Reparto por mes', 'Lo que le tocó a cada socio.')}${socios.length ? `<div class="tw full"><table class="fin-t matriz" data-nombre="Reparto por mes"><thead><tr><th scope="col">Mes</th><th scope="col" class="n">Utilidad</th>${socios.map(s => `<th scope="col" class="n">${esc(s.datos.nombre)}</th>`).join('')}</tr></thead><tbody>${repMes.join('')}</tbody></table></div>` : '<p class="src">Sin socios todavía.</p>'}</section></div>
    <section class="panel pf-sec mt">${secH('recibo', 'Recibos de utilidad', 'Los últimos 50.')}
      ${finTabla([{l: 'Fecha'}, {l: 'Recibo'}, {l: 'Socio'}, {l: 'Período'}, {l: 'Monto', n: 1}, {l: '<span class="sr-only">Acciones</span>', n: 1}], rc.map(r => `<tr class="${r.anulado ? 'is-off' : ''}"><td>${finFecha(r.fecha)}</td><td><b>${esc(r.numero || '')}</b></td><td>${esc(r.datos.beneficiario)}</td><td>${r.datos.periodo ? esc(finMesTxt(r.datos.periodo)) : '—'}</td><td class="n">${finUsd(r.usd)}</td><td class="n"><span class="fin-acts">${r.anulado ? finSc('Anulado', 'sc-gray') : finAccBtn('recibo-ver', 'Ver', r.id) + (finAcc('finUtilidades', 'eliminar') ? finAccBtn('anular', 'Anular', r.id) : '')}</span></td></tr>`), {nombre: 'Recibos de utilidad', vacio: finVacio('recibo', 'Sin recibos de utilidad', 'Cuando le pagues la utilidad a un socio, aquí queda el recibo.')})}</section></div>`;
}, mounted: r => finMontar(r)};

/* ---------- Comisiones ---------- */
const FIN_MODALIDAD = {comision: 'Por comisión', implementacion: 'Por implementación', mixta: 'Mixta'};
const FIN_TIPOCOM = {venta: 'Venta', implementacion: 'Implementación', bono: 'Bono'};
V.finComisiones = {need: () => finCargar(), render() {
  if (!FIN.d) return finNoCarga('Comisiones');
  const p = PERIODO, mes = finMesTxt(p), per = Number(FIN.f.com.persona) || 0, personas = finRegs('persona'), k = finKpi(p);
  const delMes = finRegs('comision', true).filter(r => finMesDe(r.fecha) === p && (!per || r.ref === per)).sort((a, b) => String(b.fecha).localeCompare(a.fecha));
  const vivas = delMes.filter(r => !r.anulado), sum = l => l.reduce((t, r) => t + (Number(r.usd) || 0), 0);
  const pagMes = finRegs('comision').filter(r => r.datos.pagada && finMesDe(r.datos.fechaPago || r.fecha) === p && (!per || r.ref === per));
  const pend = finRegs('comision').filter(r => !r.datos.pagada && (!per || r.ref === per));
  const cr = finAcc('finComisiones', 'crear'), ed = finAcc('finComisiones', 'editar');
  const tarj = [
    finTarj('', 'team', 'Comisiones del mes', finUsd(sum(vivas)), `${int(vivas.length)} ${vivas.length === 1 ? 'comisión' : 'comisiones'}`, 'Generadas en el mes; cuentan en el costo de atender.'),
    finTarj('', 'recibo', 'Pagadas en el mes', finUsd(sum(pagMes)), `${int(pagMes.length)} pagos`, 'Salieron de la caja en el mes.'),
    finTarj(pend.length ? 'is-warn' : 'is-ok', 'deuda', 'Pendientes por pagar', finUsd(sum(pend)), pend.length ? `${int(pend.length)} pendientes (todos los meses)` : 'Nada pendiente', 'También salen en Cuentas por pagar.'),
    finTarj('', 'pie', 'Comisiones sobre ingresos', k.ingresos ? finPct(sum(vivas) / k.ingresos * 100, 1) : '—', `Ingresos del mes ${finUsd0(k.ingresos)}`, 'Cuánto de cada dólar cobrado va al equipo.'),
    finTarj('', 'trend', 'Ventas con comisión', finUsd(sum(vivas.map(r => ({usd: r.datos.base || 0})))), 'Suma de las bases', 'El monto sobre el que se calculó cada comisión.'),
    finTarj('', 'user', 'Personas del equipo', int(personas.length), `${int(new Set(vivas.map(r => r.ref)).size)} con comisiones este mes`, 'Asesores e implementadores.')];
  const filas = delMes.map(r => `<tr class="${r.anulado ? 'is-off' : ''}"><td>${finFecha(r.fecha)}</td><td>${esc(finNombre(finPor(r.ref)))}</td><td><b>${esc(r.datos.concepto)}</b><small>${[FIN_TIPOCOM[r.datos.tipoCom], r.datos.cliente && esc(r.datos.cliente), r.datos.base ? `${finUsd0(r.datos.base)} × ${finPct(r.datos.pct, 2)}` : ''].filter(Boolean).join(' · ')}</small></td><td class="n">${finUsd(r.usd)}</td>
    <td>${r.anulado ? finSc('Anulada', 'sc-gray') : r.datos.pagada ? `${finSc('Pagada', 'sc-ok')}<small>${finFecha(r.datos.fechaPago)}</small>` : finSc('Pendiente', 'sc-warn')}</td>
    <td class="n"><span class="fin-acts">${r.anulado ? `<small class="muted">${esc(r.anulado.motivo)}</small>` : `${!r.datos.pagada && (ed || finAcc('finDeudas', 'editar')) ? `<button type="button" class="btn btn-sm btn-cta" data-fin="pagar" data-id="${r.id}">Registrar pago</button>` : ''}${r.datos.pagada ? finAccBtn('recibo-ver', 'Recibo', r.id) : ''}${finAccBtn('adjuntos', icon('clip') + (r.adjuntos ? int(r.adjuntos) : ''), r.id)}${ed ? finAccBtn('com-editar', 'Editar', r.id) : ''}`}</span></td></tr>`);
  const liq = personas.map(x => { const g = finRegs('comision').filter(r => r.ref === x.id && finMesDe(r.fecha) === p), pg = finRegs('comision').filter(r => r.ref === x.id && r.datos.pagada && finMesDe(r.datos.fechaPago || r.fecha) === p), pe = finRegs('comision').filter(r => r.ref === x.id && !r.datos.pagada);
    return `<tr><td><b>${esc(finNombre(x))}</b><small>${esc([x.datos.rol, FIN_MODALIDAD[x.datos.modalidad]].filter(Boolean).join(' · '))}</small></td><td class="n">${x.datos.pctRec ? finPct(x.datos.pctRec, 2) : '—'}</td><td class="n">${x.datos.pctUni ? finPct(x.datos.pctUni, 2) : '—'}</td><td class="n">${x.datos.tarifa ? finUsd0(x.datos.tarifa) : '—'}</td><td class="n">${finUsd(sum(g))}</td><td class="n">${finUsd(sum(pg))}</td><td class="n"><b class="${pe.length ? '' : 'muted'}">${finUsd(sum(pe))}</b></td>
      <td class="n"><span class="fin-acts">${cr ? finAccBtn('com-nueva', 'Comisión', x.id) : ''}${ed ? finAccBtn('persona-editar', 'Editar', x.id) : ''}</span></td></tr>`; });
  const meses = finMesesHasta(p, 6);
  return `<div class="fin-v">${finHead('Comisiones', `Lo que se le paga al equipo por venta, implementación o bonos en ${esc(mes.toLowerCase())}. Sale de la caja cuando se paga.`, `${cr ? finBtn('com-nueva', 'Registrar comisión', {cls: 'btn-cta', ic: 'plus'}) + finBtn('persona-nueva', 'Agregar persona') : ''}`)}
    ${finCifras('Cifras de ' + mes, tarj)}
    <section class="panel pf-sec" data-filtros-propios>${secH('team', 'Comisiones de ' + esc(mes.toLowerCase()), 'Cada comisión con su base, su porcentaje y si ya se pagó.')}
      <div class="tools fin-tools"><label class="fld">Persona${finSel('persona', [['', 'Todo el equipo'], ...personas.map(x => [x.id, finNombre(x)])], per || '', 'data-fin-f="com.persona"')}</label></div>
      ${finTabla([{l: 'Fecha'}, {l: 'Persona'}, {l: 'Concepto'}, {l: 'Monto', n: 1}, {l: 'Estado'}, {l: '<span class="sr-only">Acciones</span>', n: 1}], filas, {nombre: 'Comisiones ' + mes, pie: ['', `${int(vivas.length)} comisiones`, '', finUsd(sum(vivas)), '', ''], vacio: finVacio('team', `Sin comisiones en ${mes.toLowerCase()}`, personas.length ? 'Registra cada comisión con «Registrar comisión».' : 'Primero agrega a las personas del equipo con «Agregar persona».', cr ? finBtn(personas.length ? 'com-nueva' : 'persona-nueva', personas.length ? 'Registrar comisión' : 'Agregar persona', {cls: 'btn-sm btn-cta'}) : '')})}</section>
    <section class="panel pf-sec mt">${secH('user', 'Liquidación por persona', 'Lo generado y lo pagado en el mes, y lo que se le debe de todos los meses.')}
      ${finTabla([{l: 'Persona'}, {l: '% recurrente', n: 1}, {l: '% único', n: 1}, {l: 'Tarifa', n: 1}, {l: 'Generado', n: 1}, {l: 'Pagado', n: 1}, {l: 'Se le debe', n: 1}, {l: '<span class="sr-only">Acciones</span>', n: 1}], liq, {nombre: 'Liquidación ' + mes, vacio: finVacio('user', 'Sin personas', 'Agrega a los asesores e implementadores que cobran comisión.')})}</section>
    <section class="panel pf-sec mt">${secH('stocks', 'Comisiones por mes', 'Generadas y pagadas, los últimos 6 meses.')}${finColumnas(meses.map(mesCorto), [{n: 'Generadas', c: '#AD103C', v: meses.map(m => sum(finRegs('comision').filter(r => finMesDe(r.fecha) === m && (!per || r.ref === per))))}, {n: 'Pagadas', c: '#282E49', v: meses.map(m => sum(finRegs('comision').filter(r => r.datos.pagada && finMesDe(r.datos.fechaPago || r.fecha) === m && (!per || r.ref === per))))}])}</section></div>`;
}, mounted: r => finMontar(r)};

/* ---------- Pausas de clientes ---------- */
function finPausaMes(r, ym) {
  const ini = ym + '-01', fin = finFinMes(ym), h = finHoy(), hasta = r.datos.hasta || (h < fin ? h : fin);
  const a = r.datos.desde > ini ? r.datos.desde : ini, b = hasta < fin ? hasta : fin;
  const dias = b >= a ? finDias(a, b) + 1 : 0, dm = Number(fin.slice(8));
  return {dias, perdido: (Number(r.datos.montoMensual) || 0) * dias / dm};
}
V.finPausas = {need: () => finCargar(), render() {
  if (!FIN.d) return finNoCarga('Pausas de clientes');
  const p = PERIODO, mes = finMesTxt(p), h = finHoy(), todas = finRegs('pausa');
  const activa = r => r.datos.desde <= h && (!r.datos.hasta || r.datos.hasta > h);
  const act = todas.filter(activa), delMes = todas.filter(r => finPausaMes(r, p).dias > 0 || (activa(r) && finMesDe(h) === p));
  const lista = [...new Set([...act, ...delMes])].sort((a, b) => Number(activa(b)) - Number(activa(a)) || String(b.datos.desde).localeCompare(a.datos.desde));
  const dias = delMes.reduce((t, r) => t + finPausaMes(r, p).dias, 0), perdido = delMes.reduce((t, r) => t + finPausaMes(r, p).perdido, 0);
  const cr = finAcc('finPausas', 'crear'), ed = finAcc('finPausas', 'editar');
  const tarj = [
    finTarj(act.length ? 'is-warn' : 'is-ok', 'pausa', 'Clientes en pausa hoy', int(act.length), act.length ? 'Sin recibir el servicio' : 'Ninguno en pausa', 'Pausas que empezaron y no han terminado.'),
    finTarj('', 'coins', 'Ingreso fijo detenido', finUsd(act.reduce((t, r) => t + (Number(r.datos.montoMensual) || 0), 0)), 'Al mes, mientras sigan en pausa', 'La mensualidad que no se está cobrando.'),
    finTarj('', 'receipt', `Ingreso perdido en ${mes.toLowerCase()}`, finUsd(perdido), 'Proporcional a los días', 'Mensualidad × días en pausa ÷ días del mes.'),
    finTarj('', 'agenda', 'Días sin servicio', int(dias), `En ${mes.toLowerCase()}`, 'Suma de los días en pausa de todos los clientes.'),
    finTarj('', 'user', 'Clientes con pausa en el mes', int(delMes.length), `${int(delMes.filter(r => r.datos.desde.startsWith(p)).length)} empezaron este mes`, 'Cualquier pausa que tocó el mes.'),
    finTarj('', 'pie', 'Motivo más frecuente', (() => { const c = {}; delMes.forEach(r => { c[r.datos.motivo] = (c[r.datos.motivo] || 0) + 1; }); const m = Object.entries(c).sort((a, b) => b[1] - a[1])[0]; return m ? esc(FIN_PAUSA[m[0]] || m[0]) : '—'; })(), 'En el mes', 'Para saber por qué se detienen los clientes.')];
  const filas = lista.map(r => { const pm = finPausaMes(r, p), on = activa(r); return `<tr><td><b>${esc(r.datos.cliente)}</b>${r.datos.nota ? `<small>${esc(r.datos.nota)}</small>` : ''}</td><td>${esc(FIN_PAUSA[r.datos.motivo] || '')}</td><td>${finFecha(r.datos.desde)}</td><td>${r.datos.hasta ? finFecha(r.datos.hasta) : '<span class="muted">Sin fecha</span>'}</td><td class="n">${int(on ? finDias(r.datos.desde, h) + 1 : finDias(r.datos.desde, r.datos.hasta || h) + 1)}</td><td class="n">${finUsd(r.datos.montoMensual)}</td><td class="n">${finUsd(pm.perdido)}</td>
    <td>${on ? finSc('En pausa', 'sc-warn') : r.datos.desde > h ? finSc('Programada', 'sc-info') : finSc('Terminada', 'sc-ok')}</td><td class="n"><span class="fin-acts">${on && ed ? `<button type="button" class="btn btn-sm btn-cta" data-fin="pausa-reanudar" data-id="${r.id}">Reanudar hoy</button>` : ''}${ed ? finAccBtn('pausa-editar', 'Editar', r.id) : ''}</span></td></tr>`; });
  return `<div class="fin-v">${finHead('Pausas de clientes', `Clientes que dejaron de recibir el servicio por un tiempo, los días sin servicio y el ingreso fijo que se detuvo en ${esc(mes.toLowerCase())}.`, cr ? finBtn('pausa-nueva', 'Registrar pausa', {cls: 'btn-cta', ic: 'plus'}) : '')}
    ${finCifras('Cifras de ' + mes, tarj)}
    <section class="panel pf-sec">${secH('pausa', 'Pausas', 'Primero las que siguen en pausa; después las que tocaron el mes.')}
      ${finTabla([{l: 'Cliente'}, {l: 'Motivo'}, {l: 'Desde'}, {l: 'Hasta'}, {l: 'Días', n: 1}, {l: 'Mensualidad', n: 1}, {l: 'Perdido en el mes', n: 1}, {l: 'Estado'}, {l: '<span class="sr-only">Acciones</span>', n: 1}], filas, {nombre: 'Pausas ' + mes, pie: [`${int(lista.length)} pausas`, '', '', '', int(dias), '', finUsd(perdido), '', ''], vacio: finVacio('pausa', `Sin pausas en ${mes.toLowerCase()}`, 'Cuando un cliente deje de recibir el servicio por un tiempo, regístralo aquí.', cr ? finBtn('pausa-nueva', 'Registrar pausa', {cls: 'btn-sm btn-cta'}) : '')})}</section></div>`;
}, mounted: r => finMontar(r)};

/* ---------- Plan de acción (15, 30, 60 y 90 días) ---------- */
V.finPlan = {need: () => finCargar(), render() {
  if (!FIN.d) return finNoCarga('Plan de acción');
  const h = finHoy(), todas = finRegs('accion'), hechas = todas.filter(r => r.datos.estado === 'hecha'), venc = todas.filter(r => r.datos.estado !== 'hecha' && r.datos.vence < h);
  const cr = finAcc('finPlan', 'crear'), ed = finAcc('finPlan', 'editar');
  const tarj = [
    finTarj('', 'plan', 'Tareas del plan', int(todas.length), `${int(todas.filter(r => r.datos.estado === 'en_curso').length)} en curso`, 'Todo lo que está en los cuatro plazos.'),
    finTarj(todas.length && hechas.length / todas.length >= 0.5 ? 'is-ok' : '', 'check', 'Avance', todas.length ? finPct(hechas.length / todas.length * 100, 0) : '—', `${int(hechas.length)} ${hechas.length === 1 ? 'hecha' : 'hechas'}`, 'Tareas hechas sobre el total.'),
    finTarj(venc.length ? 'is-bad' : 'is-ok', 'warn', 'Vencidas', int(venc.length), venc.length ? 'Pasó su fecha límite' : 'Ninguna vencida', 'Tareas sin terminar cuya fecha límite ya pasó.')];
  const panel = ([hz, [t, c]]) => {
    const l = todas.filter(r => r.datos.horizonte === hz).sort((a, b) => (a.datos.estado === 'hecha') - (b.datos.estado === 'hecha') || String(a.datos.vence).localeCompare(b.datos.vence));
    const hc = l.filter(r => r.datos.estado === 'hecha').length;
    return `<section class="panel pf-sec fin-plan-p" style="--fin-hz:${c}"><header class="fin-plan-h"><h3>${esc(t)}</h3><span class="src">${int(hc)} de ${int(l.length)} hechas</span>${cr ? finBtn('accion-nueva', 'Agregar', {cls: 'btn-sm', ic: 'plus', extra: `data-h="${hz}"`}) : ''}</header>
      ${l.length ? `<ul class="fin-plan-l">${l.map(r => { const v = r.datos.estado !== 'hecha' && r.datos.vence < h; return `<li class="${r.datos.estado === 'hecha' ? 'is-hecha' : ''}">
        <input type="checkbox" data-fin-hecha="${r.id}" ${r.datos.estado === 'hecha' ? 'checked' : ''} ${ed ? '' : 'disabled'} aria-label="Marcar «${esc(r.datos.titulo)}» como hecha">
        <div><b>${esc(r.datos.titulo)}</b><small>${[r.datos.responsable && esc(r.datos.responsable), `<span class="${v ? 'txt-bad' : ''}">${v ? 'Venció' : 'Vence'} ${finFecha(r.datos.vence)}</span>`].filter(Boolean).join(' · ')}</small>${r.datos.nota ? `<small>${esc(r.datos.nota)}</small>` : ''}</div>
        ${ed ? finSel('estado', Object.entries(FIN_ACC_EST).map(([k, [n]]) => [k, n]), r.datos.estado, `data-fin-estado="${r.id}" aria-label="Estado de «${esc(r.datos.titulo)}»"`) + finAccBtn('accion-editar', 'Editar', r.id) : finSc(FIN_ACC_EST[r.datos.estado][0], FIN_ACC_EST[r.datos.estado][1])}</li>`; }).join('')}</ul>` : '<p class="src">Sin tareas en este plazo.</p>'}</section>`;
  };
  return `<div class="fin-v">${finHead('Plan de acción', 'Lo que se va a mover en los próximos 15, 30, 60 y 90 días, con responsable y fecha límite.', cr ? finBtn('accion-nueva', 'Nueva tarea', {cls: 'btn-cta', ic: 'plus', extra: 'data-h="D15"'}) : '')}
    ${finCifras('Cifras de hoy', tarj)}
    <div class="fin-plan">${Object.entries(FIN_HORIZ).map(panel).join('')}</div></div>`;
}, mounted: r => finMontar(r)};

/* ---------- acciones de todas las pantallas (un solo escucha en #app) ---------- */
async function finGuardarAccion(r, cambios, el) {
  if (el) el.disabled = true;
  try { await finApi('/' + r.id, 'PUT', {datos: {...r.datos, ...cambios}}); await finRecargar(); }
  catch (x) { toast(x.message); if (el) el.disabled = false; repaint(); }
}
function finMontar(root) {
  if (root.__fin) return; root.__fin = true;
  root.addEventListener('click', e => {
    const b = e.target.closest('[data-fin], [data-fin-mx-previsto]'); if (!b || !FIN_MODS.includes(R?.view)) return;
    if (b.hasAttribute('data-fin-mx-previsto')) { FIN.f.mx.modo = 'previsto'; FIN.f.mx.anio = Number(PERIODO.slice(0, 4)); return; }
    const act = b.dataset.fin, id = Number(b.dataset.id) || 0, r = id ? finPor(id) : null;
    switch (act) {
      case 'recargar': FIN.err = ''; finRecargar(); break;
      case 'egreso-nuevo': finEgreso(null, b.dataset.clase || 'gasto'); break;
      case 'egreso-editar': if (r) finEgreso(r, r.datos.clase); break;
      case 'pagar': if (r) finPagar(r); break;
      case 'adjuntos': if (r) finAdjuntos(r); break;
      case 'recibo-ver': if (r) finReciboVer(r); break;
      case 'anular': if (r) finAnular(r); break;
      case 'entrada-nueva': finEntrada(null); break;
      case 'entrada-editar': if (r) finEntrada(r); break;
      case 'caja-config': finCajaConfig(); break;
      case 'concepto': finConceptoForm(b.dataset.clase || 'gasto'); break;
      case 'inv-nuevo': finInversionistaForm(null); break;
      case 'inv-editar': if (r) finInversionistaForm(r); break;
      case 'inv-estado': if (r) finEstadoCuenta(r); break;
      case 'aporte': finAporteForm(id); break;
      case 'inv-pagar': finReciboForm('inversionista', id, finInversionista(id).deuda); break;
      case 'socio-nuevo': finSocioForm(null); break;
      case 'socio-editar': if (r) finSocioForm(r); break;
      case 'util-pagar': finReciboForm('utilidad', id, Number(b.dataset.monto) || 0, PERIODO); break;
      case 'persona-nueva': finPersonaForm(null); break;
      case 'persona-editar': if (r) finPersonaForm(r); break;
      case 'com-nueva': if (!finRegs('persona').length) { toast('Primero agrega a la persona del equipo.'); finPersonaForm(null); break; } finComisionForm(null, id || Number(FIN.f.com.persona) || 0); break;
      case 'com-editar': if (r) finComisionForm(r); break;
      case 'pausa-nueva': finPausaForm(null); break;
      case 'pausa-editar': if (r) finPausaForm(r); break;
      case 'pausa-reanudar': if (r) finGuardarAccion(r, {hasta: finHoy()}, b).then(() => toast(`${r.datos.cliente} vuelve a recibir el servicio desde hoy.`)); break;
      case 'accion-nueva': finAccionForm(null, b.dataset.h || 'D30'); break;
      case 'accion-editar': if (r) finAccionForm(r); break;
      case 'mx-modo': FIN.f.mx.modo = b.dataset.modo; repaint(); break;
      case 'mx-descartar': FIN.mxEdit = {}; repaint(); break;
      case 'mx-guardar': {
        const celdas = {}; for (const [k, v] of Object.entries(FIN.mxEdit)) { const n = finNum(v); if (n != null && (isNaN(n) || n < 0)) { toast('Revisa los montos: solo números positivos, con coma para los decimales.'); return; } const y = k.split('|')[1].slice(0, 4); (celdas[y] ||= {})[k] = n == null ? '' : n; } // por año: antes, cambiar de año bloqueaba el guardado
        b.disabled = true; b.setAttribute('aria-busy', 'true');
        Object.entries(celdas).reduce((p, [y, c]) => p.then(() => finApi('/presupuesto', 'PUT', {anio: Number(y), celdas: c})), Promise.resolve()).then(() => { FIN.mxEdit = {}; toast('Presupuesto guardado.'); return finRecargar(); }).catch(x => { toast(x.message); b.disabled = false; b.removeAttribute('aria-busy'); });
        break;
      }
    }
  });
  root.addEventListener('change', e => {
    if (!FIN_MODS.includes(R?.view)) return;
    const t = e.target;
    if (t.matches('[data-fin-f]')) { const [a, k] = t.dataset.finF.split('.'); FIN.f[a][k] = a === 'mx' && k === 'anio' ? Number(t.value) : t.value; repaint(); return; }
    if (t.matches('[data-fin-hecha]')) { const r = finPor(Number(t.dataset.finHecha)); if (r) finGuardarAccion(r, {estado: t.checked ? 'hecha' : 'pendiente'}, t); return; }
    if (t.matches('[data-fin-estado]')) { const r = finPor(Number(t.dataset.finEstado)); if (r) finGuardarAccion(r, {estado: t.value}, t); }
  });
  root.addEventListener('input', e => {
    if (!FIN_MODS.includes(R?.view)) return;
    const t = e.target;
    if (t.matches('.fin-mx-in')) {
      const k = t.dataset.k, orig = finMontoTxt(finPrev(...k.split('|')) ?? '');
      if (t.value.trim() === orig) delete FIN.mxEdit[k]; else FIN.mxEdit[k] = t.value.trim();
      const n = finNum(t.value); t.classList.toggle('is-err', n != null && (isNaN(n) || n < 0)); t.classList.toggle('is-mod', k in FIN.mxEdit);
      const pend = Object.keys(FIN.mxEdit).length, txt = root.querySelector('[data-fin-mx-pend]');
      if (txt) txt.textContent = pend ? `${int(pend)} ${pend === 1 ? 'cambio' : 'cambios'} sin guardar` : 'Escribe el monto previsto de cada mes.';
      root.querySelectorAll('[data-fin="mx-guardar"], [data-fin="mx-descartar"]').forEach(x => { x.disabled = !pend; });
      return;
    }
    if (t.matches('[data-fin-q]')) {
      clearTimeout(FIN.qT); const key = t.dataset.finQ, val = t.value;
      FIN.qT = setTimeout(() => { const [a, k] = key.split('.'); FIN.f[a][k] = val; repaint(); const n = document.querySelector(`[data-fin-q="${key}"]`); if (n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); } }, 250);
    }
  });
}
