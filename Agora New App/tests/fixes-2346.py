#!/usr/bin/env python3
# © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt.
"""Agora New App 2.34.6 · «Crear contacto y el resto de permisos están bien?» (usuario).
Revisión de los permisos de la Bandeja, Contactos y Oportunidades:
- Lo que se hace en la cuenta (responder, editar el contacto, mover/editar oportunidades) dependía de «Responder» O «Contactos → Editar»
  para las tres cosas. Ahora cada una sigue su módulo: Bandeja → Responder, Contactos → Editar, Oportunidades → Editar.
- Todo guardado pedía además «Responder» o «Contactos → Editar», aunque la persona tuviera el permiso del módulo (crear contacto,
  mover oportunidades, tareas…). Ahora, si el módulo lo permite, basta.
- «Nuevo contacto» salía según el rol; ahora según Contactos → Crear (a una persona de consulta se le puede encender).
Requiere la API local y la cuenta simulada (ejecutivo1 enlazado con u-paola). Uso: python3 tests/fixes-2346.py"""
import os,sys,json,subprocess
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'widgets-ui.py'),encoding='utf-8').read().split('adm=limpiar_datos()')[0])
from playwright.sync_api import sync_playwright
def db(sql):return subprocess.run(['mysql','--socket=/tmp/mdb/run/mysql.sock','agora_erp','-N','-e',sql],capture_output=True,text=True).stdout.strip()
E1='ejecutivo1.asocim@agora.test';EC='consulta.asocim@agora.test'
T=int(db(f"select local_tenant_id from agora_users where email='{E1}'"))
uid=lambda e:int(db(f"select id from agora_users where email='{e}'"))
antes={e:db(f"select data from agora_settings where tenant_id={T} and setting_key='permissions.user.{uid(e)}'") for e in (E1,EC)}
def permisos(email,mod):
    k=f'permissions.user.{uid(email)}'
    db(f"delete from agora_settings where tenant_id={T} and setting_key='{k}'")
    if mod:db(f"insert into agora_settings(tenant_id,setting_key,data) values({T},'{k}','{json.dumps({'modulos':mod})}')")
    db('delete from agora_rate_limits')
def puede_mover(email):
    st,d=C(email).call(f'workspace/pipelines?connectionId={T}');return st,d.get('canEdit')
def ficha_edita(email):
    e=C(email);st,d=e.call(f'workspace/inbox?connectionId={T}');it=(d.get('items') or [])
    if not it:return None
    st,d=e.call(f'workspace/contact?connectionId={T}&conversationId={it[0]["id"]}');return d.get('canEdit')
try:
    # Oportunidades → Editar manda en mover/editar oportunidades
    permisos(E1,{'bandeja':{'crear':False},'contactos':{'editar':False}})
    st,ce=puede_mover(E1);ok(st==200 and ce is True,f'con Oportunidades → Editar (sin Responder ni Contactos → Editar) puede mover oportunidades ({st} {ce})')
    permisos(E1,{'oportunidades':{'editar':False}})
    st,ce=puede_mover(E1);ok(st==200 and ce is False,f'sin Oportunidades → Editar no puede moverlas aunque tenga Responder ({st} {ce})')
    # Contactos → Editar manda en la ficha
    permisos(E1,{'contactos':{'editar':False}})
    ok(ficha_edita(E1) is False,'con Responder pero sin Contactos → Editar, la ficha no se puede editar')
    permisos(E1,{'bandeja':{'crear':False}})
    ok(ficha_edita(E1) is True,'con Contactos → Editar pero sin Responder, la ficha sí se puede editar')
    # Crear contacto
    permisos(E1,{'contactos':{'crear':False}})
    st,d=C(E1).call('workspace/contactos/nuevo','POST',{'nombre':'Prueba','telefono':'+584140001122'})
    ok(st==403,f'servidor: sin Contactos → Crear no se crea el contacto ({st})')
    # Mover una oportunidad con solo Oportunidades → Editar: el servidor ya no pide además «Responder»
    permisos(E1,{'bandeja':{'crear':False},'contactos':{'editar':False}})
    st,d=C(E1).call('workspace/opportunity/status','POST',{})
    ok(st!=403,f'servidor: con solo Oportunidades → Editar, guardar una oportunidad pasa los permisos ({st} {(d.get("error") or "")[:50]})')
    permisos(E1,{'oportunidades':{'editar':False}})
    st,d=C(E1).call('workspace/opportunity/status','POST',{})
    ok(st==403,f'servidor: sin Oportunidades → Editar no se guarda ({st})')
    permisos(E1,None)
    permisos(EC,{'contactos':{'crear':True}})
    st,d=C(EC).call('workspace/contactos/nuevo','POST',{'nombre':'','telefono':''})
    ok(st in (400,422),f'servidor: a quien es de consulta se le puede encender Contactos → Crear ({st} {(d.get("error") or "")[:50]})')
    with sync_playwright() as p:
        br=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/opt/pw-browsers/chromium'),args=['--no-sandbox'])
        def boton(email,w=1280,h=800):
            pg=entrar(br,email,w,h);pg.goto(B+'/contactos');pg.wait_for_timeout(3500)
            v=pg.locator('.cn-hbtn').count()>0 and pg.locator('.cn-hbtn').first.is_visible();pg.context.close();return v
        ok(boton(E1,390,844),'teléfono: la ejecutiva ve «Nuevo contacto» (Contactos → Crear por plantilla)')
        ok(boton(EC),'la persona de consulta con Contactos → Crear encendido ve «Nuevo contacto»')
        permisos(EC,None);ok(not boton(EC),'la persona de consulta sin ese permiso no lo ve')
        permisos(E1,{'contactos':{'crear':False}});ok(not boton(E1),'sin Contactos → Crear la ejecutiva no ve «Nuevo contacto»')
        br.close()
finally:
    for e,v in antes.items():
        db(f"delete from agora_settings where tenant_id={T} and setting_key='permissions.user.{uid(e)}'")
        if v:db(f"insert into agora_settings(tenant_id,setting_key,data) values({T},'permissions.user.{uid(e)}','{v}')")
    db('delete from agora_rate_limits')
print(n,'comprobaciones')
