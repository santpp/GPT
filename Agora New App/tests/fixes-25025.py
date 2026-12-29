#!/usr/bin/env python3
# © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt.
"""Agora New App 2.50.25 · «Unir productos duplicados» de StreamingNet, desde Agencia: une lo seguro, pregunta lo dudoso y se puede deshacer.
Uso: python3 tests/fixes-25025.py [carpeta para capturas]"""
import json,subprocess,datetime,sys,uuid
from playwright.sync_api import sync_playwright
B='http://127.0.0.1:8090';n=0;CAP=sys.argv[1] if len(sys.argv)>1 else ''
def ok(c,m):
    global n
    if not c:raise SystemExit('FALLA: '+m)
    n+=1;print('PASS',m)
def db(q):return subprocess.run(['mysql','--default-character-set=utf8mb4','--socket=/tmp/mdb/run/mysql.sock','agora_erp','-N','-r','-e',q],capture_output=True,text=True,check=True).stdout.strip()
esc=lambda t:t.replace('\\','\\\\').replace("'","''")
T=int(db("select local_tenant_id from agora_users where email='admin.asocim@agora.test'"));MAX=int(db('select coalesce(max(seq),0) from agora_records'))
def lee(k):return db(f"select data from agora_settings where tenant_id={T} and setting_key='{k}'")
def pon(k,v):db(f"replace into agora_settings(tenant_id,setting_key,data) values({T},'{k}','{esc(v)}')" if v else f"delete from agora_settings where tenant_id={T} and setting_key='{k}'")
CL=('catalogo.productos','ventas.formato','productos.uniones');PREV={k:lee(k) for k in CL};HOY=datetime.date.today().isoformat()
def prod(i,nom,precio,**x):return {'id':i,'rubroId':'','nombre':nom,'codigo':'','tipo':'servicio','cobro':'recurrente','frecuencia':'mensual','precio':precio,'moneda':'USD','activo':True,**x}
def venta(vid,nom,monto,pid=''):
    d={'id':vid,'fecha':HOY,'fechaInicio':HOY,'cliente':{'nombre':'Persona Inventada '+vid,'documento':'','correo':'','telefono':'','direccion':'','empresa':''},'producto':nom,'productoId':pid,'monto':monto,'moneda':'USD','cobro':'recurrente','frecuencia':'mensual','cuotas':None,'cantidad':1,'sinFin':True,'notas':'nota','plan':[{'n':1,'fecha':HOY,'monto':monto,'estado':'pagado','pagadoEn':HOY,'pagadoPor':'Prueba'}],'oportunidadId':'','contactoId':'','oportunidadEnCuenta':False}
    db(f"insert into agora_records(tenant_id,kind,uid,label,status,period,data) values({T},'venta','{vid}','{esc('Persona · '+nom)}','al_dia','{HOY[:7]}','{esc(json.dumps(d,ensure_ascii=False))}')")
v=lambda vid:json.loads(db(f"select data from agora_records where uid='{vid}'"));lista=lambda:json.loads(lee('catalogo.productos'))['productos']
with sync_playwright() as pw:
    br=pw.chromium.launch(executable_path='/opt/pw-browsers/chromium',args=['--no-sandbox'])
    def entrar(correo,clave='Agora-Pruebas-2026!',w=1280,h=800):
        db('delete from agora_rate_limits');c=br.new_context(viewport={'width':w,'height':h},service_workers='block',has_touch=w<700,is_mobile=w<700,device_scale_factor=2 if CAP else 1)
        c.add_init_script("localStorage.setItem('agora.instalar.no','1')")
        t=c.request.get(B+'/api/session/csrf').json()['csrf'];r=c.request.post(B+'/api/login',headers={'X-CSRF-Token':t},data={'correo':correo,'clave':clave});assert r.ok,r.status
        def api(ruta,datos=None):
            t=c.request.get(B+'/api/session/csrf').json()['csrf'];r=c.request.fetch(B+'/api/'+ruta,method='POST' if datos is not None else 'GET',data=datos,headers={'X-CSRF-Token':t,'X-Workspace-ID':str(T)})
            try:return r.status,r.json()
            except Exception:return r.status,{}
        return c,api
    errs=[]
    def foto(pg,nom):
        if CAP:pg.wait_for_timeout(350);pg.screenshot(path=f'{CAP}/{nom}.png')
    R='agency/accounts/productos-streamingnet';hoy_otras=db(f"select uid from agora_records where tenant_id={T} and kind='venta' limit 0")
    db(f"update agora_records set kind='venta-oculta' where tenant_id={T} and kind='venta'") # solo cuentan las ventas de la prueba
    try:
        def base():
            db(f"delete from agora_records where seq>{MAX} and kind='venta'");pon('productos.uniones','')
            pon('catalogo.productos',json.dumps({'rubros':[],'productos':[prod('p300','Plan 300 Megas',25,codigo='F300'),prod('p300b','Internet 300 mbps',25),prod('p700','Fibra 700',30),prod('p1g','Plan 1 Giga',50),prod('p900','Plan 900',45),prod('p900b','Internet 900 Mbps',40),prod('hog','Plan Hogar 100',15),prod('emp','Plan Empresa 100',35)]},ensure_ascii=False))
            for a in [('u1','INTERNET 300 Mbps',25),('u2','INTERNET 300 Mbps',22),('u3','Plan 300 Megas',25,'p300'),('u4','Internet 300 mbps',25,'p300b'),('u5','INTERNET 700 Mbps',30),('u6','INTERNET 1000 Mbps',50),('u7','INTERNET 100 Mbps',15),('u8','Televisión',10),('u9','Plan Empresas 700',99),('u10','Internet 900 Mbps',40,'p900b')]:venta(*a)
        base();cd,du=entrar('duena@example.test','Clave-Local-2026!')
        # ---- 1. solo StreamingNet y solo desde Agencia
        pon('ventas.formato','');ok(du(R,{'id':T,'modo':'unir'})[0]==403,'otra subcuenta no la tiene')
        pon('ventas.formato','"streamingnet"')
        if du(R,{'id':T,'modo':'nada'})[0]==403:pon('ventas.formato',json.dumps({'id':'streamingnet'}))
        for q in ('admin','ejecutivo1','consulta'):
            c,a=entrar(q+'.asocim@agora.test');ok(a(R,{'id':T,'modo':'unir'})[0]==403,q+' no puede usarla');c.close()
        ok(len(lista())==8 and v('u1')['productoId']=='','y ningún intento cambió nada')
        antes={i:v(i) for i in ('u1','u2','u4','u5','u9')};L0=lista()
        # ---- 2. trabaja sola con un toque
        for w,h in ((1280,800),(390,844)):
            base();c,_=entrar('duena@example.test','Clave-Local-2026!',w,h);pg=c.new_page();pg.set_default_timeout(20000);pg.on('pageerror',lambda e:errs.append(str(e)));pg.goto(f'{B}/agencia/subcuenta/{T}');t=f'{w}px'
            pg.wait_for_selector('[data-acc-productos-sn]',state='attached')
            if w<700:pg.locator('section:has([data-acc-productos-sn]) .agency-section-toggle').click()
            foto(pg,f'boton-{w}')
            with pg.expect_response(lambda r:R in r.url) as r:pg.click('[data-acc-productos-sn]')
            x=r.value.json();ok(r.value.ok,t+f': corre al tocar el botón {x.get("ventas")} ventas, {x.get("productos")} repetidos');pg.wait_for_selector('[data-upd] h3');tx=pg.inner_text('[data-upd]');foto(pg,f'resultado-{w}')
            ok(pg.evaluate("document.documentElement.scrollWidth<=innerWidth"),t+': no desborda')
            ids=[p['id'] for p in lista()]
            ok('p300b' not in ids and 'p300' in ids and 'p900b' in ids and len(ids)==7,t+': quita solo el repetido igual y conserva el que tiene código')
            ok(all(v(i)['productoId']=='p300' and v(i)['producto']=='Plan 300 Megas' for i in ('u1','u2','u3','u4')),t+': las ventas de 300 quedan en un solo producto')
            ok(v('u5')['productoId']=='p700','una sola con esa velocidad y el mismo pago: se une');ok(v('u6')['productoId']=='p1g','1 giga es lo mismo que 1000 megas')
            ok(v('u7')['productoId']=='' and v('u8')['productoId']=='' and v('u9')['productoId']=='' and v('u10')['productoId']=='p900b',t+': lo dudoso no se toca')
            ok(all({k:z for k,z in v(i).items() if k not in ('productoId','producto','codigo','rubro')}=={k:z for k,z in antes[i].items() if k not in ('productoId','producto','codigo','rubro')} for i in antes),t+': montos, cobros, notas y cliente quedan iguales')
            ok(all(z in tx for z in ('INTERNET 100 Mbps','Televisión','Plan Empresas 700')) and pg.locator('[data-upd-par]').count()==1,t+': pregunta por lo dudoso y por los repetidos con distinto precio')
            # ---- 3. lo que decide la persona
            pg.select_option('[data-upd-par]','1' if x['repetidos'][0][1]['id']=='p900b' else '0')
            for i,d in enumerate(x['dudas']):pg.select_option(f'[data-upd-n="{i}"]',{'INTERNET 100 Mbps':'hog'}.get(d['nombre'],''))
            with pg.expect_response(lambda r:R in r.url) as r:pg.click('[data-upd-ok]')
            ok(r.value.ok and v('u7')['productoId']=='hog' and v('u8')['productoId']=='' and 'p900' not in [p['id'] for p in lista()],t+': une lo elegido y deja lo demás')
            # ---- 4. deshacer, dos veces
            for paso in (1,2):
                pg.wait_for_selector('[data-upd-des]:not([disabled])')
                with pg.expect_response(lambda r:R in r.url) as r:pg.click('[data-upd-des]')
                ok(r.value.ok,t+f': deshace la unión {paso}')
            pg.wait_for_selector('[data-upd-des]',state='detached')
            ok(lista()==L0 and all(v(i)==antes[i] for i in antes),t+': la lista y las ventas vuelven exactamente a como estaban')
            fr=pg.inner_text('body');ok(not any(z in fr for z in ('undefined','NaN','GoHighLevel')),t+': sin textos técnicos');c.close()
        # ---- 5. casos límite
        base();ok(du(R,{'id':T,'modo':'unir'})[1]['ventas']==5,'une cinco ventas');s,r=du(R,{'id':T,'modo':'unir'});ok(r['ventas']==0 and r['productos']==0 and r['hecho']==[],'repetirla no cambia nada')
        x=v('u1');x.update(productoId='p700',producto='Fibra 700');db(f"update agora_records set data='{esc(json.dumps(x,ensure_ascii=False))}' where uid='u1'")
        ok(du(R,{'id':T,'modo':'deshacer'})[0]==200 and v('u1')['productoId']=='p700' and v('u2')['productoId']=='','deshacer respeta una venta que alguien cambió después')
        ok(du(R,{'id':T,'modo':'deshacer'})[0]==409,'sin nada que deshacer, lo dice')
        ok(du(R,{'id':T,'modo':'elegidas','pares':[{'queda':'hog','sobra':'emp'}]})[0]==409 and du(R,{'id':T,'modo':'elegidas'})[0]==422,'no junta productos que no son el mismo')
        ok(not errs,'sin errores de pantalla '+'; '.join(errs)[:200])
    finally:
        db(f"delete from agora_records where seq>{MAX} and kind='venta'");db(f"update agora_records set kind='venta' where tenant_id={T} and kind='venta-oculta'")
        for k in CL:pon(k,PREV[k])
    br.close()
print(f'TODO PASS · {n} comprobaciones')
