#!/usr/bin/env python3
# © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt.
"""2.50.8 · Entrada sin video: al iniciar sesión sale solo «Hola, nombre» y el video no se descarga.
Requiere la API local en :8090. Uso: python3 tests/fixes-2509.py"""
import time
from playwright.sync_api import sync_playwright
B='http://127.0.0.1:8090'
INI="localStorage.setItem('agora.intro.forzar','1');for(const k of ['push','bio','instalar'])sessionStorage.setItem('agora.'+k+'.preguntado','1');window.__h='';new MutationObserver(()=>{const s=document.querySelector('.agb-hola svg');if(s)window.__h=s.getAttribute('aria-label');if(document.querySelector('#ag-entrada video'))window.__h='VIDEO'}).observe(document,{childList:true,subtree:true})"
with sync_playwright() as pw:
    br=pw.chromium.launch(executable_path='/opt/pw-browsers/chromium',args=['--no-sandbox'])
    for w,h in ((390,844),(1280,800)):
        cx=br.new_context(viewport={'width':w,'height':h},service_workers='block');cx.add_init_script(INI);p=cx.new_page();mp4=[];err=[]
        p.on('request',lambda r:mp4.append(r.url) if '.mp4' in r.url else None);p.on('pageerror',lambda e:err.append(str(e)))
        p.goto(B+'/entrar');p.locator('#lg-mail').wait_for();p.locator('#ag-entrada').wait_for(state='detached',timeout=20000)
        p.fill('#lg-mail','admin.asocim@agora.test');p.fill('#lg-pw','Agora-Pruebas-2026!');t=time.time();p.click('.lg-go')
        p.locator('.agb-hola svg').wait_for(timeout=20000);p.locator('#ag-entrada').wait_for(state='detached',timeout=20000)
        s=p.evaluate('window.__h');assert s.startswith('Hola, ') and not mp4 and not err,(s,mp4,err)
        print(f'PASS {w}px: «{s}», sin video; dentro en {time.time()-t:.1f} s');cx.close()
    br.close()
print('fixes-2509: ok')
