#!/usr/bin/env python3
# © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt.
"""2.21.0 · Manual «Agora Digital App - ERP» (pedido del usuario: desde cero, con el formato del manual de Mobile).
Toma las capturas en el ERP local (datos de prueba inventados, subcuenta ASOCIM con la cuenta simulada) y arma el PDF
a partir de tools/manual/manual-erp.html. Uso, con la API local en :8090 (u otra: ERP=http://127.0.0.1:8091):
    python3 tools/make-manual.py [--pdf]
Antes, tools/manual/datos-demo.py deja ventas, convenios, gastos y reuniones inventados (modifica la base local: respáldala).
Deja las capturas en tools/manual/img/ y el PDF en manual-erp.pdf (se entrega aparte, no va en el ZIP)."""
import os,re,sys,time,datetime,json,urllib.request,http.cookiejar
from playwright.sync_api import sync_playwright
from PIL import Image
AQUI=os.path.dirname(os.path.abspath(__file__));RAIZ=os.path.dirname(AQUI)
IMG=os.path.join(AQUI,'manual','img');os.makedirs(IMG,exist_ok=True)
B=os.environ.get('ERP','http://127.0.0.1:8090');U='admin.asocim@agora.test';P='Agora-Pruebas-2026!'
VER=re.search(r"'version'=>'([\d.]+)'",open(os.path.join(RAIZ,'servidor/app/src/Controllers/Api.php'),encoding='utf-8').read()).group(1)
MESES=['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre']
hoy=datetime.date.today();FECHA=f'{MESES[hoy.month-1]} de {hoy.year}'
PROHIBIDO=re.compile(r'GoHighLevel|HighLevel|LeadConnector|\bGHL\b')
def reducir(ruta,ancho):
    im=Image.open(ruta).convert('RGB');im=im.resize((ancho,round(im.height*ancho/im.width)),Image.LANCZOS)
    im.quantize(colors=160,method=Image.MEDIANCUT,dither=Image.NONE).save(ruta,optimize=True)
def foto(pg,nombre,ancho=1400,el=None):
    pg.wait_for_timeout(900);ruta=os.path.join(IMG,nombre)
    txt=pg.inner_text('body')
    if PROHIBIDO.search(txt):sys.exit(f'La captura {nombre} muestra el nombre del proveedor')
    (el or pg).screenshot(path=ruta,animations='disabled');reducir(ruta,ancho);print('captura',nombre,os.path.getsize(ruta)//1024,'KB')
def contexto(br,w,h,tutorial=False):
    ctx=br.new_context(viewport={'width':w,'height':h},device_scale_factor=2,service_workers='block',locale='es-ES')
    # En una sesión automática el tutorial no se abre solo (tutorial.js); para la captura del tutorial se pide con agora.tutorial.auto.
    return ctx
def entrar(ctx):
    pg=ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.errs=errs
    pg.goto(B+'/entrar');pg.wait_for_timeout(1200);pg.locator('input').first.fill(U);pg.locator('input[type=password]').fill(P);pg.keyboard.press('Enter')
    pg.wait_for_url(lambda u:'/entrar' not in u,timeout=20000);pg.wait_for_selector('#ag-entrada',state='detached',timeout=25000)
    # 2.41.1 · sin la pregunta de avisos ni la de instalar (tapaban los clics de las capturas)
    pg.evaluate("()=>{try{sessionStorage.setItem('agora.push.preguntado','1');sessionStorage.setItem('agora.bio.preguntado','1');localStorage.setItem('agora.instalar.no','1')}catch{}}")
    return pg
def ir(pg,ruta,esperar=None):
    pg.goto(B+ruta);pg.wait_for_selector('#ag-entrada',state='detached',timeout=25000)
    if esperar:pg.wait_for_selector(esperar,timeout=20000)
    pg.wait_for_timeout(1500)
    for _ in range(3):
        if pg.locator('#layer .scrim').count():pg.keyboard.press('Escape');pg.wait_for_timeout(400)
def chat(pg,i):
    ir(pg,'/bandeja','[data-live-filter=all]');pg.click('[data-live-filter=all]');pg.wait_for_selector(f'[data-live-id="{i}"]')
    pg.locator(f'[data-live-id="{i}"]').first.click();pg.wait_for_selector('#live-lost',state='attached');pg.wait_for_timeout(1200)
def mas(pg):  # el «+» del chat
    pg.locator('#live-mas,[aria-label*="ás acciones"]').last.click();pg.wait_for_selector('#live-lost',state='visible')
with sync_playwright() as pw:
    br=pw.chromium.launch(executable_path='/opt/pw-browsers/chromium',args=['--no-sandbox'])
    errs=[]
    if '--pdf' not in sys.argv: # --pdf: solo rearma el documento con las capturas que ya hay
        # Entrada (sin sesión)
        ctx=contexto(br,1280,800);pg=ctx.new_page();pg.goto(B+'/entrar');pg.wait_for_selector('input[type=password]');pg.wait_for_timeout(1800);foto(pg,'01-entrar.png');pg.close()
        pg=entrar(ctx)
        ir(pg,'/centro');foto(pg,'02-inicio.png')
        # 2.41.1 · Menú de módulos (desplegable por defecto) y «Fijar menú lateral» en el menú de la cuenta
        pg.evaluate("()=>{try{localStorage.removeItem('agora_menuModo')}catch{}}")
        ir(pg,'/ventas','.tw');pg.mouse.move(5,795);pg.click('#b-start');pg.wait_for_selector('#mi-panel');pg.mouse.move(5,795);foto(pg,'02b-menu.png');pg.keyboard.press('Escape')
        pg.click('#b-acct');pg.wait_for_selector('.ap-fijar');foto(pg,'02c-usuario.png')
        # 2.44.0 · Ventana «Instala Ágora» (se simula el aviso del navegador: en una sesión automática solo sale con agora.instalar.auto)
        pg.evaluate("()=>{try{localStorage.removeItem('agora.instalar.no');localStorage.setItem('agora.instalar.auto','1');sessionStorage.removeItem('agora.instalar.preguntado')}catch{}}")
        pg.goto(B+'/centro');pg.wait_for_selector('#ag-entrada',state='detached',timeout=25000)
        pg.evaluate("()=>{const e=new Event('beforeinstallprompt',{cancelable:true});e.prompt=()=>{};e.userChoice=Promise.resolve({});dispatchEvent(e)}")
        pg.wait_for_selector('.inst-prompt',timeout=20000);foto(pg,'02d-instalar.png',900,pg.locator('.inst-prompt'));pg.keyboard.press('Escape')
        pg.evaluate("()=>{try{localStorage.setItem('agora.instalar.no','1');localStorage.removeItem('agora.instalar.auto')}catch{}}")
        # 2.41.1 · Personalizar → Módulos con un nombre propio (se guarda para la foto y se quita después)
        def pz_nombre(v):
            ir(pg,'/personalizar','.pz-tabs');pg.click('.pz-tabs [data-pz-tab="modulos"]');pg.wait_for_selector('[data-pz-nombre="nombres|ventas"]')
            pg.fill('[data-pz-nombre="nombres|ventas"]',v);pg.click('[data-pz-guardar]');pg.wait_for_timeout(1500)
        pz_nombre('Matrículas');ir(pg,'/personalizar','.pz-tabs');pg.click('.pz-tabs [data-pz-tab="modulos"]');pg.wait_for_selector('.pz-mods')
        pg.locator('.pz-mods').scroll_into_view_if_needed();pg.evaluate("scrollBy(0,-170)");foto(pg,'15-personalizar.png')
        pz_nombre('')
        ir(pg,'/comercial','#dashboard-body');foto(pg,'04-dashboard.png')
        chat(pg,'c0');mas(pg);foto(pg,'05-bandeja.png')
        ir(pg,'/contactos','.record-row');(pg.locator('[data-contact="k0"]') if pg.locator('[data-contact="k0"]').count() else pg.locator('.record-row').first).click()
        try:pg.wait_for_selector('#record-ops :is(.live-opportunity,.muted:not(:text("Cargando")))',timeout=12000)  # 2.42.0: con sus oportunidades
        except Exception:pass
        pg.wait_for_timeout(600);foto(pg,'07-contactos.png')
        ir(pg,'/oportunidades','.kanban');foto(pg,'08-oportunidades.png')
        ir(pg,'/tareas','.tw');foto(pg,'09-tareas.png')
        ir(pg,'/inicio');foto(pg,'10-gestion.png')
        ir(pg,'/ventas','.tw');foto(pg,'11-ventas.png')
        ir(pg,'/facturas');foto(pg,'12-facturas.png')
        ir(pg,'/contratos','tbody tr');foto(pg,'13-contratos.png')
        pg.locator('tbody tr').first.click();pg.wait_for_selector('[data-observacion] [data-act=observacion]',timeout=20000);pg.locator('[data-observacion]').scroll_into_view_if_needed();pg.evaluate("scrollBy(0,-90)")
        pg.locator('[data-observacion] [data-act=observacion]').click();pg.wait_for_selector('#layer [name=texto]');foto(pg,'13b-observacion.png');pg.keyboard.press('Escape')
        ir(pg,'/agenda');pg.get_by_text('Próximas',exact=True).first.click();foto(pg,'16-agenda.png')
        if os.path.exists(os.path.join(RAIZ,'fuente/app/finanzas.js')):pg.set_viewport_size({'width':1520,'height':950});ir(pg,'/gastos');foto(pg,'17-gastos.png');pg.set_viewport_size({'width':1280,'height':800})
        ir(pg,'/comercial','#dashboard-body');pg.locator('#b-notif').click();pg.wait_for_timeout(1200);foto(pg,'14-notificaciones.png')
        errs+=pg.errs;ctx.close()
        # Tutorial de la Bandeja (primera visita)
        ctx=contexto(br,1280,800,tutorial=True);pg=entrar(ctx);pg.evaluate("localStorage.setItem('agora.tutorial.auto','1')")
        ir(pg,'/bandeja');pg.wait_for_selector('#ag-tour .tour-card',timeout=20000);pg.locator('#ag-tour .tour-sig').click();pg.wait_for_timeout(700);foto(pg,'03-tutorial.png')
        errs+=pg.errs;ctx.close()
        # «Lead perdido» en el teléfono
        ctx=br.new_context(viewport={'width':390,'height':844},device_scale_factor=2,service_workers='block',locale='es-ES');pg=entrar(ctx)
        for boton,listo,nombre in (('#live-lost','.lost-form','06-perdido.png'),('#live-won','#layer form,.vf','06b-ganada.png')):
            chat(pg,'c3');mas(pg);pg.locator(boton).click();pg.wait_for_selector(listo);foto(pg,nombre,ancho=600)
        errs+=pg.errs;ctx.close()
    # PDF
    html=open(os.path.join(AQUI,'manual','manual-erp.html'),encoding='utf-8').read().replace('{{VERSION}}',VER).replace('{{FECHA}}',FECHA)
    tmp=os.path.join(AQUI,'manual','.manual-listo.html');open(tmp,'w',encoding='utf-8').write(html)
    pg=br.new_page();pg.goto('file://'+tmp);pg.wait_for_load_state('networkidle')
    pg.evaluate("Promise.all([...document.images].map(i=>i.complete?1:new Promise(r=>i.onload=i.onerror=r)))");pg.wait_for_timeout(800)
    rotas=pg.evaluate("[...document.images].filter(i=>!i.naturalWidth).map(i=>i.getAttribute('src'))")
    if rotas:sys.exit(f'Imágenes que no cargan: {rotas}')
    if PROHIBIDO.search(pg.inner_text('body')):sys.exit('El manual nombra al proveedor')
    salida=os.path.join(RAIZ,'public_html','assets','manual-erp.pdf') # 2.25.0: va en el paquete (Ayuda → Descargar el manual)
    pg.pdf(path=salida,format='A4',print_background=True,prefer_css_page_size=True,display_header_footer=True,header_template='<span></span>',
           footer_template='<div style="font:8px system-ui,sans-serif;color:#8a8f9c;width:100%;text-align:center">Agora Digital App - ERP · <span class="pageNumber"></span> de <span class="totalPages"></span></div>')
    os.remove(tmp);br.close()
    # 2.25.0 · El mismo manual dentro de la app (Ayuda): el artículo, con las capturas servidas desde assets/manual/erp/.
    import shutil
    dest=os.path.join(RAIZ,'public_html','assets','manual');os.makedirs(os.path.join(dest,'erp'),exist_ok=True)
    for f in os.listdir(IMG):
        if f.endswith('.png'):shutil.copy(os.path.join(IMG,f),os.path.join(dest,'erp',f))
    art=re.search(r'<article class="manual">(.*)</article>',html,re.S).group(1)
    art=art.replace('src="img/','src="/assets/manual/erp/').replace('src="../../public_html/assets/','src="/assets/')
    open(os.path.join(dest,'erp.html'),'w',encoding='utf-8').write('<!-- © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt. -->\n<!-- Generado por tools/make-manual.py: no lo edites a mano, edita tools/manual/manual-erp.html. -->\n'+art.strip()+'\n')
    print('Manual en la app: public_html/assets/manual/erp.html')
    print('PDF listo:',salida,os.path.getsize(salida)//1024,'KB · versión',VER)
    if errs:print('Errores de pantalla durante las capturas:',errs[:3])
