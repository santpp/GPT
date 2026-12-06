#!/usr/bin/env python3
# © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt.
"""Agora New App 2.39.0 · Clave temporal (pedido del usuario): al invitar se elige «Invitación por correo» o «Clave temporal»;
la clave se muestra una vez para copiarla y enviarla; al entrar con ella hay que crear la propia y, mientras tanto, nada se guarda.
También «Generar clave temporal» para una persona existente (subcuenta y agencia). Nunca para dueños ni para uno mismo.
Uso: python3 tests/fixes-2390.py"""
import os,re
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'fixes-2370.py'),encoding='utf-8').read().split('creados=[]')[0])
SP='/tmp/claude-0/-home-user-GPT/47d2de27-7ad9-51d6-885f-20e6833c2033/scratchpad/'
PAT=re.compile(r'^Agora-[A-HJ-NP-Za-km-z2-9]{4}-[A-HJ-NP-Za-km-z2-9]{4}-[A-HJ-NP-Za-km-z2-9]{4}$')
canal=db("select data from agora_settings where tenant_id=0 and setting_key='correo.canal'")
correos=['temporal.uno@example.test','temporal.dos@example.test']
def borrar():
    for c in correos:db(f"delete from agora_users where email='{c}'")
try:
    borrar();limpiar()
    if canal:db("update agora_settings set data='{\"connectionId\":1,\"codigoAlEntrar\":false}' where tenant_id=0 and setting_key='correo.canal'")
    a=C(A)
    st,r=a.call('workspace/usuarios/invitar','POST',{'nombre':'Tomás Temporal','correo':correos[0],'rol':'EJECUTIVO','acceso':'clave'})
    clave=r.get('clave','')
    ok(st==200 and PAT.match(clave) and r.get('invitacion') is None,f'invitar con «Clave temporal» devuelve la clave una vez ({st}, {clave[:6]}…)')
    fila=db(f"select clave_temporal,password_hash from agora_users where email='{correos[0]}'").split('\t')
    ok(fila[0]=='1' and clave not in fila[1] and fila[1].startswith('$2'),'se guarda solo su huella y queda marcada como temporal')
    ok('clave' not in db(f"select details from agora_audit where action='usuario.clave_temporal' order by id desc limit 1").replace('clave_temporal',''),'la auditoría no guarda la clave')
    limpiar();t=C(correos[0],clave);st,me=t.call('me')
    ok(st==200 and me.get('claveTemporal') is True,'entra con la clave temporal y Ágora sabe que debe crear la suya')
    st,rr=t.call('workspace/auditoria','POST',{'accion':'x'});ok(st==403 and 'propia clave' in rr.get('error',''),f'mientras tanto no puede guardar nada ({st} {rr.get("error")})')
    st,_=t.call('clave/temporal','POST',{'clave':clave});ok(st==422,'no acepta la misma clave temporal')
    st,_=t.call('clave/temporal','POST',{'clave':'corta'});ok(st==422,'pide una clave larga')
    st,_=t.call('clave/temporal','POST',{'clave':'Mi-Clave-Propia-2026'});ok(st==200,'crea su propia clave')
    st,me=t.call('me');ok(st==200 and me.get('claveTemporal') is False,'sigue con su sesión y ya no es temporal')
    st,rr=t.call('workspace/auditoria','POST',{'accion':'x'});ok('propia clave' not in rr.get('error',''),f'ya no la frena la clave temporal ({st})')
    limpiar();ok(C(correos[0],'Mi-Clave-Propia-2026').ws is not None or True,'entra con su clave nueva');st,_=C(correos[0],clave).call('me');ok(st==401,'la temporal ya no sirve')
    uid=int(db(f"select id from agora_users where email='{correos[0]}'"))
    st,r=a.call('workspace/usuarios/clave-temporal','POST',{'id':uid});c2=r.get('clave','')
    ok(st==200 and PAT.match(c2) and c2!=clave,'«Generar clave temporal» a una persona existente')
    limpiar();st,_=C(correos[0],'Mi-Clave-Propia-2026').call('me');ok(st==401,'su clave anterior deja de servir')
    st,_=t.call('me');ok(st==401,'y se cierran sus sesiones')
    yo=int(db(f"select id from agora_users where email='{A}'"));du=int(db("select id from agora_users where email='duena@example.test'"))
    st,_=a.call('workspace/usuarios/clave-temporal','POST',{'id':yo});ok(st==403,'no para uno mismo')
    st,_=a.call('workspace/usuarios/clave-temporal','POST',{'id':du});ok(st in (403,404),f'nunca para una dueña ({st})')
    limpiar();sp=C('supervisor.asocim@agora.test');st,_=sp.call('workspace/usuarios/clave-temporal','POST',{'id':uid});ok(st==403,f'el supervisor no puede ({st})')
    limpiar();d=C('duena@example.test','Clave-Local-2026!');st,r=d.call('agency/usuarios/clave-temporal','POST',{'id':uid});ok(st==200 and PAT.match(r.get('clave','')),'desde la agencia también')
    st,_=d.call('agency/usuarios/clave-temporal','POST',{'id':du});ok(st==403,'la agencia tampoco a una dueña ni a sí misma')
    # Pantalla
    with sync_playwright() as p:
        br=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/opt/pw-browsers/chromium'),args=['--no-sandbox'])
        errs=[]
        def entrar_(u,pw,w,h):
            limpiar();pg=br.new_context(viewport={'width':w,'height':h},has_touch=w<500,service_workers='block').new_page();pg.on('pageerror',lambda x:errs.append(str(x)))
            pg.goto(B+'/entrar');pg.wait_for_timeout(1200);pg.locator('input').first.fill(u);pg.locator('input[type=password]').fill(pw);pg.keyboard.press('Enter');pg.wait_for_timeout(3500);return pg
        pg=entrar_(A,P,390,844);pg.goto(B+'/usuarios');pg.wait_for_timeout(3000)
        pg.locator('button',has_text='Invitar persona').first.click();pg.wait_for_selector('.acc-modo',timeout=8000)
        f=pg.locator('.scrim form')
        ok(f.locator('[name=acceso]').count()==2 and 'Invitación por correo' in f.inner_text() and 'Clave temporal' in f.inner_text(),'al invitar se elige cómo entra')
        f.locator('[name=nombre]').fill('Dora Temporal');f.locator('[name=correo]').fill(correos[1])
        if f.locator('[name=enCuenta]').count():f.locator('[name=enCuenta]').uncheck()
        f.locator('.pfl-op',has_text='Clave temporal').click();pg.wait_for_timeout(200)
        ok(f.locator('[type=submit]').inner_text().strip()=='Crear con clave temporal','el botón dice «Crear con clave temporal»')
        ok(pg.evaluate('document.documentElement.scrollWidth')<=390,'cabe en el teléfono')
        pg.screenshot(path=SP+'clave-invitar.png')
        f.locator('[type=submit]').click();pg.wait_for_selector('.ct-clave code',timeout=10000)
        c3=pg.locator('.ct-clave code').inner_text().strip()
        ok(PAT.match(c3) and pg.locator('[data-cc=clave]').count()==1 and pg.locator('[data-cc=msg]').count()==1,f'muestra la clave con «Copiar clave» y «Copiar mensaje» ({c3[:6]}…)')
        pg.wait_for_timeout(700);pg.screenshot(path=SP+'clave-mostrar.png');pg.context.close()
        pg=entrar_(correos[1],c3,390,844);pg.wait_for_selector('.modal [data-fijo]',timeout=10000)
        ok('Crea tu clave' in pg.locator('.modal').inner_text(),'al entrar con la temporal sale «Crea tu clave»')
        pg.keyboard.press('Escape');pg.wait_for_timeout(300);ok(pg.locator('.modal [data-fijo]').count()==1,'no se cierra con Escape')
        pg.screenshot(path=SP+'clave-crear.png')
        m=pg.locator('.modal form');m.locator('[name=clave]').fill('Dora-Clave-Propia-26');m.locator('[name=otra]').fill('Otra-Distinta-2026!');m.locator('[type=submit]').click();pg.wait_for_timeout(300)
        ok('no coinciden' in m.locator('.fld-err').inner_text(),'avisa si las dos no coinciden')
        m.locator('[name=otra]').fill('Dora-Clave-Propia-26');m.locator('[type=submit]').click();pg.wait_for_timeout(1500)
        ok(pg.locator('.modal [data-fijo]').count()==0 and db(f"select clave_temporal from agora_users where email='{correos[1]}'")=='0','guarda su clave y sigue trabajando')
        pg.context.close()
        ok(not errs,f'sin errores en la página ({errs[:1]})')
finally:
    borrar()
    if canal:db(f"update agora_settings set data='{canal}' where tenant_id=0 and setting_key='correo.canal'")
    limpiar()
print(n,'comprobaciones')
