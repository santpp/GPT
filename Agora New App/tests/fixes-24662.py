#!/usr/bin/env python3
# © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt.
"""Agora New App 2.46.62 · Avisos que no se pierden (usuario, 14 dic: «Mejora lo de notificaciones, que a veces no salen»).
Mensajes: avisa aunque una automatización conteste antes de la revisión, aunque la cuenta liste tarde un mensaje con fecha anterior,
y al responsable ACTUAL del contacto (no al que la conversación aún marca). Cada mensaje avisa una sola vez.
Leads: uno que la búsqueda de la cuenta muestra tarde (con fecha anterior a otro ya avisado) también avisa, una sola vez.
Push: si el servicio del navegador falla un momento se reintenta y llega una sola vez; un equipo con fallos viejos que hace poco
recibió avisos no se borra; los avisos de un mismo chat comparten etiqueta. Diagnóstico con la línea de avisos push.
Pantalla: con el permiso ya dado, al entrar el equipo se vuelve a anotar solo (sin ventana). Trabajador de servicio: en Safari siempre
muestra el aviso y renueva la suscripción si el navegador la cambia.
Requiere la API local con AGORA_PUSH_FAKE y la cuenta simulada. Uso: python3 tests/fixes-24662.py"""
import os
A0=os.path.join(os.path.dirname(os.path.abspath(__file__)),'fixes-2340.py')
_src=open(A0,encoding='utf-8').read();exec(_src.split("fake('/__pushes');db(\"delete from agora_push_subs\")")[0])
STUB=re.search(r"STUB='''(.*?)'''",_src,re.S).group(1)
_cron=cron
def cron():
    db("update ghl_sync_state set rate_window_count=0");return _cron()  # la prueba pide muchas pasadas seguidas: sin el tope de ráfaga
T=int(db("select tenant_id from agora_ghl_connections where status='conectada' order by tenant_id limit 1") or 0)
ok(T>0,f'hay una subcuenta conectada ({T})')
ok(db("show tables like 'agora_notif_conversaciones'")=='agora_notif_conversaciones' and db("show tables like 'agora_push_entregas'")=='agora_push_entregas','la migración 028 crea el estado de cada conversación y las entregas por equipo')
e1,ad=C('ejecutivo1.asocim@agora.test'),C('admin.asocim@agora.test')
SUF=str(int(time.time())%100000)
def hasta(cond,veces=4):
    # La cuenta reparte sus consultas: si en esa pasada no le tocó turno a los leads, va en la siguiente (como cada minuto en el servidor).
    for _ in range(veces):
        if cond():return True
        time.sleep(1.2);cron()
    return cond()
def avisos(c,tipo):return [x for x in c.call('notificaciones')[1]['items'] if x['tipo']==tipo]
def put_contacto(k,datos):
    r=urllib.request.Request('http://127.0.0.1:8099/contacts/'+k,data=json.dumps(datos).encode(),method='PUT',headers={'Authorization':'Bearer pit-prueba','Content-Type':'application/json'})
    return json.loads(urllib.request.urlopen(r).read())
db(f"delete from agora_notifications where tenant_id={T}");db("delete from agora_push_subs");db("delete from agora_push_entregas");fake('/__pushes')
cron();cron()  # marca desde cuándo (mensajes y leads) si hiciera falta

# ---- mensajes
fake('/__entrante',{'conversationId':'c2','body':'¿Tienen cupo en enero?','auto':'Gracias por escribir, ya te atendemos.'});cron()
m=[x for x in avisos(e1,'mensaje') if x['titulo']=='Nuevo mensaje de Camila Reyes' and x['texto']=='Escribió un mensaje nuevo.']
ok(len(m)==1,'avisa aunque una automatización haya contestado antes de la revisión (antes no salía)')
cron();ok(len([x for x in avisos(e1,'mensaje') if x['titulo']=='Nuevo mensaje de Camila Reyes' and x['texto']=='Escribió un mensaje nuevo.'])==1,'otra pasada no lo repite')
fake('/__entrante',{'conversationId':'c0','body':'Mensaje reciente 24662'});cron()
fake('/__entrante',{'conversationId':'c2','body':'Mensaje tardío 24662','fecha':int(time.time()*1000)-90000});cron()
ok(any(x['texto']=='Mensaje tardío 24662' for x in avisos(e1,'mensaje')),'avisa de un mensaje que la cuenta lista tarde, con fecha anterior a otro ya avisado (antes se perdía)')
# El contacto de c1 era de administración; se reasigna a Paola en la cuenta, pero la conversación todavía marca a administración.
put_contacto('k1',{'assignedTo':'u-paola'});db("delete from contact_profile_cache where contact_id='k1'")
fake('/__entrante',{'conversationId':'c1','body':'Hola, soy Marcos 24662'});cron()
ok(any(x['texto']=='Hola, soy Marcos 24662' for x in avisos(e1,'mensaje')),'el aviso va al responsable actual del contacto (como la Bandeja)')
ok(not any(x['texto']=='Hola, soy Marcos 24662' for x in avisos(ad,'mensaje')),'y no al responsable anterior que la conversación aún marca')
put_contacto('k1',{'assignedTo':'u-admin'});db("delete from contact_profile_cache where contact_id='k1'")
fake('/__entrante',{'conversationId':'c0','body':'Otro más 24662'});fake('/__entrante',{'conversationId':'c0','body':'Y otro 24662'});cron()
ok(any(x['texto']=='Y otro 24662' for x in avisos(e1,'mensaje')),'dos mensajes seguidos del mismo chat: avisa con el último')

# ---- leads
db(f"update agora_settings set data=json_set(data,'$.prox',0) where tenant_id={T} and setting_key='notif.leads'")
ya=fake('/__lead',{'name':'Lina Reciente'+SUF,'assignedTo':'u-paola'})['id'];time.sleep(1.1);cron()
ok(hasta(lambda:any(x['titulo']=='Nuevo lead: Lina Reciente'+SUF for x in avisos(e1,'lead'))),'un lead nuevo avisa')
tarde=time.strftime('%Y-%m-%dT%H:%M:%SZ',time.gmtime(time.time()-150))
fake('/__lead',{'name':'Tomás Tardío'+SUF,'assignedTo':'u-paola','dateAdded':tarde});time.sleep(1.1);cron()
ok(hasta(lambda:any(x['titulo']=='Nuevo lead: Tomás Tardío'+SUF for x in avisos(e1,'lead'))),'un lead que la búsqueda muestra tarde, con fecha anterior al último avisado, también avisa (antes se perdía)')
cron();ok(len([x for x in avisos(e1,'lead') if x['titulo'] in ('Nuevo lead: Lina Reciente'+SUF,'Nuevo lead: Tomás Tardío'+SUF)])==2,'el margen de 10 minutos no repite avisos')
viejo=time.strftime('%Y-%m-%dT%H:%M:%SZ',time.gmtime(time.time()-30*86400))
fake('/__lead',{'name':'Viejo Importado'+SUF,'assignedTo':'u-paola','dateAdded':viejo});time.sleep(1.1);cron()
ok(not any('Viejo Importado'+SUF in x['titulo'] for x in avisos(e1,'lead')),'lo anterior a cuando empezaron los avisos no avisa')

# ---- push: caída pasajera, reintento y una sola entrega
F=Equipo('https://push.ejemplo.test/send/falla-24662-'+SUF);st,r=e1.call('push','POST',{**F.sub(),'equipo':'Teléfono 24662'})
ok(st==200,'se anota un equipo cuyo servicio fallará dos veces')
db("update agora_push_subs set fallos=25,last_ok_at=UTC_TIMESTAMP() where endpoint_hash=sha2('"+F.ep+"',256)")
fake('/__pushes');fake('/__entrante',{'conversationId':'c0','body':'Prueba de reintento 24662'})
def pasada():db("update agora_push_entregas set ultimo_at=ultimo_at-interval 20 second");return cron()
pasada()
ok(db("select count(*) from agora_push_entregas e join agora_push_subs s on s.id=e.sub_id where s.endpoint_hash=sha2('"+F.ep+"',256) and e.ok=0 and e.intentos=1")=='1','el primer intento falla (503) y queda pendiente, no perdido')
ok(len(e1.call('push')[1]['equipos'])==1,'un equipo con fallos viejos que hace poco recibió avisos no se borra')
pasada();pasada()
rx=[y for _,y in recibidos(F) if y['body']=='Prueba de reintento 24662']
ok(len(rx)==3 and db("select ok from agora_push_entregas e join agora_push_subs s on s.id=e.sub_id where s.endpoint_hash=sha2('"+F.ep+"',256)")=='1',f'dos intentos fallidos y el tercero llega ({len(rx)} intentos)')
ok(rx and re.match(r'^c[0-9a-f]{20}$',rx[0]['tag']),'con la etiqueta de su chat (los avisos de un mismo chat se agrupan)')
pasada();ok(len([y for _,y in recibidos(F) if y['body']=='Prueba de reintento 24662'])==3,'ya entregado, otra pasada no lo vuelve a mandar')
ok(db("select fallos from agora_push_subs where endpoint_hash=sha2('"+F.ep+"',256)")=='0','al llegar, el contador de fallos del equipo vuelve a cero')
# Rechazo definitivo: no se insiste.
G=Equipo('https://push.ejemplo.test/send/gone-24662-'+SUF);e1.call('push','POST',G.sub())
fake('/__entrante',{'conversationId':'c0','body':'Equipo dado de baja 24662'});pasada();pasada()
ok(len([1 for x in fake('/__pushes',method='GET')['pushes'] if x['u']==G.ep])==1,'un equipo que el servicio da por borrado recibe un solo intento y se quita')
dg=subprocess.run(['php',os.path.join(SRV,'bin/diagnostico.php')],capture_output=True,text=True).stdout
ok(re.search(r'Avisos push \(24 h\)\s+\d+ entregados · \d+ sin entregar · \d+ en reintento · \d+ equipos',dg),'el diagnóstico muestra cómo fueron los avisos push')

# ---- código de la pantalla y del trabajador de servicio
sw=open(os.path.join(RAIZ,'public_html/sw.js'),encoding='utf-8').read();app=open(os.path.join(RAIZ,'public_html/assets/agora-app.js'),encoding='utf-8').read()
ok("pushsubscriptionchange" in sw and 'agora-push-renovar' in sw,'el trabajador de servicio renueva la suscripción si el navegador la cambia')
ok(re.search(r"const safari=.*\n.*if\((?:!prueba&&)?!safari&&open\.some",sw),'en Safari siempre muestra el aviso (si no, Safari da de baja la suscripción)')
ok('pushRenovar(true); }, 2500)' in app and "d.type === 'agora-push-renovar'" in app,'al entrar y cuando el trabajador de servicio lo pide, el equipo se vuelve a anotar')

# ---- pantalla: con el permiso ya dado, al entrar el equipo se anota solo
with sync_playwright() as pw:
    br=pw.chromium.launch(executable_path='/opt/pw-browsers/chromium',args=['--no-sandbox'])
    try:
        for w,h in ((1280,800),(390,844)):
            db("delete from agora_push_subs");eq=Equipo(f'https://push.ejemplo.test/send/renovar-{w}')
            limpiar();ctx=br.new_context(viewport={'width':w,'height':h});ctx.grant_permissions(['notifications'],origin=B)
            ctx.add_init_script("try{localStorage.setItem('__perm','granted')}catch(e){}")
            ctx.add_init_script(STUB.replace('%P',b64u(eq.pub)).replace('%A',b64u(eq.auth)).replace('%E',eq.ep))
            pg=ctx.new_page();pg.errs=[];pg.on('pageerror',lambda e:pg.errs.append(str(e)))
            pg.goto(B+'/entrar');pg.wait_for_timeout(1200);pg.locator('input').first.fill('ejecutivo1.asocim@agora.test');pg.locator('input[type=password]').fill(P);pg.keyboard.press('Enter')
            pg.wait_for_timeout(6500)
            eqs=e1.call('push')[1]['equipos']
            ok(len(eqs)==1 and pg.locator('.push-prompt').count()==0,f'{w}px: con el permiso ya dado, el equipo vuelve a quedar anotado sin preguntar ({len(eqs)})')
            ok(not pg.errs,f'{w}px: sin errores en la pantalla {pg.errs[:2]}')
            ctx.close()
    finally:br.close()
db("delete from agora_push_subs");db("delete from agora_push_entregas")
print(n,'comprobaciones')
