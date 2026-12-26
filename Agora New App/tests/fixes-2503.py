#!/usr/bin/env python3
# © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt.
"""Agora New App 2.50.3 · Inicio y marca del colega (2.49.0–2.52.4): tasa del día en la barra de arriba con su calculadora
(dólares o euros ↔ bolívares), «Acceso reciente» en la línea de «Módulos», colores del manual de marca sin vecinos iguales
(marca-2522.js), encabezado «Administración de agencia» y el consejo de Atenea sobre la tasa.
Requiere la API local en :8090 y la cuenta simulada. Uso: python3 tests/fixes-2503.py"""
import os,re,subprocess
from playwright.sync_api import sync_playwright
B='http://127.0.0.1:8090';n=0
PH=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','public_html')
def ok(c,m):
    global n;n+=1
    if not c: print('FALLA:',m);raise SystemExit(1)
    print('PASS',m)
leer=lambda *p:open(os.path.join(*p),encoding='utf-8').read()
idx=leer(PH,'index.html');sw=leer(PH,'sw.js')
for f in ('inicio-249.css','inicio-2512.css','marca-2522.css','marca-2522.js'):
    ok(f'/assets/{f}?v=' in idx and f'"/assets/{f}"' in sw,f'{f} enlazada y en la lista del trabajador')
    ok('Todos los derechos reservados' in leer(PH,'assets',f)[:300],f'{f} lleva la cabecera de derechos')
ok(idx.index('inicio-2512.css')<idx.index('bordes.css')<idx.index('marca-2522.css'),'orden del colega: inicio antes de bordes y la marca al final')
app=leer(PH,'assets','agora-app.js')
ok('<b>Tasa del día:</b>' in re.search(r'const ATHENA_CONSEJOS\s*=\s*\[(.*?)\];',app,re.S).group(1),'Atenea vuelve a tener el consejo de la tasa del día')
num=lambda t:float(t.replace('.','').replace(',','.'))
def entrar(br,u,cl,w,h):
    subprocess.run(['mysql','--socket=/tmp/mdb/run/mysql.sock','agora_erp','-e','delete from agora_rate_limits'])
    cx=br.new_context(viewport={'width':w,'height':h},service_workers='block');cx.add_init_script("for(const k of ['push','bio','instalar'])sessionStorage.setItem('agora.'+k+'.preguntado','1');try{localStorage.removeItem('agora.tasa.fuente')}catch(e){}")
    pg=cx.new_page();pg.errs=[];pg.on('pageerror',lambda e:pg.errs.append(str(e)))
    pg.goto(B+'/entrar');pg.locator('#lg-mail').wait_for();pg.wait_for_selector('#ag-entrada',state='detached',timeout=9000)
    pg.fill('#lg-mail',u);pg.fill('#lg-pw',cl);pg.click('.lg-go');pg.wait_for_timeout(2000);pg.wait_for_selector('#ag-entrada',state='detached',timeout=20000);return pg
with sync_playwright() as pw:
    br=pw.chromium.launch(executable_path='/opt/pw-browsers/chromium',args=['--no-sandbox'])
    try:
        for w,h in ((1280,800),(390,844)):
            pg=entrar(br,'admin.asocim@agora.test','Agora-Pruebas-2026!',w,h);pg.goto(B+'/centro');pg.wait_for_selector('.mod-tile');pg.wait_for_timeout(2500)
            b=pg.locator('[data-tasa-abrir]')
            ok(b.is_visible() and ('Dólar BCV' in b.inner_text() if w>600 else b.inner_text().strip()[:1].isdigit() and 'Dólar BCV' in (b.get_attribute('aria-label') or b.text_content())),f'{w}px: la tasa del día está en la barra de arriba ({b.inner_text().strip()!r})')
            t=num(re.search(r'([\d.]+,\d{2})',b.inner_text()).group(1))
            b.click();pg.wait_for_selector('#tasa-pop')
            ok(pg.locator('#tasa-pop .tasa-op').count()==3,f'{w}px: elige entre Dólar BCV, Euro BCV y USDT Binance')
            m=pg.locator('#tasa-c-m');bs=pg.locator('#tasa-c-b')
            m.fill('10');pg.wait_for_timeout(150)
            ok(abs(num(bs.input_value())-10*t)<0.01,f'{w}px: 10 $ = {bs.input_value()} Bs con la tasa {t}')
            bs.fill(f'{t*4:.2f}'.replace('.',','));pg.wait_for_timeout(150)
            ok(abs(num(m.input_value())-4)<0.01,f'{w}px: y al revés, de bolívares a dólares ({m.input_value()})')
            r=pg.evaluate("(()=>{const r=document.getElementById('tasa-pop').getBoundingClientRect();return [r.left,r.right]})()")
            ok(r[0]>=0 and r[1]<=w,f'{w}px: la ventana cabe en la pantalla {r}')
            pg.keyboard.press('Escape');pg.wait_for_timeout(200)
            ok(pg.locator('#tasa-pop').count()==0,f'{w}px: Escape la cierra')
            # Colores del manual: ninguna tarjeta de módulo repite el color de la de al lado ni la de arriba.
            cel=pg.evaluate("""[...document.querySelectorAll('.mod-tiles > .mod-tile')].map(e=>{const r=e.getBoundingClientRect();return [Math.round(r.top),Math.round(r.left),e.dataset.marca||'']})""")
            ok(all(c[2] for c in cel),f'{w}px: cada tarjeta de módulo lleva un color del manual')
            filas=sorted({c[0] for c in cel});cols=sorted({c[1] for c in cel});g={(filas.index(c[0]),cols.index(c[1])):c[2] for c in cel}
            ok(all(g[(i,j)]!=g.get((i,j+1)) and g[(i,j)]!=g.get((i+1,j)) for (i,j) in g),f'{w}px: sin vecinos del mismo color {sorted(g.items())}')
            ok(pg.locator('.home-mod-h #group-modulos').count()==1 and '7' not in pg.inner_text('#group-modulos'),f'{w}px: «Módulos» sin contador, en la misma línea que «Acceso reciente»')
            alto=pg.evaluate("Math.max(...[...document.querySelectorAll('.mod-tiles > .mod-tile .mod-tile-tx h3')].filter(e=>/^(Ventas|Facturación|Contratos)$/.test(e.textContent.trim())).map(e=>e.getBoundingClientRect().height))")
            ok(alto<30,f'{w}px: los nombres cortos de módulo caben en una línea ({alto:.0f} px)')
            ok(pg.evaluate('document.documentElement.scrollWidth')<=w,f'{w}px: sin desborde')
            ok(not pg.errs,f'{w}px: sin errores de la página {pg.errs}')
            pg.context.close()
            pg=entrar(br,'duena@example.test','Clave-Local-2026!',w,h);pg.goto(B+'/agencia');pg.wait_for_selector('.agency-shell');pg.wait_for_timeout(2000)
            ok('Administración de agencia' in pg.text_content('.agency-head-2512') and 'Todas las subcuentas' not in pg.inner_text('main#app'),f'{w}px: Agencia con un solo encabezado «Administración de agencia»')
            ok(pg.locator('[data-tasa-abrir]').count()==0,f'{w}px: en Agencia no hay tasa (no hay subcuenta abierta)')
            ok(pg.evaluate('document.documentElement.scrollWidth')<=w,f'{w}px: Agencia sin desborde')
            pg.context.close()
    finally:
        br.close()
print(n,'comprobaciones')
