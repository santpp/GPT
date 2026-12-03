#!/usr/bin/env python3
# © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt.
"""Agora New App 2.34.5 · «A pesar de tener el permiso, no deja editar el contacto» (usuario, en la Bandeja con una ejecutiva).
En la Bandeja, la pantalla escondía todo botón «Editar…» / «Asignar» si la persona no tenía Bandeja → Reasignar (los ejecutivos no lo
tienen), aunque tuviera Contactos → Editar. Ahora cada botón de la ficha se juzga por su módulo: «Editar» por Contactos, «Asignar» por la
Bandeja, oportunidades y tareas por los suyos. El servidor exige Contactos → Editar para guardar la ficha.
Requiere la API local y la cuenta simulada (ejecutivo1 enlazado con u-paola). Uso: python3 tests/fixes-2345.py"""
import os,sys,json,subprocess
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'widgets-ui.py'),encoding='utf-8').read().split('adm=limpiar_datos()')[0])
from playwright.sync_api import sync_playwright
def db(sql):return subprocess.run(['mysql','--socket=/tmp/mdb/run/mysql.sock','agora_erp','-N','-e',sql],capture_output=True,text=True).stdout.strip()
E1='ejecutivo1.asocim@agora.test';UID=int(db(f"select id from agora_users where email='{E1}'"));T=int(db(f"select local_tenant_id from agora_users where email='{E1}'"))
CL=f'permissions.user.{UID}'
antes=db(f"select data from agora_settings where tenant_id={T} and setting_key='{CL}'")
def permisos(mod):
    db(f"delete from agora_settings where tenant_id={T} and setting_key='{CL}'")
    if mod:db(f"insert into agora_settings(tenant_id,setting_key,data) values({T},'{CL}','{json.dumps({'modulos':mod})}')")
    db('delete from agora_rate_limits')
def ficha(br,w,h):
    pg=entrar(br,E1,w,h);pg.goto(B+'/bandeja');pg.wait_for_timeout(3500)
    pg.evaluate("document.getElementById('layer')&&(document.getElementById('layer').innerHTML='')")
    pg.locator('#live-list .live-conversation').first.click();pg.wait_for_timeout(2500)
    pg.click('#live-contact-toggle');pg.wait_for_timeout(2500)
    return pg
try:
    permisos(None)
    e=C(E1);ef=e.call('me')[1]
    ef=ef.get('efectivos') or {}
    ok(ef.get('contactos',{}).get('editar') is True and ef.get('bandeja',{}).get('editar') is False,f'la ejecutiva tiene Contactos → Editar y no Bandeja → Reasignar (plantilla) {ef.get("contactos")} {ef.get("bandeja")}')
    with sync_playwright() as p:
        br=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/opt/pw-browsers/chromium'),args=['--no-sandbox'])
        for w,h,nom in((390,844,'teléfono'),(1280,800,'ordenador')):
            pg=ficha(br,w,h)
            ok(pg.locator('#live-edit-contact').is_visible(),f'{nom}: en la ficha de la Bandeja se ve «Editar» (Contactos → Editar)')
            ok(pg.locator('#live-assign').count()==0 or not pg.locator('#live-assign').is_visible(),f'{nom}: «Asignar» sigue oculto (no tiene Bandeja → Reasignar)')
            pg.click('#live-edit-contact');pg.wait_for_timeout(1200)
            ok(pg.locator('#live-contact-form').is_visible(),f'{nom}: «Editar» abre el formulario del contacto')
            pg.context.close()
        permisos({'contactos':{'editar':False}})
        pg=ficha(br,1280,800)
        ok(pg.locator('#live-edit-contact').count()==0 or not pg.locator('#live-edit-contact').is_visible(),'sin Contactos → Editar, «Editar» no aparece')
        pg.context.close();br.close()
    # servidor
    permisos({'contactos':{'editar':False}});e=C(E1)
    st,d=e.call('workspace/activity/contact','POST',{});ok(st==403 and 'no te deja editar' in d.get('error',''),f'servidor: sin Contactos → Editar no se guarda la ficha ({st} {d.get("error","")[:60]})')
    permisos(None);e=C(E1)
    st,d=e.call('workspace/activity/contact','POST',{});ok(st!=403 or 'módulo' not in d.get('error',''),f'servidor: con el permiso, la ficha pasa el control de módulos ({st})')
finally:
    db(f"delete from agora_settings where tenant_id={T} and setting_key='{CL}'")
    if antes:db(f"insert into agora_settings(tenant_id,setting_key,data) values({T},'{CL}','{antes}')")
print(n,'comprobaciones')
