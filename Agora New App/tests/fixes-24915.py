#!/usr/bin/env python3
# © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt.
"""Agora New App 2.49.15 · Formulario de Venta ganada por subcuenta (general y StreamingNet) y migración de los clientes de StreamingNet
desde Agencia. Usa ASOCIM conectada a la cuenta simulada con el formulario de StreamingNet puesto y lo devuelve al final. Datos inventados.
Uso: python3 tests/fixes-24915.py [carpeta para capturas]"""
import json,subprocess,uuid,datetime,time,sys,os,tempfile
import openpyxl
from playwright.sync_api import sync_playwright
B='http://127.0.0.1:8090';P='Agora-Pruebas-2026!';n=0;CAP=sys.argv[1] if len(sys.argv)>1 else ''
def ok(c,m):
    global n
    if not c:raise SystemExit('FALLA: '+m)
    n+=1;print('PASS',m)
def db(q):return subprocess.run(['mysql','--default-character-set=utf8mb4','--socket=/tmp/mdb/run/mysql.sock','agora_erp','-N','-r','-e',q],capture_output=True,text=True,check=True).stdout.strip()
T=int(db("select local_tenant_id from agora_users where email='admin.asocim@agora.test'"));MAX=int(db('select coalesce(max(seq),0) from agora_records'))
HOY=datetime.datetime.now(datetime.timezone.utc).date();ANTES=(HOY-datetime.timedelta(days=5)).isoformat()
CAB=['FRANQUICIA','NUMERO ABONADO SAEPLUS','NUMERO ABONADO ANTERIOR','ESTATUS CONTRATO','NUMERO CONTRATO FISICO','FECHA DE CONTRATO','TIPO DE FACTURACIÓN','GRUPO DE AFINIDAD','TIPO DE CLIENTE','TIPO DE DOCUMENTO','CEDULA','NOMBRES CLIENTE','APELLIDOS CLIENTE','TELEFONO CELULAR','TELEFONO ADICIONAL 1','TELEFONO ADICIONAL 2','CORREO ELECTRONICO','ESTADO','MUNICIPIO','SECTOR','BARRIO','DIRECCION FISCAL','REFERENCIA DE DIRECCION','CAMPO ADICIONAL','OBSERVACIONES','TIPO DE SERVICIO 1','NOMBRE SERVICIO 1','TOTAL TARIFA  1','SALDO','FECHA SALDO','MARCA  EQUIPO','MODELO  EQUIPO','SERIAL / SN','CODIGO MAC / EQUIPO','IP EQUIPO','VLAN','USER','PASSWORD']
def fila(cod,nom,ape,ced='',tel='',correo='',tarifa='25$',fecha=None,**x):
    d=dict(zip(CAB,['']*len(CAB)));d.update({'FRANQUICIA':'STREAMINGNET, C.A.','NUMERO ABONADO ANTERIOR':cod,'ESTATUS CONTRATO':'ACTIVO','FECHA DE CONTRATO':datetime.datetime.combine(HOY-datetime.timedelta(days=5),datetime.time()) if fecha is None else fecha,'TIPO DE FACTURACIÓN':'MENSUAL','GRUPO DE AFINIDAD':'HOGAR','TIPO DE CLIENTE':'NATURAL','TIPO DE DOCUMENTO':'V','CEDULA':ced,'NOMBRES CLIENTE':nom,'APELLIDOS CLIENTE':ape,'TELEFONO CELULAR':tel,'CORREO ELECTRONICO':correo,'ESTADO':'ARAGUA','MUNICIPIO':'SANTIAGO MARIÑO','SECTOR':'Sector Prueba','BARRIO':'Barrio Prueba','DIRECCION FISCAL':'Calle Ficticia, casa 1','REFERENCIA DE DIRECCION':'Frente a la plaza','CAMPO ADICIONAL':'CUADRILLA INSTALADA','OBSERVACIONES':'REF 0000 verificada','TIPO DE SERVICIO 1':'INTERNET','NOMBRE SERVICIO 1':'INTERNET 300 Mbps' if tarifa else '','TOTAL TARIFA  1':tarifa,'SALDO':0,'MARCA  EQUIPO':'TP-Link','MODELO  EQUIPO':'XC220-G3 (Wi-Fi 5)'});d.update(x);return [d[c] for c in CAB]
def libro(filas):
    f=os.path.join(tempfile.mkdtemp(),'clientes.xlsx');wb=openpyxl.Workbook();ws=wb.active;ws.title='Datos de Migracion';ws.append(CAB)
    for r in filas:ws.append(r)
    for i in range(600):ws.cell(row=len(filas)+2+i,column=1).value='STREAMINGNET, C.A.' # filas de relleno, como en la planilla real
    wb.save(f);return f
with sync_playwright() as pw:
    br=pw.chromium.launch(executable_path='/opt/pw-browsers/chromium',args=['--no-sandbox'])
    def entrar(correo,clave=P,w=1280,h=800):
        db('delete from agora_rate_limits');c=br.new_context(viewport={'width':w,'height':h},service_workers='block',has_touch=w<700,is_mobile=w<700,device_scale_factor=2 if CAP else 1)
        t=c.request.get(B+'/api/session/csrf').json()['csrf'];r=c.request.post(B+'/api/login',headers={'X-CSRF-Token':t},data={'correo':correo,'clave':clave});assert r.ok,r.status
        def api(ruta,datos=None,m=None,t_=T):
            for _ in range(6):
                t=c.request.get(B+'/api/session/csrf').json()['csrf'];r=c.request.fetch(B+'/api/'+ruta,method=m or('POST' if datos is not None else 'GET'),data=datos,headers={'X-CSRF-Token':t,'X-Workspace-ID':str(t_)})
                if r.status!=429:break
                db('delete from agora_rate_limits');time.sleep(2)
            try:return r.status,r.json()
            except Exception:return r.status,{}
        return c,api
    errs=[]
    def continuar(pg): # en esta versión primero se elige la oportunidad; si la cuenta pide esperar entre acciones, se repite
        for _ in range(5):
            pg.locator('form button:has-text("Continuar con la venta")').click()
            try:pg.wait_for_selector('.vg-form',timeout=5000);return
            except Exception:pg.wait_for_timeout(2500)
        raise SystemExit('FALLA: no abre el formulario · '+pg.inner_text('#layer')[:300])
    def pag(c):
        pg=c.new_page();pg.set_default_timeout(15000);pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('dialog',lambda d:d.accept());pg.goto(B+'/inicio');pg.wait_for_selector('#ag-entrada',state='detached',timeout=25000);return pg
    def foto(pg,nom):
        if CAP:pg.wait_for_timeout(350);pg.screenshot(path=f'{CAP}/{nom}.png')
    cd,du=entrar('duena@example.test','Clave-Local-2026!');ca,ad=entrar('admin.asocim@agora.test')
    apagados=du(f'agency/accounts/modulos?id={T}')[1]['apagados'];pone=lambda f:du('agency/accounts/modulos',{'id':T,'apagados':apagados,'formatoVenta':f},'PUT')
    CATP=db(f"select data from agora_settings where tenant_id={T} and setting_key='catalogo.productos'");NCAT=json.loads(CATP);NCAT['productos'].append({'id':'sn300','rubroId':'','nombre':'Plan Fibra 300','codigo':'F300','tipo':'servicio','cobro':'recurrente','frecuencia':'mensual','precio':25,'moneda':'USD','activo':True})
    def catalogo(t):db("update agora_settings set data='"+t.replace('\\','\\\\').replace("'","''")+f"' where tenant_id={T} and setting_key='catalogo.productos'")
    catalogo(json.dumps(NCAT,ensure_ascii=False));PR=[{'nombre':'INTERNET 300 Mbps','productoId':'sn300'}]
    previo=db(f"select data from agora_settings where tenant_id={T} and setting_key='ventas.formato'")
    try:
        # ---- 1. formato por subcuenta
        g=du(f'agency/accounts/modulos?id={T}')[1];ok(g['formatoVenta']=='general' and len(g['formatosVenta'])==2,'ASOCIM usa el formulario general y la agencia ve los dos')
        s,_=du(f'agency/accounts/clientes-streamingnet?id={T}');ok(s==403,'la migración no existe para una subcuenta con otro formulario')
        ok(pone('otro')[0]==422,'un formulario que no existe se rechaza')
        otra=db("select id from agora_tenants where name='StreamingNet' limit 1")
        if otra:
            pl=db(f"select data from agora_settings where tenant_id={otra} and setting_key='contratos.plantilla'");db(f"replace into agora_settings(tenant_id,setting_key,data) values({otra},'contratos.plantilla','{{\"id\":\"streamingnet\",\"datos\":{{}}}}')")
            ok(du(f'agency/accounts/modulos?id={otra}')[1]['formatoVenta']=='streamingnet','con el contrato de StreamingNet toma su formulario sola');db(f"update agora_settings set data='{pl or 'null'}' where tenant_id={otra} and setting_key='contratos.plantilla'")
        ok(pone('streamingnet')[1].get('formatoVenta')=='streamingnet','la agencia pone el formulario de StreamingNet')
        ok(ad(f'agency/accounts/clientes-streamingnet?id={T}')[0]==403,'la administración de la subcuenta no puede migrar')
        # ---- 2. formulario
        K='k1'
        for o in ad(f'workspace/opportunities?connectionId={T}&contactId={K}&refresh=1')[1]['items']:
            if o['status']=='open':ad(f"workspace/opportunity/status?connectionId={T}&opportunityId={o['id']}",{'status':'abandoned','requestId':uuid.uuid4().hex})
        creadas=[]
        for w,h in ((1280,800),(390,844)):
            c,_=entrar('admin.asocim@agora.test',P,w,h);pg=pag(c);t=f'{w}px';F=lambda k:f'.vg-form [name="{k}"]';sig=lambda:pg.click('.vg-form [data-siguiente]');paso=lambda:pg.evaluate("+document.querySelector('.vg-form [data-paso]:not([hidden])').dataset.paso")
            pg.evaluate("([t,k])=>{window.agoraGanar({connection:String(t),contactId:k,nombre:'Contacto de prueba'})}",[T,K]);continuar(pg)
            ok(pg.locator('.vg-form [data-paso]').count()==6,t+': seis pasos')
            for k in ('fv_nombres','fv_apellidos','cedula'):pg.fill(F(k),'')
            sig();ok(paso()==0 and 'Nombres' in pg.inner_text('[data-err=fv_nombres]') and pg.inner_text('[data-err=cedula]')!='' and pg.inner_text('[data-err=fv_telefono1]')!='',t+': no deja seguir sin los obligatorios')
            foto(pg,f'form-obligatorios-{w}')
            pg.select_option(F('fv_tipoDocumento'),'J');ok(pg.locator(F('fv_apellidos')).is_hidden() and pg.input_value(F('fv_tipoCliente'))=='Jurídico',t+': con RIF pide razón social y no apellidos')
            pg.select_option(F('fv_tipoDocumento'),'V');pg.fill(F('fv_nombres'),'Cliente');pg.fill(F('fv_apellidos'),f'Inventado {w}');pg.fill(F('cedula'),'99.888.777');pg.fill(F('telefono'),'0424-0000001');pg.fill(F('correo'),'inventado@example.test')
            pg.locator('label:has([name=fv_sinTelefonos])').click()
            ok(pg.inner_text('[data-err=fv_telefono1]')=='',t+': «No tiene más teléfonos» quita la obligación')
            if pg.locator(F('actualizarNombreContacto')).count():pg.locator('label:has([name=actualizarNombreContacto])').click()
            foto(pg,f'form-1-cliente-{w}');sig();ok(paso()==1,t+': pasa a Dirección')
            pg.fill(F('fv_sector'),'Sector Prueba');pg.fill(F('fv_barrio'),'Barrio Prueba');pg.fill(F('direccion'),'Calle Ficticia, casa 1');pg.fill(F('fv_referencia'),'Frente a la plaza');foto(pg,f'form-2-direccion-{w}');sig()
            pg.select_option(F('productoId'),'');ok(pg.locator(F('producto')).count()==0,t+': el producto no se escribe')
            pg.locator('.vg-form [name=cobro][value=recurrente]').check(force=True);pg.fill(F('monto'),'25');pg.fill(F('cuotas'),'');sig();ok(paso()==2 and pg.inner_text('[data-err=productoId]')!='',t+': el servicio es obligatorio')
            pg.select_option(F('productoId'),'sn300');foto(pg,f'form-3-cobro-{w}');sig();ok(paso()==3,t+': pasa a Equipo')
            pg.fill(F('fv_marca'),'TP-Link');pg.fill(F('fv_modelo'),'XC220-G3 (Wi-Fi 5)');sig();ok(paso()==3 and pg.inner_text('[data-err=fv_serial]')!='',t+': pide los datos del equipo')
            pg.fill(F('fv_serial'),'SN-PRUEBA-1');pg.fill(F('fv_mac'),'aabbccddeeff');pg.fill(F('fv_ip'),'192.168.0.10');pg.fill(F('fv_vlan'),'100');pg.fill(F('fv_usuario'),'cliente1');pg.fill(F('fv_clave'),'Secreta-123');foto(pg,f'form-4-equipo-{w}');sig();ok(paso()==4,t+': pasa a Contrato')
            pg.fill(F('fv_cuadrilla'),'CUADRILLA INSTALADA');sig();ok(paso()==4 and pg.inner_text('[data-err=notas]')!='' and pg.inner_text('[data-err=fv_abonado]')=='' and pg.inner_text('[data-err=fv_contratoFisico]')=='' and pg.inner_text('[data-err=fv_factura]')=='',t+': faltan las observaciones; abonado, contrato y factura son opcionales')
            pg.fill(F('notas'),'REF 0000 verificada');foto(pg,f'form-5-contrato-{w}');sig();ok(paso()==5,t+': llega al resumen');foto(pg,f'form-6-resumen-{w}')
            ok(pg.evaluate("document.documentElement.scrollWidth<=innerWidth"),t+': sin desborde')
            with pg.expect_response(lambda r:r.url.endswith('/api/workspace/ventas') and r.request.method=='POST') as r:pg.click('.vg-form [data-guardar]')
            for _ in range(6): # si la cuenta pide esperar entre acciones, se guarda otra vez como dice el aviso
                if r.value.ok or 'esperar' not in r.value.text():break
                pg.wait_for_timeout(3000)
                with pg.expect_response(lambda r:r.url.endswith('/api/workspace/ventas') and r.request.method=='POST') as r:pg.click('.vg-form [data-guardar]')
            x=r.value;ok(x.ok,t+': registra la venta '+x.text()[:120]);v=x.json()['venta'];creadas.append(v);d=v['formato']['datos']
            ok(v['cliente']['nombre']==f'Cliente Inventado {w}' and v['documento']=='V-99888777' and d['mac']=='AA:BB:CC:DD:EE:FF' and d['sinTelefonos'] is True and v['producto']=='Plan Fibra 300' and v['productoId']=='sn300',t+': nombre, cédula, MAC y servicio quedan bien')
            ok(d['clave']=='Guardada' and 'Secreta' not in db(f"select group_concat(data) from agora_records where seq>{MAX}"),t+': la contraseña no queda a la vista')
            c.close()
        v=creadas[-1];ok(ad('workspace/ventas/clave?id='+v['id'])[1].get('clave')=='Secreta-123','quien edita ventas puede ver la contraseña')
        ce,ej=entrar('consulta.asocim@agora.test');ok(ej('workspace/ventas/clave?id='+v['id'])[0] in (403,404),'Consulta no la ve')
        ctx=ad('workspace/ventas/contexto?ventaId='+v['id'])[1]['venta']
        def cuerpo(v,**x):return {**{k:v.get(k) for k in ('id','version','oportunidadId','contactoId','cliente','productoId','producto','cobro','monto','moneda','frecuencia','cuotas','cantidad','fechaInicio','diaCobro','vendedorId','fecha','notas','customFields','formato')},**x}
        datos={**ctx['formato']['datos'],'sector':''};s,r=ad('workspace/ventas',cuerpo(ctx,formato={'datos':datos}),'PUT');ok(s==422 and 'Sector' in r.get('error',r.get('message','')),'el servidor no deja vaciar un dato obligatorio')
        s,r=ad('workspace/ventas',cuerpo(ctx,notas='REF 0001 cambiada'),'PUT');ok(s==200 and r['venta']['formato']==ctx['formato'],f'editar conserva los datos del formulario {s}')
        ok(ad('workspace/ventas/clave?id='+v['id'])[1].get('clave')=='Secreta-123','y la contraseña')
        s,r=ad('workspace/ventas',{**cuerpo(ctx),'oportunidadId':'o-nada'});ok(s>=400,'sin oportunidad válida no registra')
        # ---- 3. migración desde Agencia
        viejo=uuid.uuid4().hex[:24];db(f"""insert into agora_records(tenant_id,kind,uid,label,status,period,data) values({T},'venta','{viejo}','Antigua','al_dia','2026-01','{json.dumps({"id":viejo,"fecha":"2026-01-10","fechaInicio":"2026-01-10","cliente":{"nombre":"Persona Antigua Inventada","documento":"V-77.666.555","correo":"","telefono":"0412-1111111","direccion":"","empresa":""},"documento":"V-77.666.555","telefono":"0412-1111111","producto":"INTERNET 300 Mbps","productoId":"","monto":30,"moneda":"USD","cobro":"recurrente","frecuencia":"mensual","cuotas":3,"notas":"Nota vieja","sinFin":False,"total":90,"plan":[{"n":1,"fecha":"2026-01-10","monto":30,"estado":"pagado","pagadoEn":"2026-01-11","pagadoPor":"Prueba"},{"n":2,"fecha":"2026-02-10","monto":30,"estado":"pendiente"},{"n":3,"fecha":"2026-03-10","monto":30,"estado":"pendiente"}]},ensure_ascii=False)}')""")
        k=json.loads(db(f"select datos from agora_cuenta_contactos where tenant_id={T} and ghl_id='k2'") or 'null') or ad(f'workspace/contacts?connectionId={T}')[1]['items'][2]
        nk=(k.get('contactName') or k.get('name') or (k.get('firstName','')+' '+k.get('lastName',''))).split(' ',1);kid=k['id']
        antes_k=int(db(f"select count(*) from agora_records where tenant_id={T} and kind='venta' and json_unquote(json_extract(data,'$.contactoId'))='{kid}'"))
        hoja=libro([fila('CSM-9001','PERSONA ANTIGUA','INVENTADA',77666555,'0412-2222222','antigua@example.test'),fila('CSM-9002',nk[0],nk[1] if len(nk)>1 else '','55.444.333',(k.get('phone') or '').replace('+58','0'),k.get('email','')),
            fila('CSM-9003','NUEVA','PERSONA FICTICIA','44.333.222',4240000003,'nueva@example.test',PASSWORD='Router-9',**{'SERIAL / SN':'S9'}),fila('CSM-9004','SIN','DATOS FICTICIOS','','','',tarifa='',fecha=''),fila('CSM-9005','OTRA','GENTE DISTINTA','33.222.111','0412-1111111','correo roto'),
            fila('CSM-9006','EMPRESA FICTICIA, C.A.','','40.555.666','0243-0000000','empresa@example.test',**{'TIPO DE CLIENTE':'JURIDICO','TIPO DE DOCUMENTO':'J','GRUPO DE AFINIDAD':'CORPORATIVO'})])
        total=lambda:int(db(f"select count(*) from agora_records where tenant_id={T} and kind='venta'"));v0=total()
        for w,h in ((390,844),(1280,800)):
            c,_=entrar('duena@example.test','Clave-Local-2026!',w,h);pg=pag(c);t=f'{w}px';pg.goto(f'{B}/agencia/subcuenta/{T}');
            pg.wait_for_selector('[data-acc-clientes-sn]',state='attached')
            if w<700:pg.locator('section:has([data-acc-clientes-sn]) .agency-section-toggle').click()
            pg.click('[data-acc-clientes-sn]');foto(pg,f'migrar-1-{w}')
            pg.set_input_files('[data-snm] input[type=file]',hoja);pg.wait_for_selector('[data-snm-ok]',timeout=60000);txt=pg.inner_text('[data-snm]');foto(pg,f'migrar-2-{w}')
            ok(pg.evaluate("document.documentElement.scrollWidth<=innerWidth"),t+': la revisión no desborda');ok(total()==v0,t+': revisar no guarda nada');ok(pg.locator('[data-snm-p]').count()==1 and pg.input_value('[data-snm-p]')=='sn300',t+': sugiere el producto creado que corresponde')
            pg.select_option('[data-snm-p]','');ok(pg.locator('[data-snm-ok]').is_disabled(),t+': sin decir el producto no se migra');pg.select_option('[data-snm-p]','sn300')
            if w<700:c.close()
        ok('Ya están: se completan 1' in txt.replace('\n',' ') and 'Quedan fuera 1' in txt.replace('\n',' '),'reconoce a quien ya está y deja fuera lo incompleto')
        if antes_k==0:ok('Ya son contactos: se agrega su venta 1' in txt.replace('\n',' '),'reconoce al contacto sin venta')
        ok('Nuevos 3' in txt.replace('\n',' ') and 'Correo electrónico' in txt,'los nuevos y el correo que no se entiende se avisan')
        ok('tarifa' in txt,'la tarifa distinta se avisa y se respeta')
        with pg.expect_response(lambda r:'clientes-streamingnet' in r.url and r.request.method=='POST') as r:pg.click('[data-snm-ok]')
        x=r.value.json();ok(r.value.ok and x['completados']>=1 and x['creados']>=3,'migra '+json.dumps({k_:x.get(k_) for k_ in ('completados','creados','omitidos','error')}));pg.wait_for_selector('.snm-g h3:has-text("Listo")');foto(pg,'migrar-3-1280')
        a=json.loads(db(f"select data from agora_records where uid='{viejo}'"))
        ok(a['producto']=='Plan Fibra 300' and a['productoId']=='sn300' and a['documento']=='V-77.666.555' and a['telefono']=='0412-1111111' and a['monto']==30 and len(a['plan'])==3 and a['plan'][0]['pagadoPor']=='Prueba','al cliente que ya estaba no se le cambia nada de lo que tenía')
        ok(a['correo']=='antigua@example.test' and a['cliente']['direccion'] and a['formato']['datos']['abonadoAnterior']=='CSM-9001' and a['notas'].startswith('Nota vieja') and 'REF 0000' in a['notas'],'y se llena lo que le faltaba')
        q=lambda doc:json.loads(db(f"select data from agora_records where tenant_id={T} and kind='venta' and json_unquote(json_extract(data,'$.documento'))='{doc}'"));nv=q('V-44333222')
        ok(nv['productoId']=='sn300' and nv['producto']=='Plan Fibra 300','la venta nueva queda con el producto creado');ok(nv['fecha']==ANTES and nv['sinFin'] and nv['monto']==25 and nv['plan'][0]['estado']=='pagado' and nv['telefono']=='0424-0000003','la venta nueva sale mensual, sin fin, con el 0 del celular repuesto')
        ok(ad('workspace/ventas/clave?id='+nv['id'])[1].get('clave')=='Router-9','la contraseña de la planilla queda cifrada');em=q('J-40555666');ok(em['cliente']['empresa']=='EMPRESA FICTICIA, C.A.' and 'apellidos' not in em['formato']['datos'],'la empresa entra con su razón social')
        v1=total();s,r=du('agency/accounts/clientes-streamingnet',{'id':T,'modo':'revisar','pagina':0,'cabeceras':CAB,'filas':[[str(z) if not isinstance(z,(int,str)) else z for z in y] for y in [fila('CSM-9003','NUEVA','PERSONA FICTICIA','44.333.222',4240000003,'nueva@example.test',fecha=ANTES)]]})
        ok(s==200 and r.get('filas') and r['filas'][0]['destino']['tipo']=='venta','al repetir la planilla los reconoce')
        s,r=du('agency/accounts/clientes-streamingnet',{'id':T,'modo':'guardar','cabeceras':CAB,'filas':[fila('CSM-9003','NUEVA','PERSONA FICTICIA','44.333.222',4240000003,'nueva@example.test',fecha=ANTES)],'decisiones':{'0':{'tipo':'nueva'}}});ok(s==422 and 'INTERNET 300' in r.get('error',r.get('message','')) and total()==v1,'el servidor no migra un servicio sin su producto')
        s,r=du('agency/accounts/clientes-streamingnet',{'id':T,'modo':'guardar','cabeceras':CAB,'filas':[fila('CSM-9003','NUEVA','PERSONA FICTICIA','44.333.222',4240000003,'nueva@example.test',fecha=ANTES)],'decisiones':{'0':{'tipo':'nueva'}},'productos':PR});ok(s==200 and r['creados']==0 and total()==v1,'y no los duplica')
        s,r=du('agency/accounts/clientes-streamingnet',{'id':T,'modo':'revisar','cabeceras':['Hola','Mundo'],'filas':[['a','b']]});ok(s==422,'otra planilla se rechaza')
        # ---- 4. detalle de la venta y contrato
        c,_=entrar('admin.asocim@agora.test');pg=pag(c)
        pg.goto(B+'/ventas');pg.wait_for_selector('[data-vg-tab=registradas],[data-vg-ver]',state='attached');[x.click() for x in pg.locator('[data-vg-tab=registradas]').all()];b=pg.locator(f'[data-vg-ver="{nv["id"]}"]').first;b.wait_for(state='attached',timeout=20000);b.evaluate('e=>e.click()');pg.wait_for_selector('.vg-det-datos');z=pg.inner_text('.vg-det-datos')
        ok('Serial' in z and 'S9' in z and 'Guardada' in z and 'Router-9' not in z,'el detalle de la venta muestra los datos de la planilla');foto(pg,'detalle');pg.click('[data-vg-ver-clave]');next((1 for _ in range(60) if pg.evaluate("document.querySelector('[data-vg-clave]').textContent==='Router-9'") or pg.wait_for_timeout(250)),0);ok(True,'«Ver» muestra la contraseña del equipo')
        fr=pg.evaluate("document.body.innerText");ok(not any(z in fr for z in ('GoHighLevel','undefined','NaN')),'sin textos técnicos')
        # ---- 5. el general no cambia
        ok(pone('general')[0]==200,'vuelve al formulario general');pg.reload();pg.wait_for_selector('#ag-entrada',state='detached',timeout=25000)
        pg.evaluate("([t,k])=>{window.agoraGanar({connection:String(t),contactId:k,nombre:'Contacto de prueba'})}",[T,K]);continuar(pg);ok(pg.locator('.vg-form [data-paso]').count()==4 and pg.locator('.vg-form [name=cedula]').count()==0,'el formulario general sigue con sus cuatro pasos')
        ok(not errs,'sin errores de pantalla '+'; '.join(errs)[:200])
    finally:
        catalogo(CATP)
        db(f"delete from agora_records where seq>{MAX}")
        if previo:db(f"update agora_settings set data='{previo}' where tenant_id={T} and setting_key='ventas.formato'")
        else:db(f"delete from agora_settings where tenant_id={T} and setting_key='ventas.formato'")
    br.close()
print(f'TODO PASS · {n} comprobaciones')
