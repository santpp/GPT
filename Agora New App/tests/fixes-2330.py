#!/usr/bin/env python3
# © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt.
"""Agora New App 2.33.0 · Avisos solo al responsable de cada subcuenta (pedido del usuario).
- Mensajes nuevos y leads nuevos: le llegan a la persona de Ágora enlazada con quien lo tiene asignado en la cuenta.
  Sin responsable (o asignado a alguien sin usuario en Ágora): solo a administración de esa subcuenta, marcado «Sin responsable».
- Las fichas que crea Ágora (acceso y documentos) no son leads. Un lead avisa una sola vez.
- Tareas: preparado y apagado (módulo nuevo en construcción). Encendido: asignada, vence hoy y vencida, solo al responsable.
- Pantalla: tocar el aviso de un lead abre su ficha (ordenador y teléfono).
Requiere la API local, la cuenta simulada (con /__lead) y ASOCIM conectada como subcuenta 1. Uso: python3 tests/fixes-2330.py"""
import os,re,time,json,subprocess,urllib.request
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'widgets-ui.py'),encoding='utf-8').read().split('adm=limpiar_datos()')[0])
RAIZ=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..');SRV=os.path.join(RAIZ,'servidor')
def db(sql):return subprocess.run(['mysql','--socket=/tmp/mdb/run/mysql.sock','agora_erp','-N','-e',sql],capture_output=True,text=True).stdout.strip()
def cron():
    db("update ghl_sync_state set pulse_next_at=0,request_not_before=0,failures=0");db("update agora_settings set data=json_set(data,'$.prox',0) where setting_key='notif.leads'");db("delete from agora_settings where tenant_id=0 and setting_key='notif.tareas.prox'")
    return subprocess.run(['php',os.path.join(SRV,'bin/cron.php'),'--once'],capture_output=True,text=True,env=dict(os.environ,AGORA_GHL_FAKE='http://127.0.0.1:8099',APP_ENV='development'),timeout=120).stdout
def fake(path,body):
    r=urllib.request.Request('http://127.0.0.1:8099'+path,data=json.dumps(body).encode(),method='POST',headers={'Authorization':'Bearer pit-prueba','Content-Type':'application/json'})
    return json.loads(urllib.request.urlopen(r).read())
T=int(db("select tenant_id from agora_ghl_connections where status='conectada' order by tenant_id limit 1") or 0)
ok(T>0,f'hay una subcuenta conectada ({T})')
db(f"delete from agora_notifications where tenant_id={T}");db(f"delete from agora_settings where tenant_id={T} and setting_key='notif.leads'")
db("delete from agora_settings where tenant_id=0 and setting_key in ('notif.tareas','notif.tareas.prox')")
out=cron();ok('pasada' in out and 'leads' in out,f'el cron corre y cuenta leads: {out.strip()[:160]}')
ok(db(f"select count(*) from agora_settings where tenant_id={T} and setting_key='notif.leads'")=='1','la primera vez solo marca desde cuándo (no avisa de lo viejo)')
time.sleep(1.2)
# 2.50.5 · Un lead sin responsable espera 20 s por si lo asignan: la marca se corre 10 min atrás para probarlo con uno de hace 4 min.
hace=time.strftime('%Y-%m-%dT%H:%M:%SZ',time.gmtime(time.time()-600));db(f"update agora_settings set data=json_set(data,'$.desde','{hace}','$.inicio','{hace}') where tenant_id={T} and setting_key='notif.leads'")
ad,sp,e1,e2=C('admin.asocim@agora.test'),C('supervisor.asocim@agora.test'),C('ejecutivo1.asocim@agora.test'),C('ejecutivo2.asocim@agora.test')
def avisos(c,tipo=None):return [x for x in c.call('notificaciones')[1]['items'] if tipo is None or x['tipo']==tipo]
# ---- leads
l1=fake('/__lead',{'name':'Andrea Prueba','assignedTo':'u-paola','phone':'+584140001111','source':'Formulario web'})['id']
l2=fake('/__lead',{'name':'Bruno Sinasignar','dateAdded':time.strftime('%Y-%m-%dT%H:%M:%SZ',time.gmtime(time.time()-240))})['id']
l3=fake('/__lead',{'name':'Interno Acceso','tags':['agora-acceso-interno']})['id']
l4=fake('/__lead',{'name':'Carla Otrousuario','assignedTo':'u-no-en-agora'})['id']
out=cron();ok(re.search(r'[1-9]\d* de leads',out),f'el cron avisa de los leads nuevos: {out.strip()[:160]}')
a1=avisos(e1,'lead')
ok(any(x['titulo']=='Nuevo lead: Andrea Prueba' and x['enlace']=='/contactos?c='+l1 and 'Formulario web' in x['texto'] for x in a1),'el lead asignado le llega a su responsable, con el origen y el enlace a su ficha')
ok(not any('Bruno' in x['titulo'] or 'Carla' in x['titulo'] for x in a1),'al responsable no le llegan leads de otros')
aa=avisos(ad,'lead')
ok(not any('Andrea' in x['titulo'] for x in aa),'administración no recibe el lead que ya tiene responsable')
ok(any(x['titulo']=='Sin responsable · Nuevo lead: Bruno Sinasignar' for x in aa),'el lead sin asignar le llega a administración, marcado «Sin responsable»')
ok(any(x['titulo']=='Sin responsable · Nuevo lead: Carla Otrousuario' for x in aa),'asignado a alguien sin usuario en Ágora: también a administración')
ok(not any('Interno' in x['titulo'] for x in aa+a1),'las fichas internas de Ágora (acceso) no avisan como leads')
ok(not avisos(sp,'lead') and not avisos(e2,'lead'),'supervisión y otro ejecutivo no reciben leads ajenos')
cnt=len(avisos(e1,'lead'))+len(avisos(ad,'lead'));cron()
ok(len(avisos(e1,'lead'))+len(avisos(ad,'lead'))==cnt,'otra pasada del cron no repite los avisos')
ok(db("select count(*) from agora_notifications where tipo='lead' and tenant_id<>"+str(T))=='0','ningún aviso sale a otra subcuenta ni a los dueños')
# ---- mensajes
for c in('c0','c3'):fake('/__entrante',{'conversationId':c,'body':'Mensaje 2330 '+c})
cron()
m1=avisos(e1,'mensaje');ma=avisos(ad,'mensaje');ms=avisos(sp,'mensaje')
ok(any(x['texto']=='Mensaje 2330 c0' for x in m1) and not any(x['texto']=='Mensaje 2330 c0' for x in ma+ms),'el mensaje de una conversación asignada le llega solo a su responsable')
ok(any(x['texto']=='Mensaje 2330 c3' and x['titulo'].startswith('Sin responsable · ') for x in ma) and not any(x['texto']=='Mensaje 2330 c3' for x in ms+m1),'el de una conversación sin asignar: solo a administración, marcado «Sin responsable» (ya no a supervisión)')
# ---- tareas: se pueden apagar con el ajuste; encendidas por defecto desde 2.50.23
db("replace into agora_settings(tenant_id,setting_key,data) values(0,'notif.tareas','{\"activo\":false}')")
hoy=time.strftime('%Y-%m-%d',time.gmtime(time.time()-4*3600));ayer=time.strftime('%Y-%m-%d',time.gmtime(time.time()-28*3600))
st,r=ad.call('workspace/tareas','POST',{'titulo':'Llamar a Andrea 2330','vence':hoy,'responsableId':4,'contactId':'k0','contacto':'Lucía Fernández'})
ok(st==200,f'se crea una tarea para el ejecutivo ({st} {str(r)[:90]})')
cron();ok(not [x for x in avisos(e1,'tarea') if '2330' in x['titulo']],'apagado: ni la tarea asignada ni la del día avisan')
db("insert into agora_settings(tenant_id,setting_key,data) values(0,'notif.tareas','{\"activo\":true,\"desde\":0}') on duplicate key update data='{\"activo\":true,\"desde\":0}'")
try:
    cron();db("delete from agora_settings where setting_key='notif.tareas.prox'") # 2.50.22: lo vencido de la base local sale antes, en su resumen
    st,r2=ad.call('workspace/tareas','POST',{'titulo':'Enviar propuesta 2330','vence':ayer,'responsableId':4,'contactId':'k0','contacto':'Lucía Fernández'})
    st3,r3=e1.call('workspace/tareas','POST',{'titulo':'Mi propia tarea 2330','vence':hoy,'contactId':'k0','contacto':'Lucía Fernández'})
    t1=avisos(e1,'tarea')
    ok(any(x['titulo']=='Nueva tarea para ti: Enviar propuesta 2330' and x['texto'].startswith('Te la asignó ') for x in t1),'encendido: quien recibe una tarea asignada por otro recibe el aviso')
    ok(not any('Mi propia tarea' in x['titulo'] and x['titulo'].startswith('Nueva tarea') for x in t1),'una tarea que uno mismo se pone no avisa como asignada')
    cron();t1=avisos(e1,'tarea')
    ok(any(x['titulo']=='Tarea para hoy: Llamar a Andrea 2330' for x in t1),'«Tarea para hoy» al responsable')
    ok(any(x['titulo']=='Tarea vencida: Enviar propuesta 2330' for x in t1),'«Tarea vencida» al responsable')
    ok(not any('2330' in x['titulo'] for x in avisos(ad,'tarea')+avisos(e2,'tarea')),'las tareas de otro no le avisan a nadie más')
    cnt=len(t1);cron();ok(len(avisos(e1,'tarea'))==cnt,'una vez por tarea y día')
finally:
    db("delete from agora_settings where setting_key in ('notif.tareas','notif.tareas.prox','notif.tareas.vistas')")
    db("delete from agora_records where kind='task' and label like '%2330%'")
    # 2.50.4: con las tareas que acumula la base local salían ~30 avisos de tareas y la campana (30 más recientes) dejaba fuera el lead
    db("delete from agora_notifications where tipo='tarea'")
# ---- pantalla
with sync_playwright() as pw:
    br=pw.chromium.launch(executable_path='/opt/pw-browsers/chromium',args=['--no-sandbox'])
    try:
        for w,h in ((1280,800),(390,844)):
            db(f"update agora_notifications set leida_at=null where tipo='lead' and user_id=4")
            pg=entrar(br,'ejecutivo1.asocim@agora.test',w,h);pg.goto(B+'/centro');pg.wait_for_selector('#b-notif',timeout=20000);pg.wait_for_selector('#ag-entrada',state='detached',timeout=25000);pg.wait_for_timeout(1500)
            pg.click('#b-notif');pg.wait_for_selector('.pop.ntf .ntf-i',timeout=5000)
            it=pg.locator('.pop.ntf .ntf-i',has_text='Nuevo lead: Andrea Prueba').first
            ok(it.count()==1,f'{w}px: la campana muestra el lead nuevo')
            if w==390:pg.screenshot(path=os.environ.get('SHOT','/tmp')+'/lead-campana.png')
            it.click();pg.wait_for_timeout(4000)
            ok('/contactos' in pg.url and 'Andrea Prueba' in pg.inner_text('main'),f'{w}px: tocar el aviso abre la ficha del lead')
            if w==390:pg.screenshot(path=os.environ.get('SHOT','/tmp')+'/lead-ficha.png')
            ok(pg.evaluate('document.documentElement.scrollWidth')<=w and not pg.errs,f'{w}px: sin desborde ni errores {pg.errs[:2]}')
            pg.close()
    finally:
        br.close()
print(n,'comprobaciones')
