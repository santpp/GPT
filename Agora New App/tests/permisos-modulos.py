#!/usr/bin/env python3
# © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt.
"""Agora New App 2.29.0 · Permisos individuales por módulo (pedido del usuario).
Cada módulo tiene «Ver» (el general: apagado, la persona no entra aunque tenga acciones encendidas) y sus acciones (crear, editar,
eliminar, descargar). Solo restringen lo que el rol permite. El servidor lo exige ruta por ruta; la pantalla esconde módulo y botones.
Requiere la API local en :8090 y ASOCIM conectada (tests/motor-puente.py). Deja a la persona sin restricciones.
Uso: python3 tests/permisos-modulos.py"""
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
def guardar(m,i=uid):return adm.call('workspace/usuarios/permisos','POST',{'id':i,'modulos':m})
try:
    ok(usuario(uid)['modulos']=={},'sin restricciones al empezar: todo lo de su rol')
    # ---------- validaciones ----------
    ok(guardar({'inventado':{'ver':False}})[0]==422,'un módulo que no existe se rechaza')
    ok(guardar({'bandeja':{'eliminar':False}})[0]==422,'una acción que el módulo no tiene se rechaza')
    ok(guardar({'ventas':{'ver':'no'}})[0]==422,'solo sí o no')
    limpiar();eje=C(EJE)
    ok(eje.call('workspace/usuarios/permisos','POST',{'id':uid2,'modulos':{}})[0]==403,'un ejecutivo no cambia permisos de nadie')
    # ---------- guardar y leer ----------
    st,r=guardar({'ventas':{'ver':False,'crear':True},'bandeja':{'crear':False},'contactos':{'descargar':False,'editar':True}})
    ok(st==200 and usuario(uid)['modulos']=={'ventas':{'ver':False},'bandeja':{'crear':False},'contactos':{'descargar':False}},'se guarda solo lo apagado, por módulo y acción')
    limpiar();eje=C(EJE);eje.ws=t
    esp=eje.call('me')[1];per=json.dumps(esp)
    st,e=eje.call(f'agency/studio?tenantId={t}') if False else (200,{})
    # ---------- el servidor lo exige ----------
    ok(eje.call('workspace/ventas','POST',{'cliente':{'nombre':'X'},'monto':1})[0]==403,'sin «Ver» en Ventas no registra ventas aunque «Crear» esté encendido')
    st,r=eje.call('workspace/ventas');ok(st==200,'la lista de ventas sigue llegando mientras vea Cobros (la usan los dos módulos)')
    guardar({'ventas':{'ver':False},'facturacion':{'ver':False},'bandeja':{'crear':False},'contactos':{'descargar':False,'ver':False}})
    limpiar();eje=C(EJE);eje.ws=t
    st,r=eje.call('workspace/ventas');ok(st==403 and 'no incluye este módulo' in r.get('error',''),f'sin Ventas ni Cobros, la lista se niega con un mensaje claro ({st})')
    ok(eje.call('workspace/contacts')[0]==403,'sin «Ver» en Contactos no lee la lista de contactos')
    conv=adm.call(f'workspace/inbox?connectionId={t}')[1].get('items',[])
    cid=next((c['id'] for c in conv),None)
    st,r=eje.call(f'workspace/send?connectionId={t}&conversationId={cid or "c0"}','POST',{'channel':'WhatsApp','message':'hola','requestId':'a'*32})
    ok(st==403 and 'no te deja crear' in r.get('error',''),f'sin «Responder» en la Bandeja no envía mensajes ({st})')
    ok(eje.call(f'workspace/inbox?connectionId={t}')[0]==200,'pero sigue viendo la Bandeja')
    ok(adm.call('workspace/contacts')[0]==200,'a las demás personas no les cambia nada')
    # ---------- restricciones viejas ----------
    sql(f"""insert into agora_settings(tenant_id,setting_key,data) values({t},'permissions.user.{uid2}','{{"datos.consultar":false,"equipo.metricas":false}}') on duplicate key update data=values(data)""")
    m=usuario(uid2)['modulos'];ok(m.get('bandeja')=={'ver':False} and m.get('contactos')=={'ver':False},'una restricción guardada antes («Solo consultar» apagado) se ve como «Ver» apagado en sus módulos')
    guardar({'tareas':{'crear':False}},uid2);raw=json.loads(sql(f"select data from agora_settings where tenant_id={t} and setting_key='permissions.user.{uid2}'"))
    ok(raw=={'equipo.metricas':False,'modulos':{'tareas':{'crear':False}}},f'al guardar con la pantalla nueva la vieja se reemplaza y lo que no tiene módulo se conserva ({raw})')
    # ---------- pantalla ----------
    with sync_playwright() as pw:
        br=pw.chromium.launch(executable_path='/opt/pw-browsers/chromium',args=['--no-sandbox'])
        try:
            for w,h in ((1280,800),(390,844)):
                pg=entrar(br,'admin.asocim@agora.test',w,h);pg.goto(B+'/usuarios');pg.wait_for_selector('#ag-entrada',state='detached',timeout=25000)
                pg.wait_for_selector(f'[data-usuario="{uid}"]',timeout=15000);pg.locator(f'[data-usuario="{uid}"]').first.click();pg.click('[data-u="permisos"]');pg.wait_for_selector('.pm-form')
                t_=pg.inner_text('.pm-form')
                ok('Ver es el permiso general' in t_.replace('\n',' ') or 'es el permiso general' in t_,f'{w}px: la ventana explica que «Ver» es el general')
                ok(pg.locator('.pm-grupo').count()>=5 and pg.locator('[data-pm-mod="ventas"] [data-pm-ver]').is_checked()==False and pg.locator('[data-pm-mod="ventas"]').get_attribute('class').find('is-off')>=0,f'{w}px: permisos por módulo, agrupados, y Ventas aparece sin «Ver»')
                ok(pg.locator('[data-pm-mod="ventas"] [data-pm-acc="crear"]').is_disabled(),f'{w}px: con «Ver» apagado sus acciones quedan bloqueadas')
                ok('Solo administración' in pg.inner_text('[data-pm-mod="usuarios"]') and pg.locator('[data-pm-mod="usuarios"] [data-pm-ver]').is_disabled(),f'{w}px: Usuarios y roles queda solo para administración (cambiando el rol)')
                ok('Responder' in pg.inner_text('[data-pm-mod="bandeja"]') and not pg.locator('[data-pm-mod="bandeja"] [data-pm-acc="crear"]').is_checked(),f'{w}px: la Bandeja muestra «Responder» apagado')
                pg.fill('.pm-buscar','cobr');pg.wait_for_timeout(200);ok(pg.locator('[data-pm-mod]:visible').count()==1,f'{w}px: buscador de módulos')
                pg.fill('.pm-buscar','')
                if w==390:pg.screenshot(path=SHOT+'/permisos-tel.png')
                ok(pg.evaluate('document.documentElement.scrollWidth')<=w and not pg.errs,f'{w}px: sin desborde ni errores {pg.errs[:2]}')
                if w==1280:
                    pg.locator('[data-pm-mod="contactos"] [data-pm-ver]').check();pg.locator('[data-pm-mod="oportunidades"] [data-pm-acc="editar"]').uncheck()
                    pg.click('.pm-form [type=submit]');pg.wait_for_timeout(1500)
                    ok(usuario(uid)['modulos']=={'ventas':{'ver':False},'facturacion':{'ver':False},'bandeja':{'crear':False},'contactos':{'descargar':False},'oportunidades':{'editar':False}},f'{w}px: «Guardar permisos» guarda lo marcado ({usuario(uid)["modulos"]})')
                pg.close()
            # la persona restringida
            pg=entrar(br,EJE,1280,800);pg.goto(B+'/centro');pg.wait_for_selector('#ag-entrada',state='detached',timeout=25000);pg.wait_for_timeout(1500)
            menu=pg.inner_text('body')
            ok(not pg.locator('a[href="/ventas"]').count() and not pg.locator('a[href="/cobros"]').count(),'quien no tiene «Ver» no ve Ventas ni Cobros en el menú')
            pg.goto(B+'/contactos');pg.wait_for_selector('#ag-entrada',state='detached',timeout=25000);pg.wait_for_timeout(3000)
            ok(pg.locator('button:visible',has_text=_re.compile(r'^Descargar')).count()==0,'en Contactos no aparece «Descargar»')
            pg.goto(B+'/bandeja');pg.wait_for_selector('#ag-entrada',state='detached',timeout=25000);pg.wait_for_selector('[data-live-id]',timeout=20000)
            pg.locator('[data-live-id]').first.click();pg.wait_for_timeout(2500)
            ok(pg.locator('#live-composer:visible').count()==0 and pg.locator('#live-won:visible, #live-lost:visible').count()==0,'en la Bandeja no hay cuadro para responder ni «ganada»/«perdido»')
            ok(not pg.errs,f'sin errores {pg.errs[:2]}')
            pg.close()
        finally:br.close()
finally:
    borrar()
print(n,'comprobaciones')
