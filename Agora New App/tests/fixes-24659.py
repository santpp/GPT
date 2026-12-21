#!/usr/bin/env python3
# © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt.
"""Agora New App 2.46.59 · Arreglos que salieron al poner en verde la regresión después de la refactorización:
1. Con un navegador automatizado no se abren solas las ventanas de avisos, acceso biométrico ni instalar (como el tutorial).
2. Las cifras del Inicio y el Dashboard piden el Dashboard con los mismos datos: una sola consulta a la cuenta.
3. «Editar Dashboard» va siempre dentro de los botones del módulo, después de «Descargar» (antes dependía de cuál llegaba primero).
4. Los íconos de las tarjetas de módulos del Inicio miden 30 px en el teléfono, también el de «Próximamente».
5. La entrada escalonada de los bloques sigue el orden en pantalla, no la tanda en que llegó cada dato.
6. /contactos/<id> en una pestaña nueva abre la ficha (antes la primera pantalla, que se descarta, se llevaba la ficha).
7. «Entraron hoy» ya no suma los contactos creados desde Ágora en días anteriores (salían los de ayer).
8. Al guardar costos o metas de un mes, las fórmulas y widgets de ese mes los ven al momento (antes, hasta 10 min después).
Requiere la API local en :8090 y la cuenta simulada. Uso: python3 tests/fixes-24659.py"""
import os
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'widgets-ui.py'),encoding='utf-8').read().split('adm=limpiar_datos()')[0])
from playwright.sync_api import sync_playwright
import json,subprocess,datetime as _dt
def _sql(q):return subprocess.run(['mysql','--socket=/tmp/mdb/run/mysql.sock','agora_erp','-N','-e',q],capture_output=True,text=True).stdout.strip()
# 7 · «Entraron hoy» y los creados desde Ágora
limpiar();adm=C('admin.asocim@agora.test');cid=adm.ws;guardado=_sql("select value from app_state where name='creados:1'")
ayer=(_dt.datetime.utcnow()-_dt.timedelta(days=2)).strftime('%Y-%m-%dT%H:%M:%SZ');ahora=int(__import__('time').time())
_sql("replace into app_state(name,value) values('creados:1','"+json.dumps([{'id':'zz-ayer-24659','name':'Creado Anteayer','email':None,'phone':None,'assignedTo':None,'dateAdded':ayer,'tags':[],'_t':ahora}])+"')")
try:
    st,d=adm.call(f'workspace/contacts?connectionId={cid}&since=hoy&tz=UTC');hoy={x['name'] for x in d.get('items',[])}
    ok(st==200 and 'Creado Anteayer' not in hoy,f'«Entraron hoy» no suma un contacto creado desde Ágora hace dos días ({st})')
    st,d=adm.call(f'workspace/contacts?connectionId={cid}&since=7d&tz=UTC')
    ok(st==200 and 'Creado Anteayer' in {x['name'] for x in d.get('items',[])},'«7 días» sí lo incluye')
finally:
    _sql("delete from app_state where name='creados:1'")
    if guardado:_sql("insert into app_state(name,value) values('creados:1','"+guardado.replace("'","''")+"')")
# 8 · costos del mes y widgets
limpiar();st,g=adm.call('workspace/board-month?period=2026-10');antes=(g or {}).get('settings') or {}
try:
    adm.call('workspace/metricas?periodo=2026-10&ids=mes.costos_fijos')
    adm.call('workspace/board-month?period=2026-10','POST',{**antes,'costItems':[{'concepto':'Prueba 24659','tipo':'fijo','monto':77},*(antes.get('costItems') or [])],'period':'2026-10'})
    v=adm.call('workspace/metricas?periodo=2026-10&ids=mes.costos_fijos')[1]['valores']['mes.costos_fijos']['valor']
    ok(v is not None and v>=77,f'los costos fijos guardados se ven al momento en las métricas de ese mes ({v})')
finally:
    adm.call('workspace/board-month?period=2026-10','POST',{**antes,'costItems':antes.get('costItems') or [],'period':'2026-10'})
with sync_playwright() as pw:
    br=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/opt/pw-browsers/chromium'),args=['--no-sandbox'])
    try:
        # 1 · ventanas que se abren solas
        pg=entrar(br,'ejecutivo1.asocim@agora.test',390,844);pg.goto(B+'/centro');pg.wait_for_timeout(5000)
        v=pg.evaluate("[...document.querySelectorAll('.push-prompt,.bio-prompt,.inst-ventana,.tour')].filter(e=>e.getClientRects().length).length")
        ok(v==0,f'teléfono automatizado: no se abren solas las ventanas de avisos, biometría, instalar ni tutorial ({v})')
        # 4 · íconos de 28 px (2.50.3)
        tam=pg.evaluate("[...new Set([...document.querySelectorAll('.mod-tiles .mod-tile-ic')].map(e=>Math.round(e.getBoundingClientRect().width)))]")
        ok(tam==[28],f'teléfono: todas las tarjetas de módulos del Inicio llevan el ícono de 28 px (2.50.3, del colega), también «Próximamente» ({tam})')
        ok(not pg.errs,f'teléfono: sin errores de la página {pg.errs[:2]}');pg.context.close()
        # 2 · una sola consulta del Dashboard
        pg=entrar(br,'admin.asocim@agora.test');pedidos=[]
        pg.on('request',lambda r:pedidos.append(r.url) if '/api/workspace/dashboard?' in r.url else None)
        pg.goto(B+'/tablero');pg.wait_for_timeout(7000)
        ok(len(pedidos)==1,f'el Dashboard y sus cifras comparten una sola consulta a la cuenta ({len(pedidos)} {[u.split("?")[-1] for u in pedidos]})')
        ok(all('includeUnassigned=1' in u for u in pedidos),'la consulta incluye «Leads entrantes sin asignar», igual que la pantalla del Dashboard')
        # 3 · orden de los botones del módulo
        for ruta in ('/tablero','/productos'):
            pg.goto(B+ruta);pg.wait_for_timeout(5000)
            b=pg.evaluate("(()=>{const e=document.querySelector('main#app [data-tg-editar]');if(!e)return null;const a=e.parentElement;return {acts:a.classList.contains('acts')&&!!a.closest('.mod-h'),orden:[...a.querySelectorAll(':scope > .btn,:scope > button')].map(x=>x.innerText.trim()).filter(Boolean)}})()")
            if b is None:print('INFO',ruta,'sin «Editar Dashboard» genérico');continue
            o=b['orden'];d=next((i for i,x in enumerate(o) if x=='Descargar'),-1);e=o.index('Editar Dashboard')
            ok(b['acts'] and (d<0 or d<e),f'{ruta}: «Editar Dashboard» va con los botones del módulo, después de «Descargar» ({o})')
        # 5 · entrada escalonada en el orden de la pantalla
        sec=[]
        for _ in range(2):
            pg.goto(B+'/oportunidades');pg.wait_for_timeout(5000)
            sec.append(pg.evaluate("[...document.querySelectorAll('main#app [data-arp-in=\"1\"]')].map(e=>e.style.getPropertyValue('--arp-i'))"))
        ok(sec[0]==sec[1] and [int(x) for x in sec[0]]==sorted(int(x) for x in sec[0]),f'la entrada escalonada sigue el orden de la pantalla y no cambia entre cargas ({sec[0][:8]})')
        pg.context.close()
        # 6 · /contactos/<id> en una pestaña nueva
        for w,h in ((1280,800),(390,844)):
            pg=entrar(br,'admin.asocim@agora.test',w,h);pg.goto(B+'/contactos/k1')
            try:pg.wait_for_selector('#contact-record .record-header h2',timeout=12000);nom=pg.inner_text('#contact-record .record-header h2')
            except Exception:nom=None
            ok(bool(nom),f'{w}px: /contactos/k1 en una pestaña nueva abre la ficha ({nom})')
            ok(not pg.errs,f'{w}px: sin errores de la página {pg.errs[:2]}');pg.context.close()
    finally:
        br.close()
print(n,'comprobaciones')
