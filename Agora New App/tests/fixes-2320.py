#!/usr/bin/env python3
# © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt.
"""Agora New App 2.32.0 · El ERP en el teléfono (reemplaza a Ágora Mobile, pedido del usuario).
 - Barra de abajo como Mobile: Inicio · Bandeja · Contactos · Oportunidades · Más (solo lo que la persona puede ver), con no leídas.
 - Zonas de toque cómodas (Editar, selector de mes, casillas, ⋮, enlaces) y el botón «Ficha» dentro de la pantalla en Con convenio.
 - La entrada se va también en «Acceso restringido» (antes se quedaba 20 s con el logo).
 - Instalar Ágora desde el navegador (sin tienda): metadatos, opción en el menú de la cuenta y aviso discreto una vez.
Requiere la API local en :8090 y ASOCIM conectada. Uso: python3 tests/fixes-2320.py"""
import os,time,re as _re,urllib.request
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'widgets-ui.py'),encoding='utf-8').read().split('adm=limpiar_datos()')[0])
SHOT=os.environ.get('SHOT','/tmp')
html=urllib.request.urlopen(B+'/').read().decode()
ok('apple-mobile-web-app-capable' in html and 'mobile-web-app-capable' in html and 'manifest.webmanifest' in html,'se puede instalar desde el navegador (iPhone y Android)')
def listo(pg,r):pg.goto(B+r);pg.wait_for_selector('#ag-entrada',state='detached',timeout=25000);pg.wait_for_timeout(1800)
with sync_playwright() as pw:
    br=pw.chromium.launch(executable_path='/opt/pw-browsers/chromium',args=['--no-sandbox'])
    try:
        pg=entrar(br,'ejecutivo1.asocim@agora.test',390,844);t0=time.time()
        pg.goto(B+'/costos');pg.wait_for_selector('#ag-entrada',state='detached',timeout=8000)
        ok(time.time()-t0<8 and 'Acceso restringido' in pg.inner_text('main#app') and 'Tu rol' not in pg.inner_text('main#app'),'«Acceso restringido» se ve enseguida (la entrada ya no se queda 20 s)')
        listo(pg,'/bandeja');pg.wait_for_selector('[data-live-id]',timeout=20000);pg.wait_for_timeout(1500)
        tabs=pg.locator('#tabbar > *').all_inner_texts();tabs=[_re.sub(r'\d+','',x).strip() for x in tabs]
        ok(tabs==['Inicio','Bandeja','Contactos','Oportunidades','Menú'],f'la barra de abajo es como la de Mobile, con «Menú» (2.45.0) ({tabs})')
        ok(pg.locator('#tabbar .tab-n').count()==1,'la Bandeja muestra sus no leídas')
        pg.locator('#tabbar a',has_text='Contactos').click();pg.wait_for_timeout(2500)
        ok('/contactos' in pg.url and pg.locator('#tabbar a[aria-current="page"]',has_text='Contactos').count()==1,'Contactos se abre a un toque y queda marcado')
        pg.locator('#tabbar [data-open-modules]').click();pg.wait_for_timeout(800)
        ok(pg.locator('.pop, #layer .modal, .mmenu, [role=dialog]').count()>0,'«Menú» abre todos los módulos')
        pg.keyboard.press('Escape');pg.close()
        pg=entrar(br,'admin.asocim@agora.test',390,844)
        for r in ('/comercial','/ventas','/cobros','/con-convenio','/datos-fiscales','/bandeja','/oportunidades'):
            listo(pg,r)
            m=pg.evaluate("""(()=>{const vis=e=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0};
              const chico=[...document.querySelectorAll('main#app .cel-ed, main#app .per-b, #tb .per-b, main#app .te-thm, main#app .lnk, main#app .lnk-btn')].filter(vis).filter(e=>e.getBoundingClientRect().height<30).length;
              const cas=[...document.querySelectorAll('main#app input[type=checkbox]')].filter(vis).filter(e=>e.getBoundingClientRect().width<19).length;
              const fuera=[...document.querySelectorAll('main#app button, main#app a')].filter(vis).filter(e=>{const r=e.getBoundingClientRect();return r.left<-2||r.right>innerWidth+2}).filter(e=>!e.closest('.tw:not(:has(> table.t-fichas)), [class*=scroll], .per, .kanban, .board')).length;
              return {chico,cas,fuera,ancho:document.documentElement.scrollWidth}})()""")
            ok(m['chico']==0 and m['cas']==0 and m['fuera']==0 and m['ancho']<=390,f'{r}: zonas de toque cómodas, casillas grandes, nada fuera de la pantalla ({m})')
        listo(pg,'/con-convenio');pg.screenshot(path=SHOT+'/movil-conconvenio.png')
        # instalar
        pg.evaluate("localStorage.removeItem('agora.instalar.no')")
        listo(pg,'/centro');pg.locator('[data-nav-account]').first.click() if pg.locator('#tabbar [data-nav-account]').count() else pg.locator('#tb [data-acct], #tb .acct, #b-acct, #tb button[aria-label*=uenta]').first.click()
        pg.wait_for_timeout(600)
        ok(pg.locator('[data-instalar]').count()==1,'el menú de la cuenta ofrece «Instalar Ágora en este equipo»')
        pg.click('[data-instalar]');pg.wait_for_selector('.inst-pasos',timeout=5000)
        ok('Instalar app' in pg.inner_text('.inst-pasos') or 'Añadir a pantalla de inicio' in pg.inner_text('.inst-pasos'),'sin el aviso del sistema, explica los pasos del navegador')
        pg.keyboard.press('Escape');pg.wait_for_timeout(300)
        pg.evaluate("(()=>{const e=new Event('beforeinstallprompt');e.prompt=()=>{window.__pedido=1};e.userChoice=Promise.resolve({outcome:'accepted'});dispatchEvent(e)})()");pg.wait_for_selector('#inst-bar',timeout=6000)
        if True:pg.screenshot(path=SHOT+'/movil-instalar.png')
        ok(pg.evaluate('document.documentElement.scrollWidth')<=390,'el aviso de instalar no desborda')
        pg.click('#inst-bar [data-inst-si]');pg.wait_for_timeout(500)
        ok(pg.evaluate('window.__pedido===1') and pg.locator('#inst-bar').count()==0,'«Instalar» abre el aviso del sistema')
        pg.evaluate("(()=>{const e=new Event('beforeinstallprompt');e.prompt=()=>{};e.userChoice=Promise.resolve({outcome:'dismissed'});dispatchEvent(e)})()");pg.wait_for_selector('#inst-bar',timeout=6000)
        pg.click('#inst-bar [data-inst-no]');pg.wait_for_timeout(300)
        ok(pg.evaluate("localStorage.getItem('agora.instalar.no')")=='1','«Ahora no» no lo vuelve a mostrar')
        ok(not pg.errs,f'sin errores {pg.errs[:2]}');pg.close()
        pg=entrar(br,'admin.asocim@agora.test',1280,800);listo(pg,'/centro')
        ok(not pg.locator('#tabbar').is_visible() and pg.locator('#inst-bar').count()==0,'en el ordenador no cambia nada (sin barra de abajo ni aviso)');pg.close()
    finally:br.close()
print(n,'comprobaciones')
