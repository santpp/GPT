#!/usr/bin/env python3
# © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt.
"""Agora New App 2.50.20 · Venta ganada sin preguntar la oportunidad (abierta, ninguna o varias; nada cambia hasta registrar), sello
propio del número de control, permisos de Ventas por persona y pantallas (barra a 1280 px, Agenda y botones de Finanzas).
Con la API local, la cuenta simulada y ASOCIM conectada. Deja la base como estaba en lo que cambia. Uso: python3 tests/fixes-25020.py"""
import json,subprocess,uuid,datetime,time
from playwright.sync_api import sync_playwright
B='http://127.0.0.1:8090';FAKE='http://127.0.0.1:8099';P='Agora-Pruebas-2026!';n=0
def ok(c,m):
    global n
    if not c:raise SystemExit('FALLA: '+m)
    n+=1;print('PASS',m)
def db(q):return subprocess.run(['mysql','--default-character-set=utf8mb4','--socket=/tmp/mdb/run/mysql.sock','agora_erp','-N','-e',q],capture_output=True,text=True,check=True).stdout.strip()
T=int(db("select local_tenant_id from agora_users where email='admin.asocim@agora.test'"))
with sync_playwright() as pw:
    br=pw.chromium.launch(executable_path='/opt/pw-browsers/chromium',args=['--no-sandbox'])
    control=pw.request.new_context(extra_http_headers={'Authorization':'Bearer pit-pruebas-locales'})
    def entrar(correo,clave=P,w=1280,h=800):
        db('delete from agora_rate_limits');c=br.new_context(viewport={'width':w,'height':h},service_workers='block',has_touch=w<700,is_mobile=w<700)
        t=c.request.get(B+'/api/session/csrf').json()['csrf'];r=c.request.post(B+'/api/login',headers={'X-CSRF-Token':t},data={'correo':correo,'clave':clave});assert r.ok,r.status
        def api(ruta,datos=None,m=None):
            for _ in range(6): # la cuenta pide esperar entre acciones: la pantalla repite sola y aquí igual
                x=una(ruta,datos,m)
                if x[0]!=429:return x
                db('delete from agora_rate_limits');time.sleep(2)
            return x
        def una(ruta,datos,m):
            t=c.request.get(B+'/api/session/csrf').json()['csrf'];r=c.request.fetch(B+'/api/'+ruta,method=m or('POST' if datos is not None else 'GET'),data=datos,headers={'X-CSRF-Token':t,'X-Workspace-ID':str(T)})
            try:return r.status,r.json()
            except Exception:return r.status,{}
        return c,api
    c,api=entrar('admin.asocim@agora.test')
    opps=lambda k:api(f'workspace/opportunities?connectionId={T}&contactId={k}&refresh=1')[1]['items']
    estado=lambda i:control.get(f'{FAKE}/opportunities/{i}').json()['opportunity']
    nueva=lambda k,nom,st='open':api(f'workspace/opportunity/new?connectionId={T}&contactId={k}',{'name':nom,'pipelineId':'p1','status':st,'requestId':uuid.uuid4().hex})[1]['id']
    cerrar=lambda i:api(f'workspace/opportunity/status?connectionId={T}&opportunityId={i}',{'status':'abandoned','requestId':uuid.uuid4().hex})
    abiertas=lambda k:[o for o in opps(k) if o['status']=='open']
    # ---- contacto de prueba: el mismo para los tres casos
    K='k1'
    for o in abiertas(K):cerrar(o['id'])
    errs=[]
    def ficha(c):
        pg=c.new_page();pg.set_default_timeout(15000);pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('dialog',lambda d:d.accept())
        pg.goto(B+'/inicio');pg.wait_for_selector('#ag-entrada',state='detached',timeout=25000);return pg
    def abrir(pg):
        pg.evaluate("([t,k])=>{window.agoraGanar({connection:String(t),contactId:k,nombre:'Contacto de prueba'})}",[T,K]);pg.wait_for_selector('.vg-form')
    def registrar(pg,nombre):
        pg.fill('.vg-form [name=nombre]',nombre)
        if pg.locator('.vg-form [name=actualizarNombreContacto]').count():pg.locator('.vg-form label:has([name=actualizarNombreContacto])').click()
        pg.click('.vg-form [data-siguiente]')
        if pg.locator('.vg-form [name=productoId]').count():pg.select_option('.vg-form [name=productoId]','')
        pg.fill('.vg-form [name=producto]','Curso de prueba');pg.locator('.vg-form [name=cobro][value=venta]').check(force=True);pg.fill('.vg-form [name=monto]','75')
        pg.click('.vg-form [data-siguiente]');pg.click('.vg-form [data-siguiente]')
        with pg.expect_response(lambda r:r.url.endswith('/api/workspace/ventas') and r.request.method=='POST') as r:pg.click('.vg-form [data-guardar]')
        return r.value
    hechas=[]
    try:
        for w,h in ((1280,800),(390,844)):
            c2,_=entrar('admin.asocim@agora.test',P,w,h);pg=ficha(c2);t=f'{w}px'
            # 1. una abierta
            db('delete from agora_rate_limits');db('update ghl_sync_state set request_not_before=0,failures=0');o1=nueva(K,'Diplomado A');abrir(pg);txt=pg.locator('.vg-form').inner_text()
            ok('Diplomado A' in txt and 'Qué oportunidad se ganó' not in txt and pg.locator('[data-vg-otra]').count()==0,f'{t}: entra directo con la oportunidad abierta, sin preguntar')
            ok((pg.locator('.vg-form .vf-pa').count()==4) if w>700 else '1 de 4' in pg.locator('[data-vg-cuenta]').inner_text(),f'{t}: son 4 pasos')
            ok(pg.evaluate('document.documentElement.scrollWidth')<=w,f'{t}: sin desborde')
            pg.locator('.vg-form [data-close]:visible').first.click();pg.wait_for_timeout(500)
            ok(estado(o1)['status']=='open',f'{t}: cancelar no cambia nada en la cuenta')
            abrir(pg);r=registrar(pg,'Cliente Uno');ok(r.ok and r.request.post_data_json['oportunidadId']==o1,f'{t}: la venta queda en esa oportunidad ({r.status})');hechas.append(r.json()['venta']['id'])
            x=estado(o1);ok(x['status']=='won' and float(x['monetaryValue'])==75,f'{t}: al registrar queda ganada con el monto');pg.wait_for_timeout(700);pg.keyboard.press('Escape')
            # 2. ninguna abierta
            pg=ficha(c2);antes={o['id'] for o in opps(K)};abrir(pg);ok('se abre la oportunidad' in pg.locator('.vg-form').inner_text(),f'{t}: sin abiertas, lo dice y sigue')
            ok({o['id'] for o in opps(K)}==antes,f'{t}: abrir el formulario no crea nada')
            r=registrar(pg,'Cliente Dos');ok(r.ok,f'{t}: se registra sin oportunidad previa ({r.status} {r.text()[:120] if not r.ok else ""})');v=r.json()['venta'];hechas.append(v['id'])
            x=estado(v['oportunidadId']);ok({o['id'] for o in opps(K)}-antes=={v['oportunidadId']} and x['status']=='won' and float(x['monetaryValue'])==75 and x['name']=='Venta · Cliente Dos',f'{t}: se abrió una sola oportunidad y quedó ganada')
            pg.wait_for_timeout(700);pg.keyboard.press('Escape')
            # 3. varias abiertas
            db('delete from agora_rate_limits');pg=ficha(c2);a,b=nueva(K,'Curso B'),nueva(K,'Curso C');abrir(pg);pg.click('[data-vg-otra]');ok(pg.locator('[data-vg-ops] [name=op]').count()==2,f'{t}: con varias abiertas se puede cambiar')
            otra=pg.locator('[data-vg-ops] [name=op]:not(:checked)').get_attribute('value');pg.locator(f'[data-vg-ops] label:has([value="{otra}"])').click();pg.wait_for_timeout(1500)
            ok(pg.locator('.vg-form .vf-oport b').first.inner_text()=={a:'Curso B',b:'Curso C'}[otra],f'{t}: el formulario pasa a la elegida')
            # perdido con una sola: tampoco pregunta
            pg.keyboard.press('Escape');cerrar(a);cerrar(b);c2.close()
        ok(not errs,f'sin errores de consola {errs[:2]}')
        # ---- ejecutivo: no abre la venta de un contacto ajeno
        _,eje=entrar('ejecutivo1.asocim@agora.test')
        ajenos=[k for k in ('k0','k1','k2','k3','k4','k5') if eje(f'workspace/ventas/contexto?contactoId={k}')[0]==403];ok(ajenos and len(ajenos)<6,f'el ejecutivo solo abre la venta de sus contactos (403 en {len(ajenos)} de 6)')
        ok(eje('workspace/ventas/contexto?contactoId=../x')[0] in (400,404,422),'un contacto inválido se rechaza')
        # ---- permisos de Ventas por persona
        uid=db("select id from agora_users where email='consulta.asocim@agora.test'");clave=f'permissions.user.{uid}'
        _,con=entrar('consulta.asocim@agora.test');ok(con('workspace/ventas')[1]['canEdit'] is False,'consulta sin permisos no puede editar ventas')
        antes_p=db(f"select data from agora_settings where tenant_id={T} and setting_key='{clave}'")
        db(f"insert into agora_settings(tenant_id,setting_key,data) values({T},'{clave}','{{\"modulos\":{{\"ventas\":{{\"editar\":true}}}}}}') on duplicate key update data=values(data)")
        ok(con('workspace/ventas')[1]['canEdit'] is True,'con Ventas → Editar encendido, sí puede (antes mandaba el rol)')
        db(f"update agora_settings set data='{antes_p}' where tenant_id={T} and setting_key='{clave}'" if antes_p else f"delete from agora_settings where tenant_id={T} and setting_key='{clave}'")
        # ---- sello del número de control
        _,adm=c,api;cli={'nombre':'Cliente Sello','rif':'V-12345678-0','direccion':'Caracas'};lin=[{'descripcion':'Curso','cantidad':1,'precio':10,'alicuota':'G'}]
        def emitir():
            s,d=api('workspace/facturas',{'tipo':'FAC','moneda':'VES','cliente':cli,'lineas':lin});assert s==200,(s,d);s,e=api('workspace/facturas/emitir',{'uid':d['uid']});assert s==200,(s,e);return e
        s0,v0=api('workspace/fiscal/verificar')
        f1,f2=emitir(),emitir();h=db(f"select hash from agora_fiscal_documents where uid='{f1['uid']}'")
        s,r=api('workspace/facturas/control',{'uid':f1['uid'],'control':'00-'+str(uuid.uuid4().int)[:8]});ok(s==200,f'el número de control se pone después de emitir la siguiente ({s} {str(r)[:100]})')
        ok(db(f"select hash from agora_fiscal_documents where uid='{f1['uid']}'")==h,'el sello de emisión no cambia')
        s,v=api('workspace/fiscal/verificar');mal=[p for p in v['problemas'] if p['documento'] in (f1['numero_texto'],f2['numero_texto'])];ok(not mal,f'«Verificar» no encuentra el eslabón roto {mal}');print('  cadena:',v['integro'],v['documentos'],len(v['problemas']),len(v['avisos']),'antes',len(v0['problemas']))
        for campo in ('control_hash','hash'):
            e=subprocess.run(['mysql','--socket=/tmp/mdb/run/mysql.sock','agora_erp','-e',f"update agora_fiscal_documents set {campo}=repeat('a',64) where uid='{f1['uid']}'"],capture_output=True,text=True);ok('INMUTABLE' in e.stderr,f'la base impide cambiar {campo} a mano')
        # ---- Finanzas: «1.500» son mil quinientos; quien no ve dinero no lo recibe; un aporte se anula desde el estado de cuenta
        f=con('workspace/finanzas')[1];ok(not f.get('presupuesto') and not f.get('config',{}).get('saldoInicial') and {x['tipo'] for x in f['registros']}<={'pausa','accion'},'consulta no recibe saldo, presupuesto ni movimientos')
        s,inv=api('workspace/finanzas',{'tipo':'inversionista','datos':{'nombre':'Inversionista Prueba'}});iid=inv['item']['id']
        pg=c.new_page();pg.goto(B+'/inversionistas')
        pg.wait_for_selector(f'[data-fin=aporte][data-id="{iid}"]')
        pg.click(f'[data-fin=aporte][data-id="{iid}"]');pg.fill('#layer [name=concepto]','Aporte prueba 25020');pg.fill('#layer [name=monto]','1.500');pg.click('#layer [type=submit]');pg.wait_for_selector('#layer form',state='detached')
        x=db("select monto_usd from agora_fin where datos like '%Aporte prueba 25020%' order by id desc limit 1");ok(float(x)==1500,f'«1.500» se guarda como 1.500 ({x})')
        pg.click(f'[data-fin=inv-estado][data-id="{iid}"]');pg.click('[data-ec-anular]');pg.fill('#layer [name=motivo]','Monto equivocado');pg.click('#layer [type=submit]');pg.wait_for_selector('#layer form',state='detached')
        ok(db("select anulado_at is not null from agora_fin where datos like '%Aporte prueba 25020%' order by id desc limit 1")=='1','y se anula desde el estado de cuenta');pg.close()
        # ---- pantallas a 1280 px
        pg=c.new_page();CR="""()=>{const v=[...document.querySelectorAll('#tb .tb-start,#tb .crumb,#tb .per,#tb .tb-tasa,#tb .tb-search,#tb .tb-r > *')].filter(e=>e.getBoundingClientRect().width>0),o=[];for(let i=0;i<v.length;i++)for(let j=i+1;j<v.length;j++){if(v[i].contains(v[j])||v[j].contains(v[i]))continue;const a=v[i].getBoundingClientRect(),b=v[j].getBoundingClientRect();if(Math.min(a.right,b.right)-Math.max(a.left,b.left)>1)o.push(v[i].className+' × '+v[j].className)}return [o,[...document.querySelectorAll('#tb .crumb-here > span')].some(e=>e.scrollWidth>e.clientWidth+1)]}"""
        for w in (1100,1280,1440):
            pg.set_viewport_size({'width':w,'height':800});pg.goto(B+'/gastos');pg.wait_for_selector('#tb .per');pg.wait_for_timeout(900);x=pg.evaluate(CR);ok(not x[0] and not x[1],f'{w}px: en Gastos la barra no se encima ni corta el nombre {x}')
        d=(datetime.date.today()-datetime.timedelta(days=0)).isoformat();s,r=api('workspace/finanzas',{'tipo':'egreso','datos':{'clase':'gasto','moneda':'USD','categoria':'materiales','concepto':'Prueba 25020','proveedor':'Prueba','monto':1,'fecha':d,'pagado':False,'vence':d}})
        pg.set_viewport_size({'width':1280,'height':800});pg.goto(B+'/gastos');pg.wait_for_selector('.fin-acts [data-fin=egreso-editar]');x=pg.evaluate("()=>[...document.querySelectorAll('.fin-acts button')].filter(b=>b.scrollWidth>b.clientWidth+1).map(b=>b.textContent)");ok(not x,f'los botones de la fila muestran su texto completo {x}')
        ini=datetime.datetime.now(datetime.timezone.utc).replace(hour=14,minute=0,second=0,microsecond=0)
        s,r=api('workspace/agenda',{'titulo':'Revisión general de inscripciones y documentos pendientes','inicio':ini.isoformat(),'fin':(ini+datetime.timedelta(hours=1)).isoformat(),'lugar':'Sala 1','invitados':[]})
        pg.goto(B+'/agenda');pg.wait_for_selector('.ag-semana .ag-chip');x=pg.evaluate("()=>[...document.querySelectorAll('.ag-semana .ag-chip')].filter(e=>e.getBoundingClientRect().right>e.closest('.ag-dia').getBoundingClientRect().right).length");ok(x==0,'Agenda: cada reunión cabe en su día')
    finally:
        for o in abiertas(K):cerrar(o['id'])
        for v in hechas:db(f"delete from agora_records where kind='venta' and uid='{v}'")
        db("delete from agora_fin where datos like '%Aporte prueba 25020%' or datos like '%Inversionista Prueba%' or datos like '%Prueba 25020%'")
        db("delete from agora_records where kind='tarea' and data like '%Curso de prueba%'")
        br.close()
print(n,'comprobaciones')
