#!/usr/bin/env python3
# © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt.
"""2.50.20 · Oportunidades, Contactos y Tareas: el ejecutivo edita lo suyo, guardar no borra un responsable inactivo, se ven más de
100 tareas y se elige a quién van. Uso: fixes-25020-modulos.py (API :8090, cuenta simulada :8099, base agora_erp)."""
import json, subprocess, time, urllib.request
from playwright.sync_api import sync_playwright
B='http://127.0.0.1:8090';n=0;INACT='u-n6cbe67e5d8'
def ok(c,t):
    global n;n+=1;print(('PASS ' if c else 'FALLA: ')+t,flush=True)
    if not c:raise SystemExit(1)
def db(q):return subprocess.run(['mysql','--socket=/tmp/mdb/run/mysql.sock','agora_erp','-N','-e',q],capture_output=True,text=True,check=True).stdout.strip()
def cuenta(p,m='GET',b=None):
    r=urllib.request.Request('http://127.0.0.1:8099'+p,data=json.dumps(b).encode() if b else None,method=m,headers={'Authorization':'Bearer pit-pruebas-locales','Content-Type':'application/json','Version':'2021-07-28'})
    return json.loads(urllib.request.urlopen(r).read())
def limpia():db('delete from agora_rate_limits;update ghl_sync_state set request_not_before=0,failures=0;delete from contact_profile_cache;delete from opportunity_cache')
T=db("select id from agora_tenants where name='ASOCIM' limit 1");db("delete from agora_records where kind='task' and uid like 'prueba25020%'")
db("insert into external_users(connection_id,external_user_id,display_name,permissions,scopes,active) values(1,'%s','Ejecutivo Tres','[]','[]',0) on duplicate key update active=0"%INACT)
c0=cuenta('/contacts/k0')['contact'].get('assignedTo');o0=cuenta('/opportunities/o0')['opportunity']
with sync_playwright() as pw:
    br=pw.chromium.launch(executable_path='/opt/pw-browsers/chromium',args=['--no-sandbox'])
    def entra(q):
        limpia();pg=br.new_context(viewport={'width':1280,'height':800},service_workers='block').new_page();pg.goto(B+'/entrar');pg.fill('#lg-mail',q+'.asocim@agora.test');pg.fill('#lg-pw','Agora-Pruebas-2026!');pg.keyboard.press('Enter');pg.wait_for_url(lambda u:'/entrar' not in u,timeout=20000);pg.wait_for_timeout(1500)
        pg.env=[];pg.on('request',lambda r:pg.env.append((r.url,r.post_data or '')) if r.method in('POST','PUT','PATCH') else None);return pg
    try:
        cuenta('/contacts/k0','PUT',{'assignedTo':INACT});cuenta('/opportunities/o0','PUT',{'assignedTo':INACT,'status':'open'})
        pg=entra('admin');pg.goto(B+'/contactos');pg.locator('[data-contact=k0]').first.click();pg.get_by_role('button',name='Editar ficha').click()
        f=pg.locator('#live-contact-form');f.locator('[name=city]').wait_for();ok('inactivo' in f.locator('[name=assignedTo] option:checked').inner_text(),'la ficha muestra al responsable inactivo')
        f.locator('[name=city]').fill('Mérida '+str(int(time.time())%1000));f.locator('button[type=submit],button.primary').first.click();pg.wait_for_timeout(2500)
        ok(cuenta('/contacts/k0')['contact'].get('assignedTo')==INACT,'cambiar la ciudad no quita al responsable')
        limpia();pg.goto(B+'/oportunidades');pg.locator('[data-edit-opportunity=o0]').first.click();pg.fill('.opportunity-form [name=monetaryValue]',str(280+int(time.time())%50));pg.locator('.opportunity-form [data-save]').click();pg.wait_for_timeout(2500)
        ok(cuenta('/opportunities/o0')['opportunity'].get('assignedTo')==INACT,'cambiar el valor tampoco')
        # tareas: 130 y una nueva para otra persona
        db("insert into agora_records(tenant_id,kind,uid,owner_id,label,status,period,data,version,created_at,updated_at) select %s,'task',concat('prueba25020',seq),u.id,'Relleno','hecha','2026-12',concat('{\"id\":\"prueba25020',seq,'\",\"titulo\":\"Relleno\",\"estado\":\"hecha\"}'),1,utc_timestamp(),utc_timestamp() from seq_1_to_130 join (select id from agora_users where email='admin.asocim@agora.test' limit 1) u"%T)
        pag=[];pg.on('response',lambda r:pag.append(r) if '/workspace/tareas?' in r.url else None);pg.goto(B+'/tareas');pg.wait_for_timeout(3500);k=len({t['id'] for r in pag for t in r.json()['items']});ok(k>=130,f'se leen todas las tareas ({k} en {len(pag)} páginas)')
        pg.locator('main#app button',has_text='Nueva tarea').first.click();s=pg.locator('#layer [name=responsableId]');s.wait_for();otra=s.locator('option').evaluate_all("a=>a.find(o=>!o.selected).value");s.select_option(otra)
        pg.fill('#layer [name=titulo]','Prueba 25020 responsable');pg.fill('#layer [name=vence]','2030-01-05');pg.locator('#layer .tarea-contacto').first.click();pg.locator('#layer [type=submit]').click();pg.wait_for_selector('#layer [name=titulo]',state='detached',timeout=20000)
        r=db("select owner_id from agora_records where kind='task' and label='Prueba 25020 responsable' order by seq desc limit 1");ok(r==otra,f'la tarea queda a nombre de quien se eligió ({r})')
        ok(pg.wait_for_timeout(1500) or 'Prueba 25020 responsable' in pg.inner_text('main#app'),'y la nueva aparece en la lista')
        pg.context.close()
        mio=db("select x.external_user_id from agora_users u join external_users x on x.connection_id=1 and lower(x.email)=lower(u.email) where u.email='ejecutivo1.asocim@agora.test' limit 1") or 'u-paola'
        cuenta('/opportunities/o0','PUT',{'assignedTo':mio})
        pg=entra('ejecutivo1');pg.goto(B+'/oportunidades');pg.locator('[data-edit-opportunity=o0]').first.click();pg.wait_for_selector('.opportunity-form')
        ok(pg.locator('.opportunity-form [name=assignedTo]').count()==0,'el ejecutivo no ve Responsable')
        v=400+int(time.time())%90;pg.fill('.opportunity-form [name=monetaryValue]',str(v));pg.locator('.opportunity-form [data-save]').click();pg.wait_for_timeout(2500)
        ok(cuenta('/opportunities/o0')['opportunity']['monetaryValue']==v,'y puede cambiar el valor de su oportunidad')
    finally:
        cuenta('/contacts/k0','PUT',{'assignedTo':c0});cuenta('/opportunities/o0','PUT',{'assignedTo':o0.get('assignedTo'),'status':o0['status'],'monetaryValue':o0.get('monetaryValue') or 0})
        db("delete from agora_records where kind='task' and (uid like 'prueba25020%' or label like 'Prueba 25020%')");limpia()
print(n,'comprobaciones')
