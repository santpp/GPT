#!/usr/bin/env python3
# © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt.
"""Agora New App 2.32.0 · Acceso biométrico (llave del equipo, estándar WebAuthn). Pedido del usuario.
Usa el lector de huella virtual de Chromium. Los navegadores no aceptan una IP como dominio de la llave, así que la prueba
cambia por un momento app_url a http://localhost:8090 en la configuración local (y la deja como estaba al final).
 - Sin sesión no se activa; con sesión se activa (aviso en el teléfono) y se guarda solo la llave pública.
 - Se entra sin clave ni código; un reto no se puede usar dos veces; una firma alterada no entra.
 - «Quitar» desactiva ese equipo; cambiar la clave (auth_version) invalida las llaves de antes.
 - En el ordenador no aparece el aviso. Nada de errores en pantalla.
Requiere la API local en :8090. Uso: python3 tests/biometria.py"""
import os,re,json,subprocess
import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));from menu_cuenta import abrir_cuenta
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'widgets-ui.py'),encoding='utf-8').read().split('adm=limpiar_datos()')[0])
B='http://localhost:8090';SHOT=os.environ.get('SHOT','/tmp')
CFG=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','servidor','config','config.php')
def sql(q):return subprocess.run(['mysql','--socket=/tmp/mdb/run/mysql.sock','-N','-r','agora_erp','-e',q],capture_output=True,text=True).stdout.strip()
U='ejecutivo1.asocim@agora.test'
# 2.49.2: la invitación a los avisos («Activa los avisos») y la de instalar usan la misma clase .bio-prompt; aquí se mira solo la del acceso biométrico
BIOP='.bio-prompt:not(.push-prompt):not(.inst-prompt)'
original=open(CFG,encoding='utf-8').read()
open(CFG,'w',encoding='utf-8').write(original.replace("'app_url'=>'http://127.0.0.1:8090'","'app_url'=>'http://localhost:8090','dominios'=>['https://nueva.agoradigital.app']"))
uid=sql(f"select id from agora_users where email='{U}'")
sql(f"delete from agora_passkeys where user_id={uid}")
def lector(pg):
    s=pg.context.new_cdp_session(pg);s.send('WebAuthn.enable')
    return s,s.send('WebAuthn.addVirtualAuthenticator',{'options':{'protocol':'ctap2','transport':'internal','hasResidentKey':True,'hasUserVerification':True,'isUserVerified':True,'automaticPresenceSimulation':True}})['authenticatorId']
def pantalla(pg,u=None):
    pg.goto(B+'/entrar');pg.wait_for_timeout(1500)
    if u:pg.locator('#lg-mail').fill(u);pg.locator('#lg-pw').fill(P);pg.keyboard.press('Enter');pg.wait_for_timeout(3500)
try:
    limpiar()
    # Sin sesión no se puede activar
    c=C.__new__(C);import http.cookiejar;c.cj=http.cookiejar.CookieJar();c.op=urllib.request.build_opener(urllib.request.HTTPCookieProcessor(c.cj));c.ws=None
    c.call('session/csrf');st,_=c.call('biometria/opciones','POST',{})
    ok(st==401,'sin sesión no se puede activar la huella')
    st,d=c.call('biometria/entrar','POST',{'id':'abc','clientDataJSON':'e30','authenticatorData':'AA','signature':'AA'})
    ok(st==401 and 'codigo' in d,f'una respuesta inventada no entra ({st})')
    # Otra dirección configurada ('dominios') también puede usar Ágora; una cualquiera, no.
    def con_origen(o):
        csrf=next((k.value for k in c.cj if k.name=='agora_csrf'),'')
        r=urllib.request.Request(B+'/api/biometria/opciones-entrar',data=b'{}',method='POST',headers={'Content-Type':'application/json','X-CSRF-Token':csrf,'Origin':o,'Cookie':'agora_csrf='+csrf})
        try:return urllib.request.urlopen(r).status
        except urllib.error.HTTPError as e:return e.code
    limpiar()
    _o=(con_origen('https://nueva.agoradigital.app'),con_origen('https://otro-sitio.example'))
    ok(_o==(200,403),f'una dirección extra configurada abre el mismo Ágora; otra cualquiera no {_o}')
    with sync_playwright() as pw:
        br=pw.chromium.launch(executable_path='/opt/pw-browsers/chromium',args=['--no-sandbox'])
        ctx=br.new_context(viewport={'width':390,'height':844},service_workers='block');ctx.add_init_script("try{localStorage.setItem('agora.avisos.auto','1');sessionStorage.setItem('agora.push.preguntado','1')}catch(e){}");pg=ctx.new_page()
        errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
        cdp,aid=lector(pg)
        pantalla(pg,U)
        ok(pg.locator('.lg-bio').is_visible(),'en la entrada el botón está siempre a la vista') if '/entrar' in pg.url else None
        pg.wait_for_selector(BIOP,timeout=15000)
        t=pg.inner_text(BIOP)
        ok('Activa el acceso biométrico' in t and 'huella' not in t.lower() and 'rostro' not in t.lower(),'al entrar se pregunta por el acceso biométrico (sin hablar de huella ni rostro)')
        pg.click(BIOP+' [data-close]');pg.wait_for_timeout(800)
        pg.reload();pg.wait_for_timeout(6500)
        ok(pg.locator(BIOP).count()==0,'«Ahora no» no vuelve a preguntar mientras sigue la misma entrada')
        ctx.clear_cookies();pantalla(pg,U);pg.wait_for_selector(BIOP,timeout=15000)
        ok(True,'al entrar otra vez se vuelve a preguntar')
        pg.screenshot(path=SHOT+'/bio-aviso.png')
        pg.click('.bio-prompt [data-bio-si]');pg.wait_for_timeout(2500)
        fila=sql(f"select alg,length(public_key),nombre,auth_version from agora_passkeys where user_id={uid}").split('\t')
        ok(len(fila)==4 and fila[0]=='-7' and 'BEGIN PUBLIC KEY' in sql(f"select public_key from agora_passkeys where user_id={uid}"),f'se guarda solo la llave pública del equipo ({fila[:3]})')
        ok(pg.locator(BIOP).count()==0,'la ventana se cierra al activarlo')
        # Salir y entrar con la huella
        ctx.clear_cookies();pantalla(pg)
        ok(pg.locator('.lg-bio').is_visible() and 'Acceso biométrico' in pg.inner_text('.lg-bio'),'en la entrada aparece «Acceso biométrico»')
        pg.screenshot(path=SHOT+'/bio-entrada.png')
        cuerpos=[]
        pg.on('request',lambda r:cuerpos.append(r.post_data) if r.url.endswith('/api/biometria/entrar') else None)
        pg.click('.lg-bio');pg.wait_for_timeout(4500)
        ok('/entrar' not in pg.url and pg.evaluate("!!document.querySelector('#tabbar, main#app')"),f'se entra con la huella, sin clave ni código ({pg.url})')
        pg.wait_for_timeout(5000);ok(pg.locator(BIOP).count()==0,'con el acceso biométrico activo en este equipo no se pregunta')
        ok(sql(f"select count(*) from agora_passkeys where user_id={uid} and last_used_at is not null")=='1','queda anotado cuándo se usó')
        ok(sql(f"select count(*) from agora_access_log where user_id={uid} and uso='huella' and evento='correcto'")!='0','el ingreso queda en el registro de accesos')
        # Repetir la misma respuesta (reto ya usado) y alterar la firma
        cuerpo=json.loads(cuerpos[0]);limpiar()
        st,d=c.call('biometria/entrar','POST',cuerpo)
        ok(st==401 and 'venció' in d.get('error',''),f'la misma respuesta no sirve dos veces ({st} {d.get("error")})')
        st,o=c.call('biometria/opciones-entrar','POST',{})
        ok(st==200 and o['rpId']=='localhost' and o['userVerification']=='required','el servidor exige verificar a la persona (huella, rostro o PIN)')
        # Firma alterada: no entra
        def alterar(route):
            d=json.loads(route.request.post_data);sig=bytearray(__import__('base64').urlsafe_b64decode(d['signature']+'=='));sig[-3]^=0x55
            d['signature']=__import__('base64').urlsafe_b64encode(bytes(sig)).decode().rstrip('=');route.continue_(post_data=json.dumps(d))
        ctx.clear_cookies();limpiar();pantalla(pg);pg.route('**/api/biometria/entrar',alterar);pg.click('.lg-bio');pg.wait_for_timeout(3000);pg.unroute('**/api/biometria/entrar')
        ok('/entrar' in pg.url and 'No se pudo comprobar tu acceso biométrico' in pg.inner_text('.lg-card'),'una firma alterada no entra')
        ok(pg.locator('.lg-bio').is_visible(),'y el botón sigue para volver a intentarlo')
        pg.click('.lg-bio');pg.wait_for_timeout(4000)
        ok('/entrar' not in pg.url,'el siguiente intento con la huella correcta entra')
        # Tutorial: al final, el botón de usuario y el acceso biométrico
        pg.goto(B+'/contactos');pg.wait_for_timeout(4000)
        # 2.50.4: la invitación a los avisos sale cada vez que se abre Ágora (2.49.2); aquí se apaga con agora.push.preguntado y, si quedara otra, se cierra como lo haría la persona
        for _ in range(3):
            if not pg.locator('.modal.bio-prompt').count():break
            pg.locator('.modal.bio-prompt [data-close]').first.click();pg.wait_for_timeout(900)
        pg.click('#b-ath');pg.wait_for_timeout(600);pg.click('[data-ay="tutorial"]');pg.wait_for_timeout(1200)  # 2.46.47 · el tutorial se abre desde Atenea
        vistos=[]
        for _ in range(25):
            if pg.locator('.tour-card').count()==0:break
            tt=pg.inner_text('.tour-card h3');vistos.append(tt)
            if tt in ('Acceso biométrico','Tu cuenta'):break
            pg.click('.tour-sig');pg.wait_for_timeout(1000)
        # 2.46.59 · en el teléfono el tutorial termina en «Tú» (desde 2.48.2 el acceso biométrico vive en Tú → Cuenta; lo ofrece la ventana al entrar)
        ok(vistos and vistos[-1]=='Tu cuenta' and pg.locator('.tour-card').count()==1 and 'Cuenta' in pg.inner_text('.tour-card') and 'acceso biométrico' in pg.inner_text('.tour-card'),f'teléfono: el tutorial termina señalando «Tú», donde están el acceso biométrico y los avisos ({vistos[-3:]})')
        pg.keyboard.press('Escape');pg.wait_for_timeout(400)
        pg.screenshot(path=SHOT+'/bio-tutorial.png')
        pg.keyboard.press('Escape');pg.wait_for_timeout(500);pg.keyboard.press('Escape')
        # Menú de la cuenta: ver y quitar
        pg.goto(B+'/inicio');pg.wait_for_timeout(3000)
        abrir_cuenta(pg);pg.wait_for_timeout(600);pg.click('[data-biometria]');pg.wait_for_selector('.bio-lista',timeout=8000);pg.wait_for_timeout(900)
        ok('Este equipo' in pg.inner_text('.bio-lista'),'la ventana muestra los equipos con huella y marca este')
        ok(pg.locator('[role=dialog] [data-bio-activar]').count()==0,'no ofrece activarla otra vez en el mismo equipo')
        pg.screenshot(path=SHOT+'/bio-ventana.png')
        pg.click('[data-bio-quitar]');pg.wait_for_timeout(1500)
        ok(sql(f"select count(*) from agora_passkeys where user_id={uid}")=='0','«Quitar» la desactiva en el servidor')
        ctx.clear_cookies();limpiar();pantalla(pg)
        pg.click('.lg-bio');pg.wait_for_timeout(400);ok('te ofreceremos activarlo' in pg.inner_text('.lg-card .fld-err'),'quitada en este equipo, al tocarla explica cómo activarla')
        # Activarla otra vez y cambiar la clave: la llave de antes deja de servir
        pantalla(pg,U);pg.goto(B+'/inicio');pg.wait_for_timeout(3000);abrir_cuenta(pg);pg.wait_for_timeout(600);pg.click('[data-biometria]');pg.wait_for_selector('[data-bio-activar]',timeout=8000);pg.click('[data-bio-activar]');pg.wait_for_timeout(2500)
        ok(sql(f"select count(*) from agora_passkeys where user_id={uid}")=='1','se puede volver a activar desde la sesión')
        sql(f"update agora_users set auth_version=auth_version+1 where id={uid}")
        ctx.clear_cookies();limpiar();pantalla(pg);pg.click('.lg-bio');pg.wait_for_timeout(3000)
        ok('/entrar' in pg.url and 'ya no tiene el acceso biométrico' in pg.inner_text('.lg-card') and sql(f"select count(*) from agora_passkeys where user_id={uid}")=='0','al cambiar la clave, las llaves de antes ya no sirven y la entrada lo explica')
        pg.click('.lg-bio');pg.wait_for_timeout(400);ok('te ofreceremos activarlo' in pg.inner_text('.lg-card .fld-err'),'y al volver a tocarla explica cómo activarla')
        pg.screenshot(path=SHOT+'/bio-rechazo.png')
        ok(not errs,f'sin errores en pantalla ({errs[:2]})')
        # En el ordenador no aparece el aviso
        pcx=br.new_context(viewport={'width':1280,'height':800},service_workers='block');pcx.add_init_script("try{localStorage.setItem('agora.avisos.auto','1')}catch(e){}");pc=pcx.new_page();lector(pc);pantalla(pc,'ejecutivo2.asocim@agora.test');pc.wait_for_timeout(5000)
        ok(pc.locator('.bio-prompt:not(.push-prompt)').count()==0,'en el ordenador no aparece la pregunta (sigue en el menú de la cuenta)')
        # 2.50.17 · Si se pidió en la entrada, en el ordenador también se ofrece
        limpiar();oc=br.new_context(viewport={'width':1280,'height':800},service_workers='block');oc.add_init_script("try{localStorage.setItem('agora.avisos.auto','1');sessionStorage.setItem('agora.push.preguntado','1')}catch(e){}");po=oc.new_page();lector(po)
        po.goto(pc.url.split('/',3)[0]+'//'+pc.url.split('/')[2]+'/entrar');po.wait_for_selector('.lg-bio');po.click('.lg-bio');po.wait_for_timeout(500)
        ok('te ofreceremos activarlo' in po.inner_text('.lg-card .fld-err'),'en el ordenador, sin activarlo, el botón explica qué hacer')
        po.fill('#lg-mail','ejecutivo2.asocim@agora.test');po.fill('#lg-pw','Agora-Pruebas-2026!');po.click('.lg-go')
        try:po.wait_for_selector(BIOP,timeout=20000);v=True
        except Exception:v=False
        ok(v,'y al entrar con la clave se ofrece activarlo')
        br.close()
finally:
    open(CFG,'w',encoding='utf-8').write(original)
    sql(f"delete from agora_passkeys where user_id={uid}")
print(n,'comprobaciones')
