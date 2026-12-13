#!/usr/bin/env python3
# © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt.
"""Agora New App 2.46.0 · Pedidos del usuario:
  1. «Lo de los leads que no aparecen es en MENSAJES, en la bandeja. Hay que tener en cuenta también las reasignaciones»:
     la Bandeja de quien ve solo lo suyo sigue al responsable del CONTACTO. Al reasignar un contacto con historial, la cuenta
     tarda en cambiar el responsable de la conversación; aquí ya aparece al nuevo (y se puede abrir y escribir) y deja de
     aparecerle al anterior.
  2. Inicio de agencia e Inicio de subcuenta como los del colega; las conexiones de la agencia (API y correo) en Centro de mando.
Requiere la API local en :8090 y la cuenta simulada (ASOCIM conectada). Deja los datos como estaban. Uso: python3 tests/fixes-2460.py"""
import os,json,subprocess,time
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'widgets-ui.py'),encoding='utf-8').read().split('def abrir_ed')[0])
import urllib.request
E='ejecutivo1.asocim@agora.test';A='admin.asocim@agora.test'
def db(q):return subprocess.run(['mysql','--socket=/tmp/mdb/run/mysql.sock','agora_erp','-N','-e',q],capture_output=True,text=True).stdout.strip()
def fake(path,body=None,method=None):
    r=urllib.request.Request('http://127.0.0.1:8099'+path,data=json.dumps(body).encode() if body is not None else None,method=method,headers={'Authorization':'Bearer pit-prueba','Content-Type':'application/json'})
    return json.loads(urllib.request.urlopen(r).read() or b'{}')
def turno(f):
    for _ in range(3):
        st,d=f()
        if st!=429:return st,d
        time.sleep(min(30,int(d.get('retryAfter') or 3))+1)
    return st,d
def cambiar(k,quien):
    fake(f'/contacts/{k}',{'assignedTo':quien},'PUT')
    db(f"delete from contact_profile_cache where contact_id='{k}'");db("delete from directory_cache where cache_key like 'inbox-mios:%'")
def bandeja(c):
    st,d=turno(lambda:c.call(f'workspace/inbox?connectionId={c.ws}'));return st,{x['id']:x for x in d.get('items',[])} if st==200 else {}
# ---------- 1. Bandeja y reasignaciones
try:
    limpiar();e=C(E)
    st,b=bandeja(e)
    ok(st==200 and {'c0','c2'}<=set(b) and 'c1' not in b,f'antes: ve las conversaciones de sus contactos ({st} {sorted(b)})')
    ok(turno(lambda:e.call(f'workspace/messages?connectionId={e.ws}&conversationId=c1'))[0]==404,'y no abre la de un contacto ajeno')
    # La administración le pasa a Marcos (k1), que ya tenía conversación; la cuenta aún marca la conversación con el anterior
    cambiar('k1','u-paola')
    ok(fake('/conversations/search?locationId=loc&contactId=k1')['conversations'][0]['assignedTo']=='u-admin','(la cuenta simulada mantiene la conversación con el responsable anterior)')
    limpiar();st,b=bandeja(e)
    ok(st==200 and 'c1' in b,f'después de reasignar: la conversación con historial aparece en su Bandeja ({sorted(b)})')
    ok(b.get('c1',{}).get('assignedTo')=='u-paola','marcada como suya')
    fechas=[str(x.get('lastMessageDate') or '') for x in b.values()]
    ok(fechas==sorted(fechas,reverse=True),f'en su lugar por fecha del último mensaje ({fechas})')
    st,m=turno(lambda:e.call(f'workspace/messages?connectionId={e.ws}&conversationId=c1'))
    ok(st==200 and len(m.get('messages',m.get('items',[])))>0,f'abre el historial ({st})')
    ok(turno(lambda:e.call(f'workspace/contact-conversation','POST',{'contactId':'k1'}))[0]==200,'y puede escribirle desde la ficha')
    st,f=turno(lambda:e.call(f'workspace/inbox?connectionId={e.ws}&status=unread'))
    ok(st==200,'los filtros de la Bandeja siguen respondiendo')
    # Y al revés: le quitan a Lucía (k0); la cuenta aún marca su conversación con ella
    cambiar('k0','u-admin')
    limpiar();st,b=bandeja(e)
    ok(st==200 and 'c0' not in b,f'al quitarle un contacto, su conversación sale de su Bandeja ({sorted(b)})')
    ok(turno(lambda:e.call(f'workspace/messages?connectionId={e.ws}&conversationId=c0'))[0]==404,'y ya no la abre')
    a=C(A);st,b=bandeja(a)
    ok(st==200 and {'c0','c1','c2','c3'}<=set(b),'la administración sigue viendo todo')
finally:
    cambiar('k1','u-admin');cambiar('k0','u-paola')
    db("update conversation_index set assigned_to='u-admin',payload=JSON_SET(payload,'$.assignedTo','u-admin') where conversation_id='c1'")
    db("update conversation_index set assigned_to='u-paola',payload=JSON_SET(payload,'$.assignedTo','u-paola') where conversation_id='c0'")
limpiar();e=C(E);st,b=bandeja(e)
ok(st==200 and {'c0','c2'}<=set(b) and 'c1' not in b,'datos restaurados')
# ---------- 2. Inicio de agencia, Centro de mando e Inicio de subcuenta (como el colega)
with sync_playwright() as pw:
    br=pw.chromium.launch(executable_path='/opt/pw-browsers/chromium',args=['--no-sandbox'])
    for w,h in ((1280,800),(390,844)):
        limpiar();pg=br.new_context(viewport={'width':w,'height':h},service_workers='block').new_page()
        pg.errs=[];pg.on('pageerror',lambda x:pg.errs.append(str(x)))
        pg.goto(B+'/entrar');pg.wait_for_timeout(1200)
        pg.locator('input').first.fill('duena@example.test');pg.locator('input[type=password]').fill('Clave-Local-2026!');pg.keyboard.press('Enter');pg.wait_for_timeout(3500)
        pg.goto(B+'/agencia');pg.wait_for_timeout(3500)
        d=pg.evaluate("""()=>({rail:!!document.querySelector('.launch-rail'),conn:!!document.querySelector('.agency-shell #agency-conn')?.closest('.agency-mobile-tools')?.getClientRects().length,
          guia:!!document.querySelector('#agency-start-tour'),informe:!!document.querySelector('#agency-export')?.getClientRects().length&&/Descargar informe/.test(document.querySelector('#agency-export').textContent),
          entrar:document.querySelectorAll('.mod-tile-go').length,ancho:document.documentElement.scrollWidth})""")
        # 2.46.35 · en el teléfono, correo y token viven en «Funciones de Agencia», debajo de las tarjetas; en el ordenador, solo en Centro de mando
        ok(not d['rail'] and d['conn']==(w<=600) and not d['guia'],f'{w}: Inicio de agencia sin riel ni Guía; conexiones solo en «Funciones de Agencia» del teléfono ({d})')
        ok(d['informe'] and d['entrar']==0,f'{w}: «Descargar informe» y tarjetas sin «Entrar»')
        ok(d['ancho']<=w,f'{w}: sin desborde ({d["ancho"]})')
        pg.goto(B+'/agencia/control');pg.wait_for_selector('#ag-conexiones',timeout=15000);pg.wait_for_timeout(1500)
        t=pg.locator('#ag-conexiones').inner_text()
        ok('Conexiones de la agencia' in t and pg.locator('#ag-conexiones #agency-conn').count()==1 and pg.locator('#ag-conexiones #agency-correo').count()==1,f'{w}: Centro de mando lleva «Conexiones de la agencia» (API y correo)')
        ok(not any(x in pg.content() for x in ('GoHighLevel','HighLevel','LeadConnector')),f'{w}: sin nombres técnicos de la cuenta')
        ok(pg.errs==[],f'{w}: sin errores de página ({pg.errs[:2]})')
        if w==1280:pg.screenshot(path='/tmp/claude-0/-home-user-GPT/47d2de27-7ad9-51d6-885f-20e6833c2033/scratchpad/ag-control-2460.png')
        pg.context.close()
    br.close()
print(f'\n{n} comprobaciones OK')
