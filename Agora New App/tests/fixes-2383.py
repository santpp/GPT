#!/usr/bin/env python3
# © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt.
"""Agora New App 2.38.3 · Al registrar o completar una venta (ganada), «¿Enviar el convenio/contrato?» y, si sí,
el formulario en una ventana que lo crea y lo envía de una vez (ASOCIM e IESO; sin permiso de enviar queda en borrador).
La página de firma ya no dice «Firma segura».
Uso: python3 tests/fixes-2383.py"""
import os
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'fixes-2370.py'),encoding='utf-8').read().split('creados=[]')[0])
SP='/tmp/claude-0/-home-user-GPT/47d2de27-7ad9-51d6-885f-20e6833c2033/scratchpad/'
num_antes=db(f"select data from agora_settings where tenant_id={T} and setting_key='contratos.numero'")
pl_antes=db(f"select data from agora_settings where tenant_id={T} and setting_key='contratos.plantilla'")
def plantilla(i):
    db(f"delete from agora_settings where tenant_id={T} and setting_key='contratos.plantilla'")
    db(f"insert into agora_settings(tenant_id,setting_key,data) values({T},'contratos.plantilla','{{\"id\":\"{i}\",\"datos\":{{}}}}')")
ultimos=lambda:db(f"select uid from agora_records where kind='contract' and tenant_id={T} order by seq desc limit 5").split()
creados=[]
VENTA="{cliente:{nombre:'Marta Gil',correo:'marta.gil@example.test',documento:'V-19888777',telefono:'+58 414 1112233'},cobro:'recurrente',frecuencia:'mensual',monto:'80',cuotas:6,contactoId:''}"
try:
    limpiar();a=C(A)
    src=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','public_html','assets','agora-app.js'),encoding='utf-8').read()
    ok('if (!ventaId) convenioDesdeVenta(body, r.venta)' in src,'el formulario de venta (ganada o «Completar venta») llama a la pregunta al registrar')
    fh=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','public_html','firmar.html'),encoding='utf-8').read()
    ok('Firma segura' not in fh and 'seguro' not in fh,'la página de firma ya no dice «Firma segura»')
    with sync_playwright() as p:
        br=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/opt/pw-browsers/chromium'),args=['--no-sandbox'])
        errs=[]
        def entrar(correo,w=1280,h=800):
            db('delete from agora_rate_limits')
            pg=br.new_context(viewport={'width':w,'height':h},has_touch=w<500,service_workers='block').new_page();pg.on('pageerror',lambda e:errs.append(str(e)))
            pg.goto(B+'/entrar');pg.wait_for_timeout(1200);pg.locator('input').first.fill(correo);pg.locator('input[type=password]').fill(P);pg.keyboard.press('Enter');pg.wait_for_timeout(3500)
            pg.goto(B+'/contratos');pg.wait_for_timeout(2500);return pg
        # ---- ASOCIM, admin, teléfono
        plantilla('asocim');pg=entrar(A,390,844)
        pg.evaluate(f"window.agoraConvenioVenta({VENTA},{{id:null}})");pg.wait_for_timeout(800)
        md=pg.locator('.scrim [role=dialog]')
        ok(md.count()==1 and '¿Enviar el convenio?' in md.inner_text() and 'Marta Gil' in md.inner_text(),'al registrar la venta pregunta «¿Enviar el convenio?» con el nombre del cliente')
        pg.locator('.scrim [data-close]').last.click();pg.wait_for_timeout(500)
        ok(pg.locator('.scrim').count()==0,'«Ahora no» cierra sin crear nada')
        antes=set(ultimos())
        pg.evaluate(f"window.agoraConvenioVenta({VENTA},{{id:null}})");pg.wait_for_timeout(800)
        pg.locator('.scrim [data-ok]').click();pg.wait_for_timeout(1500)
        f=pg.locator('form[data-ctv]')
        ok(f.count()==1 and f.locator('[name=nombre]').input_value()=='Marta Gil' and f.locator('[name=cedula]').input_value()=='V-19888777' and f.locator('[name=correo]').input_value()=='marta.gil@example.test','«Sí» abre el formulario en una ventana con los datos de la venta')
        ok(f.locator('[name=cuota]').input_value()=='80' and f.locator('[name=meses]').input_value()=='6','la cuota y los meses salen de la venta recurrente')
        ok('Total a pagar' in f.locator('[data-ctv-total]').inner_text(),f'calcula el total en vivo ({f.locator("[data-ctv-total]").inner_text()!r})')
        f.locator('[name=cuotasPorMes]').select_option('4');pg.wait_for_timeout(300)
        ok(f.locator('[data-ctv-viernes]').is_visible(),'con 4 cuotas aparecen los viernes')
        f.locator('[name=cuotasPorMes]').select_option('1');pg.wait_for_timeout(300)
        sw=pg.evaluate('document.documentElement.scrollWidth')
        ok(sw<=390,f'la ventana cabe en el teléfono ({sw}px)')
        pg.screenshot(path=SP+'venta-convenio-movil.png')
        f.locator('[name=correo]').fill('malo');f.locator('[type=submit]').click();pg.wait_for_timeout(500)
        ok('correo válido' in f.locator('.fld-err').inner_text(),'valida el correo antes de crear')
        f.locator('[name=correo]').fill('marta.gil@example.test')
        ok('Crear y enviar' in f.locator('[type=submit]').inner_text(),'el botón dice «Crear y enviar»')
        f.locator('[type=submit]').click()
        try:pg.wait_for_selector('#toast.on, .secret.link',timeout=8000)
        except Exception:pass
        nuevos=[u for u in ultimos() if u not in antes];creados+=nuevos
        ok(len(nuevos)==1,f'crea un solo convenio ({len(nuevos)})')
        if nuevos:
            st,d=a.call(f'contratos/{nuevos[0]}')
            ok(d['estado']=='ENVIADO' and d['cliente']['correo']=='marta.gil@example.test','queda ENVIADO al cliente de una vez')
        t=pg.locator('#toast').inner_text() if pg.locator('#toast.on').count() else ''
        pg.screenshot(path=SP+'venta-convenio-enviado.png')
        ok(pg.locator('form[data-ctv]').count()==0 and ('enviado' in t or pg.locator('.secret.link').count()==1),f'cierra la ventana y lo confirma ({t!r})')
        # ---- IESO, admin, escritorio
        plantilla('ieso');pg=entrar(A)
        antes=set(ultimos())
        pg.evaluate(f"window.agoraConvenioVenta({VENTA},{{id:null}})");pg.wait_for_timeout(800)
        ok('¿Enviar el contrato?' in pg.locator('.scrim [role=dialog]').inner_text(),'con la plantilla IESO pregunta «¿Enviar el contrato?»')
        pg.locator('.scrim [data-ok]').click();pg.wait_for_timeout(1000)
        f=pg.locator('form[data-ctv]')
        ok(f.locator('[name=plan]').count()==1 and f.locator('[name=afiliacion]').count()==1,'el formulario es el del contrato de afiliación')
        f.locator('[name=plan]').select_option('familiar');pg.wait_for_timeout(300)
        ok(f.locator('[data-ie-af]').is_visible(),'plan familiar muestra los afiliados')
        f.locator('[name=af0n]').fill('Pablo Gil');f.locator('[name=af0c]').fill('V-30111222')
        f.locator('[name=cuota]').fill('12');pg.wait_for_timeout(500)
        ok('Total del año' in f.locator('[data-ctv-total]').inner_text(),'muestra el total del año')
        pg.screenshot(path=SP+'venta-contrato-escritorio.png')
        f.locator('[type=submit]').click();pg.wait_for_timeout(4000)
        nuevos=[u for u in ultimos() if u not in antes];creados+=nuevos
        if nuevos:
            st,d=a.call(f'contratos/{nuevos[0]}')
            ok(d['estado']=='ENVIADO' and d.get('numero'),f'el contrato IESO se crea con su número y se envía ({d["estado"]}, N.º {d.get("numero")})')
        else: ok(False,'crea el contrato IESO')
        # ---- Ejecutivo (crea y envía)
        plantilla('asocim');pg=entrar('ejecutivo1.asocim@agora.test')
        antes=set(ultimos())
        pg.evaluate(f"window.agoraConvenioVenta({VENTA},{{id:null}})");pg.wait_for_timeout(800)
        pg.locator('.scrim [data-ok]').click();pg.wait_for_timeout(1500)
        f=pg.locator('form[data-ctv]');f.locator('[type=submit]').click()
        try:pg.wait_for_selector('#toast.on, .secret.link',timeout=8000)
        except Exception:pass
        nuevos=[u for u in ultimos() if u not in antes];creados+=nuevos
        if nuevos:st,d=a.call(f'contratos/{nuevos[0]}');ok(d['estado']=='ENVIADO','el ejecutivo también lo crea y lo envía desde la venta')
        else: ok(False,'el ejecutivo crea y envía')
        # ---- Supervisor (no crea contratos): no pregunta
        pg=entrar('supervisor.asocim@agora.test')
        pg.evaluate(f"window.agoraConvenioVenta({VENTA},{{id:null}})");pg.wait_for_timeout(800)
        ok(pg.locator('.scrim').count()==0,'al supervisor (no crea contratos) no se le pregunta')
        # ---- Consulta: no pregunta
        pg=entrar('consulta.asocim@agora.test')
        pg.evaluate(f"window.agoraConvenioVenta({VENTA},{{id:null}})");pg.wait_for_timeout(800)
        ok(pg.locator('.scrim').count()==0,'a quien no puede crear contratos no se le pregunta')
        ok(not errs,f'sin errores en la página ({errs[:1]})')
finally:
    for u in creados:db(f"delete from agora_records where kind='contract' and uid='{u}'");db(f"delete from agora_notifications where enlace='/contratos/{u}'")
    db(f"delete from agora_settings where tenant_id={T} and setting_key='contratos.numero'")
    if num_antes:db(f"insert into agora_settings(tenant_id,setting_key,data) values({T},'contratos.numero','{num_antes}')")
    db(f"delete from agora_settings where tenant_id={T} and setting_key='contratos.plantilla'")
    if pl_antes:db(f"insert into agora_settings(tenant_id,setting_key,data) values({T},'contratos.plantilla','{pl_antes}')")
print(n,'comprobaciones')
