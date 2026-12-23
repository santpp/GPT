#!/usr/bin/env python3
# © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt.
"""2.50.11 · Enviar fotos, videos y archivos desde el chat: revisar, subir por trozos, avance, fallo con reintento, cancelar,
nombre y peso en la burbuja, topes por canal, contenido falso, permisos y archivos de otra persona.
Requiere la API local en :8090 y la cuenta simulada en :8099. SCREENSHOT_DIR guarda capturas. Uso: python3 tests/fixes-25011.py"""
import os, sys, subprocess, tempfile, secrets
from pathlib import Path
from PIL import Image, ImageDraw
from playwright.sync_api import sync_playwright
B = 'http://127.0.0.1:8090'; F = 'http://127.0.0.1:8099'; SHOT = os.environ.get('SCREENSHOT_DIR'); n = 0
def ok(c, m):
    global n
    if not c: print('FALLA:', m); sys.exit(1)
    n += 1; print('PASS', m)
def limpia(): subprocess.run(['mysql', '--socket=/tmp/mdb/run/mysql.sock', 'agora_erp', '-e', 'delete from agora_rate_limits'], check=True)

def muestras(d):
    for i, (a, b) in enumerate([('#f2b96b', '#8f3f57'), ('#8fd0c0', '#1f5673'), ('#c4a6dc', '#4b3f7a'), ('#e8d580', '#5f7a3a')]):
        im = Image.new('RGB', (2600, 1900) if i == 0 else (900, 1200), a); dr = ImageDraw.Draw(im); w, h = im.size
        dr.polygon([(0, h), (w*.3, h*.45), (w*.65, h)], fill=b); dr.polygon([(w*.35, h), (w*.75, h*.5), (w, h*.8), (w, h)], fill=b); dr.ellipse((w*.66, h*.12, w*.82, h*.12+w*.16), fill='#fbeedd')
        im.save(d/f'foto {i+1}.jpg', quality=90)
    (d/'Temario curso de inglés.pdf').write_bytes(b'%PDF-1.4\n%\xe2\xe3\xcf\xd3\n1 0 obj<<>>endobj\n' + b'0' * 1_250_000 + b'\n%%EOF')
    (d/'Horarios cuenta-falla.txt').write_text('Lunes y miércoles, 6 p. m.\n' * 3000)
    (d/'Notas.xlsx').write_bytes(b'PK\x03\x04' + b'0' * 5000)
    (d/'falso.pdf').write_bytes(b'<html><script>alert(1)</script></html>')
    (d/'grande.pdf').write_bytes(b'%PDF-1.4\n%\xe2\xe3\xcf\xd3\n' + os.urandom(6_400_000))
    subprocess.run(['/usr/bin/ffmpeg', '-v', 'error', '-y', '-f', 'lavfi', '-i', 'testsrc2=s=640x360:d=2', '-f', 'lavfi', '-i', 'sine=d=2', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-c:a', 'aac', str(d/'iphone.mov')], check=True)
    subprocess.run(['/usr/bin/ffmpeg', '-v', 'error', '-y', '-f', 'lavfi', '-i', 'testsrc2=s=1280x720:d=6', '-vf', 'noise=alls=60:allf=t', '-c:v', 'libx264', '-preset', 'ultrafast', '-b:v', '30M', '-pix_fmt', 'yuv420p', str(d/'pesado.mp4')], check=True)

def entrar(br, correo, **k):
    limpia(); cx = br.new_context(service_workers='block', **k)
    t = cx.request.get(B + '/api/session/csrf').json()['csrf']
    r = cx.request.post(B + '/api/login', headers={'X-CSRF-Token': t}, data={'correo': correo, 'clave': 'Agora-Pruebas-2026!'}); assert r.ok, r.text()
    me = cx.request.get(B + '/api/me').json(); cx.csrf = me.get('csrf') or t
    cx.ten = r.json()['activeTenantId']
    return cx
def sube(cx, ruta, conv='c0', canal='WhatsApp', nombre=None, id=None, trozo=1_500_000, prepara=True):
    id = id or secrets.token_hex(16); datos = Path(ruta).read_bytes(); q = f'{B}/api/workspace/adjunto?connectionId={cx.ten}&conversationId={conv}&id={id}'; H = {'X-CSRF-Token': cx.csrf, 'X-Workspace-ID': str(cx.ten)}
    from urllib.parse import quote
    for d in range(0, len(datos), trozo):
        r = cx.request.post(f'{q}&desde={d}&total={len(datos)}&nombre={quote(nombre or Path(ruta).name)}&canal={canal}', headers=H, multipart={'trozo': {'name': 't', 'mimeType': 'application/octet-stream', 'buffer': datos[d:d+trozo]}})
        if not r.ok: return id, r
    return id, cx.request.post(q + '&preparar=1', headers=H) if prepara else r
def envia(cx, ids, conv='c0', texto='', canal='WhatsApp', req=None):
    return cx.request.post(f'{B}/api/workspace/send?connectionId={cx.ten}&conversationId={conv}', headers={'X-CSRF-Token': cx.csrf, 'X-Workspace-ID': str(cx.ten)}, data={'channel': canal, 'message': texto, 'subject': 'Asunto', 'attachments': ids, 'requestId': req or secrets.token_hex(16)})

def api(br, d):
    cx = entrar(br, 'admin.asocim@agora.test'); cx.request.post(F + '/__entrante', headers={'Authorization': 'Bearer pit-prueba'}, data={'conversationId': 'c0', 'body': '¿Me mandas la información del curso y las fotos de la sede?'})
    ya = lambda: cx.request.get(F + '/__subidos').json()
    i, r = sube(cx, d/'grande.pdf'); ok(r.ok and r.json()['listo'] and ya()['subidos'][-1]['via'] == 'firmada', f'6,4 MB por WhatsApp: sube por trozos y va a la cuenta en dos pasos {r.text()[:160]}')
    ok(cx.request.post(f'{B}/api/workspace/adjunto?connectionId={cx.ten}&conversationId=c0&id={i}&preparar=1', headers={'X-CSRF-Token': cx.csrf, 'X-Workspace-ID': str(cx.ten)}).json()['url'] == r.json()['url'], 'pedir prepararlo otra vez no lo sube de nuevo')
    req = secrets.token_hex(16); a = envia(cx, [i], req=req); k = len(ya()['enviados']); b = envia(cx, [i], req=req)
    ok(a.ok and b.ok and a.json()['messageId'] == b.json()['messageId'] and len(ya()['enviados']) == k, f'el mismo envío repetido no sale dos veces {a.text()[:160]}')
    m = ya()['enviados'][-1]; ok(m['attachments'] == [r.json()['url']] and 'message' not in m, 'a la cuenta va la dirección que ella devolvió, sin texto vacío')
    _, r = sube(cx, d/'grande.pdf', canal='Email'); ok(r.status == 413 and 'correo' in r.json()['error'] and '5 MB' in r.json()['error'], f'por correo, hasta 5 MB: {r.json()["error"]}')
    _, r = sube(cx, d/'falso.pdf'); ok(r.status == 422 and 'dañado' in r.json()['error'], 'un archivo que miente sobre su tipo no sale')
    _, r = sube(cx, d/'Notas.xlsx'); ok(r.status == 422 and 'PDF' in r.json()['error'], 'Excel: dice que se guarde como PDF')
    _, r = sube(cx, d/'iphone.mov'); ok(r.ok and r.json()['name'] == 'iphone.mp4' and ya()['subidos'][-1]['tipo'] == 'video/mp4', f'un video del iPhone sale como MP4 {r.text()[:120]}')
    pesa = (d/'pesado.mp4').stat().st_size; _, r = sube(cx, d/'pesado.mp4'); ok(pesa > 16*1048576 and r.ok and r.json()['size'] <= 16*1048576, f'un video de {pesa>>20} MB se ajusta a {r.json().get("size", 0)/1048576:.1f} MB')
    i, r = sube(cx, d/'foto 2.jpg', prepara=False); q = f'{B}/api/workspace/adjunto?connectionId={cx.ten}&conversationId=c0&id={i}'; H = {'X-CSRF-Token': cx.csrf, 'X-Workspace-ID': str(cx.ten)}
    ok(envia(cx, [i]).status == 422, 'sin terminar de subir no se puede enviar')
    r = cx.request.post(q + f'&desde=0&total={(d/"foto 2.jpg").stat().st_size}&nombre=a.jpg&canal=WhatsApp', headers=H, multipart={'trozo': {'name': 't', 'mimeType': 'x/y', 'buffer': b'123'}}); ok(r.ok and r.json()['recibido'] > 3, 'un trozo repetido no daña el archivo')
    otro = entrar(br, 'supervisor.asocim@agora.test'); r = otro.request.post(f'{B}/api/workspace/adjunto?connectionId={otro.ten}&conversationId=c0&id={i}&preparar=1', headers={'X-CSRF-Token': otro.csrf, 'X-Workspace-ID': str(otro.ten)}); ok(r.status in (403, 404), f'otra persona no usa mi archivo ({r.status})')
    ok(cx.request.delete(q, headers=H).ok and cx.request.post(q + '&preparar=1', headers=H).status == 404, 'cancelar borra lo que ya había llegado')
    ok(envia(cx, ['https://malo.test/x.exe']).status == 422, 'una dirección escrita a mano no se envía')
    i, r = sube(cx, d/'foto 2.jpg'); ok(envia(cx, [i], conv='c2').status == 422, 'el archivo de una conversación no sale en otra')
    con = entrar(br, 'consulta.asocim@agora.test'); _, r = sube(con, d/'foto 2.jpg'); ok(r.status == 403, f'consulta no puede enviar archivos ({r.status})')
    cx.close(); otro.close(); con.close()

def sale(pg):
    try: pg.locator('[data-lote]').wait_for(state='detached', timeout=15000)
    except Exception: ok(False, 'el envío no terminó: ' + pg.locator('[data-lote]').first.inner_text())
def pantalla(br, d, w, h):
    tel = w < 700; cx = entrar(br, 'admin.asocim@agora.test', viewport={'width': w, 'height': h}, device_scale_factor=1, **({'has_touch': True, 'is_mobile': True} if tel else {}))
    cx.request.post(F + '/__entrante', headers={'Authorization': 'Bearer pit-prueba'}, data={'conversationId': 'c0', 'body': '¿Me mandas la información del curso y las fotos de la sede?'})
    pg = cx.new_page(); errs = []; pg.on('response', lambda r: r.status >= 400 and print('   ', r.status, r.url[-120:], r.text()[:200])); pg.on('pageerror', lambda e: errs.append(str(e)))
    foto = lambda t: SHOT and pg.screenshot(path=f'{SHOT}/{w}-{t}.png')
    pg.goto(B + '/bandeja'); pg.locator('#ag-entrada').wait_for(state='hidden', timeout=25000); pg.locator('[data-live-id="c0"]').click()
    pg.locator('#live-camara:not([hidden])').wait_for(state='attached', timeout=20000); pg.locator('.bubble:has-text("fotos de la sede")').first.wait_for(timeout=20000)
    ok(pg.locator('#live-camara').is_visible() == tel, f'{w}: la cámara está en la barra {"del teléfono" if tel else "solo en el teléfono"}')
    pg.locator('#live-mas').click(); ok(pg.locator('#live-mas-menu [role=menuitem]').all_inner_texts()[:4] == ['Fotos y videos', 'Archivo', 'Venta ganada', 'Venta perdida'], f'{w}: el «+» empieza por Fotos y videos y Archivo'); pg.wait_for_timeout(200); foto('1-menu')
    if tel:
        with pg.expect_file_chooser() as fc: pg.locator('#live-fotos').click()
        fc.value.set_files([str(d/f'foto {i}.jpg') for i in (1, 2, 3)])
    else:
        pg.keyboard.press('Escape'); pg.locator('#live-reply').fill('Así es')
        pg.evaluate("""()=>{const dt=new DataTransfer();dt.items.add(new File(['x'],'a.txt'));document.querySelector('#live-bubbles').dispatchEvent(new DragEvent('dragenter',{bubbles:true,cancelable:true,dataTransfer:dt}))}""")
        ok(pg.locator('.adj-soltar').is_visible(), f'{w}: al arrastrar dice «Suelta aquí para enviarle a Lucía»'); foto('2-soltar')
        fs = [str(d/f'foto {i}.jpg') for i in (1, 2, 3)]; pg.locator('#live-in-fotos').set_input_files(fs); pg.evaluate("document.querySelector('.adj-soltar').hidden=true")
    dlg = pg.locator('dialog.adj'); dlg.wait_for(); ok('1 de 3' in dlg.inner_text() and 'Para Lucía Fernández' in dlg.inner_text(), f'{w}: se revisan antes de enviar')
    if not tel: ok(pg.locator('#adj-texto').input_value() == 'Así es', f'{w}: lo ya escrito pasa como mensaje de las fotos')
    dlg.locator('.adj-mas').set_input_files(str(d/'foto 4.jpg')); pg.wait_for_timeout(300); ok('4 de 4' in dlg.inner_text(), f'{w}: se pueden añadir más')
    dlg.locator('[data-k="1"]').click(); dlg.locator('[data-adj-quitar]').click(); ok('2 de 3' in dlg.inner_text(), f'{w}: y quitar una'); dlg.locator('[data-k="0"]').click()
    ok(pg.evaluate("(()=>{const d=document.querySelector('dialog.adj'),f=d.querySelector('footer').getBoundingClientRect();return f.bottom<=innerHeight+1&&d.scrollWidth<=d.clientWidth&&d.querySelector('.adj-in').scrollHeight<=d.clientHeight+1})()"), f'{w}: la revisión cabe sin desplazarse')
    pg.locator('#adj-texto').fill('Así es la sede de Chacao'); pg.wait_for_timeout(250); foto('3-fotos')
    lento = lambda r: (__import__('time').sleep(.35), r.continue_())
    pg.route('**/api/workspace/adjunto?**', lento)
    antes = len(cx.request.get(F + '/__subidos').json()['enviados']); dlg.locator('.adj-env').click()
    pg.locator('.adj-anillo').wait_for(); pg.wait_for_timeout(900); foto('4-avance')
    ok('Enviando 3 fotos' in pg.locator('[data-lote]').inner_text(), f'{w}: el avance dice cuántas fotos salen')
    sale(pg); j = cx.request.get(F + '/__subidos').json(); nuevos = j['enviados'][antes:]
    ok(len(nuevos) == 3 and nuevos[0].get('message') == 'Así es la sede de Chacao' and all('message' not in x for x in nuevos[1:]), f'{w}: una por mensaje, en orden, y el texto va con la primera')
    ok(all(x['bytes'] < 1_500_000 and x['tipo'] == 'image/jpeg' for x in j['subidos'][-3:]), f'{w}: las fotos salen livianas')
    al = pg.locator('.bubble.es-album').last; al.wait_for(); pg.wait_for_timeout(900); ok('3 fotos' in al.inner_text() and 'Así es la sede de Chacao' in al.inner_text(), f'{w}: quedan juntas en una tarjeta con su texto'); foto('5-album')
    # archivos: uno pasa, otro falla en la cuenta y se reintenta
    pg.locator('#live-in-archivo').set_input_files([str(d/'Temario curso de inglés.pdf'), str(d/'Horarios cuenta-falla.txt'), str(d/'Notas.xlsx')]); dlg.wait_for(); t = dlg.inner_text()
    ok('3 archivos' in t and 'Temario curso de inglés' in t and 'PDF, 1,2 MB' in t and 'Guárdalo como PDF' in t, f'{w}: la lista dice nombre, tipo, peso y lo que no se puede enviar'); pg.wait_for_timeout(300); ok(tel or dlg.bounding_box()['height'] < 560, f'{w}: la lista de archivos no deja hueco'); foto('6-archivos')
    dlg.locator('[data-k-quita="2"]').click(); dlg.locator('.adj-env').click(); pg.wait_for_timeout(700); foto('7-subiendo')
    if True:
        pg.locator('[data-lote-reintenta]').wait_for(timeout=20000); t = pg.locator('[data-lote]').inner_text(); ok('No salió. Sigue aquí.' in t and 'Abrir' in t, f'{w}: el que falla se queda con «Reintentar» y el otro ya se puede abrir'); pg.wait_for_timeout(300); ok(pg.locator('[data-lote-reintenta]').bounding_box()['y'] + 40 < pg.locator('.cv-linea').bounding_box()['y'], f'{w}: «Reintentar» queda a la vista'); foto('8-fallo'); pg.locator('[data-lote-reintenta]').click()
    sale(pg); pg.wait_for_timeout(600)
    ar = pg.locator('.bubble:has(.arch)').last.inner_text(); ok('2 archivos' in ar and 'Temario curso de inglés' in ar and 'PDF, 1,2 MB' in ar and ar.count('Abrir') == 2, f'{w}: una tarjeta con los dos archivos {ar!r}'); foto('9-archivos')
    pg.reload(); pg.locator('[data-live-id="c0"]').click(); con = pg.locator('.bubble:has(.arch):has-text("Temario curso de inglés")').last; con.wait_for(timeout=12000); ok('PDF, 1,2 MB' in con.inner_text(), f'{w}: al recargar conserva el nombre y el peso')
    # cancelar y cerrar sin enviar
    pg.locator('#live-in-fotos').set_input_files(str(d/'foto 1.jpg')); dlg.wait_for(); pg.locator('#adj-texto').fill('luego'); pg.keyboard.press('Escape'); dlg.wait_for(state='detached')
    ok(pg.locator('#live-reply').input_value() == 'luego', f'{w}: cerrar sin enviar conserva lo escrito'); pg.locator('#live-reply').fill('')
    antes = len(cx.request.get(F + '/__subidos').json()['enviados']); pg.locator('#live-in-fotos').set_input_files(str(d/'foto 1.jpg')); dlg.wait_for(); dlg.locator('.adj-env').click(); pg.locator('.adj-anillo').click(); pg.wait_for_timeout(1800)
    ok(pg.locator('[data-lote]').count() == 0 and len(cx.request.get(F + '/__subidos').json()['enviados']) == antes, f'{w}: la × del avance cancela y no sale nada')
    ok(not pg.evaluate('document.documentElement.scrollWidth>innerWidth+1'), f'{w}: sin desborde'); ok(not errs, f'{w}: sin errores {errs}')
    if SHOT:
        pg.evaluate("document.documentElement.dataset.theme='dark'"); pg.locator('#live-in-fotos').set_input_files([str(d/f'foto {i}.jpg') for i in (1, 2)]); dlg.wait_for(); pg.wait_for_timeout(500); foto('a-oscuro-revisar'); pg.keyboard.press('Escape'); pg.wait_for_timeout(400); foto('b-oscuro-chat')
    cx.close()

with tempfile.TemporaryDirectory() as t, sync_playwright() as pw:
    d = Path(t); muestras(d); br = pw.chromium.launch(executable_path='/opt/pw-browsers/chromium', args=['--no-sandbox'])
    if 'pantalla' not in sys.argv: api(br, d)
    if 'api' not in sys.argv:
        for w, h in ((390, 844), (1280, 800)):
            if not {'390', '1280'} & set(sys.argv) or str(w) in sys.argv: pantalla(br, d, w, h)
    br.close()
print('OK 2.50.11 ·', n, 'comprobaciones')
