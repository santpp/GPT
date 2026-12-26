#!/usr/bin/env python3
# © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt.
"""Agora New App 2.50.7 · Subcuenta suspendida (pedido del usuario, 22 dic).
- Su gente inicia sesión, ve que está suspendida y no puede hacer nada; al suspender se cierran sus sesiones.
- Los enlaces de firma quedan en pausa (ver, PDF, firmar, copia firmada) y vuelven a servir al reactivar.
- Solo la agencia suspende o reactiva. Mientras dure no hay avisos y, al reactivar, no llegan los viejos de golpe.
- Una subcuenta suspendida ANTES de actualizar queda igual: la migración 033 cierra sus sesiones sin tocar sus datos.
Requiere la API local, la cuenta simulada y ASOCIM conectada. Uso: python3 tests/fixes-2507.py"""
import os,time
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'fixes-2370.py'),encoding='utf-8').read().split('creados=[]')[0])
SRV=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','servidor')
def cron():
    db("update ghl_sync_state set pulse_next_at=0,request_not_before=0,failures=0,rate_window_count=0")
    return subprocess.run(['php',os.path.join(SRV,'bin/cron.php'),'--once'],capture_output=True,text=True,env=dict(os.environ,AGORA_GHL_FAKE='http://127.0.0.1:8099',AGORA_PUSH_FAKE='http://127.0.0.1:8099',APP_ENV='development'),timeout=120)
def entrante(txt):
    urllib.request.urlopen(urllib.request.Request('http://127.0.0.1:8099/__entrante',data=json.dumps({'conversationId':'c0','body':txt}).encode(),headers={'Authorization':'Bearer pit-prueba','Content-Type':'application/json'})).read()
def n_avisos():return int(db(f"select count(*) from agora_notifications where tenant_id={T}"))
def huella():return db(f"select count(*),coalesce(sum(crc32(data)),0) from agora_records where tenant_id={T}"),db(f"select group_concat(concat(id,password_hash,active,auth_version) order by id) from agora_users where local_tenant_id={T}")
SES=f"select count(*) from agora_sessions s join agora_users u on u.id=s.user_id where u.local_tenant_id={T}"
PLA=[db(f"select data from agora_settings where tenant_id={T} and setting_key='{k}'") for k in ('contratos.plantilla','contratos.numero')]
creados=[]
def poner(du,estado):
    r=du.call('agency/accounts')[1];a=next(x for x in (r.get('items') or r.get('accounts') or r) if x['id']==T)
    return du.call('agency/accounts','PUT',{'id':T,'nombre':a['nombre'],'subcuenta':a['subcuenta'],'codigo':a['codigo'],'rubro':a.get('rubro') or '','moneda':a.get('moneda') or 'USD','notas':a.get('notas') or '','estado':estado})
SUF=str(int(time.time()))
MSJ='Tu espacio está suspendido. Escribe a tu agencia.'
try:
    db(f"update agora_tenants set status='activa' where id={T}");limpiar();cron()
    du=C('duena@example.test','Clave-Local-2026!');a=C(A);e=C('ejecutivo1.asocim@agora.test');otra=C('admin.streamingnet@agora.test')
    db(f"replace into agora_settings(tenant_id,setting_key,data) values({T},'contratos.plantilla','{{\"id\":\"asocim\",\"datos\":{{}}}}')")
    cli={'nombre':'María Pérez','cedula':'V-12345678','telefono':'+58 414 1112233','correo':'maria.num@example.test'};curso={'cuota_mensual':'100','meses':2,'mes_inicio':'2027-01','cuotas_por_mes':1}
    tok=[]
    for _ in range(2):
        U=a.call('contratos','POST',{'cliente':cli,'curso':curso})[1]['uid'];creados.append(U);tok.append(a.call(f'contratos/{U}/enviar','POST',{})[1]['enlace'].split('#')[1])
    ok(publico('sign?token='+tok[0])[0]==200,'con la subcuenta activa, el enlace de firma abre')
    # ---- 1 · La que ya estaba suspendida antes de actualizar
    antes=huella();db(f"update agora_tenants set status='inactiva' where id={T}")  # como la dejó la versión anterior: estado cambiado y sesiones abiertas
    ok(int(db(SES))>=2,'antes de actualizar: suspendida y con sesiones abiertas')
    db("delete from agora_schema where version='033_suspension.sql' or version=(select v from (select max(version) v from agora_schema where version like '0%') x)");publico('session/csrf')
    ok(db("select count(*) from agora_schema where version='033_suspension.sql'")=='1','la actualización se aplica sola')
    ok(db(SES)=='0' and a.call('me')[0]==401,'y cierra las sesiones que seguían abiertas en la suspendida')
    ok(otra.call('me')[0]==200 and du.call('me')[0]==200,'las de otras subcuentas y las de los dueños siguen')
    ok(huella()==antes and db(f"select status from agora_tenants where id={T}")=='inactiva','sin cambiar datos, claves ni el estado')
    # ---- 2 · Entra, pero no puede hacer nada
    limpiar();a=C(A);e=C('ejecutivo1.asocim@agora.test')
    st,me=a.call('me');ok(st==200 and me['suspendida']['estado']=='inactiva','puede iniciar sesión y se le informa que está suspendida')
    rutas=[('GET','workspace/inbox'),('GET','workspace/dashboard'),('GET','workspace/ventas'),('GET','workspace/usuarios'),('GET','contratos'),('GET','notificaciones'),('GET','ui/texts'),('GET','workspace/connections'),('GET','workspace/branding'),
     ('POST','contratos'),('POST','workspace/send'),('PUT','profile'),('POST','push'),('POST','admin/maintenance'),('POST','workspace/active')]
    malas=[(c is e,m,p,r) for c in (a,e) for m,p in rutas if (r:=c.call(p,m,None if m=='GET' else {'on':False,'connectionId':T}))[0]!=403 or r[1].get('error')!=MSJ]
    ok(not malas,f'{len(rutas)} rutas de consulta y guardado responden que está suspendida, para administración y ejecutivo {malas[:2]}')
    ok(db(f"select status from agora_tenants where id={T}")=='inactiva','la administración de la subcuenta no puede reactivarla (antes sí podía)')
    # ---- 3 · Contratos
    s0=publico('sign?token='+tok[0]);ok(s0[0]==403 and 'en pausa' in json.loads(s0[1])['error'],'el enlace de firma queda en pausa')
    ok(publico('sign/pdf?token='+tok[0])[0]==403 and publico('sign',{'token':tok[0],'name':'María Pérez','accept':True})[0]==403,'tampoco abre el PDF ni deja firmar')
    # ---- 4 · Avisos
    n0=n_avisos();entrante(f'Durante la suspensión {SUF}');cron();ok(n_avisos()==n0,'suspendida: no se crean avisos')
    # ---- 5 · Pantalla
    with sync_playwright() as pw:
        br=pw.chromium.launch(executable_path='/opt/pw-browsers/chromium',args=['--no-sandbox'])
        for w,h in ((1280,800),(390,844)):
            pg=entrar(br,A,w,h);pg.wait_for_selector('.susp');t=pg.inner_text('body')
            ok('Tu espacio está suspendido' in t and not any(x in t for x in ('null','undefined','GHL')),f'{w}px: al entrar ve que está suspendida')
            ok(pg.locator('.tb:visible,.side:visible,.tabbar:visible').count()==0 and pg.evaluate('document.documentElement.scrollWidth<=innerWidth'),f'{w}px: sin menú, barra ni avisos, y sin desborde')
            ok(pg.evaluate("[...document.querySelectorAll('.susp-acc .btn')].every(b=>b.getBoundingClientRect().height>=44)"),f'{w}px: botones de 44 px')
            pg.goto(B+'/bandeja');pg.wait_for_selector('.susp');ok(not pg.errs,f'{w}px: abrir un módulo por su dirección muestra lo mismo, sin errores {pg.errs[:1]}')
            if os.environ.get('CAPTURA'):pg.wait_for_timeout(2500);pg.screenshot(path=os.environ['CAPTURA']+f'/susp-{w}.png')
            pg.click('[data-susp-salir]');pg.wait_for_selector('input[type=password]');ok(True,f'{w}px: puede cerrar sesión')
        f=br.new_page(viewport={'width':390,'height':844});f.goto(B+'/firmar.html#'+tok[0]);f.wait_for_selector('#fin:not([hidden])')
        ok('Documento en pausa' in f.inner_text('#fin') and 'enlace nuevo' not in f.inner_text('#fin'),'el cliente final lee que el documento está en pausa')
        if os.environ.get('CAPTURA'):f.screenshot(path=os.environ['CAPTURA']+'/susp-firma.png')
        # ---- 6 · Reactivar
        ok(poner(du,'activa')[0]==200 and a.call('workspace/usuarios')[0]==200,'al reactivar desde la agencia, su gente trabaja otra vez')
        ok(publico('sign?token='+tok[0])[0]==200,'y el mismo enlace de firma vuelve a servir')
        cron();cron();ok(db(f"select count(*) from agora_notifications where tenant_id={T} and texto='Durante la suspensión {SUF}'")=='0','no llegan de golpe los avisos de lo que pasó suspendida')
        entrante(f'Después de reactivar {SUF}');cron()
        ok(int(db(f"select count(*) from agora_notifications where tenant_id={T} and texto='Después de reactivar {SUF}'"))>0,'los mensajes nuevos sí avisan')
        # ---- 7 · Suspender con la pantalla abierta
        ok(a.call('admin/maintenance','POST',{'on':True})[0]==403,'la administración de la subcuenta tampoco puede suspenderla')
        pg=entrar(br,A);pg.goto(B+'/bandeja');pg.wait_for_timeout(2500)
        ok(poner(du,'inactiva')[0]==200 and db(SES)=='0','suspender desde la agencia cierra todas sus sesiones')
        ok(du.call('me')[0]==200 and otra.call('me')[0]==200,'no toca las de la agencia ni las de otras subcuentas')
        pg.wait_for_selector('input[type=password]',timeout=26000);ok(True,'quien estaba dentro vuelve solo a la entrada, sin recargar')
        # «Entrar como» alguien de una suspendida: ve el aviso y puede salir
        uid=int(db(f"select id from agora_users where email='{A}'"));st,r=du.call('agency/entrar-como','POST',{'tenantId':T,'userId':uid})
        ok(st==200 and du.call('me')[1]['suspendida'] is not None,'«Entrar como» muestra lo que ve la persona')
        h={'Content-Type':'application/json','X-CSRF-Token':next(c.value for c in du.cj if c.name=='agora_csrf'),'X-Agora-Actuacion':r['contextoActuacion']}
        with du.op.open(urllib.request.Request(B+'/api/entrar-como/salir',data=b'{}',method='POST',headers=h)) as x:sal=x.status
        ok(sal==200 and du.call('me')[1]['suspendida'] is None,'y el dueño puede salir')
        poner(du,'activa');br.close()
    ok(huella()[1]==antes[1],'claves y usuarios quedan como estaban')
finally:
    db(f"update agora_tenants set status='activa' where id={T}")
    for U in creados:db(f"delete from agora_signatures where contract_uid='{U}'");db(f"delete from agora_records where kind='contract' and uid='{U}'")
    for k,v in zip(('contratos.plantilla','contratos.numero'),PLA):
        db(f"delete from agora_settings where tenant_id={T} and setting_key='{k}'")
        if v:subprocess.run(['mysql','--socket=/tmp/mdb/run/mysql.sock','agora_erp'],input="insert into agora_settings(tenant_id,setting_key,data) values(%d,'%s','%s')"%(T,k,v.replace('\\','\\\\').replace("'","''")),text=True)
print(f'{n} pruebas correctas')
