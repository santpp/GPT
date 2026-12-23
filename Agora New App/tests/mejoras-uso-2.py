#!/usr/bin/env python3
# © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt.
"""2.50.16 · Avance de hoy en Tareas, distancia a la meta y por dónde empezar, deslizar para actualizar, idioma de la entrada y contraste."""
import json, os, re, subprocess, sys, time
from datetime import date, timedelta
from playwright.sync_api import sync_playwright
B = 'http://127.0.0.1:8090'; F = os.environ.get('SCREENSHOT_DIR', ''); n = 0
def ok(c, t, x=''):
    global n
    if not c: print('FALLA:', t, x); sys.exit(1)
    n += 1; print('PASS', t)
def sql(q): return subprocess.run(['mysql', '--socket=/tmp/mdb/run/mysql.sock', 'agora_erp', '-N', '-e', q], check=True, capture_output=True, text=True).stdout.strip()
def limpia(): sql("delete from agora_rate_limits")
def entrar(br, correo, clave='Agora-Pruebas-2026!', **k):
    limpia(); cx = br.new_context(service_workers='block', **k); t = cx.request.get(B + '/api/session/csrf').json()['csrf']
    r = cx.request.post(B + '/api/login', headers={'X-CSRF-Token': t}, data={'correo': correo, 'clave': clave}); assert r.ok, r.text()
    cx.csrf = cx.request.get(B + '/api/me').json().get('csrf') or t; cx.add_init_script("try{localStorage.setItem('agora.tutorial.auto','0')}catch(e){}"); return cx

def abre(cx, ruta, w, h):
    pg = cx.new_page(); pg.set_viewport_size({'width': w, 'height': h}); pg.set_default_timeout(15000); pg.err = []; pg.on('pageerror', lambda e: pg.err.append(str(e)))
    pg.goto(B + ruta, wait_until='domcontentloaded'); pg.locator('#ag-entrada').wait_for(state='hidden', timeout=25000); return pg
def foto(pg, x):
    if F: pg.wait_for_timeout(400); pg.screenshot(path=f'{F}/{x}.png')
def dedo(cdp, y0, y1, x=200, suelta=True):
    cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': x, 'y': y0}]})
    for k in range(1, 9): cdp.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': [{'x': x, 'y': y0 + (y1 - y0) * k / 8}]})
    if suelta: cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
HOY = date.today().isoformat()
def tarea(i, estado, hora, resp='Ana'): return {'id': f'mu2-{i}', 'titulo': f'Prueba {i}', 'detalle': '', 'vence': HOY, 'hora': hora, 'estado': estado, 'responsable': resp, 'origen': 'manual'}
TAREAS = [tarea(1, 'hecha', '08:00'), tarea(2, 'hecha', '09:00'), tarea(3, 'pendiente', '23:59'), tarea(4, 'pendiente', '', 'Luis')]
NOM = {'ventasMes': 'Ventas del mes', 'oportunidadesAbiertas': 'Oportunidades abiertas', 'conversaciones': 'Conversaciones', 'sinLeer': 'Sin leer'}
K = lambda i, meta, sentido='mas', formato='numero': {'id': i, 'fuente': i, 'nombre': NOM[i], 'activo': True, 'inicio': True, 'meta': meta, 'periodo': 'mes', 'formato': formato, 'moneda': None, 'verde': 100, 'ambar': 70, 'sentido': sentido, 'formula': None}
with sync_playwright() as p:
    br = p.chromium.launch(executable_path='/opt/pw-browsers/chromium', args=['--no-sandbox'])
    # ---- Entrada
    cx = br.new_context(service_workers='block', reduced_motion='reduce'); pg = abre(cx, '/entrar', 1280, 860); pg.wait_for_selector('[data-idioma]')
    ok(pg.inner_text('#lg-title') == 'Hola de nuevo' and pg.input_value('[data-idioma]') == 'es-VE' and pg.locator('[data-idioma] option').count() == 5, 'entrada: abre en español de Venezuela, con 5 opciones')
    pg.fill('#lg-mail', 'alguien@x.test'); pg.select_option('[data-idioma]', 'en')
    ok(pg.inner_text('#lg-title') == 'Welcome back' and pg.get_attribute('#lg-pw', 'placeholder') == 'Password' and pg.input_value('#lg-mail') == 'alguien@x.test', 'inglés: traduce y no borra lo escrito')
    ok('in Spanish' in pg.inner_text('.lg-idioma small'), 'avisa que dentro sigue en español')
    es = pg.evaluate("[...document.querySelectorAll('#lg .lg-card, #lg .lg-stage, #lg .lg-pie')].map(e=>e.innerText).join(' ')"); ok(not re.search(r'\b(tu|clave|sesión|continúa|derechos|y la)\b', es), 'no queda español en la pantalla', es)
    foto(pg, 'idi-en-1280'); pg.click('.lg-go'); pg.wait_for_timeout(200); ok('Enter your' in pg.inner_text('.fld-err'), 'los errores también', pg.inner_text('.fld-err'))
    limpia(); pg.fill('#lg-pw', 'no-es-esta-clave'); pg.click('.lg-go'); pg.locator(".fld-err", has_text="Incorrect").first.wait_for(); ok(True, 'y el del servidor')
    pg.click('.lg-forgot'); ok(pg.inner_text('.lg-paso-t') == 'Forgot your password?' and pg.inner_text('.lg-paso .lg-go').strip() == 'Send code', 'el paso de clave olvidada'); pg.click('[data-volver]')
    for v, t in (('pt-BR', 'Olá de novo'), ('es-ES', 'Hola de nuevo'), ('es-VE', 'Hola de nuevo')):
        pg.select_option('[data-idioma]', v); ok(pg.inner_text('#lg-title') == t, f'{v}: cambia'); 
        if v == 'es-ES': ok(pg.get_attribute('#lg-pw', 'placeholder') == 'Contraseña' and 'Has olvidado' in pg.inner_text('.lg-forgot'), 'España: contraseña')
    ok(pg.get_attribute('#lg-pw', 'placeholder') == 'Clave' and not pg.err, 'y vuelve al original', pg.err)
    pg.select_option('[data-idioma]', 'pt-BR'); pg.reload(wait_until='domcontentloaded'); pg.wait_for_selector('[data-idioma]'); ok(pg.inner_text('#lg-title') == 'Olá de novo', 'se recuerda en ese equipo')
    pg.set_viewport_size({'width': 390, 'height': 844}); ok(pg.evaluate('document.documentElement.scrollWidth<=innerWidth+1'), 'entrada 390: sin desborde'); pg.locator('.lg-idioma').scroll_into_view_if_needed(); foto(pg, 'idi-pt-390'); cx.close()
    # ---- Tareas y metas (respuestas fijas)
    a = entrar(br, 'admin.asocim@agora.test', timezone_id='America/Caracas', locale='es-VE'); veces = []
    def tareas(r):
        if r.request.method == 'GET': veces.append(1); r.fulfill(json={'items': TAREAS, 'resumen': None})
        else: r.continue_()
    a.route(re.compile(r'/api/workspace/tareas(\?|$)'), tareas)
    for w, h in ((1280, 800), (390, 844)):
        limpia(); pg = abre(a, '/tareas', w, h); pg.wait_for_selector('.tr-dia'); t = pg.inner_text('.tr-dia')
        ok('2 de 4 tareas de hoy hechas' in t and 'Quedan 2' in t and '11:59' in t and pg.get_attribute('.tr-dia [role=progressbar]', 'aria-valuenow') == '2', f'{w}: avance de hoy', t)
        ok(pg.evaluate('document.documentElement.scrollWidth<=innerWidth+1'), f'{w}: tareas sin desborde'); foto(pg, f'tar-{w}')
        pg.select_option('[data-f=resp]', 'Luis'); pg.wait_for_timeout(200); ok('0 de 1 tarea de hoy hecha' in pg.inner_text('.tr-dia'), f'{w}: respeta el responsable', pg.inner_text('.tr-dia')); pg.close()
    # el día es el de quien mira: 23 h en Caracas ya es mañana en hora universal
    no = entrar(br, 'admin.asocim@agora.test', timezone_id='America/Caracas'); pg = no.new_page(); pg.clock.set_fixed_time('2026-12-10T03:00:00Z'); pg.goto(B + '/tareas', wait_until='domcontentloaded'); pg.wait_for_selector('.micro'); pg.locator('[data-tarea-nueva]').first.dispatch_event('click'); pg.wait_for_timeout(500); ok(pg.input_value('#layer [type=date] >> nth=0') == '2026-12-09', 'a las 11 de la noche en Caracas sigue siendo hoy', pg.input_value('#layer [type=date] >> nth=0')); no.close()
    # ---- Deslizar
    cel = entrar(br, 'admin.asocim@agora.test', viewport={'width': 390, 'height': 844}, has_touch=True, is_mobile=True, timezone_id='America/Caracas'); cel.route(re.compile(r'/api/workspace/tareas(\?|$)'), tareas)
    pg = abre(cel, '/tareas', 390, 844); pg.wait_for_selector('.tr-dia'); cdp = cel.new_cdp_session(pg); n0 = len(veces); largo = pg.evaluate('history.length')
    dedo(cdp, 250, 300); pg.wait_for_timeout(300); ok(len(veces) == n0, 'un tirón corto no actualiza')
    dedo(cdp, 250, 520, suelta=False); ok(pg.inner_text('#uso-baja') == 'Suelta para actualizar', 'avisa que puede soltar', pg.inner_text('#uso-baja')); foto(pg, 'baja-390')
    cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []}); pg.wait_for_timeout(1500)
    ok(len(veces) > n0 and pg.evaluate('history.length') == largo and not pg.evaluate("document.querySelector('#uso-baja').classList.contains('on')"), 'al soltar vuelve a pedir y se quita el aviso', (n0, len(veces)))
    pg.evaluate('scrollTo(0,200)'); pg.wait_for_timeout(150); n1 = len(veces); dedo(cdp, 250, 520); pg.wait_for_timeout(500); ok(len(veces) == n1, 'a mitad de la página no actualiza')
    pg.evaluate('scrollTo(0,0)'); pg.wait_for_timeout(200); pg.click('[data-tarea-nueva]'); pg.wait_for_selector('#layer form'); n1 = len(veces); dedo(cdp, 250, 520); pg.wait_for_timeout(500); ok(len(veces) == n1 and not pg.err, 'con una ventana abierta tampoco', pg.err); cel.close()
    # ---- Metas en el Inicio
    lista = [K('ventasMes', 1000, formato='monto'), K('oportunidadesAbiertas', 100), K('conversaciones', 1, 'menos'), K('sinLeer', 1)]
    def ind(r): j = r.fetch().json(); j['config']['kpis'] = lista; r.fulfill(json=j)
    a.route(re.compile(r'/api/workspace/indicadores'), ind)
    for w, h in ((1280, 800), (390, 844)):
        limpia(); pg = abre(a, '/centro', w, h); pg.wait_for_selector('.kpi-inicio .kpi-reco', timeout=25000); r = pg.inner_text('.kpi-reco'); tj = {q: pg.inner_text(f'[data-kpi-card={q}]') for q in ('ventasMes', 'conversaciones', 'sinLeer')}
        ok('Oportunidades abiertas' in r and 'Faltan 97' in r and pg.locator('.kpi-reco a.btn').count() == 1, f'{w}: por dónde empezar señala el más lejos', r); ok('Faltan US$' in tj['ventasMes'] and 'Sobran 3' in tj['conversaciones'] and 'alta' not in tj['sinLeer'], f'{w}: cada tarjeta dice cuánto falta o sobra, y calla si cumple', tj)
        pg.locator('.kpi-inicio').scroll_into_view_if_needed(); foto(pg, f'meta-{w}'); ok(w < 761 or pg.evaluate("new Set([...document.querySelectorAll('.kpi-inicio .kpi-card')].map(e=>Math.round(e.getBoundingClientRect().top))).size") == 2, f'{w}: cuatro indicadores van 2 + 2'); ok(pg.evaluate('document.documentElement.scrollWidth<=innerWidth+1') and not pg.err, f'{w}: inicio sin desborde ni errores', pg.err); pg.close()
    # ---- Contraste de los colores base
    pg = abre(a, '/tareas', 1280, 800)
    c = pg.evaluate("""()=>{const L=h=>{const v=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255).map(x=>x<=.03928?x/12.92:((x+.055)/1.055)**2.4);return .2126*v[0]+.7152*v[1]+.0722*v[2]},R=(a,b)=>{a=L(a);b=L(b);return (Math.max(a,b)+.05)/(Math.min(a,b)+.05)},o=[];
      for(const t of ['light','dark']){document.documentElement.setAttribute('data-theme',t);const s=getComputedStyle(document.documentElement);for(const v of ['--muted','--muted-2','--ok'])o.push([t+v,R(s.getPropertyValue(v).trim(),s.getPropertyValue('--surface').trim())])}return o}""")
    ok(all(x[1] >= 4.5 for x in c), 'grises y verde a 4,5:1 o más, en claro y en oscuro', c)
print(n, 'comprobaciones')
