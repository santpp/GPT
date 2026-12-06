#!/usr/bin/env python3
# © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt.
"""Agora New App 2.41.0 · Motor de redundancias (pedido del usuario: «prepara un motor para escanear redundancias»).

Entra con cada rol, recorre todas las pantallas que ese rol puede abrir, en ordenador (1280) y teléfono (390), y busca:
  boton-repetido   dos o más botones con el mismo nombre en la misma pantalla (sin contar filas, tarjetas o listas
                   que repiten su propio botón: «Editar» en cada tarjeta es diseño, no redundancia).
  igual-arriba     un botón de la pantalla que hace lo mismo que uno de la barra de arriba (Inicio, Ayuda, historial…).
  titulo-repetido  un texto de la pantalla que repite el título del módulo (regla del ERP: la etiqueta no repite el título).
  texto-repetido   la misma frase (12+ letras) dos o más veces en la pantalla.
  etiqueta-titulo  un subtítulo, rótulo o aviso igual al de su sección o al de la ventana.

Lo que se decidió dejar va en tests/redundancias-permitidas.json («ruta|tipo|texto» o «*|tipo|texto»).
La prueba falla solo con hallazgos nuevos (que no estén en esa lista). Siempre escribe el informe completo en
tests/redundancias-informe.md (no va al paquete).

Uso:  python3 tests/redundancias.py                 todos los roles, ordenador y teléfono
      python3 tests/redundancias.py --rapido        solo administración, solo ordenador
      python3 tests/redundancias.py --ruta /ventas  una pantalla
Requiere la API local en :8090 (y la cuenta simulada)."""
import os,sys,json,re,subprocess,time,unicodedata
from playwright.sync_api import sync_playwright
B='http://127.0.0.1:8090';P='Agora-Pruebas-2026!'
AQUI=os.path.dirname(os.path.abspath(__file__))
PERMITIDAS=os.path.join(AQUI,'redundancias-permitidas.json')
INFORME=os.path.join(AQUI,'redundancias-informe.md')
ROLES=[('admin.asocim@agora.test','Administración'),('ejecutivo1.asocim@agora.test','Ejecutivo'),('consulta.asocim@agora.test','Consulta')]
args=sys.argv[1:]
if '--rapido' in args:ROLES=ROLES[:1]
TAMANOS=[(1280,800,'ordenador')]+([] if '--rapido' in args else [(390,844,'teléfono')])
SOLO=args[args.index('--ruta')+1] if '--ruta' in args else None

def limpiar():subprocess.run(['mysql','--socket=/tmp/mdb/run/mysql.sock','agora_erp','-e','delete from agora_rate_limits'],capture_output=True)
def norm(t):return ''.join(c for c in unicodedata.normalize('NFD',str(t or '').lower()) if unicodedata.category(c)!='Mn').strip()

# Lo que se mide en cada pantalla. Todo en el navegador para no ir y venir.
JS=r"""()=>{
 const vis=e=>{if(!e||e.closest('[hidden],[inert],.sr-only,#layer'))return false;const r=e.getBoundingClientRect();if(r.width<2||r.height<2)return false;const s=getComputedStyle(e);return s.visibility!=='hidden'&&s.display!=='none'&&+s.opacity>0.05};
 const n=t=>String(t||'').normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/\s+/g,' ').trim().toLowerCase();
 const txt=e=>(e.getAttribute('aria-label')||e.innerText||e.title||'').replace(/\s+/g,' ').trim();
 const main=document.querySelector('main#app'),tb=document.querySelector('#tb');if(!main)return null;
 // ¿está dentro de algo que se repite (fila, tarjeta, ítem de lista)?
 const repetido=e=>{for(let x=e;x&&x!==main;x=x.parentElement){const p=x.parentElement;if(!p)break;
   if(/^(TR|LI)$/.test(x.tagName))return true;
   const firma=x.tagName+'.'+[...x.classList].filter(c=>!/^is-|^on$|active|sel/.test(c)).sort().join('.');
   if([...p.children].filter(h=>h.tagName+'.'+[...h.classList].filter(c=>!/^is-|^on$|active|sel/.test(c)).sort().join('.')===firma).length>=3)return true;}
  return false};
 const donde=e=>{const s=e.closest('section,.panel,.modal,header,form,.mod-h');const h=s&&s.querySelector('h1,h2,h3');return (h?h.innerText:'').replace(/\s+/g,' ').trim().slice(0,50)};
 const botones=[...main.querySelectorAll('button,a.btn,a[role=button],[role=tab],a.chip,a.pill')].filter(vis).map(e=>({t:txt(e),k:n(txt(e)),rep:repetido(e),en:donde(e)})).filter(b=>b.k&&b.k.length<=60);
 const arriba=tb?[...tb.querySelectorAll('button,a')].filter(vis).map(e=>n(txt(e))).filter(Boolean):[];
 const h1=main.querySelector('h1');const titulo=h1&&vis(h1)?n(h1.innerText):'';
 // textos con letra propia (no contenedores)
 const textos=[];for(const e of main.querySelectorAll('p,h1,h2,h3,h4,small,span,b,strong,label,legend,dt,dd,div')){
   if(!vis(e)||e.closest('table,svg,select,option,textarea,[contenteditable],.wg,[data-wg],button,a.btn,[role=tab]'))continue;
   const propio=[...e.childNodes].filter(c=>c.nodeType===3).map(c=>c.textContent).join(' ').replace(/\s+/g,' ').trim();
   if(propio.length<4||/^[\d\s.,:%$€US\-+()\/]+$/.test(propio))continue;
   textos.push({t:propio,k:n(propio),tag:e.tagName,rep:repetido(e),h1:e===h1,en:donde(e)});}
 return {titulo,botones,arriba,textos,ruta:location.pathname,ancho:innerWidth,
   desborde:document.documentElement.scrollWidth>innerWidth+1};
}"""

# Nombres de botones que se repiten a propósito en todo el ERP (decisiones del usuario o patrones comunes).
GLOBAL_OK={'editar','cerrar','cancelar','descargar','ver','×','ver mas','quitar','limpiar','agregar','siguiente','anterior','mas opciones','abrir'}

def hallar(d):
    out=[]
    if not d:return out
    ruta=d['ruta']
    # 1. botones repetidos fuera de estructuras repetidas
    vistos={}
    for b in d['botones']:
        if b['rep']:continue
        vistos.setdefault(b['k'],[]).append(b)
    for k,l in vistos.items():
        # cada tabla o sección con su propia herramienta («Columnas», «Agregar manual» de cada tabla) no es redundancia
        if len({x['en'] for x in l})==len(l) and all(x['en'] for x in l):continue
        if len(l)>=2 and k not in GLOBAL_OK:
            out.append(('boton-repetido',l[0]['t'],f"{len(l)} veces · en: "+' / '.join(sorted({x['en'] or '—' for x in l}))))
    # 2. igual a la barra de arriba
    for k,l in vistos.items():
        if k in d['arriba'] and k not in GLOBAL_OK and len(k)>2:
            out.append(('igual-arriba',l[0]['t'],'ya está en la barra de arriba'))
    # 3. título repetido
    if d['titulo']:
        for t in d['textos']:
            if not t['h1'] and t['k']==d['titulo'] and not t['rep']:
                out.append(('titulo-repetido',t['t'],f"<{t['tag'].lower()}> en «{t['en'] or '—'}»"))
    # 4. textos repetidos (frases)
    frases={}
    for t in d['textos']:
        if t['rep'] or len(t['k'])<12:continue
        frases.setdefault(t['k'],[]).append(t)
    for k,l in frases.items():
        if len(l)>=2:out.append(('texto-repetido',l[0]['t'][:90],f"{len(l)} veces"))
    # 5. rótulo igual al título de su sección
    for t in d['textos']:
        if t['tag'] in ('SMALL','P','SPAN','LABEL') and t['en'] and norm(t['en'])==t['k'] and not t['rep']:
            out.append(('etiqueta-titulo',t['t'],f"repite el título de «{t['en']}»"))
    # sin duplicados exactos
    return sorted(set((ruta,)+x for x in out))

def entrar(br,u,w,h):
    limpiar();ctx=br.new_context(viewport={'width':w,'height':h},service_workers='block');pg=ctx.new_page()
    pg.errs=[];pg.on('pageerror',lambda e:pg.errs.append(str(e)))
    pg.goto(B+'/entrar');pg.wait_for_timeout(1200)
    pg.locator('input').first.fill(u);pg.locator('input[type=password]').fill(P);pg.keyboard.press('Enter');pg.wait_for_timeout(3000)
    pg.evaluate("()=>{try{sessionStorage.setItem('agora.push.preguntado','1');sessionStorage.setItem('agora.bio.preguntado','1');localStorage.setItem('agora.instalar.no','1')}catch{}}")
    return pg

def main():
    permitidas=set(json.load(open(PERMITIDAS,encoding='utf-8'))) if os.path.exists(PERMITIDAS) else set()
    todos={};errores=[];vistas=0
    with sync_playwright() as p:
        br=p.chromium.launch(executable_path='/opt/pw-browsers/chromium',args=['--no-sandbox'])
        for u,rol in ROLES:
            for w,h,tam in TAMANOS:
                pg=entrar(br,u,w,h)
                pg.wait_for_selector('#ag-entrada',state='detached',timeout=25000);pg.wait_for_timeout(800)
                rutas=[SOLO] if SOLO else pg.evaluate("()=>window.AgoraUI?.rutas?.()||[]")
                for r in dict.fromkeys(rutas):
                    try:
                        pg.goto(B+r);pg.wait_for_selector('#ag-entrada',state='detached',timeout=25000);pg.wait_for_timeout(1800)
                        if pg.locator('#layer .scrim').count():pg.keyboard.press('Escape');pg.wait_for_timeout(300)
                        d=pg.evaluate(JS);vistas+=1
                    except Exception as e:
                        errores.append(f'{rol} {tam} {r}: no se pudo revisar ({str(e)[:80]})');continue
                    for x in hallar(d):todos.setdefault(x,set()).add(f'{rol} · {tam}')
                    if d and d['desborde']:todos.setdefault((r,'desborde','página más ancha que la pantalla',''),set()).add(f'{rol} · {tam}')
                if pg.errs:errores+= [f'{rol} {tam}: error en la página: {e[:120]}' for e in pg.errs[:3]]
                pg.context.close()
        br.close()
    nuevos=[];conocidos=[]
    for k in sorted(todos):
        ruta,tipo,texto=k[0],k[1],k[2]
        clave=f'{ruta}|{tipo}|{norm(texto)}';comodin=f'*|{tipo}|{norm(texto)}'
        (conocidos if clave in permitidas or comodin in permitidas else nuevos).append((k,sorted(todos[k]),clave))
    with open(INFORME,'w',encoding='utf-8') as f:
        f.write(f'# Redundancias · {time.strftime("%Y-%m-%d %H:%M")}\n\n{vistas} pantallas revisadas · {len(nuevos)} hallazgos nuevos · {len(conocidos)} ya decididos (permitidos)\n\n')
        for titulo,lista in (('Nuevos',nuevos),('Permitidos',conocidos)):
            f.write(f'## {titulo}\n\n')
            for (ruta,tipo,texto,det),quien,clave in lista:f.write(f'- `{ruta}` **{tipo}** «{texto}» · {det} · {", ".join(quien)}\n  `{clave}`\n')
            f.write('\n')
        if errores:f.write('## No se pudo revisar\n\n'+''.join(f'- {e}\n' for e in errores))
    print(f'{vistas} pantallas · {len(nuevos)} nuevos · {len(conocidos)} permitidos · informe: {INFORME}')
    for (ruta,tipo,texto,det),quien,_ in nuevos[:60]:print(f'NUEVO {ruta} {tipo} «{texto}» {det} [{", ".join(quien)}]')
    for e in errores:print('AVISO',e)
    sys.exit(1 if nuevos else 0)

if __name__=='__main__':main()
