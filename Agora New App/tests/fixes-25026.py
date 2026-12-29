#!/usr/bin/env python3
# © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt.
"""Agora New App 2.50.26 · Chat redondeado, videollamada y llamada a la vista, y el auricular clásico.
Uso: python3 tests/fixes-25026.py [carpeta para capturas]"""
import subprocess,sys
from playwright.sync_api import sync_playwright
B='http://127.0.0.1:8090';n=0;CAP=sys.argv[1] if len(sys.argv)>1 else ''
def ok(c,m):
    global n
    if not c:raise SystemExit('FALLA: '+m)
    n+=1;print('PASS',m)
def db(q):subprocess.run(['mysql','--socket=/tmp/mdb/run/mysql.sock','agora_erp','-e',q],check=True)
errs=[]
MIDE='''()=>{const h=document.querySelector('.live-chat-header'),q=s=>document.querySelector(s),r=e=>e.getBoundingClientRect(),v=q('.cv-llamar .ag-video-call'),l=q('#live-call'),R=e=>parseFloat(getComputedStyle(e).borderTopLeftRadius);
 const red=e=>{const c=getComputedStyle(e).borderTopLeftRadius,x=r(e);return c.endsWith('%')?parseFloat(c)>=50:parseFloat(c)>=Math.min(x.width,x.height)/2-1};
 return {v:r(v).toJSON(),l:r(l).toJSON(),nom:r(q('.cv-quien h2')).width,hr:r(q('.live-chat-header')).right,id:r(q('#live-contact-toggle')).right,g:r(q('.cv-llamar')).left,redondos:['#live-mas','.cv-campo','.channel-current'].every(s=>red(q(s))),globo:R(q('#live-bubbles .bubble')),desborda:document.documentElement.scrollWidth>innerWidth,viejo:!!q('#live-contactar,.cv-contactar'),icono:q('#live-call path').getAttribute('d').startsWith('M5.200 3.500')}}'''
with sync_playwright() as pw:
    br=pw.chromium.launch(executable_path='/opt/pw-browsers/chromium',args=['--no-sandbox'])
    for w,h,tema in ((1280,800,'light'),(390,844,'light'),(390,844,'dark'),(360,740,'light')):
        db('delete from agora_rate_limits');t=f'{w}px {"oscuro" if tema=="dark" else "claro"}'
        c=br.new_context(viewport={'width':w,'height':h},service_workers='block',has_touch=w<700,is_mobile=w<700,device_scale_factor=2 if CAP else 1)
        c.add_init_script(f"localStorage.setItem('agora.instalar.no','1');localStorage.setItem('agora-theme','{tema}');localStorage.setItem('agora.theme','{tema}')")
        k=c.request.get(B+'/api/session/csrf').json()['csrf'];assert c.request.post(B+'/api/login',headers={'X-CSRF-Token':k},data={'correo':'admin.asocim@agora.test','clave':'Agora-Pruebas-2026!'}).ok
        pg=c.new_page();pg.set_default_timeout(25000);pg.on('pageerror',lambda e:errs.append(str(e)));pg.goto(B+'/bandeja');pg.locator('#ag-entrada').wait_for(state='hidden')
        if tema=='dark':pg.evaluate("document.documentElement.dataset.theme='dark'")
        pg.click('.tabs>button:has-text("Todas")');pg.click('[data-live-id="c0"]');pg.wait_for_selector('#live-bubbles .bubble');pg.wait_for_selector('#live-call[href^="tel:"]');pg.wait_for_timeout(700)
        m=pg.evaluate(MIDE)
        ok(m['v']['width']>=44 and m['l']['width']>=44 and min(m['v']['height'],m['l']['height'])>=44 and m['v']['right']<=m['l']['left']+1 and m['l']['right']<=m['hr'],t+': videollamada y llamada juntas, a la vista y fáciles de tocar')
        ok(not m['viejo'] and m['icono'],t+': sin el menú de contactar y con el auricular clásico')
        ok(m['redondos'] and m['globo']>=18,t+': «+», canal, barra de escribir y globos redondeados')
        ok(not m['desborda'] and m['id']<=m['g'] and m['nom']>=60,t+f': el nombre cabe y nada se encima ({m["nom"]:.0f} px)')
        if CAP:pg.screenshot(path=f'{CAP}/chat-{w}-{tema}.png')
        pg.click('.cv-llamar .ag-video-call');pg.wait_for_selector('#action-dialog[open]');ok('Videollamada' in pg.inner_text('#action-dialog'),t+': la videollamada abre con un toque');c.close()
    br.close()
ok(not errs,'sin errores de pantalla '+'; '.join(errs)[:200]);print(f'TODO PASS · {n} comprobaciones')
