#!/usr/bin/env python3
# © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt.
"""Agora New App 2.50.27 · Vidrio más fuerte en el teléfono (chat y barra de abajo). Las conversaciones se simulan en el navegador:
sirve con cualquier base local, también con el modo de pruebas SQLite. Uso: python3 fixes-25027.py [carpeta de capturas]
Variables: TEST_BASE_URL, TEST_CORREO, TEST_CLAVE."""
import json,os,sys
from playwright.sync_api import sync_playwright
B=os.environ.get('TEST_BASE_URL','http://127.0.0.1:8090');U=os.environ.get('TEST_CORREO','admin.asocim@agora.test');P=os.environ.get('TEST_CLAVE','Agora-Pruebas-2026!')
OUT=sys.argv[1] if len(sys.argv)>1 else None;n=0
def ok(c,t):
    global n
    if not c:sys.exit('FALLA: '+t)
    n+=1;print('ok ·',t)
F='2026-12-28T1%d:%02d:00.000Z'
TX=[('Hola, buenos días','inbound'),('¡Hola, Lucía! ¿En qué te ayudo?','outbound'),('Quiero información del curso de los sábados, por favor','inbound'),('Claro. Empieza el 17 de enero, de 9 a 12, y dura cuatro meses. Te puedo apartar el cupo hoy mismo.','outbound'),('¿Y cuánto cuesta?','inbound'),('La inscripción es de 40 dólares y cada mes 60. Puedes pagarlo en dos partes si te queda más cómodo.','outbound'),('Me parece bien','inbound'),('¿Aceptan pago móvil?','inbound'),('Sí, pago móvil, transferencia o efectivo en la sede. ¿Con cuál te queda mejor?','outbound'),('Con pago móvil','inbound'),('Perfecto. Te paso los datos y me envías el comprobante por aquí.','outbound'),('Listo, ya te lo envío','inbound'),('Gracias, Lucía. Apenas llegue te confirmo el cupo.','outbound'),('¿Tienen cupo para mi hermana también?','inbound')]
MS=[{'id':f'm{i}','conversationId':'c0','contactId':'k0','body':t,'direction':d,'dateAdded':F%(i//10,(i*5)%60),'messageType':'TYPE_WHATSAPP','status':'read'} for i,(t,d) in enumerate(TX)]
CV=[{'id':f'c{i}','contactId':f'k{i}','contactName':x,'fullName':x,'phone':'+584140000000','lastMessageType':'TYPE_WHATSAPP','lastMessageBody':b,'lastMessageDate':1798460000000-i*900000,'lastMessageDirection':'inbound','unreadCount':0} for i,(x,b) in enumerate([('Lucía Fernández',TX[-1][0]),('Marcos Ortega','Gracias, quedo atento'),('Camila Reyes','¿Cuánto cuesta el plan anual?'),('Pedro Navarro','Buenas tardes'),('Elena Contreras','¿Dónde queda la sede?'),('José Quintero','Ya hice el pago'),('Sofía Medina','¿A qué hora abren?'),('Andrés Molina','Nos vemos el lunes'),('Laura Salazar','Perfecto, gracias'),('Miguel Torres','¿Me llamas mañana?')])]
def simular(r):
    p=r.request.url.split('/api/')[1].split('?')[0]
    d={'workspace/connections':{'items':[{'id':1,'name':'Academia','location_name':'Academia'}],'reason':None},'workspace/inbox':{'items':CV,'conversations':CV,'total':len(CV),'csrf':''},'workspace/messages':{'items':MS,'messages':MS,'channels':['WhatsApp'],'autores':{},'equipo':{}},'workspace/pulse':{'version':1}}.get(p,{'items':[]})
    r.fulfill(status=200,content_type='application/json',body=json.dumps(d))
def entrar(br,w,tema,**k):
    c=br.new_context(viewport={'width':w,'height':844},device_scale_factor=2,is_mobile=w<800,has_touch=w<800,service_workers='block',**k)
    t=c.request.get(B+'/api/session/csrf').json()['csrf'];r=c.request.post(B+'/api/login',headers={'X-CSRF-Token':t},data={'correo':U,'clave':P});assert r.ok,r.text()
    c.add_init_script(f"localStorage.setItem('agora_tema',{json.dumps(json.dumps(tema))});localStorage.setItem('agora.tema','{tema}')")
    pg=c.new_page();pg.errs=[];pg.on('pageerror',lambda e:pg.errs.append(str(e)))
    c.route(lambda u:'/api/workspace/' in u and any(u.split('/api/workspace/')[1].split('?')[0]==x for x in ('connections','inbox','messages','pulse','read','tags','contact','opportunities','templates','activity','automatizaciones','pipelines')),simular)
    pg.goto(B+'/bandeja');pg.wait_for_selector('#ag-entrada',state='detached',timeout=25000);pg.evaluate(f"document.documentElement.dataset.theme='{tema}'")
    pg.click('[data-live-filter=all]');pg.wait_for_selector('[data-live-id=c0]');pg.wait_for_timeout(600);return c,pg
VID="""s=>{const e=document.querySelector(s),c=getComputedStyle(e);return {f:c.backdropFilter,b:c.backgroundImage+c.backgroundColor}}"""
PZ=['.cv .live-chat-header>.live-chat-identity','.cv .cv-llamar','.cv .cv-campo','.cv #live-mas','.cv #live-camara']
if __name__=='__main__':
  with sync_playwright() as pw:
    br=pw.chromium.launch(executable_path='/opt/pw-browsers/chromium',args=['--no-sandbox'])
    for tema in ('light','dark'):
        c,pg=entrar(br,390,tema);v=pg.evaluate(VID,'#tabbar');ok('blur(6px)' in v['f'] and 'url(' in v['f'],tema+': la barra de abajo dobla el fondo '+v['f'])
        if OUT:pg.mouse.wheel(0,150);pg.wait_for_timeout(500);pg.screenshot(path=f'{OUT}/lista-{tema}.png')
        pg.evaluate('scrollTo(0,0)');pg.locator('[data-live-id=c0]').click();pg.wait_for_selector('#live-bubbles .bubble');pg.wait_for_timeout(900)
        for s in PZ:
            v=pg.evaluate(VID,s);ok('blur(5px)' in v['f'] and 'url(' in v['f'],f'{tema}: {s} es vidrio con lente')
        pg.evaluate("()=>{const l=document.querySelector('#live-log');l.scrollTop=l.scrollHeight-l.clientHeight-120}");pg.wait_for_timeout(500)
        if OUT:pg.screenshot(path=f'{OUT}/chat-{tema}.png')
        ok(pg.evaluate("()=>{const k=getComputedStyle(document.querySelector('.cv-quien h2')).color;return getComputedStyle(document.querySelector('.cv-quien small')).color===k&&getComputedStyle(document.querySelector('#live-reply'),'::placeholder').color===k}"),tema+': sobre el vidrio no hay texto gris')
        ok(pg.evaluate('document.documentElement.scrollWidth')<=390 and not pg.errs,tema+': sin desborde ni errores '+str(pg.errs));c.close()
    c,pg=entrar(br,1280,'light');ok(pg.evaluate("[...document.querySelectorAll('.cv *')].every(e=>!e.style.getPropertyValue('--lente'))"),'la computadora no cambia');c.close()
    br.close();print(f'{n} comprobaciones bien')
