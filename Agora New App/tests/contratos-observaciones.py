#!/usr/bin/env python3
# © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt.
"""Contratos: agregar observaciones después de firmar sin tocar el documento firmado (pedido del usuario, 23 dic).
Requiere la API local y ASOCIM conectada. Uso: python3 tests/contratos-observaciones.py"""
import os,subprocess
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'fixes-2370.py'),encoding='utf-8').read().split('creados=[]')[0])
PLA=db(f"select data from agora_settings where tenant_id={T} and setting_key='contratos.plantilla'")
U=None
pdf=lambda c,tipo:pdf_txt(crudo(c,f'contratos/{U}/pdf/{tipo}')[1])[0]
try:
    limpiar();db(f"update agora_tenants set status='activa' where id={T}");a=C(A)
    db(f"replace into agora_settings(tenant_id,setting_key,data) values({T},'contratos.plantilla','{{\"id\":\"asocim\",\"datos\":{{}}}}')")
    U=a.call('contratos','POST',{'cliente':{'nombre':'María Pérez','cedula':'V-12345678','telefono':'+58 414 1112233','correo':'maria.num@example.test'},'observaciones':'Nota original','curso':{'cuota_mensual':'100','meses':2,'mes_inicio':'2027-01','cuotas_por_mes':1}})[1]['uid']
    obs=lambda c,t:c.call(f'contratos/{U}/observacion','POST',{'texto':t})
    ok(obs(a,'x')[0]==409,'antes de firmar se rechaza');a.call(f'contratos/{U}/enviar','POST',{});ok(obs(a,'x')[0]==409,'enviado sin firmar, también')
    db(f"update agora_records set data=json_set(data,'$.estado','FIRMADO','$.signature',json_object('name','María Pérez','at','2026-12-23T15:00:00+00:00','documentHash','x')),status='FIRMADO' where kind='contract' and uid='{U}'")
    antes=pdf(a,'firmado');ok('Nota original' in antes,'el firmado trae la observación que ya tenía')
    ok(obs(a,'  ')[0]==422 and obs(a,'x'*501)[0]==422,'vacía o de más de 500 letras: rechazada')
    ok(obs(C('consulta.asocim@agora.test'),'x')[0]==403,'consulta no puede agregar')
    with sync_playwright() as pw:
        br=pw.chromium.launch(executable_path='/opt/pw-browsers/chromium',args=['--no-sandbox'])
        for w,h,t in ((390,844,'Pagó la inscripción <b>en efectivo</b>'),(1280,800,'Cambió de horario')):
            pg=entrar(br,A,w,h);pg.goto(B+'/contratos/'+U);pg.locator('[data-act=observacion]').first.click();f=pg.locator('#layer form');f.locator('[type=submit]').click()
            ok('Escribe la observación' in f.inner_text(),f'{w}: vacía no se envía');f.locator('[name=texto]').fill(t);f.locator('[type=submit]').click();pg.locator('.notas-posfirma').get_by_text(t).wait_for()
            ok(not pg.errs and pg.evaluate('document.documentElement.scrollWidth<=innerWidth') and 'Invalid' not in pg.inner_text('.notas-posfirma'),f'{w}: se guarda y se ve en la ficha {pg.errs[:1]}')
            if os.environ.get('CAPTURA'):pg.wait_for_timeout(3500);pg.locator('.notas-posfirma').scroll_into_view_if_needed();pg.screenshot(path=f"{os.environ['CAPTURA']}/obs-{w}.png")
            pg.close()
        br.close()
    d=a.call('contratos/'+U)[1];ok(len(d['observacionesPosfirma'])==2 and d['observaciones']=='Nota original' and d['estado']=='FIRMADO','las dos quedan guardadas, sin cambiar la original ni el estado')
    ok(pdf(a,'firmado')==antes,'el PDF firmado sigue igual')
    x=pdf(a,'administrativo');ok(all(k in x for k in ('Nota original','Agregada después de la firma','efectivo','Cambió de horario')) and 'Firmado electrónicamente' not in x,'la copia administrativa las trae todas, sin firma')
finally:
    if U:db(f"delete from agora_signatures where contract_uid='{U}'");db(f"delete from agora_records where kind='contract' and uid='{U}'")
    db(f"delete from agora_settings where tenant_id={T} and setting_key='contratos.plantilla'")
    if PLA:subprocess.run(['mysql','--socket=/tmp/mdb/run/mysql.sock','agora_erp'],input="insert into agora_settings(tenant_id,setting_key,data) values(%d,'contratos.plantilla','%s')"%(T,PLA.replace('\\','\\\\').replace("'","''")),text=True)
print(f'{n} pruebas correctas')
