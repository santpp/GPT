#!/usr/bin/env python3
# © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt.
"""2.50.13 · Mejoras de uso (uso.js), fallos de pantalla en la bitácora, freno de lecturas y peticiones lentas.
Requiere la API local en :8090 y la cuenta simulada en :8099. SCREENSHOT_DIR guarda capturas. Uso: python3 tests/fixes-25013.py"""
import os, sys, subprocess, time
from playwright.sync_api import sync_playwright
B = 'http://127.0.0.1:8090'; SHOT = os.environ.get('SCREENSHOT_DIR'); n = 0; RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
def ok(c, m):
    global n
    if not c: print('FALLA:', m); sys.exit(1)
    n += 1; print('PASS', m)
def sql(q): return subprocess.run(['mysql', '--socket=/tmp/mdb/run/mysql.sock', 'agora_erp', '-N', '-e', q], check=True, capture_output=True, text=True).stdout.strip()
def php(c):
    r = subprocess.run(['php', '-r', f"foreach(['Freno','Lentas'] as $x)require '{RAIZ}/servidor/app/src/Core/'.$x.'.php';use Agora\\Core\\{{Freno,Lentas}};{c}"], capture_output=True, text=True); return r.stdout + r.stderr
def foto(pg, nom):
    if SHOT: pg.screenshot(path=f'{SHOT}/{nom}.png')
def main():
    # --- por dentro ---
    ok(php("Freno::anota('ensayo',200);for($i=0;$i<4;$i++)Freno::anota('ensayo',0);echo Freno::permite('ensayo')?'si':'no';Freno::anota('ensayo',503);echo Freno::permite('ensayo')?'si':'no';") == 'sino', 'freno: a la quinta falla seguida deja de insistir')
    ok(php("$f=" + repr(RAIZ + '/servidor/storage/freno/ensayo.json') + ";file_put_contents($f,'{\"fallos\":5,\"hasta\":1}');echo Freno::permite('ensayo')?'si':'no';echo Freno::permite('ensayo')?'si':'no';Freno::anota('ensayo',200);echo Freno::permite('ensayo')?'si':'no';unlink($f);") == 'sinosi', 'freno: pasado el tiempo deja una prueba, y si sale bien vuelve a la normalidad')
    ok(php("Freno::anota('ensayo',429);Freno::anota('ensayo',404);echo Freno::permite('ensayo')?'si':'no';unlink(" + repr(RAIZ + '/servidor/storage/freno/ensayo.json') + ");") == 'si', 'freno: las esperas de una subcuenta no cuentan')
    log = RAIZ + '/servidor/storage/logs/lentas.log'; antes = open(log).read() if os.path.exists(log) else ''
    php("$_SERVER['REQUEST_TIME_FLOAT']=microtime(true)-3;Lentas::vigila([],'GET','workspace/contact/123456/abcDEF1234567890xyz','r1');"); nuevo = open(log).read()[len(antes):]
    ok('"ruta":"/workspace/contact/:id/:clave"' in nuevo and '"ms":3' in nuevo, 'peticiones lentas: se anotan sin números ni claves'); open(log, 'w').write(antes)
    with sync_playwright() as p:
        br = p.chromium.launch(executable_path='/opt/pw-browsers/chromium', args=['--no-sandbox'])
        for ancho, alto in [x for x in ((1280, 800), (390, 844)) if len(sys.argv) < 2 or str(x[0]) in sys.argv]:
            sql('delete from agora_rate_limits'); cx = br.new_context(service_workers='block', viewport={'width': ancho, 'height': alto}, has_touch=ancho < 700, is_mobile=ancho < 700)
            t = cx.request.get(B + '/api/session/csrf').json()['csrf']; assert cx.request.post(B + '/api/login', headers={'X-CSRF-Token': t}, data={'correo': 'admin.asocim@agora.test', 'clave': 'Agora-Pruebas-2026!'}).ok
            pg = cx.new_page(); pg.set_default_timeout(15000); err = []; pg.on('pageerror', lambda x: err.append(str(x)))
            pg.goto(B + '/ajustes'); pg.locator('#ag-entrada').wait_for(state='hidden', timeout=25000); fijo = pg.locator('[data-meet=fijo]'); fijo.click()
            campo = pg.locator('#layer input[name=enlace]'); campo.fill('x'); campo.fill(''); pg.locator('#layer .btn[data-close]').focus()
            ok(pg.inner_text('.uso-err') == 'Falta este dato.', f'{ancho}: al salir de un campo vacío, el error sale debajo')
            campo.fill('meet.google.com/abc'); ok(pg.locator('.uso-err').count() == 0 and campo.evaluate('c=>c.inputMode') == 'url', f'{ancho}: al corregir se quita, y sale el teclado de enlaces')
            pg.keyboard.press('Escape'); pg.wait_for_selector('.uso-conf'); foto(pg, f'uso-singuardar-{ancho}'); ok(campo.is_visible(), f'{ancho}: Esc con cambios pregunta antes de cerrar')
            pg.click('.uso-conf [data-uso=seguir]'); ok(campo.input_value() == 'meet.google.com/abc' and pg.locator('.uso-conf').count() == 0, f'{ancho}: «Seguir editando» conserva lo escrito')
            pg.click('#layer .modal-h [data-close]'); pg.click('.uso-conf [data-uso=salir]'); pg.wait_for_timeout(300); ok(pg.locator('#layer .modal').count() == 0, f'{ancho}: «Cerrar sin guardar» cierra')
            fijo.click(); pg.keyboard.press('Escape'); pg.wait_for_timeout(300); ok(pg.locator('#layer .modal').count() == 0, f'{ancho}: sin cambios cierra sin preguntar')
            fijo.click(); campo.fill('algo'); pg.click('#layer .form-ft [data-close]'); pg.wait_for_timeout(300); ok(pg.locator('#layer .modal').count() == 0, f'{ancho}: «Cancelar» no pregunta')
            if ancho < 700:
                fijo.click(); pg.wait_for_timeout(500); foto(pg, 'uso-ventana-390'); b = pg.locator('#layer .modal-h h2').bounding_box(); c = cx.new_cdp_session(pg); x, y = b['x'] + 40, b['y'] + 8
                def desliza(px):
                    c.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': x, 'y': y}]})
                    for i in range(1, 9): c.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': [{'x': x, 'y': y + px * i / 8}]}); time.sleep(.03)
                    c.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []}); pg.wait_for_timeout(450)
                desliza(20); ok(pg.locator('#layer .modal').is_visible() and pg.locator('#layer .modal').evaluate('m=>m.style.transform') == '', '390: un gesto corto deja la ventana en su sitio')
                desliza(220); ok(pg.locator('#layer .modal').count() == 0, '390: deslizar hacia abajo cierra la ventana')
            # volver a la misma altura
            pg.evaluate("()=>document.querySelector('main#app').style.minHeight='3000px'"); pg.evaluate('scrollTo(0,600)'); pg.wait_for_timeout(300)
            pg.evaluate("()=>{const a=document.createElement('a');a.href='/ventas';a.id='ir';a.textContent='ir';a.style='position:fixed;top:40%;left:40%;z-index:99999;padding:12px;background:#fff';document.body.append(a)}"); pg.click('#ir'); pg.wait_for_url('**/ventas'); pg.wait_for_timeout(500); y0 = pg.evaluate('scrollY'); pg.go_back(); pg.wait_for_timeout(1500)
            ok(y0 < 50 and pg.evaluate('scrollY') > 500, f"{ancho}: al volver atrás queda donde estaba ({y0} → {pg.evaluate('scrollY')})")
            # avance y conexión
            pg.route('**/api/admin/diagnostics', lambda r: (time.sleep(1), r.continue_())); pg.locator('#native-refresh').click(); pg.wait_for_selector('#uso-avance.on', state='attached'); pg.wait_for_selector('#uso-avance:not(.on)', state='attached'); ok(True, f'{ancho}: la línea de avance sale y se quita')
            cx.set_offline(True); pg.wait_for_selector('#uso-red:not(.ok)'); foto(pg, f'uso-sinred-{ancho}'); cx.set_offline(False); pg.wait_for_selector('#uso-red.ok'); pg.locator('#uso-red').wait_for(state='hidden'); ok(True, f'{ancho}: avisa al perder la conexión y se quita al volver')
            ok(not err, f'{ancho}: sin errores {err}')
            if ancho > 700:
                m = f'ensayo de fallo {int(time.time())} de persona@correo.test'; pg.evaluate("m=>window.dispatchEvent(new ErrorEvent('error',{message:m,filename:'https://x/y.js',lineno:7}))", m); pg.wait_for_timeout(6500)
                f = sql("select concat(mensaje,'|',ruta) from agora_error_log where codigo='AG-NAV-900' order by id desc limit 1"); ok(f.startswith('ensayo de fallo … de …') and '@' not in f and '/ajustes' in f, f'el fallo de pantalla llega a la bitácora, sin correos ni números largos ({f})'); sql("delete from agora_error_log where codigo='AG-NAV-900' and mensaje like 'ensayo de fallo%'")
            cx.close()
    print(f'{n} comprobaciones')
main()
