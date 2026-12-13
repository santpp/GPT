#!/usr/bin/env python3
# © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt.
"""Agora New App 2.40.0 / 2.40.1 · Bandeja: recorrido de la conversación (pedido del usuario).
2.40.1: se abre en una ventana con el botón «Recorrido» de la ficha (no va arriba del chat) y sin morado. En orden: publicación comentada (enlace y miniatura), comentario exacto, automatización y palabra
clave, DM automático y la respuesta por DM. Se ve de un vistazo si empezó por comentario, por DM directo o por una
automatización. Cada burbuja saliente dice si fue una persona o una automatización.
Usa la cuenta simulada (/__hilo) y deja las conversaciones como estaban.
Requiere la API local en :8090 y la cuenta simulada en :8099. Uso: python3 tests/fixes-2400.py"""
import os,json,urllib.request,subprocess,base64,struct,zlib
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'widgets-ui.py'),encoding='utf-8').read().split('def abrir_ed')[0])
A='admin.asocim@agora.test'
def db(q):return subprocess.run(['mysql','--socket=/tmp/mdb/run/mysql.sock','agora_erp','-N','-e',q],capture_output=True,text=True).stdout.strip()
def fake(conv,tipo):
    r=urllib.request.Request('http://127.0.0.1:8099/__hilo',data=json.dumps({'conversationId':conv,'tipo':tipo}).encode(),headers={'Authorization':'Bearer pit-prueba','Content-Type':'application/json'},method='POST')
    return urllib.request.urlopen(r).read()
def png():
    c=lambda t,d:struct.pack('>I',len(d))+t+d+struct.pack('>I',zlib.crc32(t+d)&0xffffffff)
    return b'\x89PNG\r\n\x1a\n'+c(b'IHDR',struct.pack('>IIBBBBB',8,8,8,2,0,0,0))+c(b'IDAT',zlib.compress(b''.join(b'\x00'+b'\xc0\x40\x30'*8 for _ in range(8))))+c(b'IEND',b'')
IMG=png()
T=int(db(f"select local_tenant_id from agora_users where email='{A}'"))
CONS=db("select id from agora_users where email='consulta.asocim@agora.test'")
perm_antes=db(f"select data from agora_settings where tenant_id={T} and setting_key='permissions.user.{CONS}'")
try:
    fake('c0','comentario');fake('c1','dm');fake('c2','auto')
    db("delete from conversation_message_cache; delete from app_state where name like 'flujos:%'")
    # ---- Servidor: nombres de las automatizaciones
    limpiar();a=C(A)
    st,inbox=a.call('workspace/inbox');cid=None
    for k in ('connectionId','connection'):
        cid=cid or inbox.get(k)
    cid=cid or db(f"select id from ghl_connections order by id limit 1")
    st,r=a.call(f'workspace/automatizaciones?connectionId={cid}')
    ok(st==200 and r.get('nombres',{}).get('wf-ig-info')=='Instagram · Comentario INFO → DM',f'la Bandeja recibe el nombre de cada automatización ({st} {str(r)[:120]})')
    ok('wf-cita' in r.get('nombres',{}),'también las que no son de comentarios')
    # rol sin la Bandeja
    db(f"replace into agora_settings(tenant_id,setting_key,data) values({T},'permissions.user.{CONS}','{json.dumps({'modulos':{'bandeja':{'ver':False}}})}')")
    limpiar();c=C('consulta.asocim@agora.test')
    st,r=c.call(f'workspace/automatizaciones?connectionId={cid}')
    ok(st==403,f'sin la Bandeja no se leen las automatizaciones ({st})')
    if perm_antes:db(f"update agora_settings set data='{perm_antes}' where tenant_id={T} and setting_key='permissions.user.{CONS}'")
    else:db(f"delete from agora_settings where tenant_id={T} and setting_key='permissions.user.{CONS}'")
    # ---- Pantalla
    with sync_playwright() as p:
        br=p.chromium.launch(executable_path='/opt/pw-browsers/chromium',args=['--no-sandbox'])
        for w,h,nom in ((1280,800,'escritorio'),(390,844,'teléfono')):
            pg=entrar(br,A,w,h)
            pg.route('https://scontent.cdninstagram.test/**',lambda r:r.fulfill(body=IMG,content_type='image/png'))
            pg.goto(B+'/bandeja');pg.wait_for_selector('[data-live-id="c0"]',timeout=20000)
            def abrir(cv):
                pg.locator(f'[data-live-id="{cv}"]').click();pg.wait_for_selector('#live-log .bubble',timeout=20000);pg.wait_for_timeout(1200)
                ok(pg.locator('#live-hilo, #live-messages .hl-barra').count()==0,f'{nom} {cv}: nada nuevo arriba del chat (no invade la conversación)')
                pg.click('#live-contact-toggle');pg.wait_for_selector('.live-profile-controls #live-hilo-abrir',timeout=15000)
                ok(pg.locator('#live-hilo-abrir').inner_text().strip()=='Recorrido' and pg.locator('#live-hilo-abrir').is_visible(),f'{nom} {cv}: botón «Recorrido» en la ficha')
                pg.click('#live-hilo-abrir');pg.wait_for_selector('#action-dialog[open] .hl-pasos',timeout=10000);pg.wait_for_timeout(900)
                ok('Recorrido de la conversación' in pg.locator('#dialog-content h2').inner_text(),f'{nom} {cv}: se abre en ventana')
                return pg.locator('#action-dialog').inner_text()
            def cerrar():
                if pg.locator('#action-dialog[open]').count():pg.keyboard.press('Escape');pg.wait_for_timeout(300)
                if pg.locator('#live-profile-close').is_visible():pg.click('#live-profile-close');pg.wait_for_timeout(300)
                if w<500:pg.evaluate('window.agoraChatAtras&&window.agoraChatAtras()');pg.wait_for_timeout(700)
            def sin_morado(sel):
                return pg.evaluate("""(sel)=>{const out=[];for(const el of document.querySelectorAll(sel)){for(const p of ['color','backgroundColor','borderLeftColor']){const m=getComputedStyle(el)[p].match(/\\d+(\\.\\d+)?/g);if(!m)continue;const [r,g,b,a]=m.map(Number);if(a===0)continue;if(b>=100&&r>=100&&r>g+40&&b>g+40)out.push(el.className+' '+p+' '+getComputedStyle(el)[p])}}return out}""",sel)
            # Comentario
            t=abrir('c0')
            ok('Inició por un comentario en Instagram' in t,f'{nom}: comentario · se ve cómo empezó')
            post=pg.locator('#action-dialog a.hl-post')
            ok(post.count()==1 and post.get_attribute('href')=='https://www.instagram.com/p/C0Ejemplo123/' and post.get_attribute('target')=='_blank' and 'noopener' in (post.get_attribute('rel') or ''),f'{nom}: enlace a la publicación (pestaña nueva)')
            ok(pg.evaluate("(()=>{const i=document.querySelector('#action-dialog .hl-post img');return !!i&&i.complete&&i.naturalWidth>0})()") and 'Nuevo curso intensivo de inglés' in t,f'{nom}: miniatura y texto de la publicación')
            pasos=[x.inner_text() for x in pg.locator('#action-dialog .hl-paso').all()]
            ok(len(pasos)==4 and pasos[0].startswith('Comentario') and pasos[1].startswith('Automatización') and pasos[2].startswith('DM automático') and 'respuesta' in pasos[3].lower(),f'{nom}: los 4 pasos en orden {[x.split(chr(10))[0] for x in pasos]}')
            ok('«Info por favor 🙌»' in pasos[0] and 'Contacto' in pasos[0],f'{nom}: el comentario exacto, marcado como del contacto')
            ok('Instagram · Comentario INFO → DM' in pasos[1] and 'Palabra clave' in pasos[1] and 'INFO' in pasos[1],f'{nom}: la automatización con su nombre y la palabra clave')
            ok('Automatización' in pasos[2] and 'Gracias por comentar' in pasos[2],f'{nom}: el DM automático marcado como automatización')
            ok('precio y los horarios' in pasos[3] and 'Contacto' in pasos[3],f'{nom}: su respuesta por DM')
            ok(pg.evaluate("(()=>{const d=document.querySelector('#action-dialog');return d.scrollWidth<=d.clientWidth+1})()") and pg.evaluate('document.documentElement.scrollWidth')<=w,f'{nom}: la ventana no se desborda')
            m=sin_morado('#action-dialog .hilo, #action-dialog .hilo *');ok(not m,f'{nom}: la ventana no usa morado {m[:3]}')
            # tocar un paso cierra la ventana y lleva al mensaje
            pg.locator('#action-dialog .hl-paso').nth(3).click();pg.wait_for_timeout(600)
            ok(pg.locator('#action-dialog[open]').count()==0 and pg.locator('.bubble.hl-marca').count()==1,f'{nom}: tocar un paso cierra la ventana y marca su mensaje')
            por=[x.inner_text() for x in pg.locator('.msg-por').all()]
            ok(any(x.startswith('Automatización') and 'INFO' in x for x in por) and 'Paola Rojas' in por,f'{nom}: cada burbuja saliente dice quién la envió {por}')
            ok(pg.locator('.msg-por-auto').count()>=1 and pg.locator('.msg-por-persona').count()>=1,f'{nom}: automatización y persona se distinguen')
            m=sin_morado('#live-log .msg-por, #live-log .msg-por *, #live-log .comment-tag, #live-log .origin-note');ok(not m,f'{nom}: el chat no usa morado {m[:3]}')
            ok(pg.evaluate('document.documentElement.scrollWidth')<=w,f'{nom}: sin desborde')
            cerrar()
            # DM directo
            t=abrir('c1')
            ok('Inició por DM directo en Instagram' in t and pg.locator('#action-dialog .hl-post').count()==0,f'{nom}: DM directo · sin publicación')
            pasos=[x.inner_text() for x in pg.locator('#action-dialog .hl-paso').all()]
            ok(len(pasos)==2 and 'tienen cursos de francés' in pasos[0] and 'Paola Rojas' in pasos[1],f'{nom}: DM directo · primer mensaje y quién respondió')
            cerrar()
            # Automatización
            t=abrir('c2')
            ok('Inició por una automatización' in t,f'{nom}: automatización · se ve cómo empezó')
            pasos=[x.inner_text() for x in pg.locator('#action-dialog .hl-paso').all()]
            ok(len(pasos)==3 and 'Recordatorio de cita' in pasos[0] and 'Automatización' in pasos[1] and 'ahí estaré' in pasos[2],f'{nom}: automatización · flujo, mensaje y respuesta')
            ok(pg.evaluate('document.documentElement.scrollWidth')<=w,f'{nom}: sin desborde (automatización)')
            cerrar()
            ok(not pg.errs,f'{nom}: sin errores en la página {pg.errs[:2]}')
            pg.context.close()
        br.close()
    # en pantalla nunca aparece el nombre del proveedor
    src=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','public_html/assets/agora-modulos.js'),encoding='utf-8').read()
    i=src.index('var HILO = ');trozo=src[i:src.index('function statusMarkup',i)]
    ok(not any(x in trozo for x in ('GoHighLevel','HighLevel','LeadConnector','GHL')),'los textos del recorrido no nombran al proveedor')
finally:
    for cv in ('c0','c1','c2'):fake(cv,'restaurar')
    db("delete from conversation_message_cache; delete from app_state where name like 'flujos:%'")
print(n,'comprobaciones')
