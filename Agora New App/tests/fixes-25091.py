#!/usr/bin/env python3
# © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt.
"""2.50.9 · Conversaciones nuevas: filtros con cuenta, chat sin pie, nota de voz y fotos propias, «Cambiar» responsable según permiso.
Requiere la API local en :8090 y la cuenta simulada. Uso: python3 tests/fixes-25091.py"""
import datetime, re, subprocess, tempfile
from pathlib import Path
from playwright.sync_api import expect, sync_playwright
B='http://127.0.0.1:8090'
INI="for(const k of ['push','bio','instalar'])sessionStorage.setItem('agora.'+k+'.preguntado','1')"
T=Path(tempfile.mkdtemp());subprocess.run(['ffmpeg','-v','error','-f','lavfi','-i','sine=f=300:d=6','-c:a','libopus',str(T/'v.ogg')],check=True)
subprocess.run(['ffmpeg','-v','error','-f','lavfi','-i','testsrc2=s=400x300:d=1','-frames:v','1',str(T/'f.jpg')],check=True)
def msg(i,d,at,**k):
    t=datetime.datetime.now(datetime.timezone.utc)-datetime.timedelta(minutes=20-i)
    return {'id':f'x{i}','body':'','direction':d,'dateAdded':t.strftime('%Y-%m-%dT%H:%M:%S.000Z'),'messageType':'TYPE_WHATSAPP','status':'read','attachments':at,**k}
EXTRA=[msg(1,'inbound',['https://ej.test/a.ogg']),msg(2,'outbound',['https://ej.test/b.ogg']),msg(3,'inbound',[f'https://ej.test/{i}.jpg' for i in range(18)])]
def ruta(r):
    x=r.fetch();j=x.json()
    if isinstance(j.get('items'),list):j['items']=j['items'][-1:]+EXTRA
    r.fulfill(response=x,json=j)
with sync_playwright() as pw:
    br=pw.chromium.launch(executable_path='/opt/pw-browsers/chromium',args=['--no-sandbox'])
    for w,h,quien in ((390,844,'admin'),(1280,800,'ejecutivo1')):
        mov=w<600;cx=br.new_context(viewport={'width':w,'height':h},service_workers='block',is_mobile=mov,has_touch=mov);cx.add_init_script(INI)
        k=cx.request.get(B+'/api/session/csrf').json()['csrf'];assert cx.request.post(B+'/api/login',headers={'X-CSRF-Token':k},data={'correo':quien+'.asocim@agora.test','clave':'Agora-Pruebas-2026!'}).ok
        p=cx.new_page();err=[];p.on('pageerror',lambda e:err.append(str(e)))
        p.route('**/api/workspace/messages?**',ruta);p.route('https://ej.test/*.jpg',lambda r:r.fulfill(path=str(T/'f.jpg')));p.route('https://ej.test/*.ogg',lambda r:r.fulfill(path=str(T/'v.ogg')))
        p.goto(B+'/bandeja');p.locator('#ag-entrada').wait_for(state='detached',timeout=25000)
        with p.expect_response(lambda r:'/api/workspace/live-inbox' in r.url or '/api/workspace/inbox' in r.url) as resp:p.locator('[data-live-filter="all"]').click()
        n=resp.value.json()['unreadConversations'];assert isinstance(n,int)
        expect(p.locator('[data-live-filter="unread"] b')).to_have_text(str(n) if n else '')
        assert p.locator('.ft:visible').count()==0 and p.locator('#live-limit').count()==0
        p.locator('[data-live-id="c0"]').first.click();expect(p.locator('.voz')).to_have_count(2,timeout=20000)
        expect(p.locator('.voz-t').first).to_have_text('0:06',timeout=10000);assert p.locator('.live-messages audio[controls]').count()==0
        a,b=p.locator('.voz').nth(0),p.locator('.voz').nth(1)
        a.locator('.voz-pl').click();expect(a.locator('.voz-vel')).to_have_text('Normal');a.locator('.voz-vel').click();expect(a.locator('.voz-vel')).to_have_text('Rápido')
        b.locator('.voz-pl').click();expect(b.locator('.voz-vel')).to_be_visible();expect(a.locator('.voz-vel')).to_be_hidden()  # suena una sola a la vez
        expect(p.locator('.foto-n')).to_have_text('1 de 18');expect(p.locator('.foto-mini').last).to_have_text('+14')
        p.locator('.foto-mini').nth(2).click();expect(p.locator('.foto-n')).to_have_text('3 de 18')
        p.locator('.foto-marco .att-image').click();expect(p.locator('.viewer')).to_be_visible();p.keyboard.press('Escape');expect(p.locator('.viewer')).to_have_count(0)
        sub=p.locator('#live-chat-sub')
        if quien=='admin':expect(sub).to_contain_text('Paola Rojas')
        else:expect(sub).not_to_contain_text('Paola Rojas')
        p.locator('#live-contact-toggle').click();p.locator('.fi-resp').wait_for(timeout=15000)
        assert p.locator('#live-assign').is_visible()==(quien=='admin'),'solo cambia el responsable quien puede reasignar'
        expect(p.locator('.fi-acc > *:visible')).to_have_count(3)
        assert p.evaluate('document.documentElement.scrollWidth')<=w and not err,err
        cx.close();print(f'PASS {w}px ({quien}): cuentas, notas de voz, fotos, responsable y ficha.')
    br.close()
print('fixes-25091: ok')
