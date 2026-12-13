#!/usr/bin/env python3
# © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt.
"""Agora New App 2.45.1 · Pedido del usuario: «no veo a Atenea en el header» y «no pusiste el módulo de comunicación interna ni próximamente».
  - Atenea se ve en la barra de arriba en todo ancho: con su nombre hasta 900 px, solo su cara más abajo (también en el teléfono).
  - Íconos de las tarjetas de módulos del Inicio como los del colega: cuadro de 32 px sin sombra, ícono de 16 px.
  - Comunicación interna es una tarjeta más en el Inicio de la subcuenta, con «Próximamente» y nada más (sin enlace, sin emojis).
Requiere la API local en :8090. Uso: python3 tests/fixes-2451.py"""
import os,re
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'widgets-ui.py'),encoding='utf-8').read().split('def abrir_ed')[0])
A='admin.asocim@agora.test'
N=[0]
def ok(m,c,extra=None):
    if not c:print('FALLA:',m,extra if extra is not None else '');sys.exit(1)
    N[0]+=1;print('PASS',m)
def fin():print(f'OK · {N[0]} comprobaciones')
EMOJI=re.compile('[\U0001F300-\U0001FAFF☀-➿]')
def entrar2(br,u,pw,w,h):
    limpiar();pg=br.new_context(viewport={'width':w,'height':h},service_workers='block').new_page()
    pg.errs=[];pg.on('pageerror',lambda e:pg.errs.append(str(e)))
    pg.goto(B+'/entrar');pg.wait_for_timeout(1200)
    pg.locator('input').first.fill(u);pg.locator('input[type=password]').fill(pw);pg.keyboard.press('Enter');pg.wait_for_timeout(3000)
    pg.evaluate("()=>{try{sessionStorage.setItem('agora.push.preguntado','1');sessionStorage.setItem('agora.bio.preguntado','1');localStorage.setItem('agora.instalar.no','1')}catch{}}")
    return pg
def ir(pg,r,t=3000):
    pg.goto(B+r);pg.wait_for_timeout(t)
    for _ in range(3):
        if pg.locator('#layer .scrim').count():pg.keyboard.press('Escape');pg.wait_for_timeout(300)
ATH="(()=>{const b=document.querySelector('#b-ath');if(!b)return null;const r=b.getBoundingClientRect(),s=b.querySelector('span');return {vis:getComputedStyle(b).display!=='none'&&r.width>20&&r.right<=innerWidth,nombre:!!s&&getComputedStyle(s).display!=='none'&&s.textContent.trim()==='Atenea'}})()"
with sync_playwright() as p:
    br=p.chromium.launch(executable_path='/opt/pw-browsers/chromium',args=['--no-sandbox'])
    for w,h,conNombre in ((1280,800,True),(1024,768,True),(800,800,False),(390,844,False)):
        pg=entrar2(br,A,P,w,h);ir(pg,'/ventas')
        a=pg.evaluate(ATH)
        ok(f'{w} px · Atenea está en la barra de arriba',bool(a and a['vis']),a)
        ok(f'{w} px · {"con" if conNombre else "sin"} el nombre «Atenea»',bool(a) and a['nombre']==conNombre,a)
        ok(f'{w} px · la barra no se desborda',pg.evaluate('document.documentElement.scrollWidth<=innerWidth'))
        if w in (1280,390):
            pg.locator('#b-ath').click();pg.wait_for_timeout(900)
            ok(f'{w} px · tocar a Atenea la abre (2.46.47: su menú con el agente, los tutoriales y el manual)',pg.evaluate("!!document.querySelector('#layer .scrim, .ath[role=dialog]') || (!!document.querySelector('#athena-options')?.getClientRects().length && document.querySelector('#b-ath').getAttribute('aria-expanded')==='true')"))
            ir(pg,'/')
            t=pg.locator('.mod-tile-prox')
            ok(f'{w} px · Inicio: una tarjeta «Comunicación interna»',t.count()==1,t.count())
            if t.count():
                tx=t.first.inner_text()
                ok(f'{w} px · solo dice «Comunicación interna» y «Próximamente»',re.sub(r'\s+',' ',tx).strip()=='Comunicación interna Próximamente',tx)
                ok(f'{w} px · sin emojis ni «Entrar»',not EMOJI.search(tx) and 'Entrar' not in tx)
                ok(f'{w} px · no es un enlace',t.first.evaluate("e=>e.tagName!=='A'&&!e.closest('a')&&!e.querySelector('a,button')"))
                ok(f'{w} px · está junto a las demás tarjetas de módulos',t.first.evaluate("e=>e.parentElement.classList.contains('mod-tiles')&&e.parentElement.querySelectorAll('.mod-tile').length>1"))
                ic=pg.evaluate("[...document.querySelectorAll('.mod-tiles .mod-tile-ic')].map(e=>{const s=getComputedStyle(e),g=e.querySelector('svg,.ic').getBoundingClientRect();return [Math.round(e.getBoundingClientRect().width),s.boxShadow,Math.round(g.width)]})")
                ok(f'{w} px · íconos de las tarjetas como los del colega (32 px, 30 en el teléfono desde 2.46.10; sin sombra, ícono de 16)',ic and all(a==(32 if w>600 else 30) and b=="none" and c==16 for a,b,c in ic),ic[:3])
                ok(f'{w} px · Inicio sin desborde',pg.evaluate('document.documentElement.scrollWidth<=innerWidth'))
        ok(f'{w} px · sin errores de la pantalla',not pg.errs,pg.errs[:2])
        pg.context.close()
    br.close()
fin()
