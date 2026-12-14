#!/usr/bin/env python3
# © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt.
"""2.46.63 · Comunicación interna (pantalla), en escritorio (1280) y teléfono (390):
apagado = «Próximamente» como antes; encendido = módulo real en el Inicio, el menú lateral y el menú Inicio; Enter envía,
el texto se muestra escapado, la otra persona ve el contador y el aviso abre el canal; en el teléfono, lista → chat → volver sin desbordes."""
import json, os, re, subprocess, sys, time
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
def limpiar():
    sql("delete m from agora_chat_mensajes m join agora_chat_canales c on c.id=m.canal_id where c.tenant_id=1")
    sql("delete mi from agora_chat_miembros mi join agora_chat_canales c on c.id=mi.canal_id where c.tenant_id=1")
    sql("delete h from agora_chat_historial h left join agora_chat_mensajes m on m.id=h.mensaje_id where m.id is null")
    sql("delete from agora_chat_revisiones where tenant_id=1")
    sql("delete from agora_chat_canales where tenant_id=1"); sql("delete from agora_notifications where tipo='chat'"); sql("delete from agora_rate_limits")
def modulo(on):
    s = sql("select data from agora_settings where tenant_id=1 and setting_key='agencia.modulos'")
    d = json.loads(s) if s else {'apagados': []}
    ap = [x for x in d.get('apagados', []) if x != 'comunicacion'] + ([] if on else ['comunicacion'])
    sql("insert into agora_settings(tenant_id,setting_key,data) values(1,'agencia.modulos','" + json.dumps({'apagados': ap, 'conoce': ['comunicacion']}) + "') on duplicate key update data=values(data)")
def entrar(pg, correo, clave=None):
    sql("delete from agora_rate_limits")
    pg.errs = []; pg.on('pageerror', lambda e: pg.errs.append(str(e)))
    pg.goto(B + '/entrar'); pg.wait_for_timeout(1200)
    pg.locator('input').first.fill(correo); pg.locator('input[type=password]').fill(clave or CLAVE); pg.keyboard.press('Enter'); pg.wait_for_timeout(3000)
    pg.evaluate("()=>{try{sessionStorage.setItem('agora.push.preguntado','1');sessionStorage.setItem('agora.bio.preguntado','1');localStorage.setItem('agora.instalar.no','1')}catch{}}")
def sin_desborde(pg): return pg.evaluate("document.documentElement.scrollWidth<=innerWidth+1")

antes = sql("select data from agora_settings where tenant_id=1 and setting_key='agencia.modulos'")
limpiar()
try:
    with sync_playwright() as pw:
        br = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH', '/opt/pw-browsers/chromium'), args=['--no-sandbox'])
        def ctx(w, h, movil=False):
            c = br.new_context(viewport={'width': w, 'height': h}, is_mobile=movil, has_touch=movil, service_workers='block')
            c.add_init_script("try{localStorage.setItem('agora.tutorial.auto','0')}catch(e){}")
            return c
        # 1. Apagado: sigue el «Próximamente» de siempre
        modulo(False)
        pg = ctx(1280, 800).new_page(); entrar(pg, 'ejecutivo1.asocim@agora.test')
        pg.goto(B + '/centro'); pg.wait_for_timeout(2500)
        ok(pg.locator('.mod-tile-prox').count() == 1, 'apagado: el Inicio muestra «Comunicación interna · Próximamente»')
        pg.goto(B + '/comunicacion'); pg.wait_for_timeout(2000)
        ok('no está activo' in pg.inner_text('main'), 'apagado: /comunicacion explica que la agencia lo enciende', pg.inner_text('main')[:200])
        pg.context.close()

        # 2. Encendido, escritorio
        modulo(True)
        c1 = ctx(1280, 800); a = c1.new_page(); entrar(a, 'ejecutivo1.asocim@agora.test')
        a.goto(B + '/centro'); a.wait_for_timeout(2500)
        ok(a.locator('.mod-tile-prox').count() == 0 and a.locator('.mod-tile', has_text='Comunicación interna').count() == 1, 'encendido: tarjeta real en el Inicio, sin «Próximamente»')
        a.goto(B + '/comunicacion'); a.wait_for_selector('[data-chi]', timeout=15000); a.wait_for_timeout(800)
        ok(a.locator('.chi-it.is-on', has_text='General').count() == 1, 'escritorio: abre General de entrada')
        txt = a.locator('[data-chi-txt]'); txt.fill('<img src=x onerror=window.__xss=1> hola https://agoradigital.app/x'); txt.press('Enter')
        a.wait_for_selector('.chi-m.is-mio', timeout=8000)
        b = a.locator('.chi-m.is-mio .chi-tx').last
        ok('<img src=x' in b.inner_text() and a.evaluate('window.__xss') is None and b.locator('a[href="https://agoradigital.app/x"]').count() == 1,
           'Enter envía, el texto sale escapado y el enlace https se puede tocar')
        ok(txt.input_value() == '', 'el cuadro queda vacío tras enviar')
        txt.fill('línea 1'); txt.press('Shift+Enter'); txt.type('línea 2')
        ok(txt.input_value() == 'línea 1\nlínea 2', 'Mayús + Enter agrega una línea sin enviar', txt.input_value())
        txt.press('Enter'); a.wait_for_timeout(1200)
        ok(a.locator('.chi-m.is-mio').count() == 2, 'segundo mensaje enviado')
        if SHOTS: a.screenshot(path=f'{SHOTS}/comunicacion-escritorio.png')

        # 3. La otra persona: contador, aviso en la campana y el aviso abre el canal
        c2 = ctx(1280, 800); e2 = c2.new_page(); entrar(e2, 'ejecutivo2.asocim@agora.test')
        n = sql("select enlace from agora_notifications where tipo='chat' and user_id=5 and leida_at is null")
        ok(n.startswith('/comunicacion/'), 'el ejecutivo 2 tiene el aviso en la campana', n)
        e2.goto(B + n); e2.wait_for_selector('[data-chi-msgs] .chi-m', timeout=15000); e2.wait_for_timeout(1500)
        ok(e2.locator('.chi-m:not(.is-mio)').count() == 2 and e2.locator('.chi-it.is-on', has_text='General').count() == 1, 'el aviso abre el canal con los mensajes del equipo')
        hasta = time.time() + 8
        while time.time() < hasta and sql("select count(*) from agora_notifications where tipo='chat' and user_id=5 and leida_at is null") != '0': time.sleep(.5)
        ok(sql("select count(*) from agora_notifications where tipo='chat' and user_id=5 and leida_at is null") == '0', 'al verlo, el aviso queda leído')
        # Respuesta en vivo: el ejecutivo 1 la recibe sin recargar
        e2.locator('[data-chi-txt]').fill('Recibido'); e2.locator('[data-chi-txt]').press('Enter')
        a.wait_for_selector('.chi-m:not(.is-mio) .chi-tx:has-text("Recibido")', timeout=12000)
        ok(True, 'la respuesta llega sola en menos de 12 s (consulta cada 4 s)')
        # Editar y borrar lo propio
        a.locator('[data-chi-mas]').last.click(); a.locator('[data-chi-editar]').last.click(); a.fill('[data-chi-ed]', 'línea corregida'); a.click('[data-chi-ed-ok]'); a.wait_for_timeout(800)
        ok(a.locator('.chi-m.is-mio .chi-tx').last.inner_text() == 'línea corregida' and a.locator('.chi-ed').count() >= 1, 'editar lo propio marca «editado»')
        a.locator('[data-chi-mas]').first.click(); a.locator('[data-chi-borrar]').first.click(); a.click('[data-chi-del-ok]'); a.wait_for_timeout(800)
        ok(a.locator('.chi-b.is-borrado', has_text='Mensaje eliminado').count() == 1, 'eliminar deja «Mensaje eliminado»')
        # Directo
        a.click('[data-chi-directo]'); a.fill('[data-chi-buscar]', 'oscar')
        vis = a.locator('.chi-personas li:not([hidden])')
        ok(vis.count() >= 1, 'el buscador de personas filtra', vis.count())
        vis.first.locator('input').check(); a.click('[data-chi-dm-ok]'); a.wait_for_timeout(1200)
        ok(a.locator('.chi-chat-t small', has_text='Mensaje directo').count() == 1, 'abre el mensaje directo')
        a.locator('[data-chi-txt]').fill('Solo para ti'); a.locator('[data-chi-txt]').press('Enter'); a.wait_for_timeout(800)
        e2.wait_for_selector('.chi-it.is-new:has-text("Paola")', timeout=12000)
        ok(True, 'el directo aparece en la lista del otro con su contador')
        # Sin «null», «undefined» ni nombres técnicos
        t = a.inner_text('main') + e2.inner_text('main')
        ok(not re.search(r'\bundefined\b|\bnull\b|GoHighLevel|HighLevel|LeadConnector', t), 'sin textos técnicos en pantalla')
        # Administración no ve el directo
        c3 = ctx(1280, 800); ad = c3.new_page(); entrar(ad, 'admin.asocim@agora.test')
        ad.goto(B + '/comunicacion'); ad.wait_for_selector('[data-chi]', timeout=15000)
        ok('Solo para ti' not in ad.inner_text('main') and ad.locator('[data-chi-canal]').count() == 1, 'administración no ve directos ajenos y sí puede crear canales')
        ok(a.locator('[data-chi-canal]').count() == 0, 'el ejecutivo no ve «Canal»')
        c3.close()

        # 3b. Dueña: revisión de un directo en solo lectura, con motivo y bitácora
        c4 = ctx(1280, 800); du = c4.new_page(); entrar(du, 'duena@example.test', 'Clave-Local-2026!')
        du.evaluate("async id=>{await fetch('/api/workspace/active',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({connectionId:id})});localStorage.setItem('agora-connection',String(id))}", 1)
        du.goto(B + '/comunicacion'); du.wait_for_selector('[data-chi]', timeout=15000); du.wait_for_timeout(800)
        rev = du.locator('.chi-sec-rev + .chi-nota + .chi-ul .chi-it')
        ok(rev.count() == 1 and 'Paola' in rev.first.inner_text() and 'Solo para ti' not in du.inner_text('main'), 'la dueña ve el directo en «Revisión de dueños», sin su texto', rev.count())
        rev.first.click(); du.wait_for_selector('[data-chi-rev]', timeout=5000)
        du.fill('[data-chi-rev] textarea', 'corto'); du.click('[data-chi-rev] [type=submit]'); du.wait_for_timeout(300)
        ok(du.locator('[data-chi-rev] [data-err]').is_visible(), 'pide un motivo de al menos 10 caracteres')
        if SHOTS: du.screenshot(path=f'{SHOTS}/comunicacion-dueno-motivo.png')
        du.fill('[data-chi-rev] textarea', 'Queja de un cliente sobre el trato recibido'); du.click('[data-chi-rev] [type=submit]')
        du.wait_for_selector('.chi-m .chi-tx:has-text("Solo para ti")', timeout=10000)
        ok(du.locator('.chi-solo-rev').count() == 1 and du.locator('[data-chi-txt]').count() == 0, 'abre en solo lectura: sin cuadro para escribir')
        ok(du.locator('[data-chi-editar], [data-chi-borrar]').count() == 0, 'sin Editar ni Eliminar')
        if SHOTS: du.screenshot(path=f'{SHOTS}/comunicacion-dueno-lectura.png')
        du.locator('.chi-it', has_text='General').click(); du.wait_for_timeout(1200)
        ok(du.locator('.chi-b.is-borrado').count() == 1 and du.locator('.chi-b.is-borrado .chi-tx').inner_text().count('Eliminado por su autor') == 1,
           'en el canal, la dueña ve el texto original de lo eliminado')
        ok(du.locator('[data-chi-versiones]').count() >= 1, 'y «Ver versiones» en lo editado')
        du.locator('[data-chi-versiones]').first.click(); du.wait_for_selector('.chi-vers', timeout=5000)
        ok('Antes de' in du.inner_text('.chi-vers'), 'las versiones muestran el texto anterior'); du.keyboard.press('Escape'); du.wait_for_timeout(400)
        du.click('[data-chi-bitacora]'); du.wait_for_selector('[data-chi-bit] .chi-ver', timeout=8000)
        ok('Queja de un cliente sobre el trato recibido' in du.inner_text('[data-chi-bit]'), 'la bitácora muestra quién, cuándo y el motivo')
        if SHOTS: du.screenshot(path=f'{SHOTS}/comunicacion-dueno-bitacora.png')
        ok(not du.errs, 'dueña: sin errores de la pantalla', du.errs)
        c4.close()

        # 4. Teléfono
        cm = ctx(390, 844, True); m = cm.new_page(); entrar(m, 'ejecutivo2.asocim@agora.test')
        m.goto(B + '/comunicacion'); m.wait_for_selector('[data-chi]', timeout=15000); m.wait_for_timeout(800)
        ok(m.locator('.chi-lista').is_visible() and not m.locator('.chi-chat').is_visible(), 'teléfono: primero la lista')
        ok(sin_desborde(m), 'teléfono: la lista no se desborda a 390 px')
        if SHOTS: m.screenshot(path=f'{SHOTS}/comunicacion-telefono-lista.png')
        m.locator('.chi-it', has_text='General').click(); m.wait_for_timeout(900)
        ok(m.locator('.chi-chat').is_visible() and not m.locator('.chi-lista').is_visible(), 'teléfono: al tocar, la conversación ocupa la pantalla')
        caja = m.locator('.chi-form').bounding_box(); bar = m.evaluate("(()=>{const t=document.querySelector('.tabbar, .tab-bar, nav.tabs');return t&&t.offsetParent?t.getBoundingClientRect().top:innerHeight})()")
        ok(caja and caja['y'] + caja['height'] <= bar + 1, 'teléfono: el cuadro de escribir queda a la vista, sobre la barra de abajo', (caja, bar))
        ok(sin_desborde(m), 'teléfono: la conversación no se desborda')
        ok(m.evaluate("document.documentElement.classList.contains('chi-pantalla') && scrollY===0"), 'teléfono: la conversación ocupa la pantalla sin desplazar la página (2.47.0)')
        pie = m.evaluate("(()=>{const c=document.querySelector('.chi.is-chat').getBoundingClientRect();const p=[...document.querySelectorAll('footer, .foot, .app-foot')].filter(f=>f.offsetParent);return p.every(f=>{const r=f.getBoundingClientRect();return r.top>=c.bottom||r.bottom<=c.top||getComputedStyle(f).visibility==='hidden'})})()")
        ok(pie, 'teléfono: el pie de la app no aparece dentro de la conversación')
        m.locator('[data-chi-txt]').fill('Desde el teléfono'); m.click('.chi-enviar'); m.wait_for_timeout(900)
        ok(m.locator('.chi-m.is-mio', has_text='Desde el teléfono').count() == 1, 'teléfono: el botón Enviar envía')
        ok(m.locator('.chi-m.is-mio .chi-quien').count() == 0, 'lo propio no repite «Tú» en cada burbuja')
        ok(m.locator('.chi-b .chi-lnk, .chi-b [data-chi-editar]').count() == 0 and m.locator('.chi-m.is-mio [data-chi-mas]').count() >= 1, 'Editar y Eliminar salen del menú «⋯», no como enlaces en la burbuja')
        if SHOTS: m.screenshot(path=f'{SHOTS}/comunicacion-telefono-chat.png')
        m.click('[data-chi-volver]'); m.wait_for_timeout(500)
        ok(m.locator('.chi-lista').is_visible(), 'teléfono: Volver regresa a la lista')
        ok(not (a.errs + e2.errs + m.errs), 'sin errores de la pantalla', a.errs + e2.errs + m.errs)
        cm.close(); c2.close(); c1.close(); br.close()
finally:
    if antes: sql("update agora_settings set data='" + antes.replace("'", "''") + "' where tenant_id=1 and setting_key='agencia.modulos'")
    else: sql("delete from agora_settings where tenant_id=1 and setting_key='agencia.modulos'")
    limpiar()
print(f'\n{"Todo en orden" if not fallos else str(len(fallos)) + " fallas"}')
sys.exit(1 if fallos else 0)
