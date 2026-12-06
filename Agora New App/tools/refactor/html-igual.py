#!/usr/bin/env python3
# © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt.
"""Agora New App 2.41.0 · HTML idéntico antes y después de la refactorización (preparado, no aplicado).

  python3 tools/refactor/html-igual.py --capturar tools/refactor/salida/html-antes     (con el agora-app.js de hoy)
  ... aplicar la refactorización ...
  python3 tools/refactor/html-igual.py --capturar tools/refactor/salida/html-despues
  python3 tools/refactor/html-igual.py --comparar tools/refactor/salida/html-antes tools/refactor/salida/html-despues
  (--rapido: solo administración en ordenador)

Entra con cada rol (administración, ejecutivo, consulta) en ordenador y teléfono, abre todas las pantallas que ese rol puede
abrir (window.AgoraUI.rutas()) y guarda el HTML de la barra de arriba y del contenido, sin lo que cambia solo (horas,
«hace X minutos», números de gráficos). La comparación sale con 1 si alguna pantalla cambió y escribe el primer cambio de cada una.
Requiere la API local en :8090 con la cuenta simulada. Usa la misma base: copia antes, restaura al final."""
import os,re,sys,json,difflib,subprocess
from playwright.sync_api import sync_playwright
B='http://127.0.0.1:8090';P='Agora-Pruebas-2026!'
ROLES=['admin.asocim@agora.test','ejecutivo1.asocim@agora.test','consulta.asocim@agora.test']
TAMANOS=[(1280,800,'ordenador'),(390,844,'telefono')]
if '--rapido' in sys.argv:ROLES,TAMANOS=ROLES[:1],TAMANOS[:1]   # solo administración en ordenador
VARIABLE=[(r'\bhace (unos )?(\d+ )?(segundos?|minutos?|horas?|min|h|d|s)\b','hace X'),(r'\b\d+ (min|h|s)( \d+ (s|min))?\b','DURACION'),(r'--wgn: \d+','--wgn: N'),(r'\b\d{1,2}:\d{2}(:\d{2})?( ?[ap]\. ?m\.)?','HH:MM'),
          (r'(id|for|aria-labelledby|aria-describedby|aria-controls|href)="([a-z-]*?)(\d+)"',r'\1="\2N"'),(r'url\(#([a-z-]*?)\d+\)',r'url(#\1N)'),
          (r'(style="[^"]*?)--d:\s*\d+ms',r'\1--d:N'),(r'\?_=\d+','')]
# HTML canónico, hecho en el navegador: atributos en orden alfabético, estilos ordenados, y los identificadores que cambian
# en cada carga (ids de tablas, gráficos, claves de reporte) cambiados por ID1, ID2… en orden de aparición.
CANON=r"""()=>{const map=new Map();let k=0;const tok=v=>{if(!map.has(v))map.set(v,'ID'+(++k));return map.get(v)};
 const ES_ID=/^(id|for|name|data-[\w-]*-id|data-[\w-]*clave|data-chart|aria-(labelledby|describedby|controls|owns|activedescendant))$/;
 const canon=root=>{if(!root)return '';const c=root.cloneNode(true);
  for(const el of [c,...c.querySelectorAll('*')]){const at=[...el.attributes].map(a=>[a.name,a.value]);for(const [n] of at)el.removeAttribute(n);
   at.sort((a,b)=>a[0]<b[0]?-1:a[0]>b[0]?1:0);
   for(let [n,v] of at){if(ES_ID.test(n)&&/\d|[a-z]{6,}/i.test(v))v=v.split(/\s+/).map(tok).join(' ');
    if(n==='href'&&v.startsWith('#')&&v.length>1)v='#'+tok(v.slice(1));
    if(n==='style')v=v.split(';').map(x=>x.trim()).filter(Boolean).sort().join('; ');
    el.setAttribute(n,v)}}
  return c.outerHTML.replace(/url\(#([^)]+)\)/g,(m,i)=>'url(#'+tok(i)+')')};
 return canon(document.querySelector('#tb'))+'\n'+canon(document.querySelector('main#app'))}"""
def limpiar():subprocess.run(['mysql','--socket=/tmp/mdb/run/mysql.sock','agora_erp','-e','delete from agora_rate_limits'],capture_output=True)
def normal(h):
    for a,b in VARIABLE:h=re.sub(a,b,h)
    return re.sub(r'>\s+<','>\n<',h)
def capturar(dir):
    os.makedirs(dir,exist_ok=True);n=0
    with sync_playwright() as p:
        br=p.chromium.launch(executable_path='/opt/pw-browsers/chromium',args=['--no-sandbox'])
        for u in ROLES:
            for w,h,tam in TAMANOS:
                limpiar();ctx=br.new_context(viewport={'width':w,'height':h},service_workers='block',timezone_id='America/Caracas',locale='es-VE');pg=ctx.new_page()
                pg.goto(B+'/entrar');pg.wait_for_timeout(1200)
                pg.locator('input').first.fill(u);pg.locator('input[type=password]').fill(P);pg.keyboard.press('Enter')
                pg.wait_for_selector('#ag-entrada',state='detached',timeout=25000);pg.wait_for_timeout(800)
                pg.evaluate("()=>{try{sessionStorage.setItem('agora.push.preguntado','1');sessionStorage.setItem('agora.bio.preguntado','1');localStorage.setItem('agora.instalar.no','1')}catch{}}")
                for r in dict.fromkeys(pg.evaluate("()=>window.AgoraUI?.rutas?.()||[]")):
                    pg.goto(B+r);pg.wait_for_selector('#ag-entrada',state='detached',timeout=25000);pg.wait_for_timeout(2200)
                    html=pg.evaluate(CANON)
                    nombre=f"{u.split('.')[0]}-{tam}{r.replace('/','_')}.html"
                    open(os.path.join(dir,nombre),'w',encoding='utf-8').write(normal(html));n+=1
                ctx.close()
        br.close()
    print(f'{n} pantallas guardadas en {dir}')
def comparar(a,b):
    na,nb=set(os.listdir(a)),set(os.listdir(b));malas=0;cifras=[]
    for f in sorted(na|nb):
        if f not in na or f not in nb:print('FALTA',f,'en',b if f not in nb else a);malas+=1;continue
        x=open(os.path.join(a,f),encoding='utf-8').read().splitlines();y=open(os.path.join(b,f),encoding='utf-8').read().splitlines()
        if x!=y:
            # si solo cambian cifras (métricas en vivo, minutos de respuesta) se avisa aparte para revisarlo a ojo
            if [re.sub(r'\d','#',l) for l in x]==[re.sub(r'\d','#',l) for l in y]:cifras.append(f);continue
            malas+=1;d=list(difflib.unified_diff(x,y,lineterm='',n=0))[2:8];print('CAMBIÓ',f);[print('   ',l[:160]) for l in d]
    for f in cifras:print('REVISAR (solo cambian cifras, ¿dato en vivo?)',f)
    print(f'{len(na|nb)} pantallas · {malas} distintas · {len(cifras)} con solo cifras distintas');return malas
if __name__=='__main__':
    if '--capturar' in sys.argv:capturar(sys.argv[sys.argv.index('--capturar')+1])
    elif '--comparar' in sys.argv:i=sys.argv.index('--comparar');sys.exit(1 if comparar(sys.argv[i+1],sys.argv[i+2]) else 0)
    else:print(__doc__)
