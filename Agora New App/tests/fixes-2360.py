#!/usr/bin/env python3
# © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt.
"""Agora New App 2.36.0 · Contratos dentro de Ágora con el motor de ASOCIM.
Reglas de cálculo del motor inicial, PDF con el diseño del convenio (sin Python en el servidor), «Nuevo convenio» en Ágora
(ya no lleva a contratos.agoradigital.app), envío, enlace del cliente con firma dibujada y PDF firmado.
Uso: python3 tests/fixes-2360.py"""
import os,subprocess,json,base64,struct,zlib,urllib.request,tempfile
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'widgets-ui.py'),encoding='utf-8').read().split('adm=limpiar_datos()')[0])
from playwright.sync_api import sync_playwright
def db(sql):return subprocess.run(['mysql','--socket=/tmp/mdb/run/mysql.sock','agora_erp','-N','-e',sql],capture_output=True,text=True).stdout.strip()
def texto(pdf):
    f=tempfile.NamedTemporaryFile(suffix='.pdf',delete=False);f.write(pdf);f.close()
    r=subprocess.run(['pdftotext','-layout',f.name,'-'],capture_output=True,text=True).stdout;os.unlink(f.name);return r
def png(w=320,h=100):
    raw=b''.join(b'\x00'+b''.join((b'\x10\x15\x3f\xff' if abs(y-50-int(30*__import__('math').sin(x/20)))<3 else b'\x00\x00\x00\x00') for x in range(w)) for y in range(h))
    ch=lambda t,d:struct.pack('>I',len(d))+t+d+struct.pack('>I',zlib.crc32(t+d)&0xffffffff)
    return b'\x89PNG\r\n\x1a\n'+ch(b'IHDR',struct.pack('>IIBBBBB',w,h,8,6,0,0,0))+ch(b'IDAT',zlib.compress(raw))+ch(b'IEND',b'')
def crudo(c,path):
    csrf=next((k.value for k in c.cj if k.name=='agora_csrf'),'');h={'X-CSRF-Token':csrf}
    if c.ws:h['X-Workspace-ID']=str(c.ws)
    try:
        with c.op.open(urllib.request.Request(B+'/api/'+path,headers=h)) as x:return x.status,x.read(),dict(x.headers)
    except urllib.error.HTTPError as e:return e.code,e.read(),{}
import http.cookiejar
_pj=http.cookiejar.CookieJar();_po=urllib.request.build_opener(urllib.request.HTTPCookieProcessor(_pj))
def publico(path,body=None):
    h={'Content-Type':'application/json'}
    if body is not None:
        with _po.open(B+'/api/session/csrf') as x:h['X-CSRF-Token']=json.loads(x.read())['csrf']
    r=urllib.request.Request(B+'/api/'+path,data=json.dumps(body).encode() if body is not None else None,method='POST' if body is not None else 'GET',headers=h)
    try:
        with _po.open(r) as x:return x.status,x.read()
    except urllib.error.HTTPError as e:return e.code,e.read()
A='admin.asocim@agora.test';T=int(db(f"select local_tenant_id from agora_users where email='{A}'"))
creados=[]
try:
    db('delete from agora_rate_limits')
    a=C(A)
    # Reglas del motor inicial
    st,k=a.call('contratos/calculo','POST',{'cuota':'105.55','meses':2,'anio':2027,'mes':2,'cuotas_por_mes':2})
    ok(st==200 and [q['vencimiento'] for q in k['cuotas']]==['2027-02-15','2027-02-28','2027-03-15','2027-03-30'],f'2 cuotas: el 15 y el 30 (en febrero, el último día) ({st} {[q["vencimiento"] for q in k.get("cuotas",[])]})')
    ok([q['monto'] for q in k['cuotas']][:2]==['52.77','52.78'] and k['precio_curso']=='211.10','la última parte del mes se queda con el redondeo; precio = cuota × meses')
    st,k=a.call('contratos/calculo','POST',{'cuota':'100','meses':1,'anio':2027,'mes':1,'cuotas_por_mes':4})
    ok([q['vencimiento'][-2:] for q in k['cuotas']]==['01','08','15','22'],f'4 cuotas: los cuatro primeros viernes ({[q["vencimiento"] for q in k.get("cuotas",[])]})')
    st,k=a.call('contratos/calculo','POST',{'cuota':'100','meses':1,'anio':2027,'mes':1,'cuotas_por_mes':4,'viernes':[2,3,4,5]})
    ok([q['vencimiento'][-2:] for q in k['cuotas']]==['08','15','22','29'],'4 cuotas: los viernes elegidos (2.º a 5.º)')
    st,k=a.call('contratos/calculo','POST',{'cuota':'100','meses':3,'anio':2027,'mes':1,'cuotas_por_mes':1,'descuento':'10','cargos':[{'concepto':'Inscripción','monto':'20'}]})
    ok(k['cuotas'][0]['monto']=='90.00' and k['cuotas'][1]['monto']=='100.00' and k['total_a_pagar']=='310.00' and k['cuotas'][0]['vencimiento']=='2027-01-30',f'1 cuota el 30, descuento en la primera e inscripción en el total ({k.get("total_a_pagar")})')
    st,_=a.call('contratos/calculo','POST',{'cuota':'100','meses':21,'anio':2027,'mes':1,'cuotas_por_mes':1})
    ok(st==422,f'más de 20 meses se rechaza ({st})')
    # Crear
    st,d=a.call('contratos','POST',{'cliente':{'nombre':'Yuly Eunice Navas Callaspo','cedula':'V-14.943.155','telefono':'+58 414 1234567','correo':'yuly.prueba@example.test'},
        'curso':{'cuota_mensual':'105','meses':12,'mes_inicio':'2027-01','cuotas_por_mes':2,'inscripcion':'20','descuento':'0'},'observaciones':'Prueba 2.36.0'})
    ok(st==200 and d.get('uid'),f'«Nuevo convenio» crea el borrador en Ágora ({st} {d})');U=d['uid'];creados.append(U)
    st,d=a.call(f'contratos/{U}')
    ok(d.get('formato')=='asocim' and d['calculo']['cargos'][0]['concepto']=='Inscripción' and d['calculo']['total_a_pagar']=='1280.00',f'el borrador queda con el formato de ASOCIM e inscripción ({d.get("calculo",{}).get("total_a_pagar")})')
    st,pdf,hd=crudo(a,f'contratos/{U}/pdf/previa')
    t=texto(pdf)
    ok(st==200 and pdf[:5]==b'%PDF-' and 'SAMEORIGIN' in hd.get('X-Frame-Options',''),f'vista previa en PDF ({st}, se puede ver dentro de Ágora)')
    ok('YULY EUNICE NAVAS CALLASPO' in t and '14943155' in t and 'doce (12) meses' in t and '1.260' in t and '$105' in t.replace(' ',''),'el PDF lleva los datos del alumno y del curso')
    ok('CLÁUSULA 10' in t and 'ANEXO ÚNICO' in t and 'Firma y Sello Dir. Ventas' in t and 'Enero' in t and 'Diciembre' in t and 'October' not in t,'cláusulas, cierre, anexo y meses en español')
    ok(t.count('Firma')>=4,'tres lugares de firma del cliente más la de ASOCIM')
    # Enviar y firmar
    st,r=a.call(f'contratos/{U}/enviar','POST',{})
    ok(st==200 and '/firmar.html#' in r.get('enlace',''),f'enviar genera el enlace de firma ({st} {r.get("message","")[:60]})')
    tok=r['enlace'].split('#')[1]
    st,b=publico('sign?token='+tok);g=json.loads(b)
    ok(st==200 and g['convenio']['formato']=='asocim' and g['convenio']['meses']==12 and g['convenio']['modalidad']=='2 Cuotas Mensuales',f'el enlace muestra el resumen del convenio ({st})')
    st,b=publico('sign/pdf?token='+tok)
    ok(st==200 and b[:5]==b'%PDF-' and 'Admin' in texto(b),'el cliente ve el PDF completo; en «POR ASOCIM» va quien lo envió')
    st,b=publico('sign',{'token':tok,'name':'Yuly Navas','accept':True})
    ok(st==422,f'sin firma dibujada no se firma ({st})')
    st,b=publico('sign',{'token':tok,'name':'Yuly Navas','accept':True,'firma':'data:image/png;base64,'+base64.b64encode(b'no es png').decode()})
    ok(st==422,f'una imagen que no es PNG se rechaza ({st})')
    st,b=publico('sign',{'token':tok,'name':'Yuly Navas','accept':True,'firma':'data:image/png;base64,'+base64.b64encode(png()).decode()})
    ok(st==200,f'con la firma dibujada queda firmado ({st} {b[:80]})')
    st,d=a.call(f'contratos/{U}')
    ok(d['estado']=='FIRMADO' and d['signature'].get('conImagen') and 'imagen' not in d['signature'],'el detalle dice que hay firma, sin mandar la imagen')
    st,pdf,_=crudo(a,f'contratos/{U}/pdf/firmado');t=texto(pdf)
    ok(st==200 and 'Firmado electrónicamente por Yuly Navas' in t,'el PDF firmado lleva la firma y la fecha')
    st,b=publico('sign?token='+tok)
    ok(st==410,f'el enlace no sirve dos veces ({st})')
    # Permisos
    vaciar=lambda:None
    db('delete from agora_rate_limits');cq=C('consulta.asocim@agora.test')
    st,_=cq.call('contratos','POST',{'cliente':{'nombre':'X','cedula':'1','correo':'x@example.test'},'curso':{'cuota_mensual':'10','meses':1,'mes_inicio':'2027-01','cuotas_por_mes':1}})
    ok(st==403,f'consulta no crea convenios ({st})')
    # Pantalla
    src=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','public_html','assets','agora-app.js'),encoding='utf-8').read()
    ok('contratos.agoradigital.app' not in src and 'convenioDesdeVenta(body, r.venta)' in src,'ya no se manda a contratos.agoradigital.app; al registrar una venta se ofrece el convenio')
    with sync_playwright() as p:
        br=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/opt/pw-browsers/chromium'),args=['--no-sandbox'])
        db('delete from agora_rate_limits')
        pg=br.new_context(viewport={'width':1280,'height':800},service_workers='block').new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
        pg.goto(B+'/entrar');pg.wait_for_timeout(1200);pg.locator('input').first.fill(A);pg.locator('input[type=password]').fill(P);pg.keyboard.press('Enter');pg.wait_for_timeout(3500)
        pg.goto(B+'/contratos/nuevo');pg.wait_for_timeout(2500)
        pg.click('[data-nv-mano]');pg.wait_for_timeout(500)
        f=pg.locator('[data-form="nuevo"]')
        for cn,v in [('nombre','Pedro Pérez'),('cedula','V-20111222'),('correo','pedro.prueba@example.test'),('telefono','+58 412 0000000'),('cuota','80'),('meses','6'),('inscripcion','15')]:f.locator(f'[name="{cn}"]').fill(v)
        pg.locator('[data-seg="cpm"] [data-v="4"]').click();pg.wait_for_timeout(700)
        ok(pg.locator('[name="viernes"]').count()==5,'con 4 cuotas aparecen los viernes del mes')
        pg.wait_for_timeout(900)
        ok('$' in pg.locator('#nv-sum').inner_text() and '495' in pg.locator('#nv-sum').inner_text().replace('.','').replace(',',''),f'el resumen calcula en vivo con la inscripción ({pg.locator("#nv-sum").inner_text()[:60]!r})')
        pg.screenshot(path='/tmp/claude-0/-home-user-GPT/47d2de27-7ad9-51d6-885f-20e6833c2033/scratchpad/nv-form.png',full_page=True)
        f.locator('[type=submit]').click();pg.wait_for_timeout(2500)
        ok('/contratos/' in pg.url and 'nuevo' not in pg.url,f'«Crear convenio» lleva al detalle ({pg.url})');creados.append(pg.url.rstrip('/').split('/')[-1])
        ok(not errs,f'sin errores en la página ({errs[:1]})')
        # Firma desde el teléfono
        st,r=a.call(f'contratos/{creados[-1]}/enviar','POST',{});tok=r['enlace'].split('#')[1]
        m=br.new_context(viewport={'width':390,'height':844},has_touch=True,service_workers='block').new_page();m.on('pageerror',lambda e:errs.append(str(e)))
        m.goto(B+'/firmar.html#'+tok);m.wait_for_timeout(1800)
        ok('Pedro Pérez' in m.content() and m.locator('#ver').get_attribute('href').startswith('/api/sign/pdf'),'la página del cliente muestra el resumen y el PDF')
        m.fill('[name=name]','Pedro Pérez');m.check('[name=accept]');m.click('[type=submit]');m.wait_for_timeout(500)
        ok('Dibuja tu firma' in m.locator('#estado').inner_text(),'sin dibujar la firma, avisa')
        m.locator('#lienzo').scroll_into_view_if_needed();bb=m.locator('#lienzo').bounding_box() # 2.38.0: el recuadro queda más abajo
        m.mouse.move(bb['x']+30,bb['y']+120);m.mouse.down()
        for i in range(1,40):m.mouse.move(bb['x']+30+i*7,bb['y']+100+(i%7)*6)
        m.mouse.up()
        ok(m.evaluate('document.documentElement.scrollWidth')<=391,'sin desborde a 390 px')
        m.screenshot(path='/tmp/claude-0/-home-user-GPT/47d2de27-7ad9-51d6-885f-20e6833c2033/scratchpad/firmar-movil.png',full_page=True)
        m.click('[type=submit]');m.wait_for_timeout(2000)
        ok('quedó firmado' in m.locator('#finTit').inner_text(),f'el cliente firma desde el teléfono ({m.locator("#estado").inner_text()})') # 2.38.0: pantalla de éxito
        ok(db(f"select status from agora_records where kind='contract' and uid='{creados[-1]}'")=='FIRMADO','el convenio queda firmado')
        br.close()
finally:
    for u in creados:db(f"delete from agora_records where kind='contract' and uid='{u}'");db(f"delete from agora_signatures where contract_uid='{u}'")
    db('delete from agora_rate_limits')
print(n,'comprobaciones')
