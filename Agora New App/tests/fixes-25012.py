#!/usr/bin/env python3
# © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt.
"""2.50.12 · Google configurado desde Agencia (entrada y Meet), Google Meet por subcuenta, videollamada desde el chat y botones sin subrayado.
Requiere la API local en :8090 y la cuenta simulada en :8099. SCREENSHOT_DIR guarda capturas. Uso: python3 tests/fixes-25012.py"""
import os, sys, subprocess
from urllib.parse import urlparse, parse_qs
from playwright.sync_api import sync_playwright
B = 'http://127.0.0.1:8090'; F = 'http://127.0.0.1:8099'; SHOT = os.environ.get('SCREENSHOT_DIR'); n = 0
ID = '123456789012-abcdefghij1234567890.apps.googleusercontent.com'; SEC = 'GOCSPX-secreto_de_prueba1234'
def ok(c, m):
    global n
    if not c: print('FALLA:', m); sys.exit(1)
    n += 1; print('PASS', m)
def sql(q): return subprocess.run(['mysql', '--socket=/tmp/mdb/run/mysql.sock', 'agora_erp', '-N', '-e', q], check=True, capture_output=True, text=True).stdout
def limpia(): sql('delete from agora_rate_limits')
def entrar(br, correo, clave='Agora-Pruebas-2026!', **k):
    limpia(); cx = br.new_context(service_workers='block', **k)
    t = cx.request.get(B + '/api/session/csrf').json()['csrf']
    r = cx.request.post(B + '/api/login', headers={'X-CSRF-Token': t}, data={'correo': correo, 'clave': clave}); assert r.ok, r.text()
    cx.csrf = cx.request.get(B + '/api/me').json().get('csrf') or t; cx.ten = r.json()['activeTenantId']; return cx
def pide(cx, m, ruta, data=None):
    H = {'X-CSRF-Token': cx.csrf, 'X-Workspace-ID': str(cx.ten or '')}
    r = cx.request.fetch(f'{B}/api/{ruta}', method=m, headers=H, **({'data': data} if data is not None else {}))
    try: return r.status, r.json()
    except Exception: return r.status, {}
def fake(cx, d): return cx.request.post(F + '/__google', headers={'Authorization': 'Bearer pit-prueba'}, data=d).json()
def foto(pg, nom):
    if SHOT: pg.screenshot(path=f'{SHOT}/{nom}.png')
def desborda(pg): return pg.evaluate('document.documentElement.scrollWidth-innerWidth') > 1

def main():
    antes = sql("select tenant_id, setting_key, hex(data) from agora_settings where setting_key in ('google.app','google.meet')")
    sql("delete from agora_settings where setting_key in ('google.app','google.meet')")
    try:
        with sync_playwright() as p:
            br = p.chromium.launch(executable_path='/opt/pw-browsers/chromium', args=['--no-sandbox']); prueba(br)
    finally:
        sql("delete from agora_settings where setting_key in ('google.app','google.meet')")
        for l in antes.splitlines(): t, k, h = l.split('\t'); sql(f"insert into agora_settings (tenant_id,setting_key,data) values ({t},'{k}',unhex('{h}'))")
    print(f'{n} comprobaciones')

def prueba(br):
    d = entrar(br, 'duena@example.test', 'Clave-Local-2026!'); a = entrar(br, 'admin.asocim@agora.test'); e = entrar(br, 'ejecutivo1.asocim@agora.test'); T = a.ten
    fake(a, {'vencido': False, 'sinabrir': False})
    # --- permisos ---
    ok(pide(a, 'GET', 'agency/google')[0] == 403 and pide(a, 'PUT', 'agency/google', {'id': ID})[0] == 403, 'los datos de Google solo los ve y cambia el dueño')
    ok(pide(a, 'GET', f'agency/accounts/meet?id={T}')[0] == 403 and pide(e, 'GET', 'workspace/meet')[0] == 403 and pide(e, 'PUT', 'workspace/meet', {'accion': 'quitar'})[0] == 403, 'el ejecutivo no toca Google Meet y la subcuenta no usa la ruta de Agencia')
    ok(pide(d, 'POST', 'agency/google', {})[0] == 405 and pide(a, 'GET', 'workspace/meet/sala')[0] == 405, 'método equivocado: 405')
    s, r = pide(e, 'POST', 'workspace/meet/sala', {}); ok(s == 409 and 'Ajustes' in r['error'], 'sin configurar, la videollamada dice dónde se conecta')
    s, r = pide(a, 'PUT', 'workspace/meet', {'accion': 'conectar'}); ok(s == 409, 'sin los datos de la agencia no se conecta')
    # --- agencia ---
    ok(pide(d, 'PUT', 'agency/google', {'id': 'cualquier cosa'})[0] == 422, 'un ID con otra forma se rechaza')
    s, r = pide(d, 'PUT', 'agency/google', {'id': '999999' + ID[6:], 'secreto': SEC}); ok(s == 422 and 'no reconoce' in r['error'], 'Google no reconoce el ID: se avisa y no se guarda')
    s, r = pide(d, 'PUT', 'agency/google', {'id': ID, 'secreto': 'GOCSPX-otro_secreto_malo'}); ok(s == 422 and 'secreto' in r['error'] and not pide(d, 'GET', 'agency/google')[1]['id'], 'secreto equivocado: se avisa y no se guarda')
    s, r = pide(d, 'PUT', 'agency/google', {'id': ID}); ok(s == 200 and r['entrada'] and not r['meet'], f'solo con el ID funciona la entrada {r}')
    ok(d.request.get(B + '/api/login/opciones').json()['google'] == ID, 'la pantalla para entrar ya recibe el ID')
    s, r = pide(d, 'PUT', 'agency/google', {'id': ID, 'secreto': SEC, 'entrada': False}); ok(r['meet'] and r['final'] == '1234' and SEC not in str(r), 'del secreto solo vuelven los 4 últimos')
    ok(not d.request.get(B + '/api/login/opciones').json()['google'], 'entrada apagada: el botón de Google no sale')
    ok(SEC not in sql("select data from agora_settings where setting_key='google.app'"), 'el secreto queda cifrado en la base')
    s, r = pide(d, 'PUT', 'agency/google', {'id': ID, 'entrada': True}); ok(r['meet'] and r['final'] == '1234', 'sin volver a escribir el secreto, se conserva')
    # --- subcuenta: enlace fijo ---
    ok(pide(a, 'PUT', 'workspace/meet', {'accion': 'fijo', 'enlace': 'https://evil.test/abc-defg-hij'})[0] == 422, 'un enlace que no es de Meet se rechaza')
    s, r = pide(a, 'PUT', 'workspace/meet', {'accion': 'fijo', 'enlace': 'meet.google.com/abc-defg-hij'}); ok(r['modo'] == 'fijo', 'la administración pone un enlace fijo')
    s, r = pide(e, 'POST', 'workspace/meet/sala', {}); ok(r == {'enlace': 'https://meet.google.com/abc-defg-hij', 'nueva': False}, 'el ejecutivo recibe el enlace fijo')
    # --- subcuenta: cuenta de Google ---
    def ir(cx, ruta='workspace/meet', x={}): return pide(cx, 'PUT', ruta, {'accion': 'conectar', **x})[1]['ir']
    u = ir(a); q = {k: v[0] for k, v in parse_qs(urlparse(u).query).items()}
    ok(u.startswith('https://accounts.google.com/') and q['redirect_uri'] == B + '/google.html' and q['access_type'] == 'offline' and SEC not in u, 'el enlace a Google no lleva el secreto')
    ok(pide(a, 'POST', 'google/conectar', {'code': 'bueno', 'state': q['state'][:-2] + 'zz'})[0] == 409, 'un permiso alterado se rechaza')
    ok(pide(e, 'POST', 'google/conectar', {'code': 'bueno', 'state': q['state']})[0] == 409, 'otra persona no puede usar ese permiso')
    s, r = pide(a, 'POST', 'google/conectar', {'code': 'bueno-sin-permiso', 'state': q['state']}); ok(s == 409 and 'marcar' in r['error'], 'sin marcar el permiso de videollamadas, se explica')
    s, r = pide(a, 'POST', 'google/conectar', {'code': '', 'state': q['state']}); ok(s == 409 and pide(a, 'GET', 'workspace/meet')[1]['modo'] == 'fijo', 'si cancela en Google, queda como estaba')
    s, r = pide(a, 'POST', 'google/conectar', {'code': 'bueno', 'state': q['state']}); ok(s == 200 and r['correo'] == 'reuniones@empresa.test' and r['vuelve'] == '/ajustes', f'conectado {r}')
    ok('1//permiso' not in sql("select data from agora_settings where setting_key='google.meet'") + str(pide(a, 'GET', 'workspace/meet')[1]), 'el permiso queda cifrado y no vuelve al navegador')
    x, y = pide(e, 'POST', 'workspace/meet/sala', {})[1], pide(e, 'POST', 'workspace/meet/sala', {})[1]; ok(x['nueva'] and x['enlace'] != y['enlace'], 'cada videollamada crea una sala nueva')
    fake(a, {'sinabrir': True}); ok(pide(e, 'POST', 'workspace/meet/sala', {})[0] == 200, 'si la empresa no permite salas abiertas, se crea con su acceso normal'); fake(a, {'sinabrir': False})
    otra = [int(i) for i in sql('select id from agora_tenants').split() if int(i) != T]
    if otra: ok(pide(a, 'POST', 'google/conectar', {'code': 'bueno', 'state': parse_qs(urlparse(ir(d, 'agency/accounts/meet', {'id': otra[0]})).query)['state'][0]})[0] == 409, 'el permiso pedido para otra subcuenta no sirve aquí')
    fake(a, {'vencido': True}); s, r = pide(e, 'POST', 'workspace/meet/sala', {}); ok('venció' in r['error'] and pide(a, 'GET', 'workspace/meet')[1]['vencida'], 'si Google retira el permiso, queda marcado como vencido'); fake(a, {'vencido': False})
    rev = fake(a, {})['revocado']; pide(d, 'PUT', 'agency/accounts/meet', {'id': T, 'accion': 'quitar'}); ok(fake(a, {})['revocado'] == rev + 1 and pide(a, 'GET', 'workspace/meet')[1]['modo'] is None, 'al quitar, también se retira el permiso en Google')
    # --- pantallas ---
    for ancho, alto in ((1280, 800), (390, 844)):
        limpia(); pg = d.new_page(); pg.set_viewport_size({'width': ancho, 'height': alto}); err = []; pg.on('pageerror', lambda x: err.append(str(x)))
        pg.goto(B + '/agencia/funciones'); pg.click('#agency-google [data-google-editar]'); pg.wait_for_selector('.goo-pasos'); pg.wait_for_timeout(400)
        ok(pg.locator('.goo-dir code', has_text='/google.html').count() >= 1 and not desborda(pg), f'{ancho}: el formulario de Google da las direcciones para copiar'); foto(pg, f'google-agencia-{ancho}')
        pg.goto(f'{B}/agencia/subcuenta/{T}'); pg.wait_for_selector('[data-meet-caja] [data-meet=conectar]', state='attached')
        if ancho < 700: pg.click('[aria-controls=agency-section-video]')
        pg.locator('[data-meet-caja]').scroll_into_view_if_needed(); pg.wait_for_timeout(1500); ok(pg.locator('[data-meet=fijo]').is_visible() and not desborda(pg), f'{ancho}: Videollamadas en la ficha de la subcuenta'); foto(pg, f'meet-subcuenta-{ancho}')
        ok(not err, f'{ancho}: sin errores de pantalla {err}'); pg.close()
        # regreso de Google con la sesión de la administración
        limpia(); pg = a.new_page(); pg.set_viewport_size({'width': ancho, 'height': alto}); pg.on('pageerror', lambda x: err.append(str(x)))
        st = parse_qs(urlparse(ir(a)).query)['state'][0]; pg.goto(f'{B}/google.html?code=bueno&state={st}'); pg.wait_for_selector('.meet-est.is-ok', timeout=20000)
        ok('/ajustes' in pg.url and 'reuniones@empresa.test' in pg.inner_text('.meet-est') and 'state=' not in pg.url and not desborda(pg), f'{ancho}: al volver de Google queda conectado, en Ajustes')
        pg.locator('[data-meet-caja]').scroll_into_view_if_needed(); foto(pg, f'meet-ajustes-{ancho}'); pg.close()
        limpia(); a.request.post(F + '/__entrante', headers={'Authorization': 'Bearer pit-prueba'}, data={'conversationId': 'c0', 'body': '¿Podemos vernos?'})
        pg = a.new_page(); pg.set_viewport_size({'width': ancho, 'height': alto}); pg.set_default_timeout(15000); pg.goto(B + '/bandeja'); pg.locator('#ag-entrada').wait_for(state='hidden', timeout=25000); pg.locator('[data-live-id="c0"]').click(); (pg.click('#live-contactar') if ancho < 700 else None); pg.click('#live-contactar-panel [data-contact-video]')
        pg.wait_for_selector('.meet-enlace'); pg.wait_for_timeout(300); ok('underline' not in pg.evaluate("getComputedStyle(document.querySelector('#action-dialog a.primary')).textDecorationLine"), f'{ancho}: «Entrar a la sala» es un botón'); foto(pg, f'meet-chat-{ancho}'); link = pg.inner_text('.meet-enlace').strip()
        ok(pg.get_attribute('#action-dialog a.primary', 'href') == 'https://' + link and not desborda(pg), f'{ancho}: la sala lista, con copiar, escribir y entrar')
        pg.click('[data-meet-chat]'); ok(link in pg.input_value('#live-reply'), f'{ancho}: el enlace queda escrito en el chat, sin enviarse'); pg.fill('#live-reply', ''); ok(not err, f'{ancho}: sin errores {err}'); pg.close()
    # --- nada subrayado ---
    pg = br.new_context(service_workers='block').new_page(); pg.goto(B + '/entrar'); pg.wait_for_selector('.lg-250')
    ok(pg.evaluate("[...document.querySelectorAll('button')].filter(b=>getComputedStyle(b).textDecorationLine.includes('underline')).length") == 0, 'en la entrada no queda ningún botón subrayado')
    pg = e.new_page(); pg.set_default_timeout(15000); mal = []
    for r in 'inicio bandeja contactos oportunidades tareas ventas'.split() + ['personalizar']:
        x = pg if r != 'personalizar' else a.new_page()
        x.goto(f'{B}/{r}'); x.locator('#ag-entrada').wait_for(state='hidden', timeout=25000); x.wait_for_timeout(900)
        mal += x.evaluate("r=>[...document.querySelectorAll('a,button,[role=button]')].filter(b=>b.offsetWidth&&getComputedStyle(b).textDecorationLine.includes('underline')).map(b=>r+': '+b.textContent.trim())", r)
    ok(not mal, f'dentro de la app tampoco {mal[:5]}')
main()
