#!/usr/bin/env python3
# © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt.
"""Agora New App 2.29.1 · «Su rol no entra aquí» en cosas que un ejecutivo tiene que ver (reporte del usuario).
Los permisos individuales ya no solo quitan: Registro, Auditoría y «Reasignar» de la Bandeja se pueden DAR a una persona aunque su
rol no los traiga, y el servidor lo respeta (Registro no abre Auditoría). Usuarios y roles y Ajustes siguen siendo de administración
(dárselos sería hacerlo administrador): se explica en vez de «Su rol no entra aquí».
Requiere la API local en :8090 y ASOCIM conectada. Deja a la persona sin permisos individuales. Uso: python3 tests/fixes-2291.py"""
import os,json,subprocess
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'widgets-ui.py'),encoding='utf-8').read().split('adm=limpiar_datos()')[0])
def sql(q):return subprocess.run(['mysql','--socket=/tmp/mdb/run/mysql.sock','-N','agora_erp','-e',q],capture_output=True,text=True,check=True).stdout.strip()
EJE='ejecutivo1.asocim@agora.test';uid=int(sql(f"select id from agora_users where email='{EJE}'"));t=int(sql(f"select local_tenant_id from agora_users where id={uid}"))
borrar=lambda:sql(f"delete from agora_settings where tenant_id={t} and setting_key='permissions.user.{uid}'")
borrar()
limpiar();adm=C('admin.asocim@agora.test')
usuario=lambda:next(u for u in adm.call('workspace/usuarios')[1]['items'] if u['id']==uid)
try:
    limpiar();e=C(EJE);e.ws=t
    ok(e.call('registro')[0]==403 and e.call('workspace/auditoria')[0]==403,'por su rol, un ejecutivo no ve Registro ni Auditoría')
    ok(adm.call('workspace/usuarios/permisos','POST',{'id':uid,'modulos':{'usuarios':{'ver':True}}})[0]==200 and usuario()['otorgados']=={},'Usuarios y roles no se puede dar (se ignora): es de administración')
    st,_=adm.call('workspace/usuarios/permisos','POST',{'id':uid,'modulos':{'registro':{'ver':True},'bandeja':{'editar':True}}})
    ok(st==200 and usuario()['otorgados']=={'registro':{'ver':True},'bandeja':{'editar':True}},'se le dan Registro y «Reasignar»')
    limpiar();e=C(EJE);e.ws=t
    ok(e.call('registro')[0]==200,'ahora ve el Registro')
    ok(e.call('workspace/auditoria')[0]==403,'pero no la Auditoría, que no se le dio')
    conv=adm.call(f'workspace/inbox?connectionId={t}')[1].get('items',[])
    c=next((x for x in conv if x.get('assignedTo')=='u-paola'),None)
    st,r=e.call(f'workspace/assign?connectionId={t}&conversationId={c["id"]}','POST',{'assignedTo':'u-paola'}) if c else (0,{})
    ok(st!=403,f'y puede reasignar conversaciones ({st} {r.get("error","")[:60]})')
    st,_=adm.call('workspace/usuarios/permisos','POST',{'id':uid,'modulos':{'registro':{'ver':True},'bandeja':{'editar':False}}})
    limpiar();e=C(EJE);e.ws=t
    ok(e.call(f'workspace/assign?connectionId={t}&conversationId={c["id"] if c else "c0"}','POST',{'assignedTo':'u-paola'})[0]==403,'al quitárselo, deja de poder')
    with sync_playwright() as pw:
        br=pw.chromium.launch(executable_path='/opt/pw-browsers/chromium',args=['--no-sandbox'])
        try:
            for w,h in ((1280,800),(390,844)):
                pg=entrar(br,'admin.asocim@agora.test',w,h);pg.goto(B+'/usuarios');pg.wait_for_selector(f'[data-usuario="{uid}"]',timeout=20000)
                pg.locator(f'[data-usuario="{uid}"]').first.click();pg.click('[data-u="permisos"]');pg.wait_for_selector('.pm-form')
                bloq=pg.evaluate("[...document.querySelectorAll('[data-pm-mod]')].filter(d=>d.querySelector('[data-pm-ver]').disabled).map(d=>d.dataset.pmMod)")
                ok(sorted(bloq)==['conexiones','usuarios'],f'{w}px: para un ejecutivo solo quedan cerrados Usuarios y Ajustes ({bloq})')
                ok('Su rol no entra aquí' not in pg.inner_text('.pm-form') and 'cambia su rol a Administración' in pg.inner_text('[data-pm-mod="usuarios"]'),f'{w}px: y lo explica (sin «Su rol no entra aquí»)')
                ok(pg.locator('[data-pm-mod="registro"] [data-pm-ver]').is_checked() and (w!=1280 or not pg.locator('[data-pm-mod="auditoria"] [data-pm-ver]').is_checked()) and 'Su rol no lo trae' in pg.inner_text('[data-pm-mod="auditoria"]'),f'{w}px: Registro dado, Auditoría disponible para dar')
                if w==1280:
                    pg.locator('[data-pm-mod="auditoria"] [data-pm-ver]').check();pg.locator('[data-pm-mod="bandeja"] [data-pm-acc="editar"]').check()
                    pg.click('.pm-form [type=submit]');pg.wait_for_timeout(1500)
                    ok(usuario()['otorgados']=={'registro':{'ver':True},'auditoria':{'ver':True},'bandeja':{'editar':True}},f'{w}px: se guarda lo dado desde la ventana ({usuario()["otorgados"]})')
                else:pg.screenshot(path=os.environ.get('SHOT','/tmp')+'/permisos-dar-tel.png')
                ok(pg.evaluate('document.documentElement.scrollWidth')<=w and not pg.errs,f'{w}px: sin desborde ni errores {pg.errs[:2]}')
                pg.close()
            pg=entrar(br,EJE,1280,800);pg.goto(B+'/centro');pg.wait_for_selector('#ag-entrada',state='detached',timeout=25000);pg.wait_for_timeout(1500)
            ok(pg.locator('a[href="/registro"]').count()>0 and pg.locator('a[href="/auditoria"]').count()>0,'el ejecutivo ve Registro y Auditoría en su menú')
            pg.close()
        finally:br.close()
finally:
    borrar()
print(n,'comprobaciones')
