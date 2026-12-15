#!/usr/bin/env python3
# © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt.
"""Agora New App 2.34.0 · Avisos push al teléfono y al escritorio (pedido del usuario).
Servidor: clave pública estable (sale de app_key), equipos por persona (validación, tope, ajenos), «Probar», y que cada notificación
de la campana salga cifrada (RFC 8291, se descifra aquí) con firma VAPID válida (RFC 8292), una sola vez y solo a sus equipos;
un equipo borrado por el servicio (410) se quita y lo viejo no se manda.
Pantalla (ordenador y teléfono): ventana «Activa los avisos», menú «Avisos en este equipo» con «Probar», línea en la campana,
el trabajador de servicio muestra el aviso (o no, si Ágora está a la vista), /contactos/<id> abre la ficha y salir quita el equipo.
Requiere la API local con AGORA_PUSH_FAKE y la cuenta simulada (con /__push). Uso: python3 tests/fixes-2340.py"""
import os,re,time,json,base64,subprocess,urllib.request,shlex
import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));from menu_cuenta import abrir_cuenta
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'widgets-ui.py'),encoding='utf-8').read().split('adm=limpiar_datos()')[0])
from cryptography.hazmat.primitives.asymmetric import ec
from cryptography.hazmat.primitives import serialization,hashes
from cryptography.hazmat.primitives.kdf.hkdf import HKDF
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from cryptography.hazmat.primitives.asymmetric.utils import encode_dss_signature
RAIZ=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..');SRV=os.path.join(RAIZ,'servidor')
B=os.environ.get('TEST_BASE_URL',B)
FAKE=os.environ.get('TEST_FAKE_URL','http://127.0.0.1:8099')
DB=shlex.split(os.environ.get('TEST_DB_CMD','mysql --default-character-set=utf8mb4 --socket=/tmp/mdb/run/mysql.sock agora_erp -N'))
def db(sql):return subprocess.run(DB+['-e',sql],capture_output=True,text=True,check=True).stdout.strip()
def limpiar():db('delete from agora_rate_limits')
def cron():
    db("update ghl_sync_state set pulse_next_at=0,request_not_before=0,failures=0");db("update agora_settings set data=json_set(data,'$.prox',0) where setting_key='notif.leads'")
    return subprocess.run(['php',os.path.join(SRV,'bin/cron.php'),'--once'],capture_output=True,text=True,env=dict(os.environ,AGORA_GHL_FAKE=FAKE,AGORA_PUSH_FAKE=FAKE,APP_ENV='development'),timeout=120).stdout
def fake(path,body=None,method='POST'):
    r=urllib.request.Request(FAKE+path,data=json.dumps(body or {}).encode() if method=='POST' else None,method=method,headers={'Authorization':'Bearer pit-prueba','Content-Type':'application/json'})
    return json.loads(urllib.request.urlopen(r).read())
def b64u(b):return base64.urlsafe_b64encode(b).rstrip(b'=').decode()
def d64u(s):return base64.urlsafe_b64decode(s+'='*(-len(s)%4))
class Equipo:
    """Un navegador de mentira: su par de claves y su secreto, como los entrega pushManager.subscribe()."""
    def __init__(s,ep):
        s.k=ec.generate_private_key(ec.SECP256R1());s.pub=s.k.public_key().public_bytes(serialization.Encoding.X962,serialization.PublicFormat.UncompressedPoint);s.auth=os.urandom(16);s.ep=ep
    def sub(s):return {'endpoint':s.ep,'keys':{'p256dh':b64u(s.pub),'auth':b64u(s.auth)}}
    def leer(s,body):
        salt,rs,idl=body[:16],body[16:20],body[20];sp=body[21:21+idl];ct=body[21+idl:]
        shared=s.k.exchange(ec.ECDH(),ec.EllipticCurvePublicKey.from_encoded_point(ec.SECP256R1(),sp))
        ikm=HKDF(hashes.SHA256(),32,s.auth,b'WebPush: info\x00'+s.pub+sp).derive(shared)
        cek=HKDF(hashes.SHA256(),16,salt,b'Content-Encoding: aes128gcm\x00').derive(ikm);nonce=HKDF(hashes.SHA256(),12,salt,b'Content-Encoding: nonce\x00').derive(ikm)
        pt=AESGCM(cek).decrypt(nonce,ct,None);return json.loads(pt.rstrip(b'\x00')[:-1])
def recibidos(eq):
    out=[]
    for x in fake('/__pushes',method='GET')['pushes']:
        if x['u']==eq.ep:out.append((x,eq.leer(base64.b64decode(x['b']))))
    return out
def vapid_ok(h,clave):
    m=re.match(r'vapid t=([^,]+), k=(\S+)',h.get('Authorization',''))
    if not m or m.group(2)!=clave:return False
    head,claim,sig=m.group(1).split('.');raw=d64u(sig)
    pub=ec.EllipticCurvePublicKey.from_encoded_point(ec.SECP256R1(),d64u(clave))
    try:pub.verify(encode_dss_signature(int.from_bytes(raw[:32],'big'),int.from_bytes(raw[32:],'big')),(head+'.'+claim).encode(),ec.ECDSA(hashes.SHA256()));c=json.loads(d64u(claim))
    except Exception:return False
    return c['aud']=='https://push.ejemplo.test' and c['exp']>time.time() and c['sub'].startswith('mailto:')
fake('/__pushes');db("delete from agora_push_subs");db("delete from agora_push_envios");db("delete from agora_push_entregas")
ok(db("show tables like 'agora_push_subs'")=='agora_push_subs','la migración 019 crea las tablas de equipos y envíos')
# ---- servidor
anon=C.__new__(C);anon.cj=__import__('http.cookiejar').cookiejar.CookieJar();anon.op=urllib.request.build_opener(urllib.request.HTTPCookieProcessor(anon.cj));anon.ws=None
ok(anon.call('push/clave')[0]==401,'sin sesión no hay clave ni equipos')
e1,ad=C('ejecutivo1.asocim@agora.test'),C('admin.asocim@agora.test')
st,k=e1.call('push/clave');clave=k.get('clave','')
ok(st==200 and len(d64u(clave))==65 and d64u(clave)[0]==4,'la clave pública del servidor es un punto P-256 de 65 bytes')
ok(ad.call('push/clave')[1]['clave']==clave,'es la misma para todos y en cada consulta (sale de app_key: igual en mi y en nueva)')
A=Equipo('https://push.ejemplo.test/send/equipo-a');G=Equipo('https://push.ejemplo.test/send/gone-b')
for malo,txt in (({'endpoint':'http://push.ejemplo.test/x','keys':A.sub()['keys']},'sin https'),({'endpoint':A.ep,'keys':{'p256dh':'corto','auth':'x'}},'claves rotas'),({'endpoint':'javascript:alert(1)'},'dirección inventada')):
    ok(e1.call('push','POST',malo)[0]==422,f'se rechaza una suscripción {txt}')
st,r=e1.call('push','POST',{**A.sub(),'equipo':'Android · Chrome <b>x</b>'})
ok(st==200 and len(r['equipos'])==1 and '<' not in r['equipos'][0]['equipo'],'se guarda el equipo (sin HTML en el nombre)')
ok(e1.call('push','POST',{**A.sub(),'equipo':'Android · Chrome'})[1]['equipos'].__len__()==1,'el mismo equipo no se duplica')
ok(ad.call('push')[1]['equipos']==[],'cada persona ve solo sus equipos')
eid=r['equipos'][0]['id'];ad.call('push','DELETE',{'id':eid});ok(len(e1.call('push')[1]['equipos'])==1,'nadie quita el equipo de otro')
st,p=e1.call('push/probar','POST',{});ok(st==200 and p['enviados']==1,'«Probar» envía un aviso')
rx=recibidos(A);ok(len(rx)==1 and rx[0][1]['title']=='Ágora' and rx[0][1]['data']['path']=='/centro','el aviso llega cifrado y se descifra con las claves del equipo (RFC 8291)')
h=rx[0][0]['h'];ok(vapid_ok(h,clave),'con la firma del servidor válida para el servicio de avisos (VAPID, RFC 8292)')
ok(h.get('Content-Encoding')=='aes128gcm' and h.get('TTL')=='86400' and h.get('Urgency')=='high','con cifrado aes128gcm, vida de un día y urgencia alta')
ok(ad.call('push/probar','POST',{'equipoId':eid})[0]==404,'la prueba no puede apuntar a un equipo ajeno')
extra=Equipo('https://push.ejemplo.test/send/extra-2340')
extra_id=next(x['id'] for x in e1.call('push','POST',extra.sub())[1]['equipos'] if x['id']!=eid)
fake('/__pushes')
prueba_id='a1'*16
ok(e1.call('push/probar','POST',{'equipoId':eid,'pruebaId':'inválido'})[0]==422,'se rechaza un identificador de prueba inválido')
ok(e1.call('push/probar','POST',{'equipoId':eid,'pruebaId':prueba_id})[1]['enviados']==1 and len(recibidos(A))==1 and not recibidos(extra),'la campana prueba solo el equipo indicado')
ok(recibidos(A)[0][1].get('pruebaId')==prueba_id,'la carga cifrada identifica el intento que espera la campana')
e1.call('push','DELETE',{'id':extra_id})
# ---- notificaciones → push
fake('/__pushes');cron()
fake('/__entrante',{'conversationId':'c0','body':'Hola, ¿siguen las inscripciones?'})
out=cron();rx=recibidos(A)
ok(re.search(r'[1-9]\d* aviso\(s\) push',out),f'el cron manda los avisos: {out.strip()[-70:]}')
msg=[y for _,y in rx if y['title']=='Nuevo mensaje de Lucía Fernández' and y['body']=='Hola, ¿siguen las inscripciones?']
ok(msg and msg[0]['data']['path']=='/conversations/c0','el mensaje nuevo llega al teléfono de su responsable y abre esa conversación')
ok(msg and msg[0]['unread']>=1 and re.match(r'^c[0-9a-f]{20}$',msg[0]['tag']),'con el número de no leídas (para el ícono) y la etiqueta de su chat (2.46.62: los de un mismo chat se agrupan)')
cnt=len(rx);cron();ok(len(recibidos(A))==cnt,'cada notificación sale una sola vez')
lead=fake('/__lead',{'name':'Rosa Avisos','assignedTo':'u-paola','phone':'+584145550000'})['id'];time.sleep(1.1);cron()
ok(any(y['title']=='Nuevo lead: Rosa Avisos' and y['data']['path']=='/contactos/'+lead for _,y in recibidos(A)),'el lead nuevo llega y abre su ficha (/contactos/<id>)')
ok(db("select count(*) from agora_push_entregas e join agora_notifications n on n.id=e.notification_id where n.user_id<>4")=='0','a quien no tiene equipos no se le manda nada')
db("insert into agora_notifications(user_id,tenant_id,tipo,titulo,texto,enlace,clave,created_at) values(4,1,'x','Aviso viejo 2340','','/centro','viejo2340',NOW()-interval 2 hour)")
cron();ok(not any(y['title']=='Aviso viejo 2340' for _,y in recibidos(A)),'lo de hace más de 15 minutos no se manda (no llega una lluvia de avisos al activar)')
db("delete from agora_notifications where clave='viejo2340'")
e1.call('push','POST',G.sub());ok(len(e1.call('push')[1]['equipos'])==2,'una persona puede tener varios equipos')
fake('/__entrante',{'conversationId':'c0','body':'Segundo mensaje 2340'});cron()
ok(any(y['body']=='Segundo mensaje 2340' for _,y in recibidos(A)) and len(recibidos(G))==1,'cada aviso va a todos sus equipos')
ok(len(e1.call('push')[1]['equipos'])==1,'el equipo que el servicio da por borrado (410) se quita solo')
for i in range(12):e1.call('push','POST',Equipo(f'https://push.ejemplo.test/send/tope{i}').sub())
ok(len(e1.call('push')[1]['equipos'])==10,'tope de 10 equipos por persona (se quitan los más viejos)')
db("delete from agora_push_subs where endpoint like '%tope%'")
st,r=e1.call('push','DELETE',{'endpoint':A.ep});ok(st==200 and r['equipos']==[],'quitar este equipo')
ok(e1.call('push','DELETE',{})[0]==422,'quitar sin decir cuál se rechaza')
# ---- pantalla
STUB='''(()=>{let perm='default';try{perm=localStorage.getItem('__perm')||'default'}catch{};const subs={};
Object.defineProperty(Notification,'permission',{get:()=>perm,configurable:true});
Notification.requestPermission=async()=>{perm='granted';try{localStorage.setItem('__perm',perm)}catch{};return perm};
const mk=(ep,key)=>({endpoint:ep,options:{applicationServerKey:key},toJSON(){return{endpoint:ep,keys:{p256dh:'%P',auth:'%A'}}},unsubscribe:async()=>{delete subs.x;window.__baja=(window.__baja||0)+1;return true}});
PushManager.prototype.subscribe=async function(o){subs.x=mk('%E',o.applicationServerKey.buffer||o.applicationServerKey);return subs.x};
PushManager.prototype.getSubscription=async function(){return subs.x||null};
window.__perm=v=>perm=v;})();'''
with sync_playwright() as pw:
    br=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/opt/pw-browsers/chromium'),args=['--no-sandbox'])
    try:
        for w,h in ((1280,800),(390,844)):
            eq=Equipo(f'https://push.ejemplo.test/send/ui-{w}')
            limpiar();ctx=br.new_context(viewport={'width':w,'height':h});ctx.grant_permissions(['notifications'],origin=B);ctx.add_init_script("try{localStorage.setItem('agora.avisos.auto','1')}catch(e){}");ctx.add_init_script(STUB.replace('%P',b64u(eq.pub)).replace('%A',b64u(eq.auth)).replace('%E',eq.ep))
            pg=ctx.new_page();pg.errs=[];pg.on('pageerror',lambda e:pg.errs.append(str(e)))
            pg.goto(B+'/entrar');pg.wait_for_timeout(1200);pg.locator('input').first.fill('ejecutivo1.asocim@agora.test');pg.locator('input[type=password]').fill(P);pg.keyboard.press('Enter')
            pg.wait_for_selector('.push-prompt',timeout=25000);pg.wait_for_timeout(500)
            ok('Activa los avisos' in pg.inner_text('.push-prompt'),f'{w}px: al entrar pregunta «Activa los avisos»')
            if w==390:pg.screenshot(path=os.environ.get('SHOT','/tmp')+'/push-pregunta.png')
            pg.click('[data-push-si]');pg.wait_for_timeout(1500)
            eqs=e1.call('push')[1]['equipos'];ok(any(x['hash'] for x in eqs) and len(eqs)==1 and pg.locator('.push-prompt').count()==0,f'{w}px: «Activar» deja este equipo recibiendo avisos ({eqs[0]["equipo"] if eqs else "-"})')
            abrir_cuenta(pg);pg.wait_for_selector('[data-push]');pg.click('[data-push]');pg.wait_for_selector('[data-push-probar]',timeout=8000)
            ok('Este equipo' in pg.inner_text('[role=dialog]') and pg.locator('[data-push-activar]').count()==0,f'{w}px: «Avisos en este equipo» lo marca como «Este equipo»')
            fake('/__pushes');pg.click('[data-push-probar]')
            pg.get_by_role('status').filter(has_text='Esperando confirmación de este equipo').wait_for()
            ok(any(y['title']=='Ágora' for _,y in recibidos(eq)),f'{w}px: «Probar» manda el aviso a este equipo')
            if w==1280:pg.screenshot(path=os.environ.get('SHOT','/tmp')+'/push-ventana.png')
            pg.keyboard.press('Escape');pg.wait_for_timeout(400)
            # el trabajador de servicio: con Ágora a la vista no muestra el aviso del sistema; sin Ágora abierta, sí
            pg.goto(B+'/centro');pg.wait_for_function('navigator.serviceWorker.controller!==null',timeout=20000)
            cdp=ctx.new_cdp_session(pg);regs=[];cdp.on('ServiceWorker.workerRegistrationUpdated',lambda e:regs.extend(e['registrations']));cdp.send('ServiceWorker.enable');pg.wait_for_timeout(800)
            rid=next((r['registrationId'] for r in regs if not r.get('isDeleted')),None);ok(rid is not None,f'{w}px: el trabajador de servicio de Ágora está registrado')
            dato=json.dumps({'title':'Nuevo lead: Visible','body':'x','tag':'nvis','data':{'path':'/contactos/'+lead}})
            cdp.send('ServiceWorker.deliverPushMessage',{'origin':B,'registrationId':rid,'data':dato});pg.wait_for_timeout(1200)
            vis=pg.evaluate("navigator.serviceWorker.ready.then(r=>r.getNotifications()).then(l=>l.map(n=>n.title))")
            ok('Nuevo lead: Visible' not in vis,f'{w}px: con Ágora a la vista no se repite el aviso del sistema (lo muestra la campana)')
            cdp.send('ServiceWorker.deliverPushMessage',{'origin':B,'registrationId':rid,'data':json.dumps({'title':'Aviso de prueba','tag':'agora-prueba'})})
            pg.wait_for_function("navigator.serviceWorker.ready.then(r=>r.getNotifications({tag:'agora-prueba'})).then(l=>l.length===1)")
            ok(True,f'{w}px: la prueba sí muestra la notificación nativa con Ágora al frente')
            p2=ctx.new_page();p2.goto('about:blank');pg.goto('about:blank');p2.wait_for_timeout(300)
            cdp.send('ServiceWorker.deliverPushMessage',{'origin':B,'registrationId':rid,'data':json.dumps({'title':'Nuevo lead: Cerrada','body':'Anuncio de Meta','tag':'ncer','data':{'path':'/contactos/'+lead}})});p2.wait_for_timeout(1500)
            pg.goto(B+'/centro');pg.wait_for_timeout(1500)
            nots=pg.evaluate("navigator.serviceWorker.ready.then(r=>r.getNotifications()).then(l=>l.map(n=>({t:n.title,b:n.body,p:n.data&&n.data.path})))")
            ok(any(x['t']=='Nuevo lead: Cerrada' and x['p']=='/contactos/'+lead for x in nots),f'{w}px: con Ágora cerrada, el sistema muestra el aviso con su enlace')
            p2.close()
            pg.goto(B+'/contactos/'+lead);pg.wait_for_timeout(4500)
            ok('Rosa Avisos' in pg.inner_text('main') and pg.url.endswith('/contactos'),f'{w}px: el enlace del aviso abre la ficha del lead')
            pg.click('#b-notif');pg.wait_for_selector('.pop.ntf',timeout=5000)
            pg.wait_for_selector('[data-ntf-probar]')
            ok(not pg.locator('[data-ntf-push]').is_visible(),f'{w}px: la campana ofrece probar el equipo activo')
            fake('/__pushes');pg.click('[data-ntf-probar]')
            pg.get_by_role('status').filter(has_text='Esperando confirmación de este equipo').wait_for()
            entregas=recibidos(eq)
            ok(len(entregas)==1 and len(entregas[0][1].get('pruebaId',''))==32,f'{w}px: la campana espera la prueba de este equipo')
            cdp.send('ServiceWorker.deliverPushMessage',{'origin':B,'registrationId':rid,'data':json.dumps(entregas[0][1])})
            pg.get_by_role('status').filter(has_text='El navegador mostró la prueba').wait_for()
            ok(True,f'{w}px: la campana recibe la confirmación del trabajador de servicio')
            if w==1280:
                pg.click('[data-ntf-probar]')
                pg.get_by_role('status').filter(has_text='este equipo no confirmó la recepción').wait_for(timeout=16000)
                ok(True,'si la entrega no llega, la campana muestra que falta la confirmación')
            pg.keyboard.press('Escape')
            ok(pg.evaluate('document.documentElement.scrollWidth')<=w and not pg.errs,f'{w}px: sin desborde ni errores {pg.errs[:2]}')
            abrir_cuenta(pg);pg.wait_for_selector('[data-logout]');pg.click('[data-logout]');pg.wait_for_timeout(2500)
            ok(e1.call('push')[1]['equipos']==[] ,f'{w}px: al cerrar sesión este equipo deja de recibir avisos')
            ctx.close()
        # Cerrar la invitación permite seguir trabajando y volver a activarlos desde la campana.
        limpiar();ctx=br.new_context(viewport={'width':1280,'height':800});eq=Equipo('https://push.ejemplo.test/send/campana');ctx.add_init_script("try{localStorage.setItem('agora.avisos.auto','1')}catch(e){}");ctx.add_init_script(STUB.replace('%P',b64u(eq.pub)).replace('%A',b64u(eq.auth)).replace('%E',eq.ep))
        pg=ctx.new_page();pg.goto(B+'/entrar');pg.wait_for_timeout(1200)
        pg.locator('input').first.fill('ejecutivo1.asocim@agora.test');pg.locator('input[type=password]').fill(P);pg.keyboard.press('Enter')
        pg.get_by_role('button',name='Ahora no',exact=True).click(timeout=25000)
        pg.reload();pg.get_by_role('button',name='Ahora no',exact=True).click(timeout=25000)
        ok(True,'si aún faltan los avisos, se vuelve a ofrecer activarlos al abrir Ágora')
        pg.click('#b-notif');pg.wait_for_selector('[data-ntf-push]',timeout=5000);pg.screenshot(path=os.environ.get('SHOT','/tmp')+'/push-campana.png')
        pg.click('[data-ntf-push]');pg.wait_for_selector('[data-ntf-probar]:enabled',timeout=8000)
        ok(True,'«Activar en este equipo» funciona directamente desde la campana')
        ctx.close()
    finally:
        br.close()
db("delete from agora_push_subs")
print(n,'comprobaciones')
