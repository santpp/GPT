#!/usr/bin/env python3
# © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt.
"""Agora New App 2.50.24 · El producto de una venta se elige siempre de los creados en Productos y servicios.
Prueba el formulario, «Agregar manual», la carga por Excel, los filtros y la unión de las ventas que traían el nombre escrito.
Uso: python3 tests/fixes-25024.py [carpeta para capturas]"""
import json,subprocess,uuid,datetime,sys
from sin_reporte import sin_reporte
from playwright.sync_api import sync_playwright
B='http://127.0.0.1:8090';P='Agora-Pruebas-2026!';n=0;CAP=sys.argv[1] if len(sys.argv)>1 else ''
def ok(c,m):
    global n
    if not c:raise SystemExit('FALLA: '+m)
    n+=1;print('PASS',m)
def db(q):return subprocess.run(['mysql','--default-character-set=utf8mb4','--socket=/tmp/mdb/run/mysql.sock','agora_erp','-N','-r','-e',q],capture_output=True,text=True,check=True).stdout.strip()
T=int(db("select local_tenant_id from agora_users where email='admin.asocim@agora.test'"));MAX=int(db('select coalesce(max(seq),0) from agora_records'))
CAT0=db(f"select data from agora_settings where tenant_id={T} and setting_key='catalogo.productos'")
def catalogo(t):db("update agora_settings set data='"+t.replace('\\','\\\\').replace("'","''")+f"' where tenant_id={T} and setting_key='catalogo.productos'")
hoy=datetime.datetime.now(datetime.timezone.utc).date();HOY=hoy.isoformat();U=uuid.uuid4().hex[:5]
MB=f'INTERNET 731{int(U,16)%90+10} Mbps';NUM=''.join(c for c in MB if c.isdigit());BUENO=f'Plan Fibra {NUM}';RARO=f'Servicio raro {U}';VIEJO=f'Plan viejo {U}'
with sync_playwright() as pw:
    br=pw.chromium.launch(executable_path='/opt/pw-browsers/chromium',args=['--no-sandbox'])
    def entrar(correo,w=1280,h=800):
        db('delete from agora_rate_limits');c=br.new_context(viewport={'width':w,'height':h},service_workers='block',has_touch=w<700,is_mobile=w<700,device_scale_factor=2 if CAP else 1)
        c.add_init_script("localStorage.setItem('agora.instalar.no','1')")
        t=c.request.get(B+'/api/session/csrf').json()['csrf'];r=c.request.post(B+'/api/login',headers={'X-CSRF-Token':t},data={'correo':correo,'clave':P});assert r.ok,r.status
        def api(ruta,datos=None,m=None):
            t=c.request.get(B+'/api/session/csrf').json()['csrf'];r=c.request.fetch(B+'/api/'+ruta,method=m or('POST' if datos is not None else 'GET'),data=datos,headers={'X-CSRF-Token':t,'X-Workspace-ID':str(T)})
            try:return r.status,r.json()
            except Exception:return r.status,{}
        return c,api
    errs=[]
    def pag(c,ruta):
        pg=c.new_page();pg.set_default_timeout(15000);pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('dialog',lambda d:d.accept());pg.goto(B+ruta);pg.wait_for_selector('#ag-entrada',state='detached',timeout=25000);return pg
    def foto(pg,nom):
        if CAP:pg.wait_for_timeout(350);pg.screenshot(path=f'{CAP}/{nom}.png')
    msj=lambda r:str(r.get('error') or r.get('message') or r)
    def venta(vid,producto,pid=''):
        plan=[{'n':1,'fecha':HOY,'monto':25,'estado':'pagado','pagadoEn':HOY,'pagadoPor':'Prueba'},{'n':2,'fecha':(hoy+datetime.timedelta(days=30)).isoformat(),'monto':25,'estado':'pendiente'}]
        d={'id':vid,'fecha':HOY,'fechaInicio':HOY,'cliente':{'nombre':'Persona Inventada '+vid[-1],'documento':'','correo':'inventada@example.test','telefono':'','direccion':'','empresa':''},'producto':producto,'productoId':pid,'monto':25,'total':50,'moneda':'USD','cobro':'recurrente','frecuencia':'mensual','cuotas':2,'cantidad':1,'sinFin':False,'notas':'','plan':plan,'oportunidadId':'','contactoId':'','oportunidadEnCuenta':False}
        db(f"insert into agora_records(tenant_id,kind,uid,label,status,period,data) values({T},'venta','{vid}','Persona · {producto}','al_dia','{HOY[:7]}','{json.dumps(d,ensure_ascii=False)}')")
    lee=lambda vid:json.loads(db(f"select data from agora_records where uid='{vid}'"))
    try:
        c=json.loads(CAT0)
        def prod(i,nom,**x):return {'id':i,'rubroId':'','nombre':nom,'codigo':'','tipo':'servicio','cobro':'recurrente','frecuencia':'mensual','precio':40,'moneda':'USD','activo':True,**x}
        c['productos']+=[prod('q-bueno',BUENO,codigo='F-1'),prod('q-pausado','Pausado '+U,activo=False)];catalogo(json.dumps(c,ensure_ascii=False))
        activos=[p['nombre'] for p in c['productos'] if p.get('activo') is not False]
        A,B1,C1,D1=[f'qp{U}{i}' for i in range(4)];venta(A,MB);venta(B1,MB);venta(C1,RARO);venta(D1,BUENO.upper())
        ca,ad=entrar('admin.asocim@agora.test')
        cuerpo=lambda v,**x:{**{k:v.get(k) for k in ('id','version','cliente','productoId','producto','cobro','monto','moneda','frecuencia','cuotas','cantidad','fechaInicio','diaCobro','fecha','notas')},**x}
        # ---- 1. el servidor no acepta un nombre escrito
        v=ad('workspace/ventas/contexto?ventaId='+A)[1]['venta']
        s,r=ad('workspace/ventas',cuerpo(v,producto='Inventado a mano'),'PUT');ok(s==422 and 'Elige un producto' in msj(r),f'un nombre escrito se rechaza ({s})')
        s,r=ad('workspace/ventas',cuerpo(v,notas='nota'),'PUT');ok(s==200 and r['venta']['producto']==MB,f'una venta vieja se puede editar sin perder su nombre ({s} {msj(r)[:80]})')
        fila=lambda p,**x:{'fecha':HOY,'cliente':'Fila Inventada '+U,'producto':p,'monto':'10','cobro':'Pago único',**x}
        s,r=ad('workspace/migracion/importar',{'modulo':'ventas','modo':'crear','manual':True,'desde':1,'filas':[fila('No existe '+U)]});ok(r.get('creados')==0 and 'lista' in json.dumps(r,ensure_ascii=False),'«Agregar manual» tampoco')
        s,r=ad('workspace/migracion/importar',{'modulo':'ventas','modo':'crear','filas':[fila(BUENO.lower(),id=f'qx{U}')]});x=lee(f'qx{U}');ok(x['productoId']=='q-bueno' and x['producto']==BUENO,'la carga por Excel se une con el producto del mismo nombre')
        # ---- 2. quién puede unir
        for correo in ('ejecutivo1.asocim@agora.test','consulta.asocim@agora.test'):
            ce,ej=entrar(correo);ok(ej('workspace/ventas/productos')[0]==403 and ej('workspace/ventas/productos',{'uniones':[]})[0]==403,correo.split('.')[0]+' no puede unir ventas');ce.close()
        # ---- 3. formulario: solo productos creados
        for w,h in ((1280,800),(390,844)):
            c,_=entrar('admin.asocim@agora.test',w,h);pg=pag(c,'/ventas');t=f'{w}px'
            [z.click() for z in pg.locator('[data-vg-tab=registradas]').all()[:1]];pg.locator('[data-vg-ver],[data-vg-editar]').first.wait_for(state='attached')
            op=pg.evaluate("[...document.querySelectorAll('[data-vg-prod] option')].map(o=>o.value).filter(Boolean)")
            creados={p['nombre'] for p in json.loads(db(f"select data from agora_settings where tenant_id={T} and setting_key='catalogo.productos'"))['productos']}
            ok(BUENO in op and 'Fuera de la lista' in op and MB not in op and RARO not in op and set(op)<=creados|{'Fuera de la lista'},t+': el filtro de Ventas solo muestra productos creados')
            pg.evaluate("id=>vgAbrir(null,{ventaId:id})",A) if pg.evaluate("typeof vgAbrir")=='function' else pg.locator(f'[data-vg-editar="{A}"]').first.evaluate('b=>b.click()')
            pg.wait_for_selector('.vg-form');pg.click('.vg-form [data-siguiente]');sel=pg.locator('.vg-form [name=productoId]')
            ops=pg.evaluate("[...document.querySelectorAll('.vg-form [name=productoId] option')].map(o=>o.textContent.trim())")
            ok(pg.locator('.vg-form [name=producto]').count()==0 and len(ops)==len(activos)+1 and all(any(a in o for o in ops) for a in activos),t+': el formulario es un desplegable con los productos creados')
            ok('no está en tu lista' in pg.inner_text('.vg-form [data-prod-info]') and MB in pg.inner_text('.vg-form [data-prod-info]'),t+': dice qué tenía escrito la venta');foto(pg,f'form-{w}')
            sel.select_option('q-bueno');ok(pg.input_value('.vg-form [name=monto]').startswith('25'),t+': elegir el producto no cambia el monto acordado')
            ok(pg.evaluate("document.documentElement.scrollWidth<=innerWidth"),t+': sin desborde');pg.close()
            # ---- 4. unir desde Productos y servicios
            pg=pag(c,'/productos');pg.wait_for_selector('[data-prod-unir]',state='attached');b=pg.locator('[data-prod-unir]');txt=b.inner_text()
            ok(MB in txt and RARO in txt and BUENO.upper() not in txt,t+': avisa qué nombres no están en la lista')
            i=pg.evaluate("n=>[...document.querySelectorAll('[data-prod-unir] li')].findIndex(l=>l.querySelector('b').textContent===n)",MB)
            ok(b.locator('select').nth(i).input_value()=='q-bueno',t+': sugiere el que corresponde');ok(pg.evaluate("document.documentElement.scrollWidth<=innerWidth"),t+': la lista no desborda');b.scroll_into_view_if_needed();foto(pg,f'unir-{w}')
            if w==1280:
                for q in b.locator('select').all():q.select_option('')
                ok(pg.locator('[data-prod-unir-ok]').is_disabled(),'sin elegir nada no se une');b.locator('select').nth(i).select_option('q-bueno');antes=lee(B1)
                with pg.expect_response(lambda r:r.url.endswith('/workspace/ventas/productos') and r.request.method=='POST') as r:pg.click('[data-prod-unir-ok]')
                ok(r.value.ok and r.value.json()['ventas']==2,'une las dos ventas '+r.value.text()[:90]);d=lee(B1)
                ok(d['productoId']=='q-bueno' and d['producto']==BUENO and d['codigo']=='F-1','la venta queda con el producto creado')
                ok(all(d[k]==antes[k] for k in ('monto','total','plan','cobro','cuotas','cliente','fecha')),'el monto, los cobros y lo pagado no cambian')
                pg.wait_for_selector('.toast, [data-prod-unir]');pg.wait_for_timeout(800);foto(pg,'unido');t2=pg.inner_text('[data-prod-unir]');ok(MB not in t2 and RARO in t2 and pg.locator('.prod-kpis').count()==1,'deja de salir en el aviso, queda lo pendiente y la pantalla no se queda cargando')
                db(f"update agora_records set data=json_set(data,'$.productoId','','$.producto','{MB}') where uid='{A}'")
            pg.close()
            sr=sin_reporte(T);sr.__enter__() # los cobros en vivo se ven en las subcuentas sin reporte mensual
            try:pg=pag(c,'/cobros');pg.wait_for_selector('[data-fa-prod]',state='attached');op=pg.evaluate("[...document.querySelectorAll('[data-fa-prod] option')].map(o=>o.value).filter(Boolean)")
            finally:sr.__exit__(None,None,None)
            ok(MB not in op and RARO not in op and set(op)<=creados|{'Fuera de la lista'},t+': el filtro de Cobros también');c.close()
        # ---- 5. «Agregar manual» es un desplegable
        c,_=entrar('admin.asocim@agora.test');pg=pag(c,'/ventas');[z.click() for z in pg.locator('[data-vg-tab=registradas]').all()[:1]];pg.locator('.xt-man, [data-reg-manual], button:has-text("Agregar manual")').first.click();pg.wait_for_selector('.te-form')
        ok(pg.locator('.te-form select[name=producto]').count()==1 and pg.locator('.te-form select[name=producto] option').count()==len(activos)+1,'«Agregar manual» elige entre los productos creados')
        # ---- 6. sin productos creados
        catalogo('{"rubros":[],"productos":[]}');pg=pag(c,'/ventas');[z.click() for z in pg.locator('[data-vg-tab=registradas]').all()[:1]];pg.locator('[data-vg-ver],[data-vg-editar]').first.wait_for(state='attached')
        ok('Fuera de la lista' not in pg.evaluate("[...document.querySelectorAll('[data-vg-prod] option')].map(o=>o.value)"),'sin productos creados los filtros muestran lo que haya')
        ok(ad('workspace/ventas/productos',{'uniones':[{'nombre':RARO,'productoId':'q-bueno'}]})[0]==422,'no se une con un producto que ya no existe')
        fr=pg.evaluate("document.body.innerText");ok(not any(z in fr for z in ('GoHighLevel','undefined','NaN')),'sin textos técnicos');ok(not errs,'sin errores de pantalla '+'; '.join(errs)[:200])
    finally:
        catalogo(CAT0);db(f"delete from agora_records where seq>{MAX}")
    br.close()
print(f'TODO PASS · {n} comprobaciones')
