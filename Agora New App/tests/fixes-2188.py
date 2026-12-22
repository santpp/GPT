#!/usr/bin/env python3
# © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt.
"""Agora New App 2.18.8 · Pantalla de entrada. Desde 2.50.2 es la del colega (bienvenida.js): fondo blanco al abrir o recargar,
y al iniciar sesión el video con sonido (horizontal en el ordenador, vertical en el teléfono) y «Hola, <nombre>».
En pruebas no hay video ni saludo salvo localStorage agora.intro.forzar = 1. Se va cuando la pantalla terminó de cargar.
Requiere la API local en :8090 y la cuenta simulada. Uso: python3 tests/fixes-2188.py"""
import os,time
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'widgets-ui.py'),encoding='utf-8').read().split('adm=limpiar_datos()')[0])
FORZAR="localStorage.setItem('agora.intro.forzar','1');localStorage.setItem('agora.intro.video','1');for(const k of ['push','bio','instalar'])sessionStorage.setItem('agora.'+k+'.preguntado','1')"
def estado(pg):
    return pg.evaluate("(()=>{const e=document.getElementById('ag-entrada');if(!e)return null;const v=e.querySelector('video.agb-video');const h=e.querySelector('.agb-hola');return {pos:getComputedStyle(e).position,agb:e.classList.contains('agb'),video:v?v.getAttribute('src'):'',hola:h&&!h.hidden?h.textContent:''}})()")
with sync_playwright() as pw:
    br=pw.chromium.launch(executable_path='/opt/pw-browsers/chromium',args=['--no-sandbox','--autoplay-policy=no-user-gesture-required'])
    try:
        limpiar();pg=br.new_context(viewport={'width':1280,'height':800},service_workers='block').new_page();pg.errs=[];pg.on('pageerror',lambda e:pg.errs.append(str(e)))
        t0=time.time();pg.goto(B+'/entrar',wait_until='domcontentloaded')
        r=estado(pg)
        ok(r and r['agb'] and r['pos']=='fixed' and not r['video'],f'2.50.2: al abrir aparece la entrada del colega (fondo blanco, sin video) {r}')
        pg.wait_for_selector('#ag-entrada',state='detached',timeout=9000);d=time.time()-t0
        ok(d<=4,f'en la pantalla para entrar se va sola en cuanto está lista ({d:.1f} s)')
        pg.locator('#lg-mail').fill('admin.asocim@agora.test');pg.locator('#lg-pw').fill(P);pg.keyboard.press('Enter');pg.wait_for_timeout(250)
        ok(pg.locator('#ag-entrada').count()==1,'al iniciar sesión vuelve a aparecer mientras carga la app')
        r=estado(pg);ok(r is None or not r['video'],f'en pruebas (sin forzar) no hay video {r}')
        pg.wait_for_selector('#ag-entrada',state='detached',timeout=12000)
        ok(pg.locator('main#app [data-placeholder]').count()==0 and pg.locator('main#app').inner_text().strip()!='','se va cuando la app ya cargó (sin esqueletos de carga)')
        pg.reload(wait_until='domcontentloaded')
        ok(pg.locator('#ag-entrada').count()==1,'al recargar también aparece')
        pg.wait_for_selector('#ag-entrada',state='detached',timeout=12000)
        pg.goto(B+'/centro');pg.wait_for_selector('#ag-entrada',state='detached',timeout=9000);pg.wait_for_timeout(3000)
        ok(pg.locator('section.wg [data-wg-abrir], .wg-cel, [data-wg-dashbtn]').count()==0 and 'Widgets del equipo' not in pg.inner_text('main#app'),'Inicio no tiene widgets ni botón para crearlos (van en cada módulo)')
        ok(not pg.errs,f'sin errores de la página {pg.errs}')
        pg.close()
        # Video y saludo, forzados: horizontal en el ordenador, vertical en el teléfono; al recargar, nunca video.
        for w,h,o in ((1280,800,'horizontal'),(390,844,'vertical')):
            limpiar();cx=br.new_context(viewport={'width':w,'height':h},service_workers='block');cx.add_init_script(FORZAR);pg=cx.new_page()
            pg.goto(B+'/entrar');pg.locator('#lg-mail').wait_for();pg.wait_for_selector('#ag-entrada',state='detached',timeout=9000)
            pg.locator('#lg-mail').fill('admin.asocim@agora.test');pg.locator('#lg-pw').fill(P);pg.click('.lg-go');pg.wait_for_selector('#ag-entrada',state='attached',timeout=9000)
            vio=hola='';t0=time.time()
            while time.time()-t0<20:
                r=estado(pg)
                if r is None: break
                if r['video']: vio=r['video']
                if r['hola']: hola=r['hola']
                pg.wait_for_timeout(250)
            ok(('agora-'+o+'.mp4') in vio,f'{w}px: al iniciar sesión corre el video {o} ({vio})')
            ok(hola.startswith('Hola, '),f'{w}px: después del video saluda por el nombre ({hola!r})')
            ok(pg.locator('#ag-entrada').count()==0,f'{w}px: luego se va')
            pg.reload(wait_until='domcontentloaded');pg.wait_for_timeout(300);r=estado(pg)
            ok(r is None or not r['video'],f'{w}px: al recargar no sale el video {r}')
            pg.wait_for_selector('#ag-entrada',state='detached',timeout=12000)
            if w==390:
                pg.goto(B+'/tablero');pg.wait_for_selector('#ag-entrada',state='detached',timeout=9000);pg.wait_for_timeout(3000);pg.click('#period-btn');pg.wait_for_timeout(400)
                r=pg.evaluate("(()=>{const m=document.getElementById('period-menu').getBoundingClientRect();return [Math.round(m.left),Math.round(m.right)]})()")
                ok(r[0]>=0 and r[1]<=390,f'2.18.10: en el teléfono el selector de «Otro periodo» cabe en la pantalla {r}')
            cx.close()
        limpiar();pg=br.new_context(viewport={'width':1280,'height':800},service_workers='block').new_page()
        pg.goto(B+'/entrar');pg.wait_for_selector('#ag-entrada',state='detached',timeout=9000)
        pg.locator('#lg-mail').fill('duena@example.test');pg.locator('#lg-pw').fill('Clave-Local-2026!');pg.keyboard.press('Enter')
        pg.wait_for_selector('#ag-entrada',state='detached',timeout=12000);pg.wait_for_timeout(1500);pg.goto(B+'/agencia');pg.wait_for_timeout(4000)
        pg.evaluate("document.querySelector('[data-agency-open]:not([disabled])').click()");pg.wait_for_timeout(200)
        ok(pg.locator('#ag-entrada').count()==1,'2.18.10: un dueño que abre una subcuenta ve la entrada mientras cargan los números')
        pg.wait_for_selector('#ag-entrada',state='detached',timeout=12000)
        ok(pg.locator('main#app [data-placeholder]').count()==0,'y se va cuando la subcuenta ya cargó')
        pg.close()
        limpiar();cx=br.new_context(viewport={'width':390,'height':844},reduced_motion='reduce',service_workers='block');cx.add_init_script(FORZAR);pg=cx.new_page()
        pg.goto(B+'/entrar');pg.locator('#lg-mail').wait_for();pg.wait_for_selector('#ag-entrada',state='detached',timeout=9000)
        pg.locator('#lg-mail').fill('admin.asocim@agora.test');pg.locator('#lg-pw').fill(P);pg.click('.lg-go');pg.wait_for_selector('#ag-entrada',state='attached',timeout=9000);vio=''
        for _ in range(30):
            r=estado(pg)
            if r is None: break
            vio=vio or r['video'];pg.wait_for_timeout(250)
        ok(not vio,'con «reducir movimiento» no hay video')
        pg.wait_for_selector('#ag-entrada',state='detached',timeout=12000)
        ok(pg.evaluate('document.documentElement.scrollWidth')<=390,'teléfono 390 sin desborde')
    finally:
        br.close()
print(n,'comprobaciones')
