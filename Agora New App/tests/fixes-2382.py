#!/usr/bin/env python3
# © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt.
"""Agora New App 2.38.2 · Estado «Visto» del contrato (con aviso a quien lo lleva y a la administración), copias firmadas
(sin y con certificado) adjuntas por correo al cliente y al ejecutivo, pantalla de firma sin bloque de total ni candado,
confirmación animada y la app instalable (Android e iPhone) con avisos push.
Uso: python3 tests/fixes-2382.py   (deja capturas en el scratchpad)"""
import os
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'fixes-2370.py'),encoding='utf-8').read().split('creados=[]')[0])
FAKE='http://127.0.0.1:8099'
def fake(path):
    with urllib.request.urlopen(urllib.request.Request(FAKE+path,headers={'Authorization':'Bearer pit-prueba'})) as x:return json.loads(x.read())
canal_antes=db("select data from agora_settings where tenant_id=0 and setting_key='correo.canal'")
creados=[]
try:
    limpiar();a=C(A)
    db(f"delete from agora_settings where tenant_id={T} and setting_key='contratos.plantilla'")
    db(f"insert into agora_settings(tenant_id,setting_key,data) values({T},'contratos.plantilla','{{\"id\":\"asocim\",\"datos\":{{}}}}')")
    db("update agora_settings set data='{\"connectionId\":1,\"codigoAlEntrar\":false}' where tenant_id=0 and setting_key='correo.canal'")
    uid_admin=int(db(f"select id from agora_users where email='{A}'"));uid_sup=int(db("select id from agora_users where email='supervisor.asocim@agora.test'"))
    cli={'nombre':'Lucía Rivas','cedula':'V-22333444','telefono':'+58 414 5556677','correo':'lucia.rivas@example.test'}
    st,r=a.call('contratos','POST',{'cliente':cli,'curso':{'cuota_mensual':'90','meses':3,'mes_inicio':'2027-01','cuotas_por_mes':1}});U=r['uid'];creados.append(U)
    st,r=a.call(f'contratos/{U}/enviar','POST',{});tok=r['enlace'].split('#')[1]
    fila=lambda:next(x for x in a.call('contratos')[1]['contratos'] if x['uid']==U)
    ok(fila()['estado']=='ENVIADO' and fila()['visto'] is None,'recién enviado: «Enviado», todavía sin ver')
    # ---- Visto
    st,b=publico('sign?token='+tok);ok(st==200,'el cliente abre el enlace')
    f=fila();ok(f['visto'] and f['estado']=='ENVIADO',f'la lista lo marca «Visto» ({f["visto"]})')
    st,d=a.call(f'contratos/{U}');ok(d['visto']['version']==d['version'],'el detalle sabe cuándo lo abrió')
    nv=lambda u,t:int(db(f"select count(*) from agora_notifications where user_id={u} and tipo='{t}' and enlace='/contratos/{U}'") or 0)
    ok(nv(uid_admin,'convenio.visto')==1 and nv(uid_sup,'convenio.visto')==1,'avisa (campana y push) a quien lo creó y a la administración')
    publico('sign?token='+tok);ok(nv(uid_admin,'convenio.visto')==1,'abrirlo otra vez no repite el aviso')
    # ---- Firma y copias por correo
    antes=len(fake('/__sent')['sent'])
    st,b=publico('sign',{'token':tok,'name':'Lucía Rivas','accept':True,'firma':'data:image/png;base64,'+base64.b64encode(png()).decode()});res=json.loads(b)
    ok(st==200 and res.get('copias',{}).get('cliente') is True,f'firma y responde que el cliente recibió las copias ({st} {res.get("copias")})')
    nuevos=fake('/__sent')['sent'][antes:];con=[m for m in nuevos if m.get('attachments')]
    ok(len(con)==2,f'salen dos correos con adjuntos: cliente y ejecutivo ({len(con)} de {len(nuevos)})')
    adj=con[0]['attachments'] if con else []
    ok(len(adj)==2 and any('copia=documento' in u for u in adj) and any('con-certificado' in u for u in adj),'cada correo lleva las dos copias: firmada y con certificado')
    ok(all(c.get('attachments')==adj for c in con),'cliente y ejecutivo reciben los mismos archivos')
    ok(any('Lucía' in (c.get('message') or '') and 'Hola' in (c.get('message') or '') for c in con),'el del cliente le habla al cliente')
    dd=json.loads(db(f"select data from agora_records where kind='contract' and uid='{U}'"))
    ok(dd['copias']['cliente']['enviado'] and dd['copias']['ejecutivo']['enviado'] and dd['copias']['ejecutivo']['correo']==A,'el contrato guarda a quién le llegaron las copias')
    ok(nv(uid_admin,'convenio.firmado')==1 and nv(uid_sup,'convenio.firmado')==1,'avisa la firma a quien lo creó y a la administración')
    def bajar(u):
        u=u.replace('http://127.0.0.1:8090',B)
        with urllib.request.urlopen(u) as x:return x.status,x.headers.get('Content-Type'),x.read()
    s1,t1,p1=bajar(next(u for u in adj if 'copia=documento' in u));s2,t2,p2=bajar(next(u for u in adj if 'con-certificado' in u))
    x1,_=pdf_txt(p1);x2,_=pdf_txt(p2)
    ok(s1==200 and 'pdf' in t1 and 'Certificado de firma' not in x1 and 'Firmado electrónicamente' in x1,'el adjunto «firmado» es el documento firmado, sin el certificado')
    ok(s2==200 and 'Certificado de firma electrónica' in x2,'el adjunto «con certificado» lleva la hoja del certificado')
    st,d=a.call(f'contratos/{U}');ok(d['estado']=='FIRMADO' and d['copias']['cliente']['enviado'],'el detalle muestra que el cliente recibió las copias')
    # ---- Pantallas
    st,r=a.call('contratos','POST',{'cliente':cli,'curso':{'cuota_mensual':'90','meses':3,'mes_inicio':'2027-01','cuotas_por_mes':1}});U2=r['uid'];creados.append(U2)
    st,r=a.call(f'contratos/{U2}/enviar','POST',{});tok2=r['enlace'].split('#')[1]
    with sync_playwright() as p:
        br=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/opt/pw-browsers/chromium'),args=['--no-sandbox'])
        errs=[]
        for w,h,nom in [(390,844,'firma-movil'),(1280,800,'firma-escritorio')]:
            m=br.new_context(viewport={'width':w,'height':h},has_touch=w<500,device_scale_factor=2,service_workers='block').new_page();m.on('pageerror',lambda e:errs.append(str(e)))
            m.goto(B+'/firmar.html#'+tok2);m.wait_for_timeout(1800)
            ok(m.locator('.total').count()==0 and m.locator('.seguro svg').count()==0 and m.locator('.seguro').inner_text()=='Firma segura',f'{w}px: sin bloque de total ni candado')
            ok(m.locator('#datos').inner_text().startswith('Cuota mensual'),f'{w}px: la cuota va como un dato más del resumen')
            ok(m.evaluate('document.documentElement.scrollWidth')<=w,f'{w}px: sin desborde')
            m.screenshot(path=SP+nom+'.png',full_page=True)
        m.set_viewport_size({'width':390,'height':844});m.reload();m.wait_for_timeout(1800)
        m.fill('[name=name]','Lucía Rivas');cv=m.locator('#lienzo');cv.scroll_into_view_if_needed();bb=cv.bounding_box()
        m.mouse.move(bb['x']+30,bb['y']+110);m.mouse.down()
        for i in range(30):m.mouse.move(bb['x']+30+i*8,bb['y']+110-(i%6)*9)
        m.mouse.up();m.check('[name=accept]');m.locator('#firmarBtn').click();m.wait_for_timeout(250)
        an=m.evaluate("[getComputedStyle(document.querySelector('#fin')).animationName,getComputedStyle(document.querySelector('#finIco path')).animationName,getComputedStyle(document.querySelector('#finTit')).animationName]")
        ok(an==['lgPop','lnDraw','lgRise'],f'confirmación animada con las animaciones del ERP ({an})')
        m.screenshot(path=SP+'firma-anim.png');m.wait_for_timeout(1800)
        ok('Convenio firmado' in m.locator('#finTit').inner_text() and 'Lucía Rivas' in m.locator('#finDatos').inner_text() and 'Copias' not in m.locator('#fin').inner_text(),'dice quién firmó y cuándo, sin hablar de «copias»')
        ok(m.locator('#finPdf').is_visible() and m.locator('#finDoc').is_visible() and 'copia=documento' in m.locator('#finDoc').get_attribute('href'),'con las dos descargas: con certificado y solo el documento')
        ok(m.evaluate("getComputedStyle(document.querySelector('#fin')).borderRadius")=='10px','sin redondos grandes')
        m.screenshot(path=SP+'firma-lista.png',full_page=True)
        ok(not errs,f'sin errores en la página de firma ({errs[:1]})')
        # ---- Contratos: estado en la lista (ejecutivo y subcuenta)
        st,r=a.call('contratos','POST',{'cliente':cli,'curso':{'cuota_mensual':'90','meses':3,'mes_inicio':'2027-01','cuotas_por_mes':1}});U3=r['uid'];creados.append(U3)
        st,r=a.call(f'contratos/{U3}/enviar','POST',{});publico('sign?token='+r['enlace'].split('#')[1])
        limpiar();pg=entrar(br,A);pg.goto(B+'/contratos');pg.wait_for_selector('main .ct-est',timeout=15000);pg.wait_for_timeout(800)
        txt=pg.locator('main').inner_text()
        ok('Visto' in txt and 'Firmado' in txt,'la lista de Contratos muestra «Visto» y «Firmado»')
        ok(pg.locator('.ct-est.ct-visto').count()>=1 and pg.locator('main .sc').count()==0,'los estados van con su marca de color, sin píldoras')
        pg.click('[data-seg="estado"] [data-v="VISTO"]');pg.wait_for_timeout(700)
        est=pg.locator('#region .ct-est').all_inner_texts()
        ok(est and all(x.strip()=='Visto' for x in est),f'el filtro «Vistos» deja solo los vistos ({len(est)})')
        pg.screenshot(path=SP+'contratos-lista.png')
        pg.goto(B+f'/contratos/{U3}');pg.wait_for_timeout(2000)
        ok('abrió el enlace' in pg.locator('main').inner_text(),'el detalle dice cuándo lo abrió el cliente')
        ok(pg.locator('.ct-track span.on').count()==2 and 'Visto' in pg.locator('.ct-big').inner_text(),'la tarjeta Estado muestra «Visto» grande y el recorrido Enviado · Visto · Firmado')
        pg.screenshot(path=SP+'contrato-visto.png')
        pg.goto(B+f'/contratos/{U}');pg.wait_for_timeout(2000)
        ok('le llegaron al cliente por correo' in pg.locator('main').inner_text(),'el detalle del firmado dice que al cliente le llegó por correo')
        pg.context.close()
        # ---- App instalable con avisos
        m=br.new_context(viewport={'width':390,'height':844},has_touch=True).new_page();m.goto(B+'/');m.wait_for_timeout(2500)
        man=m.evaluate("fetch('/manifest.webmanifest').then(r=>r.json())")
        ok(man.get('display')=='standalone' and {'192x192','512x512'}<= {i['sizes'] for i in man['icons']} and any(i.get('purpose')=='maskable' for i in man['icons']),'manifiesto de app (pantalla completa, iconos 192/512 y adaptable de Android)')
        ok(m.evaluate("[...document.querySelectorAll('link[rel=apple-touch-icon],meta[name=apple-mobile-web-app-capable]')].length")==2,'iPhone: icono y modo app al añadir a la pantalla de inicio')
        ok(m.evaluate("navigator.serviceWorker.getRegistration().then(r=>!!r)"),'el service worker queda registrado (necesario para instalar y para avisos)')
        sw=m.evaluate("fetch('/sw.js').then(r=>r.text())")
        ok("addEventListener('push'" in sw and 'notificationclick' in sw,'el service worker muestra avisos push nativos y abre la pantalla al tocarlos')
        br.close()
finally:
    for u in creados:
        db(f"delete from agora_records where kind='contract' and uid='{u}'");db(f"delete from agora_signatures where contract_uid='{u}'");db(f"delete from agora_notifications where enlace='/contratos/{u}'")
    db(f"delete from agora_settings where tenant_id={T} and setting_key='contratos.plantilla'")
    if pl_antes:db(f"insert into agora_settings(tenant_id,setting_key,data) values({T},'contratos.plantilla','{pl_antes}')")
    db(f"update agora_settings set data='{canal_antes}' where tenant_id=0 and setting_key='correo.canal'")
    db('delete from agora_rate_limits')
print(n,'comprobaciones')
