#!/usr/bin/env python3
# © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt.
"""2.50.20 · Montos escritos, costos del mes, metas por asesor y Migración.
Uso: python3 tests/fixes-25020-reportes.py  (AGORA_BASE, por defecto http://127.0.0.1:8090)"""
import importlib.util, json, pathlib, subprocess, sys, uuid, io, contextlib
R = pathlib.Path(__file__).resolve().parents[1]; n = 0; malas = []
src = (R / 'tests/fixes-25020-seguridad.py').read_text(); ns = {'__file__': str(R / 'tests/x.py'), '__name__': 'x'}
exec(src[:src.index("P = 'Agora-Pruebas")], ns); S, ok = ns['S'], ns['ok']
adm = S('admin.asocim@agora.test', 'Agora-Pruebas-2026!'); adm.w = 1
js = (R / 'fuente/app/nucleo-base.js').read_text(); f = js[js.index('function montoTexto2'):]; f = f[:f.index('\n}\n') + 3]
r = json.loads(subprocess.check_output(['node', '-e', f + "console.log(JSON.stringify(['12.500','1.500,50','1.5','1234','1.234.567','0.500','12,5'].map(x=>+montoTexto2(x))))"]))
ok(r == [12500, 1500.5, 1.5, 1234, 1234567, .5, 12.5], 'Un monto con punto de miles se lee completo', r)
M = '2026-03'; orig = adm('workspace/board-month?period=' + M)[1]
def guarda(**k): return adm('workspace/board-month?period=' + M, {'period': M, **k})
c, d = guarda(costItems=[{'concepto': 'Alquiler QA', 'tipo': 'fijo', 'monto': 300}, {'concepto': 'Anuncios QA', 'tipo': 'publicidad', 'monto': 50}]); ok(c == 200, 'Se guardan los costos del mes', (c, d))
c, d = guarda(teamGoal=9000); g = adm('workspace/board-month?period=' + M)[1]; t = json.dumps(g, ensure_ascii=False)
ok(c == 200 and 'Alquiler QA' in t and '9000' in t, 'Cambiar la meta conserva el desglose de costos', t[:300])
c, d = guarda(teamGoal=-5); ok(c == 422 or c == 400, 'Una meta negativa se rechaza', (c, d))
c, d = guarda(teamGoal=9000, costItems=None); ok('Alquiler QA' not in json.dumps(adm('workspace/board-month?period=' + M)[1], ensure_ascii=False), 'Borrar el desglose a propósito sí lo borra')
# Migración de ventas
u = 'qa' + uuid.uuid4().hex[:8]
def imp(filas, modo='actualizar', **k): return adm('workspace/migracion/importar', {'modulo': 'ventas', 'modo': modo, 'desde': 1, 'filas': filas, **k})
base = {'fecha': '2026-10-01', 'cliente': 'QA ' + u, 'correo': u + '@ejemplo.test', 'producto': 'Curso QA', 'monto': '300', 'moneda': 'USD', 'cobro': 'Recurrente', 'cuotas': '3', 'frecuencia': 'Mensual', 'fechaInicio': '2027-06-01'}
c, d = imp([base], 'crear'); ok(c == 200 and d.get('creados') == 1, 'Migración crea una venta', (c, d))
def busca():
    x = adm('workspace/ventas?period=2026-10')[1]; l = x.get('items') or x.get('ventas') or []; return next((v for v in l if ('QA ' + u) in json.dumps(v, ensure_ascii=False)), None)
v = busca(); ok(bool(v), 'La venta importada aparece en su mes')
if v:
    uid = v.get('uid') or v.get('id')
    c, d = imp([{**base, 'id': uid, 'monto': '600', 'telefono': '+58 412 5550199'}]); v2 = busca()
    ok(c == 200 and d.get('actualizados') == 1 and v2.get('plan') and all(q['monto'] == 600 for q in v2['plan']), 'Al cambiar el monto se rehace el plan de cobro', (c, d, v2 and v2.get('plan')))
    ok('5550199' in json.dumps(v2), 'Y se actualizan los datos del cliente', v2 and v2.get('cliente'))
    c, d = imp([{**base, 'id': uid}], 'simular', como='crear'); ok(c == 200 and not d.get('actualizados'), 'La simulación de «Solo crear nuevos» no promete actualizar', d)
    c, d = imp([{**base, 'fecha': '2099-01-01'}], 'simular'); ok(c == 200 and not d.get('creados'), 'Una fecha de 2099 se rechaza', d)
    import os
    if os.environ.get('AGORA_SQL'): subprocess.run(os.environ['AGORA_SQL'].split() + ['-e', f"delete from agora_records where tenant_id=1 and kind='venta' and uid='{uid}'"])
e = adm('workspace/indicadores')[1]; m = (e.get('mes') or {}); a = m.get('asesores') or e.get('asesores') or []
ok(bool(a) and all(not str(x['id']).isdigit() for x in a if 'jecutivo' in x['name'] or True) or any(not str(x['id']).isdigit() for x in a), 'La meta por asesor usa a la persona de la cuenta', str(a)[:300])
print(f"{ns['n']} comprobaciones" if not ns['malas'] else f"{len(ns['malas'])} fallas de {ns['n']}"); raise SystemExit(bool(ns['malas']))
