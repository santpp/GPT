#!/usr/bin/env python3
# © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt.
"""Agora New App 2.11.5 · Una sola fuente y una sola escala en todos los módulos.
Fuente: Author en todo el texto (solo los códigos usan letra de ancho fijo). Escala (escritorio):
título del módulo 28 px · títulos de sección 20 px · títulos de panel 16,5 px · tarjetas: rótulo 13 px y cifra de 20 a 28 px (2.45.0, del colega)
(como «Resumen de hoy») · botones de cabecera 13,5 px. En el teléfono (rediseño móvil 2.46.7): título 24 px, rótulo 13,5 px,
cifra de 20 a 29 px según el ancho (la principal hasta 33 px) y botones del resumen del Inicio de 14 px.
Requiere la API local en :8090. Uso: python3 tests/tipografia.py"""
import sys,subprocess
from playwright.sync_api import sync_playwright
B='http://127.0.0.1:8090';n=0
def ok(c,m):
    global n
    if not c:print('FALLA:',m);sys.exit(1)
    n+=1;print('PASS',m)
RUTAS=['/centro','/inicio','/comercial','/ventas','/cobros','/facturas','/libro-ventas','/datos-fiscales','/tasas','/productos','/catalogo','/oportunidades','/tareas','/equipo','/publicidad','/costos','/tendencias','/calidad','/redes','/contratos','/configuracion','/usuarios','/ajustes','/personalizar','/migracion','/ayuda']
JS="""()=>{const m=document.querySelector('main');const out={fam:{},h1:[],sec:[],pan:[],t:[],v:[],b:[]};
 const px=e=>parseFloat(getComputedStyle(e).fontSize);const vis=e=>!!e.offsetParent;
 for(const e of m.querySelectorAll('*')){if(!vis(e))continue;if(![...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim()))continue;
   const f=getComputedStyle(e).fontFamily.split(',')[0].replace(/["']/g,'').trim();out.fam[f]=(out.fam[f]||0)+1;}
 const take=(k,s)=>m.querySelectorAll(s).forEach(e=>{if(vis(e))out[k].push(px(e))});
 take('h1','h1');take('sec','h2.t-sec,h2.hx-sec,#manual h2,#inicio-resumen-t');take('pan','.pf-sec-h h2,h2.t-panel');
 take('t','.ag-resumen-t,.micro > h3,.inicio-resumen-l');take('v','.ag-resumen-v,.micro .t-metric,.inicio-resumen-v');
 take('b','.mod-h .btn,.inicio-resumen-h .btn,#period-btn');return out}"""
def recorrer(pg,ancho):
    malos=[]
    for r in RUTAS:
        pg.goto(B+r);pg.wait_for_timeout(3500)
        d=pg.evaluate(JS)
        otras=[f for f in d['fam'] if f not in ('Author','ui-monospace')]
        if otras:malos.append(f'{r}: fuente {otras}')
        esp={'h1':[28] if ancho>600 else [24],'sec':[20] if ancho>600 else [18],'pan':[16.5],'t':[13] if ancho>600 else [13.5],'b':[13.5] if ancho>600 else [13.5,14]}
        for k,v in esp.items():
            if any(all(abs(x-e)>.3 for e in v) for x in d[k]):malos.append(f'{r}: {k} {sorted(set(d[k]))} (esperado {v})')
        # 2.45.0 · escala del colega: la cifra va de 20 a 28 px según su largo; 2.46.7 · en el teléfono de 20 a 33 px
        lo,hi=(20,28) if ancho>600 else (20,33)
        if any(x<lo-.3 or x>hi+.3 for x in d['v']):malos.append(f'{r}: cifra {sorted(set(d["v"]))}')
    return malos
with sync_playwright() as p:
    br=p.chromium.launch(executable_path='/opt/pw-browsers/chromium',args=['--no-sandbox'])
    for ancho in (1280,390):
        subprocess.run(['mysql','--socket=/tmp/mdb/run/mysql.sock','agora_erp','-e','delete from agora_rate_limits'])
        pg=br.new_context(viewport={'width':ancho,'height':900},service_workers='block').new_page()
        pg.goto(B+'/entrar');pg.wait_for_timeout(1200)
        pg.locator('input').first.fill('admin.asocim@agora.test');pg.locator('input[type=password]').fill('Agora-Pruebas-2026!');pg.keyboard.press('Enter');pg.wait_for_timeout(3000)
        malos=recorrer(pg,ancho)
        ok(not malos,f'{"escritorio" if ancho>600 else "teléfono"}: Author en todo y la misma escala en los {len(RUTAS)} módulos {malos[:6]}')
        pg.context.close()
    br.close()
print(n,'comprobaciones')
