#!/usr/bin/env python3
# © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt.
"""Agora New App 2.38.0 · Número de contrato correlativo por subcuenta (oculto en ASOCIM), sin datos de registro en IESO,
certificado de firma al final del PDF firmado (con «Powered by Ágora Digital»), copia firmada para el cliente y
pantalla de firma con la identidad de Ágora.
Uso: python3 tests/fixes-2380.py   (deja capturas en el scratchpad)"""
import os
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'fixes-2370.py'),encoding='utf-8').read().split('creados=[]')[0])
T2=int(db("select local_tenant_id from agora_users where email='admin.streamingnet@agora.test'"))
antes2={k:db(f"select data from agora_settings where tenant_id={T2} and setting_key='{k}'") for k in ('contratos.plantilla','contratos.numero','agencia.modulos')}
def pags(pdf):
    f=tempfile.NamedTemporaryFile(suffix='.pdf',delete=False);f.write(pdf);f.close()
    o=subprocess.run(['pdfinfo',f.name],capture_output=True,text=True).stdout;os.unlink(f.name)
    return int(next((l.split()[-1] for l in o.splitlines() if l.startswith('Pages:')),'0'))
creados=[]
try:
    limpiar();a=C(A)
    db(f"update agora_tenants set logo='{LOGO_URL}' where id={T}")
    db(f"delete from agora_settings where tenant_id={T} and setting_key in ('contratos.plantilla','contratos.numero')")
    db(f"insert into agora_settings(tenant_id,setting_key,data) values({T},'contratos.plantilla','{{\"id\":\"asocim\",\"datos\":{{}}}}'),({T},'contratos.numero','41')")
    cli={'nombre':'María Pérez','cedula':'V-12345678','telefono':'+58 414 1112233','correo':'maria.num@example.test'}
    curso={'cuota_mensual':'100','meses':2,'mes_inicio':'2027-01','cuotas_por_mes':1}
    # ---- Número correlativo por subcuenta
    st,r=a.call('contratos','POST',{'cliente':cli,'curso':curso});U1=r.get('uid');creados.append(U1)
    st,r=a.call('contratos','POST',{'cliente':cli,'curso':curso});U2=r.get('uid');creados.append(U2)
    n1=json.loads(db(f"select data from agora_records where kind='contract' and uid='{U1}'"))['numero'];n2=json.loads(db(f"select data from agora_records where kind='contract' and uid='{U2}'"))['numero']
    ok((n1,n2)==('0042','0043'),f'ASOCIM sigue su propia serie: 0042 y 0043 ({n1}, {n2})')
    # Otra subcuenta, con IESO, empieza en 0001 y no toca la serie de ASOCIM
    db(f"delete from agora_settings where tenant_id={T2} and setting_key='contratos.numero'")
    du=C('duena@example.test','Clave-Local-2026!');st,g=du.call(f'agency/accounts/modulos?id={T2}')
    st,r=du.call('agency/accounts/modulos','PUT',{'id':T2,'apagados':[x for x in g['apagados'] if x!='convenios'],'plantilla':{'id':'ieso','datos':{}}})
    ok(st==200,f'la agencia enciende Contratos con IESO en la otra subcuenta ({st})')
    limpiar();s2=C('admin.streamingnet@agora.test')
    ie={'plan':'individual','cuota':'10','afiliacion':'10','inicio':'2027-01-31','numero':'9999'}
    st,r=s2.call('contratos','POST',{'cliente':cli,'ieso':ie});V1=r.get('uid');creados.append(V1)
    ok(st==200,f'la otra subcuenta crea su contrato de IESO ({st} {r.get("error","")})')
    st,d=s2.call(f'contratos/{V1}')
    ok(d.get('numero')=='0001' and d['ieso']['numero']=='0001',f'su serie empieza en 0001 y no acepta un número escrito a mano ({d.get("numero")})')
    st,r=s2.call('contratos','POST',{'cliente':cli,'ieso':ie});V2=r.get('uid');creados.append(V2)
    ok(s2.call(f'contratos/{V2}')[1].get('numero')=='0002','el siguiente es 0002')
    ok(db(f"select data from agora_settings where tenant_id={T} and setting_key='contratos.numero'")=='43','la serie de ASOCIM no se movió')
    st,r=s2.call(f'contratos/{V1}/editar','POST',{'plan':'familiar','afiliados':[{'nombre':'Ana','cedula':'V-1'}],'cuota':'12','afiliacion':'10','inicio':'2027-02-05','numero':'7777'})
    ok(s2.call(f'contratos/{V1}')[1].get('numero')=='0001','«Editar» mantiene el número')
    st,b=crudo(s2,f'contratos/{V1}/pdf/previa');t,_=pdf_txt(b)
    ok('CONTRATO N° 0001' in t,'el PDF de IESO lleva su número')
    ok('Registro Mercantil' in t and '12-A' not in t,'IESO ya no pide datos de registro (el texto del original queda con sus espacios)')
    # ---- ASOCIM: el número no aparece en ningún lado
    st,b=crudo(a,f'contratos/{U1}/pdf/previa');t,_=pdf_txt(b)
    ok('0042' not in t and 'N° ' not in t,'el convenio de ASOCIM no muestra el número (formato tal cual)')
    st,r=a.call(f'contratos/{U1}/enviar','POST',{});tokA=r['enlace'].split('#')[1]
    st,b=publico('sign?token='+tokA);g=json.loads(b)
    ok('numero' not in g.get('convenio',{}) and '0042' not in b.decode(),'el enlace de ASOCIM no trae el número')
    # ---- Certificado de firma
    st,b=publico('sign/pdf?token='+tokA);n_prev=pags(b);t,_=pdf_txt(b)
    ok(st==200 and 'Certificado de firma' not in t,'antes de firmar, el PDF del cliente no tiene certificado')
    st,b=publico('sign',{'token':tokA,'name':'María Pérez','accept':True,'firma':'data:image/png;base64,'+base64.b64encode(png()).decode()})
    ok(st==200,f'el cliente firma ({st})')
    dA=json.loads(db(f"select data from agora_records where kind='contract' and uid='{U1}'"))
    ok('Python' in dA['signature'].get('navegador',''),'se guarda el navegador con el que firmó')
    st,b=crudo(a,f'contratos/{U1}/pdf/firmado');t,im=pdf_txt(b)
    ok(st==200 and pags(b)==n_prev+1,f'el PDF firmado lleva una hoja más ({pags(b)} de {n_prev}+1)')
    ult=t.split('\f')[-2] if t.count('\f')>=1 else t
    for frase in ['Certificado de firma electrónica','Convenio de pago · ASOCIM','Huella SHA-256',dA['signature']['documentHash'],'Firmante','María Pérez','V-12345678','maria.num@example.test','Recorrido','Creado','Enviado para firmar','Firmado','Powered by']:
        ok(frase in ult,f'el certificado dice «{frase[:40]}»')
    ok('0042' not in t and 'N.º de contrato' not in ult,'el certificado de ASOCIM tampoco muestra el número')
    ok(sum(1 for l in im.splitlines()[2:] if l.split()[3:5]==['480','199'])>=1,'el certificado lleva el logo de Ágora Digital')
    ok('Powered by' not in t.split('\f')[0],'el «Powered by» solo va en la hoja del certificado')
    st,b=publico('sign/pdf?token='+tokA);t2,_=pdf_txt(b)
    ok(st==200 and 'Certificado de firma electrónica' in t2,'con su enlace, el cliente descarga la copia firmada con el certificado')
    ok(publico('sign?token='+tokA)[0]==410,'el enlace ya no sirve para firmar otra vez')
    # IESO: el certificado sí lleva el número
    st,r=s2.call(f'contratos/{V1}/enviar','POST',{});tokI=r['enlace'].split('#')[1]
    publico('sign',{'token':tokI,'name':'María Pérez','accept':True,'firma':'data:image/png;base64,'+base64.b64encode(png()).decode()})
    st,b=crudo(s2,f'contratos/{V1}/pdf/firmado');t,_=pdf_txt(b);ult=t.split('\f')[-2]
    ok('N.º de contrato' in ult and '0001' in ult and 'Contrato de afiliación' in ult,'el certificado de IESO lleva su N.º de contrato')
    # ---- Pantalla de firma
    st,r=a.call(f'contratos/{U2}/enviar','POST',{});tokB=r['enlace'].split('#')[1]
    with sync_playwright() as p:
        br=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/opt/pw-browsers/chromium'),args=['--no-sandbox'])
        errs=[]
        for w,h,nom in [(390,844,'firma-movil'),(1280,800,'firma-escritorio')]:
            m=br.new_context(viewport={'width':w,'height':h},has_touch=w<500,device_scale_factor=2,service_workers='block').new_page();m.on('pageerror',lambda e:errs.append(str(e)))
            m.goto(B+'/firmar.html#'+tokB);m.wait_for_timeout(1800)
            ok(m.evaluate("getComputedStyle(document.body).fontFamily").startswith('Author'),f'{w}px: tipografía de Ágora (Author)')
            ok(m.evaluate("getComputedStyle(document.querySelector('#firmarBtn')).backgroundColor")=='rgb(173, 16, 60)',f'{w}px: botón vino de Ágora')
            ok(m.locator('#marca img').count()==1 and m.locator('.total').count()==0 and 'Cuota mensual' in m.locator('#datos').inner_text() and m.locator('#pasos li').count()==3,f'{w}px: logo de la subcuenta, resumen sin bloque de total (2.38.2) y pasos')
            ok('N.º' not in m.locator('#datos').inner_text(),f'{w}px: ASOCIM sin número')
            ok(m.locator('.powered img').get_attribute('alt')=='Ágora Digital',f'{w}px: «Powered by» con el logo de Ágora')
            ok(m.evaluate('document.documentElement.scrollWidth')<=w,f'{w}px: sin desborde')
            m.screenshot(path=SP+nom+'.png',full_page=True)
        # firmar desde la pantalla (teléfono)
        m.set_viewport_size({'width':390,'height':844});m.reload();m.wait_for_timeout(1800)
        m.locator('#firmarBtn').click();ok('nombre' in m.locator('#estado').inner_text(),'sin nombre, avisa')
        m.fill('[name=name]','María Pérez');cv=m.locator('#lienzo');cv.scroll_into_view_if_needed();bb=cv.bounding_box()
        m.mouse.move(bb['x']+30,bb['y']+120);m.mouse.down()
        for i in range(30):m.mouse.move(bb['x']+30+i*8,bb['y']+120-(i%6)*9)
        m.mouse.up();m.check('[name=accept]');m.locator('#firmarBtn').click();m.wait_for_timeout(2500)
        ok(m.locator('#fin').is_visible() and 'firmado' in m.locator('#finTit').inner_text() and m.locator('#cols').is_hidden(),'al firmar, pantalla de éxito')
        ok(m.locator('#finPdf').is_visible() and 'sign/pdf' in (m.locator('#finPdf').get_attribute('href') or ''),'con el botón para descargar la copia firmada')
        m.screenshot(path=SP+'firma-lista.png',full_page=True)
        m.goto('about:blank');m.goto(B+'/firmar.html#'+'0'*64);m.wait_for_timeout(1500)
        ok(m.locator('#fin.mal').is_visible() and m.locator('#cabeza').is_hidden(),'un enlace vencido muestra un aviso claro')
        m.screenshot(path=SP+'firma-vencida.png',full_page=True)
        ok(not errs,f'sin errores en la página de firma ({errs[:1]})')
        br.close()
finally:
    for u in creados:
        if u:db(f"delete from agora_records where kind='contract' and uid='{u}'");db(f"delete from agora_signatures where contract_uid='{u}'")
    db(f"delete from agora_settings where tenant_id={T} and setting_key in ('contratos.plantilla','contratos.numero')")
    if pl_antes:db(f"insert into agora_settings(tenant_id,setting_key,data) values({T},'contratos.plantilla','{pl_antes}')")
    if num_antes:db(f"insert into agora_settings(tenant_id,setting_key,data) values({T},'contratos.numero','{num_antes}')")
    db(f"delete from agora_settings where tenant_id={T2} and setting_key in ('contratos.plantilla','contratos.numero','agencia.modulos')")
    for k,v in antes2.items():
        if v:db(f"insert into agora_settings(tenant_id,setting_key,data) values({T2},'{k}','{v}')")
    db(f"update agora_tenants set logo={repr(logo_antes) if logo_antes else 'NULL'} where id={T}")
    db('delete from agora_rate_limits')
print(n,'comprobaciones')
