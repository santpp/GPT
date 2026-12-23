#!/usr/bin/env python3
# © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt.
"""2.50.14 · Aprobaciones: nace apagado, pedir, aprobar, rechazar y retirar con cada rol, cálculo del descuento, avisos y pantalla (1280 y 390)."""
import json, os, subprocess, sys
from datetime import date, timedelta
from playwright.sync_api import sync_playwright
B = 'http://127.0.0.1:8090'; F = os.environ.get('SCREENSHOT_DIR', ''); n = 0
def ok(c, t, x=''):
    global n
    if not c: print('FALLA:', t, x); sys.exit(1)
    n += 1; print('PASS', t)
def sql(q): return subprocess.run(['mysql', '--socket=/tmp/mdb/run/mysql.sock', 'agora_erp', '-N', '-e', q], check=True, capture_output=True, text=True).stdout.strip()
def limpia(): sql("delete from agora_rate_limits")
def borra(): sql("delete from agora_aprobaciones where tenant_id=1; delete from agora_notifications where tipo='aprobacion'")
def entrar(br, correo, clave='Agora-Pruebas-2026!', **k):
    limpia(); cx = br.new_context(service_workers='block', **k); t = cx.request.get(B + '/api/session/csrf').json()['csrf']
    r = cx.request.post(B + '/api/login', headers={'X-CSRF-Token': t}, data={'correo': correo, 'clave': clave}); assert r.ok, r.text()
    cx.csrf = cx.request.get(B + '/api/me').json().get('csrf') or t; cx.add_init_script("try{localStorage.setItem('agora.tutorial.auto','0')}catch(e){}"); return cx
def api(cx, m='GET', d=None, extra=None):
    r = cx.request.fetch(B + '/api/workspace/aprobaciones', method=m, headers={'X-CSRF-Token': cx.csrf, 'X-Workspace-ID': '1', **(extra or {})}, **({'data': d} if d is not None else {}))
    return r.status, r.json()
antes = sql("select data from agora_settings where tenant_id=1 and setting_key='agencia.modulos'")
def enciende(on):
    d = json.loads(antes) if antes else {'apagados': [], 'conoce': []}; ap = [x for x in d['apagados'] if x != 'aprobaciones'] + ([] if on else ['aprobaciones'])
    sql("insert into agora_settings(tenant_id,setting_key,data) values(1,'agencia.modulos','" + json.dumps({'apagados': ap, 'conoce': sorted(set(d.get('conoce', []) + ['aprobaciones']))}) + "') on duplicate key update data=values(data)")
def abre(cx, ruta, w, h):
    pg = cx.new_page(); pg.set_viewport_size({'width': w, 'height': h}); pg.set_default_timeout(15000); pg.err = []; pg.on('pageerror', lambda e: pg.err.append(str(e)))
    pg.goto(B + ruta); pg.locator('#ag-entrada').wait_for(state='hidden', timeout=25000); return pg
def foto(pg, x):
    if F: pg.wait_for_timeout(500); pg.screenshot(path=f'{F}/{x}.png')
hoy = date.today(); dia = lambda k: (hoy + timedelta(days=k)).isoformat()
try:
    with sync_playwright() as p:
        br = p.chromium.launch(executable_path='/opt/pw-browsers/chromium', args=['--no-sandbox'])
        e, e2, s, a, c = [entrar(br, x + '.asocim@agora.test') for x in ('ejecutivo1', 'ejecutivo2', 'supervisor', 'admin', 'consulta')]; du = entrar(br, 'duena@example.test', 'Clave-Local-2026!')
        borra()
        if '"aprobaciones"' not in antes: ok(api(a)[0] == 403, 'nace apagado en una subcuenta que ya tenía su lista de módulos')
        enciende(True)
        st, r = api(e); ok(st == 200 and r['todas'] is None and r['puedePedir'] and not r['puedeAprobar'], 'encendido, el ejecutivo puede pedir y no aprobar', r)
        ap = {x['rol']: x['id'] for x in r['aprobadores']}; ok(set(ap) == {'ADMIN', 'SUPERVISOR'}, 'solo ofrece a quien puede aprobar', r['aprobadores'])
        base = {'tipo': 'descuento', 'titulo': 'Descuento <b>especial</b>', 'aprobador': ap['SUPERVISOR'], 'vence': dia(3), 'prioridad': 'urgente', 'datos': {'cliente': 'Marcos Ortega', 'monto': 120, 'moneda': 'USD', 'forma': 'porcentaje', 'valor': 12.5, 'final': 1}}
        for cambio, que in (({'tipo': 'x'}, 'tipo'), ({'titulo': ''}, 'título'), ({'vence': dia(-5)}, 'fecha pasada'), ({'vence': '2026-02-31'}, 'fecha imposible'), ({'aprobador': 1}, 'aprobador de fuera'), ({'prioridad': 'ya'}, 'prioridad'),
                            ({'datos': {**base['datos'], 'valor': 101}}, 'más de 100 %'), ({'datos': {**base['datos'], 'forma': 'monto', 'valor': 121}}, 'mayor que el monto'), ({'datos': {**base['datos'], 'monto': '120'}}, 'monto en texto')):
            st, r = api(e, 'POST', {**base, **cambio}); ok(st == 422, f'no acepta: {que}', (st, r))
        ok(api(c, 'POST', base)[0] == 403, 'consulta no puede pedir')
        st, r = api(e, 'POST', base); x = r['solicitud']; ok(st == 200 and x['datos']['final'] == 105 and x['datos']['rebaja'] == 15, 'el monto final lo calcula el servidor', r)
        ok(sql(f"select count(*) from agora_notifications where user_id={ap['SUPERVISOR']} and clave='aprobacion:{x['id']}:nueva'") == '1', 'avisa a quien debe responder')
        ok(api(s)[1]['porAprobar'] == 1 and not api(e2)[1]['enviadas'] and api(a)[1]['todas'][0]['id'] == x['id'], 'la ven quien pide, quien aprueba y la administración')
        ok(api(e2, 'PUT', {'id': x['id'], 'accion': 'aprobar'})[0] == 404, 'otro ejecutivo ni sabe que existe'); ok(api(e, 'PUT', {'id': x['id'], 'accion': 'aprobar'})[0] == 403, 'nadie aprueba lo suyo')
        ok(api(s, 'PUT', {'id': x['id'], 'accion': 'retirar'})[0] == 403, 'solo quien la pidió la retira'); ok(api(s, 'PUT', {'id': x['id'], 'accion': 'rechazar'})[0] == 422, 'rechazar exige decir por qué')
        st, r = api(s, 'PUT', {'id': x['id'], 'accion': 'aprobar', 'comentario': 'Por esta vez'}); ok(st == 200 and r['solicitud']['estado'] == 'aprobada' and '105,00' in r['solicitud']['resultado'], 'el supervisor aprueba', r)
        ok(api(a, 'PUT', {'id': x['id'], 'accion': 'rechazar', 'comentario': 'No'})[0] == 409, 'resuelta no se vuelve a resolver')
        ok(sql(f"select count(*) from agora_notifications where clave='aprobacion:{x['id']}:respuesta'") == '1' and sql(f"select count(*) from agora_notifications where clave='aprobacion:{x['id']}:nueva' and leida_at is null") == '0', 'la respuesta llega y se apaga el aviso anterior')
        y = api(e, 'POST', {**base, 'tipo': 'permiso', 'titulo': 'Cita médica', 'datos': {'desde': dia(1), 'hasta': dia(2)}})[1]['solicitud']; ok(api(a, 'PUT', {'id': y['id'], 'accion': 'rechazar', 'comentario': 'Cambia el día'})[0] == 200, 'la administración responde lo enviado a otra persona')
        ok(api(e, 'POST', {**base, 'tipo': 'permiso', 'datos': {'desde': dia(2), 'hasta': dia(1)}})[0] == 422, 'permiso con fechas al revés: rechazado')
        z = api(e, 'POST', {**base, 'tipo': 'otro', 'datos': {}})[1]['solicitud']; ok(api(e, 'PUT', {'id': z['id'], 'accion': 'retirar'})[1]['solicitud']['estado'] == 'retirada', 'quien pide la retira')
        ok(api(du)[1]['todas'] is not None and api(a, 'DELETE', {})[0] == 405, 'la dueña ve todas; método equivocado 405')
        for w, h in ((1280, 800), (390, 844)):
            limpia(); borra()
            pe = abre(e2, '/aprobaciones', w, h); pe.click('[data-apr-pedir]'); foto(pe, f'apr-pedir-{w}'); pe.fill('[name=titulo]', 'Descuento <b>x</b>'); pe.fill('[name=cliente]', 'Marcos Ortega'); pe.fill('[name=monto]', '1.200,50'); pe.fill('[name=valor]', '10')
            ok('1.080,45' in pe.inner_text('.apr-calc'), f'{w}: calcula mientras se escribe', pe.inner_text('.apr-calc')); pe.fill('[name=detalle]', 'Dos hermanos inscritos.'); foto(pe, f'apr-lleno-{w}'); pe.click('#layer [type=submit]')
            pe.wait_for_selector('[data-apr]'); ok('<b>x</b>' in pe.inner_text('[data-apr] .bz-t') and 'Pendiente' in pe.inner_text('[data-apr]'), f'{w}: queda en Enviadas, sin interpretar HTML')
            i = pe.get_attribute('[data-apr]', 'data-apr')
            pa = abre(a, '/aprobaciones/' + i, w, h); pa.wait_for_selector('.apr-dl'); foto(pa, f'apr-ver-{w}'); pa.click('[data-apr-hacer=rechazar]'); ok('por qué' in pa.inner_text('#layer .fld-err'), f'{w}: el aviso abre la solicitud y rechazar pide el motivo')
            pa.click('[data-apr-hacer=aprobar]'); pa.wait_for_selector('#layer .modal', state='detached'); pa.click('[data-seg=apr] [data-v=todas]'); pa.wait_for_timeout(400); ok('Aprobada' in pa.inner_text('[data-apr]'), f'{w}: aprobada desde la pantalla'); foto(pa, f'apr-lista-{w}')
            for q in (pe, pa): ok(q.evaluate('document.documentElement.scrollWidth<=innerWidth+1') and not q.err, f'{w}: sin desborde ni errores', q.err); q.close()
finally:
    borra()
    if antes: sql("update agora_settings set data='" + antes.replace("\\", "\\\\").replace("'", "''") + "' where tenant_id=1 and setting_key='agencia.modulos'")
    else: sql("delete from agora_settings where tenant_id=1 and setting_key='agencia.modulos'")
print(n, 'comprobaciones')
