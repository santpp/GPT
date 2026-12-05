#!/usr/bin/env python3
# © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt.
"""Agora New App 2.37.0 · Plantilla de contrato por subcuenta (ASOCIM, IESO), logo de la subcuenta en la firma y en el PDF,
«Powered by Ágora Digital» en la página de firma y filtro general por ejecutivo en el Dashboard.
Uso: python3 tests/fixes-2370.py   (deja capturas en el scratchpad)"""
import os,subprocess,json,base64,struct,zlib,urllib.request,tempfile,time
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'widgets-ui.py'),encoding='utf-8').read().split('adm=limpiar_datos()')[0])
from playwright.sync_api import sync_playwright
SP='/tmp/claude-0/-home-user-GPT/47d2de27-7ad9-51d6-885f-20e6833c2033/scratchpad/'
RAIZ=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..')
def db(sql):return subprocess.run(['mysql','--socket=/tmp/mdb/run/mysql.sock','agora_erp','-N','-e',sql],capture_output=True,text=True).stdout.strip()
def pdf_txt(pdf):
    f=tempfile.NamedTemporaryFile(suffix='.pdf',delete=False);f.write(pdf);f.close()
    t=subprocess.run(['pdftotext','-layout',f.name,'-'],capture_output=True,text=True).stdout
    im=subprocess.run(['pdfimages','-list',f.name],capture_output=True,text=True).stdout;os.unlink(f.name);return t,im
def png(w=320,h=100,color=b'\x10\x15\x3f\xff',lleno=False):
    raw=b''.join(b'\x00'+b''.join((color if lleno or abs(y-h//2-int(h*0.3*__import__('math').sin(x/20)))<3 else b'\x00\x00\x00\x00') for x in range(w)) for y in range(h))
    ch=lambda t,d:struct.pack('>I',len(d))+t+d+struct.pack('>I',zlib.crc32(t+d)&0xffffffff)
    return b'\x89PNG\r\n\x1a\n'+ch(b'IHDR',struct.pack('>IIBBBBB',w,h,8,6,0,0,0))+ch(b'IDAT',zlib.compress(raw))+ch(b'IEND',b'')
def crudo(c,path):
    csrf=next((k.value for k in c.cj if k.name=='agora_csrf'),'');h={'X-CSRF-Token':csrf}
    if c.ws:h['X-Workspace-ID']=str(c.ws)
    try:
        with c.op.open(urllib.request.Request(B+'/api/'+path,headers=h)) as x:return x.status,x.read()
    except urllib.error.HTTPError as e:return e.code,e.read()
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
pl_antes=db(f"select data from agora_settings where tenant_id={T} and setting_key='contratos.plantilla'")
num_antes=db(f"select data from agora_settings where tenant_id={T} and setting_key='contratos.numero'")
logo_antes=db(f"select coalesce(logo,'') from agora_tenants where id={T}")
LOGO=png(200,80,b'\xc0\x20\x40\xff',True);LOGO_URL='data:image/png;base64,'+base64.b64encode(LOGO).decode()
creados=[]
try:
    limpiar();du=C('duena@example.test','Clave-Local-2026!')
    # ---- Plantilla por subcuenta (Agencia)
    st,g=du.call(f'agency/accounts/modulos?id={T}')
    ok(st==200 and {x['id'] for x in g.get('plantillas',[])}>={'asocim','ieso'} and (g.get('plantilla') or {}).get('id')=='asocim',f'Agencia ve las plantillas (ASOCIM, IESO) y la de la subcuenta ({st} {g.get("plantilla")})')
    st,r=du.call('agency/accounts/modulos','PUT',{'id':T,'apagados':[],'plantilla':None})
    ok(st==422 and 'plantilla' in r.get('error',''),f'Contratos encendido sin plantilla no se guarda ({st} {r.get("error")})')
    st,r=du.call('agency/accounts/modulos','PUT',{'id':T,'apagados':[],'plantilla':{'id':'otra'}})
    ok(st==422,f'una plantilla que no existe se rechaza ({st})')
    st,r=du.call('agency/accounts/modulos','PUT',{'id':T,'apagados':[],'plantilla':{'id':'ieso','datos':{'registro_fecha':'12/03/2024','registro_numero':'45','registro_tomo':'12-A'}}})
    ok(st==200 and r.get('plantilla',{}).get('id')=='ieso' and r['plantilla']['datos']['registro_tomo']=='12-A',f'la agencia elige IESO con sus datos de registro ({st})')
    limpiar();a=C(A)
    st,r=a.call('agency/accounts/modulos','PUT',{'id':T,'apagados':[],'plantilla':{'id':'asocim'}})
    ok(st==403,f'solo los dueños eligen la plantilla ({st})')
    st,br_=a.call('workspace/branding');ok(br_.get('plantillaContrato')=='ieso','la subcuenta sabe qué plantilla usa')
    db(f"update agora_tenants set logo='{LOGO_URL}' where id={T}")
    # ---- Contrato de IESO
    cli={'nombre':'María Pérez','cedula':'V-12345678','telefono':'+58 414 1112233','correo':'maria.ieso@example.test'}
    st,r=a.call('contratos','POST',{'cliente':cli,'ieso':{'cuota':'10','afiliacion':'10','inicio':'2027-01-31'}})
    ok(st==422 and 'plan' in r.get('error',''),f'sin plan no se crea ({st} {r.get("error")})')
    st,r=a.call('contratos','POST',{'cliente':cli,'ieso':{'plan':'familiar','afiliados':[{'nombre':'José','cedula':''}],'cuota':'10','afiliacion':'10','inicio':'2027-01-31'}})
    ok(st==422,f'un afiliado sin cédula se rechaza ({st})')
    st,r=a.call('contratos','POST',{'cliente':cli,'ieso':{'plan':'familiar','afiliados':[{'nombre':'A','cedula':'1'}]*4,'cuota':'10','afiliacion':'10','inicio':'2027-01-31'}})
    ok(st==422,f'más de 3 afiliados se rechaza ({st})')
    st,r=a.call('contratos','POST',{'cliente':cli,'ieso':{'plan':'familiar','afiliados':[{'nombre':'José Pérez','cedula':'V-30111222'},{'nombre':'Ana Pérez','cedula':'V-31222333'}],'cuota':'10','afiliacion':'10','inicio':'2027-01-31'},'observaciones':'Prueba 2.37.0'})
    ok(st==200 and r.get('uid'),f'se crea el contrato de afiliación ({st} {r})');U=r['uid'];creados.append(U)
    st,d=a.call(f'contratos/{U}')
    q=d['calculo']['cuotas']
    ok(d.get('formato')=='ieso' and d['ieso']['plan']=='familiar' and len(d['ieso']['afiliados'])==2 and d['ieso']['empresa']['registro_numero']=='45','queda con el formato de IESO, el plan, los afiliados y los datos de registro')
    ok(len(q)==12 and q[0]['vencimiento']=='2027-01-31' and q[1]['vencimiento']=='2027-02-28' and d['calculo']['total_a_pagar']=='130.00',f'12 cuotas el mismo día de cada mes (en febrero, el último) y total = afiliación + 12 cuotas ({d["calculo"]["total_a_pagar"]})')
    ok(len(d['ieso']['numero'])==4 and d['ieso']['numero'].isdigit(),f'el número de contrato se asigna solo ({d["ieso"]["numero"]})')
    st,pdf=crudo(a,f'contratos/{U}/pdf/previa');t,im=pdf_txt(pdf)
    ok(st==200 and pdf[:5]==b'%PDF-','vista previa del contrato en PDF')
    for frase in ['CONTRATO DE AFILIACIÓN PARA EL PROGRAMA','Plan Familiar','MARÍA PÉREZ','JOSÉ PÉREZ','V-31222333','12/03/2024','Tomo 12-A','USD 130,00','12 cuotas mensuales de USD 10,00','diez dólares estadounidenses','EXCLUSIONES DEL PLAN','Por el afiliado','Por IESO']:
        ok(frase in t,f'el PDF dice «{frase}»')
    ok('Falta el texto de la página 2' in t,'el PDF marca en rojo el texto que falta del original (página 2)')
    ok(' 200    80 ' in im or any(l.split()[3:5]==['200','80'] for l in im.splitlines()[2:]),'el PDF usa el logo de la subcuenta')
    st,r=a.call(f'contratos/{U}/editar','POST',{'plan':'individual','afiliados':[{'nombre':'X','cedula':'1'}],'cuota':'12.5','afiliacion':'10','inicio':'2027-02-05'})
    st,d=a.call(f'contratos/{U}')
    ok(st==200 and d['ieso']['plan']=='individual' and d['ieso']['afiliados']==[] and d['calculo']['total_a_pagar']=='160.00' and d['ieso']['numero'],'«Editar» cambia el plan (individual: sin afiliados) y recalcula, con el mismo número')
    # ---- Firma del cliente
    st,r=a.call(f'contratos/{U}/enviar','POST',{});tok=r['enlace'].split('#')[1]
    st,b=publico('sign?token='+tok);g=json.loads(b)
    ok(st==200 and g.get('marca',{}).get('logo','').startswith('data:image/png') and g['marca']['nombre']=='ASOCIM','el enlace trae el logo y el nombre de la subcuenta')
    ok(g.get('convenio',{}).get('formato')=='ieso' and g['convenio']['titulo']=='Contrato de afiliación' and g['convenio']['total']=='160.00','y el resumen del contrato de IESO')
    st,b=publico('sign',{'token':tok,'name':'María Pérez','accept':True});ok(st==422,f'sin firma dibujada no se firma ({st})')
    # captura del enlace (teléfono y escritorio) antes de firmar
    with sync_playwright() as p:
        br=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/opt/pw-browsers/chromium'),args=['--no-sandbox'])
        errs=[]
        for w,h,nom in [(390,844,'firmar-ieso-movil'),(1280,800,'firmar-ieso-escritorio')]:
            m=br.new_context(viewport={'width':w,'height':h},has_touch=w<500,device_scale_factor=2,service_workers='block').new_page();m.on('pageerror',lambda e:errs.append(str(e)))
            m.goto(B+'/firmar.html#'+tok);m.wait_for_timeout(1800)
            ok(m.locator('#marca img').count()==1 and 'Contrato de afiliación' in m.locator('#titulo').inner_text(),f'{w}px: logo de la subcuenta arriba y el título de la plantilla')
            ok('Powered by Ágora Digital' in m.locator('.powered').inner_text(),f'{w}px: pie «Powered by Ágora Digital»')
            ok('José' not in m.content() and 'Individual' in m.locator('#datos').inner_text() and 'Firmar el contrato' in m.locator('#firmarBtn').inner_text(),f'{w}px: resumen del contrato (plan, cuota, total) y botón «Firmar el contrato»')
            ok(m.evaluate('document.documentElement.scrollWidth')<=w+1,f'{w}px: sin desborde')
            m.screenshot(path=SP+nom+'.png',full_page=True)
        ok(not errs,f'sin errores en la página de firma ({errs[:1]})')
        br.close()
    st,b=publico('sign',{'token':tok,'name':'María Pérez','accept':True,'firma':'data:image/png;base64,'+base64.b64encode(png()).decode()})
    ok(st==200,f'con la firma dibujada queda firmado ({st})')
    st,pdf=crudo(a,f'contratos/{U}/pdf/firmado');t,im=pdf_txt(pdf)
    ok(st==200 and 'Firmado electrónicamente por María Pérez' in t and len(im.splitlines())>=4,'el PDF firmado lleva la firma del afiliado y la fecha')
    # ---- Sin plantilla
    db(f"delete from agora_settings where tenant_id={T} and setting_key='contratos.plantilla'")
    st,r=a.call('contratos','POST',{'cliente':cli,'ieso':{'plan':'individual','cuota':'10','inicio':'2027-01-31'}})
    ok(st==409 and 'plantilla' in r.get('error',''),f'una subcuenta sin plantilla no crea contratos y dice por qué ({st})')
    # ---- Vuelve ASOCIM: su convenio sigue igual y usa el logo de la subcuenta
    db(f"insert into agora_settings(tenant_id,setting_key,data) values({T},'contratos.plantilla','{{\"id\":\"asocim\",\"datos\":{{}}}}')")
    st,r=a.call('contratos','POST',{'cliente':cli,'curso':{'cuota_mensual':'100','meses':2,'mes_inicio':'2027-01','cuotas_por_mes':1}})
    ok(st==200,f'con la plantilla de ASOCIM se crea su convenio ({st})');creados.append(r.get('uid'))
    st,pdf=crudo(a,f'contratos/{r["uid"]}/pdf/previa');t,im=pdf_txt(pdf)
    ok('ACUERDO PRIVADO DE PRESTACIÓN DE SERVICIOS' in t and any(l.split()[3:5]==['200','80'] for l in im.splitlines()[2:]),'el convenio de ASOCIM sale igual, con el logo de la subcuenta')
    st,r2=a.call(f'contratos/{r["uid"]}/enviar','POST',{});g=json.loads(publico('sign?token='+r2['enlace'].split('#')[1])[1])
    ok(g['convenio']['formato']=='asocim' and g['marca']['logo'],'el enlace de ASOCIM también trae su logo')
    tok_asocim=r2['enlace'].split('#')[1]
    # ---- Filtro general por ejecutivo del Dashboard
    limpiar();st,l=a.call('workspace/dashboard/asesores')
    ok(st==200 and l.get('puede') and any(x['id']=='u-paola' for x in l['asesores']),'Admin recibe el equipo activo de la cuenta para el filtro')
    limpiar();e1=C('ejecutivo1.asocim@agora.test');st,l=e1.call('workspace/dashboard/asesores')
    ok(st==200 and l.get('puede') is False and l['asesores']==[],'un ejecutivo no tiene filtro (ve solo lo suyo)')
    st,todo=a.call('workspace/dashboard?from=2026-12-01&to=2026-12-05');st2,pa=a.call('workspace/dashboard?from=2026-12-01&to=2026-12-05&asesor=u-paola')
    st3,propio=e1.call('workspace/dashboard?from=2026-12-01&to=2026-12-05')
    lim=lambda x:{k:v for k,v in x.items() if k not in ('readAt','generatedAt','capturedAt')}
    ok(st==200 and st2==200 and todo.get('restricted') is not True and pa.get('restricted') is True,f'con el filtro, el Dashboard se arma solo con lo de esa persona ({st2})')
    ok(lim(pa)==lim(propio),'las cifras filtradas son las mismas que ve el propio ejecutivo')
    st,r=a.call('workspace/dashboard?asesor=u-nadie');ok(st==422,f'una persona que no está en el equipo se rechaza ({st})')
    st,r=e1.call('workspace/dashboard?from=2026-12-01&to=2026-12-05&asesor=u-admin');ok(st==200 and lim(r)==lim(propio),'un ejecutivo no puede mirar las cifras de otro con el filtro')
    st,d1=a.call('workspace/dia?period=2026-12&date=2026-12-05&asesor=u-paola');ok(st==200 and not any(x.get('detalle') for x in d1.get('sinLeerPorAsesor',[]) if x.get('id')!='u-paola'),'«Del día» también se filtra')
    with sync_playwright() as p:
        br=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/opt/pw-browsers/chromium'),args=['--no-sandbox'])
        errs=[]
        for w,h in [(1280,800),(390,844)]:
            pg=entrar(br,A,w,h);pg.on('pageerror',lambda e:errs.append(str(e)))
            pg.evaluate("sessionStorage.clear()")
            pg.goto(B+'/comercial');pg.wait_for_timeout(3500)
            sel=pg.locator('[data-dash-asesor]')
            ok(sel.count()==1 and 'Todo el equipo' in sel.inner_text() and 'Paola Rojas' in sel.inner_text(),f'{w}px: el Dashboard tiene el filtro por ejecutivo')
            urls=[];pg.on('request',lambda r:urls.append(r.url))
            sel.select_option('u-paola');pg.wait_for_timeout(3500)
            ok('Cifras de Paola Rojas' in pg.locator('#dashboard-feedback').inner_text(),f'{w}px: la línea de estado dice de quién son las cifras ({pg.locator("#dashboard-feedback").inner_text()[:60]!r})')
            ok(any('workspace/dashboard?' in u and 'asesor=u-paola' in u for u in urls) and any('workspace/dia?' in u and 'asesor=u-paola' in u for u in urls),f'{w}px: todas las cifras del Dashboard se piden con el filtro')
            ok(pg.evaluate('document.documentElement.scrollWidth')<=w+1,f'{w}px: sin desborde')
            pg.screenshot(path=SP+f'dash-asesor-{w}.png')
            urls.clear();pg.goto(B+'/ventas');pg.wait_for_timeout(2500)
            ok(not any('asesor=' in u for u in urls),f'{w}px: fuera del Dashboard no se filtra nada')
            pg.goto(B+'/comercial');pg.wait_for_timeout(3000)
            ok(pg.locator('[data-dash-asesor]').input_value()=='u-paola',f'{w}px: el filtro se recuerda al volver')
            pg.locator('[data-dash-asesor]').select_option('');pg.wait_for_timeout(2500)
            ok('Cifras de la cuenta' in pg.locator('#dashboard-feedback').inner_text(),f'{w}px: «Todo el equipo» vuelve a las cifras de la cuenta')
            pg.context.close()
        pg=entrar(br,'ejecutivo1.asocim@agora.test');pg.on('pageerror',lambda e:errs.append(str(e)))
        pg.goto(B+'/comercial');pg.wait_for_timeout(3500)
        ok(pg.locator('[data-dash-asesor]').count()==0,'un ejecutivo no ve el filtro');pg.context.close()
        # Agencia: el desplegable de plantilla al encender Contratos
        limpiar();pg=br.new_context(viewport={'width':1280,'height':800},service_workers='block').new_page();pg.on('pageerror',lambda e:errs.append(str(e)))
        pg.goto(B+'/entrar');pg.wait_for_timeout(1200);pg.locator('input').first.fill('duena@example.test');pg.locator('input[type=password]').fill('Clave-Local-2026!');pg.keyboard.press('Enter');pg.wait_for_timeout(3500)
        pg.goto(B+f'/agencia/subcuenta/{T}');pg.wait_for_timeout(2500)
        pg.click('[data-acc-modulos]');pg.wait_for_selector('[data-agm-plantilla]')
        s=pg.locator('[data-agm-plantilla]')
        ok(s.input_value()=='asocim' and 'IESO' in s.inner_text(),'con Contratos encendido sale el desplegable con la plantilla de la subcuenta')
        s.select_option('ieso');pg.wait_for_timeout(300)
        ok(pg.locator('[data-agm-dato]').count()==3,'IESO pide sus datos de registro')
        pg.locator('[data-agm-dato="registro_fecha"]').fill('12/03/2024');pg.locator('[data-agm-dato="registro_numero"]').fill('45');pg.locator('[data-agm-dato="registro_tomo"]').fill('12-A')
        pg.locator('[data-agm-plantilla]').scroll_into_view_if_needed();pg.screenshot(path=SP+'agm-plantilla.png')
        pg.locator('[data-agm="convenios"]').evaluate('e=>{e.checked=false;e.dispatchEvent(new Event("change"))}')
        ok(pg.locator('[data-agm-pl]').is_hidden(),'con Contratos apagado el desplegable se esconde')
        pg.locator('[data-agm="convenios"]').evaluate('e=>{e.checked=true;e.dispatchEvent(new Event("change"))}')
        pg.click('[data-agm-ok]');pg.wait_for_timeout(2000)
        ok(json.loads(db(f"select data from agora_settings where tenant_id={T} and setting_key='contratos.plantilla'"))=={'id':'ieso','datos':{'registro_fecha':'12/03/2024','registro_numero':'45','registro_tomo':'12-A'}},'«Guardar módulos» guarda la plantilla y sus datos')
        pg.context.close()
        # «Nuevo contrato» con la plantilla de IESO
        pg=entrar(br,A);pg.on('pageerror',lambda e:errs.append(str(e)))
        pg.goto(B+'/contratos/nuevo');pg.wait_for_timeout(2500);pg.click('[data-nv-mano]');pg.wait_for_timeout(500)
        f=pg.locator('[data-form="nuevo"]')
        ok(f.locator('[name="plan"]').count()==1 and f.locator('[name="viernes"]').count()==0 and pg.locator('[data-ie-af]').is_hidden(),'el formulario de IESO tiene plan y no los campos de ASOCIM')
        for cn,v in [('nombre','Luis Gómez'),('cedula','V-20111222'),('correo','luis.ieso@example.test'),('cuota','15')]:f.locator(f'[name="{cn}"]').fill(v)
        f.locator('[name="plan"]').select_option('familiar');pg.wait_for_timeout(300)
        ok(pg.locator('[data-ie-af]').is_visible(),'con el plan familiar aparecen los afiliados')
        f.locator('[name="af0n"]').fill('Carla Gómez');f.locator('[name="af0c"]').fill('V-33444555');pg.wait_for_timeout(500)
        ok('190' in pg.locator('#nv-sum').inner_text() and 'Familiar' in pg.locator('#nv-sum').inner_text(),f'el resumen suma afiliación + 12 cuotas ({pg.locator("#nv-sum").inner_text()[:70]!r})')
        pg.screenshot(path=SP+'nv-ieso.png',full_page=True)
        f.locator('[type=submit]').click();pg.wait_for_timeout(2500)
        uid=pg.url.rstrip('/').split('/')[-1];creados.append(uid)
        ok('Contrato de afiliación' in pg.locator('h1,.t-label').all_inner_texts().__str__() or 'Contrato de afiliación' in pg.content(),'«Crear contrato» lleva al detalle del contrato de afiliación')
        d=json.loads(db(f"select data from agora_records where kind='contract' and uid='{uid}'") or '{}')
        ok(d.get('formato')=='ieso' and d['ieso']['afiliados']==[{'nombre':'Carla Gómez','cedula':'V-33444555'}],'se guarda con sus afiliados')
        ok(not errs,f'sin errores en las pantallas ({errs[:1]})')
        # captura del enlace de ASOCIM con su logo
        m=br.new_context(viewport={'width':390,'height':844},has_touch=True,device_scale_factor=2,service_workers='block').new_page()
        m.goto(B+'/firmar.html#'+tok_asocim);m.wait_for_timeout(1800);m.screenshot(path=SP+'firmar-asocim-movil.png',full_page=True)
        br.close()
finally:
    for u in creados:
        if u:db(f"delete from agora_records where kind='contract' and uid='{u}'");db(f"delete from agora_signatures where contract_uid='{u}'")
    db(f"delete from agora_settings where tenant_id={T} and setting_key in ('contratos.plantilla','contratos.numero')")
    if pl_antes:db(f"insert into agora_settings(tenant_id,setting_key,data) values({T},'contratos.plantilla','{pl_antes}')")
    if num_antes:db(f"insert into agora_settings(tenant_id,setting_key,data) values({T},'contratos.numero','{num_antes}')")
    db(f"update agora_tenants set logo={repr(logo_antes) if logo_antes else 'NULL'} where id={T}")
    db('delete from agora_rate_limits')
print(n,'comprobaciones')
