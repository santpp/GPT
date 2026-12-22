#!/usr/bin/env python3
# © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt.
"""Agora New App 2.49.8 · Reactivar sin esperas viejas (captura del usuario, 22 dic: «Espera 3102 segundos» en un chat).
- Una espera nuestra, creada por fallos anteriores, no pasa de 30 s y se quita al reactivar la subcuenta.
- La que dejó una versión anterior (hasta una hora) se suelta sola, también si la subcuenta ya se había reactivado.
- Lo que pide la cuenta de verdad (429 o cuota diaria agotada) se respeta siempre.
Requiere la API local, la cuenta simulada y ASOCIM conectada. Uso: python3 tests/fixes-2498.py"""
import os,time
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'fixes-2370.py'),encoding='utf-8').read().split('creados=[]')[0])
SRV=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','servidor')
CHAT='workspace/messages?connectionId=%d&conversationId=c0'%T
def cron():return subprocess.run(['php',os.path.join(SRV,'bin/cron.php'),'--once'],capture_output=True,text=True,env=dict(os.environ,AGORA_GHL_FAKE='http://127.0.0.1:8099',AGORA_PUSH_FAKE='http://127.0.0.1:8099',APP_ENV='development'),timeout=120)
def estado(espera,error,http=500,fallos=9,cuota='{}',enabled=1):
    e='NULL' if error is None else f"'{error}'"
    db(f"update ghl_sync_state set request_not_before=if({espera}=0,0,unix_timestamp()+{espera}),last_error={e},last_http_status={http},failures={fallos},quota='{cuota}',enabled={enabled},rate_window_count=0,rate_window_start=0,pulse_next_at=0 where connection_id={T}")
def falta():return max(0,int(db(f"select cast(request_not_before as signed)-unix_timestamp() from ghl_sync_state where connection_id={T}")))
def campo(c):return db(f"select {c} from ghl_sync_state where connection_id={T}")
def poner(estado):
    r=du.call('agency/accounts')[1];a=next(x for x in (r.get('items') or r.get('accounts') or r) if x['id']==T)
    return du.call('agency/accounts','PUT',{'id':T,'nombre':a['nombre'],'subcuenta':a['subcuenta'],'codigo':a['codigo'],'rubro':a.get('rubro') or '','moneda':a.get('moneda') or 'USD','notas':a.get('notas') or '','estado':estado})
def fallo(status,retry=0,urgente='false',bien='false'):
    """Una consulta por la puerta de la cuenta, con el resultado que se pida."""
    c=f'''<?php $_SRV=getenv("SRV");
function db(){{global $pdo;return $pdo;}}
$pdo=new PDO("mysql:unix_socket=/tmp/mdb/run/mysql.sock;dbname=agora_erp;charset=utf8mb4",getenv("DBU")?:"root","",[PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION,PDO::ATTR_DEFAULT_FETCH_MODE=>PDO::FETCH_ASSOC]);
function query($s,$p=[]){{$q=db()->prepare($s);foreach(array_values($p) as $k=>$v)$q->bindValue($k+1,$v,is_int($v)||is_bool($v)?PDO::PARAM_INT:($v===null?PDO::PARAM_NULL:PDO::PARAM_STR));$q->execute();return $q;}}
require $_SRV."/motor/src/GhlGateway.php";
$g=new GhlGateway(fn($c)=>new GhlClient("pit-prueba-prueba-prueba"));$c=query("SELECT * FROM ghl_connections WHERE id={T}")->fetch();
try{{$g->execute($c,function($x){{if({bien}){{$x->status=200;return [];}}throw new GhlApiException({status},{retry});}},true,false,{urgente});echo "bien";}}catch(GhlCooldown $e){{echo "espera ".$e->retryAfter;}}catch(GhlApiException $e){{echo "fallo";}}'''
    r=subprocess.run(['php'],input=c,capture_output=True,text=True,env=dict(os.environ,SRV=SRV));return r.stdout.strip() or r.stderr[-300:]
GUARDA=db(f"select concat(enabled,'|',failures) from ghl_sync_state where connection_id={T}")
try:
    db(f"update agora_tenants set status='activa' where id={T}");limpiar();estado(0,None,200,0)
    du=C('duena@example.test','Clave-Local-2026!')
    # ---- 1 · El caso de la captura: suspendida con una espera de casi una hora
    ok(poner('inactiva')[0]==200,'se suspende la subcuenta');estado(3102,'upstream_error')
    ok(poner('activa')[0]==200 and falta()==0 and campo('failures')=='0','al reactivar se quita la espera vieja y la cuenta de fallos')
    a=C(A);r=a.call(CHAT);ok(r[0]==200,f'el chat abre al momento ({r[0]})')
    poner('inactiva');estado(3102,'authentication_or_scope',403,3,'{}',0);poner('activa')
    ok(falta()==0 and campo('enabled')=='1','si la cuenta rechazó el acceso mientras tanto, la revisión de mensajes vuelve a encenderse')
    # ---- 2 · Viene de una versión anterior y ya estaba reactivada
    limpiar();a=C(A);estado(3102,'upstream_error');r=a.call(CHAT);ok(r[0]==200,f'una espera larga heredada no bloquea el chat ({r[0]})')
    estado(3102,'upstream_error');cron();ok(falta()<=30,'la pasada del cron también la suelta')
    estado(3102,None,200,0);ok(fallo(0,bien='true')=='bien','ni la que quedó sin motivo anotado')
    # ---- 3 · Las nuevas son cortas
    estado(0,None,200,9);ok(fallo(500)=='fallo' and 0<falta()<=30,f'tras muchos fallos seguidos la espera propia no pasa de 30 s ({falta()} s)')
    x=fallo(500);ok(x.startswith('espera'),f'y dentro de esos segundos no se insiste ({x})')
    ok(fallo(0,urgente='true',bien='true')=='bien' and falta()==0,'un envío que sale bien quita la espera propia')
    # ---- 4 · Lo que pide la cuenta se respeta
    estado(0,None,200,0);ok(fallo(429,3000)=='fallo' and falta()>2900,'un 429 de la cuenta conserva su espera')
    x=fallo(0,bien='true');ok(x.startswith('espera ') and int(x.split()[1])>2900 and fallo(0,urgente='true',bien='true').startswith('espera'),f'y nadie se la salta ({x})')
    poner('inactiva');poner('activa');cron();ok(falta()>2800,'ni al reactivar ni en el cron')
    estado(3000,None,200,0,'{"x-ratelimit-daily-remaining":0}');cron();poner('inactiva');poner('activa');ok(falta()>2800,'la cuota diaria agotada también se respeta')
finally:
    db(f"update agora_tenants set status='activa' where id={T}");estado(0,None,200,0);en,_=GUARDA.split('|');db(f"update ghl_sync_state set enabled={en} where connection_id={T}")
print(f'{n} pruebas correctas')
