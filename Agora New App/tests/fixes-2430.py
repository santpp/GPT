#!/usr/bin/env python3
# © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt.
"""Agora New App 2.43.0 · Pedido del usuario: «que se habilite el campo de notas» en la ficha del contacto.
  - API: workspace/activity y workspace/activity/note aceptan contactId (ficha de Contactos, sin conversación).
  - Quien solo ve lo suyo no lee ni escribe notas de contactos ajenos.
  - Contactos → ficha: sección «Observaciones» con el campo a la vista; guardar la agrega arriba de la lista.
  - Teléfono: cabe a 390 px.
Requiere la API local en :8090 y la cuenta simulada (ASOCIM conectada). Uso: python3 tests/fixes-2430.py"""
import os,time
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'widgets-ui.py'),encoding='utf-8').read().split('def abrir_ed')[0])
A='admin.asocim@agora.test';E='ejecutivo1.asocim@agora.test'
def turno(f):
    for _ in range(3):
        st,d=f()
        if st!=429:return st,d
        time.sleep(min(30,int(d.get('retryAfter') or 3))+1)
    return st,d
limpiar();a=C(A);cid=a.ws
def notas(k='k0',c=None):
    c=c or a;st,d=turno(lambda:c.call(f'workspace/activity?connectionId={c.ws}&contactId={k}&refresh=1'));return st,[n['body'] for n in d.get('notes',[])] if st==200 else d
marca=f'Prueba 2430 {int(time.time())}'
# ---- API
st,d=a.call(f'workspace/activity?connectionId={cid}&contactId=k0')
ok(st==200 and d.get('canEdit') is True and isinstance(d.get('notes'),list),f'por contacto: la actividad llega y se puede escribir ({st})')
st,r=turno(lambda:a.call(f'workspace/activity/note?connectionId={cid}&contactId=k0','POST',{'body':marca+' (API)','requestId':os.urandom(8).hex()}))
ok(st==200 and (marca+' (API)') in notas()[1],f'por contacto: la observación se guarda en la cuenta ({st} {r})')
ok(a.call(f'workspace/activity/note?connectionId={cid}&contactId=k0','POST',{'body':'','requestId':os.urandom(8).hex()})[0]==422,'una observación vacía se rechaza')
ok(a.call(f'workspace/activity?connectionId={cid}&contactId=x!')[0]==422,'un contacto inválido se rechaza')
ok(a.call(f'workspace/activity/task?connectionId={cid}&contactId=k0','POST',{'title':'x','dueDate':'2026-12-31','requestId':os.urandom(8).hex()})[0]==422,'por contacto solo se agregan observaciones (las tareas siguen por la conversación o Tareas)')
limpiar();e=C(E)
ok(e.call(f'workspace/activity?connectionId={e.ws}&contactId=k1')[0]==403,'quien solo ve lo suyo no lee las observaciones de un contacto ajeno')
ok(turno(lambda:e.call(f'workspace/activity/note?connectionId={e.ws}&contactId=k1','POST',{'body':'no','requestId':os.urandom(8).hex()}))[0]==403 and 'no' not in notas('k1')[1],'ni escribe en él')
ok(notas('k0',e)[0]==200,'pero sí en los suyos')
ok(a.call(f'workspace/activity?connectionId={cid}&conversationId=c0')[0]==200,'por conversación sigue igual (Bandeja)')
with sync_playwright() as p:
    br=p.chromium.launch(executable_path='/opt/pw-browsers/chromium',args=['--no-sandbox'])
    for w,h,nom in ((1280,800,'ordenador'),(390,844,'teléfono')):
        limpiar();pg=entrar(br,A,w,h);pg.wait_for_selector('#ag-entrada',state='detached',timeout=25000)
        pg.evaluate("()=>{try{sessionStorage.setItem('agora.push.preguntado','1');sessionStorage.setItem('agora.bio.preguntado','1');localStorage.setItem('agora.instalar.no','1')}catch{}}")
        pg.goto(B+'/contactos');pg.wait_for_selector('[data-contact="k0"]',timeout=25000)
        if pg.locator('#layer .scrim').count():pg.keyboard.press('Escape');pg.wait_for_timeout(300)
        pg.click('[data-contact="k0"]');pg.wait_for_selector('#record-nota',timeout=25000)
        ok(pg.locator('.record-notas-sec .section-label').inner_text().strip()=='Observaciones' and pg.locator('#record-nota').is_editable(),f'{nom}: la ficha tiene «Observaciones» con el campo listo para escribir')
        ok(pg.locator('#record-nota-guardar').is_disabled(),f'{nom}: «Guardar observación» espera a que haya texto')
        texto=f'{marca} ({nom})\nSegunda línea'
        pg.fill('#record-nota',texto);pg.click('#record-nota-guardar')
        pg.wait_for_selector('#record-nota-status:has-text("Observación guardada")',timeout=30000)
        primera=pg.locator('#record-notas .live-note p').first.inner_text()
        ok(primera==texto and pg.locator('#record-nota').input_value()=='',f'{nom}: la observación sale arriba de la lista y el campo queda vacío ({primera!r})')
        ok(texto in notas()[1],f'{nom}: quedó guardada en la cuenta')
        if os.environ.get('CAPT'):pg.locator('.record-notas-sec').screenshot(path=os.environ['CAPT']+f'/2430-{nom}.png')
        if w==390:
            b=pg.locator('#record-nota-guardar').bounding_box()
            ok(b and b['x']+b['width']<=390 and pg.evaluate("document.documentElement.scrollWidth<=innerWidth+1"),f'teléfono: el campo y el botón caben ({b})')
        ok(not pg.errs,f'{nom}: sin errores {pg.errs[:2]}')
        pg.context.close()
    br.close()
print(f'OK · {n} comprobaciones')
