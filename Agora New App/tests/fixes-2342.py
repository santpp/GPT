#!/usr/bin/env python3
# © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt.
"""Agora New App 2.34.2 · Última sesión de cada persona (pedido del usuario: «si está activo, debería salir su última sesión»).
- La lista de usuarios de la subcuenta no recibía la última sesión: siempre decía «Nunca».
- Solo se anotaba al escribir la clave; quien seguía con la sesión abierta (o entraba con huella) parecía no entrar nunca.
Ahora cuenta también el uso con la sesión abierta (como mucho cada 5 minutos). Requiere la API local. Uso: python3 tests/fixes-2342.py"""
import os,re,time,json,subprocess
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'widgets-ui.py'),encoding='utf-8').read().split('adm=limpiar_datos()')[0])
def db(sql):return subprocess.run(['mysql','--socket=/tmp/mdb/run/mysql.sock','agora_erp','-N','-e',sql],capture_output=True,text=True).stdout.strip()
db('delete from agora_rate_limits')
ok(db("select count(*) from information_schema.columns where table_schema='agora_erp' and table_name='agora_users' and column_name='last_seen_at'")=='1','la migración 020 agrega la última sesión (last_seen_at)')
E1='ejecutivo1.asocim@agora.test';CO='consulta.asocim@agora.test'
db(f"update agora_users set last_login_at=null,last_seen_at=null where email in ('{E1}','{CO}')")
ad=C('admin.asocim@agora.test')
def fila(c,correo):
    st,d=c.call('workspace/usuarios');return next((u for u in d.get('items',[]) if u['correo']==correo),None)
u=fila(ad,CO);ok(u and u['activo'] and u.get('ultimoAcceso') is None,'quien está activo pero nunca entró: sin última sesión («Nunca»)')
e1=C(E1);u=fila(ad,E1);ok(u and u.get('ultimoAcceso'),f'al entrar con la clave, la lista de la subcuenta muestra su última sesión ({u and u.get("ultimoAcceso")})')
# Sesión abierta hace días: usarla cuenta como última sesión.
db(f"update agora_users set last_login_at=utc_timestamp()-interval 3 day,last_seen_at=null where email='{E1}'")
e1.call('notificaciones')
v=db(f"select timestampdiff(second,last_seen_at,utc_timestamp()) from agora_users where email='{E1}'");ok(v!='' and v!='NULL' and int(v)<60,f'usar Ágora con la sesión abierta anota la última sesión (hace {v} s)')
u=fila(ad,E1);ok(u and u['ultimoAcceso'][:10]==db("select date(utc_timestamp())"),f'y la lista muestra la más reciente, no la entrada de hace 3 días ({u and u["ultimoAcceso"]})')
db(f"update agora_users set last_seen_at=utc_timestamp()-interval 2 minute where email='{E1}'");e1.call('notificaciones')
v=int(db(f"select timestampdiff(second,last_seen_at,utc_timestamp()) from agora_users where email='{E1}'"));ok(110<=v<=200,f'no se escribe en cada consulta: como mucho cada 5 minutos ({v} s)')
db(f"update agora_users set last_seen_at=utc_timestamp()-interval 10 minute where email='{E1}'");e1.call('notificaciones')
v=int(db(f"select timestampdiff(second,last_seen_at,utc_timestamp()) from agora_users where email='{E1}'"));ok(v<60,f'pasados 5 minutos se vuelve a anotar ({v} s)')
# Agencia
db('delete from agora_rate_limits')
du=C('duena@example.test','Clave-Local-2026!')
st,d=du.call('agency/usuarios');u=next((x for x in d.get('items',[]) if x['correo']==E1),None)
ok(st==200 and u and u.get('ultimoAcceso','')[:10]==db("select date(utc_timestamp())"),f'Usuarios de la agencia muestra la misma última sesión ({st})')
st,d=du.call('agency/accounts');a=next((x for x in d.get('items',[]) if x.get('usuarios')),None)
ok(st==200 and a and a.get('ultimoAcceso'),f'las subcuentas de la agencia cuentan el uso como último acceso ({a and a.get("ultimoAcceso")})')
js=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','public_html/assets/agora-app.js'),encoding='utf-8').read()
ok("l: 'Última sesión'" in js and '<th>Última sesión</th>' in js,'las dos listas de usuarios dicen «Última sesión»')
print(n,'comprobaciones')
