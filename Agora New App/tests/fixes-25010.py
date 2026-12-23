#!/usr/bin/env python3
# © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt.
"""Agora New App 2.50.10 · Formularios nuevos de Venta ganada, Venta perdida y Recordatorio.
Comprueba que siguen TODOS los datos y opciones de antes, el recibo del plan de cobros (pocos, muchos y sin fin), el motivo
rápido, los atajos con su día y hora, y que nada se desborda ni saca barra de desplazamiento en el escritorio. No guarda nada.
Uso: python3 tests/fixes-25010.py"""
import os
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'widgets-ui.py'),encoding='utf-8').read().split('adm=limpiar_datos()')[0])
OUT=os.environ.get('SCREENSHOT_DIR')
with sync_playwright() as pw:
    br=pw.chromium.launch(executable_path='/opt/pw-browsers/chromium',args=['--no-sandbox']);errs=[]
    for w,h in ((390,844),(1280,800)):
        pg=entrar(br,'admin.asocim@agora.test',w,h);pg.on('pageerror',lambda e:errs.append(str(e)))
        pg.goto(B+'/bandeja');pg.wait_for_selector('#ag-entrada',state='detached',timeout=25000)
        pg.locator('[data-live-id="c3"]').first.click();mas=lambda:pg.locator('#live-mas').click()
        def cabe(t,scroll=True):
            r=pg.evaluate("""()=>{const v=document.querySelector('#layer .vf, #action-dialog[open] .vf'),c=v.querySelector('.vf-cu');return {ancho:document.documentElement.scrollWidth<=innerWidth&&v.scrollWidth<=v.clientWidth+1,alto:!c||c.scrollHeight<=c.clientHeight+1}}""")
            ok(r['ancho'] and (r['alto'] or not scroll or w<760),f'{w}px: {t} cabe sin desborde ni barra {r}')
        # Recordatorio
        mas();pg.locator('#live-recordar').click();pg.wait_for_selector('#rec-form')
        a=pg.locator('[data-rec-atajo]');ok(a.count()==4 and all(', ' in x for x in a.locator('small').all_inner_texts()),f'{w}px: recordatorio, cuatro atajos con día y hora')
        a.nth(2).click();dia,hora=a.nth(2).get_attribute('data-rec-atajo').split('|')
        ok(pg.input_value('#rec-form [name=dia]')==dia and pg.input_value('#rec-form [name=hora]')==hora and a.nth(2).get_attribute('aria-pressed')=='true',f'{w}px: el atajo llena la fecha y queda marcado')
        pg.fill('#rec-form [name=hora]','17:35');ok(pg.locator('[data-rec-atajo][aria-pressed=true]').count()==0,f'{w}px: si se cambia la hora a mano, ningún atajo queda marcado')
        cabe('Recordatorio');pg.keyboard.press('Escape');pg.wait_for_timeout(300)
        # Venta perdida: el motivo rápido no pisa lo escrito
        mas();pg.locator('#live-lost').click();pg.wait_for_selector('.lost-form');mot=pg.locator('.lost-form [name=motivo]')
        ch=lambda t:pg.locator(f'[data-motivo="{t}"]').click()
        mot.fill('Vuelve en marzo');ch('Sin presupuesto');ok(mot.input_value()=='Sin presupuesto. Vuelve en marzo',f'{w}px: el motivo rápido conserva lo escrito')
        ch('No respondió');ok(mot.input_value()=='No respondió. Vuelve en marzo',f'{w}px: se cambia por otro');ch('No respondió');ok(mot.input_value()=='Vuelve en marzo',f'{w}px: y se quita')
        cabe('Venta perdida');pg.keyboard.press('Escape');pg.wait_for_timeout(400)
        # Venta ganada, paso 1
        mas();pg.locator('#live-won').click();pg.wait_for_selector('.vgw-form');pg.check('.vgw-form [name=op][value=new]')
        ok(pg.locator('.vgw-form [name=nombre]').is_visible(),f'{w}px: «Nueva venta» pide el nombre');cabe('Oportunidad');pg.keyboard.press('Escape');pg.wait_for_timeout(500)
        # La venta completa
        pg.evaluate("window.agoraVentaGanada('o3',{desdeGanar:true})");pg.wait_for_selector('.vg-form')
        hay=set(pg.evaluate("[...document.querySelector('.vg-form').elements].map(e=>e.name).filter(Boolean)"))
        faltan={'nombre','actualizarNombreContacto','documento','telefono','correo','direccion','empresa','productoId','producto','cobro','monto','moneda','frecuencia','cuotas','cantidad','fechaInicio','diaCobro','vendedorId','fecha','notas','observacionesConvenio'}-hay
        ok(not faltan,f'{w}px: siguen todos los datos de la venta {faltan or ""}')
        cabe('Cliente');sig=lambda:(pg.locator('.vg-form [data-siguiente]').click(),pg.wait_for_timeout(300));sig()
        cob=lambda v:pg.check(f'.vg-form [name=cobro][value={v}]',force=True);eq=lambda:pg.locator('[data-eq]').inner_text().replace('\xa0',' ')
        cob('unico');pg.fill('[name=monto]','450');pg.fill('[name=cuotas]','3');pg.fill('[name=fechaInicio]','2026-12-23');pg.fill('[name=diaCobro]','')
        t=' '.join(eq().split());ok('23 dic 2026 US$ 150,00 23 ene 2027 US$ 150,00 23 feb 2027 US$ 150,00 Total US$ 450,00' in t,f'{w}px: recibo de 3 cuotas «{t}»');cabe('Producto y cobro')
        if OUT:pg.screenshot(path=f'{OUT}/cobro-{w}.png')
        pg.fill('[name=cuotas]','1');ok(not pg.locator('[name=frecuencia]').is_visible() and pg.locator('[data-eq] p').count()==2,f'{w}px: de contado, un cobro y sin frecuencia')
        cob('recurrente');pg.fill('[name=monto]','35');pg.fill('[name=cuotas]','12');t=eq();ok('Y 9 cobros más' in t and '420,00' in t,f'{w}px: 12 cobros, los primeros 3 y el total');cabe('12 cobros')
        pg.fill('[name=cuotas]','');t=eq();ok('sin fecha de fin' in t and 'Total' not in t,f'{w}px: sin número de cobros, sin total')
        cob('venta');ok(pg.locator('[name=cantidad]').is_visible() and not pg.locator('[name=cuotas]').is_visible(),f'{w}px: venta única pide cantidad')
        pg.fill('[name=monto]','0');ok('Escribe el monto' in eq(),f'{w}px: sin monto, lo dice');sig();ok(pg.locator('[data-paso="1"]').is_visible() and pg.locator('[data-err=monto]').inner_text()!='',f'{w}px: sin monto no avanza')
        cob('unico');pg.fill('[name=monto]','450');pg.fill('[name=cuotas]','3');sig();cabe('Detalles');sig()
        r=pg.locator('[data-resumen]').inner_text();ok(all(x in r for x in ('450,00','Plan de cobros','Al registrar se crea','Una venta en Ventas registradas','La oportunidad','Tareas de seguimiento','vende')),f'{w}px: el resumen dice todo lo que se crea');cabe('Resumen')
        ok(pg.locator('[data-guardar]').is_visible() and not pg.locator('[data-siguiente]').is_visible(),f'{w}px: termina en «Registrar venta»')
        if w>760:
            pg.locator('.vf-pa[data-ir="0"]').click();ok(pg.locator('[data-paso="0"]').is_visible() and '3 cuotas' in pg.locator('[data-vg-riel]').inner_text(),f'{w}px: se vuelve a un paso desde la izquierda y se ve lo ya llenado')
        pg.keyboard.press('Escape');pg.wait_for_timeout(400);pg.context.close()
    ok(not errs,f'sin errores en la página {errs[:1]}')
print('OK 2.50.10')
