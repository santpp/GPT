#!/usr/bin/env python3
# © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt.
"""2.50.15 · Pipeline de 8 etapas: apagado no cambia nada; mapa, reglas, historial, resumen, alcance, aviso de «No asistió» y pantalla (1280 y 390), con y sin cuenta."""
import json, os, subprocess, sys, time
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
def api(cx, ruta, m='GET', d=None, t='1'):
    r = cx.request.fetch(B + '/api/workspace/' + ruta, method=m, headers={'X-CSRF-Token': cx.csrf, 'X-Workspace-ID': str(t)}, **({'data': d} if d is not None else {}))
    try: return r.status, r.json()
    except Exception: return r.status, {}
CLAVES = ('agencia.modulos', 'etapas.mapa', 'etapas.leido', 'etapas.aviso')
def ajuste(t, k): return sql(f"select data from agora_settings where tenant_id={t} and setting_key='{k}'")
def pon(t, k, v):
    if v: sql("replace into agora_settings(tenant_id,setting_key,data) values(%s,'%s','%s')" % (t, k, v.replace("\\", "\\\\").replace("'", "''")))
    else: sql(f"delete from agora_settings where tenant_id={t} and setting_key='{k}'")
def enciende(t, on):
    d = json.loads(ajuste(t, 'agencia.modulos') or '{"apagados":[],"conoce":[]}'); ap = [x for x in d['apagados'] if x != 'etapasPipeline'] + ([] if on else ['etapasPipeline'])
    pon(t, 'agencia.modulos', json.dumps({'apagados': ap, 'conoce': sorted(set(d.get('conoce', []) + ['etapasPipeline']))}))
def sin_cache(): sql("delete from agora_rate_limits"); time.sleep(1.2)
def worker(): subprocess.run(['php', os.path.join(os.path.dirname(os.path.abspath(__file__)), '../servidor/bin/worker.php'), '--max-jobs=3'], env={**os.environ, 'APP_ENV': 'development', 'AGORA_GHL_FAKE': 'http://127.0.0.1:8099'}, capture_output=True, timeout=50)
def carta(b, i): return next((dict(x, etapa=s['id']) for s in b['stages'] for x in s['items'] if x['id'] == i), None)
def abre(cx, ruta, w, h):
    pg = cx.new_page(); pg.set_viewport_size({'width': w, 'height': h}); pg.set_default_timeout(15000); pg.err = []; pg.on('pageerror', lambda e: pg.err.append(str(e)))
    pg.goto(B + ruta); pg.locator('#ag-entrada').wait_for(state='hidden', timeout=25000); return pg
def foto(pg, x):
    if F: pg.wait_for_timeout(500); pg.screenshot(path=f'{F}/{x}.png')
hoy = date.today(); dia = lambda k: (hoy + timedelta(days=k)).isoformat()
L = int(sql("select t.id from agora_tenants t left join agora_ghl_connections c on c.tenant_id=t.id where c.tenant_id is null and t.status='activa' limit 1") or 0)
antes = {(t, k): ajuste(t, k) for t in (1, L) for k in CLAVES}
def borra(): sql("delete from agora_etapas_hitos; delete from agora_etapas_cambios; delete from agora_jobs where kind='etapas.no_asistio'")
def rango(): h = date.today() + timedelta(days=1); return f"desde=2026-01-01&hasta={h}"
try:
    borra()
    with sync_playwright() as p:
        br = p.chromium.launch(executable_path='/opt/pw-browsers/chromium', args=['--no-sandbox'])
        a, s, e, e2, c = [entrar(br, x + '.asocim@agora.test') for x in ('admin', 'supervisor', 'ejecutivo1', 'ejecutivo2', 'consulta')]; du = entrar(br, 'duena@example.test', 'Clave-Local-2026!')
        for k in CLAVES[1:]: pon(1, k, '')
        enciende(1, False); st, b0 = api(a, 'board'); ok(st == 200 and 'etapas8' not in b0 and 'slug' not in b0['stages'][0], 'apagado: el tablero es el de siempre', b0)
        ok(api(a, 'etapas/resumen')[0] == 403 and api(du, 'etapas/mapa')[0] == 403, 'apagado: las rutas no existen, tampoco para la dueña')
        enciende(1, True); sin_cache(); st, b = api(a, 'board'); PID = b['pipelineId']; IDS = [x['id'] for x in b['stages'] if x['id']]
        ok(b['etapas8'] == {'ubicadas': 0, 'puedeConfigurar': True, 'conectada': True} and [x['name'] for x in b['stages']] == [x['name'] for x in b0['stages']], 'encendido: mismas etapas, sin renombrar ninguna', b['etapas8'])
        st, m = api(a, 'etapas/mapa'); ok(st == 200 and len(m['etapas']) == 8 and m['embudos'][0]['mapa'].get('s1') == 'nuevo' and not m['embudos'][0]['guardado'], 'propone equivalencias por el nombre', m)
        ok(api(s, 'etapas/mapa')[0] == 403 and api(e, 'etapas/aviso')[0] == 403 and api(e, 'etapas/mapa', 'PUT', {})[0] == 403, 'solo la administración configura')
        ok(api(a, 'etapas/mapa', 'PUT', {'embudo': PID, 'etapas': {'s1': 'nuevo', 's2': 'nuevo'}})[0] == 422 and api(a, 'etapas/mapa', 'PUT', {'embudo': PID, 'etapas': {'zz': 'nuevo'}})[0] == 422 and api(a, 'etapas/mapa', 'PUT', {'embudo': PID, 'etapas': {'s1': 'x'}})[0] == 422, 'rechaza repetidas, inventadas y desconocidas')
        ok(api(a, 'etapas/mapa', 'PUT', {'embudo': PID, 'etapas': {'s1': 'agendada', 's2': 'no_asistio', 's3': 'seguimiento'}})[0] == 200, 'guarda las equivalencias'); ok(api(a, 'etapas/mapa', 'DELETE')[0] == 405, 'método equivocado: 405')
        ok(sql("select count(*) from agora_etapas_cambios") == '0', 'definir las etapas no mueve ni anota nada')
        sin_cache(); b = api(a, 'board')[1]; x = next(i['id'] for g in b['stages'] for i in g['items']); X0 = carta(b, x); mover = lambda cx, a_, **k: api(cx, f'opportunity/edit?opportunityId={x}', 'POST', {'pipelineStageId': a_, 'requestId': os.urandom(16).hex(), **k})
        if X0['etapa'] != 's2': mover(a, 's2'); sin_cache()
        borra(); st, r = mover(a, 's1'); ok(st == 422 and 'fecha' in r['error'], 'a «Llamada agendada» sin fecha: se rechaza antes de tocar la cuenta', (st, r))
        ok(api(a, f'etapas/detalle?opportunityId={x}', 'POST', {'llamadaEn': 'mañana'})[0] == 422 and api(a, f'etapas/detalle?opportunityId={x}', 'POST', {'llamadaEn': '2026-02-31T10:00:00Z'})[0] == 422 and api(c, f'etapas/detalle?opportunityId={x}', 'POST', {'notas': 'x'})[0] == 403, 'fecha imposible y rol de consulta: rechazados')
        st, r = api(a, f'etapas/detalle?opportunityId={x}', 'POST', {'llamadaEn': '2027-01-05T15:00:00-04:00', 'notas': 'Prefiere <b>tarde</b>'}); ok(st == 200 and r['llamadaEn'] == '2027-01-05T19:00:00Z', 'guarda la llamada en hora universal', r)
        sin_cache(); st, r = mover(a, 's1', monetaryValue=0); ok(st == 422 and 'valor' in r['error'], 'sin valor, tampoco', (st, r))
        sin_cache(); st, r = mover(a, 's1', monetaryValue=900); ok(st == 200, 'con fecha y valor pasa', (st, r)); sin_cache()
        b = api(a, 'board')[1]; y = carta(b, x); ok(y['etapa'] == 's1' and y['llamadaEn'] and y['notas'].startswith('Prefiere'), 'el tablero trae la llamada y las notas', y)
        d = api(a, f'etapas/detalle?opportunityId={x}')[1]; ok([h['etapa'] for h in d['historial']] == ['Llamada agendada'] and d['historial'][0]['origen'] == 'usuario' and d['historial'][0]['por'], 'el historial dice quién la movió', d)
        ok(api(a, 'etapas/aviso')[1]['activo'] is False, 'el aviso nace apagado'); mover(a, 's2'); ok(sql("select count(*) from agora_jobs where kind='etapas.no_asistio'") == '0', 'apagado, «No asistió» no programa nada')
        ok(api(a, 'etapas/aviso', 'PUT', {'activo': True, 'canal': 'flujo', 'flujo': '', 'texto': ''})[0] == 422 and api(a, 'etapas/aviso', 'PUT', {'activo': True, 'canal': 'directo', 'flujo': '', 'texto': ' '})[0] == 422, 'no se enciende sin plantilla o sin mensaje')
        ok(api(a, 'etapas/aviso', 'PUT', {'activo': True, 'canal': 'directo', 'flujo': '', 'texto': 'Hola {nombre}, ¿la reprogramamos?'})[0] == 200, 'se enciende con mensaje')
        sin_cache(); mover(a, 's1'); sin_cache(); mover(a, 's2'); J = lambda: sql("select concat(status,'|',coalesce(last_error,'')) from agora_jobs where kind='etapas.no_asistio' order by id desc limit 1")
        ok(J() == 'queued|' and int(sql("select timestampdiff(second,utc_timestamp(),available_at) from agora_jobs where kind='etapas.no_asistio'")) > 540, 'queda programado a 10 minutos', J())
        sin_cache(); mover(a, 's1'); ok(J().startswith('cancelled'), 'si la mueven antes, se cancela', J())
        sin_cache(); mover(a, 's2'); sql("update agora_jobs set available_at=utc_timestamp() where status='queued' and kind='etapas.no_asistio'"); sin_cache(); worker()
        d = api(a, f'etapas/detalle?opportunityId={x}')[1]; ok(J().startswith('done') and d['historial'][0]['etapa'] == 'Seguimiento' and d['historial'][0]['origen'] == 'sistema' and 'WhatsApp' in d['historial'][0]['nota'], 'a los 10 minutos escribe y pasa a «Seguimiento»', (J(), d['historial'][:1]))
        n1 = sql("select count(*) from agora_etapas_cambios"); worker(); ok(sql("select count(*) from agora_etapas_cambios") == n1, 'no se repite')
        # movida fuera de Ágora
        sin_cache(); sql(f"update agora_etapas_hitos set etapa_id='s1',cambiada_en='2026-01-01' where oportunidad_id='{x}'"); api(a, 'board'); d = api(a, f'etapas/detalle?opportunityId={x}')[1]; ok(d['historial'][0]['origen'] == 'cuenta', 'lo que se movió fuera de Ágora queda anotado', d['historial'][:1])
        st, r = api(a, f'etapas/resumen?embudo={PID}&{rango()}'); ok(st == 200 and r['leads'] >= r['calificados'] >= r['agendadas'] and r['noAsistieron'] >= 1 and len(r['etapas']) == 8, 'el resumen cuadra', r)
        ok(api(a, f'etapas/resumen?embudo={PID}&desde=2026-13-01&hasta=x')[0] == 422, 'período inválido')
        dueno = sql(f"select coalesce(asignado_a,'') from agora_cuenta_oportunidades where ghl_id='{x}' and tenant_id=1"); vis = [api(q, f'etapas/detalle?opportunityId={x}')[0] for q in (e, e2)]; ok(404 in vis, 'un ejecutivo no abre las oportunidades de otro', (dueno, vis))
        rs = [api(q, f'etapas/resumen?embudo={PID}&{rango()}') for q in (e, e2)]; ok(all(q[0] == 200 and q[1]['leads'] < r['leads'] for q in rs), 'y su resumen cuenta solo las suyas', rs)
        # sin cuenta conectada
        if L:
            for k in CLAVES[1:]: pon(L, k, '')
            enciende(L, True); sql(f"""replace into agora_records(tenant_id,kind,uid,owner_id,label,status,period,data) values({L},'pipeline','et8p',1,'P','','','{{"name":"P","stages":[{{"id":"a","name":"Uno"}},{{"id":"b","name":"Calificado"}}]}}'),({L},'contact','et8c',1,'C','','','{{"name":"C"}}'),({L},'opportunity','et8o',1,'O','open','','{{"id":"et8o","name":"O","contactId":"et8c","pipelineId":"et8p","pipelineStageId":"b","status":"open","monetaryValue":0,"dateAdded":"2026-12-01T10:00:00+00:00"}}')""")
            ok(api(du, 'etapas/mapa', 'PUT', {'embudo': 'et8p', 'etapas': {'b': 'calificado'}}, L)[0] == 200, 'sin cuenta: se definen igual')
            ok(api(du, 'opportunity/edit?opportunityId=et8o', 'POST', {'pipelineStageId': 'b'}, L)[0] == 409 and api(du, 'etapas/detalle?opportunityId=et8o', 'POST', {'notas': 'Ok'}, L)[1]['notas'] == 'Ok', 'sin cuenta: no se mueven oportunidades, pero sí se anotan')
            q = api(du, f'etapas/resumen?embudo=et8p&{rango()}', t=L)[1]; ok(q['leads'] == 1 and q['calificados'] == 1 and q['agendadas'] == 0 and q['etapas'][2]['n'] == 1 and api(du, 'board?pipelineId=et8p', t=L)[1]['etapas8']['ubicadas'] == 1, 'sin cuenta: resumen y tablero', q)
        for w, h in ((1280, 800), (390, 844)):
            sin_cache(); sql(f"update agora_etapas_hitos set llamada_en=null where oportunidad_id='{x}'"); pg = abre(a, '/oportunidades', w, h); pg.wait_for_selector('.et8-cifra'); foto(pg, f'et8-{w}')
            ok(pg.evaluate("(()=>{const r=document.querySelector('.et8-resumen').getBoundingClientRect(),k=document.querySelector('.kanban').getBoundingClientRect();return r.top>=k.bottom})()"), f'{w}: el resumen va al final')
            ok(pg.evaluate("Math.max(...[...document.querySelectorAll('.et8-hoy i b')].map(b=>getComputedStyle(b).backgroundColor==='rgba(0, 0, 0, 0)'?0:b.offsetWidth))") > 100, f'{w}: las barras se dibujan')
            ok(pg.evaluate('document.documentElement.scrollWidth<=innerWidth+1'), f'{w}: sin desborde')
            if F: pg.locator('.et8-resumen').scroll_into_view_if_needed(); foto(pg, f'et8-res-{w}')
            pg.click('[data-et8-abrir=mapa]'); pg.wait_for_selector('.et8-mapa'); foto(pg, f'et8-mapa-{w}'); ok('Sin definir' in pg.inner_text('[data-et8-faltan]'), f'{w}: dice cuáles faltan'); pg.keyboard.press('Escape'); pg.wait_for_selector('.et8-mapa', state='detached')
            pg.click('[data-et8-abrir=aviso]'); pg.wait_for_selector('#layer [name=canal]'); foto(pg, f'et8-aviso-{w}'); pg.keyboard.press('Escape'); pg.wait_for_selector('#layer [name=canal]', state='detached')
            if w > 600: pg.drag_and_drop(f'[data-et8-mueve={x}] h3', '[data-et8-etapa=s1] .board-stage-h')
            else: pg.locator(f'[data-move={x}]').click(); pg.locator('[data-move-to=s1]').click()
            pg.wait_for_selector('[name=et8Llamada]'); ok('fecha' in pg.inner_text('.et8-pide'), f'{w}: pide la fecha en vez de fallar'); pg.wait_for_selector('.et8-historial li'); foto(pg, f'et8-form-{w}')
            pg.fill('[name=et8Llamada]', '2027-01-06T10:30'); pg.click('.opportunity-form [data-save]'); pg.wait_for_selector('.opportunity-form', state='detached'); pg.wait_for_selector('[data-et8-etapa=s1] .et8-dato'); ok('6 ene' in pg.inner_text(f'[data-et8-mueve={x}]') and not pg.err, f'{w}: queda en «Llamada agendada» con su fecha', pg.err)
            foto(pg, f'et8-fin-{w}'); sin_cache(); mover(a, 's3'); pg.close()
        sin_cache(); ok(api(a, f'etapas/detalle?opportunityId={x}', 'POST', {'llamadaEn': '2027-01-05T15:00:00Z'})[0] == 200 and mover(a, X0['etapa'], monetaryValue=X0['monetaryValue'] or 150)[0] == 200, 'la tarjeta de prueba vuelve a su sitio')
        enciende(1, False); pg = abre(a, '/oportunidades', 1280, 800); pg.wait_for_selector('.kanban'); ok(not pg.query_selector('[class*=et8]') and not pg.err, 'al apagarlo, Oportunidades vuelve a ser la de siempre')
finally:
    borra(); sql("delete from agora_records where uid in('et8p','et8c','et8o')")
    for (t, k), v in antes.items():
        if t: pon(t, k, v)
print(n, 'comprobaciones')
