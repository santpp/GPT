#!/usr/bin/env python3
# © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt.
"""Agora New App 2.34.9 · «No permite reportar la venta (400)» (usuario).
Al registrar la venta de una oportunidad que ya estaba ganada en la cuenta («ventas por completar»), Ágora volvía a pedir «ganada» y la
cuenta lo rechazaba (400): no se guardaba nada. Ahora: si ya está ganada no se vuelve a pedir; si la cuenta rechaza solo el monto, la
venta se registra igual y avisa; y el mensaje de error dice el motivo que da la cuenta.
Requiere la API local, la cuenta simulada reiniciada con esta versión y motor-puente.py antes. Deja la base como estaba.
Uso: python3 tests/fixes-2349.py"""
import os,re,json,subprocess,datetime,urllib.request
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'widgets-ui.py'),encoding='utf-8').read().split('adm=limpiar_datos()')[0])
SOCK=['--socket=/tmp/mdb/run/mysql.sock'];COPIA='/tmp/fixes-2349.sql'
FAKE='http://127.0.0.1:8099'
def cuenta(path):
    with urllib.request.urlopen(urllib.request.Request(FAKE+path,headers={'Authorization':'Bearer pit-0f1e2d3c-aaaa-bbbb-cccc-1234567890ab','Version':'2021-07-28'})) as r:return json.loads(r.read())
subprocess.run(['mysqldump',*SOCK,'agora_erp','--result-file='+COPIA],check=True)
try:
    subprocess.run(['mysql',*SOCK,'agora_erp','-e','delete from agora_rate_limits'])
    a=C('admin.asocim@agora.test')
    def venta(oid,monto):
        st,ctx=a.call(f'workspace/ventas/contexto?oportunidadId={oid}');assert st==200,(st,ctx)
        p=ctx['catalogo']['productos'][0];hoy=datetime.date.today().isoformat()
        return a.call('workspace/ventas','POST',{'oportunidadId':oid,'contactoId':ctx['contacto']['id'],'cliente':{'nombre':ctx['contacto']['name'],'documento':'','correo':'cliente@ejemplo.test','telefono':'','direccion':'','empresa':''},
            'productoId':p['id'],'cobro':'venta','monto':monto,'moneda':'USD','frecuencia':None,'cuotas':1,'cantidad':1,'fechaInicio':hoy,'diaCobro':None,'vendedorId':None,'fecha':hoy,'notas':'','customFields':[]}),ctx
    ok(cuenta('/opportunities/o2')['opportunity']['status']=='won','la oportunidad o2 ya está ganada en la cuenta (de «ventas por completar»)')
    (st,r),ctx=venta('o2',320)
    ok(st==200 and r.get('venta',{}).get('oportunidadId')=='o2',f'se registra la venta de una oportunidad ya ganada ({st} {r.get("error","")[:80]})')
    op=cuenta('/opportunities/o2')['opportunity'];ok(op['status']=='won' and float(op['monetaryValue'])==320,'en la cuenta sigue ganada y con el monto de la venta')
    libre=next(o for o in ('o0','o1','o3') if not a.call(f'workspace/ventas/contexto?oportunidadId={o}')[1].get('venta'))
    cuenta('/__rechaza-monto?id='+libre)
    (st,r),ctx=venta(libre,180)
    # 2.46.22 (deroga lo de 2.34.9 para este caso): monto y estado van juntos; si la cuenta rechaza el monto no se confirma la venta nueva.
    err=r.get('error','')
    ok(st==424 and 'monetaryValue is invalid' in err,f'si la cuenta rechaza el monto, la venta no se confirma y se dice el motivo ({st} {err[:90]})')
    ok(not a.call(f'workspace/ventas/contexto?oportunidadId={libre}')[1].get('venta'),'no queda una venta registrada para esa oportunidad')
    ok(cuenta(f'/opportunities/{libre}')['opportunity']['status']!='won','la oportunidad no quedó ganada a medias en la cuenta')
    cuenta('/__rechaza-monto?id=')
    src=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','public_html','assets','agora-app.js'),encoding='utf-8').read()
    ok(re.search(r'toast\(r\.aviso\s*(\?|\|\|)',src) is not None,'la pantalla muestra el aviso al registrar')  # 2.46.59 · el colega pasó a `r.aviso ||` (2.46.57)
finally:
    subprocess.run(['mysql',*SOCK,'agora_erp'],stdin=open(COPIA),check=True);os.remove(COPIA)
print(n,'comprobaciones')
