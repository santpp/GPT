#!/usr/bin/env python3
# © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt.
"""Agora New App 2.44.0 · Pedidos del usuario:
  1. «Tengo usuarios con sus permisos buenos y no ven sus contactos»: quien ve solo lo suyo ya no depende de los permisos que su
     usuario tenga en la cuenta (la cuenta lista los de «solo lo asignado» aparte y nunca uno de lectura de contactos). Deciden los
     permisos de Ágora; la cuenta solo dice cuáles son los suyos.
  2. «Que no se envíe el correo de invitación al crear usuario»: por defecto se crea en la cuenta con una dirección interna sin
     buzón y se enlaza por id (la cuenta no tiene forma de apagar su correo de bienvenida).
  3. Ventana para instalar la app al entrar, si no está instalada (ordenador y teléfono).
Requiere la API local en :8090 y la cuenta simulada (ASOCIM conectada). Deja los datos como estaban. Uso: python3 tests/fixes-2440.py"""
import os,json,subprocess,time
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'widgets-ui.py'),encoding='utf-8').read().split('def abrir_ed')[0])
import urllib.request
E='ejecutivo1.asocim@agora.test';A='admin.asocim@agora.test'
def db(q):return subprocess.run(['mysql','--socket=/tmp/mdb/run/mysql.sock','agora_erp','-N','-e',q],capture_output=True,text=True).stdout.strip()
def fake(path):
    r=urllib.request.Request('http://127.0.0.1:8099'+path,headers={'Authorization':'Bearer pit-prueba'})
    return json.loads(urllib.request.urlopen(r).read())
def turno(f):
    for _ in range(3):
        st,d=f()
        if st!=429:return st,d
        time.sleep(min(30,int(d.get('retryAfter') or 3))+1)
    return st,d
T=int(db(f"select local_tenant_id from agora_users where email='{E}'"));EID=db(f"select id from agora_users where email='{E}'")
def nombres(c):
    st,d=turno(lambda:c.call(f'workspace/contacts?connectionId={c.ws}'));return st,sorted(x['name'] for x in d.get('items',[])) if st==200 else d.get('error')
# ---------- 1. Contactos de quien ve solo lo suyo
antes=db("select scopes from external_users where external_user_id='u-paola'")
try:
    db("update external_users set scopes='[\"conversations.readonly\",\"opportunities.readonly\"]' where external_user_id='u-paola'")
    limpiar();e=C(E)
    st,l=nombres(e)
    ok(st==200 and {'Camila Reyes','Lucía Fernández'}<=set(l) and 'Marcos Ortega' not in l,f'sin permisos de contactos en la cuenta, ve sus contactos (y solo los suyos) ({st} {l})')
    ok(turno(lambda:e.call(f'workspace/record?connectionId={e.ws}&contactId=k0'))[0]==200,'abre la ficha de un contacto suyo')
    ok(turno(lambda:e.call(f'workspace/record?connectionId={e.ws}&contactId=k1'))[0]==403,'pero no la de uno ajeno')
    ok(turno(lambda:e.call(f'workspace/contacts?connectionId={e.ws}&since=30d'))[0]==200,'el filtro por fecha también responde')
    ok(turno(lambda:e.call(f'workspace/inbox?connectionId={e.ws}'))[0]==200,'y la bandeja sigue igual')
    # los permisos de Ágora siguen mandando
    previo=db(f"select data from agora_settings where tenant_id={T} and setting_key='permissions.user.{EID}'")
    db(f"replace into agora_settings(tenant_id,setting_key,data) values({T},'permissions.user.{EID}','{json.dumps({'modulos':{'contactos':{'ver':False}}})}')")
    try:
        limpiar();e=C(E);st,_=e.call(f'workspace/contacts?connectionId={e.ws}')
        ok(st==403,f'si en Usuarios y roles le quitan «Contactos · ver», no los ve ({st})')
    finally:
        if previo:db(f"update agora_settings set data='{previo}' where tenant_id={T} and setting_key='permissions.user.{EID}'")
        else:db(f"delete from agora_settings where tenant_id={T} and setting_key='permissions.user.{EID}'")
    # usuario de la cuenta inactivo: mensaje claro
    db("update external_users set active=0 where external_user_id='u-paola'")
    db(f"replace into agora_settings(tenant_id,setting_key,data) values({T},'equipo.releido','{int(time.time())}')") # que no relea el equipo justo ahora (lo volvería a activar)
    limpiar();e=C(E);st,d=e.call(f'workspace/contacts?connectionId={e.ws}')
    ok(st==403 and 'enlaz' in (d.get('error') or '').lower() and 'GoHighLevel' not in json.dumps(d),f'si su usuario de la cuenta está inactivo, se le dice qué hacer ({st} {d.get("error")})')
finally:
    db(f"update external_users set scopes='{antes}',active=1 where external_user_id='u-paola'")
# ---------- 2. Crear en la cuenta sin su correo de bienvenida
def borrar():db("delete from agora_user_links where user_id in (select id from agora_users where email like '%.inv2440%@agora.test');delete from agora_users where email like '%.inv2440%@agora.test'")
borrar();limpiar();a=C(A)
try:
    st,r=a.call('workspace/usuarios/invitar','POST',{'nombre':'Nora Interna','correo':'nora.inv2440@agora.test','rol':'EJECUTIVO','enCuenta':True})
    cu=r.get('cuenta') or {}
    ok(st==200 and cu.get('ok') and cu.get('accion')=='creada' and cu.get('sinCorreo') is True,f'por defecto se crea en la cuenta sin su correo de bienvenida ({st} {cu})')
    us=fake('/__usuarios')['users']
    real=[u for u in us if u['email'].lower()=='nora.inv2440@agora.test']
    interna=[u for u in us if u['email']==f"agora-t{T}-u{r['id']}@sin-correo.agoradigital.app"]
    ok(not real and len(interna)==1,'en la cuenta queda con la dirección interna (sin buzón), no con su correo')
    st,l=a.call('workspace/usuarios');yo=next(x for x in l['items'] if x['correo']=='nora.inv2440@agora.test')
    ok(yo['enlace'] and yo['enlace']['id']==interna[0]['id'],'y queda enlazada por id con su persona de la cuenta')
    ok(r.get('invitacion',{}).get('enviada') is not None,'la invitación de Ágora sigue su camino (la de Ágora sí la recibe)')
    st,r2=a.call('workspace/usuarios/invitar','POST',{'nombre':'Omar Correo','correo':'omar.inv2440@agora.test','rol':'EJECUTIVO','enCuenta':True,'sinCorreo':False})
    ok(st==200 and r2['cuenta']['ok'] and any(u['email']=='omar.inv2440@agora.test' for u in fake('/__usuarios')['users']),'desmarcando la opción se crea con su correo, como antes')
    st,r3=a.call('workspace/usuarios/invitar','POST',{'nombre':'Pía Despues','correo':'pia.inv2440@agora.test','rol':'EJECUTIVO','enCuenta':False})
    st,r4=a.call('workspace/usuarios/cuenta','POST',{'id':r3['id']})
    ok(st==200 and r4.get('sinCorreo') is True and any(u['email']==f"agora-t{T}-u{r3['id']}@sin-correo.agoradigital.app" for u in fake('/__usuarios')['users']),'«Crear en la cuenta» después también va sin el correo de la cuenta')
finally:
    borrar()
# ---------- 3. Pantallas: la opción en «Invitar persona» y la ventana para instalar
FALSO="""()=>{const e=new Event('beforeinstallprompt',{cancelable:true});window.__pedido=0;e.prompt=()=>{window.__pedido++};e.userChoice=Promise.resolve({outcome:'dismissed'});dispatchEvent(e)}"""
with sync_playwright() as p:
    br=p.chromium.launch(executable_path='/opt/pw-browsers/chromium',args=['--no-sandbox'])
    limpiar();pg=entrar(br,A,1280,800);pg.wait_for_selector('#ag-entrada',state='detached',timeout=25000)
    pg.evaluate("()=>{try{sessionStorage.setItem('agora.push.preguntado','1');sessionStorage.setItem('agora.bio.preguntado','1');localStorage.setItem('agora.instalar.no','1')}catch{}}")
    pg.goto(B+'/usuarios');pg.wait_for_selector('text=Invitar persona',timeout=25000)
    if pg.locator('#layer .scrim').count():pg.keyboard.press('Escape');pg.wait_for_timeout(300)
    pg.locator('button:has-text("Invitar persona")').first.click();pg.wait_for_selector('[name=sinCorreo]',timeout=10000)
    sc=pg.locator('[data-sin-correo]')
    ok(sc.is_visible() and pg.locator('[name=sinCorreo]').is_checked(),'«Invitar persona»: «Sin el correo de bienvenida de la cuenta» viene marcada')
    pg.uncheck('[name=enCuenta]');ok(not sc.is_visible(),'y se esconde si no se crea en la cuenta')
    pg.check('[name=enCuenta]')
    if os.environ.get('CAPT'):pg.locator('[role=dialog]').screenshot(path=os.environ['CAPT']+'/2440-invitar.png')
    ok(not pg.errs,f'sin errores {pg.errs[:2]}')
    pg.context.close()
    for w,h,nom in ((1280,800,'ordenador'),(390,844,'teléfono')):
        limpiar();pg=entrar(br,E,w,h);pg.wait_for_selector('#ag-entrada',state='detached',timeout=25000)
        pg.evaluate("()=>{try{sessionStorage.setItem('agora.push.preguntado','1');sessionStorage.setItem('agora.bio.preguntado','1');localStorage.removeItem('agora.instalar.no');localStorage.setItem('agora.instalar.auto','1')}catch{}}")
        pg.reload();pg.evaluate(FALSO)
        pg.wait_for_selector('.inst-prompt',timeout=15000)
        ok(pg.locator('.inst-prompt h2, .inst-prompt h3').first.inner_text().strip()=='Instala Ágora',f'{nom}: al entrar sin tenerla instalada, aparece la ventana «Instala Ágora»')
        if os.environ.get('CAPT'):pg.locator('.inst-prompt [role=dialog], .inst-prompt').first.screenshot(path=os.environ['CAPT']+f'/2440-instalar-{nom}.png')
        if w==390:
            b=pg.locator('[data-inst-si]').bounding_box()
            ok(b and b['x']+b['width']<=390 and pg.evaluate("document.documentElement.scrollWidth<=innerWidth+1"),f'teléfono: la ventana cabe ({b})')
        pg.click('[data-inst-si]');pg.wait_for_timeout(500)
        ok(pg.evaluate('window.__pedido')==1 and not pg.locator('.inst-prompt').count(),f'{nom}: «Instalar» abre el aviso del sistema')
        pg.reload();pg.evaluate(FALSO);pg.wait_for_timeout(7000)
        ok(not pg.locator('.inst-prompt').count(),f'{nom}: en la misma sesión no vuelve a preguntar')
        ok(not pg.errs,f'{nom}: sin errores {pg.errs[:2]}')
        pg.context.close()
    # «No volver a preguntar» y ya instalada
    limpiar();pg=entrar(br,E,1280,800);pg.wait_for_selector('#ag-entrada',state='detached',timeout=25000)
    pg.evaluate("()=>{try{sessionStorage.setItem('agora.push.preguntado','1');localStorage.removeItem('agora.instalar.no');localStorage.setItem('agora.instalar.auto','1')}catch{}}")
    pg.reload();pg.evaluate(FALSO);pg.wait_for_selector('.inst-prompt',timeout=15000);pg.click('[data-inst-nunca]')
    ok(pg.evaluate("localStorage.getItem('agora.instalar.no')")=='1','«No volver a preguntar» lo recuerda en ese equipo')
    pg.evaluate("()=>sessionStorage.removeItem('agora.instalar.preguntado')");pg.reload();pg.evaluate(FALSO);pg.wait_for_timeout(7000)
    ok(not pg.locator('.inst-prompt').count(),'y no vuelve a aparecer')
    pg.context.close()
    limpiar();pg=entrar(br,E,1280,800);pg.wait_for_selector('#ag-entrada',state='detached',timeout=25000)
    pg.evaluate("()=>{try{sessionStorage.setItem('agora.push.preguntado','1');localStorage.setItem('agora.instalar.auto','1')}catch{}}")
    pg.reload();pg.wait_for_timeout(7000)
    ok(not pg.locator('.inst-prompt').count(),'si el navegador no ofrece instalarla (ya instalada o sin soporte), no se pregunta')
    pg.context.close()
    br.close()
# ---------- 4. Contratos por rol (revisión pedida por el usuario)
CUERPO={'cliente':{'nombre':'Prueba Rol 2440','cedula':'V-1','correo':'rol2440@example.test'},'curso':{'cuota_mensual':'50','meses':2,'mes_inicio':'2027-01','cuotas_por_mes':1}}
limpiar();e=C(E);st,d=e.call('contratos','POST',CUERPO);U=d.get('uid')
try:
    ok(st==200 and U,f'Ejecutivo crea su convenio ({st})')
    limpiar();e2=C('ejecutivo2.asocim@agora.test')
    ok(e2.call(f'contratos/{U}')[0] in(403,404) and U not in json.dumps(e2.call('contratos')[1]),'otro ejecutivo no ve ni abre ese convenio')
    for r in('supervisor','admin'):
        limpiar();c=C(f'{r}.asocim@agora.test');st,l=c.call('contratos')
        ok(st==200 and U in json.dumps(l),f'{r}: ve el convenio en la lista ({st})')
    limpiar();c=C('consulta.asocim@agora.test');st,l=c.call('contratos')
    ok(st==200 and U not in json.dumps(l),f'consulta ve solo lo suyo: no ve el convenio de otra persona ({st})')
    limpiar();cq=C('consulta.asocim@agora.test')
    ok(cq.call(f'contratos/{U}/editar','POST',{'curso':CUERPO['curso']})[0]==403,'consulta no edita convenios')
    previo=db(f"select data from agora_settings where tenant_id={T} and setting_key='permissions.user.{EID}'")
    db(f"replace into agora_settings(tenant_id,setting_key,data) values({T},'permissions.user.{EID}','{json.dumps({'modulos':{'convenios':{'editar':False}}})}')")
    try:
        limpiar();e=C(E)
        ok(e.call(f'contratos/{U}/revocar','POST',{})[0]==403 and e.call(f'contratos/{U}/cliente','POST',CUERPO['cliente'])[0]==403,'sin «Contratos · editar» no edita ni revoca (antes bastaba «crear»)')
        st,d2=e.call('contratos','POST',CUERPO)
        ok(st==200,'pero sí crea convenios nuevos');d2.get('uid') and db(f"delete from agora_records where kind='contract' and uid='{d2['uid']}'")
    finally:
        if previo:db(f"update agora_settings set data='{previo}' where tenant_id={T} and setting_key='permissions.user.{EID}'")
        else:db(f"delete from agora_settings where tenant_id={T} and setting_key='permissions.user.{EID}'")
    limpiar();e=C(E);ok(e.call(f'contratos/{U}/cliente','POST',CUERPO['cliente'])[0]==200,'con el permiso vuelve a editar su borrador')
finally:
    if U:db(f"delete from agora_records where kind='contract' and uid='{U}'")
print(f'OK · {n} comprobaciones')
