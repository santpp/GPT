#!/usr/bin/env python3
# © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt.
"""Agora New App 2.29.0 · Ejecutivos sin conversaciones ni leads (reporte del usuario).
Decisión del usuario: los ejecutivos ven solo lo asignado a ellos, y el enlace con su usuario de la cuenta se hace solo por correo.
 - Sin enlace: Ágora relee el equipo de la cuenta (como mucho cada 10 min) y, si sigue sin coincidencia, se lo dice claro a la persona
   y avisa una vez a la administración (antes: «No tienes permiso para consultar esta cuenta»).
 - Cuando aparece en la cuenta un usuario con su mismo correo, se enlaza solo y ve lo suyo.
Requiere la API local en :8090 y ASOCIM conectada (tests/motor-puente.py). Uso: python3 tests/fixes-2290.py"""
import os,json,subprocess,urllib.request
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'widgets-ui.py'),encoding='utf-8').read().split('adm=limpiar_datos()')[0])
def sql(q):return subprocess.run(['mysql','--socket=/tmp/mdb/run/mysql.sock','-N','agora_erp','-e',q],capture_output=True,text=True,check=True).stdout.strip()
def fake(path,body=None):
    r=urllib.request.Request('http://127.0.0.1:8099'+path,data=json.dumps(body).encode() if body is not None else None,method='POST' if body is not None else 'GET',headers={'Content-Type':'application/json','Authorization':'Bearer pit-pruebas'})
    with urllib.request.urlopen(r) as x:return json.loads(x.read())
ORIG='ejecutivo3.asocim@agora.test';uid=int(sql(f"select id from agora_users where email='{ORIG}'"));t=int(sql(f"select local_tenant_id from agora_users where id={uid}"))
import uuid;EJE=f'ej3-{uuid.uuid4().hex[:8]}@agora.test';sql(f"update agora_users set email='{EJE}' where id={uid}") # correo nuevo: que no esté en la cuenta simulada de una ejecución anterior
def limpio():sql(f"delete from agora_notifications where clave='sin-enlace:{uid}'");sql(f"delete from agora_settings where tenant_id={t} and setting_key='equipo.releido'");sql(f"delete from agora_user_links where user_id={uid}")
limpio()
try:
    limpiar();e=C(EJE)
    st,r=e.call(f'workspace/inbox?connectionId={t}')
    ok(st==403 and 'no está enlazado con tu usuario de la cuenta' in r.get('error','') and EJE in r.get('error',''),f'sin enlace, la Bandeja lo explica con su correo ({r.get("error","")[:80]})')
    ok(e.call(f'workspace/dia?connectionId={t}')[0]==403,'y los leads del día igual')
    ok(sql(f"select count(*) from agora_notifications where clave='sin-enlace:{uid}'")!='0','la administración recibe un aviso «Falta enlazar a …»')
    n1=sql(f"select count(*) from agora_notifications where clave='sin-enlace:{uid}'");e.call(f'workspace/inbox?connectionId={t}')
    ok(sql(f"select count(*) from agora_notifications where clave='sin-enlace:{uid}'")==n1,'el aviso no se repite')
    ok(sql(f"select count(*) from agora_settings where tenant_id={t} and setting_key='equipo.releido'")=='1','antes de rendirse relee el equipo de la cuenta (y no lo vuelve a hacer en 10 minutos)')
    # aparece en la cuenta un usuario con el mismo correo
    fake('/users/',{'companyId':'co-1','password':'Prueba-12345!','locationIds':['loc'],'firstName':'Ejecutivo','lastName':'Tres','email':EJE,'type':'account','role':'user','permissions':{'conversationsEnabled':True,'contactsEnabled':True,'opportunitiesEnabled':True}})
    sql(f"delete from agora_settings where tenant_id={t} and setting_key='equipo.releido'");sql("update ghl_sync_state set request_not_before=0, failures=0")
    limpiar();e=C(EJE);st,r=e.call(f'workspace/inbox?connectionId={t}')
    ok(st==200,f'cuando su usuario está en la cuenta con el mismo correo, se enlaza solo y entra ({st} {r.get("error","")})')
    ok(all(x.get('assignedTo')!=None for x in r.get('items',[])) and len(r.get('items',[]))==0,'y ve solo lo asignado a él (todavía nada)')
    adm=C('admin.asocim@agora.test');st,a=adm.call(f'workspace/inbox?connectionId={t}')
    ok(st==200 and len(a.get('items',[]))>=4,'la administración sigue viendo todo')
    with sync_playwright() as pw:
        br=pw.chromium.launch(executable_path='/opt/pw-browsers/chromium',args=['--no-sandbox'])
        try:
            sql(f"delete from agora_user_links where user_id={uid}");sql(f"update agora_users set email='sin-cuenta.asocim@agora.test' where id={uid}");sql(f"delete from agora_settings where tenant_id={t} and setting_key='equipo.releido'")
            for w,h in ((1280,800),(390,844)):
                pg=entrar(br,'sin-cuenta.asocim@agora.test',w,h);pg.goto(B+'/bandeja');pg.wait_for_selector('#ag-entrada',state='detached',timeout=25000);pg.wait_for_timeout(4000)
                txt=pg.inner_text('main#app')
                ok('no está enlazado con tu usuario de la cuenta' in txt,f'{w}px: la Bandeja muestra el aviso claro')
                ok(pg.evaluate('document.documentElement.scrollWidth')<=w,f'{w}px: sin desborde')
                pg.close()
        finally:br.close()
finally:
    limpio();sql(f"update agora_users set email='{ORIG}' where id={uid}")
print(n,'comprobaciones')
