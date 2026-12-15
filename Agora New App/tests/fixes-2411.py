#!/usr/bin/env python3
# © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt.
"""Agora New App 2.41.1 · Pedidos del usuario:
  - «Fijar menú lateral» va en el menú de Usuario (interruptor), no al pie del menú de módulos.
  - En Personalizar solo los dueños encienden o apagan módulos; Administración solo cambia los nombres (el servidor lo exige).
  - Tutorial de Personalizar.
Deja la personalización como estaba. Requiere la API local en :8090. Uso: python3 tests/fixes-2411.py"""
import os,copy,subprocess
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'widgets-ui.py'),encoding='utf-8').read().split('def abrir_ed')[0])
A='admin.asocim@agora.test'
def db(q):return subprocess.run(['mysql','--socket=/tmp/mdb/run/mysql.sock','agora_erp','-N','-e',q],capture_output=True,text=True).stdout.strip()
T=int(db(f"select local_tenant_id from agora_users where email='{A}'"))
limpiar();a=C(A);st,orig=a.call('workspace/personalizar');base=orig.get('config') or {}
def conf(ocultos=None,nombres=None):
    c=copy.deepcopy(base) if base else {'tablero':{'visible':True,'titulo':'','tarjetas':[]},'arp':{'orden':[],'ocultas':[],'secciones':[]},'crm':{'oportunidad':'','contacto':''},'modulos':{}}
    c.setdefault('modulos',{});c['modulos']['ocultos']=ocultos if ocultos is not None else list(base.get('modulos',{}).get('ocultos',[]) if base else [])
    c['modulos']['nombres']=nombres or {};c['modulos']['grupos']={}
    for k in ('actualizado','por'):c.pop(k,None)
    return c
antes=list((base.get('modulos') or {}).get('ocultos',[])) if base else []
try:
    # ---- Servidor: Administración no apaga módulos, pero sí cambia nombres
    st,r=a.call('workspace/personalizar','PUT',{'config':conf(antes+['tareas'],{'ventas':'Matrículas'})})
    ok(st==200 and 'tareas' not in r['config']['modulos']['ocultos'] and r['config']['modulos']['nombres'].get('ventas')=='Matrículas',f'Administración: el nombre se guarda y el módulo NO se apaga ({st} {r.get("config",{}).get("modulos")})')
    # ---- El dueño sí
    limpiar();d=C('duena@example.test','Clave-Local-2026!');d.ws=T
    st,r=d.call('workspace/personalizar','PUT',{'config':conf(antes+['tareas'],{'ventas':'Matrículas'})})
    ok(st==200 and 'tareas' in r['config']['modulos']['ocultos'],f'el dueño apaga módulos ({st} {r.get("config",{}).get("modulos")})')
    # Administración guarda otra vez: lo que apagó el dueño se queda apagado aunque mande otra lista
    limpiar();a=C(A);st,r=a.call('workspace/personalizar','PUT',{'config':conf([], {'ventas':'Matrículas'})})
    ok(st==200 and 'tareas' in r['config']['modulos']['ocultos'],'Administración no puede volver a encender lo que apagó el dueño')

    with sync_playwright() as p:
        br=p.chromium.launch(executable_path='/opt/pw-browsers/chromium',args=['--no-sandbox'])
        pg=entrar(br,A,1280,800);pg.wait_for_selector('#ag-entrada',state='detached',timeout=25000)
        pg.evaluate("()=>{try{sessionStorage.setItem('agora.push.preguntado','1');localStorage.removeItem('agora_menuModo')}catch{}}")
        # ---- Personalizar sin interruptores para Administración
        pg.goto(B+'/personalizar');pg.wait_for_timeout(3000)
        if pg.locator('#layer .scrim').count():pg.keyboard.press('Escape')
        pg.click('.pz-tabs [data-pz-tab="modulos"]');pg.wait_for_selector('.pz-mods')
        ok(pg.locator('[data-mod-on]').count()==0,'Administración no ve los interruptores de los módulos')
        ok(pg.locator('[data-pz-nombre="nombres|ventas"]').input_value()=='Matrículas','pero sí cambia los nombres')
        ok(pg.locator('.pz-mod:has([data-pz-nombre="nombres|tareas"]) .pz-apagado').count()==1,'lo apagado por el dueño se ve como «Apagado»')
        ok('pídeselo a la agencia' in pg.locator('[data-pz-dueno="0"]').inner_text(),'el texto explica a quién pedirlo')
        # ---- Tutorial de Personalizar
        ok(pg.evaluate("window.AgoraTutorial?.hay('personalizar')"),'Personalizar tiene tutorial')
        pg.click('.pz-tabs [data-pz-tab="indicadores"]');pg.wait_for_timeout(600)
        pg.evaluate("window.AgoraTutorial.iniciar('personalizar','prueba-2411')");pg.wait_for_selector('#ag-tour .tour-card')
        titulos=[]
        for _ in range(20):
            if not pg.locator('#ag-tour').count():break
            titulos.append(pg.locator('#ag-tour h3').inner_text());pg.locator('#ag-tour .tour-sig').click();pg.wait_for_timeout(900)
        # 2.48.2 · «Fijar menú lateral» pasó a la página Tú: su paso sale en ese tutorial; este termina en «Tu cuenta»
        ok(titulos[0]=='Personalizar' and 'El nombre de cada grupo' in titulos and 'El nombre de cada módulo' in titulos and 'Módulos apagados' in titulos and titulos[-1]=='Tu cuenta',f'el tutorial abre Módulos y recorre nombres, apagados y el menú lateral {titulos}')
        ok('Encender y apagar (solo los dueños)' not in titulos,'a Administración no le muestra el paso de los interruptores')
        if pg.locator('#layer .scrim, .pop').count():pg.keyboard.press('Escape')
        # ---- «Fijar menú lateral» en el menú de Usuario
        pg.goto(B+'/centro');pg.wait_for_timeout(2500)
        pg.click('#b-start');pg.wait_for_selector('#mi-panel');ok(pg.locator('#mi-panel').inner_text().count('menú lateral')==0,'el menú Inicio no lleva «Fijar menú lateral»')
        pg.keyboard.press('Escape');pg.wait_for_timeout(300)
        pg.click('#b-acct');pg.wait_for_selector('.ap-fijar')
        ok(pg.locator('.ap-fijar').inner_text().startswith('Fijar menú lateral') and pg.locator('#layer [data-seg="menu"], .pop [data-v="side"]').count()==0,'en el menú de Usuario: interruptor «Fijar menú lateral» (sin el viejo Desplegable/Lateral)')
        pg.click('.ap-fijar .pz-sw');pg.wait_for_timeout(600)
        ok(pg.evaluate("document.documentElement.classList.contains('nav-side')"),'encenderlo fija el menú lateral')
        pg.click('.ap-fijar .pz-sw');pg.wait_for_timeout(600)
        ok(not pg.evaluate("document.documentElement.classList.contains('nav-side')"),'apagarlo vuelve al desplegable')
        ok(not pg.errs,f'sin errores {pg.errs[:2]}')
        pg.context.close()
        # teléfono: el menú de Usuario cabe
        pg=entrar(br,A,390,844);pg.wait_for_selector('#ag-entrada',state='detached',timeout=25000)
        pg.evaluate("()=>{try{sessionStorage.setItem('agora.push.preguntado','1');localStorage.setItem('agora.instalar.no','1')}catch{}}")
        pg.goto(B+'/centro');pg.wait_for_timeout(2500)
        if pg.locator('#layer .scrim').count():pg.keyboard.press('Escape');pg.wait_for_timeout(300)
        pg.locator('[data-nav-profile]').first.click();pg.wait_for_selector('.pf-you .cu')
        pg.wait_for_selector('.ap-fijar');b=pg.locator('.ap-fijar').bounding_box()
        ok(b['x']>=0 and b['x']+b['width']<=390 and pg.evaluate("document.documentElement.scrollWidth<=innerWidth+1"),f'teléfono: el interruptor cabe ({b})')
        pg.context.close();br.close()
finally:
    limpiar();d=C('duena@example.test','Clave-Local-2026!');d.ws=T;st,_=d.call('workspace/personalizar','PUT',{'config':conf(antes,{})})
    print('personalización restaurada' if st==200 else f'OJO: no se pudo restaurar ({st})')
print(f'OK · {n} comprobaciones')
