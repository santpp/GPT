#!/usr/bin/env python3
# © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt.
"""2.48.0 · Buzón de comunicados y Agenda del equipo (pantalla), en escritorio (1280) y teléfono (390):
apagados = no aparecen; encendidos = en el grupo «Comunicación interna», botón del Buzón con contador en la barra,
publicar (escapado), leer (baja el contador), crear una reunión con invitados y responderla desde el aviso; sin desbordes ni errores."""
import json, os, subprocess, time
from playwright.sync_api import sync_playwright

B = os.environ.get('TEST_B', 'http://127.0.0.1:8090')
DB = os.environ.get('TEST_DB_CMD', 'mysql --socket=/tmp/mdb/run/mysql.sock agora_erp -N').split()
SHOTS = os.environ.get('SHOTS', '')
CLAVE = 'Agora-Pruebas-2026!'
fallos = []
def ok(c, m, extra=''):
    print(('OK   ' if c else 'FALLA') + ' ' + m + ('' if c else f' · {extra}'))
    if not c: fallos.append(m)
def sql(q): return subprocess.run(DB + ['-e', q], capture_output=True, text=True, check=True).stdout.strip()
def limpiar():
    sql("delete d from agora_comunicado_dest d join agora_comunicados c on c.id=d.comunicado_id where c.tenant_id=1"); sql("delete from agora_comunicados where tenant_id=1")
    sql("delete i from agora_reunion_invitados i join agora_reuniones r on r.id=i.reunion_id where r.tenant_id=1"); sql("delete from agora_reuniones where tenant_id=1")
    sql("delete from agora_notifications where tipo in ('buzon','agenda')"); sql("delete from agora_rate_limits")
def modulos(on):
    s = sql("select data from agora_settings where tenant_id=1 and setting_key='agencia.modulos'")
    d = json.loads(s) if s else {'apagados': []}
    ap = [x for x in d.get('apagados', []) if x not in ('buzon', 'agenda')] + ([] if on else ['buzon', 'agenda'])
    sql("insert into agora_settings(tenant_id,setting_key,data) values(1,'agencia.modulos','" + json.dumps({'apagados': ap, 'conoce': ['comunicacion', 'buzon', 'agenda']}) + "') on duplicate key update data=values(data)")
def entrar(pg, correo, clave=None):
    sql("delete from agora_rate_limits")
    pg.errs = []; pg.on('pageerror', lambda e: pg.errs.append(str(e)))
    pg.goto(B + '/entrar'); pg.wait_for_timeout(1200)
    pg.locator('input').first.fill(correo); pg.locator('input[type=password]').fill(clave or CLAVE); pg.keyboard.press('Enter'); pg.wait_for_timeout(3000)
    pg.evaluate("()=>{try{sessionStorage.setItem('agora.push.preguntado','1');sessionStorage.setItem('agora.bio.preguntado','1');localStorage.setItem('agora.instalar.no','1')}catch{}}")
def sin_desborde(pg): return pg.evaluate("document.documentElement.scrollWidth<=innerWidth+1")
def foto(pg, n):
    if SHOTS: pg.screenshot(path=os.path.join(SHOTS, n + '.png'))
def sin_textos_raros(pg):
    t = pg.inner_text('main')
    return not any(x in t for x in ('undefined', 'null', 'NaN', '[object'))

import urllib.request
try: urllib.request.urlopen(B + '/api/health', timeout=30).read()  # aplica la migración 031 si falta
except Exception: pass
antes = sql("select data from agora_settings where tenant_id=1 and setting_key='agencia.modulos'")
limpiar()
try:
    with sync_playwright() as pw:
        br = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH', '/opt/pw-browsers/chromium'), args=['--no-sandbox'])
        def ctx(w, h, movil=False):
            c = br.new_context(viewport={'width': w, 'height': h}, is_mobile=movil, has_touch=movil, service_workers='block')
            c.add_init_script("try{localStorage.setItem('agora.tutorial.auto','0')}catch(e){}")
            return c
        # 1. Apagados: no existen
        modulos(False)
        pg = ctx(1280, 800).new_page(); entrar(pg, 'admin.asocim@agora.test')
        ok(pg.locator('#b-buzon').count() == 0, 'apagado: sin botón del Buzón en la barra')
        pg.goto(B + '/buzon'); pg.wait_for_timeout(2000)
        ok('no está activo' in pg.inner_text('main'), 'apagado: /buzon explica que la agencia lo enciende', pg.inner_text('main')[:200])
        pg.context.close()

        # 2. Encendidos: administración publica (escritorio)
        modulos(True)
        a = ctx(1280, 800).new_page(); entrar(a, 'admin.asocim@agora.test')
        a.goto(B + '/modulos/comunicacion'); a.wait_for_timeout(2500)
        t = a.inner_text('main')
        ok('Buzón de comunicados' in t and 'Agenda del equipo' in t, 'el grupo «Comunicación interna» muestra Buzón y Agenda', t[:300])
        ok(a.locator('#b-buzon').count() == 1, 'botón del Buzón en la barra')
        a.goto(B + '/buzon'); a.wait_for_selector('[data-bz-raiz]', timeout=15000); a.wait_for_timeout(500)
        ok('Tu buzón está al día' in a.inner_text('main'), 'vacío: «Tu buzón está al día»', a.inner_text('main')[:200])
        a.locator('.mod-h [data-bz-nuevo]').click(); a.wait_for_timeout(500)
        a.locator('[data-bz-form] [type=submit]').click(); a.wait_for_timeout(300)
        ok('Escribe un título' in a.locator('.fld-err').inner_text(), 'sin título: avisa antes de enviar')
        a.fill('[name=titulo]', 'Cierre <b>de mes</b>'); a.fill('[name=cuerpo]', 'Carguen las ventas antes del viernes.\nGracias.')
        a.check('[name=alta]'); foto(a, 'buzon-nuevo-1280')
        a.locator('[data-bz-form] [type=submit]').click(); a.wait_for_timeout(1800)
        t = a.inner_text('main')
        ok('Cierre <b>de mes</b>' in t and 'Leído por 0 de' in t, 'publicado: aparece en Enviados, escapado y con lecturas', t[:400])
        ok(a.locator('.bz-it b').count() == 0, 'el HTML del título no se interpreta')
        foto(a, 'buzon-enviados-1280')

        # 3. El ejecutivo lo recibe (teléfono): contador, lectura, sin desborde
        e = ctx(390, 844, True).new_page(); entrar(e, 'ejecutivo1.asocim@agora.test')
        e.goto(B + '/inicio'); e.wait_for_timeout(4500)
        n = e.locator('#b-buzon [data-buzon-n]')
        ok(n.count() == 1 and n.is_visible() and n.inner_text() == '1', 'el botón del Buzón muestra 1 sin leer', n.count() and n.inner_text())
        e.locator('#b-buzon').click(); e.wait_for_selector('[data-bz-raiz]', timeout=15000); e.wait_for_timeout(600)
        ok(e.locator('.bz-it.is-nuevo').count() == 1 and e.locator('[data-seg="bz"]').count() == 0, 'el ejecutivo lo ve como nuevo y sin pestaña Enviados')
        ok(sin_desborde(e), 'Buzón a 390 px sin desborde'); foto(e, 'buzon-390')
        e.locator('.bz-it').first.click(); e.wait_for_timeout(1500)
        ok('Carguen las ventas' in e.locator('.modal').inner_text() and e.locator('.modal [data-bz-retirar]').count() == 0, 'abre el comunicado completo, sin «Retirar»')
        foto(e, 'buzon-leer-390')
        e.keyboard.press('Escape'); e.wait_for_timeout(400)
        ok(e.locator('.bz-it.is-nuevo').count() == 0 and not e.locator('#b-buzon [data-buzon-n]').is_visible(), 'al leerlo deja de ser nuevo y se apaga el contador')
        ok(sql("select count(*) from agora_comunicado_dest d join agora_comunicados c on c.id=d.comunicado_id where c.tenant_id=1 and d.user_id=4 and d.leido_at is not null") == '1', 'queda leído en el servidor')

        # 4. Agenda: crear una reunión con invitados (escritorio)
        a.goto(B + '/agenda'); a.wait_for_selector('[data-ag-raiz]', timeout=15000); a.wait_for_timeout(500)
        ok(a.locator('.ag-dia').count() == 7 and a.locator('.ag-dia.is-hoy').count() == 1, 'semana de 7 días con hoy marcado')
        foto(a, 'agenda-vacia-1280')
        a.locator('.mod-h [data-ag-nueva]').click(); a.wait_for_timeout(500)
        a.fill('.modal [name=titulo]', 'Revisión <i>semanal</i>')
        a.locator('.modal [name=inv]').first.check()
        a.fill('.modal [name=hf]', a.input_value('.modal [name=hi]'))
        a.locator('.modal [type=submit]').click(); a.wait_for_timeout(300)
        ok('terminar después' in a.locator('.modal .fld-err').inner_text(), 'misma hora de inicio y fin: avisa antes de enviar')
        a.evaluate("()=>{const f=document.querySelector('.modal form');const [h,m]=f.hi.value.split(':').map(Number);const d=new Date(2000,0,1,h,m+45);f.hf.value=String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0')}")
        a.fill('.modal [name=enlace]', 'https://meet.example/abc'); foto(a, 'agenda-nueva-1280')
        a.locator('.modal [type=submit]').click(); a.wait_for_timeout(2000)
        rid = sql("select id from agora_reuniones where tenant_id=1 order by id desc limit 1")
        ok(rid != '' and sql(f"select count(*) from agora_reunion_invitados where reunion_id={rid}") == '1', 'la reunión se guarda con su invitado', rid)
        chip = a.locator(f'[data-ag="{rid}"]')
        if chip.count() == 0:  # la reunión cae en la semana siguiente (p. ej. domingo a última hora)
            a.locator('[data-ag-mover="1"]').click(); a.wait_for_timeout(1500); chip = a.locator(f'[data-ag="{rid}"]')
        ok(chip.count() == 1 and 'Revisión <i>semanal</i>' in chip.inner_text(), 'aparece en la semana, escapada')
        foto(a, 'agenda-semana-1280')
        a.locator('[data-seg="ag"] [data-v="proximas"]').click(); a.wait_for_timeout(1500)
        ok(a.locator(f'.ag-prox [data-ag="{rid}"]').count() == 1, 'Próximas la lista')
        ok(sin_textos_raros(a) and not a.errs, 'Agenda sin textos raros ni errores de pantalla', a.errs)

        # 5. El invitado la abre desde el aviso y responde (teléfono)
        inv = sql(f"select user_id from agora_reunion_invitados where reunion_id={rid}")
        correo = sql(f"select email from agora_users where id={inv}")
        e.context.close(); e = ctx(390, 844, True).new_page(); entrar(e, correo)
        e.goto(B + f'/agenda/{rid}'); e.wait_for_timeout(3500)
        m = e.locator('.modal')
        ok(m.count() == 1 and 'Unirse a la reunión' in m.inner_text() and 'Sin responder' in m.inner_text(), 'el aviso abre la reunión con su enlace', m.count() and m.inner_text()[:300])
        foto(e, 'agenda-detalle-390')
        e.locator('.modal [data-ag-resp="si"]').click(); e.wait_for_timeout(2000)
        ok(sql(f"select respuesta from agora_reunion_invitados where reunion_id={rid}") == 'si', 'confirma su asistencia')
        ok(sin_desborde(e), 'Agenda a 390 px sin desborde'); foto(e, 'agenda-390')
        ok(e.locator('[data-ag-nueva]').count() >= 1, 'el ejecutivo también puede crear reuniones')
        ok(not e.errs and not a.errs, 'sin errores de pantalla', (a.errs, e.errs))
        br.close()
finally:
    limpiar()
    if antes: sql("update agora_settings set data='" + antes.replace("'", "''") + "' where tenant_id=1 and setting_key='agencia.modulos'")
    else: sql("delete from agora_settings where tenant_id=1 and setting_key='agencia.modulos'")

print('\n' + ('TODO BIEN' if not fallos else f'{len(fallos)} FALLAS'))
raise SystemExit(1 if fallos else 0)
