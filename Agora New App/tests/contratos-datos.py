#!/usr/bin/env python3
# © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt.
"""Contratos: corregir los datos del cliente después de enviar y antes de firmar (pedido del usuario, 22 dic).
Requiere la API local y ASOCIM conectada. Uso: python3 tests/contratos-datos.py"""
import os,time
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'fixes-2370.py'),encoding='utf-8').read().split('creados=[]')[0])
PLA=db(f"select data from agora_settings where tenant_id={T} and setting_key='contratos.plantilla'")
U=None
try:
    limpiar();db(f"update agora_tenants set status='activa' where id={T}");a=C(A)
    db(f"replace into agora_settings(tenant_id,setting_key,data) values({T},'contratos.plantilla','{{\"id\":\"asocim\",\"datos\":{{}}}}')")
    cli={'nombre':'María Pérez','cedula':'V-12345678','telefono':'+58 414 1112233','correo':'maria.num@example.test'}
    U=a.call('contratos','POST',{'cliente':cli,'curso':{'cuota_mensual':'100','meses':2,'mes_inicio':'2027-01','cuotas_por_mes':1}})[1]['uid']
    t1=a.call(f'contratos/{U}/enviar','POST',{})[1]['enlace'].split('#')[1];ok(publico('sign?token='+t1)[0]==200,'enviado: el enlace abre')
    r=a.call(f'contratos/{U}/cliente','POST',cli);ok(r[0]==200 and publico('sign?token='+t1)[0]==200,'guardar sin cambios no toca el enlace')
    with sync_playwright() as pw:
        br=pw.chromium.launch(executable_path='/opt/pw-browsers/chromium',args=['--no-sandbox']);pg=entrar(br,A,390,844)
        pg.goto(B+'/contratos/'+U);pg.wait_for_selector('[data-act=cliente]');pg.wait_for_timeout(3000)
        if os.environ.get('CAPTURA'):pg.screenshot(path=os.environ['CAPTURA']+'/contrato-arriba.png')
        ok(pg.locator('.ph [data-act=cliente],header [data-act=cliente],[data-act=cliente]').first.bounding_box()['y']<500,'el botón para editar los datos se ve arriba');pg.locator('[data-act=cliente]').first.click();f=pg.locator('form[data-form=cliente]');f.wait_for()
        ok('el enlace anterior deja de servir' in pg.inner_text('body'),'la pantalla avisa antes de guardar')
        f.locator('[name=nombre]').fill('María José Pérez');f.locator('[name=cedula]').fill('V-87654321');f.locator('[type=submit]').click()
        pg.get_by_text('Versión 2 creada').first.wait_for()
        ok(not pg.errs and pg.evaluate('document.documentElement.scrollWidth<=innerWidth'),f'se crea la versión 2 desde el teléfono, sin errores {pg.errs[:1]}')
        if os.environ.get('CAPTURA'):pg.wait_for_timeout(600);pg.screenshot(path=os.environ['CAPTURA']+'/contrato-datos.png',full_page=True)
        br.close()
    d=a.call('contratos/'+U)[1];ok(d['estado']=='BORRADOR' and d['cliente']['nombre']=='María José Pérez' and d['cliente']['cedula']=='V-87654321' and d['calculo']['total_a_pagar'],'datos nuevos y mismas cuotas')
    ok(publico('sign?token='+t1)[0]!=200,'el enlace anterior ya no sirve')
    t2=a.call(f'contratos/{U}/enviar','POST',{})[1]['enlace'].split('#')[1];ok('María José' in json.dumps(json.loads(publico('sign?token='+t2)[1]),ensure_ascii=False),'el enlace nuevo muestra los datos corregidos')
    a.call(f'contratos/{U}/revocar','POST',{});r=a.call(f'contratos/{U}/cliente','POST',{**cli,'telefono':'+58 414 0000000'});ok(r[0]==200 and r[1]['version']==3,'con el enlace revocado también se corrige')
    db(f"update agora_records set data=json_set(data,'$.estado','FIRMADO'),status='FIRMADO' where kind='contract' and uid='{U}'")
    ok(a.call(f'contratos/{U}/cliente','POST',cli)[0]==409,'ya firmado, los datos no se cambian')
finally:
    if U:db(f"delete from agora_signatures where contract_uid='{U}'");db(f"delete from agora_records where kind='contract' and uid='{U}'")
    db(f"delete from agora_settings where tenant_id={T} and setting_key='contratos.plantilla'")
    if PLA:subprocess.run(['mysql','--socket=/tmp/mdb/run/mysql.sock','agora_erp'],input="insert into agora_settings(tenant_id,setting_key,data) values(%d,'contratos.plantilla','%s')"%(T,PLA.replace('\\','\\\\').replace("'","''")),text=True)
print(f'{n} pruebas correctas')
