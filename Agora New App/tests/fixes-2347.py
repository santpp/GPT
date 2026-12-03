#!/usr/bin/env python3
# © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt.
"""Agora New App 2.34.7 · Revisión del resto de permisos («Revisa el resto», usuario).
- Una regla de solo «ver» aprobaba también las escrituras de su ruta y se saltaba la comprobación de administración: una persona de
  consulta o una ejecutiva podían cambiar los indicadores de Gestión comercial.
- Configurar los embudos lo podía hacer quien tuviera Oportunidades → Editar (ejecutivos); ahora es de Personalizar → Editar.
- «Se puede editar» de Productos, Embudos, Indicadores y Migración sigue el permiso de la persona, no el rol.
Uso: python3 tests/fixes-2347.py"""
import os,json,subprocess
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'widgets-ui.py'),encoding='utf-8').read().split('adm=limpiar_datos()')[0])
def db(sql):return subprocess.run(['mysql','--socket=/tmp/mdb/run/mysql.sock','agora_erp','-N','-e',sql],capture_output=True,text=True).stdout.strip()
A='admin.asocim@agora.test';E1='ejecutivo1.asocim@agora.test';EC='consulta.asocim@agora.test';SU='supervisor.asocim@agora.test'
T=int(db(f"select local_tenant_id from agora_users where email='{E1}'"));uid=lambda e:int(db(f"select id from agora_users where email='{e}'"))
guard={k:db(f"select data from agora_settings where tenant_id={T} and setting_key='{k}'") for k in ('indicadores.config',f'permissions.user.{uid(SU)}')}
def permisos(email,mod):
    k=f'permissions.user.{uid(email)}';db(f"delete from agora_settings where tenant_id={T} and setting_key='{k}'")
    if mod:db(f"insert into agora_settings(tenant_id,setting_key,data) values({T},'{k}','{json.dumps({'modulos':mod})}')")
    db('delete from agora_rate_limits');vaciar()
def vaciar():
    # Las cifras se guardan 30 s por persona; al guardar permisos por la API se renuevan solas, aquí se cambian en la base.
    import glob
    for f in glob.glob(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','servidor','storage','cache-vivo','*.json')):os.remove(f)
try:
    db('delete from agora_rate_limits')
    a=C(A);st,ind=a.call('workspace/indicadores');kpis=ind['config']['kpis']
    for who,nom in ((EC,'consulta'),(E1,'ejecutiva')):
        e=C(who);st,d=e.call('workspace/indicadores');ok(st==200,f'{nom}: sigue viendo los indicadores ({st})')
        ok(d.get('canEdit') is False,f'{nom}: los indicadores no salen editables')
        st,d=e.call('workspace/indicadores','PUT',{'kpis':kpis});ok(st==403,f'{nom}: no puede cambiar los indicadores ({st})')
    e=C(E1);st,d=e.call('workspace/embudos');ok(st==200,f'ejecutiva: sigue leyendo los embudos para el tablero ({st})')
    st,d=e.call('workspace/embudos','PUT',{'pipelines':d.get('pipelines')});ok(st==403,f'ejecutiva: no puede configurar los embudos ({st})')
    db('delete from agora_rate_limits')
    st,d=a.call('workspace/indicadores','PUT',{'kpis':kpis});ok(st==200,f'administración: sí cambia los indicadores ({st})')
    st,d=a.call('workspace/indicadores');ok(d.get('canEdit') is True,'administración: los indicadores salen editables')
    permisos(SU,{'personalizar':{'ver':True,'editar':True},'productos':{'ver':True,'editar':True},'migracion':{'ver':True,'crear':True}})
    vaciar();s=C(SU);st,d=s.call('workspace/indicadores');ok(d.get('canEdit') is True,'supervisión con Personalizar → Editar encendido: indicadores editables')
    st,d=s.call('workspace/productos');ok(st==200 and d.get('canEdit') is True,f'… y con Productos → Editar, el catálogo editable ({st})')
    st,d=s.call('workspace/campos');ok(st==200 and d.get('canEdit') is True,f'… y Migración editable con Migración → Crear ({st})')
    st,d=s.call('workspace/campos','PUT',{});ok(st!=403,f'… y el servidor la deja guardar campos ({st})')
    permisos(SU,None);vaciar();s=C(SU);st,d=s.call('workspace/indicadores');ok(d.get('canEdit') is False,'supervisión sin ese permiso: no editables')
finally:
    for k,v in guard.items():
        db(f"delete from agora_settings where tenant_id={T} and setting_key='{k}'")
        if v:db(f"insert into agora_settings(tenant_id,setting_key,data) values({T},'{k}','{v.replace(chr(39),chr(39)*2)}')")
    db('delete from agora_rate_limits')
print(n,'comprobaciones')
