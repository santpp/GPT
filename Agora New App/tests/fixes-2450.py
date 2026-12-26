#!/usr/bin/env python3
# © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt.
"""Agora New App 2.45.0 · Lo que el usuario adoptó de la versión de su colega:
  - Menú Inicio (botón «Inicio» arriba, como el de Windows 11) en lugar del menú de módulos anterior; «Menú» en el teléfono.
  - Sin Ctrl K ni la tecla M (ni sus textos en los menús).
  - El tema claro u oscuro solo en el menú de Usuario (fuera de la barra de arriba).
  - «Atenea» en lugar de «Athena».
  - Íconos de la barra de arriba del colega (Inicio y Menú).
  - Cifras de 28 px (24 en el teléfono), peso 700, y tarjetas de máximo 3 por fila (4 van 2 + 2; teléfono, 1 columna).
  - Comunicación interna como pestaña con «Próximamente», sin nada más.
Requiere la API local en :8090. Uso: python3 tests/fixes-2450.py"""
import os,re
import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));from menu_cuenta import abrir_cuenta
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'widgets-ui.py'),encoding='utf-8').read().split('def abrir_ed')[0])
A='admin.asocim@agora.test'
EMOJI=re.compile('[\U0001F300-\U0001FAFF☀-➿]')
def entrar2(br,u,pw,w=1280,h=800):
    limpiar();pg=br.new_context(viewport={'width':w,'height':h},service_workers='block').new_page()
    pg.errs=[];pg.on('pageerror',lambda e:pg.errs.append(str(e)))
    pg.goto(B+'/entrar');pg.wait_for_timeout(1200)
    pg.locator('input').first.fill(u);pg.locator('input[type=password]').fill(pw);pg.keyboard.press('Enter');pg.wait_for_timeout(3000)
    return pg
def listo(pg):
    try:pg.wait_for_selector('#ag-entrada',state='detached',timeout=25000)
    except Exception:pass
    pg.evaluate("()=>{try{sessionStorage.setItem('agora.push.preguntado','1');sessionStorage.setItem('agora.bio.preguntado','1');localStorage.setItem('agora.instalar.no','1');localStorage.removeItem('agora_menuModo')}catch{}}")
def ir(pg,r,t=2800):
    pg.goto(B+r);pg.wait_for_timeout(t)
    for _ in range(3):
        if pg.locator('#layer .scrim').count():pg.keyboard.press('Escape');pg.wait_for_timeout(300)
with sync_playwright() as p:
    br=p.chromium.launch(executable_path='/opt/pw-browsers/chromium',args=['--no-sandbox'])
    # ================= Escritorio
    pg=entrar2(br,A,P);listo(pg);ir(pg,'/ventas')
    ok(pg.locator('#b-start').count()==1 and pg.locator('#b-crumb').count()==0,'arriba está el botón «Inicio» y ya no el nombre que abría el menú anterior')
    ok('M3 11l9-7 9 7' in pg.locator('#b-start').inner_html(),'el botón Inicio usa el ícono de casa')
    ok(pg.locator('#tb .crumb-here').count()==1 and pg.locator('#tb .crumb-here').evaluate('e=>e.tagName')=='SPAN','la ubicación es texto plano')
    ok(pg.locator('#tb #b-theme').count()==0,'el botón de tema claro u oscuro salió de la barra de arriba')
    ok(pg.locator('#b-ath').inner_text().strip()=='Ayuda' and 'Atenea' in (pg.locator('#b-ath').get_attribute('title') or ''),'Atenea está en el botón «Ayuda» (2.50.9)')
    ok(pg.locator('#tb .tb-sc').count()==0,'sin el atajo «Inicio» repetido a la derecha')
    # Menú Inicio
    pg.click('#b-start');pg.wait_for_selector('#mi-panel',timeout=5000);pg.wait_for_timeout(300)
    ok(pg.locator('#b-start').get_attribute('aria-expanded')=='true','el botón dice que el menú está abierto')
    ok(pg.locator('#mi-panel #mi-q').count()==1 and pg.locator('#mi-panel .mi-pin').count()>=4 and pg.locator('#mi-panel .mi-cat').count()>=6,'el menú trae buscador, Anclado y Todo por categoría')
    txt=pg.locator('#mi-panel').inner_text()
    ok('Ordenar esta pantalla' not in txt and 'tecla' not in txt.lower(),'sin «Ordenar esta pantalla» ni atajos de teclado')
    prox=pg.locator('#mi-panel .mi-cat.mi-prox')
    ok(prox.count()==1 and prox.inner_text().split('\n')==['Comunicación interna','Próximamente'],f'Comunicación interna: solo «Próximamente» ({prox.inner_text() if prox.count() else ""})')
    ok(not EMOJI.search(prox.inner_text()) and prox.locator('a, button').count()==0,'sin emojis ni enlaces')
    pg.click('[data-mi-cat="ingresos"]');pg.wait_for_timeout(300)
    ok(pg.locator('#mi-cl-ingresos .mi-it').count()>=3,'al tocar una categoría se ven sus submódulos')
    pg.locator('#mi-cl-ingresos .mi-it',has_text='Dashboard').first.click();pg.wait_for_timeout(2500)
    ok(pg.url.endswith('/comercial') and pg.locator('#mi-panel').count()==0,'un submódulo se abre y el menú se cierra')
    # Anclar se recuerda
    pg.click('#b-start');pg.wait_for_selector('#mi-panel');pg.click('[data-mi-editar]');pg.wait_for_timeout(200)
    antes=pg.locator('#mi-panel .mi-pin').count();pg.locator('[data-mi-desanclar]').first.click();pg.wait_for_timeout(200)
    ok(pg.locator('#mi-panel .mi-pin').count()==antes-1,'se puede quitar un anclado')
    pg.keyboard.press('Escape');pg.wait_for_timeout(300);pg.click('#b-start');pg.wait_for_selector('#mi-panel')
    ok(pg.locator('#mi-panel .mi-pin').count()==antes-1,'el Anclado se recuerda')
    pg.evaluate("()=>{for(const k of Object.keys(localStorage))if(k.includes('menu-anclado'))localStorage.removeItem(k)}")
    pg.keyboard.press('Escape');pg.wait_for_timeout(300)
    # Sin Ctrl K ni M
    pg.keyboard.press('Control+k');pg.wait_for_timeout(400)
    ok(pg.locator('.cmdk').count()==0,'Ctrl K ya no abre nada')
    pg.locator('body').click(position={'x':640,'y':780});pg.keyboard.press('m');pg.wait_for_timeout(400)
    ok(pg.locator('#mi-panel').count()==0,'la tecla M ya no abre el menú')
    pg.keyboard.press('?');pg.wait_for_timeout(500);k=pg.locator('#layer').inner_text()
    ok('Ctrl K' not in k and '⌘K' not in k and 'menú de módulos' not in k and 'Atenea' in k,'la ayuda de atajos ya no nombra Ctrl K ni M')
    pg.keyboard.press('Escape');pg.wait_for_timeout(300)
    # Menú de Usuario: tema y sin «Buscar o ir a…»
    abrir_cuenta(pg);pg.wait_for_selector('.pf-you .cu');pg.click('.pf-you [data-cu-tema]');pg.wait_for_timeout(300);c=pg.locator('.pf-you .cu').first.text_content()  # 2.47.0: menú «Tú» del colega, el tema se despliega
    ok('Oscuro' in c and 'Claro' in c,'el tema claro u oscuro está en el menú de Usuario')
    ok('Ctrl K' not in c and '⌘K' not in c,'el menú de Usuario ya no ofrece Ctrl K (2.47.0: el buscador es Ctrl F)')
    pg.click('.pf-you [data-tema="dark"]');pg.wait_for_timeout(300)
    ok(pg.evaluate("document.documentElement.dataset.theme")=='dark','el tema oscuro se elige desde ahí')
    pg.click('.pf-you [data-tema="light"]');pg.wait_for_timeout(200);pg.keyboard.press('Escape')
    ok(pg.evaluate("!/\\bAthena\\b/.test(document.body.innerText)"),'en pantalla no queda «Athena»')
    # Cifras y tarjetas
    ir(pg,'/comercial',4000)
    cajas=pg.evaluate("""[...document.querySelectorAll('main .ag-resumen-grid, main .gc-caja-g, main .g-hero, main .grid:has(> .micro)')].filter(c=>c.offsetParent).map(c=>{
      const cel=[...c.querySelectorAll(':scope > .ag-resumen, :scope > .hero, :scope > .micro, :scope > .grid > .micro')].filter(x=>x.offsetParent);
      const filas=new Map();cel.forEach(x=>{const t=Math.round(x.getBoundingClientRect().top);filas.set(t,(filas.get(t)||0)+1)});
      return {n:cel.length,porFila:[...filas.values()]}})""")
    ok(cajas and all(max(c['porFila'])<=3 for c in cajas if c['n']),f'tarjetas: máximo 3 por fila {cajas[:4]}')
    ok(all(c['porFila']==[2,2] for c in cajas if c['n']==4),f'con 4 tarjetas: dos filas de 2 {[c for c in cajas if c["n"]==4]}')
    cif=pg.evaluate("[...document.querySelectorAll('main .cel :is(.ag-resumen-v,.t-metric,.inicio-resumen-v,.t-hero)')].filter(e=>e.offsetParent).map(e=>{const s=getComputedStyle(e);return [parseFloat(s.fontSize),s.fontWeight,s.fontVariantNumeric]})")
    ok(cif and all(f<=28.5 and w=='700' and 'tabular-nums' in v for f,w,v in cif),f'las cifras: hasta 28 px, peso 700 y números tabulares {cif[:4]}')
    ir(pg,'/centro',3500)
    g=pg.evaluate("(()=>{const c=document.querySelector('main .ag-resumen-grid, main .inicio-resumen-g');return c?getComputedStyle(c).gridTemplateColumns.split(' ').length:0})()")
    ok(g in (2,3),f'Resumen del día en el Inicio: filas de hasta 3 ({g})')
    # Menú lateral fijado: también lleva Comunicación interna con «Próximamente»
    abrir_cuenta(pg);pg.wait_for_selector('.ap-fijar');ok('botón Inicio' in pg.locator('.ap-fijar').inner_text(),'«Fijar menú lateral» explica que sin fijar se usa el botón Inicio')
    pg.click('.ap-fijar .pz-sw');pg.wait_for_timeout(600);pg.keyboard.press('Escape');ir(pg,'/ventas')
    s=pg.locator('#side .acc-prox')
    ok(s.count()==1 and 'Comunicación interna' in s.inner_text() and 'Próximamente' in s.inner_text() and s.locator('a, button').count()==0,'en el menú lateral: Comunicación interna · Próximamente')
    abrir_cuenta(pg);pg.wait_for_selector('.ap-fijar');pg.click('.ap-fijar .pz-sw');pg.wait_for_timeout(600);pg.keyboard.press('Escape')
    ok(not pg.errs,f'escritorio sin errores {pg.errs[:2]}')
    pg.context.close()
    # ================= Teléfono
    pg=entrar2(br,A,P,390,844);listo(pg);ir(pg,'/comercial',4000)
    tabs=pg.evaluate("[...document.querySelectorAll('#tabbar > a, #tabbar > button')].map(e=>e.innerText.trim())")
    # 2.46.49 · barra móvil de subcuenta: Inicio, Conversaciones, Ventas, Tú y «Más» (el menú de módulos, con el ícono del colega)
    ok(tabs and tabs[-1]=='Más' and tabs[-2]=='Tú' and 'M4 7h16' in pg.locator('#tabbar [data-open-modules]').inner_html(),f'teléfono: «Más» con el ícono del colega ({tabs})')
    ok('M3 11l9-7 9 7' in pg.locator('#tabbar > a.tab-inicio').inner_html(),'teléfono: «Inicio» (en el centro desde 2.48.0) con la casa (2.48.1)')
    cols=pg.evaluate("[...document.querySelectorAll('main .ag-resumen-grid, main .g-hero, main .grid:has(> .micro)')].filter(c=>c.offsetParent).map(c=>getComputedStyle(c).gridTemplateColumns.split(' ').length)")
    ok(cols and all(c in (1,2) for c in cols),f'teléfono (rediseño 2.46.7): tarjetas en dos columnas, o una si es sola {cols}')
    cif=pg.evaluate("[...document.querySelectorAll('main .cel :is(.ag-resumen-v,.t-metric)')].filter(e=>e.offsetParent).map(e=>parseFloat(getComputedStyle(e).fontSize))")
    ok(cif and max(cif)<=33.5,f'teléfono (rediseño 2.46.7): cifras de hasta 33 px {cif[:4]}')
    pg.click('#tabbar [data-open-modules]');pg.wait_for_selector('#mi-panel',timeout=5000);pg.wait_for_timeout(300)
    b=pg.locator('#mi-panel').bounding_box();ok(b['x']>=0 and b['x']+b['width']<=390,f'teléfono: el menú Inicio cabe ({b})')
    ok(pg.evaluate("document.documentElement.scrollWidth<=innerWidth+1"),'teléfono: sin desborde')
    ok(not pg.errs,f'teléfono sin errores {pg.errs[:2]}')
    pg.context.close()
    # ================= Agencia (dueña)
    pg=entrar2(br,'duena@example.test','Clave-Local-2026!');listo(pg);ir(pg,'/agencia',3500)
    pg.click('#b-start');pg.wait_for_selector('#mi-panel',timeout=5000);pg.wait_for_timeout(1200)
    t=pg.locator('#mi-panel').inner_text()
    ok('Subcuentas' in t and 'Centro de mando' in t and pg.locator('#mi-panel .mi-prox',has_text='Comunicación interna').count()==1,'en la Agencia el menú trae Subcuentas, Centro de mando y Comunicación interna (Próximamente)')
    ok(pg.locator('#mi-panel [data-mi-agencia]').count()==0,'en la Agencia no ofrece «Volver a la agencia»')
    pg.keyboard.press('Escape');ok(not pg.errs,f'agencia sin errores {pg.errs[:2]}')
    br.close()
print(f'\n{n} comprobaciones OK')
