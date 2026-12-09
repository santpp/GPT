#!/usr/bin/env python3
# © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt.
"""Bandeja móvil con cuenta simulada y ASOCIM conectada. TEST_BASE_URL admite otro puerto local."""
import os
import re
from pathlib import Path
from urllib.parse import urlparse

from playwright.sync_api import expect, sync_playwright

BASE = os.environ.get('TEST_BASE_URL', 'http://127.0.0.1:8090')
OUT = os.environ.get('SCREENSHOT_DIR')


def entrar(ctx):
    csrf = ctx.request.get(BASE + '/api/session/csrf').json()['csrf']
    r = ctx.request.post(BASE + '/api/login', headers={'X-CSRF-Token': csrf},
                         data={'correo': 'admin.asocim@agora.test', 'clave': 'Agora-Pruebas-2026!'})
    assert r.ok and r.json()['activeTenantId'], r.status


def ampliar_inbox(route):
    """Prueba el paginador con doce filas. El primer chat y sus acciones usan la API local."""
    respuesta = route.fetch()
    if not respuesta.ok or 'query=' in route.request.url:
        route.fulfill(response=respuesta)
        return
    data = respuesta.json()
    items = data['items']
    if items:
        base = items[-1]
        extras = [dict(base, id=f'demo-{i}', contactName=f'Contacto de prueba {i}')
                  for i in range(1, max(1, 13 - len(items)))]
        data.update(items=items + extras, hasMore=False, nextCursor=None, total=len(items) + len(extras))
    route.fulfill(response=respuesta, json=data)


def medidas(page):
    return page.evaluate('''() => {
      const r = s => document.querySelector(s).getBoundingClientRect();
      return { nav:r('.live-phone-top').bottom, start:r('#live-messages').top,
        logTop:r('#live-log').top, messages:r('#live-log').height,
        composer:r('#live-send').bottom, viewport:visualViewport.height, width:innerWidth,
        scrollWidth:document.documentElement.scrollWidth, scale:visualViewport.scale,
        font:getComputedStyle(document.querySelector('#live-reply')).fontSize,
        topButtons:[...document.querySelectorAll('.live-phone-top button')].map(b=>b.id) };
    }''')


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH', '/usr/bin/chromium'), args=['--no-sandbox'])
    for width, height in [(360, 780), (390, 844)]:
        ctx = browser.new_context(viewport={'width': width, 'height': height}, service_workers='block',
                                  has_touch=True, is_mobile=True, device_scale_factor=2)
        entrar(ctx)
        p = ctx.new_page()
        errores = []
        p.on('pageerror', lambda e: errores.append(str(e)))
        p.route('**/api/workspace/inbox?*', ampliar_inbox)
        p.goto(BASE + '/bandeja')
        rows = p.locator('#live-list .live-conversation')
        rows.first.wait_for()
        p.evaluate("document.getElementById('layer')?.replaceChildren()")
        p.locator('#ag-entrada').wait_for(state='hidden')
        assert rows.count() == 8
        primera = rows.first.get_attribute('data-live-id')
        p.get_by_role('button', name='Siguiente').click()
        assert rows.count() == 4 and rows.first.get_attribute('data-live-id') != primera
        p.get_by_role('button', name='Anterior').click()
        assert rows.first.get_attribute('data-live-id') == primera
        if OUT and width == 390:
            p.screenshot(path=Path(OUT) / 'bandeja-erp-movil.png')
        with p.expect_response(lambda r: '/api/workspace/contact?' in r.url) as perfil:
            rows.first.click()
        telefono = re.sub(r'[\s().-]', '', perfil.value.json()['contact']['phone'])
        assert re.fullmatch(r'\+?\d{6,15}', telefono)
        llamada = p.locator('#live-call')
        expect(llamada).to_have_attribute('href', 'tel:' + telefono)
        expect(llamada).to_be_visible()
        assert llamada.bounding_box()['height'] >= 44
        p.locator('#live-bubbles .bubble').first.wait_for()
        p.wait_for_function('() => document.querySelector("#live-messages").getBoundingClientRect().top <= 2')
        m = medidas(p)
        assert m['topButtons'] == ['live-back', 'live-contact-toggle', 'live-won', 'live-lost', 'live-recordar'], m
        assert m['start'] <= 2 and m['nav'] <= m['logTop'], m
        assert m['composer'] <= m['viewport'] + 1 and m['messages'] > height / 2, m
        assert m['scrollWidth'] == width and m['scale'] == 1 and m['font'] == '16px', m
        assert p.locator('#tb').is_hidden() and p.locator('#tabbar').is_hidden()
        assert p.locator('.live-phone-top h2').is_visible()
        assert p.locator('.live-phone-top #live-contact-toggle').is_visible()
        assert p.locator('.live-chat-header').is_hidden()
        assert p.locator('.live-phone-actions .won-long:visible').count() == 2
        for sel in ('#live-contact-toggle', '#live-won', '#live-lost'):
            button = p.locator(sel)
            assert button.is_visible() and button.bounding_box()['height'] >= 44, sel
        assert p.locator('#live-focus').is_hidden()
        if OUT:
            p.screenshot(path=Path(OUT) / f'chat-erp-{width}.png', animations='disabled')
        if width == 390:
            for sel, form in (('#live-won', '.vgw-form'), ('#live-lost', '.lost-form')):
                p.locator(sel).click()
                dialog = p.locator(form)
                dialog.wait_for()
                p.keyboard.press('Escape')
                dialog.wait_for(state='hidden')
            p.set_viewport_size({'width': 1200, 'height': 850})
            p.locator('.live-chat-header #live-won').wait_for()
            p.set_viewport_size({'width': width, 'height': height})
            p.locator('.live-phone-top #live-won').wait_for()
        p.locator('#live-contact-toggle').evaluate('el => el.click()')
        panel = p.locator('#live-contact-panel')
        expect(panel).to_have_css('animation-name', 'agora-ficha-in')
        p.locator('#live-profile-close').wait_for()
        expect(panel.get_by_role('link', name='Llamar al contacto')).to_have_attribute('href', 'tel:' + telefono)
        if width == 390:
            p.locator('#live-edit-contact').click()
            formulario = p.locator('#live-contact-form')
            assert formulario.locator('[name="name"]').count() == 0
            apellido = formulario.locator('[name="lastName"]')
            original = apellido.input_value()
            nombre = formulario.locator('[name="firstName"]').input_value()
            # La ficha ficticia conserva un correo con acento. Editar el apellido
            # no tiene que revalidar el correo que la persona dejó como estaba.
            assert formulario.locator('[name="email"]').evaluate('el => !el.validity.valid')
            apellido.fill('Prueba Bandeja')
            formulario.locator('#live-save-contact').click()
            expect(p.locator('#toast')).to_have_text('Ficha actualizada en la cuenta.')
            expect(p.locator('.live-phone-top h2')).to_have_text(nombre + ' Prueba Bandeja', use_inner_text=False)
            p.locator('#live-edit-contact').click()
            apellido.fill(original)
            formulario.locator('#live-save-contact').click()
            expect(formulario).to_have_count(0)
        if OUT and width == 390:
            p.screenshot(path=Path(OUT) / 'ficha-bandeja-movil.png', animations='disabled')
        p.locator('#live-profile-close').evaluate('el => el.click()')
        expect(p.locator('#live-contact-panel')).to_be_hidden()
        expect(p.locator('#live-contact-toggle')).to_have_attribute('aria-expanded', 'false')
        p.locator('#live-back').click()
        rows.first.wait_for()
        assert p.locator('#live-messages').is_hidden() and urlparse(p.url).path == '/bandeja'
        assert not errores, errores
        ctx.close()

    desktop = browser.new_context(viewport={'width': 1280, 'height': 800}, service_workers='block')
    entrar(desktop)
    p = desktop.new_page()
    p.goto(BASE + '/bandeja')
    rows = p.locator('#live-list .live-conversation')
    rows.first.wait_for()
    p.evaluate("document.getElementById('layer')?.replaceChildren()")
    rows.first.click()
    p.locator('#live-bubbles .bubble').first.wait_for()
    assert p.locator('.live-phone-top').is_hidden() and p.locator('#live-phone-pages').is_hidden()
    assert rows.first.is_visible() and p.locator('.live-chat-header').is_visible()
    assert p.locator('#live-messages').evaluate("(el) => getComputedStyle(el).position") != 'fixed'
    p.locator('#live-contact-toggle').click()
    expect(p.locator('#live-contact-panel')).to_have_css('animation-name', 'agora-ficha-in')
    p.locator('#live-profile-close').click()
    expect(p.locator('#live-contact-panel')).to_be_hidden()
    # La actividad muestra el error junto al formulario y permite reintentar.
    activity = {'canEdit': True, 'tasks': [], 'notes': [], 'appointments': []}
    rechazar_nota = True
    notas_enviadas = []
    p.route('**/api/workspace/activity?*', lambda route: route.fulfill(json=activity))

    def nota(route):
        if rechazar_nota:
            return route.fulfill(status=400, json={'error': 'action_rejected'})
        notas_enviadas.append(route.request.post_data_json['body'])
        activity['notes'] = [{'body': notas_enviadas[-1]}]
        return route.fulfill(json={'ok': True})

    p.route('**/api/workspace/activity/note?*', nota)
    p.reload()
    p.locator('#live-list .live-conversation').first.click()
    p.locator('#live-contact-toggle').click()
    p.get_by_text('+ Agregar observación', exact=True).click()
    p.locator('#live-note-body').fill('Observación de prueba')
    p.locator('#live-note-form button').click()
    expect(p.locator('#live-activity-status')).to_have_attribute('data-state', 'error')
    expect(p.locator('#live-note-body')).to_have_value('Observación de prueba')
    rechazar_nota = False
    p.locator('#live-note-form button').click()
    expect(p.locator('#live-activity-status')).to_have_text('Observación guardada.')
    expect(p.locator('.live-note')).to_have_text('Observación de prueba')
    assert notas_enviadas == ['Observación de prueba']
    p.locator('#live-profile-close').click()
    expect(p.locator('#live-contact-panel')).to_be_hidden()
    p.emulate_media(reduced_motion='reduce')
    p.locator('#live-contact-toggle').click()
    expect(p.locator('#live-contact-panel')).to_have_css('animation-name', 'none')
    if OUT:
        p.screenshot(path=Path(OUT) / 'ficha-bandeja-escritorio.png', animations='disabled')
    # Sin número válido o con «No contactar» no se ofrece el marcador.
    for patch in [{'dnd': True}, {'phone': '+58 412 000 0000;ext=3'}]:
        def perfil_inhabilitado(route):
            response = route.fetch()
            payload = response.json()
            payload['contact'].update(patch)
            route.fulfill(response=response, json=payload)

        p.route('**/api/workspace/contact?*', perfil_inhabilitado)
        p.reload()
        p.locator('#live-list .live-conversation').first.click()
        p.locator('#live-contact-toggle').click()
        p.locator('#live-profile-close').wait_for()
        expect(p.locator('#live-call')).to_be_hidden()
        expect(p.locator('#live-contact-panel').get_by_role('link', name='Llamar al contacto')).to_have_count(0)
        p.unroute('**/api/workspace/contact?*', perfil_inhabilitado)
    browser.close()

print('PASS Bandeja real: paginación móvil, chat a 360/390 px, ficha, acciones comerciales, retorno y escritorio.')
