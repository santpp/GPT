#!/usr/bin/env python3
# © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt.
"""Agora New App 2.31.0 · «Entrar como» solo para dueños (pedido del usuario).
Un dueño (Master o Superadmin) mira Ágora como cualquier persona de una subcuenta: sus módulos, permisos y datos. Solo mirar
(el servidor rechaza toda escritura), queda en la auditoría y termina a las 2 horas o con «Salir». Nadie más puede usarlo.
Requiere la API local en :8090 y ASOCIM conectada. Uso: python3 tests/entrar-como.py"""
import os,json,subprocess,re as _re
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'widgets-ui.py'),encoding='utf-8').read().split('adm=limpiar_datos()')[0])
SHOT=os.environ.get('SHOT','/tmp')
def sql(q):return subprocess.run(['mysql','--socket=/tmp/mdb/run/mysql.sock','-N','agora_erp','-e',q],capture_output=True,text=True,check=True).stdout.strip()
EJE='ejecutivo1.asocim@agora.test';uid=int(sql(f"select id from agora_users where email='{EJE}'"));t=int(sql(f"select local_tenant_id from agora_users where id={uid}"))
sql("delete from agora_view_as")
limpiar();adm=C('admin.asocim@agora.test')
ok(adm.call('agency/entrar-como','POST',{'userId':uid,'tenantId':t})[0]==403 and adm.call(f'agency/entrar-como?tenantId={t}')[0]==403,'la administración de una subcuenta no puede «entrar como»')
duena=C('duena@example.test','Clave-Local-2026!');duena.ws=t
st,r=duena.call(f'agency/entrar-como?tenantId={t}')
ok(st==200 and any(x['id']==uid for x in r['items']) and all(x['rol'] not in ('MASTER','SUPERADMIN') for x in r['items']),'la dueña ve las personas de la subcuenta (sin dueños)')
duenaId=int(sql("select id from agora_users where email='duena@example.test'"))
ok(duena.call('agency/entrar-como','POST',{'userId':duenaId,'tenantId':t})[0]==404,'no se puede entrar como un dueño')
st,r=duena.call('agency/entrar-como','POST',{'userId':uid,'tenantId':t});ok(st==200,f'la dueña entra como el ejecutivo ({st} {r.get("error","")})')
duena.ws=t;me=duena.call('me')[1]
ok(me.get('correo')==EJE and me['viendoComo']['nombre'] and me['viendoComo']['dueno'],'desde ahí Ágora la trata como esa persona y lo sabe')
ok(duena.call('workspace/usuarios')[0]==403,'ve solo lo que esa persona puede ver (sin Usuarios y roles)')
st,r=duena.call(f'workspace/inbox?connectionId={t}');ok(st==200 and all(x.get('assignedTo')=='u-paola' for x in r.get('items',[])),'y solo sus conversaciones')
st,r=duena.call('workspace/tareas','POST',{'titulo':'No debería','contactId':'k0'});ok(st==403 and 'solo se puede mirar' in r.get('error',''),'nada se puede guardar mientras dura')
ok(duena.call('agency/entrar-como','POST',{'userId':uid,'tenantId':t})[0] in (403,409),'no se puede encadenar con otra persona')
ok(sql("select count(*) from agora_audit where action='entrar_como.inicio'")!='0','queda anotado en la auditoría')
st,_=duena.call('entrar-como/salir','POST',{});me=duena.call('me')[1]
ok(st==200 and me.get('correo')=='duena@example.test' and me.get('viendoComo') is None,'«Salir» la devuelve a su cuenta')
ok(sql("select count(*) from agora_audit where action='entrar_como.fin'")!='0','y también queda anotado')
duena.call('agency/entrar-como','POST',{'userId':uid,'tenantId':t});sql("update agora_view_as set expires_at=DATE_SUB(UTC_TIMESTAMP(),INTERVAL 1 MINUTE)")
ok(duena.call('me')[1].get('correo')=='duena@example.test','a las 2 horas termina solo');sql("delete from agora_view_as")
with sync_playwright() as pw:
    br=pw.chromium.launch(executable_path='/opt/pw-browsers/chromium',args=['--no-sandbox'])
    try:
        pg=entrar(br,'admin.asocim@agora.test');pg.goto(B+'/usuarios');pg.wait_for_selector(f'[data-usuario="{uid}"]',timeout=20000)
        pg.locator(f'[data-usuario="{uid}"]').first.click();pg.wait_for_timeout(300)
        ok(pg.locator('[data-u="entrar"]').count()==0,'la administración no ve «Entrar como»');pg.close()
        for w,h in ((1280,800),(390,844)):
            limpiar();pg=br.new_context(viewport={'width':w,'height':h},service_workers='block').new_page();pg.errs=[];pg.on('pageerror',lambda e:pg.errs.append(str(e)))
            pg.goto(B+'/entrar');pg.wait_for_timeout(1200);pg.locator('input').first.fill('duena@example.test');pg.locator('input[type=password]').fill('Clave-Local-2026!');pg.keyboard.press('Enter');pg.wait_for_timeout(3000)
            pg.evaluate(f"fetch('/api/workspace/active',{{method:'POST',headers:{{'Content-Type':'application/json'}},body:JSON.stringify({{connectionId:{t}}})}})");pg.wait_for_timeout(800)
            pg.goto(B+'/usuarios');pg.wait_for_selector(f'[data-usuario="{uid}"]',timeout=25000)
            pg.locator(f'[data-usuario="{uid}"]').first.click();pg.click('[data-u="entrar"]');pg.wait_for_selector('[data-vc-ir]')
            ok('solo para mirar' in pg.inner_text('.form'),f'{w}px: antes de entrar explica que es solo para mirar')
            pg.click('[data-vc-ir]');pg.wait_for_url('**/centro',timeout=15000);pg.wait_for_selector('#vc-bar',timeout=20000);pg.wait_for_timeout(1500)
            t_=pg.inner_text('#vc-bar');ok('Estás viendo Ágora como' in t_ and 'Ejecutivo' in t_,f'{w}px: una franja dice como quién está mirando')
            ok(pg.locator('a[href="/usuarios"]').count()==0,f'{w}px: el menú es el de esa persona (sin Usuarios y roles)')
            if w==390:pg.screenshot(path=SHOT+'/entrar-como-tel.png')
            ok(pg.evaluate('document.documentElement.scrollWidth')<=w and not pg.errs,f'{w}px: sin desborde ni errores {pg.errs[:2]}')
            pg.click('[data-vc-salir]');pg.wait_for_url('**/usuarios',timeout=15000);pg.wait_for_timeout(2500)
            ok(pg.locator('#vc-bar').count()==0 and pg.locator('[data-usuario]').count()>0,f'{w}px: «Salir» vuelve a Usuarios y roles como dueña')
            pg.close()
    finally:br.close();sql("delete from agora_view_as")
print(n,'comprobaciones')
