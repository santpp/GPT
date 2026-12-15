# © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt.
# Aplica las hojas del colega (ERP 2.49.0). Correr desde "Agora New App": python3 tools/estilos-colega/aplicar.py
import re, shutil, sys
D='tools/estilos-colega'; A='public_html/assets/'
NUEVAS=['criterio','patrones-base','patrones-capas','patrones-comercio','pulido','estandar','bordes']
for f in NUEVAS: shutil.copy(f'{D}/{f}.css', A+f+'.css')
# Cambios chicos de sus hojas base (sin vidrio/desenfoque: la limpieza 2.46.61 lo quitó a propósito)
def rep(f, a, b, n=None):
    s=open(A+f).read(); c=s.count(a)
    if not c: print('NO ESTÁ', f, a[:60]); return
    open(A+f,'w').write(s.replace(a,b))
for f, sel in [('diseno.css',['.ag-tools-grid','.pf-links','.pal-row']),('ecosistema.css',['.mg-mods','.mg-cards','.mg-modos']),
               ('modulos.css',['.sk-wrap.sk-tiles','#integration-cards','.device-list','.esp-grid'])]:
    s=open(A+f).read()
    for x in sel: s=re.sub(r'(^[^\n]*'+re.escape(x)+r'[^\n]*?)repeat\(auto-fit', r'\1repeat(auto-fill', s, count=1, flags=re.M)
    open(A+f,'w').write(s)
rep('modulos.css','#view.ag .ui-icon, #view.ag .ic { width: 18px; height: 18px; fill: none; stroke: currentColor; stroke-width: 1.8; }','#view.ag .ui-icon, #view.ag .ic { width: 18px; height: 18px; fill: none; stroke: currentColor; stroke-width: 2; }')
# Flechas de orden y lupa en SVG (ecosistema): sus líneas
suyo=open(D+'/ecosistema-colega.css').read().split('\n'); nuestro=open(A+'ecosistema.css').read().split('\n')
def linea(lst, ini): return next(i for i,l in enumerate(lst) if l.startswith(ini))
for ini in ['.xt-th::after','.xt-th[aria-sort="ascending"]::after','.xt-th[aria-sort="descending"]::after']:
    nuestro[linea(nuestro,ini)] = suyo[linea(suyo,ini)]
s='\n'.join(nuestro).replace("stroke-width='1.8' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='11' cy='11' r='6.","stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='11' cy='11' r='6.")
open(A+'ecosistema.css','w').write(s)
# index.html: en su orden, después de agora-new.css
p='public_html/index.html'; s=open(p).read()
v=re.search(r'agora-new\.css\?v=([\d.]+)',s).group(1)
links=''.join(f'\n<link rel="stylesheet" href="/assets/{f}.css?v={v}">' for f in NUEVAS)
if 'criterio.css' not in s: s=s.replace(f'<link rel="stylesheet" href="/assets/agora-new.css?v={v}">', f'<link rel="stylesheet" href="/assets/agora-new.css?v={v}">'+links,1)
open(p,'w').write(s); print('listo')
p='public_html/sw.js'; s=open(p).read()
if '/assets/criterio.css' not in s: s=s.replace('"/assets/agora-new.css", ', '"/assets/agora-new.css", '+''.join(f'"/assets/{f}.css", ' for f in NUEVAS),1)
open(p,'w').write(s); print('sw listo')
