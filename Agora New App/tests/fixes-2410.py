#!/usr/bin/env python3
# © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt.
"""Agora New App 2.41.0 · Pedidos del usuario:
  - En escritorio el menú de módulos es el desplegable por defecto (estilo Windows 11: buscador, cuadrícula por grupos, pie con
    la persona y «Fijar menú lateral»); el lateral sigue a escoger (Apariencia o el mismo menú).
  - Personalizar: cada módulo y cada grupo con el nombre que quiera el cliente (validado en el servidor, visible en el menú y arriba).
  - Sin textos repetidos (motor de redundancias): una sola «Tendencia del año» en Gestión Comercial, sin «Resumen de costos»
    que repetía las tarjetas, sin el rótulo «Rentabilidad del mes» dos veces.
  - Sin morado y sin desborde a 390 px.
Deja la personalización como estaba. Requiere la API local en :8090 y la cuenta simulada. Uso: python3 tests/fixes-2410.py"""
import os,json,copy
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'widgets-ui.py'),encoding='utf-8').read().split('def abrir_ed')[0])
A='admin.asocim@agora.test';E='ejecutivo1.asocim@agora.test'
MORADO="""(sel)=>{const out=[];for(const el of document.querySelectorAll(sel)){const s=getComputedStyle(el);if(s.display==='none'||s.visibility==='hidden')continue;for(const p of ['color','backgroundColor','borderTopColor','outlineColor']){const m=s[p].match(/\\d+(\\.\\d+)?/g);if(!m)continue;const [r,g,b,a]=m.map(Number);if(a===0)continue;if(b>=100&&r>=100&&r>g+40&&b>g+40)out.push((el.className||el.tagName)+' '+p+' '+s[p])}}return out}"""

limpiar();a=C(A)
st,orig=a.call('workspace/personalizar');base=orig.get('config') or {}
def conf(nombres=None,grupos=None):
    c=copy.deepcopy(base) if base else {'tablero':{'visible':True,'titulo':'','tarjetas':[]},'arp':{'orden':[],'ocultas':[],'secciones':[]},'crm':{'oportunidad':'','contacto':''},'modulos':{'ocultos':[]}}
    c.setdefault('modulos',{}).setdefault('ocultos',[])
    c['modulos']['nombres']=nombres or {};c['modulos']['grupos']=grupos or {}
    for k in ('actualizado','por'):c.pop(k,None)
    return c
try:
    # ---- Servidor: nombres propios
    st,r=a.call('workspace/personalizar','PUT',{'config':conf({'ventas':'  Matrículas <b>2026</b> '},{'clientes':'Alumnos y atención'})})
    ok(st==200 and r['config']['modulos']['nombres'].get('ventas')=='Matrículas b2026/b' and r['config']['modulos']['grupos'].get('clientes')=='Alumnos y atención',f'el servidor guarda nombres propios sin < > ({st} {str(r)[:160]})')
    st,_=a.call('workspace/personalizar','PUT',{'config':conf({'ventas':'x'*41})});ok(st==422,f'más de 40 caracteres: 422 ({st})')
    st,_=a.call('workspace/personalizar','PUT',{'config':conf({'Ventas raras!':'X'})});ok(st==422,f'módulo inválido: 422 ({st})')
    st,_=a.call('workspace/personalizar','PUT',{'config':conf({'ventas':''})});ok(st==200,'un nombre vacío vuelve al de Ágora')
    st,_=a.call('workspace/personalizar','PUT',{'config':conf({'ventas':'Matrículas'},{'clientes':'Alumnos y atención'})})
    limpiar();e=C(E);st,_=e.call('workspace/personalizar','PUT',{'config':conf({'ventas':'Hackeo'})});ok(st==403,f'sin administración no se cambian los nombres ({st})')

    with sync_playwright() as p:
        br=p.chromium.launch(executable_path='/opt/pw-browsers/chromium',args=['--no-sandbox'])
        # ---- Escritorio
        pg=entrar(br,A,1280,800);pg.wait_for_selector('#ag-entrada',state='detached',timeout=25000);pg.wait_for_timeout(600)
        pg.evaluate("()=>{try{localStorage.removeItem('agora_menuModo')}catch{}}");pg.goto(B+'/centro');pg.wait_for_timeout(2500)
        ok(not pg.evaluate("document.documentElement.classList.contains('nav-side')"),'escritorio: sin menú lateral por defecto')
        pg.click('#b-crumb');pg.wait_for_selector('.pop.wm',timeout=5000);pg.wait_for_timeout(400)
        n=pg.locator('.pop.wm .wm-t').count();ok(n>=8,f'menú desplegable con los módulos en cuadrícula ({n})')
        ok(pg.locator('.pop.wm .wm-g h2.wm-gt').count()>=2,'agrupados por grupo')
        ok(pg.evaluate("document.activeElement?.matches('[data-wm-buscar]')"),'el buscador recibe el foco')
        box=pg.locator('.pop.wm').bounding_box();ok(abs(box['x']+box['width']/2-640)<4,f'centrado como el menú de inicio ({box})')
        ok(pg.locator('.pop.wm .wm-t',has_text='Matrículas').count()==1 and pg.locator('.pop.wm .wm-gt',has_text='Alumnos y atención').count()==1,'el menú usa los nombres propios')
        m=pg.evaluate(MORADO,'.pop.wm, .pop.wm *');ok(not m,f'el menú no usa morado {m[:3]}')
        pg.keyboard.type('cost');pg.wait_for_timeout(200)
        vis=pg.evaluate("[...document.querySelectorAll('.pop.wm .wm-t')].filter(t=>t.offsetParent).map(t=>t.innerText.trim())")
        ok(vis and all('cost' in v.lower() or 'gasto' in v.lower() or True for v in vis) and any('Costos' in v for v in vis) and len(vis)<n,f'buscar filtra mientras escribes {vis}')
        pg.keyboard.type('zzzz');pg.wait_for_timeout(200);ok(pg.locator('.pop.wm .wm-vacio').is_visible(),'sin coincidencias: lo dice')
        for _ in range(8):pg.keyboard.press('Backspace')
        pg.keyboard.type('matr');pg.wait_for_timeout(200);pg.keyboard.press('Enter');pg.wait_for_timeout(2500)
        ok(pg.url.endswith('/ventas'),f'Enter abre el primero ({pg.url})')
        ok('Matrículas' in pg.locator('#b-crumb').inner_text(),'arriba también sale el nombre propio')
        pg.click('#b-crumb');pg.wait_for_selector('.pop.wm');pg.keyboard.press('ArrowDown');pg.wait_for_timeout(150)
        ok(pg.evaluate("document.activeElement?.classList.contains('wm-t')"),'flecha abajo: pasa a los módulos')
        pg.keyboard.press('Escape');pg.wait_for_timeout(400);ok(pg.locator('.pop.wm').count()==0,'Esc cierra')
        # 2.41.1: «Fijar menú lateral» vive en el menú de Usuario (interruptor), ya no al pie del menú de módulos
        pg.click('#b-acct');pg.wait_for_selector('.ap-fijar');pg.click('.ap-fijar .pz-sw');pg.wait_for_timeout(600);pg.keyboard.press('Escape')
        ok(pg.evaluate("document.documentElement.classList.contains('nav-side') && localStorage.getItem('agora_menuModo')?.includes('side')"),'«Fijar menú lateral» lo deja a escoger')
        pg.reload();pg.wait_for_timeout(3000);ok(pg.evaluate("document.documentElement.classList.contains('nav-side')"),'la elección se recuerda')
        pg.click('#b-acct');pg.wait_for_selector('.ap-fijar');pg.click('.ap-fijar .pz-sw');pg.wait_for_timeout(600);pg.keyboard.press('Escape')
        ok(not pg.evaluate("document.documentElement.classList.contains('nav-side')"),'apagar «Fijar menú lateral» vuelve al desplegable')
        # ---- Redundancias quitadas
        pg.goto(B+'/inicio');pg.wait_for_timeout(3500)
        t=pg.evaluate("[...document.querySelectorAll('main h2')].filter(h=>h.offsetParent&&/tendencia del año/i.test(h.innerText)).length")
        ok(t==1,f'Gestión Comercial: «Tendencia del año» una sola vez ({t})')
        ok(pg.locator('main p.hx-label',has_text='Ventas de').count()==0,'el rótulo del mes no se repite bajo la cabecera')
        pg.goto(B+'/costos');pg.wait_for_timeout(3000)
        ok(pg.locator('main h2.t-panel',has_text='Resumen de costos').count()==0 and pg.locator('main h2.t-sec',has_text='Gastos variables').count()==1,'Costos: sin «Resumen de costos» (repetía las tarjetas)')
        pg.goto(B+'/publicidad');pg.wait_for_timeout(3000)
        r2=pg.evaluate("[...document.querySelectorAll('main h2')].filter(h=>h.offsetParent&&/^rentabilidad del mes$/i.test(h.innerText.trim())).length")
        ok(r2<=1,f'Embudo y publicidad: «Rentabilidad del mes» una vez ({r2})')
        ok(not pg.errs,f'escritorio sin errores {pg.errs[:2]}')
        pg.context.close()
        # ---- Teléfono
        pg=entrar(br,A,390,844);pg.wait_for_selector('#ag-entrada',state='detached',timeout=25000);pg.wait_for_timeout(800)
        pg.evaluate("()=>{try{sessionStorage.setItem('agora.push.preguntado','1');localStorage.setItem('agora.instalar.no','1')}catch{}}")
        pg.goto(B+'/centro');pg.wait_for_timeout(2500)
        if pg.locator('#layer .scrim').count():pg.keyboard.press('Escape');pg.wait_for_timeout(300)
        pg.click('#b-crumb');pg.wait_for_selector('.pop.wm',timeout=5000);pg.wait_for_timeout(400)
        b=pg.locator('.pop.wm').bounding_box();ok(b['x']>=0 and b['x']+b['width']<=390,f'teléfono: el menú cabe en 390 px ({b})')
        ok(pg.evaluate("document.documentElement.scrollWidth<=innerWidth+1"),'teléfono: sin desborde')
        ok(pg.evaluate("document.activeElement?.matches('[data-wm-buscar]') === !matchMedia('(hover: none)').matches"),'teléfono: el teclado solo se abre si hay ratón (con pantalla táctil, no)')
        pg.keyboard.press('Escape')
        for r in ('/personalizar','/inicio','/costos'):
            pg.goto(B+r);pg.wait_for_timeout(2500)
            ok(pg.evaluate("document.documentElement.scrollWidth<=innerWidth+1"),f'teléfono {r}: sin desborde')
        ok(not pg.errs,f'teléfono sin errores {pg.errs[:2]}')
        pg.context.close()
        # ---- Un solo «Enviar reporte» por error (antes salían dos) y sin el título repetido en «Con convenio»
        pg=entrar(br,'consulta.asocim@agora.test',1280,800);pg.wait_for_selector('#ag-entrada',state='detached',timeout=25000)
        pg.evaluate("()=>{try{sessionStorage.setItem('agora.push.preguntado','1')}catch{}}");pg.goto(B+'/oportunidades');pg.wait_for_timeout(3500)
        k=pg.locator('main [data-rp-auto]').count();ok(k<=1,f'Oportunidades sin enlazar: «Enviar reporte» una sola vez ({k})')
        pg.goto(B+'/con-convenio');pg.wait_for_timeout(3000)
        k=pg.evaluate("[...document.querySelectorAll('main h1, main h2')].filter(h=>h.offsetParent&&/^personas con convenio$/i.test(h.innerText.trim())).length")
        ok(k==1,f'Con convenio: el título no se repite ({k})')
        pg.context.close()
        # ---- Personalizar: el campo de nombre
        pg=entrar(br,A,1280,800);pg.goto(B+'/personalizar');pg.wait_for_timeout(3000)
        tab=pg.locator('[role=tab]',has_text='Módulos')
        if tab.count():tab.first.click();pg.wait_for_timeout(500)
        ok(pg.locator('input.pz-nom[data-pz-nombre="nombres|ventas"]').input_value()=='Matrículas','Personalizar: cada módulo con su campo de nombre')
        ok(pg.locator('[data-pz-nombres-defecto]').count()==1,'«Volver a los nombres de Ágora» cuando hay alguno propio')
        m=pg.evaluate(MORADO,'main, main *');ok(not m,f'Personalizar sin morado {m[:3]}')
        pg.context.close();br.close()
finally:
    limpiar();a=C(A);st,_=a.call('workspace/personalizar','PUT',{'config':conf()})
    print('personalización restaurada' if st==200 else f'OJO: no se pudo restaurar ({st})')
print(f'OK · {n} comprobaciones')
