#!/usr/bin/env python3
# © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt.
"""Agora New App 2.50.0 · Finanzas y operaciones (traído de la versión 2.52.7 del colega).
Con MySQL: las 11 pantallas en escritorio y teléfono, un gasto por pagar registrado desde la pantalla, su pago, que pase a
Caja, la anulación con motivo, adjuntos (tipo real y tope de 6 MB), HTML inyectado y permisos por rol (Ventas no ve el dinero,
pero sí Pausas y Plan de acción). Deja la subcuenta sin los registros de la prueba. Uso: python3 tests/finanzas.py"""
import base64, os, re, subprocess
from playwright.sync_api import sync_playwright

B = os.environ.get('TEST_BASE_URL', 'http://127.0.0.1:8090')
CLAVE = 'Agora-Pruebas-2026!'
RUTAS = ['/gastos', '/inversion', '/caja', '/cuentas-por-pagar', '/matriz', '/rentabilidad', '/inversionistas', '/utilidades',
         '/comisiones', '/pausas', '/plan-de-accion']
MARCA = 'Prueba fin 2500'
n = 0


def ok(c, m):
    global n
    n += 1
    if not c:
        raise SystemExit('FALLA: ' + m)
    print('PASS', m)


def db(sql):
    return subprocess.run(['mysql', '--socket=/tmp/mdb/run/mysql.sock', 'agora_erp', '-N', '-e', sql], capture_output=True, text=True).stdout.strip()


def entrar(br, correo, w=1280, h=800):
    c = br.new_context(viewport={'width': w, 'height': h}, service_workers='block')
    csrf = c.request.get(B + '/api/session/csrf').json()['csrf']
    r = c.request.post(B + '/api/login', headers={'X-CSRF-Token': csrf}, data={'correo': correo, 'clave': CLAVE})
    assert r.ok, r.text()
    c.add_init_script("localStorage.setItem('agora.tutorial.auto','1')")
    c.csrf = c.request.get(B + '/api/session/csrf').json()['csrf']
    return c


def api(c, ruta, metodo='GET', cuerpo=None):
    r = c.request.fetch(B + '/api/' + ruta, method=metodo, headers={'X-CSRF-Token': c.csrf, 'X-Workspace-ID': '1'}, data=cuerpo)
    try:
        return r.status, r.json()
    except Exception:
        return r.status, {}


def limpiar():
    for arch in db(f"select concat(a.tenant_id,'/',a.archivo) from agora_fin_adjuntos a join agora_fin f on f.id=a.registro_id where f.datos like '%{MARCA}%'").split():
        try:
            os.remove(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'servidor', 'storage', 'finanzas', arch))
        except OSError:
            pass
    db(f"delete a from agora_fin_adjuntos a join agora_fin f on f.id=a.registro_id where f.datos like '%{MARCA}%'; "
       f"delete from agora_fin where datos like '%{MARCA}%' or datos like '%<img src=x%'; delete from agora_rate_limits")


limpiar()
with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH', '/opt/pw-browsers/chromium'), args=['--no-sandbox'])
    try:
        # ---------- las 11 pantallas ----------
        for w, h in ((1280, 800), (390, 844)):
            c = entrar(br, 'admin.asocim@agora.test', w, h)
            p = c.new_page()
            errs, malas = [], []
            p.on('pageerror', lambda e: errs.append(str(e)[:160]))
            p.on('response', lambda r: malas.append(f'{r.status} {r.url[-50:]}') if '/api/' in r.url and r.status >= 400 else None)
            for ruta in RUTAS:
                p.goto(B + ruta)
                p.wait_for_selector('main#app h1', timeout=20000)
                p.wait_for_timeout(600)
                t = p.inner_text('main#app')
                ok(not re.search(r'\b(undefined|null|NaN)\b', t) and not re.search(r'GoHighLevel|LeadConnector|HighLevel', t), f'{w}px {ruta}: sin textos técnicos ni vacíos')
                ok(p.evaluate('document.documentElement.scrollWidth') <= w + 1, f'{w}px {ruta}: nada se desborda')
            ok(not errs and not malas, f'{w}px: sin errores de la pantalla ni respuestas 4xx/5xx {errs} {malas}')
            c.close()

        # ---------- un gasto por pagar desde la pantalla ----------
        c = entrar(br, 'admin.asocim@agora.test')
        p = c.new_page()
        p.goto(B + '/gastos')
        p.get_by_role('button', name='Registrar egreso').first.click()
        f = p.locator('.scrim form.fin-form').first
        f.locator('[name=concepto]').fill(MARCA + ' · contador')
        f.locator('[name=monto]').fill('150,50')
        f.locator('[name=proveedor]').fill('Contadores <b>C.A.</b>')
        f.locator('[name=pagado]').uncheck()
        f.locator('[name=vence]').fill(db('select date_add(curdate(), interval 10 day)'))
        f.locator('[type=submit]').click()
        p.wait_for_timeout(2500)
        aviso = p.locator('.scrim .fld-err').all_text_contents()
        st, d = api(c, 'workspace/finanzas')
        reg = [x for x in d.get('registros', []) if MARCA in str(x.get('datos', {}).get('concepto', ''))]
        ok(st == 200 and len(reg) == 1, f'el gasto se guarda en la base {aviso}')
        g = reg[0]
        ok(g.get('estado') == 'por_pagar', f'queda por pagar {g.get("estado")}')
        ok(abs(float(g.get('usd') or 0) - 150.5) < 0.01, f'el monto con coma decimal llega bien {g.get("usd")}')
        ok('<b>' not in p.inner_html('main#app').split('Contadores')[-1][:20], 'el HTML del proveedor se muestra como texto')

        p.goto(B + '/cuentas-por-pagar')
        p.wait_for_timeout(1500)
        ok(MARCA in p.inner_text('main#app'), 'aparece en Cuentas por pagar')

        # ---------- pago y caja ----------
        st, x = api(c, f'workspace/finanzas/{g["id"]}/pagar', 'POST', {'fechaPago': db('select date_sub(curdate(), interval 400 day)'), 'metodo': 'transferencia'})
        ok(st >= 400, 'no se paga con fecha anterior al registro')
        st, x = api(c, f'workspace/finanzas/{g["id"]}/pagar', 'POST', {'fechaPago': db('select curdate()'), 'metodo': 'transferencia', 'referencia': 'T-1'})
        ok(st == 200, f'se registra el pago {st} {x}')
        st, x = api(c, f'workspace/finanzas/{g["id"]}/pagar', 'POST', {'fechaPago': db('select curdate()'), 'metodo': 'transferencia'})
        ok(st == 409, 'no se paga dos veces')
        p.goto(B + '/caja')
        p.wait_for_timeout(1500)
        ok(MARCA in p.inner_text('main#app'), 'el pago sale en el libro de Caja')

        # ---------- adjuntos ----------
        pdf = base64.b64encode(b'%PDF-1.4\n%prueba\n').decode()
        st, x = api(c, f'workspace/finanzas/{g["id"]}/adjuntos', 'POST', {'mime': 'application/pdf', 'contenido': pdf, 'nombre': 'factura.pdf', 'clase': 'factura'})
        ok(st == 200, f'se adjunta un PDF {st} {x}')
        st, x = api(c, f'workspace/finanzas/{g["id"]}/adjuntos', 'POST', {'mime': 'application/pdf', 'contenido': base64.b64encode(b'<html>no</html>').decode(), 'nombre': 'falso.pdf'})
        ok(st >= 400, 'rechaza un archivo que no es lo que dice ser')
        grande = base64.b64encode(b'%PDF' + b'0' * (6 * 1024 * 1024 + 10)).decode()
        st, x = api(c, f'workspace/finanzas/{g["id"]}/adjuntos', 'POST', {'mime': 'application/pdf', 'contenido': grande, 'nombre': 'grande.pdf'})
        ok(st == 413, f'rechaza un archivo de más de 6 MB ({st})')

        # ---------- anular ----------
        st, x = api(c, f'workspace/finanzas/{g["id"]}/anular', 'POST', {'motivo': 'no'})
        ok(st >= 400, 'anular pide un motivo de verdad')
        st, x = api(c, f'workspace/finanzas/{g["id"]}/anular', 'POST', {'motivo': 'Registro de prueba'})
        ok(st == 200, 'se anula con motivo')
        ok(db(f'select count(*) from agora_fin where id={int(g["id"])}') == '1', 'anular no borra el registro')
        c.close()

        # ---------- permisos por rol ----------
        e = entrar(br, 'ejecutivo1.asocim@agora.test')
        st, x = api(e, 'workspace/finanzas', 'POST', {'tipo': 'egreso', 'datos': {'clase': 'gasto', 'concepto': MARCA, 'categoria': 'software', 'monto': 10, 'fecha': db('select curdate()')}})
        ok(st == 403, f'Ventas no registra gastos ({st})')
        st, x = api(e, 'workspace/finanzas')
        ok(st == 200 and not any(r.get('tipo') == 'egreso' for r in x.get('registros', [])), 'Ventas no ve los movimientos de dinero')
        pe = e.new_page()
        pe.goto(B + '/pausas')
        pe.wait_for_selector('main#app h1', timeout=20000)
        ok('Pausas de clientes' in pe.inner_text('main#app h1'), 'Ventas sí ve Pausas de clientes')
        pe.goto(B + '/gastos')
        pe.wait_for_timeout(1500)
        ok('Gasto total del mes' not in pe.inner_text('main#app'), 'Ventas no abre Gastos')
        e.close()
    finally:
        limpiar()
        br.close()
print(n, 'comprobaciones')
