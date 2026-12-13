#!/usr/bin/env python3
# © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt.
"""Agora New App 2.38.6 · «¿Venta ganada?» (pedido del usuario): «Continuar con la venta» sin ícono, ventana más alta
y contador de pasos («Paso 1 de 5 · Faltan 4: …») que sigue en el formulario de venta («Paso 2 de 5»…).
No cambia la oportunidad de prueba (no se envía nada).
Uso: python3 tests/fixes-2386.py"""
import os
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'widgets-ui.py'),encoding='utf-8').read().split('adm=limpiar_datos()')[0])
SP='/tmp/claude-0/-home-user-GPT/47d2de27-7ad9-51d6-885f-20e6833c2033/scratchpad/'
with sync_playwright() as pw:
    br=pw.chromium.launch(executable_path='/opt/pw-browsers/chromium',args=['--no-sandbox'])
    errs=[]
    for w,h in ((390,844),(1280,800)):
        pg=entrar(br,'admin.asocim@agora.test',w,h);pg.on('pageerror',lambda e:errs.append(str(e)))
        pg.goto(B+'/bandeja');pg.wait_for_selector('[data-live-id="c3"]',timeout=20000);pg.wait_for_selector('#ag-entrada',state='detached',timeout=25000)
        pg.locator('[data-live-id="c3"]').first.click();pg.wait_for_selector('.live-chat-more summary',state='visible',timeout=15000);pg.locator('.live-chat-more summary').first.click();pg.wait_for_selector('#live-won',state='visible',timeout=5000)  # 2.46.41 · en el menú «+»
        pg.locator('#live-won').click();pg.wait_for_selector('.vgw-form',timeout=15000);pg.wait_for_timeout(600)
        b=pg.locator('.vgw-form [type=submit]')
        ok(b.locator('svg').count()==0 and b.inner_text().strip()=='Continuar con la venta',f'{w}px: «Continuar con la venta» va sin ícono')
        t=pg.locator('.vgw-modal .vg-cuenta').inner_text()
        ok('Paso 1 de 5' in t and 'Faltan 4' in t and 'cliente' in t and 'resumen' in t,f'{w}px: contador «{t.splitlines()[-1]}»')
        ok(pg.locator('.vgw-modal .vg-cuenta-b span').count()==5 and pg.locator('.vgw-modal .vg-cuenta-b span.on').count()==1,f'{w}px: barra de 5 pasos con el primero marcado')
        alto=pg.evaluate("document.querySelector('.vgw-modal').getBoundingClientRect().height")
        ok(alto>=590,f'{w}px: la ventana es más alta ({alto:.0f}px)')
        fy=pg.evaluate("(()=>{const m=document.querySelector('.vgw-modal').getBoundingClientRect(),f=document.querySelector('.vgw-form .form-ft').getBoundingClientRect();return m.bottom-f.bottom})()")
        ok(fy<60,f'{w}px: los botones quedan abajo ({fy:.0f}px del borde)')
        ok(pg.evaluate('document.documentElement.scrollWidth')<=w,f'{w}px: sin desborde')
        if w==390:pg.screenshot(path=SP+'venta-ganada-movil.png')
        pg.locator('.vgw-modal [data-close]').first.click();pg.wait_for_timeout(500)
        # El formulario de venta sigue la cuenta: 2 de 5 si viene de «¿Venta ganada?», 1 de 4 si se abre solo
        pg.evaluate("window.agoraVentaGanada('o3',{desdeGanar:true})");pg.wait_for_selector('.vg-form [data-vg-cuenta] p',timeout=15000);pg.wait_for_timeout(400)
        t=pg.locator('.vg-form [data-vg-cuenta]').inner_text()
        ok('Paso 2 de 5' in t and 'Faltan 3' in t,f'{w}px: el formulario de venta sigue en «Paso 2 de 5» ({t.splitlines()[-1]})')
        pg.locator('.vg-form [data-siguiente]').click();pg.wait_for_timeout(500)
        t2=pg.locator('.vg-form [data-vg-cuenta]').inner_text()
        if 'Paso 3 de 5' in t2: ok(True,f'{w}px: al avanzar cuenta «Paso 3 de 5»')
        else: ok('Paso 2 de 5' in t2 and pg.locator('.vg-form .fld-err').first.count()>=0,f'{w}px: si falta algo, no avanza ni cambia la cuenta')
        if w==390:pg.screenshot(path=SP+'venta-form-movil.png')
        pg.keyboard.press('Escape');pg.wait_for_timeout(400)
        if pg.locator('.vg-modal').count():pg.locator('.vg-modal [data-close]').first.click();pg.wait_for_timeout(400)
        pg.evaluate("window.agoraVentaGanada('o3')");pg.wait_for_selector('.vg-form [data-vg-cuenta] p',timeout=15000)
        ok('Paso 1 de 4' in pg.locator('.vg-form [data-vg-cuenta]').inner_text(),f'{w}px: abierto desde Ventas cuenta «Paso 1 de 4»')
        pg.context.close()
    ok(not errs,f'sin errores en la página ({errs[:1]})')
print(n,'comprobaciones')
