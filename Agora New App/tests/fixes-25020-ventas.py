#!/usr/bin/env python3
# © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt.
"""2.50.20 · Ventas y Facturación: editar una venta no toca lo cobrado, un cobro se factura una sola vez, la tasa del borrador
se pone al día antes de emitir, y vencimiento, correo, montos y fechas se rechazan en vez de corregirse en silencio.
Uso: fixes-25020-ventas.py (API en :8090, base agora_erp)."""
import json, subprocess, datetime
from uuid import uuid4
from playwright.sync_api import sync_playwright
B='http://127.0.0.1:8090';n=0
def ok(c,t):
    global n;n+=1;print(('PASS ' if c else 'FALLA: ')+t,flush=True)
    if not c:raise SystemExit(1)
def db(q):return subprocess.run(['mysql','--socket=/tmp/mdb/run/mysql.sock','agora_erp','-N','-e',q],capture_output=True,text=True,check=True).stdout.strip()
db('delete from agora_rate_limits');T=db("select id from agora_tenants where name='ASOCIM' limit 1")
hoy=(datetime.datetime.now(datetime.timezone.utc)-datetime.timedelta(hours=4)).date().isoformat();marca=uuid4().hex[:12]
with sync_playwright() as pw:
    c=pw.request.new_context();csrf=c.get(B+'/api/session/csrf').json()['csrf']
    csrf=c.post(B+'/api/login',headers={'X-CSRF-Token':csrf},data={'correo':'admin.asocim@agora.test','clave':'Agora-Pruebas-2026!'}).json()['csrf']
    def api(r,d=None,m=None):
        x=c.fetch(B+'/api/'+r,method=m or ('POST' if d is not None else 'GET'),data=d,headers={'X-Workspace-ID':T,'X-CSRF-Token':csrf});return x.status,x.json()
    db("delete from agora_fiscal_documents where status='BORRADOR' and sale_ref like 'prueba%'")
    base=json.loads(db(f"select data from agora_records where tenant_id={T} and kind='venta' order by seq desc limit 1"))
    vid='prueba'+marca;v={**base,'id':vid,'oportunidadId':'','contactoId':'','oportunidadEnCuenta':False,'productoId':'','producto':'Prueba','cobro':'unico','cuotas':3,'frecuencia':'mensual','monto':90,'moneda':'USD','fecha':hoy,'fechaInicio':hoy,'sinFin':False,
       'plan':[{'n':i,'fecha':hoy,'monto':30,'estado':'pagado' if i==1 else 'pendiente',**({'pagadoEn':hoy+'T10:00:00Z','pagadoPor':'Caja'} if i==1 else {})} for i in (1,2,3)],'total':90,'customFields':[]}
    pj=json.dumps(v,ensure_ascii=False).replace('\\','\\\\').replace("'","''")
    db(f"insert into agora_records (tenant_id,kind,uid,owner_id,label,status,period,data,version,created_at,updated_at) select tenant_id,kind,'{vid}',owner_id,'Prueba 25020','al_dia','{hoy[:7]}','{pj}',1,utc_timestamp(),utc_timestamp() from agora_records where tenant_id={T} and kind='venta' order by seq desc limit 1")
    cliente={'nombre':'Cliente Prueba','documento':'V-12345678','correo':'a@ejemplo.test','telefono':'+584140000000'}
    def editar(**k):return api('workspace/ventas',{'id':vid,'cliente':cliente,'producto':'Prueba','cobro':'unico','cuotas':3,'frecuencia':'mensual','monto':90,'moneda':'USD','fechaInicio':hoy,**k},'PUT')
    try:
        s,r=editar(monto=300.5);p=r.get('venta',{}).get('plan',[])
        ok(s==200 and p[0]['monto']==30 and p[0]['pagadoPor']=='Caja' and round(sum(x['monto'] for x in p),2)==300.5,f'subir el monto no cambia lo cobrado y el total cuadra ({s} {[x.get("monto") for x in p] or r})')
        s,r=editar(monto=20);ok(s==409,f'el monto no baja de lo cobrado ({r.get("error")})')
        s,r=editar(cuotas=1,monto=300);ok(s==409,f'ni quedan cuotas pagadas por el total ({r.get("error")})')
        s,r=editar(monto=0.001);ok(s==422 or s==400,'0,001 no es un monto')
        s,r=editar(fecha='2020-05-05');ok(s in (400,422),f'la venta no se fecha antes de 2026 ({r.get("error")})')
        tasa=db(f"select concat(day,'|',rate) from agora_fiscal_tasas where org_id={T} and day='{hoy}'")
        def poner(x):return api('workspace/fiscal/tasas',{'fuente':'BCV','fecha':hoy,'tasa':x})
        s,r=poner('1.245');ok(s in (400,422),f'«1.245» se pregunta ({r.get("error")})')
        ok(poner('245,50')[0]==200,'se escribe la tasa')
        def fac(**k):return api('workspace/facturas',{'tipo':'SIM','moneda':'VES','referencia':{'moneda':'USD','fuente':'BCV'},'venta':f'{vid}:1','cliente':{'nombre':'Cliente Prueba','rif':'V-12345678','direccion':'Caracas'},'lineas':[{'descripcion':'Prueba','cantidad':1,'precio':100,'impuesto':'E'}],**k})
        s,r=fac(vence='2026-01-02');ok(s in (400,422),f'vencimiento pasado se rechaza ({r.get("error")})')
        s,r=fac(cliente={'nombre':'Cliente','rif':'V-12345678','direccion':'Caracas','correo':'malo'});ok(s in (400,422),f'correo malo se rechaza ({r.get("error")})')
        s,a=fac();ok(s in (200,201),f'borrador uno ({s} {a.get("error")})');s,b=fac();ok(s in (200,201),'borrador dos')
        poner('300');s,r=api('workspace/facturas/emitir',{'uid':a['uid']});ok(s==200 and 'tasa' in r.get('revisar','') and r['estado']=='BORRADOR',f'si la tasa cambió, pide revisar ({r.get("revisar") or r.get("error")})')
        cts=db(f"select total_cents from agora_fiscal_documents where uid='{a['uid']}'");ok(cts=='3000000',f'el borrador queda con la tasa nueva ({cts})')
        s,r=api('workspace/facturas/emitir',{'uid':a['uid']});ok(s==200,f'y al repetir se emite ({s} {r.get("error")})')
        api('workspace/facturas/emitir',{'uid':b['uid']});s,r=api('workspace/facturas/emitir',{'uid':b['uid']});ok(s==409 and 'ya tiene la factura' in r['error'],f'el mismo cobro no se factura dos veces ({r.get("error")})')
        s,r=fac();ok(s==409,'tampoco deja preparar otra')
        ok(api('workspace/facturas/anular',{'uid':a['uid'],'motivo':'Prueba automática'})[0]==200,'se anula')
        s,r=api('workspace/facturas/enviar',{'uid':a['uid'],'correo':'a@ejemplo.test'});ok(s==409,f'una anulada no se envía ({r.get("error")})')
        s,r=api('workspace/facturas/emitir',{'uid':b['uid']});ok(s==200,f'anulada la primera, el cobro se puede facturar ({s} {r.get("error")})')
        s,cat=api('workspace/productos');cuerpo={'rubros':cat['rubros'],'productos':cat['productos']}
        s,r=api('workspace/productos',{**cuerpo,'actualizado':'2026-01-01T00:00:00+00:00'},'PUT');ok(s==409,f'un catálogo viejo no pisa el vigente ({s})')
        s,r=api('workspace/productos',{**cuerpo,'actualizado':cat.get('actualizado')},'PUT');ok(s==200,f'con el vigente sí guarda ({s} {r.get("error")})')
        man=(datetime.date.today()+datetime.timedelta(days=40)).isoformat()
        g={'clase':'gasto','categoria':'alquiler','concepto':'Prueba 25020','fecha':hoy,'monto':10,'moneda':'USD','tasa':1,'pagadoPor':'empresa','metodo':'otro'}
        s,r=api('workspace/finanzas',{'tipo':'egreso','datos':{**g,'pagado':True,'fechaPago':man}});ok(s in (400,422),f'un pago no lleva fecha futura ({r.get("error")})')
        s,i=api('workspace/finanzas',{'tipo':'inversionista','datos':{'nombre':'Prueba 25020'}});iid=i['item']['id']
        import concurrent.futures as cf,urllib.request
        ck='; '.join(f"{k['name']}={k['value']}" for k in c.storage_state()['cookies'])
        def rec(_):
            q=urllib.request.Request(B+'/api/workspace/finanzas',data=json.dumps({'tipo':'recibo','datos':{'tipoRecibo':'inversionista','ref':iid,'beneficiario':'Prueba 25020','concepto':'Prueba 25020','fecha':hoy,'monto':1,'moneda':'USD','tasa':1,'metodo':'otro'}}).encode(),headers={'Content-Type':'application/json','Cookie':ck,'X-Workspace-ID':T,'X-CSRF-Token':csrf})
            return json.loads(urllib.request.urlopen(q,timeout=30).read())['item']['numero']
        with cf.ThreadPoolExecutor(4) as ex:nums=list(ex.map(rec,range(8)))
        ok(len(set(nums))==8,f'recibos a la vez con números distintos ({nums})')
        db("delete from agora_fin where datos like '%Prueba 25020%'")
    finally:
        db(f"delete from agora_records where uid='{vid}'")
        if 'tasa' in dir():
            db(f"delete from agora_fiscal_tasas where org_id={T} and day='{hoy}'")
            if tasa:db(f"insert into agora_fiscal_tasas (org_id,day,rate,created_at) values ({T},'{hoy}',{tasa.split('|')[1]},utc_timestamp())")
print(n,'comprobaciones')
