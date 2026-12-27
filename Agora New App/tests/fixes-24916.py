#!/usr/bin/env python3
# © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt.
"""Agora New App 2.49.16 · La campana no pierde un lead: muchas tareas vencidas o para hoy salen en un solo aviso (sin repetirse) y los
leads y mensajes sin leer se ven aunque haya más de 30 avisos de tareas por encima. Requiere API local (:8090) y ASOCIM conectada."""
import json,subprocess,sys,time,urllib.request,urllib.error,http.cookiejar,os
from playwright.sync_api import sync_playwright
B='http://127.0.0.1:8090';RAIZ=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));n=0;U=4
def ok(c,m):
    global n
    if not c:raise SystemExit('FALLA: '+m)
    n+=1;print('PASS',m)
def db(q):return subprocess.run(['mysql','--default-character-set=utf8mb4','--socket=/tmp/mdb/run/mysql.sock','agora_erp','-N','-e',q],capture_output=True,text=True,check=True).stdout.strip()
def pasada():
    db("delete from agora_settings where tenant_id=0 and setting_key='notif.tareas.prox'")
    r=subprocess.run(['php','-r','require "servidor/bootstrap.php";echo \\Agora\\Services\\Notificaciones::tareasDelDia(new \\Agora\\Core\\DB($config["db"]));'],cwd=RAIZ,capture_output=True,text=True)
    if r.returncode or not r.stdout.strip().isdigit():raise SystemExit('FALLA: la pasada de tareas · '+(r.stdout+r.stderr)[:400])
def nuevos(desde,u=U):return [l.split('\t') for l in db(f"select titulo,texto,enlace from agora_notifications where user_id={u} and tipo='tarea' and id>{desde} order by id").splitlines()]
def tope():return int(db('select coalesce(max(id),0) from agora_notifications'))
def tarea(k,vence,quien=U,hora=''):
    d=json.dumps({'titulo':f'Tarea 25022 {k}','vence':vence,'hora':hora,'estado':'pendiente'},ensure_ascii=False)
    db(f"insert into agora_records(tenant_id,kind,uid,data,label,status,owner_id) values(1,'task','t25022{k}','{d}','Tarea 25022 {k}','pendiente',{quien})")
hoy=time.strftime('%Y-%m-%d',time.gmtime(time.time()-4*3600));ayer=time.strftime('%Y-%m-%d',time.gmtime(time.time()-28*3600))
guardado=db("select data from agora_settings where tenant_id=0 and setting_key='notif.tareas'")
def limpiar():
    db("delete from agora_records where kind='task' and uid like 't25022%'");db("delete from agora_notifications where titulo like '%25022%' or texto like '%25022%' or clave like 'z25022%'")
    db("delete from agora_settings where setting_key in('notif.tareas.prox','notif.tareas.vistas')")
limpiar();INICIO=tope();db("replace into agora_settings(tenant_id,setting_key,data) values(0,'notif.tareas','{\"activo\":true,\"desde\":0}')")
try:
    pasada()   # lo que ya hubiera en la base local queda avisado
    i=tope();pasada();ok(tope()==i,'sin tareas nuevas no se avisa otra vez')
    for k in range(3):tarea(f'a{k}',ayer)
    pasada();a=nuevos(i);ok(len(a)==3 and all(x[0].startswith('Tarea vencida: Tarea 25022 a') for x in a),'hasta 3 tareas vencidas: un aviso por tarea, como siempre '+str(a[:3]))
    i=tope()
    for k in range(12):tarea(f'b{k:02}',ayer)
    pasada();a=nuevos(i);ok(len(a)==1 and a[0][0]=='Tienes 12 tareas vencidas' and a[0][1].endswith(' y 9 más') and a[0][2]=='/tareas',f'12 vencidas a la vez: un solo aviso que las cuenta {a[:2]}')
    pasada();ok(len(nuevos(i))==1,'el resumen no se repite en la pasada siguiente')
    db("delete from agora_settings where setting_key='notif.tareas.vistas'");i=tope();pasada();b=nuevos(i);pasada();ok(len(b)<=2 and len(nuevos(i))==len(b),'sin la memoria de lo avisado, a lo sumo un resumen más, y no se repite')
    i=tope();tarea('c0',ayer);pasada();a=nuevos(i);ok(len(a)==1 and a[0][0]=='Tarea vencida: Tarea 25022 c0','una que vence después avisa sola, sin repetir las del resumen')
    i=tope()
    for k in range(5):tarea(f'd{k}',hoy,hora='10:00')
    pasada();a=nuevos(i);ok(len(a)==1 and a[0][0]=='Tienes 5 tareas para hoy',f'las de hoy también se juntan, aparte de las vencidas {a[:2]}')
    i=tope();db("update agora_records set owner_id=5 where uid='t25022b00'");pasada()
    ok([x[0] for x in nuevos(i,5)]==['Tarea vencida: Tarea 25022 b00'] and not nuevos(i),'si una tarea vencida cambia de responsable, el nuevo recibe el aviso')
    # ---- la campana con 45 avisos de tareas y 35 mensajes por encima de un lead sin leer
    db(f"insert into agora_notifications(user_id,tenant_id,tipo,titulo,texto,enlace,clave) values({U},1,'lead','Nuevo lead: Persona 25022','','/contactos','z25022lead')")
    db(f"insert into agora_notifications(user_id,tenant_id,tipo,titulo,texto,enlace,clave,leida_at) values({U},1,'lead','Nuevo lead: Leido 25022','','/contactos','z25022leido',utc_timestamp())")
    db('insert into agora_notifications(user_id,tenant_id,tipo,titulo,texto,enlace,clave) values '+','.join(f"({U},1,'tarea','Tarea vencida: Vieja 25022 {k}','','/tareas','z25022t{k}')" for k in range(45)))
    db('insert into agora_notifications(user_id,tenant_id,tipo,titulo,texto,enlace,clave) values '+','.join(f"({U},1,'mensaje','Nuevo mensaje de Persona 25022 {k}','','/bandeja','z25022m{k}')" for k in range(35)))
    db('delete from agora_rate_limits')
    with sync_playwright() as p:
        br=p.chromium.launch(executable_path='/opt/pw-browsers/chromium',args=['--no-sandbox'])
        for w,h in ((1280,800),(390,844)):
            db('delete from agora_rate_limits');cx=br.new_context(viewport={'width':w,'height':h},service_workers='block');errs=[]
            t=cx.request.get(B+'/api/session/csrf').json()['csrf'];r=cx.request.post(B+'/api/login',data=json.dumps({'correo':'ejecutivo1.asocim@agora.test','clave':'Agora-Pruebas-2026!'}),headers={'Content-Type':'application/json','X-CSRF-Token':t})
            ok(r.status==200,f'{w}px: entra el ejecutivo')
            it=cx.request.get(B+'/api/notificaciones').json()['items'];ti=[x['titulo'] for x in it]
            ok('Nuevo lead: Persona 25022' in ti and 'Nuevo lead: Leido 25022' not in ti and 30<len(it)<=50 and len({x['id'] for x in it})==len(it),f'{w}px: el servidor suma el lead sin leer a los 30 últimos, sin repetir ({len(it)})')
            pg=cx.new_page();pg.on('pageerror',lambda e:errs.append(str(e)));pg.goto(B+'/inicio');pg.wait_for_selector('#ag-entrada',state='detached',timeout=25000);pg.wait_for_selector('#b-notif');pg.wait_for_timeout(1500)
            pg.click('#b-notif');pg.wait_for_selector('.pop.ntf .ntf-i');l=pg.locator('.pop.ntf .ntf-i',has_text='Nuevo lead: Persona 25022')
            ok(l.count()==1,f'{w}px: la campana muestra el lead sin leer');pg.wait_for_timeout(1200);oc=pg.locator('.pop.ntf .ntf-i[hidden]').count();ok(oc==0,f'{w}px: ningún aviso se esconde por empezar con «Nuevo» o «Editar» ({oc})');l.scroll_into_view_if_needed();ok(l.is_visible(),f'{w}px: se llega a él con la lista')
            if len(sys.argv)>1:pg.screenshot(path=f'{sys.argv[1]}/campana-{w}.png')
            ok(not errs,f'{w}px: sin errores {errs[:2]}');cx.close()
        br.close()
finally:
    limpiar();db(f"delete from agora_notifications where tipo='tarea' and id>{INICIO}")
    db(f"replace into agora_settings(tenant_id,setting_key,data) values(0,'notif.tareas','{guardado}')" if guardado else "delete from agora_settings where tenant_id=0 and setting_key='notif.tareas'")
print('TODO PASS ·',n,'comprobaciones')
