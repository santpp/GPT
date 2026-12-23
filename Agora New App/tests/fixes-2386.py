#!/usr/bin/env python3
# © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt.
"""Agora New App 2.38.6 · «¿Venta ganada?» (pedido del usuario): «Continuar con la venta» sin ícono, ventana más alta
y avance de pasos (2.50.10: «1 de 5 · Oportunidad», «Sigue: cliente») que continúa en el formulario de venta.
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
        pg.locator('[data-live-id="c3"]').first.click();pg.wait_for_selector('#live-mas',state='visible',timeout=15000);pg.locator('#live-mas').click()  # 2.50.9 · en el botón «+»
        pg.locator('#live-won').click();pg.wait_for_selector('.vgw-form',timeout=15000);pg.wait_for_timeout(600)
        b=pg.locator('.vgw-form [type=submit]')
        ok(b.locator('svg').count()==0 and b.inner_text().strip()=='Continuar con la venta',f'{w}px: «Continuar con la venta» va sin ícono')
        # 2.50.10 · teléfono: «1 de 5 · Oportunidad» y «Sigue: cliente»; escritorio: los cinco pasos a la izquierda.
        def va(sel,k,total,nombre,sigue,donde):
            if w<760:
                t=pg.locator(sel+' [data-vg-cuenta]').inner_text()
                ok(f'{k} de {total} · {nombre}' in t and f'Sigue: {sigue}' in t,f'{w}px: {donde} · «{" ".join(t.split())}»')
                ok(pg.locator(sel+' .vg-cuenta-b span').count()==total and pg.locator(sel+' .vg-cuenta-b span.on').count()==k,f'{w}px: {donde} · barra {k} de {total}')
            else:
                ok(pg.locator(sel+' .vf-pa').count()==total and nombre in pg.locator(sel+' .vf-pa.is-on').inner_text(),f'{w}px: {donde} · paso {k} de {total} marcado: {nombre}')
        va('.vgw-modal',1,5,'Oportunidad','cliente','elegir la oportunidad')
        ok(pg.locator('.vgw-form [name=op]:checked').count()==1,f'{w}px: abre con una oportunidad elegida')
        m=pg.evaluate("(()=>{const m=document.querySelector('.vgw-modal').getBoundingClientRect(),f=document.querySelector('.vgw-form .vf-ft').getBoundingClientRect();return [m.height,m.bottom-f.bottom]})()")
        ok(m[0]>=(840 if w<760 else 680) and abs(m[1])<2,f'{w}px: la ventana mide {m[0]:.0f}px y los botones quedan abajo')
        ok(pg.evaluate('document.documentElement.scrollWidth')<=w,f'{w}px: sin desborde')
        pg.locator('.vgw-modal [data-close]:visible').first.click();pg.wait_for_timeout(500)
        pg.evaluate("window.agoraVentaGanada('o3',{desdeGanar:true})");pg.wait_for_selector('.vg-form',timeout=15000);pg.wait_for_timeout(400)
        va('.vg-form',2,5,'Cliente','producto y cobro','la venta sigue la cuenta')
        pg.fill('.vg-form [name=nombre]','');pg.locator('.vg-form [data-siguiente]').click();pg.wait_for_timeout(300)
        va('.vg-form',2,5,'Cliente','producto y cobro','si falta algo, no avanza')
        ok('Escribe el nombre' in pg.inner_text('.vg-form [data-err=nombre]'),f'{w}px: dice qué falta')
        pg.fill('.vg-form [name=nombre]','Pedro Navarro');pg.locator('.vg-form [data-siguiente]').click();pg.wait_for_timeout(400)
        va('.vg-form',3,5,'Producto y cobro','detalles','al avanzar')
        pg.keyboard.press('Escape');pg.wait_for_timeout(500)
        pg.evaluate("window.agoraVentaGanada('o3')");pg.wait_for_selector('.vg-form',timeout=15000);pg.wait_for_timeout(300)
        va('.vg-form',1,4,'Cliente','producto y cobro','abierto desde Ventas')
        pg.keyboard.press('Escape');pg.wait_for_timeout(500)
        pg.context.close()
    ok(not errs,f'sin errores en la página ({errs[:1]})')
print(n,'comprobaciones')
