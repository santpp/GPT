#!/usr/bin/env python3
# © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt.
"""Contratos: una sola observación, editable antes y después de la firma, sin tocar lo que aceptó el cliente (2.49.12, pedido del usuario).
Requiere la API local y ASOCIM conectada. Uso: python3 tests/contratos-observaciones.py"""
import os,re,json,subprocess
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'fixes-2370.py'),encoding='utf-8').read().split('creados=[]')[0])
PLA=db(f"select data from agora_settings where tenant_id={T} and setting_key='contratos.plantilla'")
U=None
marca=lambda t:re.search('después de la\\s+firma',t)
pdf=lambda c,tipo:pdf_txt(crudo(c,f'contratos/{U}/pdf/{tipo}')[1])[0]
try:
    limpiar();db(f"update agora_tenants set status='activa' where id={T}");a=C(A)
    db(f"replace into agora_settings(tenant_id,setting_key,data) values({T},'contratos.plantilla','{{\"id\":\"asocim\",\"datos\":{{}}}}')")
    U=a.call('contratos','POST',{'cliente':{'nombre':'María Pérez','cedula':'V-12345678','telefono':'+58 414 1112233','correo':'maria.num@example.test'},'observaciones':'Nota original','curso':{'cuota_mensual':'100','meses':2,'mes_inicio':'2027-01','cuotas_por_mes':1}})[1]['uid']
    obs=lambda c,t:c.call(f'contratos/{U}/observacion','POST',{'texto':t});ver=lambda:a.call('contratos/'+U)[1]
    firmar=lambda extra='':db(f"update agora_records set data=json_set(data,'$.estado','FIRMADO','$.signature',json_object('name','María Pérez','at','2026-12-23T15:00:00+00:00','documentHash','x'){extra}),status='FIRMADO' where kind='contract' and uid='{U}'")
    ok(obs(a,'Nota corregida')[0]==200 and ver()['observaciones']=='Nota corregida' and ver()['version']==1,'borrador: se edita la que ya tenía, misma versión')
    ok(obs(a,'x'*4001)[0]==422 and obs(C('consulta.asocim@agora.test'),'x')[0]==403,'de más de 4000 letras o sin permiso: rechazada')
    r=a.call(f'contratos/{U}/enviar','POST',{});tok=re.search(r'[a-f0-9]{64}',json.dumps(r[1])+json.dumps(ver()))[0]
    ok(publico('sign?token='+tok)[0]==200,'el enlace enviado sirve');ok(obs(a,'Nota corregida')[0]==200 and ver()['estado']=='ENVIADO','guardar sin cambios no toca el envío')
    ok(obs(a,'Nota original')[0]==200 and ver()['estado']=='BORRADOR' and ver()['version']==2 and publico('sign?token='+tok)[0]==410,'enviado: versión nueva y el enlace anterior deja de servir')
    a.call(f'contratos/{U}/enviar','POST',{});firmar()
    antes=pdf(a,'firmado');ok('Nota original' in antes and not ver()['pdfs']['original'],'el firmado trae la observación que ya tenía')
    with sync_playwright() as pw:
        br=pw.chromium.launch(executable_path='/opt/pw-browsers/chromium',args=['--no-sandbox'])
        previo='Nota original'
        for w,h,t in ((390,844,'Pagó la inscripción <b>en efectivo</b>\nSegunda línea'),(1280,800,'Cambió de horario')):
            pg=entrar(br,A,w,h);pg.goto(B+'/contratos/'+U);pg.locator('[data-observacion] [data-act=observacion]').click();f=pg.locator('#layer form')
            ok(f.locator('[name=texto]').input_value()==previo,f'{w}: el campo abre con el texto que ya tiene')
            if os.environ.get('CAPTURA'):pg.wait_for_timeout(500);pg.screenshot(path=f"{os.environ['CAPTURA']}/obs-modal-{w}.png")
            f.locator('[name=texto]').fill(t);f.locator('[type=submit]').click();pg.locator('[data-observacion]').get_by_text(t.split('\n')[0]).wait_for();x=pg.inner_text('[data-observacion]')
            ok(not pg.errs and pg.evaluate('document.documentElement.scrollWidth<=innerWidth') and 'Invalid' not in x and previo.split('\n')[0] not in x and 'Editada después de la firma' in x,f'{w}: reemplaza la anterior y se ve en la ficha {pg.errs[:1]}')
            if os.environ.get('CAPTURA'):pg.wait_for_timeout(3500);pg.locator('[data-observacion]').scroll_into_view_if_needed();pg.screenshot(path=f"{os.environ['CAPTURA']}/obs-{w}.png")
            pg.close();previo=t
        br.close()
    d=ver();ok(d['observaciones']=='Cambió de horario' and d['estado']=='FIRMADO' and [x['texto'] for x in d['observacionHistorial']]==['Nota original','Pagó la inscripción <b>en efectivo</b>\nSegunda línea'],'queda un solo texto y lo anterior en el historial')
    ok(d['pdfs']['original'] and pdf(a,'original')==antes,'el original que aceptó el cliente se conserva igual')
    x=pdf(a,'firmado');ok('Cambió de horario' in x and not marca(x) and 'nota administrativa' in x and 'Firmado electrónicamente' in x and 'Nota original' not in x and 'Pagó la' not in x,'el PDF firmado se genera de nuevo con la vigente y la firma, sin marca de edición')
    if os.environ.get('CAPTURA'):open(os.environ['CAPTURA']+'/asocim.pdf','wb').write(crudo(a,f'contratos/{U}/pdf/firmado')[1])
    obs(a,'Larga '+'palabra '*480);ok(pdf(a,'firmado').count('palabra')==480,'una larga sale completa en el PDF')
    ok(obs(a,'')[0]==200 and ver()['observaciones']=='' and 'Nota original' not in pdf(a,'firmado') and 'Nota original' in pdf(a,'original'),'se puede vaciar; el original la conserva')
    notas=[{'texto':'Pagó en efectivo','por':'Ana','fecha':'2026-12-23T16:00:00+00:00'}]
    db(f"update agora_records set data=json_set(json_remove(data,'$.observacionVigente','$.observacionHistorial'),'$.observacionesPosfirma',json_array(json_object('texto','Pagó en efectivo','por','Ana','fecha','2026-12-23T16:00:00+00:00'))) where kind='contract' and uid='{U}'")
    ok(ver()['observaciones']=='Nota original\n\nPagó en efectivo' and 'Pagó en efectivo' in (x:=pdf(a,'firmado')) and 'Nota original' in x and not marca(x),'las agregadas por separado (2.49.11) se unen en el campo y en el PDF, sin marca')
    obs(a,'Nota original, pagó por transferencia');x=pdf(a,'firmado');ok('pagó por transferencia' in x and 'Pagó en efectivo' not in x and 'Agregada' not in x,'al editarlas queda el texto único');d=ver();d['observacionesPosfirma']=notas
    base={'uid':U,'contractVersion':1,'estado':'FIRMADO','cliente':d['cliente'],'observacionVigente':{'texto':'Pagó en efectivo','por':'Ana','fecha':'2026-12-23T16:00:00+00:00'},'signature':{'name':'María Pérez','at':'2026-12-23T15:00:00+00:00','documentHash':'x'}}
    SN={k:'' for k in ('numero','factura','abonado','representante','direccion','gps','instalacion','mensualidad','puntos','fecha','ont')}
    for nombre,x in (('StreamingNet',{**base,'formato':'streamingnet','streamingnet':SN,'calculo':{'cuotas':[],'cargos':[]}}),('anterior a 2.36',{**base,'calculo':d['calculo']})):
        f=tempfile.NamedTemporaryFile('w',suffix='.json',delete=False);json.dump(x,f);f.close()
        cod='spl_autoload_register(function($c){$f=$argv??null;$p="%s/servidor/app/src/".str_replace("\\\\","/",substr($c,6)).".php";if(is_file($p))require $p;});$d=json_decode(file_get_contents("%s"),true);echo Agora\\Controllers\\Contracts::pdf($d,true,"",null,"Empresa",true,true);'%(RAIZ,f.name)
        r=subprocess.run(['php','-r',cod],capture_output=True);t=pdf_txt(r.stdout)[0];ok(not marca(t) and 'Pagó en efectivo' in t,f'{nombre}: también salen en su PDF firmado {r.stdout[:80] if not t else ""}')
    db(f"delete from agora_records where kind='contract' and uid='{U}'");db(f"replace into agora_settings(tenant_id,setting_key,data) values({T},'contratos.plantilla','{{\"id\":\"ieso\",\"datos\":{{}}}}')")
    U=a.call('contratos','POST',{'cliente':{'nombre':'María Pérez','cedula':'V-12345678','telefono':'+58 414 1112233','correo':'maria.num@example.test'},'ieso':{'plan':'individual','cuota':'10','afiliacion':'10','inicio':'2027-01-31'}})[1]['uid']
    a.call(f'contratos/{U}/enviar','POST',{});ok(obs(a,'Nota interna')[0]==200 and ver()['estado']=='ENVIADO' and ver()['version']==1,'IESO: no va en lo que firma el cliente, el enlace sigue sirviendo');firmar()
    obs(a,'Nota del afiliado');x=pdf(a,'firmado');ok('Nota del afiliado' in x and not marca(x) and 'Nota del afiliado' not in pdf(a,'original'),'IESO: también sale en su PDF firmado')
    if os.environ.get('CAPTURA'):open(os.environ['CAPTURA']+'/ieso.pdf','wb').write(crudo(a,f'contratos/{U}/pdf/firmado')[1])
finally:
    if U:db(f"delete from agora_signatures where contract_uid='{U}'");db(f"delete from agora_records where kind='contract' and uid='{U}'")
    db(f"delete from agora_settings where tenant_id={T} and setting_key='contratos.plantilla'")
    if PLA:subprocess.run(['mysql','--socket=/tmp/mdb/run/mysql.sock','agora_erp'],input="insert into agora_settings(tenant_id,setting_key,data) values(%d,'contratos.plantilla','%s')"%(T,PLA.replace('\\','\\\\').replace("'","''")),text=True)
print(f'{n} pruebas correctas')
