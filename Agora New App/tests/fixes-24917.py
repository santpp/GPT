#!/usr/bin/env python3
# © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt.
"""Agora New App 2.49.17 · Los avisos de tareas vienen encendidos: salen desde las 7:00 de Caracas y solo a personas activas que pueden abrir Tareas.
Solo servidor (MariaDB local); no depende de la hora a la que se corra."""
import json,subprocess,os
RAIZ=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));n=0;U=4
def ok(c,m):
    global n
    if not c:raise SystemExit('FALLA: '+m)
    n+=1;print('PASS',m)
def db(q):return subprocess.run(['mysql','--default-character-set=utf8mb4','--socket=/tmp/mdb/run/mysql.sock','agora_erp','-N','-e',q],capture_output=True,text=True,check=True).stdout.strip()
def php(c):
    r=subprocess.run(['php','-r','require "servidor/bootstrap.php";use Agora\\Services\\Notificaciones as N;$db=new \\Agora\\Core\\DB($config["db"]);'+c],cwd=RAIZ,capture_output=True,text=True)
    if r.returncode or 'rror' in r.stdout+r.stderr:raise SystemExit('FALLA: php · '+(r.stdout+r.stderr)[:400])
    return r.stdout
def pasada(utc):db("delete from agora_settings where setting_key='notif.tareas.prox'");php(f"N::tareasDelDia($db,new DateTimeImmutable('{utc}',new DateTimeZone('UTC')));")
def asignar(k):php("N::tareaAsignada($db,1,4,2,'Admin',['id'=>'t25023"+k+"','titulo'=>'Tarea 25023 "+k+"','vence'=>'2026-12-20']);")
def tarea(k,vence):
    d=json.dumps({'titulo':f'Tarea 25023 {k}','vence':vence,'hora':'','estado':'pendiente'})
    db(f"insert into agora_records(tenant_id,kind,uid,data,label,status,owner_id) values(1,'task','t25023{k}','{d}','Tarea 25023 {k}','pendiente',{U})")
def avisos():return [x for x in db(f"select titulo from agora_notifications where user_id={U} and tipo='tarea' and titulo like '%25023%' order by id").splitlines()]
def limpiar():
    db("delete from agora_records where kind='task' and uid like 't25023%'");db("delete from agora_notifications where titulo like '%25023%' or texto like '%25023%'")
    db("delete from agora_settings where setting_key in('notif.tareas','notif.tareas.prox','notif.tareas.vistas')")
hexa=lambda t,k:db(f"select hex(data) from agora_settings where tenant_id={t} and setting_key='{k}'")
def poner(t,k,h):db(f"replace into agora_settings(tenant_id,setting_key,data) values({t},'{k}',convert(unhex('{h}') using utf8mb4))" if h else f"delete from agora_settings where tenant_id={t} and setting_key='{k}'")
G={k:hexa(t,k) for t,k in((0,'notif.tareas'),(1,'agencia.modulos'))};INICIO=int(db('select coalesce(max(id),0) from agora_notifications'))
D='2031-03-05';limpiar()
try:
    pasada(D+' 16:00')  # lo de la base local queda avisado con esa fecha
    tarea('a','2031-03-05')
    pasada(D+' 04:30');ok(not avisos(),'a las 0:30 de Caracas no suena «Tarea para hoy»')
    pasada(D+' 10:59');ok(not avisos(),'a las 6:59 tampoco')
    pasada(D+' 11:00');ok(avisos()==['Tarea para hoy: Tarea 25023 a'],f'sin tocar ningún ajuste, a las 7:00 sale {avisos()}')
    pasada(D+' 20:00');ok(len(avisos())==1,'no se repite el mismo día')
    pasada('2031-03-06 12:00');ok(avisos()[1:]==['Tarea vencida: Tarea 25023 a'],'al día siguiente avisa una vez que venció')
    asignar('b');ok(avisos()[2:]==['Nueva tarea para ti: Tarea 25023 b'],'una tarea asignada por otra persona avisa al momento')
    m=json.loads(bytes.fromhex(G['agencia.modulos']) if G['agencia.modulos'] else b'{}');m['apagados']=sorted(set(m.get('apagados',[]))|{'tareas'})
    poner(1,'agencia.modulos',json.dumps(m).encode().hex());asignar('c');tarea('d','2031-03-06');pasada('2031-03-06 13:00');ok(len(avisos())==3,'con Tareas apagado en la subcuenta no avisa nada')
    poner(1,'agencia.modulos',G['agencia.modulos']);db(f'update agora_users set active=0 where id={U}');asignar('c');pasada('2031-03-06 13:00');ok(len(avisos())==3,'a una persona desactivada no le llega nada')
    db(f'update agora_users set active=1 where id={U}');pasada('2031-03-06 13:00');ok(avisos()[3:]==['Tarea para hoy: Tarea 25023 d'],'al volver, recibe lo que seguía pendiente')
    poner(0,'notif.tareas',b'{"activo":false}'.hex());asignar('e');tarea('f','2031-03-06');pasada('2031-03-06 14:00');ok(len(avisos())==4,'se pueden apagar para todos')
finally:
    db(f'update agora_users set active=1 where id={U}');limpiar();poner(1,'agencia.modulos',G['agencia.modulos']);poner(0,'notif.tareas',G['notif.tareas']);db(f"delete from agora_notifications where tipo='tarea' and id>{INICIO}")
print(f'TODO PASS · {n} comprobaciones')
