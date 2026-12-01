#!/usr/bin/env python3
# © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt.
"""Agora New App 2.30.0 · El rol es solo una plantilla de permisos, como en la cuenta (pedido del usuario).
Cada persona parte de la plantilla de su rol y se le puede encender o apagar cualquier cosa, módulo por módulo: «Ver» es el general
(apagado, no entra aunque tenga acciones encendidas) y debajo van las acciones. También su alcance (solo lo asignado o todo el equipo).
El servidor decide con los permisos de la persona, no con su rol. Requiere la API local en :8090 y ASOCIM conectada.
Deja a las personas sin permisos individuales. Uso: python3 tests/permisos-plantilla.py"""
import os,json,subprocess,re as _re
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'widgets-ui.py'),encoding='utf-8').read().split('adm=limpiar_datos()')[0])
SHOT=os.environ.get('SHOT','/tmp')
def sql(q):return subprocess.run(['mysql','--socket=/tmp/mdb/run/mysql.sock','-N','agora_erp','-e',q],capture_output=True,text=True,check=True).stdout.strip()
EJE='ejecutivo1.asocim@agora.test';uid=int(sql(f"select id from agora_users where email='{EJE}'"));t=int(sql(f"select local_tenant_id from agora_users where id={uid}"))
uid2=int(sql("select id from agora_users where email='ejecutivo2.asocim@agora.test'"))
def borrar():sql(f"delete from agora_settings where tenant_id={t} and setting_key in ('permissions.user.{uid}','permissions.user.{uid2}')")
borrar()
limpiar();adm=C('admin.asocim@agora.test')
def usuario(i):return next(u for u in adm.call('workspace/usuarios')[1]['items'] if u['id']==i)
def guardar(m,i=uid,alcance=None):return adm.call('workspace/usuarios/permisos','POST',{'id':i,'modulos':m,**({'alcance':alcance} if alcance else {})})
def guardado(i=uid):r=sql(f"select data from agora_settings where tenant_id={t} and setting_key='permissions.user.{i}'");return json.loads(r) if r else {}
def eje():limpiar();e=C(EJE);e.ws=t;return e
try:
    u=usuario(uid)
    ok(u['efectivos']==u['plantilla'] and u['soloPropio'] is True,'sin cambios, una persona tiene la plantilla de su rol')
    ok(u['plantilla']['bandeja']=={'ver':True,'crear':True,'editar':False} and u['plantilla']['usuarios']['ver'] is False,'la plantilla de Ejecutivo: Bandeja sin reasignar y sin Usuarios')
    # ---------- validaciones ----------
    ok(guardar({'inventado':{'ver':False}})[0]==422,'un módulo que no existe se rechaza')
    ok(guardar({'bandeja':{'eliminar':False}})[0]==422,'una acción que el módulo no tiene se rechaza')
    ok(guardar({'ventas':{'ver':'no'}})[0]==422,'solo sí o no')
    ok(adm.call('workspace/usuarios/permisos','POST',{'id':uid,'modulos':{},'alcance':'medio'})[0]==422,'alcance: solo lo asignado o todo')
    ok(eje().call('workspace/usuarios/permisos','POST',{'id':uid2,'modulos':{}})[0]==403,'por plantilla, un ejecutivo no cambia permisos de nadie')
    # ---------- encender lo que el rol no trae y apagar lo que sí ----------
    st,_=guardar({'usuarios':{'ver':True,'crear':False,'editar':True,'eliminar':False},'bandeja':{'ver':True,'crear':True,'editar':True},'registro':{'ver':True},
                  'ventas':{'ver':False,'crear':True},'contactos':{'descargar':False}},alcance='todo')
    g=guardado()
    ok(st==200 and g.get('modulos')=={'usuarios':{'ver':True,'editar':True},'bandeja':{'editar':True},'registro':{'ver':True},'ventas':{'ver':False},'contactos':{'descargar':False}} and g.get('alcance')=='todo',f'se guarda solo lo distinto de la plantilla ({g})')
    u=usuario(uid);ok(u['efectivos']['usuarios']=={'ver':True,'crear':False,'editar':True,'eliminar':False} and u['efectivos']['ventas']['crear'] is False and u['soloPropio'] is False,'sin «Ver», las acciones de Ventas quedan apagadas aunque se marquen')
    e=eje()
    st,r=e.call('workspace/usuarios');ok(st==200 and len(r.get('items',[]))>=5,f'con Usuarios encendido, el ejecutivo ve la lista de usuarios ({st})')
    ok(e.call('workspace/usuarios/permisos','POST',{'id':uid2,'modulos':{'tareas':{'ver':True,'crear':False,'editar':True}}})[0]==200,'y puede cambiar permisos de otra persona (editar)')
    ok(e.call('workspace/usuarios/permisos','POST',{'id':uid,'modulos':{}})[0]==403,'pero nunca los suyos')
    ok(e.call('registro')[0]==200 and e.call('workspace/auditoria')[0]==403,'Registro encendido no abre Auditoría')
    ok(e.call('workspace/ventas','POST',{'cliente':{'nombre':'X'},'monto':1})[0]==403,'sin «Ver» en Ventas no registra ventas')
    ok(e.call('workspace/ventas')[0]==200,'la lista de ventas sigue llegando mientras vea Cobros (la usan los dos)')
    st,r=e.call(f'workspace/inbox?connectionId={t}');ok(st==200 and len(r.get('items',[]))>=4,f'con alcance «todo el equipo» ve todas las conversaciones ({len(r.get("items",[]))})')
    conv=r.get('items',[]);c=next((x for x in conv if x.get('assignedTo')=='u-paola'),conv[0] if conv else None)
    st,r=e.call(f'workspace/assign?connectionId={t}&conversationId={c["id"]}','POST',{'assignedTo':'u-paola'});ok(st!=403,f'con «Reasignar» encendido puede asignar ({st} {r.get("error","")[:50]})')
    # apagar
    guardar({'bandeja':{'ver':True,'crear':False,'editar':False}},alcance='propio');e=eje()
    st,r=e.call(f'workspace/send?connectionId={t}&conversationId={c["id"]}','POST',{'channel':'WhatsApp','message':'hola','requestId':'b'*32})
    ok(st==403,f'sin «Responder» no envía mensajes ({st})')
    st,r=e.call(f'workspace/inbox?connectionId={t}');ok(st==200 and all(x.get('assignedTo')=='u-paola' for x in r.get('items',[])),'con alcance «solo lo asignado» vuelve a ver solo lo suyo')
    ok(e.call('workspace/usuarios')[0]==403,'al volver Usuarios a la plantilla, deja de verlo')
    # ---------- restricciones viejas y plantilla ----------
    sql(f"""insert into agora_settings(tenant_id,setting_key,data) values({t},'permissions.user.{uid2}','{{"datos.consultar":false,"equipo.metricas":false}}') on duplicate key update data=values(data)""")
    ok(usuario(uid2)['efectivos']['bandeja']['ver'] is False,'una restricción del sistema anterior se respeta')
    guardar(usuario(uid2)['plantilla'],uid2);ok(guardado(uid2)=={'equipo.metricas':False},'«Volver a la plantilla» deja sin cambios (lo viejo sin módulo se conserva)')
    # ---------- pantalla ----------
    guardar({'usuarios':{'ver':True,'editar':True}},alcance='propio')
    with sync_playwright() as pw:
        br=pw.chromium.launch(executable_path='/opt/pw-browsers/chromium',args=['--no-sandbox'])
        try:
            for w,h in ((1280,800),(390,844)):
                pg=entrar(br,'admin.asocim@agora.test',w,h);pg.goto(B+'/usuarios');pg.wait_for_selector(f'[data-usuario="{uid2}"]',timeout=20000)
                pg.locator(f'[data-usuario="{uid2}"]').first.click();pg.click('[data-u="permisos"]');pg.wait_for_selector('.pm-form')
                txt=pg.inner_text('.pm-form')
                ok('plantilla de su rol' in txt and 'Su rol no' not in txt and 'Solo administración' not in txt,f'{w}px: la ventana habla de plantilla, sin «su rol no entra»')
                ok(pg.locator('[data-pm-ver]:disabled').count()==0,f'{w}px: todo se puede encender o apagar')
                ok((w!=1280 or not pg.locator('[data-pm-mod="usuarios"] [data-pm-ver]').is_checked()) and pg.locator('[data-pm-mod="bandeja"] [data-pm-ver]').is_checked(),f'{w}px: marca la plantilla de Ejecutivo')
                pg.locator('[data-pm-mod="usuarios"] [data-pm-ver]').check();pg.wait_for_timeout(100)
                ok(pg.locator('[data-pm-mod="usuarios"] [data-pm-acc="crear"]').is_enabled(),f'{w}px: al encender «Ver» se pueden marcar sus acciones')
                if w==390:pg.screenshot(path=SHOT+'/permisos-plantilla-tel.png')
                ok(pg.evaluate('document.documentElement.scrollWidth')<=w and not pg.errs,f'{w}px: sin desborde ni errores {pg.errs[:2]}')
                if w==1280:
                    pg.locator('[data-pm-mod="usuarios"] [data-pm-acc="crear"]').check();pg.locator('[name=pm-alcance][value=todo]').check()
                    pg.click('.pm-form [type=submit]');pg.wait_for_timeout(1500)
                    g=guardado(uid2);ok(g.get('modulos',{}).get('usuarios')=={'ver':True,'crear':True} and g.get('alcance')=='todo',f'{w}px: «Guardar permisos» guarda lo cambiado ({g})')
                pg.close()
            pg=entrar(br,EJE,1280,800);pg.goto(B+'/centro');pg.wait_for_selector('#ag-entrada',state='detached',timeout=25000);pg.wait_for_timeout(1500)
            ok(pg.locator('a[href="/usuarios"]').count()>0,'el ejecutivo con Usuarios encendido lo ve en su menú')
            pg.goto(B+'/usuarios');pg.wait_for_selector('#ag-entrada',state='detached',timeout=25000);pg.wait_for_selector('[data-usuario]',timeout=15000)
            ok(pg.locator('[data-usuario]').count()>=3 and not pg.errs,'y abre Usuarios y roles con sus opciones')
            pg.close()
        finally:br.close()
finally:
    borrar()
print(n,'comprobaciones')
