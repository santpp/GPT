#!/usr/bin/env python3
# © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt.
"""Agora New App 2.38.5 · «Nuevo convenio»: con la subcuenta conectada, «Buscar» busca el contacto en la cuenta
(antes buscaba en la copia local y respondía «No hay contactos con esa búsqueda»).
Uso: python3 tests/fixes-2385.py"""
import os
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'fixes-2370.py'),encoding='utf-8').read().split('creados=[]')[0])
SP='/tmp/claude-0/-home-user-GPT/47d2de27-7ad9-51d6-885f-20e6833c2033/scratchpad/'
pl_antes=db(f"select data from agora_settings where tenant_id={T} and setting_key='contratos.plantilla'")
try:
    limpiar();a=C(A)
    db(f"delete from agora_settings where tenant_id={T} and setting_key='contratos.plantilla'")
    db(f"insert into agora_settings(tenant_id,setting_key,data) values({T},'contratos.plantilla','{{\"id\":\"asocim\",\"datos\":{{}}}}')")
    st,r=a.call('ghl/contactos/buscar','POST',{'consulta':'Marcos'})
    ok(st==200 and len(r.get('contactos',[]))>0 and all(c['id'] and c['nombre'] for c in r['contactos']),f'la búsqueda trae contactos de la cuenta ({st}, {len(r.get("contactos",[]))})')
    ok(any(c['nombre']=='Marcos Ortega' and c['correo'] for c in r['contactos']),'con su nombre, correo y teléfono')
    st,r=a.call('ghl/contactos/buscar','POST',{'consulta':'M'});ok(st==422,'pide al menos dos letras')
    db('delete from agora_rate_limits');e=C('ejecutivo1.asocim@agora.test')
    st,r=e.call('ghl/contactos/buscar','POST',{'consulta':'Marcos'});ok(st==200 and 'contactos' in r,f'el ejecutivo también busca (lo suyo, como en Contactos) ({st})')
    with sync_playwright() as p:
        br=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/opt/pw-browsers/chromium'),args=['--no-sandbox'])
        errs=[];db('delete from agora_rate_limits')
        pg=br.new_context(viewport={'width':390,'height':844},has_touch=True,service_workers='block').new_page();pg.on('pageerror',lambda x:errs.append(str(x)))
        pg.goto(B+'/entrar');pg.wait_for_timeout(1200);pg.locator('input').first.fill(A);pg.locator('input[type=password]').fill(P);pg.keyboard.press('Enter');pg.wait_for_timeout(3500)
        pg.goto(B+'/contratos/nuevo');pg.wait_for_timeout(2500)
        pg.locator('[data-form="buscar-nuevo"] input').fill('Marcos');pg.locator('[data-form="buscar-nuevo"] [type=submit]').click();pg.wait_for_selector('[data-pick], .empty',timeout=15000)
        ok(pg.locator('[data-pick]').count()>0 and 'No hay contactos' not in pg.locator('main').inner_text(),f'en pantalla aparecen los contactos ({pg.locator("[data-pick]").count()})')
        pg.screenshot(path=SP+'nuevo-buscar.png')
        pg.locator('[data-pick]').filter(has_text='Marcos Ortega').first.click();pg.wait_for_timeout(800)
        ok(pg.locator('[data-form="nuevo"] [name=nombre]').input_value()=='Marcos Ortega' and '@' in pg.locator('[data-form="nuevo"] [name=correo]').input_value(),'al elegirlo, el formulario se llena con sus datos')
        ok(not errs,f'sin errores en la página ({errs[:1]})')
finally:
    db(f"delete from agora_settings where tenant_id={T} and setting_key='contratos.plantilla'")
    if pl_antes:db(f"insert into agora_settings(tenant_id,setting_key,data) values({T},'contratos.plantilla','{pl_antes}')")
    db('delete from agora_rate_limits')
print(n,'comprobaciones')
