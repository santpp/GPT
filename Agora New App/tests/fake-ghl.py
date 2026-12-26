#!/usr/bin/env python3
# © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt.
"""Cuenta simulada (solo desarrollo) para probar Agora New App sin la cuenta real.
Uso: python3 tests/fake-ghl.py 8099  y arrancar la API con APP_ENV=development AGORA_GHL_FAKE=http://127.0.0.1:8099
Responde con la misma forma que la API v2 en las rutas que usa el motor. Anota cada petición en fake-ghl.log."""
import os,json,sys,time,re
from http.server import BaseHTTPRequestHandler,HTTPServer
from datetime import datetime, timedelta, timezone
from urllib.parse import urlparse,parse_qs
LOC='LOCasocim000000001'
NOW=int(time.time()*1000)
USERS=[{'id':'u-admin','name':'Valentina Castillo','firstName':'Valentina','lastName':'Castillo','email':'admin.asocim@agora.test','roles':{'type':'account','role':'admin'},'permissions':{}},
       {'id':'u-paola','name':'Paola Rojas','firstName':'Paola','lastName':'Rojas','email':'ejecutivo1.asocim@agora.test','roles':{'type':'account','role':'user'},'permissions':{'conversationsEnabled':True,'contactsEnabled':True,'opportunitiesEnabled':True}}]
CONTACTS={f'k{i}':{'id':f'k{i}','locationId':LOC,'contactName':n,'firstName':n.split()[0],'lastName':n.split()[1],'email':f'{n.split()[0].lower()}@ejemplo.test','phone':f'+58414000000{i}','assignedTo':a,'tags':['cliente'],'dateAdded':(__import__('datetime').datetime.utcnow()-__import__('datetime').timedelta(days=[0,5,20,60][i])).strftime('%Y-%m-%dT%H:%M:%SZ'),'customFields':[]}
          for i,(n,a) in enumerate([('Lucía Fernández','u-paola'),('Marcos Ortega','u-admin'),('Camila Reyes','u-paola'),('Pedro Navarro',None)])}
CONVS=[{'id':f'c{i}','locationId':LOC,'contactId':k,'contactName':c['contactName'],'fullName':c['contactName'],'phone':c['phone'],'email':c['email'],'lastMessageType':'TYPE_WHATSAPP' if i%2==0 else 'TYPE_SMS',
        'lastMessageBody':['Hola, ¿tienen cupo el sábado?','Gracias, quedo atento','¿Cuánto cuesta el plan anual?','Buenas tardes'][i],'lastMessageDate':NOW-i*600000,'lastMessageDirection':'inbound','unreadCount':[2,0,1,0][i],
        'assignedTo':c['assignedTo'],'type':'TYPE_PHONE'} for i,(k,c) in enumerate(CONTACTS.items())]
MSGS={cv['id']:[{'id':f"{cv['id']}-m{j}",'conversationId':cv['id'],'contactId':cv['contactId'],'locationId':LOC,'body':t,'direction':d,'dateAdded':f'2026-11-13T1{j}:00:00.000Z','messageType':cv['lastMessageType'],'status':'delivered','attachments':[],
      # 2.19.1: quién envió el saliente (en las pares, un usuario de la cuenta; en las impares, una automatización)
      **({} if d!='outbound' else ({'userId':USERS[0]['id'],'source':'api'} if int(cv['id'][1:])%2==0 else {'source':'workflow'}))}
      for j,(t,d) in enumerate([('Hola, buenos días','inbound'),('¡Hola! ¿En qué te ayudo?','outbound'),(cv['lastMessageBody'],'inbound')])] for cv in CONVS}
if os.getenv('AGORA_TEST_EXTERNAL_CHAT')=='1':
    for key in ('phone','email'):
        CONTACTS['k2'][key]=CONVS[2][key]=''
    MSGS['c2'][1].pop('userId',None)
    MSGS['c2'][1]['source']='whatsapp_business_app'
    MSGS['c0'].append(dict(MSGS['c0'][1],id='c0-unknown',source='',userId=None))

PIPES=[{'id':'p1','name':'Embudo de ventas','stages':[{'id':'s1','name':'Lead nuevo'},{'id':'s2','name':'Propuesta enviada'},{'id':'s3','name':'Negociación'}]}]
OPPS=[{'id':f'o{i}','name':n,'contactId':k,'contact':{'id':k,'name':CONTACTS[k]['contactName'],'email':CONTACTS[k]['email'],'phone':CONTACTS[k]['phone']},'monetaryValue':v,'pipelineId':'p1','pipelineStageId':st,'status':s,'assignedTo':CONTACTS[k]['assignedTo'],'locationId':LOC,'updatedAt':'2026-11-12T10:00:00Z','lastStatusChangeAt':'2026-11-12T10:00:00Z','createdAt':'2026-11-01T10:00:00Z'}
      for i,(n,k,v,st,s) in enumerate([('Reserva sábado','k0',250,'s1','open'),('Plan anual','k2',900,'s2','open'),('Curso intensivo','k1',300,'s3','won'),('Asesoría','k3',150,'s1','open')])]
SENT=[]
NOTES={}
TASKS=[]
SOCIAL_ACCOUNTS=[{'id':'acc-fb','profileId':'fb1','name':'ASOCIM Admisiones','platform':'facebook','type':'page','isExpired':False},
 {'id':'acc-ig','profileId':'ig1','name':'@asocim','platform':'instagram','type':'business','isExpired':False},
 {'id':'acc-li','profileId':'li1','name':'ASOCIM','platform':'linkedin','type':'page','isExpired':True}]
POSTS=[{'_id':'post-ig','summary':'Así fue la graduación de la cohorte de octubre.','status':'published','platform':'instagram','accountIds':['acc-ig'],'displayDate':'2026-11-08T18:00:00.000Z','publishedAt':'2026-11-08T18:00:00.000Z','media':[{'url':'https://ejemplo.test/grad.jpg','type':'image/jpeg'}],'type':'post','source':'native'},
 {'_id':'post-pub','summary':'Abrimos inscripciones para el diplomado de enero.','status':'published','platform':'facebook','accountIds':['acc-fb'],'displayDate':'2026-11-10T14:00:00.000Z','publishedAt':'2026-11-10T14:00:00.000Z','media':[],'type':'post','source':'composer'},
 {'_id':'post-err','summary':'Clase abierta este sábado.','status':'failed','error':'Token de la página vencido','platform':'linkedin','accountIds':['acc-li'],'displayDate':'2026-11-12T15:00:00.000Z','media':[],'type':'post','source':'composer'}]
# Casos aislados para probar la búsqueda de contratos sin alterar las demás pruebas.
PRUEBA_CONTRATOS=os.getenv('AGORA_TEST_CONTRACT_SEARCH')=='1'
if os.getenv('AGORA_TEST_CHAT_ACTIONS')=='1':
    CONTACTS['k0']['profilePhoto']='https://scontent.example.fbcdn.net/agora-test-avatar.svg'
    CONVS[0]['profilePhoto']=CONTACTS['k0']['profilePhoto']
    for msg_id, channel, date_added in [
        ('chat-ig','TYPE_INSTAGRAM','2026-11-13T15:00:00.000Z'),
        ('chat-fb','TYPE_FACEBOOK','2026-11-13T16:00:00.000Z'),
        ('chat-email','TYPE_EMAIL',datetime.now(timezone.utc).isoformat(timespec='milliseconds')),
    ]:
        MSGS['c0'].append(dict(MSGS['c0'][0],id=msg_id,messageType=channel,dateAdded=date_added))

if os.getenv('AGORA_TEST_WHATSAPP_AUDIO')=='1':
    MSGS['c0'][-1]['dateAdded']=time.strftime('%Y-%m-%dT%H:%M:%SZ',time.gmtime(time.time()-60))
    for key in ('contactName','fullName'):
        CONVS[0][key]=''
if os.getenv('AGORA_TEST_UNASSIGNED_LEADS')=='1':
    today=datetime.now(timezone.utc).replace(hour=0,minute=0,second=0,microsecond=0)
    for key,day,assignee in [('lead-today',today,None),('lead-yesterday',today-timedelta(days=1),None),
                             ('lead-tomorrow',today+timedelta(days=1),None),('lead-assigned',today,'u-paola')]:
        CONTACTS[key]=dict(CONTACTS['k0'],id=key,dateAdded=day.strftime('%Y-%m-%dT%H:%M:%SZ'),assignedTo=assignee)
def contacto_contrato(k,nombre,responsable='u-paola',correo='',telefono=''):
    nombres=nombre.split(' ',1)
    return dict(CONTACTS['k0'],id=k,contactName=nombre,firstName=nombres[0],lastName=nombres[1],
                assignedTo=responsable,email=correo,phone=telefono)

if PRUEBA_CONTRATOS:
    CONTACTS['contrato-titular']=contacto_contrato('contrato-titular','Eduard Alberto Jiménez',correo='eduard@ejemplo.test',telefono='+58 (412) 555-1234')
    CONTACTS['contrato-ajeno']=contacto_contrato('contrato-ajeno','Eduard Alberto',responsable='u-admin')
    CONTACTS['contrato-parcial']=contacto_contrato('contrato-parcial','Eduard Rojas')
    CONTACTS['contrato-orden']=contacto_contrato('contrato-orden','Lina María')
    for i in range(28):
        k=f'contrato-lina-{i}'
        CONTACTS[k]=contacto_contrato(k,f'Lina María Ejemplo {i}')

def casos_contratos(termino,items):
    if not PRUEBA_CONTRATOS:
        # 2.46.59 · como la cuenta real: con texto, solo los contactos que lo contienen (nombre, correo o teléfono)
        palabras=termino.casefold().split()
        if not palabras:
            return items
        return [c for c in items if all(p in ' '.join(str(c.get(k) or '') for k in ('contactName','firstName','lastName','email','phone')).casefold() for p in palabras)]
    termino=' '.join(termino.casefold().split())
    ids={
        'eduard alberto':['contrato-titular','contrato-ajeno'],
        'alberto':['contrato-parcial','contrato-titular','contrato-ajeno'],
        'jimenez':['contrato-ajeno','contrato-titular'],
        'eduard@ejemplo.test':['contrato-ajeno','contrato-titular'],
        '+584125551234':['contrato-parcial','contrato-titular'],
        'lina maria':[f'contrato-lina-{i}' for i in range(28)]+['contrato-orden'],
    }.get(termino)
    if ids is None:
        return [] if termino=='no existe este contacto' else (items if not termino else items[:4])
    visibles={item['id']:item for item in items}
    return [visibles[k] for k in ids if k in visibles]

def log(*a):
    with open('fake-ghl.log','a') as f:f.write(' '.join(map(str,a))+'\n')
class H(BaseHTTPRequestHandler):
    def log_message(self,*a):pass
    def out(self,code,data):
        b=json.dumps(data).encode();self.send_response(code);self.send_header('Content-Type','application/json');self.send_header('Content-Length',str(len(b)));self.end_headers();self.wfile.write(b)
    def body(self):
        n=int(self.headers.get('Content-Length') or 0);
        raw=self.rfile.read(n)
        if self.path.startswith('/google-oauth2/'):return {k:v[0] for k,v in parse_qs(raw.decode()).items()} # formulario, como lo pide Google
        try:return json.loads(raw or b'{}')
        except Exception:return {}
    def route(self,m):
        u=urlparse(self.path);p=u.path;q={k:v[0] for k,v in parse_qs(u.query).items()}
        if p=='/__firma-solicitudes' and m=='GET':
            return self.out(200,{'solicitudes':getattr(H,'firma_solicitudes',[])})
        if p.startswith(f'/hooks/{LOC}/webhook-trigger/') and m=='POST':
            data=self.body()
            if self.headers.get('Authorization') or not isinstance(data.get('enlace'),str):
                return self.out(422,{'message':'Invalid contract delivery'})
            H.firma_solicitudes=getattr(H,'firma_solicitudes',[])+[{**data,'correoFichaAlDisparar':CONTACTS.get(data.get('contactoId'),{}).get('email')}]
            code=400 if p.endswith('rechazo-pruebas-0001') else 200
            return self.out(code,{})
        if p=='/__post.png':
            import zlib,struct
            def ch(t,d):return struct.pack('>I',len(d))+t+d+struct.pack('>I',zlib.crc32(t+d)&0xffffffff)
            png=b'\x89PNG\r\n\x1a\n'+ch(b'IHDR',struct.pack('>IIBBBBB',4,4,8,2,0,0,0))+ch(b'IDAT',zlib.compress(b''.join(b'\x00'+b'\xe8\x55\x2b'*4 for _ in range(4))))+ch(b'IEND',b'')
            self.send_response(200);self.send_header('Content-Type','image/png');self.send_header('Content-Length',str(len(png)));self.end_headers();self.wfile.write(png);return
        # 2.34.0 · Pruebas: hace de servicio de avisos push (recibe lo cifrado, tal cual). «gone» en la dirección = suscripción borrada (410).
        if p=='/__push' and m=='POST':
            raw=self.rfile.read(int(self.headers.get('Content-Length') or 0));H.pushes=getattr(H,'pushes',[])
            H.pushes.append({'u':q.get('u',''),'h':{k:v for k,v in self.headers.items()},'b':__import__('base64').b64encode(raw).decode()})
            # 2.46.62 · «falla» en la dirección: el servicio responde 503 las dos primeras veces (caída pasajera)
            if 'falla' in q.get('u',''):
                H.fallas=getattr(H,'fallas',{});n=H.fallas.get(q['u'],0);H.fallas[q['u']]=n+1
                if n<2:return self.out(503,{})
            return self.out(410 if 'gone' in q.get('u','') else 201,{})
        if p=='/__pushes':
            r=getattr(H,'pushes',[]);
            if m=='POST':H.pushes=[]
            return self.out(200,{'pushes':r})
        # 2.50.12 · Google de mentira: permiso, salas de Meet y revocación
        if p.startswith('/google-') or p=='/__google':b=self.body()
        if p.startswith('/google-oauth2/'):
            H.g=getattr(H,'g',{'revocado':0,'salas':0,'vencido':False,'sinabrir':False});cid=b.get('client_id','');sec=b.get('client_secret','')
            if p.endswith('/revoke'):H.g['revocado']+=1;return self.out(200,{})
            if cid.startswith('999999'):return self.out(401,{'error':'invalid_client','error_description':'The OAuth client was not found.'})
            if sec!='GOCSPX-secreto_de_prueba1234':return self.out(401,{'error':'invalid_client','error_description':'Unauthorized'})
            if b.get('grant_type')=='refresh_token':return self.out(400,{'error':'invalid_grant'}) if H.g['vencido'] or b.get('refresh_token')!='1//permiso-largo' else self.out(200,{'access_token':'ya29.x','expires_in':3599})
            if not b.get('code','').startswith('bueno'):return self.out(400,{'error':'invalid_grant'})
            import base64
            idt='x.'+base64.urlsafe_b64encode(json.dumps({'email':'reuniones@empresa.test'}).encode()).decode().rstrip('=')+'.x'
            return self.out(200,{'access_token':'ya29.x','refresh_token':'1//permiso-largo','id_token':idt,'scope':'openid email'+('' if b['code']=='bueno-sin-permiso' else ' https://www.googleapis.com/auth/meetings.space.created')})
        if p=='/google-meet/v2/spaces' and m=='POST':
            H.g=getattr(H,'g',{'revocado':0,'salas':0,'vencido':False,'sinabrir':False})
            if H.g['sinabrir'] and b.get('config'):return self.out(403,{'error':{'status':'PERMISSION_DENIED'}})
            H.g['salas']+=1;return self.out(200,{'name':'spaces/x','meetingUri':'https://meet.google.com/abc-defg-hi'+'jklmnop'[H.g['salas']%7]})
        if p=='/__google':
            H.g=getattr(H,'g',{'revocado':0,'salas':0,'vencido':False,'sinabrir':False});H.g.update({k:v for k,v in b.items() if k in H.g});return self.out(200,H.g)
        if p=='/__subidos':return self.out(200,{'subidos':getattr(H,'subidos',[]),'enviados':SENT})
        if p=='/__firmado' and m=='PUT':
            H.firmado=len(self.rfile.read(int(self.headers['Content-Length'])));return self.out(200,{})
        if p=='/conversations/messages/upload/initiate' and m=='POST':
            b=self.body();H.inicio=b
            return self.out(200,{'uploadUrl':'http://127.0.0.1:%d/__firmado'%self.server.server_address[1],'uploadId':'u1','filePath':'location/x/'+b['filename'],'expiresAt':0,'maxFileSize':104857600})
        if p=='/conversations/messages/upload/complete' and m=='POST':
            b=self.body();i=H.inicio
            if H.firmado!=i['fileSize'] or b['uploadId']!='u1':return self.out(400,{'message':'Incomplete upload'})
            H.subidos=getattr(H,'subidos',[])+[{'nombre':b['filename'],'tipo':i['contentType'],'bytes':H.firmado,'via':'firmada'}]
            return self.out(200,{'uploadedFiles':{b['filename']:f'https://ejemplo.test/a/{len(H.subidos)}/grande'+b['filename'][-4:]},'metadata':{}})
        if p=='/conversations/messages/upload' and m=='POST':
            from email.parser import BytesParser
            from email.policy import default
            raw=self.rfile.read(int(self.headers['Content-Length']))
            parts=BytesParser(policy=default).parsebytes(
                b'Content-Type: '+self.headers['Content-Type'].encode()+b'\r\n\r\n'+raw)
            form={part.get_param('name',header='content-disposition'):part for part in parts.iter_parts()}
            audio=form['fileAttachment'].get_payload(decode=True)
            if form['fileAttachment'].get_content_type()!='audio/ogg':  # 2.50.11 · fotos y archivos
                nombre=form['fileAttachment'].get_filename()
                H.fallo_subida=not getattr(H,'fallo_subida',False) if 'cuenta-falla' in nombre else False
                if H.fallo_subida:return self.out(422,{'message':'File rejected'})
                if len(audio)>5*1024*1024 or self.headers.get('Version')!='v3':return self.out(413,{'message':'Too large'})
                H.subidos=getattr(H,'subidos',[])+[{'nombre':nombre,'tipo':form['fileAttachment'].get_content_type(),'bytes':len(audio),'via':'directa'}]
                return self.out(200,{'uploadedFiles':{nombre:f'https://ejemplo.test/a/{len(H.subidos)}/{__import__("urllib.parse").parse.quote(nombre)}'}})
            opus=audio.find(b'OpusHead')
            if not (self.headers.get('Authorization','').startswith('Bearer pit-')
                    and self.headers.get('Version')=='v3'
                    and form['locationId'].get_content().strip()==LOC
                    and form['conversationId'].get_content().strip()=='c0'
                    and form['contactId'].get_content().strip()=='k0'
                    and form['fileAttachment'].get_filename()=='Mensaje de Voz del Ejecutivo.ogg'
                    and form['fileAttachment'].get_content_type()=='audio/ogg'
                    and 0<len(audio)<=512_000
                    and audio.startswith(b'OggS') and opus>=0 and audio[opus+9:opus+10]==b'\x01'):
                return self.out(422,{'message':'Invalid audio upload'})
            log(m,p,'audio',len(audio))
            return self.out(200,{'uploadedFiles':{'fileAttachment':'https://ejemplo.test/nota-de-voz.ogg'}})
        b=self.body() if m in('POST','PUT','DELETE') else {}
        log(m,self.path,self.headers.get('Version'),json.dumps(b)[:200] if b else '')
        if not (self.headers.get('Authorization') or '').startswith('Bearer pit-'):return self.out(401,{'message':'Invalid JWT'})
        if p==f'/locations/{LOC}':return self.out(200,{'location':{'id':LOC,'name':'ASOCIM Admisiones','companyId':'comp-asocim'}})
        if re.match(r'^/saas/companies/[\w-]+/wallet-transactions$',p) and m=='POST':
            tx=[{'locationId':LOC,'locationName':'ASOCIM Admisiones','amount':-1.25,'type':'SMS','description':'SMS salientes','settlementTime':'2026-11-10T10:00:00Z'},
                {'locationId':LOC,'locationName':'ASOCIM Admisiones','amount':-3.40,'type':'WhatsApp','description':'Conversaciones de WhatsApp','settlementTime':'2026-11-11T10:00:00Z'},
                {'locationId':None,'locationName':None,'amount':50,'type':'Recharge','description':'Recarga de saldo','settlementTime':'2026-11-02T10:00:00Z'}]
            # Agora New App 2.11.8: cargos de WhatsApp sin subcuenta (como en la cuenta real), con el número de cada línea y una referencia distinta.
            tx+=[{'amount':-0.074,'chargeType':'whatsapp_marketing_message','description':f'whatsapp_marketing_message ref: wamid.HBg{i:04d}','meta':{'phoneNumber':'+584140000001' if i%3 else '+584240000002'},'settlementTime':'2026-11-12T10:00:00Z'} for i in range(30)]
            tx+=[{'amount':-0.5,'chargeType':'conversation_ai','description':'IA','entity':{'type':'location','id':LOC},'settlementTime':'2026-11-13T10:00:00Z'}]
            return self.out(201,{'transactions':tx if b.get('skip',0)==0 else [],'total':len(tx)})
        if p.startswith('/locations/'+LOC+'/tags'):return self.out(200,{'tags':[{'name':'cliente'}]})
        # 2.25.0 · plantillas de WhatsApp: con originId '1234567890' (o la cuenta '9876543210') hay dos aprobadas y una rechazada
        # 2.26.0 · como dice la documentación: originId obligatorio y es el Location ID; sin «type», todas (aquí, una de SMS)
        if p==f'/locations/{LOC}/templates' and q.get('originId')!=LOC:return self.out(422,{'message':['originId must be the location id']})
        if p==f'/locations/{LOC}/templates' and not q.get('type'):return self.out(200,{'templates':[{'id':'sms-tpl-1','name':'aviso_sms','type':'sms'}]+([] if os.environ.get('FAKE_SIN_WA') else []),'totalCount':1})
        if p==f'/locations/{LOC}/templates' and q.get('type')=='whatsapp':
            if os.environ.get('FAKE_SIN_WA') or getattr(H,'sin_wa',False):return self.out(200,{'templates':[],'totalCount':0})
            return self.out(200,{'templates':[
             {'id':'wa-tpl-bienvenida','name':'bienvenida','status':'APPROVED','language':'es','category':'MARKETING','components':[{'type':'BODY','text':'Hola {{1}}, gracias por escribirnos.'}]},
             {'name':'seguimiento_cita','status':'APPROVED','language':'es','category':'UTILITY','components':[{'type':'BODY','text':'Te recordamos tu cita del {{1}}.'}]},
             {'name':'promo_vieja','status':'REJECTED','language':'es','category':'MARKETING','components':[{'type':'BODY','text':'Promo'}]}],'totalCount':3})
        if p.startswith('/locations/'+LOC+'/customFields') or p.startswith('/custom-fields'):return self.out(200,{'customFields':[],'fields':[]})
        if p.startswith('/locations/'):return self.out(404,{'message':'Location not found'})
        # 2.22.0 · alta y cambio de personas (CreateUserDto / UpdateUserDto)
        if p=='/users/' and m=='POST':
            falta=[k for k in ('companyId','firstName','lastName','email','password','type','role','locationIds') if not b.get(k)]
            if falta:return self.out(422,{'message':['falta '+', '.join(falta)]})
            if any(x['email'].lower()==b['email'].lower() for x in USERS):return self.out(400,{'message':'The email address is already in use'})
            nu={'id':'u-n'+__import__('uuid').uuid4().hex[:10],'name':b['firstName']+' '+b['lastName'],'firstName':b['firstName'],'lastName':b['lastName'],'email':b['email'],'roles':{'type':b['type'],'role':b['role'],'locationIds':b['locationIds']},'permissions':b.get('permissions',{}),'_companyId':b['companyId'],'_lang':b.get('platformLanguage')}
            USERS.append(nu);return self.out(201,{k:v for k,v in nu.items() if not k.startswith('_')})
        mu=re.match(r'^/users/([\w-]+)$',p)
        if mu and m in ('GET','DELETE'):
            x=next((x for x in USERS if x['id']==mu.group(1)),None)
            if not x:return self.out(404,{'message':'User not found'})
            if m=='GET':return self.out(200,x)
            USERS.remove(x)
            return self.out(200,{'succeeded':True})
        if mu and m=='PUT':
            x=next((x for x in USERS if x['id']==mu.group(1)),None)
            if not x:return self.out(400,{'message':'User not found'})
            if 'permissions' in b:x['permissions']=b['permissions']
            if 'role' in b:x['roles']={**x.get('roles',{}),'role':b['role'],'type':b.get('type','account')}
            return self.out(200,x)
        # 2.27.0 · flujos de trabajo: dos publicados que envían plantillas, un borrador y muchos de relleno (para el buscador).
        # Meter a un contacto en «wf-bienvenida» deja un WhatsApp saliente en su conversación; «wf-cita» no deja nada (para el «aún no aparece»).
        if p=='/workflows/' and m=='GET':
            if q.get('locationId')!=LOC:return self.out(422,{'message':'locationId required'})
            if getattr(H,'sin_flujos',False):return self.out(401,{'message':'The token is not authorized for this scope.'})
            wf=[{'id':'wf-bienvenida','name':'Ágora · Bienvenida WhatsApp','status':'published','version':3,'locationId':LOC},
                {'id':'wf-cita','name':'Ágora · Recordatorio de cita','status':'published','version':1,'locationId':LOC},
                {'id':'wf-borrador','name':'Ágora · Promoción (borrador)','status':'draft','version':1,'locationId':LOC}]
            if getattr(H,'hilo_flujo',False):wf.append({'id':'wf-ig-info','name':'Instagram · Comentario INFO → DM','status':'published','version':2,'locationId':LOC}) # 2.40.0
            wf+=[{'id':f'wf-relleno-{i:03d}','name':f'Seguimiento automático {i:03d}','status':'published','version':1,'locationId':LOC} for i in range(1,61)]
            return self.out(200,{'workflows':wf})
        m3=re.match(r'^/contacts/([\w-]+)/workflow/([\w-]+)$',p)
        if m3 and m=='POST':
            if not (m3.group(2) in ('wf-bienvenida','wf-cita') or m3.group(2).startswith('wf-relleno-')):return self.out(404,{'message':'Workflow not found'})
            H.flujos=getattr(H,'flujos',[])+[{'contactId':m3.group(1),'workflowId':m3.group(2),'body':b}]
            if m3.group(2)=='wf-bienvenida':
                for c in CONVS:
                    if c['contactId']==m3.group(1):MSGS[c['id']].append({'id':f'wfmsg{len(H.flujos)}','conversationId':c['id'],'contactId':c['contactId'],'locationId':LOC,'body':'¡Hola! Gracias por escribirnos.','direction':'outbound','dateAdded':time.strftime('%Y-%m-%dT%H:%M:%S.000Z',time.gmtime(time.time()+2)),'messageType':'TYPE_WHATSAPP','status':'sent','attachments':[]})
            return self.out(200,{'succeded':True})
        if p=='/__flujos':
            if m=='POST':H.sin_flujos=bool(b.get('sin_permiso'));H.flujos=[] if b.get('limpiar') else getattr(H,'flujos',[])
            return self.out(200,{'flujos':getattr(H,'flujos',[])})
        if p=='/__usuarios':return self.out(200,{'users':USERS})
        if p=='/__sin_wa' and m=='POST':H.sin_wa=bool(b.get('on'));return self.out(200,{'sin_wa':H.sin_wa})
        if p=='/users/':return self.out(200,{'users':USERS})
        if p=='/conversations/search':
            items=[c for c in CONVS if 'assignedTo' not in q or c['assignedTo']==q['assignedTo']]
            if q.get('status')=='unread':items=[c for c in items if c['unreadCount']>0]
            if q.get('query'):items=[c for c in items if q['query'].lower() in (c['contactName']+c['phone']+c['email']).lower()]
            if q.get('contactId'):items=[c for c in items if c['contactId']==q['contactId']]
            return self.out(200,{'conversations':items,'total':len(items)})
        m2=re.match(r'^/conversations/([\w-]+)/messages$',p)
        if m2:return self.out(200,{'messages':{'lastMessageId':None,'nextPage':False,'messages':list(reversed(MSGS.get(m2.group(1),[])))}})
        if p=='/conversations/messages' and m=='POST':
            media=b.get('whatsapp',{}).get('media')
            if media and (b.get('type')!='WhatsApp' or b.get('contactId')!='k0' or b.get('message')
                          or media['type']!='audio' or media['url']!='https://ejemplo.test/nota-de-voz.ogg'
                          or media['name']!='Mensaje de Voz del Ejecutivo.ogg'):
                return self.out(422,{'message':'Invalid WhatsApp audio'})
            SENT.append(b);mid=f'sent{len(SENT)}'
            failed=bool(media and len(SENT)==1 and os.getenv('AGORA_TEST_WHATSAPP_AUDIO')=='1')
            for c in CONVS:
                if c['contactId']==b.get('contactId'):
                    MSGS[c['id']].append({'id':mid,'conversationId':c['id'],'contactId':c['contactId'],'locationId':LOC,'body':b.get('message'),'direction':'outbound',
                        'dateAdded':datetime.now(timezone.utc).isoformat(timespec='milliseconds') if media or b.get('attachments') or os.getenv('AGORA_TEST_REMINDERS')=='1' else '2026-11-13T23:59:00.000Z',
                        'messageType':'TYPE_'+str(b.get('type','')).upper(),'status':'failed' if failed else 'sent','attachments':[media] if media else b.get('attachments',[]),
                        **({'error':"The file you're trying to send is too large or the request couldn't be processed. Please check the file size limits and try again."} if failed else {})})
            return self.out(201,{'messageId':mid,'conversationId':'c0','msg':'Message queued'})
        m2=re.match(r'^/conversations/([\w-]+)$',p)
        if m2 and m=='PUT':return self.out(200,{'success':True,'conversation':{'id':m2.group(1)}})
        if m2 and m=='GET':return self.out(200,next((c for c in CONVS if c['id']==m2.group(1)),{}))
        if p=='/contacts/' and m=='POST':
            if any((b.get('phone') and c.get('phone')==b.get('phone')) or (b.get('email') and c.get('email')==b.get('email')) for c in CONTACTS.values()):return self.out(400,{'message':'This location does not allow duplicated contacts.','meta':{'matchingField':'phone'}})
            k='n'+__import__('uuid').uuid4().hex[:18];CONTACTS[k]={'id':k,'locationId':LOC,'contactName':b.get('name'),'firstName':b.get('firstName'),'lastName':b.get('lastName'),'email':b.get('email'),'phone':b.get('phone'),'assignedTo':b.get('assignedTo'),'tags':[],'dateAdded':'2026-11-14T10:00:00Z','customFields':[],'source':b.get('source')}
            return self.out(201,{'contact':CONTACTS[k]})
        if p=='/contacts/' and m=='GET':
            termino=q.get('query','')
            if PRUEBA_CONTRATOS and termino=='Consulta fallida':return self.out(403,{'message':'Missing scope'})
            items=casos_contratos(termino,list(CONTACTS.values()))
            return self.out(200,{'contacts':items,'meta':{'total':len(items)}})
        if p=='/contacts/search' and m=='POST':
            items=list(CONTACTS.values())
            for f in b.get('filters',[]):
                if f.get('field')=='email' and f.get('operator')=='eq':
                    items=[c for c in items if c.get('email','').casefold()==f['value'].casefold()]
                if f.get('field')=='assignedTo':
                    if f.get('operator')=='not_exists':
                        items=[c for c in items if not c.get('assignedTo')]
                    else:
                        who=f['value'][0] if isinstance(f['value'],list) else f['value']
                        items=[c for c in items if who is None or c['assignedTo']==who]
                if f.get('field')=='dateAdded' and f.get('operator')=='range':
                    lower=f['value'].get('gte',f['value'].get('gt',''));upper=f['value'].get('lt','9999')
                    items=[c for c in items if lower<=c.get('dateAdded','')<upper]
            items.sort(key=lambda c:c.get('dateAdded',''),reverse=True)
            if PRUEBA_CONTRATOS and b.get('query')=='Consulta fallida':return self.out(403,{'message':'Missing scope'})
            items=casos_contratos(b.get('query',''),items)
            total=len(items)
            limit=int(b.get('pageLimit') or total or 1)
            offset=(int(b.get('page') or 1)-1)*limit
            return self.out(200,{'contacts':items[offset:offset+limit],'total':total})
        if p=='/__baja-contacto' and m=='POST':
            cid=b['id'];cto=contacto_contrato(cid,'Lead ficticio',responsable=b['assignedTo'])
            cto['dateAdded']=time.strftime('%Y-%m-%dT%H:%M:%SZ',time.gmtime(time.time()-b['dias']*86400))
            CONTACTS[cid]=cto
            return self.out(201,cto)
        if p=='/__baja-rechazar' and m=='POST':
            H.baja_rechazada=b.get('id');return self.out(200,{'ok':True})
        m2=re.match(r'^/contacts/([\w-]+)$',p)
        if m2 and m2.group(1) in CONTACTS:
            if m=='PUT' and getattr(H,'baja_rechazada',None)==m2.group(1):return self.out(403,{'message':'Missing scope'})
            if m=='PUT':CONTACTS[m2.group(1)].update({k:v for k,v in b.items() if k in('firstName','lastName','email','phone','assignedTo')});return self.out(200,{'contact':CONTACTS[m2.group(1)]})
            return self.out(200,{'contact':CONTACTS[m2.group(1)]})
        m3=re.match(r'^/contacts/([\w-]+)/tasks$',p)
        if m3 and m=='POST':
            t={'id':'t'+__import__('uuid').uuid4().hex[:20],'contactId':m3.group(1),'title':b.get('title'),'body':b.get('body'),'dueDate':b.get('dueDate'),'completed':False};TASKS.append(t);return self.out(201,{'task':t})
        if m3 and m=='GET':return self.out(200,{'tasks':[t for t in TASKS if t['contactId']==m3.group(1)]})
        m3=re.match(r'^/contacts/([\w-]+)/tasks/([\w-]+)(/completed)?$',p)
        if m3 and m=='PUT':
            t=next((x for x in TASKS if x['id']==m3.group(2) and x['contactId']==m3.group(1)),None)
            if not t:return self.out(404,{'message':'task not found'})
            t.update({k:v for k,v in b.items() if k in('title','body','dueDate','completed')});return self.out(200,{'task':t})
        m4=re.match(r'^/social-media-posting/([\w-]+)/(accounts|posts/list|posts|posts/([\w-]+))$',p)
        if m4 and m4.group(1)!=LOC:return self.out(403,{'message':'not authorized for this location'})
        if m4 and m4.group(2)=='accounts' and m=='GET':return self.out(200,{'success':True,'statusCode':200,'message':'Fetched Accounts','results':{'accounts':SOCIAL_ACCOUNTS,'groups':[]}})
        if m4 and m4.group(2)=='posts/list' and m=='POST':
            t=b.get('type','all');items=[x for x in POSTS if t in('all','recent') or x['status']==t]
            if b.get('accounts'):acc=set(a.strip() for a in b['accounts'].split(','));items=[x for x in items if acc & set(x['accountIds'])]
            if not b.get('fromDate') or not b.get('includeUsers'):return self.out(422,{'message':'fromDate and includeUsers are required'})
            # Como en la cuenta real: con la versión 2021-07-28 las nativas (hechas en Meta Business Suite) no salen.
            if self.headers.get('Version')!='v3':items=[x for x in items if x.get('source')!='native']
            return self.out(201,{'success':True,'statusCode':201,'message':'Fetched Posts','results':{'posts':items,'count':len(items)}})
        if m4 and m4.group(2)=='posts' and m=='POST':
            if not b.get('userId') or not b.get('accountIds') or not b.get('type'):return self.out(422,{'message':'userId, accountIds and type are required'})
            pid='post-'+__import__('uuid').uuid4().hex[:10]
            POSTS.append({'_id':pid,'summary':b.get('summary'),'status':b.get('status') or 'scheduled','platform':'facebook','accountIds':b['accountIds'],'displayDate':b.get('scheduleDate') or '2026-11-20T15:00:00.000Z','media':b.get('media') or [],'type':'post','source':'composer','createdBy':b.get('userId')})
            return self.out(201,{'success':True,'statusCode':201,'message':'Created Post','results':{'post':POSTS[-1]}})
        if m4 and m4.group(3) and m=='DELETE':
            before=len(POSTS);POSTS[:]=[x for x in POSTS if x['_id']!=m4.group(3)]
            return self.out(200,{'success':True}) if len(POSTS)<before else self.out(404,{'message':'Post not found'})
        if p=='/social-media-posting/statistics' and m=='POST':
            perfiles={a['profileId'] for a in SOCIAL_ACCOUNTS}
            if __import__('os').environ.get('FAKE_STATS_FAIL') or not b.get('profileIds') or any(x not in perfiles for x in b['profileIds']):return self.out(422,{'message':'profileIds must be profile ids from /accounts'})
            return self.out(201,{'results':{'dayRange':['2026-11-08','2026-11-09','2026-11-10','2026-11-11','2026-11-12','2026-11-13','2026-11-14'],'totals':{'posts':3,'likes':41,'followers':1280,'impressions':2350,'comments':7},'breakdowns':{'posts':{'total':3,'totalChange':50},'impressions':{'total':2350,'totalChange':-12},'reach':{'total':1900,'totalChange':8}},'platformTotals':{'impressions':{'facebook':1500,'instagram':850},'followers':{'facebook':900,'instagram':380},'likes':{'facebook':25,'instagram':16}}},'message':'ok'})
        if p=='/ad-publishing/facebook/reporting/list' and m=='GET':
            if __import__('os').path.exists('/tmp/fake-ghl-token-vencido'):return self.out(422,{'message':'Access Token not found or it could not be fetched'}) if q.get('type','INTEGRATION')!='AD_MANAGER' else self.out(404,{'message':'No integration found for location. Please connect a page first'})
            if __import__('os').path.exists('/tmp/fake-ghl-sin-anuncios'):return self.out(404,{'message':'Integration not found'})
            if q.get('type')=='AD_MANAGER':return self.out(200,{'success':True,'data':{'campaigns':[]}})
            camps=[{'id':'120200001','name':'Diplomado de enero · Leads','effective_status':'ACTIVE','insights':{'spend':'412.35','impressions':'48210','reach':'30110','clicks':'1290','conversions':'86','ctr':'2.67','cpc':'0.32'}},
                   {'id':'120200002','name':'Clase abierta sábado','effective_status':'PAUSED','insights':{'spend':'96.10','impressions':'12004','reach':'9800','clicks':'301','conversions':'14'}}]
            return self.out(200,{'success':True,'data':{'campaigns':camps,'total':2}})
        if p in('/ad-publishing/facebook/integration','/ad-publishing/facebook/reporting') and m=='GET':
            if __import__('os').path.exists('/tmp/fake-ghl-token-vencido'):return self.out(422,{'message':'Access Token not found or it could not be fetched'}) if q.get('type','INTEGRATION')!='AD_MANAGER' else self.out(404,{'message':'No integration found for location. Please connect a page first'})
            if __import__('os').path.exists('/tmp/fake-ghl-sin-anuncios'):return self.out(404,{'message':'Integration not found'})
            if p.endswith('integration'):return self.out(200,{'integration':{'adAccountId':'act_1','pageId':'pg_1'}})
            return self.out(200,{'data':[{'spend':'508.45','impressions':'60214','clicks':'1591','conversions':'100'}]})
        if p=='/ad-publishing/facebook/ad-accounts' and m=='GET':
            if __import__('os').path.exists('/tmp/fake-ghl-token-vencido'):return self.out(422,{'message':'Access Token not found or it could not be fetched'})
            if __import__('os').path.exists('/tmp/fake-ghl-sin-anuncios'):return self.out(200,{'adAccounts':[]})
            return self.out(200,{'adAccounts':[{'id':'act_1','name':'ASOCIM'}]})
        if p=='/__tasks':return self.out(200,{'tasks':TASKS})
        if p=='/__rechaza-monto':
            for o in OPPS:o['rechazaMonto']=o['id']==q.get('id')
            return self.out(200,{'ok':True})
        # 2.13.0 · Correo por la cuenta: buscar por correo, crear el contacto interno, etiquetarlo y un buzón de prueba (/__sent).
        if p=='/__sent':return self.out(200,{'sent':SENT})
        # 2.33.0 · Pruebas: entra un lead nuevo a la cuenta (contacto con fecha de alta de ahora).
        if p=='/__lead' and m=='POST':
            k='L'+__import__('uuid').uuid4().hex[:18];n=b.get('name','Lead Prueba')
            CONTACTS[k]={'id':k,'locationId':LOC,'contactName':n,'firstName':n.split()[0],'lastName':(n.split()+[''])[1],'email':b.get('email'),'phone':b.get('phone',''),'assignedTo':b.get('assignedTo'),'tags':b.get('tags',[]),'source':b.get('source',''),'dateAdded':b.get('dateAdded') or time.strftime('%Y-%m-%dT%H:%M:%SZ',time.gmtime()),'customFields':[]}
            return self.out(200,{'ok':True,'id':k})
        # 2.40.0 · Pruebas: conversación con recorrido. tipo «comentario» (comenta en una publicación → la automatización
        # le escribe por DM → responde), «dm» (escribe por DM directo), «auto» (empieza un envío automático) o «restaurar».
        if p=='/__hilo' and m=='POST':
            cv=next((c for c in CONVS if c['id']==b.get('conversationId')),None)
            if not cv:return self.out(404,{'message':'no'})
            H.hilo_orig=getattr(H,'hilo_orig',{})
            if b.get('tipo')=='restaurar':
                if cv['id'] in H.hilo_orig:MSGS[cv['id']],cv['lastMessageType'],cv['lastMessageBody']=H.hilo_orig.pop(cv['id'])
                H.hilo_flujo=bool(H.hilo_orig);return self.out(200,{'ok':True})
            H.hilo_orig.setdefault(cv['id'],(MSGS[cv['id']],cv['lastMessageType'],cv['lastMessageBody']));H.hilo_flujo=True
            base=dict(conversationId=cv['id'],contactId=cv['contactId'],locationId=LOC,status='delivered')
            def mm(j,t,d,tipo,**x):return {**base,'id':f"{cv['id']}-h{j}",'body':t,'direction':d,'dateAdded':f'2026-12-05T1{j}:0{j}:00.000Z','messageType':tipo,**x}
            post={'id':'17900000000000001','permalink':'https://www.instagram.com/p/C0Ejemplo123/','caption':'Nuevo curso intensivo de inglés: inscripciones abiertas hasta el 15 de diciembre.','thumbnailUrl':'https://scontent.cdninstagram.test/v/post-ejemplo.jpg'}
            if b.get('tipo')=='dm':L=[mm(1,'Hola, ¿tienen cursos de francés?','inbound','TYPE_INSTAGRAM'),mm(2,'¡Hola! Sí, te cuento.','outbound','TYPE_INSTAGRAM',userId='u-paola')]
            elif b.get('tipo')=='auto':L=[mm(1,'Recordatorio: tu clase es mañana a las 9:00.','outbound','TYPE_WHATSAPP',source='workflow',meta={'workflowId':'wf-cita'}),mm(2,'Gracias, ahí estaré','inbound','TYPE_WHATSAPP')]
            else:L=[mm(1,'Info por favor 🙌','inbound','TYPE_INSTAGRAM_COMMENT',meta={'post':post}),
                    mm(2,'¡Hola! Gracias por comentar. Te dejo la información del curso intensivo: https://asocim.example/ingles','outbound','TYPE_INSTAGRAM',source='workflow',meta={'workflowId':'wf-ig-info'}),
                    mm(3,'Sí, quiero saber el precio y los horarios','inbound','TYPE_INSTAGRAM'),
                    mm(4,'Claro, el curso cuesta 105 $ al mes. ¿Te reservo un cupo?','outbound','TYPE_INSTAGRAM',userId='u-paola')]
            MSGS[cv['id']]=L;cv['lastMessageType']=L[-1]['messageType'];cv['lastMessageBody']=L[-1]['body']
            return self.out(200,{'ok':True})
        # 2.20.0 · Pruebas: llega un mensaje nuevo del cliente a una conversación (para las notificaciones del cron).
        if p=='/__entrante' and m=='POST':
            cv=next((c for c in CONVS if c['id']==b.get('conversationId')),None)
            if not cv:return self.out(404,{'message':'no'})
            ahora=int(time.time()*1000);mid=f"{cv['id']}-in{ahora}"
            MSGS[cv['id']].append({'id':mid,'conversationId':cv['id'],'contactId':cv['contactId'],'locationId':LOC,'body':b.get('body','Hola'),'direction':'inbound','dateAdded':time.strftime('%Y-%m-%dT%H:%M:%S.000Z',time.gmtime()),'messageType':cv['lastMessageType'],'status':'delivered','attachments':[]})
            cv.update({'lastMessageBody':b.get('body','Hola'),'lastMessageDate':int(b.get('fecha') or ahora),'lastMessageDirection':'inbound','unreadCount':cv['unreadCount']+1})
            if b.get('auto'):  # 2.46.62 · una automatización contesta enseguida (el último mensaje queda saliente)
                MSGS[cv['id']].append({'id':mid+'-auto','conversationId':cv['id'],'contactId':cv['contactId'],'locationId':LOC,'body':b['auto'],'direction':'outbound','source':'workflow','dateAdded':time.strftime('%Y-%m-%dT%H:%M:%S.000Z',time.gmtime()),'messageType':cv['lastMessageType'],'status':'delivered','attachments':[]})
                cv.update({'lastMessageBody':b['auto'],'lastMessageDate':cv['lastMessageDate']+1,'lastMessageDirection':'outbound'})
            return self.out(200,{'ok':True,'id':mid})
        if p=='/contacts/search/duplicate':
            c=next((c for c in CONTACTS.values() if c.get('email') and c.get('email')==q.get('email')),None)
            return self.out(200,{'contact':c})
        if p=='/contacts/upsert' and m=='POST':
            c=next((c for c in CONTACTS.values() if c.get('email') and c.get('email')==b.get('email')),None)
            if c:return self.out(200,{'new':False,'contact':c})
            k='n'+__import__('uuid').uuid4().hex[:18];CONTACTS[k]={'id':k,'locationId':LOC,'contactName':b.get('name') or 'Acceso','firstName':b.get('name') or 'Acceso','lastName':'','email':b.get('email'),'phone':'','assignedTo':None,'tags':[],'dateAdded':'2026-11-21T00:00:00Z','customFields':[]}
            return self.out(201,{'new':True,'contact':CONTACTS[k]})
        mt=re.match(r'^/contacts/([\w-]+)/tags$',p)
        if mt and m=='POST':
            c=CONTACTS.get(mt.group(1))
            if c is not None:c.setdefault('tags',[]);c['tags']=list(set(c['tags']+b.get('tags',[])))
            return self.out(201,{'tags':(c or {}).get('tags',[])})
        mn=re.match(r'^/contacts/([\w-]+)/notes$',p)  # 2.43.0: las notas se guardan (ficha de Contactos)
        if mn:
            lista=NOTES.setdefault(mn.group(1),[])
            if m=='POST':
                import time as _t
                n={'id':'n%d'%int(_t.time()*1000),'body':b.get('body',''),'contactId':mn.group(1),'dateAdded':__import__('datetime').datetime.utcnow().strftime('%Y-%m-%dT%H:%M:%S.000Z'),'userId':b.get('userId')}
                lista.insert(0,n);return self.out(201,{'note':n})
            return self.out(200,{'notes':lista})
        if re.match(r'^/contacts/[\w-]+/(notes|tasks|appointments)$',p):
            key=p.rsplit('/',1)[1];return self.out(200,{key:[] ,'events':[]})
        if p=='/opportunities/pipelines':return self.out(200,{'pipelines':PIPES})
        if p=='/__regla-oportunidades':
            H.regla_oportunidades=q.get('regla','')
            return self.out(200,{'ok':True})
        if p=='/opportunities/search':
            items=[o for o in OPPS if (q.get('status') in(None,'all') or o['status']==q.get('status')) and ('assigned_to' not in q or o['assignedTo']==q['assigned_to']) and ('contact_id' not in q or o['contactId']==q['contact_id'])]
            lim=int(q.get('limit') or 0)
            if q.get('contact_id') and lim:items=items[-lim:]  # como la cuenta real: respeta «limit»
            return self.out(200,{'opportunities':items,'meta':{'total':len(items)}})
        if p in('/opportunities/','/opportunities') and m=='POST':
            regla=getattr(H,'regla_oportunidades','')
            if regla=='duplicados':
                existente=next((x for x in OPPS if x['contactId']==b.get('contactId') and x['pipelineId']==b.get('pipelineId')),None)
                if existente:return self.out(400,{'code':'OPPORTUNITY_NO_DUPLICATE','message':'Duplicate opportunity found','meta':{'existingId':existente['id']}})
            if regla=='responsable' and b.get('assignedTo'):
                return self.out(400,{'code':'OPPORTUNITY_NO_OWNER_PERMISSION','message':'Assigned user cannot access this pipeline'})
            import time as _t
            o={'id':'op-n%d'%int(_t.time()*1000),'name':b.get('name','Oportunidad'),'contactId':b.get('contactId',''),'pipelineId':b.get('pipelineId',''),'pipelineStageId':b.get('pipelineStageId',''),'status':b.get('status','open'),'monetaryValue':b.get('monetaryValue',0),'assignedTo':b.get('assignedTo'),'createdAt':__import__('datetime').datetime.utcnow().strftime('%Y-%m-%dT%H:%M:%SZ'),'contact':{'id':b.get('contactId','')}}
            if o['status']=='won':o['lastStatusChangeAt']=o['createdAt']
            OPPS.append(o);return self.out(201,{'opportunity':o})
        m5=re.match(r'^/opportunities/([\w-]+)/status$',p)
        if m5 and m=='PUT':
            o=next((x for x in OPPS if x['id']==m5.group(1)),None)
            if not o:return self.out(404,{'message':'not found'})
            if o['status']=='won' and b.get('status')=='won':return self.out(400,{'message':'Opportunity is already in won status'})  # 2.34.9: como la cuenta real
            o['status']=b.get('status',o['status'])
            if o['status']=='won':o['lastStatusChangeAt']=__import__('datetime').datetime.utcnow().strftime('%Y-%m-%dT%H:%M:%SZ')
            return self.out(200,{'succeded':True})
        m2=re.match(r'^/opportunities/([\w-]+)$',p)
        if m2:
            o=next((x for x in OPPS if x['id']==m2.group(1)),None)
            if not o:return self.out(404,{'message':'not found'})
            if m=='PUT' and 'monetaryValue' in b and o.get('rechazaMonto'):return self.out(400,{'message':'monetaryValue is invalid'})
            if m=='PUT':
                nuevo_ganado=b.get('status')=='won' and o['status']!='won'
                o.update({k:v for k,v in b.items() if k in('pipelineStageId','monetaryValue','name','status','assignedTo')})
                if nuevo_ganado:o['lastStatusChangeAt']=time.strftime('%Y-%m-%dT%H:%M:%SZ',time.gmtime())
            return self.out(200,{'opportunity':o})
        if p.startswith('/locations/') or p.startswith('/custom-fields') or p.endswith('/customFields'):return self.out(200,{'customFields':[],'tags':[]})
        if p.startswith('/locations/'+LOC+'/tags'):return self.out(200,{'tags':[{'name':'cliente'}]})
        log('SIN RUTA',m,self.path);return self.out(404,{'message':'Not found (simulada)'})
    def do_GET(self):self.route('GET')
    def do_POST(self):self.route('POST')
    def do_PUT(self):self.route('PUT')
    def do_DELETE(self):self.route('DELETE')
HTTPServer(('127.0.0.1',int(sys.argv[1]) if len(sys.argv)>1 else 8099),H).serve_forever()
