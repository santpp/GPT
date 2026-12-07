#!/usr/bin/env python3
# © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt.
"""Agora New App 2.42.0 · Pedido del usuario: «en la ficha de contacto se pueda cambiar el estatus en el pipeline de cada contacto».
  - API: workspace/opportunities acepta contactId (ficha de Contactos) y trae las etapas de cada embudo.
  - Contactos → ficha: sección «Oportunidades» con el selector «Etapa» en cada oportunidad abierta; guarda al elegir.
  - Bandeja → ficha: el mismo selector en la oportunidad, sin abrir «Editar oportunidad».
  - Teléfono: cabe a 390 px. Deja la oportunidad o0 en su etapa.
Requiere la API local en :8090 y la cuenta simulada (ASOCIM conectada). Uso: python3 tests/fixes-2420.py"""
import os,json,subprocess
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'widgets-ui.py'),encoding='utf-8').read().split('def abrir_ed')[0])
A='admin.asocim@agora.test'
def db(q):return subprocess.run(['mysql','--socket=/tmp/mdb/run/mysql.sock','agora_erp','-N','-e',q],capture_output=True,text=True).stdout.strip()
limpiar();a=C(A);cid=a.ws
import time
def turno(f):
    # la cuenta espacia las consultas: si pide esperar, se espera y se repite (hasta 3 veces)
    for _ in range(3):
        st,d=f()
        if st!=429:return st,d
        time.sleep(min(30,int(d.get('retryAfter') or 3))+1)
    return st,d
def etapa(op='o0',k='k0'):
    st,d=turno(lambda:a.call(f'workspace/opportunities?connectionId={cid}&contactId={k}&refresh=1'))
    return next((o['pipelineStageId'] for o in d.get('items',[]) if o['id']==op),None)
def poner(s):return turno(lambda:a.call(f'workspace/opportunity/edit?connectionId={cid}&opportunityId=o0','POST',{'pipelineStageId':s,'requestId':os.urandom(8).hex()}))
# ---- API
st,d=a.call(f'workspace/opportunities?connectionId={cid}&contactId=k0')
o=(d.get('items') or [{}])[0]
ok(st==200 and o.get('id')=='o0' and [x['name'] for x in o.get('stages',[])]==['Lead nuevo','Propuesta enviada','Negociación'],f'por contacto: la oportunidad con las etapas de su embudo ({st} {o.get("stages")})')
ok(a.call(f'workspace/opportunities?connectionId={cid}&contactId=x!')[0]==422,'un contacto inválido se rechaza')
ok(a.call(f'workspace/opportunities?connectionId={cid}&conversationId=c0')[0]==200,'por conversación sigue igual (Bandeja)')
if etapa()!='s1':poner('s1')
def abrir_k0(pg,espera='#record-ops [data-op-etapa="o0"]'):
    pg.goto(B+'/contactos');pg.wait_for_selector('[data-contact="k0"]',timeout=25000)
    if pg.locator('#layer .scrim').count():pg.keyboard.press('Escape');pg.wait_for_timeout(300)
    pg.click('[data-contact="k0"]');pg.wait_for_selector(espera,timeout=20000)
try:
    with sync_playwright() as p:
        br=p.chromium.launch(executable_path='/opt/pw-browsers/chromium',args=['--no-sandbox'])
        pg=entrar(br,A,1280,800);pg.wait_for_selector('#ag-entrada',state='detached',timeout=25000)
        pg.evaluate("()=>{try{sessionStorage.setItem('agora.push.preguntado','1');sessionStorage.setItem('agora.bio.preguntado','1');localStorage.setItem('agora.instalar.no','1')}catch{}}")
        # ---- Contactos
        abrir_k0(pg)
        sel=pg.locator('#record-ops [data-op-etapa="o0"]')
        ok(sel.input_value()=='s1' and pg.locator('.record-ops-sec .section-label').inner_text().strip().lower()=='oportunidades','Contactos: la ficha muestra «Oportunidades» con la etapa actual')
        pg.screenshot(path=os.environ.get('CAPT','/tmp')+'/2420-contactos-antes.png') if os.environ.get('CAPT') else None
        sel.select_option('s2');pg.wait_for_selector('#record-ops .live-feedback:has-text("Etapa cambiada")',timeout=15000)
        ok(etapa()=='s2','Contactos: elegir «Propuesta enviada» la guarda en la cuenta')
        fila=pg.locator('#record-ops [data-op-etapa="o0"]').evaluate("s=>s.selectedOptions[0].textContent")
        ok(fila=='Propuesta enviada' and pg.locator('#record-ops .live-opportunity > div > span:text-is("Etapa")').count()==1,f'Contactos: la ficha muestra la etapa nueva, una sola vez ({fila})')
        if os.environ.get('CAPT'):pg.locator('#contact-record').screenshot(path=os.environ['CAPT']+'/2420-contactos.png')
        # ---- Bandeja
        pg.goto(B+'/bandeja');pg.wait_for_selector('[data-live-id="c0"]',timeout=25000)
        pg.locator('[data-live-id="c0"]').click();pg.wait_for_selector('#live-log .bubble',timeout=20000)
        if not pg.locator('.live-profile-opportunities').is_visible():pg.click('#live-contact-toggle')
        pg.wait_for_selector('.live-profile-opportunities [data-op-etapa="o0"]',timeout=25000)
        sel=pg.locator('.live-profile-opportunities [data-op-etapa="o0"]')
        ok(sel.input_value()=='s2','Bandeja: la ficha muestra el mismo selector con la etapa guardada')
        sel.select_option('s3');pg.wait_for_selector('.live-profile-opportunities :text("Etapa cambiada.")',timeout=15000)
        ok(etapa()=='s3','Bandeja: elegir «Negociación» la guarda en la cuenta')
        ok(pg.locator('.live-profile-opportunities [data-op-etapa="o0"]').evaluate("s=>s.selectedOptions[0].textContent")=='Negociación' and pg.locator('.live-profile-opportunities .live-opportunity').first.locator(':scope > div > span:text-is("Etapa")').count()==1,'Bandeja: la fila «Etapa» es el selector, sin repetir la etapa')
        ok(pg.locator('.live-profile-opportunities [data-edit-opportunity="o0"]').count()==1,'«Editar oportunidad» sigue para lo demás')
        if os.environ.get('CAPT'):pg.locator('.live-profile-opportunities').screenshot(path=os.environ['CAPT']+'/2420-bandeja.png')
        ok(not pg.errs,f'sin errores {pg.errs[:2]}')
        pg.context.close()
        # ---- Teléfono
        pg=entrar(br,A,390,844);pg.wait_for_selector('#ag-entrada',state='detached',timeout=25000)
        pg.evaluate("()=>{try{sessionStorage.setItem('agora.push.preguntado','1');sessionStorage.setItem('agora.bio.preguntado','1');localStorage.setItem('agora.instalar.no','1')}catch{}}")
        abrir_k0(pg)
        if pg.locator('#layer .scrim').count():pg.keyboard.press('Escape');pg.wait_for_timeout(300)
        b=pg.locator('#record-ops [data-op-etapa="o0"]').bounding_box()
        ok(b and b['x']>=0 and b['x']+b['width']<=390 and pg.evaluate("document.documentElement.scrollWidth<=innerWidth+1"),f'teléfono: el selector cabe ({b})')
        if os.environ.get('CAPT'):pg.locator('#record-ops').screenshot(path=os.environ['CAPT']+'/2420-telefono.png')
        ok(not pg.errs,f'teléfono sin errores {pg.errs[:2]}')
        pg.context.close()
        # ---- Sin permiso para editar oportunidades: la etapa se ve, pero no se cambia (y el servidor lo rechaza)
        E='ejecutivo1.asocim@agora.test'
        T=int(db(f"select local_tenant_id from agora_users where email='{E}'"));EID=db(f"select id from agora_users where email='{E}'")
        antes=db(f"select data from agora_settings where tenant_id={T} and setting_key='permissions.user.{EID}'")
        db(f"replace into agora_settings(tenant_id,setting_key,data) values({T},'permissions.user.{EID}','{json.dumps({'modulos':{'oportunidades':{'editar':False}}})}')")
        try:
            limpiar();poner('s1');e=C(E)
            st,_=turno(lambda:e.call(f'workspace/opportunity/edit?connectionId={e.ws}&opportunityId=o0','POST',{'pipelineStageId':'s2','requestId':os.urandom(8).hex()}))
            ok(st==403 and etapa()=='s1',f'sin permiso: el servidor no deja cambiar la etapa ({st})')
            pg=entrar(br,E,1280,800);pg.wait_for_selector('#ag-entrada',state='detached',timeout=25000)
            pg.evaluate("()=>{try{sessionStorage.setItem('agora.push.preguntado','1');sessionStorage.setItem('agora.bio.preguntado','1')}catch{}}")
            abrir_k0(pg,'#record-ops .live-opportunity');pg.wait_for_timeout(800)
            fila=pg.locator('#record-ops .live-opportunity > div:has(> span:text-is("Etapa")) strong')
            ok(pg.locator('#record-ops [data-op-etapa]:not(:disabled)').count()==0 and fila.count()==1 and fila.inner_text()=='Lead nuevo','sin permiso: ve la etapa como texto, sin selector')
            pg.context.close()
        finally:
            if antes:db(f"update agora_settings set data='{antes}' where tenant_id={T} and setting_key='permissions.user.{EID}'")
            else:db(f"delete from agora_settings where tenant_id={T} and setting_key='permissions.user.{EID}'")
        br.close()
finally:
    st,_=poner('s1');print('oportunidad o0 devuelta a «Lead nuevo»' if st in(200,422) else f'OJO: no se pudo devolver ({st})')
print(f'OK · {n} comprobaciones')
