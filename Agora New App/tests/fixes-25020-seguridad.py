#!/usr/bin/env python3
# © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt.
"""2.50.20 · Quién puede tocar a quién en Usuarios, «ver» en los widgets, auditoría legible y versión de la entrada.
Uso: python3 tests/fixes-25020-seguridad.py  (AGORA_BASE, por defecto http://127.0.0.1:8090)"""
import json, os, re, urllib.request, urllib.error, http.cookiejar, pathlib, uuid
B = os.environ.get('AGORA_BASE', 'http://127.0.0.1:8090'); RAIZ = pathlib.Path(__file__).resolve().parents[1]; n = 0; malas = []
def ok(c, t, extra=''):
    global n; n += 1
    print(('ok    ' if c else 'FALLA ') + t, '' if c else extra)
    if not c: malas.append(t)
class S:
    def __init__(s, correo, clave):
        s.o = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar())); s.t = s.w = ''
        s.t = s('session/csrf')[1].get('csrf', ''); c, d = s('login', {'correo': correo, 'clave': clave}); assert c == 200, (correo, c, d)
        s.t = d.get('csrf') or s.t; s.yo = d.get('user') or d.get('usuario') or {}
    def __call__(s, r, b=None, m=None):
        h = {'Content-Type': 'application/json', 'X-CSRF-Token': s.t, 'Origin': B}
        if s.w: h['X-Workspace-ID'] = str(s.w)
        q = urllib.request.Request(B + '/api/' + r, None if b is None else json.dumps(b).encode(), h, method=m or ('GET' if b is None else 'POST'))
        try: x = s.o.open(q, timeout=60); return x.status, json.loads(x.read() or b'{}')
        except urllib.error.HTTPError as e: return e.code, json.loads(e.read() or b'{}')
P = 'Agora-Pruebas-2026!'
idx = (RAIZ / 'public_html/index.html').read_text(); v = json.loads((RAIZ / 'public_html/version.json').read_text())['version']
ok(re.search(r"var V='([^']+)'", idx).group(1) == v, 'La versión de la entrada es la de version.json')
due = S('duena@example.test', 'Clave-Local-2026!'); due.w = 1
adm = S('admin.asocim@agora.test', P); adm.w = 1
us = due('workspace/usuarios')[1]; us = us.get('usuarios') or us.get('items') or []
def u(pref): return next(x for x in us if x['correo'].startswith(pref))
uadm, usup, ueje, ucon = u('admin.asocim'), u('supervisor.asocim'), u('ejecutivo1.asocim'), u('consulta.asocim')
antes = usup.get('efectivos') or {}
def permisos(quien, mods): return due('workspace/usuarios/permisos', {'id': quien['id'], 'modulos': mods})
import copy
base = copy.deepcopy(antes); con = copy.deepcopy(antes); con['usuarios'] = {a: True for a in ('ver', 'crear', 'editar', 'eliminar')}
c, d = permisos(usup, con); ok(c == 200, 'La dueña puede dar «Usuarios» a una supervisora', (c, d))
try:
    sup = S('supervisor.asocim@agora.test', P); sup.w = 1
    correo = f'qa.{uuid.uuid4().hex[:8]}@agora.test'
    c, d = sup('workspace/usuarios/invitar', {'nombre': 'QA Toma', 'correo': correo, 'rol': 'ADMIN', 'enCuenta': False}); ok(c == 403, 'Supervisión no invita a Administración', (c, d))
    c, d = sup('workspace/usuarios/clave-temporal', {'id': uadm['id']}); ok(c == 403, 'Supervisión no genera la clave de Administración', (c, d.get('mensaje') or d.get('error')))
    c, d = sup('workspace/usuarios/invitacion', {'id': uadm['id']}); ok(c == 403, 'Supervisión no manda enlace de clave a Administración', (c, d))
    c, d = sup('workspace/usuarios/rol', {'id': uadm['id'], 'rol': 'CONSULTA'}); ok(c == 403, 'Supervisión no le baja el rol a Administración', (c, d))
    c, d = sup('workspace/usuarios/permisos', {'id': uadm['id'], 'modulos': {}}); ok(c == 403, 'Supervisión no toca los permisos de Administración', (c, d))
    x = copy.deepcopy(ueje.get('efectivos') or {}); x.setdefault('productos', {})['eliminar'] = True; x['productos']['ver'] = True
    c, d = sup('workspace/usuarios/permisos', {'id': ueje['id'], 'modulos': x}); ok(c == 403, 'Supervisión no da un permiso que no tiene', (c, d))
finally:
    c, d = permisos(usup, base); ok(c == 200, 'Permisos de la supervisora restaurados', (c, d))
# Mismo rol: se administra, pero no su acceso
# Administración frente a Administración
c, d = due('workspace/usuarios', {'nombre': 'QA Segunda', 'correo': f'qa.{uuid.uuid4().hex[:8]}@agora.test', 'rol': 'ADMIN', 'clave': 'Temporal-QA-2026!', 'activo': True})
otra = (d.get('usuario') or d.get('user') or d).get('id'); ok(c == 200 and otra, 'Alta de otra persona de Administración', (c, d))
if otra:
    c, d = adm('workspace/usuarios/clave-temporal', {'id': otra}); ok(c == 403, 'Administración no cambia la clave de otra Administración', (c, d))
    ds = due('workspace/usuarios/borrar/desafio', {'id': otra})[1]; dd = ds.get('desafio', ds)
    a, op, b2 = re.search(r'(\d+)\s*([+\-−×x*])\s*(\d+)', json.dumps(dd, ensure_ascii=False)).groups(); r = {'+': int(a) + int(b2), '-': int(a) - int(b2), '−': int(a) - int(b2)}.get(op, int(a) * int(b2))
    c, d = due('workspace/usuarios', {'id': otra, 'token': dd.get('token'), 'respuesta': r, 'desafio': dd.get('token')}, 'DELETE'); print('     limpieza', c)
# Widgets respetan «ver»
x = copy.deepcopy(antes)
for k in ('ventas', 'facturacion'): x[k] = {**x.get(k, {}), 'ver': False}
permisos(usup, x)
try:
    sup = S('supervisor.asocim@agora.test', P); sup.w = 1
    c, d = sup('workspace/consultas/catalogo'); ids = [o['id'] for o in d.get('objetos', [])]; ok(c == 200 and 'ventas' not in ids and 'cobros' not in ids and 'contactos' in ids, 'El catálogo de widgets quita lo que no se puede ver', (c, ids))
    q = {'objeto': 'ventas', 'op': 'contar', 'fecha': 'fecha', 'rango': 'mes'}
    c, d = sup('workspace/consultas', {'pedidos': [{'id': 'a', 'consulta': q}]}); ok('No tienes permiso' in json.dumps(d, ensure_ascii=False), 'Una consulta de Ventas sin permiso no da cifras', (c, d))
finally: permisos(usup, base)
# Auditoría legible
c, d = adm('workspace/auditoria?period=' + __import__('datetime').date.today().strftime('%Y-%m')); it = d.get('items', [])
ok(c == 200 and it and all(e['accionTexto'] and not re.search(r'[a-z]\.[a-z]', e['accionTexto']) for e in it), 'Auditoría dice las acciones en palabras', it[:1])
ok(d['resumen']['todos'] >= len(it) and d['resumen']['total'] >= len(it), 'Los totales son de todo el mes')
c, d2 = adm('workspace/auditoria?modulo=usuarios'); ok(c == 200 and d2['items'] and {e['modulo'] for e in d2['items']} == {'usuarios'}, 'El filtro por módulo lo aplica el servidor', d2.get('resumen'))
if d.get('nextCursor'):
    c, d3 = adm('workspace/auditoria?period=' + __import__('datetime').date.today().strftime('%Y-%m') + '&cursor=' + d['nextCursor']); ok(not {e['id'] for e in d3['items']} & {e['id'] for e in it}, '«Cargar más» trae otros movimientos')
c, r = adm('registro'); ok(c == 200 and all(e['modulo'] == 'contratos' for e in r['eventos']) and all('objetoId' in e for e in r['eventos']), 'Registro trae los contratos con su cliente', r.get('resumen'))
ok(not re.search(r'High ?Level|LeadConnector|GHL', json.dumps([d, d2, r], ensure_ascii=False)), 'Sin nombres del proveedor')
c, a = due('agency/activity'); ok(c == 200 and a['items'] and all(e['modulo'] and e['accionTexto'] for e in a['items']), 'Actividad de la agencia legible')
quedan = [str(p.name) for d in ('servidor/motor/src', 'servidor/app/src') for p in (RAIZ / d).rglob('*.php') if 'respetar la cuota' in p.read_text(errors='ignore')]
ok(not quedan, 'Ningún mensaje dice que existe una cuota de la cuenta', quedan)
# Las tarjetas elegidas valen para quien no es dueño (la marca de Agencia también la tiene puesta)
ok('if (esSuperAdmin() && AGENCY_CONTEXT) { TARJ[vista]' in (RAIZ / 'fuente/app/tablero.js').read_text(), 'Las tarjetas elegidas se leen para todo el equipo')
print(f'{n} comprobaciones' if not malas else f'{len(malas)} fallas de {n}'); raise SystemExit(bool(malas))
