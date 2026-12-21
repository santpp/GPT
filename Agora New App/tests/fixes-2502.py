#!/usr/bin/env python3
# © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt.
"""Agora New App 2.50.2 · Entrada del colega (2.52.x): pantalla de inicio de sesión con el lema, las áreas de Atenea y el pie legal;
bienvenida con video (bienvenida.js, sus hojas de estilo y los dos videos); «Recuérdame» de 30 días; sin el consejo de Ctrl K.
El video y el saludo los prueba tests/fixes-2188.py. Requiere la API local en :8090. Uso: python3 tests/fixes-2502.py"""
import os,re,subprocess
from playwright.sync_api import sync_playwright
B='http://127.0.0.1:8090';n=0
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..');PH=os.path.join(R,'public_html')
def ok(c,m):
    global n;n+=1
    if not c: print('FALLA:',m);raise SystemExit(1)
    print('PASS',m)
leer=lambda *p:open(os.path.join(*p),encoding='utf-8').read()
idx=leer(PH,'index.html');sw=leer(PH,'sw.js');ver=leer(PH,'version.json')
v=re.search(r'"version"\s*:\s*"([^"]+)"',ver).group(1)
for f in ('login-2514.css','login-2522.css','bienvenida.css'):
    ok(f'/assets/{f}?v={v}' in idx and f'/assets/{f}' in sw,f'{f} enlazada en index.html y en la lista del trabajador')
    ok('Todos los derechos reservados' in leer(PH,'assets',f).split('\n',2)[0]+leer(PH,'assets',f)[:400],f'{f} lleva la cabecera de derechos')
ok(f'/assets/bienvenida.js?v={v}' in idx and '/assets/bienvenida.js' in sw,'bienvenida.js enlazada y en la lista del trabajador')
ok('Todos los derechos reservados' in leer(PH,'assets','bienvenida.js')[:400],'bienvenida.js lleva la cabecera de derechos')
for o in ('horizontal','vertical'):
    p=os.path.join(PH,'assets','video',f'agora-{o}.mp4');ok(os.path.getsize(p)>100000,f'video {o} incluido')
ok('class="agb"' in idx and 'age-iso' not in idx,'index.html usa la entrada nueva (sin el símbolo animado de antes)')
app=leer(PH,'assets','agora-app.js')
con=re.search(r'const ATHENA_CONSEJOS\s*=\s*\[(.*?)\];',app,re.S)
ok(con and 'Ctrl' not in con.group(1) and 'Aprobaciones' not in con.group(1),'los consejos de Atenea no hablan de Ctrl K ni de Aprobaciones')
ok('Contacta a soporte' not in app,'sin la línea «¿No puedes entrar? Contacta a soporte»')
cfg=leer(R,'servidor','config','config.example.php')
ok(re.search(r"'remember_seconds'\s*=>\s*2592000",cfg) is not None,'«Recuérdame» de 30 días en la configuración de ejemplo')
subprocess.run(['mysql','--socket=/tmp/mdb/run/mysql.sock','agora_erp','-e','delete from agora_rate_limits'])
with sync_playwright() as pw:
    br=pw.chromium.launch(executable_path='/opt/pw-browsers/chromium',args=['--no-sandbox'])
    try:
        for w,h in ((1280,800),(390,844)):
            pg=br.new_context(viewport={'width':w,'height':h},service_workers='block').new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
            pg.goto(B+'/entrar');pg.locator('#lg-mail').wait_for();pg.wait_for_selector('#ag-entrada',state='detached',timeout=9000)
            t=pg.inner_text('body')
            ok(w<760 or 'Generando valores, creando cambios' in t,f'{w}px: lema del colega (en el teléfono la marca va oculta)')
            ok('Recuérdame (30 días)' in t,f'{w}px: «Recuérdame (30 días)»')
            ok(pg.locator('.lg-area').count()>=4,f'{w}px: áreas de Atenea ({pg.locator(".lg-area").count()})')
            pg.locator('.lg-area').nth(1).click();pg.wait_for_timeout(300)
            ok(pg.locator('.lg-area[aria-pressed=true]').count()==1,f'{w}px: tocar un área la marca')
            leg=pg.locator('.lg-pie-leg a').all_inner_texts()
            ok(leg==['Términos y condiciones','Política de privacidad','Reembolsos','Contacto'],f'{w}px: pie legal {leg}')
            ok(not re.search(r'GoHighLevel|HighLevel|LeadConnector|\bGHL\b|undefined|null',t),f'{w}px: sin nombres del proveedor ni textos técnicos')
            ok(pg.evaluate('document.documentElement.scrollWidth')<=w,f'{w}px: sin desborde')
            ok(not errs,f'{w}px: sin errores de la página {errs}')
            pg.close()
    finally:
        br.close()
print(n,'comprobaciones')
