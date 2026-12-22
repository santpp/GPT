#!/usr/bin/env python3
# © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt.
"""Agora New App 2.50.5 · Leads y espera silenciosa (pedido del usuario, 22 dic).
- El aviso de un lead le llega a quien se le asignó apenas aparece asignado (también si lo asignan segundos después de entrar).
- Sin responsable: se esperan 20 s por si lo asignan; luego va a administración «Sin responsable».
- Muchos leads a la vez para una persona: un solo aviso «Entraron N leads nuevos». Página llena: administración recibe el total.
- Espera de la cuenta: el servidor la marca (X-Agora-Espera) y el navegador la repite solo, sin mostrar cuota ni espera.
Requiere la API local, la cuenta simulada (/__lead) y ASOCIM conectada. Uso: python3 tests/fixes-2505.py"""
import os,re,time,json,subprocess,urllib.request
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'widgets-ui.py'),encoding='utf-8').read().split('adm=limpiar_datos()')[0])
RAIZ=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..');SRV=os.path.join(RAIZ,'servidor')
def db(sql):return subprocess.run(['mysql','--socket=/tmp/mdb/run/mysql.sock','agora_erp','-N','-e',sql],capture_output=True,text=True).stdout.strip()
def cron():
    db("update ghl_sync_state set pulse_next_at=0,request_not_before=0,failures=0,rate_window_count=0");db("update agora_settings set data=json_set(data,'$.prox',0) where setting_key='notif.leads'")
    return subprocess.run(['php',os.path.join(SRV,'bin/cron.php'),'--once'],capture_output=True,text=True,env=dict(os.environ,AGORA_GHL_FAKE='http://127.0.0.1:8099',APP_ENV='development'),timeout=120).stdout
def fake(path,body,m='POST'):
    r=urllib.request.Request('http://127.0.0.1:8099'+path,data=json.dumps(body).encode(),method=m,headers={'Authorization':'Bearer pit-prueba','Content-Type':'application/json','Version':'2021-07-28'})
    return json.loads(urllib.request.urlopen(r).read())
def iso(s):return time.strftime('%Y-%m-%dT%H:%M:%SZ',time.gmtime(s))
T=int(db("select tenant_id from agora_ghl_connections where status='conectada' order by tenant_id limit 1") or 0)
ok(T>0,f'hay una subcuenta conectada ({T})')
ANTES=db(f"select data from agora_settings where tenant_id={T} and setting_key='notif.leads'")
creados=[]
def lead(nombre,**x):
    i=fake('/__lead',{'name':nombre,**x})['id'];creados.append(i);return i
limpiar();ad,e1=C('admin.asocim@agora.test'),C('ejecutivo1.asocim@agora.test')
def avisos(c):return [x for x in c.call('notificaciones')[1]['items'] if x['tipo']=='lead']
def titulos(c):return [x['titulo'] for x in avisos(c)]
try:
    db(f"delete from agora_notifications where tenant_id={T} and tipo='lead'")
    hace=iso(time.time()-600)
    db(f"replace into agora_settings(tenant_id,setting_key,data) values({T},'notif.leads','{{\"desde\":\"{hace}\",\"inicio\":\"{hace}\",\"prox\":0,\"vistos\":{{}}}}')")
    # 1 · Entra sin responsable y una automatización lo asigna segundos después: el aviso es para quien lo recibió, no para administración.
    a=lead('Andrés Recienasignado');cron()
    ok(not any('Andrés' in t for t in titulos(ad)+titulos(e1)),'recién entrado sin responsable: todavía no avisa (puede asignarse)')
    fake(f'/contacts/{a}',{'assignedTo':'u-paola'},'PUT');cron()
    ok('Nuevo lead: Andrés Recienasignado' in titulos(e1),'al asignarlo, le llega a quien se le asignó en la pasada siguiente')
    ok(not any('Andrés' in t for t in titulos(ad)),'administración no recibe el lead que ya tiene responsable')
    # 2 · Sigue sin responsable pasados 20 s: a administración.
    lead('Beatriz Sinnadie',dateAdded=iso(time.time()-200));cron()
    ok('Sin responsable · Nuevo lead: Beatriz Sinnadie' in titulos(ad),'sin responsable después de 20 s: a administración, marcado «Sin responsable»')
    # 3 · Asignado de una vez: aviso inmediato.
    lead('Ciro Directo',assignedTo='u-paola');cron()
    ok('Nuevo lead: Ciro Directo' in titulos(e1),'asignado al entrar: aviso en la primera pasada')
    # 4 · Muchos a la vez para la misma persona: un resumen.
    antes=len(avisos(e1))
    for k in range(5):lead(f'Lote{k} Prueba',assignedTo='u-paola')
    cron();nuevos=avisos(e1)[:len(avisos(e1))-antes]
    ok(len(nuevos)==1 and nuevos[0]['titulo']=='Entraron 5 leads nuevos' and nuevos[0]['enlace']=='/contactos','cinco a la vez: un solo aviso «Entraron 5 leads nuevos» que abre Contactos')
    ok('y 2 más' in nuevos[0]['texto'],f'el resumen nombra a los primeros: {nuevos[0]["texto"] if nuevos else ""}')
    n=len(avisos(e1));cron()
    ok(len(avisos(e1))==n,'otra pasada no repite el resumen ni los avisos sueltos')
    # 5 · Página llena (más de 50 en la ventana): administración recibe el total.
    for k in range(52):lead(f'Masivo{k} Prueba',assignedTo='u-no-en-agora')
    cron();ta=titulos(ad)
    ok(any(re.match(r'Entraron \d+ leads nuevos en pocos minutos',t) for t in ta),'página llena: administración recibe el total de leads')
    ok(any(re.match(r'Sin responsable · Entraron \d+ leads nuevos$',t) for t in ta),'y un resumen en lugar de 50 avisos sueltos')
    ok(sum(1 for t in ta if 'Masivo' in t)==0,'ningún aviso suelto por cada lead del lote')
    # 6 · El freno es suave para la cuenta: una consulta por pasada.
    src=open(os.path.join(SRV,'app/src/Services/Notificaciones.php'),encoding='utf-8').read()
    ok('LEADS_CADA=10' in src,'la búsqueda de leads corre en cada pasada del cron (~10 s)')
finally:
    for i in creados:
        try:fake('/__baja-contacto',{'id':i,'assignedTo':None,'dias':40})
        except Exception:pass
    db(f"delete from agora_notifications where tenant_id={T} and tipo='lead'")
    if ANTES:db(f"replace into agora_settings(tenant_id,setting_key,data) values({T},'notif.leads','{ANTES}')")
    else:db(f"delete from agora_settings where tenant_id={T} and setting_key='notif.leads'")
# 7 · Servidor: la espera de la cuenta se marca; los frenos propios (intentos de acceso) no.
idx=open(os.path.join(RAIZ,'public_html/api/index.php'),encoding='utf-8').read()
ok("header('X-Agora-Espera: 1')" in idx and 'Demasiados intentos|Espera ' in idx,'el servidor marca la espera de la cuenta y deja fuera los frenos de acceso')
# 8 · Navegador: el motor repite en silencio.
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/opt/pw-browsers/chromium',args=['--no-sandbox']);pg=b.new_context(service_workers='block').new_page()
    cuenta={'n':0,'largo':0,'propio':0}
    def espera(route):
        cuenta['n']+=1
        if cuenta['n']<=2:return route.fulfill(status=429,headers={'Retry-After':'1','X-Agora-Espera':'1'},json={'error':'La cuenta pidió esperar un momento.','retryAfter':1})
        route.fulfill(status=200,json={'ok':True})
    def larga(route):
        cuenta['largo']+=1;route.fulfill(status=429,headers={'Retry-After':'3600','X-Agora-Espera':'1'},json={'error':'Consulta pausada para respetar la cuota.','retryAfter':3600})
    def propia(route):
        cuenta['propio']+=1;route.fulfill(status=429,headers={'Retry-After':'900'},json={'error':'Demasiados intentos. Intenta más tarde.'})
    pg.route('**/api/__p2505/espera',espera);pg.route('**/api/__p2505/larga',larga);pg.route('**/api/__p2505/propia',propia)
    pg.goto(B+'/entrar');pg.wait_for_function('window.AgoraDiag && window.AgoraDiag.esperas !== undefined')
    r=pg.evaluate("async()=>{const t=performance.now();const r=await fetch('/api/__p2505/espera');return {s:r.status,d:await r.json(),ms:performance.now()-t}}")
    ok(r['s']==200 and r['d'].get('ok') and cuenta['n']==3 and r['ms']>=1900,f'espera corta: se repite sola y la consulta termina bien ({cuenta["n"]} intentos, {int(r["ms"])} ms)')
    r=pg.evaluate("async()=>{const r=await fetch('/api/__p2505/larga');return {s:r.status,d:await r.json()}}")
    ok(cuenta['largo']==1 and not re.search('cuota|cuenta|esperar|turno',r['d']['error'],re.I),f'espera larga: no se queda colgada y el mensaje es neutro («{r["d"]["error"]}»)')
    r=pg.evaluate("async()=>{const r=await fetch('/api/__p2505/propia');return {s:r.status,d:await r.json()}}")
    ok(cuenta['propio']==1 and r['d']['error'].startswith('Demasiados intentos'),'freno propio de acceso: no se repite y conserva su mensaje')
    cuenta['n']=0
    r=pg.evaluate("async()=>{const c=new AbortController();setTimeout(()=>c.abort(),300);try{await fetch('/api/__p2505/espera',{signal:c.signal});return 'termino'}catch(e){return e.name}}")
    ok(r=='AbortError' and cuenta['n']==1,f'si la pantalla cancela la consulta durante la espera, se cancela ({r})')
    b.close()
print(n,'comprobaciones')
