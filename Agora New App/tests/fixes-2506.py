#!/usr/bin/env python3
# © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt.
"""2.50.6 · Conversaciones igual que la del colega (escritorio y teléfono) y video de bienvenida que se repite en cada entrada,
también en un navegador que solo deja sonar un video preparado con un toque completo (como el iPhone).
Requiere la API local en :8090 y la cuenta simulada. Uso: python3 tests/fixes-2506.py"""
import os

from playwright.sync_api import expect, sync_playwright

B = os.environ.get('TEST_BASE_URL', 'http://127.0.0.1:8090')
CORREO, CLAVE = 'admin.asocim@agora.test', 'Agora-Pruebas-2026!'
CALLAR = "for(const k of ['push','bio','instalar'])sessionStorage.setItem('agora.'+k+'.preguntado','1');"
# Regla del iPhone: un video con sonido solo arranca si ESE video se tocó antes dentro de un toque completo («pointerdown» táctil no cuenta).
IPHONE = """localStorage.setItem('agora.intro.forzar','1');localStorage.setItem('agora.intro.video','1');window.__v=[];
const P=HTMLMediaElement.prototype,play=P.play,libre=new WeakSet();
P.play=function(){const e=window.event;const toque=e&&e.isTrusted&&(['click','pointerup','touchend','keydown'].includes(e.type)||(e.type==='pointerdown'&&e.pointerType==='mouse'));
 if(toque)libre.add(this);if(!libre.has(this)){window.__v.push('bloqueado');return Promise.reject(new DOMException('','NotAllowedError'))}
 window.__v.push(toque?'preparado':'suena');return play.call(this)};"""


def entrar(ctx):
    csrf = ctx.request.get(B + '/api/session/csrf').json()['csrf']
    r = ctx.request.post(B + '/api/login', headers={'X-CSRF-Token': csrf}, data={'correo': CORREO, 'clave': CLAVE})
    assert r.ok, r.status


def caja(loc):
    return loc.bounding_box()


with sync_playwright() as pw:
    br = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH', '/opt/pw-browsers/chromium'),
                            args=['--no-sandbox', '--autoplay-policy=no-user-gesture-required'])
    for w, h in ((1440, 900), (390, 844), (360, 740)):
        movil = w < 600
        ctx = br.new_context(viewport={'width': w, 'height': h}, service_workers='block', is_mobile=movil, has_touch=movil)
        ctx.add_init_script(CALLAR)
        entrar(ctx)
        p = ctx.new_page()
        errores = []
        p.on('pageerror', lambda e: errores.append(str(e)))
        p.goto(B + '/bandeja')
        p.locator('[data-live-filter="all"]').click()
        fila = p.locator('[data-live-id="c1"]').first
        fila.wait_for(timeout=20000)
        p.locator('#ag-entrada').wait_for(state='detached', timeout=25000)
        assert p.locator('.live-sidebar .search > span svg').count() == 1          # lupa dibujada, no el símbolo
        expect(p.locator('#live-limit')).to_have_value('25')                        # antes quedaba en blanco
        assert p.locator('.live-sidebar .search').evaluate('e => getComputedStyle(e).borderTopColor') == 'rgb(134, 134, 139)'
        canal, orden, asesor = (caja(p.locator(s)) for s in ('#live-channel-select', '#live-orden', '#live-advisor'))
        assert abs(canal['y'] - orden['y']) <= 3 and asesor['y'] > canal['y'] + 20, (canal, orden, asesor)
        if not movil:
            tu = p.locator('#tb .tb-you')
            assert tu.evaluate("""e => {const r = document.createRange(); r.selectNodeContents(e); const a = r.getBoundingClientRect(), b = e.getBoundingClientRect();
                return Math.abs((a.top + a.bottom) - (b.top + b.bottom)) / 2}""") <= 2
        fila.click()
        p.locator('#live-log .is-outbound .msg-auto svg').first.wait_for(timeout=20000)
        p.wait_for_timeout(900)
        assert p.locator('#live-bubbles button.live-sender-contact').count() == 0   # sin avatar en píldora junto a cada burbuja
        assert p.locator('#live-bubbles .bubble > .msg-por').count() == 0
        expect(p.locator('#live-bubbles .bubble time .msg-por').first).to_contain_text('Automatización')
        assert p.locator('#live-bubbles .bubble:not(.out)').first.evaluate('e => getComputedStyle(e).borderRadius') == '4px 12px 12px'
        if movil:
            assert caja(p.locator('.live-chat-header'))['height'] <= 80
            arriba = [caja(b) for b in p.locator('.live-chat-header :is(button, a):visible').all()]
            assert max(b['y'] for b in arriba) - min(b['y'] for b in arriba) <= 3 and all(b['x'] + b['width'] <= w for b in arriba), arriba
            assert len(arriba) == 6, len(arriba)
            assert caja(p.locator('.live-chat-header h2'))['width'] >= 40
        else:
            a, b = caja(p.locator('.live-sidebar')), caja(p.locator('#live-messages'))
            assert abs(a['y'] + a['height'] - b['y'] - b['height']) <= 2, (a, b)    # el chat baja hasta el final, como la lista
            assert b['y'] + b['height'] >= h - 40, b
        p.locator('.live-chat-header [data-chat-sender] h2').click()                # el nombre abre la ficha
        expect(p.locator('#live-contact-toggle')).to_have_attribute('aria-expanded', 'true')
        assert p.evaluate('document.documentElement.scrollWidth') <= w
        assert not errores, errores
        ctx.close()
        print(f'{w}px: conversaciones ok')

    # El video sale al entrar y vuelve a salir en la entrada siguiente, tocando como en un teléfono.
    ctx = br.new_context(viewport={'width': 390, 'height': 844}, service_workers='block', is_mobile=True, has_touch=True)
    ctx.add_init_script(CALLAR + IPHONE)
    p = ctx.new_page()
    for vez in (1, 2):
        p.goto(B + '/entrar')
        p.locator('#lg-mail').wait_for(timeout=20000)
        p.locator('#ag-entrada').wait_for(state='detached', timeout=20000)
        p.locator('#lg-mail').fill(CORREO)
        p.locator('#lg-pw').fill(CLAVE)
        p.locator('.lg-go').tap()
        p.wait_for_function("() => { const v = document.querySelector('#ag-entrada video'); return v && v.currentTime > 1 && !v.muted }", timeout=15000)
        assert 'bloqueado' not in p.evaluate('window.__v'), p.evaluate('window.__v')
        p.locator('#ag-entrada').wait_for(state='detached', timeout=30000)
        print(f'video, entrada {vez}: ok')
        ctx.clear_cookies()
    ctx.close()
    br.close()
print('fixes-2506: ok')
