#!/usr/bin/env python3
# © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt.
"""2.47.0 · Cabecera: «Buscar · Ctrl F» abre el buscador de Ágora en lugar del de Chrome (la segunda pulsación lo cierra y deja
pasar la búsqueda del navegador); ícono Mensajes con su contador cuando la subcuenta tiene Comunicación interna; sin selector
de moneda ni Ctrl K. Escritorio (1280) y teléfono (390)."""
import json, os, subprocess, sys
from playwright.sync_api import sync_playwright

B = os.environ.get('TEST_BASE_URL', 'http://127.0.0.1:8090')
DB = os.environ.get('TEST_DB_CMD', 'mysql --socket=/tmp/mdb/run/mysql.sock agora_erp -N').split()
SHOTS = os.environ.get('SHOTS', '')
CLAVE = 'Agora-Pruebas-2026!'
fallos = []
def ok(c, m, extra=''):
    print(('OK   ' if c else 'FALLA') + ' ' + m + ('' if c else f' · {extra}'))
    if not c: fallos.append(m)
def sql(q): return subprocess.run(DB + ['-e', q], capture_output=True, text=True, check=True).stdout.strip()
def modulo(on):
    s = sql("select data from agora_settings where tenant_id=1 and setting_key='agencia.modulos'")
    d = json.loads(s) if s else {'apagados': []}
    ap = [x for x in d.get('apagados', []) if x != 'comunicacion'] + ([] if on else ['comunicacion'])
    d.update({'apagados': ap, 'conoce': sorted(set(d.get('conoce', [])) | {'comunicacion'})})
    sql("insert into agora_settings(tenant_id,setting_key,data) values(1,'agencia.modulos','" + json.dumps(d) + "') on duplicate key update data=values(data)")
def entrar(pg, correo):
    sql("delete from agora_rate_limits")
    pg.errs = []; pg.on('pageerror', lambda e: pg.errs.append(str(e)))
    pg.add_init_script("try{sessionStorage.setItem('agora.push.preguntado','1');sessionStorage.setItem('agora.bio.preguntado','1');localStorage.setItem('agora.instalar.no','1')}catch{}")
    pg.goto(B + '/entrar'); pg.wait_for_timeout(1200)
    pg.locator('input').first.fill(correo); pg.locator('input[type=password]').fill(CLAVE); pg.keyboard.press('Enter'); pg.wait_for_timeout(3500)

uid = lambda c: sql(f"select id from agora_users where email='{c}'")
antes = sql("select data from agora_settings where tenant_id=1 and setting_key='agencia.modulos'")
canal = None
try:
    a, e2 = uid('admin.asocim@agora.test'), uid('ejecutivo2.asocim@agora.test')
    clave = 'dm:' + ':'.join(sorted([a, e2], key=int))
    sql(f"delete from agora_chat_canales where tenant_id=1 and clave='{clave}'")
    sql(f"insert into agora_chat_canales(tenant_id,tipo,clave,creado_por) values(1,'directo','{clave}',{e2})")
    canal = sql(f"select id from agora_chat_canales where tenant_id=1 and clave='{clave}'")
    sql(f"insert into agora_chat_miembros(canal_id,user_id) values({canal},{a}),({canal},{e2})")
    sql(f"insert into agora_chat_mensajes(canal_id,user_id,texto) values({canal},{e2},'Prueba de la cabecera'),({canal},{e2},'Otro')")
    sql(f"update agora_chat_canales set ultimo_id=(select max(id) from agora_chat_mensajes where canal_id={canal}) where id={canal}")
    with sync_playwright() as pw:
        br = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH', '/opt/pw-browsers/chromium'), args=['--no-sandbox'])
        modulo(True)
        pg = br.new_page(viewport={'width': 1280, 'height': 800}); entrar(pg, 'admin.asocim@agora.test')
        ok(pg.locator('#b-search').is_visible(), 'escritorio: botón Buscar a la vista')
        ok('F' in pg.locator('#b-search kbd').inner_text() and 'K' not in pg.locator('#tb').inner_text(), 'el atajo dice F, no K')
        msj = pg.locator('#b-msj')
        ok(msj.is_visible(), 'ícono Mensajes con el módulo encendido')
        n = msj.locator('.notif-n')
        ok(n.is_visible() and n.inner_text().strip() == '2', 'contador de Mensajes = 2', n.inner_text())
        ok(not pg.locator('#tb select, #tb [data-moneda]').count(), 'sin selector de moneda en la cabecera')
        if SHOTS: pg.screenshot(path=f'{SHOTS}/cabecera-escritorio.png', clip={'x': 0, 'y': 0, 'width': 1280, 'height': 90})
        pg.keyboard.press('Control+f'); pg.wait_for_timeout(400)
        ok(pg.locator('.cmdk-in input').is_visible(), 'Ctrl F abre el buscador de Ágora')
        ok(pg.evaluate("document.activeElement?.matches('.cmdk-in input')"), 'el foco queda en el buscador')
        pg.keyboard.press('Control+f'); pg.wait_for_timeout(300)
        ok(not pg.locator('.cmdk-in').count(), 'la segunda pulsación lo cierra (pasa al buscador del navegador)')
        pg.locator('#b-search').click(); pg.wait_for_timeout(300)
        ok(pg.locator('.cmdk-in').count() == 1, 'el botón Buscar abre el mismo buscador'); pg.keyboard.press('Escape'); pg.wait_for_timeout(300)
        msj.click(); pg.wait_for_timeout(1500)
        ok('/comunicacion' in pg.url, 'Mensajes abre Comunicación interna', pg.url)
        pg.locator(f'[data-chi-abrir="{canal}"]').first.click(); pg.wait_for_timeout(1500)
        ok(not n.is_visible(), 'al leer, el contador se apaga')
        ok(not pg.errs, 'sin errores de la pantalla (escritorio)', pg.errs)
        pg.close()
        pg = br.new_page(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True); entrar(pg, 'ejecutivo2.asocim@agora.test')
        ok(not pg.locator('#b-search').is_visible(), 'teléfono: sin botón Buscar (no cabe)')
        ok(pg.locator('#b-msj').is_visible(), 'teléfono: ícono Mensajes a la vista')
        ok(pg.evaluate("document.documentElement.scrollWidth<=innerWidth+1"), 'teléfono: la cabecera no se desborda')
        if SHOTS: pg.screenshot(path=f'{SHOTS}/cabecera-telefono.png', clip={'x': 0, 'y': 0, 'width': 390, 'height': 80})
        pg.close()
        modulo(False)
        pg = br.new_page(viewport={'width': 1280, 'height': 800}); entrar(pg, 'admin.asocim@agora.test')
        ok(not pg.locator('#b-msj').count(), 'módulo apagado: sin ícono Mensajes')
        ok(pg.locator('#b-search').is_visible(), 'módulo apagado: Buscar sigue')
        br.close()
finally:
    if canal:
        sql(f"delete from agora_chat_mensajes where canal_id={canal}"); sql(f"delete from agora_chat_miembros where canal_id={canal}"); sql(f"delete from agora_chat_canales where id={canal}")
    if antes: sql("update agora_settings set data='" + antes.replace("'", "''") + "' where tenant_id=1 and setting_key='agencia.modulos'")
    else: sql("delete from agora_settings where tenant_id=1 and setting_key='agencia.modulos'")
print('Todo en orden' if not fallos else f'{len(fallos)} fallas'); sys.exit(1 if fallos else 0)
