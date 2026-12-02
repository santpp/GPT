#!/usr/bin/env python3
# © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt.
"""Agora New App 2.33.1 · servidor/bin/nueva.sh: nueva.agoradigital.app abre este Ágora con un solo comando, sin borrar su sitio.
Arma un servidor de ensayo en una carpeta temporal (sitio mi con este Ágora; sitio nueva con Mobile, su certificado y su propio usuario),
corre activar / sincronizar / estado / deshacer, y levanta la copia de nueva con PHP para ver que entra con la misma base
y que la dirección nueva queda permitida (y otra no). Requiere root, la base local y la cuenta simulada. Uso: python3 tests/nueva-sh.py"""
import os,sys,json,shutil,subprocess,tempfile,time,urllib.request,http.cookiejar,pwd
APP=os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'))
n=0
def ok(c,m):
    global n
    if not c:print('FALLA:',m);sys.exit(1)
    n+=1;print('PASS',m)
def sh(*a,env=None):return subprocess.run(list(a),capture_output=True,text=True,env=dict(os.environ,**(env or {})))
if os.getuid()!=0:sys.exit('Hay que correrlo como root.')
U='nuevasitio'
if sh('getent','group','nobody').returncode:sh('groupadd','nobody')
if sh('id',U).returncode:sh('useradd','-M','-s','/usr/sbin/nologin',U)
T=tempfile.mkdtemp(prefix='agora-nueva-');MI=T+'/home/mi.agoradigital.app';NU=T+'/home/nueva.agoradigital.app'
srv=None
try:
    os.makedirs(MI);shutil.copytree(APP+'/public_html',MI+'/public_html');shutil.copytree(APP+'/servidor',MI+'/servidor',ignore=shutil.ignore_patterns('cache-vivo','*.sqlite'))
    ok(os.path.isfile(MI+'/servidor/config/config.php'),'el sitio mi de ensayo tiene su config.php (la local)')
    for f in('dominios.txt',):
        if os.path.exists(MI+'/servidor/config/'+f):os.remove(MI+'/servidor/config/'+f)
    sh('chgrp','nobody',MI+'/public_html');os.chmod(MI+'/public_html',0o750)  # como CyberPanel: carpeta pública del usuario, grupo del servidor web
    open(MI+'/servidor/storage/motor-vault.key','w').write(open(APP+'/servidor/storage/motor-vault.key').read() if os.path.exists(APP+'/servidor/storage/motor-vault.key') else 'clave-de-ensayo')
    os.makedirs(NU+'/public_html/.well-known/acme-challenge');os.makedirs(NU+'/agora-private/config')
    open(NU+'/public_html/index.html','w').write('<!-- Ágora Mobile 1.10.39 -->');open(NU+'/public_html/.well-known/acme-challenge/tok','w').write('reto-ssl')
    open(NU+'/agora-private/config/local.php','w').write('<?php return [];')
    sh('chown','-R',f'{U}:{U}',NU)
    L=T+'/lsws';os.makedirs(L+'/conf');open(L+'/conf/httpd_config.conf','w').write('virtualhost mi.agoradigital.app {\n  vhRoot '+MI+'\n}\n')
    E={'AGORA_LSWS':L,'AGORA_CRON_D':T+'/cron.d','AGORA_RESPALDOS':T,'AGORA_SIN_REINICIO':'1'}
    S=MI+'/servidor/bin/nueva.sh'
    r=sh('bash',S,'activar',env=E);ok(r.returncode!=0 and 'no tiene un sitio' in r.stderr and os.path.isfile(NU+'/public_html/index.html') and not os.path.exists(NU+'/public_html-mobile'),'si el sitio nueva no existe en el servidor, lo dice y no toca nada')
    open(L+'/conf/httpd_config.conf','a').write('virtualhost nueva.agoradigital.app {\n  vhRoot '+NU+'\n  configFile $SERVER_ROOT/conf/vhosts/$VH_NAME/vhost.conf\n}\n')
    os.makedirs(L+'/conf/vhosts/nueva.agoradigital.app');open(L+'/conf/vhosts/nueva.agoradigital.app/vhost.conf','w').write('docRoot                   $VH_ROOT/public_html\nvhDomain                  $VH_NAME\n')
    r=sh('bash',S,'estado',env=E);ok(NU+'/public_html' in r.stdout and '(tiene página)' in r.stdout,'encuentra solo la carpeta pública real de nueva en la configuración del servidor')
    r=sh('bash',S,'estado',env=E);ok('no activado' in r.stdout,'estado antes: no activado')
    r=sh('bash',S,'sincronizar',env=E);ok(r.returncode!=0 and 'activar' in r.stderr,'sincronizar antes de activar lo pide')
    r=sh('bash',S,'activar',env=E);ok(r.returncode==0,f'activar termina bien {r.stderr[-300:]}')
    print(r.stdout.strip())
    ok(any(x.startswith('respaldo-sitio-nueva-') and os.path.getsize(T+'/'+x)>0 for x in os.listdir(T)),'deja un respaldo de la carpeta de nueva')
    ok(open(NU+'/public_html-mobile/index.html').read().startswith('<!-- Ágora Mobile') and os.path.isfile(NU+'/agora-private/config/local.php'),'Mobile queda guardado entero en public_html-mobile (y su configuración intacta)')
    ok(os.path.isfile(NU+'/public_html/api/index.php') and os.path.isfile(NU+'/servidor/bootstrap.php'),'nueva tiene ahora este Ágora (public_html y servidor)')
    ok(open(NU+'/servidor/config/config.php').read()==open(MI+'/servidor/config/config.php').read(),'con el mismo config.php')
    ok(open(NU+'/servidor/storage/motor-vault.key').read()==open(MI+'/servidor/storage/motor-vault.key').read(),'y la misma clave del motor')
    st=os.stat(NU+'/public_html');import grp;ok(grp.getgrgid(st.st_gid).gr_name=='nobody' and pwd.getpwuid(st.st_uid).pw_name==U,'la carpeta pública de nueva queda del usuario del sitio y con el grupo del servidor web, como la de mi (sin eso: 403)')
    st=os.stat(NU+'/servidor/config/config.php');ok(pwd.getpwuid(st.st_uid).pw_name==U and oct(st.st_mode)[-3:]=='640','los archivos son del usuario del sitio nueva y config.php no es legible por otros')
    ok(open(MI+'/servidor/config/dominios.txt').read().strip()=='https://nueva.agoradigital.app','la dirección nueva queda en servidor/config/dominios.txt')
    cr=open(T+'/cron.d/agora-nueva').read();ok('* * * * * root /bin/bash' in cr and 'sincronizar' in cr,'deja la copia automática cada minuto (cron de root)')
    # una actualización en mi llega sola a nueva
    v=json.load(open(MI+'/public_html/version.json'));v['version']='9.9.9';json.dump(v,open(MI+'/public_html/version.json','w'))
    open(MI+'/public_html/assets/archivo-nuevo.js','w').write('//')
    os.makedirs(NU+'/public_html/.well-known/acme-challenge',exist_ok=True);open(NU+'/public_html/.well-known/acme-challenge/tok2','w').write('ssl')
    r=sh('bash',S,'sincronizar',env=E);ok(r.returncode==0,'sincronizar corre')
    ok(json.load(open(NU+'/public_html/version.json'))['version']=='9.9.9' and os.path.isfile(NU+'/public_html/assets/archivo-nuevo.js'),'lo que cambia en mi pasa a nueva')
    ok(grp.getgrgid(os.stat(NU+'/public_html').st_gid).gr_name=='nobody','cada copia mantiene el grupo del servidor web')
    ok(os.path.isfile(NU+'/public_html/.well-known/acme-challenge/tok2'),'no borra los archivos del certificado (SSL) de nueva')
    r=sh('bash',S,'estado',env=E);ok('abre Ágora' in r.stdout and '9.9.9' in r.stdout and 'copia automática: sí' in r.stdout,'estado dice que abre Ágora, las versiones y la copia automática')
    r=sh('bash',S,'activar',env=E);ok(r.returncode==0 and 'ya estaba' in r.stdout and os.path.isfile(NU+'/public_html-mobile/index.html'),'activar dos veces no rompe nada ni pisa a Mobile')
    v['version']=json.load(open(APP+'/public_html/version.json'))['version'];json.dump(v,open(MI+'/public_html/version.json','w'));sh('bash',S,'sincronizar',env=E)
    # la copia de nueva funciona: misma base, dirección nueva permitida, otra no
    shutil.copy(APP+'/dev-router.php',NU+'/dev-router.php')
    srv=subprocess.Popen(['php','-S','127.0.0.1:8093','-t',NU+'/public_html',NU+'/dev-router.php'],cwd=NU,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL,env=dict(os.environ,APP_ENV='development',AGORA_GHL_FAKE='http://127.0.0.1:8099'))
    for _ in range(40):
        try:urllib.request.urlopen('http://127.0.0.1:8093/api/health',timeout=2);break
        except Exception:time.sleep(0.3)
    h=json.loads(urllib.request.urlopen('http://127.0.0.1:8093/api/health').read());ok(h.get('status')=='ok','la copia de nueva responde (health)')
    sh('mysql','--socket=/tmp/mdb/run/mysql.sock','agora_erp','-e','delete from agora_rate_limits')
    def login(origen):
        jar=http.cookiejar.CookieJar();o=urllib.request.build_opener(urllib.request.HTTPCookieProcessor(jar))
        o.open('http://127.0.0.1:8093/api/session/csrf');csrf=next(c.value for c in jar if c.name=='agora_csrf')
        rq=urllib.request.Request('http://127.0.0.1:8093/api/login',data=json.dumps({'correo':'admin.asocim@agora.test','clave':'Agora-Pruebas-2026!'}).encode(),method='POST',headers={'Content-Type':'application/json','X-CSRF-Token':csrf,'Origin':origen})
        try:
            with o.open(rq) as x:return x.status,json.loads(x.read())
        except urllib.error.HTTPError as e:return e.code,json.loads(e.read() or b'{}')
    st,r=login('https://nueva.agoradigital.app');ok(st==200 and r.get('activeTenantId'),f'desde nueva se entra con la misma base ({st} {str(r)[:90]})')
    st,r=login('https://otro.example');ok(st==403,f'desde otra dirección no ({st})')
    # deshacer
    srv.terminate();srv.wait();srv=None
    r=sh('bash',S,'deshacer',env=E);ok(r.returncode==0,f'deshacer termina bien {r.stderr[-200:]}')
    ok(open(NU+'/public_html/index.html').read().startswith('<!-- Ágora Mobile') and not os.path.exists(NU+'/public_html-mobile'),'deshacer devuelve Mobile tal cual estaba')
    ok(not os.path.exists(T+'/cron.d/agora-nueva'),'y quita la copia automática')
    ok(open(MI+'/servidor/config/dominios.txt').read().strip()=='','y quita la dirección nueva de las permitidas')
    ok(pwd.getpwuid(os.stat(NU+'/public_html/index.html').st_uid).pw_name==U,'Mobile sigue siendo del usuario del sitio nueva')
finally:
    if srv:srv.terminate()
    shutil.rmtree(T,ignore_errors=True)
print(n,'comprobaciones')
