#!/usr/bin/env python3
# © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt.
"""Agora New App 2.34.8 · «Nadie puede eliminar contactos, sólo nosotros como dueños» (usuario).
En Ágora no hay forma de borrar contactos de la cuenta. Lo único que se podía quitar eran las filas de contactos agregadas a mano
en la tabla de Contactos (quien la agregó o la administración). Ahora eso también queda solo para los dueños; las demás tablas no cambian.
Uso: python3 tests/fixes-2348.py"""
import os,subprocess
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'widgets-ui.py'),encoding='utf-8').read().split('adm=limpiar_datos()')[0])
from playwright.sync_api import sync_playwright
def db(sql):return subprocess.run(['mysql','--socket=/tmp/mdb/run/mysql.sock','agora_erp','-N','-e',sql],capture_output=True,text=True).stdout.strip()
A='admin.asocim@agora.test';T=int(db(f"select local_tenant_id from agora_users where email='{A}'"));AID=int(db(f"select id from agora_users where email='{A}'"))
def fila(clave,uid):db(f"""insert into agora_records(tenant_id,kind,uid,owner_id,label,status,period,data) values({T},'fila','{uid}',{AID},'Prueba','{clave}','2026-12','{{"datos":{{"nombre":"Prueba"}},"creado":"2026-12-03T00:00:00Z","por":"Admin"}}')""")
try:
    db('delete from agora_rate_limits')
    fila('contactos.prueba01','fila2348contacto1');fila('ventas.prueba01','fila2348venta0001')
    a=C(A)
    st,d=a.call('workspace/tablas/filas?clave=contactos.prueba01&id=fila2348contacto1','DELETE')
    ok(st==403 and 'dueños' in d.get('error',''),f'administración de la subcuenta no puede eliminar un contacto ({st} {d.get("error","")[:50]})')
    ok(db("select count(*) from agora_records where uid='fila2348contacto1'")=='1','el contacto sigue guardado')
    st,d=a.call('workspace/tablas/filas?clave=ventas.prueba01&id=fila2348venta0001','DELETE')
    ok(st==200,f'las filas de otras tablas (ventas) se siguen quitando como antes ({st})')
    o=C('duena@example.test','Clave-Local-2026!');o.ws=T
    st,d=o.call('workspace/tablas/filas?clave=contactos.prueba01&id=fila2348contacto1','DELETE')
    ok(st==200,f'la dueña sí puede eliminar el contacto ({st} {d.get("error","")[:60]})')
    src=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','public_html','assets','agora-app.js'),encoding='utf-8').read()
    ok("fila && (ed.modulo !== 'contactos' || esSuperAdmin())" in src,'la pantalla solo muestra «Quitar» en contactos a los dueños')
finally:
    db("delete from agora_records where uid in ('fila2348contacto1','fila2348venta0001')");db('delete from agora_rate_limits')
print(n,'comprobaciones')
