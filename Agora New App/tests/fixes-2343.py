#!/usr/bin/env python3
# © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt.
"""Agora New App 2.34.3 · El menú de la cuenta ya no muestra «Sesión unificada» ni el indicador verde «Activa» (pedido del usuario).
Empieza en Apariencia. La Bandeja va sin «Editar Dashboard» ni cabecera: las conversaciones primero, como en Mobile. Ordenador y teléfono. Requiere la API local. Uso: python3 tests/fixes-2343.py"""
import os,sys
import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));from menu_cuenta import abrir_cuenta
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'widgets-ui.py'),encoding='utf-8').read().split('adm=limpiar_datos()')[0])
from playwright.sync_api import sync_playwright
shot=sys.argv[1] if len(sys.argv)>1 else None
with sync_playwright() as p:
    br=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/opt/pw-browsers/chromium'),args=['--no-sandbox'])
    for w,h,nom in((1280,800,'ordenador'),(390,844,'teléfono')):
        pg=entrar(br,'admin.asocim@agora.test',w,h);pg.wait_for_timeout(1500)
        pg.evaluate("document.getElementById('layer')&&(document.getElementById('layer').innerHTML='')")
        abrir_cuenta(pg);pg.wait_for_timeout(600)
        t=pg.locator('.pf-you').inner_text()
        ok('Sesión unificada' not in t,f'{nom}: el menú de la cuenta no dice «Sesión unificada»')
        ok(pg.locator('.pf-you .pf-name').count()==1 and [x.strip() for x in pg.locator('.pf-you .cu-t').all_inner_texts()][:4]==['Cuenta','Preferencias','Accesos','Soporte'],f'2.47.0 · {nom}: tarjeta de la persona y secciones Cuenta, Preferencias, Accesos y Soporte')
        if shot and nom=='teléfono':pg.locator('.pf-you').screenshot(path=shot)
        pg.keyboard.press('Escape');pg.goto(B+'/bandeja');pg.wait_for_timeout(3500)
        pg.evaluate("document.getElementById('layer')&&(document.getElementById('layer').innerHTML='')")
        ok(pg.locator('main#app button:has-text("Editar Dashboard")').count()==0,f'{nom}: la Bandeja no tiene «Editar Dashboard» (sin widgets)')
        y=pg.locator('#live-search').bounding_box()['y'];ok(pg.locator('main#app .mod-h').count()==0 and y<(200 if w<600 else 200),f'{nom}: sin cabecera de módulo; la búsqueda y la lista empiezan arriba (búsqueda a {round(y)} px)')
        ok(pg.locator('#live-list .live-conversation').count()>0,f'{nom}: se ven las conversaciones')
        pg.context.close()
print(n,'comprobaciones')
