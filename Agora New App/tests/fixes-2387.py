#!/usr/bin/env python3
# © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt.
"""Agora New App 2.38.7 · (1) La búsqueda de «Nuevo convenio» tiene animación (lupa que recorre fichas; sin ruedas ni
porcentajes) que dura 3 s como mínimo y termina solo cuando llegó la respuesta. (2) Ninguna acción con aspecto de enlace:
las clases de «botón enlace» se ven como botones.
Uso: python3 tests/fixes-2387.py"""
import os,time
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'fixes-2370.py'),encoding='utf-8').read().split('creados=[]')[0])
SP='/tmp/claude-0/-home-user-GPT/47d2de27-7ad9-51d6-885f-20e6833c2033/scratchpad/'
pl_antes=db(f"select data from agora_settings where tenant_id={T} and setting_key='contratos.plantilla'")
try:
    limpiar()
    db(f"delete from agora_settings where tenant_id={T} and setting_key='contratos.plantilla'")
    db(f"insert into agora_settings(tenant_id,setting_key,data) values({T},'contratos.plantilla','{{\"id\":\"asocim\",\"datos\":{{}}}}')")
    with sync_playwright() as p:
        br=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/opt/pw-browsers/chromium'),args=['--no-sandbox'])
        errs=[]
        for w,h in ((390,844),(1280,800)):
            db('delete from agora_rate_limits')
            pg=br.new_context(viewport={'width':w,'height':h},has_touch=w<500,service_workers='block').new_page();pg.on('pageerror',lambda x:errs.append(str(x)))
            pg.goto(B+'/entrar');pg.wait_for_timeout(1200);pg.locator('input').first.fill(A);pg.locator('input[type=password]').fill(P);pg.keyboard.press('Enter');pg.wait_for_timeout(3500)
            pg.goto(B+'/contratos/nuevo');pg.wait_for_timeout(2500)
            m=pg.locator('[data-nv-mano]');cs=m.evaluate("e=>{const s=getComputedStyle(e);return [s.textDecorationLine,s.backgroundColor,s.borderRadius,s.minHeight]}")
            ok(cs[0]=='none' and cs[1] not in ('rgba(0, 0, 0, 0)','transparent') and float(cs[3].replace('px',''))>=30,f'{w}px: «Escribir los datos a mano» es un botón, no un enlace ({cs})')
            # Respuesta lenta: la animación sigue hasta que llega
            if w==1280:pg.evaluate("(()=>{const f=window.fetch;window.fetch=async(u,o)=>{const r=await f(u,o);if(String(u).includes('ghl/contactos/buscar'))await new Promise(z=>setTimeout(z,4200));return r}})()")
            pg.locator('[data-form="buscar-nuevo"] input').fill('Marcos');t0=time.time();pg.locator('[data-form="buscar-nuevo"] [type=submit]').click()
            pg.wait_for_selector('.nv-busca',timeout=3000)
            ok(pg.locator('.nv-busca-lupa svg').count()==1 and pg.locator('.nv-busca-f').count()==3 and '«Marcos»' in pg.locator('.nv-busca').inner_text(),f'{w}px: animación con la lupa y tres fichas, dice qué busca')
            ok(pg.locator('.nv-busca .spin, .nv-busca [class*=spin]').count()==0 and '%' not in pg.locator('.nv-busca').inner_text(),f'{w}px: sin ruedas ni porcentajes')
            an=pg.locator('.nv-busca-lupa').evaluate("e=>getComputedStyle(e).animationName");ok(an=='nvLupa',f'{w}px: la lupa se mueve ({an})')
            if w==390:pg.wait_for_timeout(1200);pg.screenshot(path=SP+'busca-anim.png')
            pg.wait_for_selector('[data-pick], .empty',timeout=15000);dur=time.time()-t0
            if w==390: ok(2.9<=dur<4.5,f'{w}px: con respuesta rápida dura 3 s ({dur:.1f} s)')
            else: ok(dur>=4.1,f'{w}px: con respuesta lenta sigue hasta que llega ({dur:.1f} s)')
            ok(pg.locator('.nv-busca').count()==0 and pg.locator('[data-pick]').count()>0,f'{w}px: al llegar la respuesta aparecen los contactos')
            pg.context.close()
        # Otras pantallas: ningún «botón enlace» subrayado
        db('delete from agora_rate_limits')
        pg=br.new_context(viewport={'width':1280,'height':800},service_workers='block').new_page()
        pg.goto(B+'/entrar');pg.wait_for_timeout(1200);pg.locator('input').first.fill(A);pg.locator('input[type=password]').fill(P);pg.keyboard.press('Enter');pg.wait_for_timeout(3500)
        malos=[]
        for ruta in ['/inicio','/bandeja','/contratos','/ventas','/tareas']:
            pg.goto(B+ruta);pg.wait_for_timeout(3000)
            malos+=pg.evaluate("""r=>[...document.querySelectorAll('.lnk-btn,.link-btn,.lnk,button.link-button,.pz-link,.acc-ipb,.wg-det-btn,.launch-summary-link')].filter(e=>e.offsetParent&&getComputedStyle(e).textDecorationLine!=='none').map(e=>r+': '+e.textContent.trim().slice(0,30))""",ruta)
        ok(not malos,f'ninguna acción subrayada en Inicio, Bandeja, Contratos, Ventas y Tareas ({malos[:3]})')
        ok(not errs,f'sin errores en la página ({errs[:1]})')
finally:
    db(f"delete from agora_settings where tenant_id={T} and setting_key='contratos.plantilla'")
    if pl_antes:db(f"insert into agora_settings(tenant_id,setting_key,data) values({T},'contratos.plantilla','{pl_antes}')")
    db('delete from agora_rate_limits')
print(n,'comprobaciones')
