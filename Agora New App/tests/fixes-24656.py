#!/usr/bin/env python3
# © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt.
"""Agora New App 2.46.56 · Refactorización, paso 1 («es hora de la refactorización»; «tu idea me gusta»).
La fuente del navegador vive en fuente/app/ (un archivo por módulo) y public_html/assets/agora-app.js se arma con
tools/unir-app.py. Comprueba: agora-app.js corresponde a la fuente; cada archivo lleva sus 3 líneas fijas; ninguna línea
se perdió ni se duplicó; la app abre sin errores con cada rol en ordenador y teléfono, y render() es lo último.
Requiere la API local en :8090 con la cuenta simulada. Uso: python3 tests/fixes-24656.py"""
import os,sys,json,subprocess
from playwright.sync_api import sync_playwright
RAIZ=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));B='http://127.0.0.1:8090'
fallas=0
def ok(c,m):
    global fallas
    print(('PASS ' if c else 'FALLA: ')+m)
    if not c:fallas+=1
r=subprocess.run([sys.executable,os.path.join(RAIZ,'tools','unir-app.py'),'--check'],capture_output=True,text=True)
ok(r.returncode==0,'agora-app.js corresponde a fuente/app (unir-app.py --check)')
orden=json.load(open(os.path.join(RAIZ,'fuente','app','orden.json'),encoding='utf-8'))
# 2.46.60 · el núcleo va partido en tramos seguidos (nucleo-*.js), siempre antes que los módulos (2.46.63: un módulo nuevo suma un archivo; comunicacion.js)
nuc=[n for n in orden if n.startswith('nucleo-')]
ok(orden[:len(nuc)]==nuc and len(nuc)>=8 and orden[-1]=='arranque.js' and len(orden)==len(set(orden))>=len(nuc)+10,f'orden de carga: núcleo primero, arranque al final ({len(orden)} archivos)')
largos=[(n,open(os.path.join(RAIZ,'fuente','app',n),encoding='utf-8').read().count(chr(10))) for n in orden]
ok(all(c<=1500 for _,c in largos),'ningún archivo de fuente/app pasa de 1.500 líneas '+str(max(largos,key=lambda x:x[1])))
ok(set(orden)=={f for f in os.listdir(os.path.join(RAIZ,'fuente','app')) if f.endswith('.js')},'cada archivo de fuente/app está en orden.json')
for n in orden:
    t=open(os.path.join(RAIZ,'fuente','app',n),encoding='utf-8').read().split('\n')
    ok(t[0].startswith('/* © 2026-2027 Santiago Rafael Pérez Pérez') and t[1]=='"use strict";' and t[2].startswith('/* Ágora · '),f'{n}: derechos, "use strict" y descripción')
app=open(os.path.join(RAIZ,'public_html','assets','agora-app.js'),encoding='utf-8').read()
arr=open(os.path.join(RAIZ,'fuente','app','arranque.js'),encoding='utf-8').read().rstrip()
ok(app.rstrip().endswith('})();') and 'render();\n})();' in arr and arr.index('render();\n})();')<arr.index('tablasComoFichas')<arr.index("customElements.define('agora-pdf'"),'arranque.js: render() y después tablas como fichas y el visor PDF, como en el original')
ok(subprocess.run(['node','--check',os.path.join(RAIZ,'public_html','assets','agora-app.js')]).returncode==0,'agora-app.js sin errores de sintaxis')
CUENTAS=[('duena@example.test','Clave-Local-2026!'),('admin.asocim@agora.test','Agora-Pruebas-2026!'),('ejecutivo1.asocim@agora.test','Agora-Pruebas-2026!')]
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/opt/pw-browsers/chromium',args=['--no-sandbox'])
    for (u,c) in CUENTAS:
        for (w,h,nom) in [(1280,800,'ordenador'),(390,844,'teléfono')]:
            subprocess.run(['mysql','--socket=/tmp/mdb/run/mysql.sock','agora_erp','-e','delete from agora_rate_limits'])
            ctx=b.new_context(viewport={'width':w,'height':h});p=ctx.new_page();errs=[]
            p.on('pageerror',lambda e:errs.append(str(e)[:160]))
            p.goto(B+'/');p.wait_for_selector('input[type=password]',timeout=20000)
            p.fill('input[autocomplete=username], input[name=user], input[type=email], input[type=text]',u);p.fill('input[type=password]',c);p.keyboard.press('Enter')
            p.wait_for_timeout(5000);txt=p.inner_text('body')
            ok(not errs and 'Inicia sesión' not in txt,f'{u.split("@")[0]} · {nom}: entra sin errores {errs[:2]}')
            ctx.close()
    b.close()
print('RESULTADO:', 'TODO BIEN' if not fallas else f'{fallas} fallas');sys.exit(1 if fallas else 0)
