#!/usr/bin/env python3
# © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt.
"""Datos inventados para las capturas del manual (solo base LOCAL de pruebas, socket /tmp/mdb). Renombra y borra convenios de prueba:
respalda antes con mysqldump y restaura al terminar. Con la API 2.50.x en :8090 y ASOCIM conectada. Uso: python3 tools/manual/datos-demo.py"""
import json,subprocess,datetime,sys
from playwright.sync_api import sync_playwright
B='http://127.0.0.1:8090';H=datetime.date.today();d=lambda n:(H+datetime.timedelta(days=n)).isoformat()
def db(q):
    r=subprocess.run(['mysql','--default-character-set=utf8mb4','--socket=/tmp/mdb/run/mysql.sock','agora_erp','-N','-e',q],capture_output=True,text=True)
    if r.returncode:sys.exit(r.stderr)
    return r.stdout.strip()
db("delete from agora_rate_limits")
gente=['Daniela Rivas','Andrés Molina','Sofía Medina','Carlos Blanco','Laura Salazar','Miguel Torres','Elena Contreras','José Quintero']
ids=db("select uid from agora_records where kind='contract' and tenant_id=1 and label like '%maria.prueba@ejemplo.test' order by seq desc").split()
for u in ids[len(gente):]:db(f"delete from agora_records where kind='contract' and uid='{u}'")
est=['FIRMADO','ENVIADO','FIRMADO','FIRMADO','ENVIADO','FIRMADO','FIRMADO','FIRMADO']
for u,n,e in zip(ids,gente,est):
    c=n.lower().replace(' ','.').translate(str.maketrans('áéíóú','aeiou'))+'@ejemplo.test'
    db(f"update agora_records set label='{n} {c}',status='{e}',data=json_set(data,'$.cliente.nombre','{n}','$.cliente.correo','{c}','$.cliente.telefono','+58 414 0000000','$.estado','{e}') where uid='{u}' and kind='contract'")
u=ids[0];db(f"update agora_records set data=json_set(json_remove(data,'$.observacionesPosfirma','$.observacionHistorial'),'$.formato','asocim','$.signature.name','{gente[0]}','$.observaciones','Paga la inscripción en dos partes.','$.observacionesEnPdf',true,'$.observacionVigente',json_object('texto','Paga la inscripción en dos partes. Turno de la mañana.','por','Valentina Castillo','fecha','{d(0)}T13:00:00+00:00')) where uid='{u}' and kind='contract'")
db("delete from agora_notifications where tenant_id=1 and titulo not like '%Pedro%' ; update agora_notifications set titulo=replace(titulo,'Pedro Pérez','Daniela Rivas'),texto=replace(texto,'Pedro Pérez','Daniela Rivas') where tenant_id=1")
with sync_playwright() as pw:
    br=pw.chromium.launch(executable_path='/opt/pw-browsers/chromium',args=['--no-sandbox']);c=br.new_context()
    t=c.request.get(B+'/api/session/csrf').json()['csrf'];r=c.request.post(B+'/api/login',headers={'X-CSRF-Token':t},data={'correo':'admin.asocim@agora.test','clave':'Agora-Pruebas-2026!'});assert r.ok
    t=c.request.get(B+'/api/session/csrf').json()['csrf']
    def api(p,b):
        r=c.request.post(B+'/api/'+p,headers={'X-CSRF-Token':t,'X-Workspace-ID':'1'},data=b)
        if not r.ok:print('NO',p,r.status,r.text()[:160])
    f=lambda **k:api('workspace/finanzas',k.pop('_',None) or {'tipo':'egreso','datos':{'clase':'gasto','moneda':'USD','metodo':'transferencia',**k}})
    f(categoria='alquiler',concepto='Alquiler de la sede',proveedor='Inmobiliaria Central',monto=450,fecha=d(-20),pagado=True)
    f(categoria='nomina',concepto='Nómina de la primera quincena',proveedor='Equipo',monto=1200,fecha=d(-9),pagado=True)
    f(categoria='publicidad',concepto='Pauta de inscripciones de enero',proveedor='Agencia de medios',monto=300,fecha=d(-6),pagado=True)
    f(categoria='materiales',concepto='Guías impresas',proveedor='Imprenta del Centro',monto=180,fecha=d(-4),pagado=False,vence=d(5))
    f(categoria='software',concepto='Licencias de herramientas',proveedor='Proveedor de software',monto=95,fecha=d(-2),pagado=False,vence=d(12))
    api('workspace/finanzas',{'tipo':'entrada','datos':{'clase':'cobro','categoria':'recurrente','concepto':'Mensualidades de diciembre','monto':3400,'fecha':d(-5),'metodo':'zelle'}})
    api('workspace/buzon',{'titulo':'Horario de fin de año','cuerpo':'Trabajamos hasta el mediodía el 24 y el 31. Volvemos el 4 de enero.'})
    iso=lambda n,h:f'{d(n)}T{h:02d}:00:00-04:00'
    api('workspace/agenda',{'titulo':'Revisión de inscripciones','inicio':iso(1,9),'fin':iso(1,10),'lugar':'Sala 1','invitados':[4,5]})
    api('workspace/chat/mensajes',{'canal':int(db("select id from agora_chat_canales where tenant_id=1 order by id limit 1")),'texto':'Buenos días, equipo. Ya están listos los cupos de enero.'})
    br.close()
