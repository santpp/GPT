#!/usr/bin/env python3
# © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt.
"""Agora New App 2.34.4 · Bandeja en el teléfono: la conversación abierta ocupa la pantalla, como una app de chat (pedido del usuario, con vídeo).
Antes la página entera se desplazaba y se perdían la cabecera con «‹» y la respuesta. Ahora: cabecera fija arriba con «‹ volver», mensajes
con su propio desplazamiento, respuesta fija abajo, la página de atrás quieta; «atrás» del teléfono (o la «‹») vuelve a la lista.
En el ordenador no cambia nada. Requiere la API local. Uso: python3 tests/fixes-2344.py"""
import os,sys
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'widgets-ui.py'),encoding='utf-8').read().split('adm=limpiar_datos()')[0])
from playwright.sync_api import sync_playwright
M="""()=>{const r=s=>{const e=document.querySelector(s);if(!e||!e.offsetParent&&getComputedStyle(e).position!=='fixed')return null;const b=e.getBoundingClientRect();return [Math.round(b.top),Math.round(b.bottom)]};return {y:scrollY,h:innerHeight,header:r('.live-chat-header'),back:r('#live-back'),log:r('#live-log'),composer:r('.live-composer'),send:r('#live-send'),pos:getComputedStyle(document.querySelector('#live-messages')).position}}"""
def abrir(pg):
    pg.goto(B+'/bandeja');pg.wait_for_timeout(3500)
    pg.evaluate("document.getElementById('layer')&&(document.getElementById('layer').innerHTML='')")
    pg.locator('#live-list .live-conversation').first.click();pg.wait_for_timeout(2500)
with sync_playwright() as p:
    br=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/opt/pw-browsers/chromium'),args=['--no-sandbox'])
    pg=entrar(br,'admin.asocim@agora.test',390,844);errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    abrir(pg);m=pg.evaluate(M)
    ok(m['pos']=='fixed' and m['header'] and m['header'][0]<=2,f'teléfono: la conversación ocupa la pantalla y la cabecera queda arriba {m["header"]}')
    ok(m['back'] and pg.locator('#live-back').is_visible(),'teléfono: se ve el botón «‹» para volver')
    ok(m['composer'] and m['composer'][1]<=m['h'] and m['send'][1]<=m['h'],f'teléfono: la respuesta y «Enviar» se ven abajo sin desplazar {m["composer"]} de {m["h"]}')
    pg.mouse.move(195,400);pg.mouse.wheel(0,-3000);pg.wait_for_timeout(400);pg.mouse.wheel(0,3000);pg.wait_for_timeout(400);pg.evaluate("window.scrollTo(0,9999)");pg.wait_for_timeout(300)
    m2=pg.evaluate(M);ok(m2['y']==0 and m2['header']==m['header'] and m2['composer']==m['composer'],f'teléfono: al desplazar solo se mueven los mensajes; cabecera y respuesta no se van (página {m2["y"]} px)')
    ok(pg.evaluate("(()=>{const l=document.querySelector('#live-log');return getComputedStyle(l).overflowY})()") in ('auto','scroll'),'teléfono: los mensajes tienen su propio desplazamiento')
    pg.go_back();pg.wait_for_timeout(1200)
    ok(pg.locator('#live-list').is_visible() and not pg.locator('#live-messages').is_visible() and pg.url.endswith('/bandeja'),f'teléfono: «atrás» del teléfono cierra la conversación y vuelve a la lista ({pg.url})')
    pg.locator('#live-list .live-conversation').first.click();pg.wait_for_timeout(2000);pg.click('#live-back');pg.wait_for_timeout(1200)
    ok(pg.locator('#live-list').is_visible() and not pg.locator('#live-messages').is_visible(),'teléfono: la «‹» también vuelve a la lista')
    pg.go_back();pg.wait_for_timeout(1500)
    ok(not pg.url.endswith('/bandeja') or pg.locator('#live-list').is_visible(),f'teléfono: después, «atrás» sigue funcionando normal ({pg.url})')
    ok(not errs,f'teléfono: sin errores de la página {errs[:2]}');pg.context.close()
    pg=entrar(br,'admin.asocim@agora.test',1280,800);abrir(pg);m=pg.evaluate(M)
    ok(m['pos']!='fixed' and pg.locator('#live-list').is_visible() and pg.locator('#live-messages').is_visible(),'ordenador: sin cambios (lista y conversación lado a lado)')
    pg.context.close()
print(n,'comprobaciones')
