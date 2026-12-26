#!/usr/bin/env python3
# © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt.
"""Agora New App 2.50.4 · Motor de notificaciones: la revisión de mensajes nuevos guarda su marca al terminar.
Antes se guardaba «revisado hasta ahora» antes de procesar: si la pasada fallaba a mitad, lo que faltaba no se avisaba nunca.
Se simula el fallo quitando un momento la tabla del estado de cada conversación.
Barra de arriba: en escritorio mediano la tasa del día y el selector de mes no se montan sobre la ubicación.
Requiere la base local y la API en :8090. Uso: python3 tests/fixes-2504.py"""
import json, os, subprocess, sys, time
SRV = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'servidor')
fallas = 0
def ok(c, m):
    global fallas
    print(('PASS ' if c else 'FALLA: ') + m)
    if not c: fallas += 1
def db(q): return subprocess.run(['mysql', '--socket=/tmp/mdb/run/mysql.sock', '-N', '-r', 'agora_erp', '-e', q], capture_output=True, text=True).stdout.strip()
T = int(db("select id from ghl_connections order by id limit 1") or 1)  # la conversación del índice necesita una conexión real
ANTES = db(f"select data from agora_settings where tenant_id={T} and setting_key='notif.mensajes'")
PHP = r'''require $argv[1].'/bootstrap.php';$db=new \Agora\Core\DB($config['db']);
try{echo \Agora\Services\Notificaciones::mensajes($db,null,(int)$argv[2]);}catch(\Throwable $e){echo 'error';}'''
def revisar(): return subprocess.run(['php', '-r', PHP, SRV, str(T)], capture_output=True, text=True).stdout.strip()
def marca(): return json.loads(db(f"select data from agora_settings where tenant_id={T} and setting_key='notif.mensajes'") or '{}').get('revisado')
viejo = int(time.time()) - 600
def limpiar():
    db(f"delete from conversation_index where connection_id={T} and conversation_id='c2504'; delete from agora_notif_conversaciones where tenant_id={T} and conversation_id='c2504'; delete from agora_notifications where clave like 'msg:c2504:%'")
try:
    limpiar()
    db(f"replace into agora_settings(tenant_id,setting_key,data) values({T},'notif.mensajes','{{\"ms\":1,\"revisado\":{viejo}}}')")
    p = json.dumps({'lastMessageDate': int(time.time() * 1000), 'unreadCount': 1, 'lastMessageDirection': 'inbound', 'contactName': 'Prueba 2504', 'lastMessageBody': 'Hola'})
    db(f"insert into conversation_index(connection_id,conversation_id,payload,content_changed_at) values({T},'c2504','{p}',now(3))")
    db("rename table agora_notif_conversaciones to agora_notif_conversaciones_2504")
    r = revisar()
    db("rename table agora_notif_conversaciones_2504 to agora_notif_conversaciones")
    ok(r == 'error', f'la pasada falla a mitad ({r})')
    ok(marca() == viejo, 'si falla a mitad, la marca no avanza y lo pendiente se revisa en la pasada siguiente')
    r = revisar()
    ok(r.isdigit() and (marca() or 0) > viejo, f'sin fallo, la pasada termina y la marca avanza ({r})')
    ok(db(f"select unread from agora_notif_conversaciones where tenant_id={T} and conversation_id='c2504'") == '1', 'la conversación quedó revisada')
    src = open(os.path.join(SRV, 'app', 'src', 'Services', 'Notificaciones.php'), encoding='utf-8').read()
    ok("catch(\\Throwable){}" not in src.split('function aRoles')[1].split('function aDuenos')[0], 'un aviso a roles que no se guarda queda en el registro de errores')
finally:
    if db("show tables like 'agora_notif_conversaciones_2504'"): db("rename table agora_notif_conversaciones_2504 to agora_notif_conversaciones")
    limpiar()
    if ANTES: db(f"replace into agora_settings(tenant_id,setting_key,data) values({T},'notif.mensajes','{ANTES}')")
    else: db(f"delete from agora_settings where tenant_id={T} and setting_key='notif.mensajes'")
# ---- barra de arriba (2.50.4)
from playwright.sync_api import sync_playwright
B = 'http://127.0.0.1:8090'
MIDE = """(()=>{const r=s=>{const e=document.querySelector(s);if(!e||!e.offsetWidth)return null;const b=e.getBoundingClientRect();return [b.left,b.right]};
 const m=document.querySelector('.tb-mid');const cs=[...document.querySelectorAll('.crumb,.crumb-here')].filter(e=>e.offsetWidth).map(e=>e.getBoundingClientRect());return {crumb:cs.length?[cs[0].left,cs[cs.length-1].right]:[0,0],mid:r('.tb-mid'),tasa:r('#tb-tasa'),per:r('.tb-mid .per'),sale:m.scrollWidth>m.clientWidth+1,nombre:!!document.querySelector('.tb-tasa-k')?.offsetWidth}})()"""
with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path='/opt/pw-browsers/chromium', args=['--no-sandbox'])
    for w in (1201, 1280, 1440):
        db('delete from agora_rate_limits')
        ctx = br.new_context(viewport={'width': w, 'height': 800}, service_workers='block'); pg = ctx.new_page()
        pg.goto(B + '/entrar'); pg.wait_for_selector('#lg-mail', timeout=20000)
        pg.fill('#lg-mail', 'admin.asocim@agora.test'); pg.fill('#lg-pw', 'Agora-Pruebas-2026!'); pg.keyboard.press('Enter'); pg.wait_for_timeout(4500)
        pg.goto(B + '/gastos'); pg.wait_for_selector('.tb-mid .per', timeout=20000); pg.wait_for_timeout(1500)
        d = pg.evaluate(MIDE)
        ok(d['tasa'] is not None and not d['sale'] and d['tasa'][0] >= d['mid'][0] - 1 and d['crumb'][1] <= d['tasa'][0], f'{w}px: tasa y selector de mes caben sin montarse sobre la ubicación')
        ok(d['nombre'] == (w > 1360), f'{w}px: el nombre de la tasa {"se ve" if w > 1360 else "se esconde y queda la cifra"}')
        pg.goto(B + '/centro'); pg.wait_for_selector('#tb-tasa', timeout=20000); pg.wait_for_timeout(1500)
        ok(pg.evaluate(MIDE)['nombre'], f'{w}px: en el Inicio (sin selector de mes) la tasa lleva su nombre')
        ctx.close()
    br.close()
print('BIEN' if not fallas else f'{fallas} FALLAS')
sys.exit(1 if fallas else 0)
