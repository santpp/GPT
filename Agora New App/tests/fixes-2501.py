#!/usr/bin/env python3
# © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt.
"""2.50.1 · Bandeja con la vista del colega (escritorio y teléfono). Cuenta simulada, ASOCIM conectada."""
import os

from playwright.sync_api import expect, sync_playwright

BASE = os.environ.get('TEST_BASE_URL', 'http://127.0.0.1:8090')


def entrar(ctx):
    csrf = ctx.request.get(BASE + '/api/session/csrf').json()['csrf']
    r = ctx.request.post(BASE + '/api/login', headers={'X-CSRF-Token': csrf},
                         data={'correo': 'admin.asocim@agora.test', 'clave': 'Agora-Pruebas-2026!'})
    assert r.ok, r.status


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH', '/opt/pw-browsers/chromium'), args=['--no-sandbox'])
    for ancho, alto in [(1280, 800), (390, 844)]:
        movil = ancho < 600
        ctx = browser.new_context(viewport={'width': ancho, 'height': alto}, service_workers='block',
                                  is_mobile=movil, has_touch=movil)
        entrar(ctx)
        p = ctx.new_page()
        errores = []
        p.on('pageerror', lambda e: errores.append(str(e)))
        p.goto(BASE + '/bandeja')
        p.locator('#ag-entrada').wait_for(state='hidden', timeout=25000)
        filas = p.locator('#live-list .live-conversation')
        filas.first.wait_for(timeout=20000)

        # Filtros del colega: abre en «Sin respuesta», suma «Con recordatorio», orden y «Mostrar de» al pie.
        expect(p.locator('[data-live-filter="waiting"]')).to_have_attribute('aria-pressed', 'true')
        p.locator('#live-filtrar').click()
        expect(p.locator('[data-live-filter="rec"]')).to_have_text('Solo con recordatorio')
        orden = p.locator('#live-orden')
        assert orden.locator('option').evaluate_all('o => o.map(x => x.value)') == ['recientes', 'antiguas', 'noleidas']
        assert p.locator('#live-limit').count() == 0  # 2.50.9 · la lista carga sola

        p.get_by_role('button', name='Todas', exact=True).click()
        expect(p.locator('[data-live-filter="all"]')).to_have_attribute('aria-pressed', 'true')
        total = filas.count()

        # Orden: «Más antiguas» invierte la lista.
        primero = filas.first.get_attribute('data-live-id')
        p.locator('#live-filtrar').click()
        orden.select_option('antiguas')
        if total > 1:
            expect(filas.first).not_to_have_attribute('data-live-id', primero)
        if not orden.is_visible():
            p.locator('#live-filtrar').click()
        orden.select_option('recientes')
        expect(filas.first).to_have_attribute('data-live-id', primero)

        if movil:
            # El teléfono muestra la lista entera, sin páginas de ocho.
            assert p.get_by_role('button', name='Siguiente').count() == 0 or not p.get_by_role('button', name='Siguiente').is_visible()
            assert p.evaluate('document.documentElement.scrollWidth') <= ancho
        else:
            # Escritorio sin chat abierto: cuántas esperan y acceso a la más antigua.
            vacio = p.locator('#live-messages [data-vacio]')
            expect(vacio).to_contain_text('sin responder')
            boton = p.locator('#live-abrir-antigua')
            if boton.count():
                boton.click()
                expect(p.locator('.live-chat-header')).to_be_visible(timeout=15000)

        filas.first.click()
        cabecera = p.locator('.live-chat-header')
        expect(cabecera).to_be_visible(timeout=15000)
        p.locator('#live-mas').click()
        for nombre in ['Venta ganada', 'Venta perdida', 'Recordatorio']:
            expect(p.locator('#live-mas-menu').get_by_role('menuitem', name=nombre)).to_be_visible()
        p.keyboard.press('Escape')
        expect(cabecera.locator('#live-contact-toggle')).to_be_visible()
        # Al pie: solo el redactor, con «Enviar» en texto y el canal elegido escrito.
        assert p.locator('#live-tags-shortcut, #live-notes-shortcut').count() == 0
        expect(p.locator('#live-send')).to_have_accessible_name('Enviar mensaje')
        assert p.locator('.live-chat-more').count() == 0
        if movil:
            p.wait_for_function("() => { const h = document.querySelector('.live-chat-header'); return h && !document.getAnimations().some(a => a.playState === 'running' && a.effect?.target?.nodeType === 1 && (a.effect.target.contains(h) || h.contains(a.effect.target))); }", timeout=5000)  # se mide con la entrada del chat ya terminada
            # 2.50.6: una sola línea como la del colega; botones de 34 px a la vista con zona de toque de 44 px.
            assert cabecera.bounding_box()['height'] <= 80
            assert cabecera.locator('h2').bounding_box()['width'] > 80
            for b in cabecera.locator('button:visible, a:visible').all():
                assert b.evaluate("e => e.offsetHeight - 2 * (parseFloat(getComputedStyle(e, '::after').top) || 0)") >= 44, b.get_attribute('id')
        assert p.locator('#live-focus').count() == 0
        assert not errores, errores
        ctx.close()
    browser.close()

print('Bandeja del colega: filtros, orden, «Mostrar de», cabecera, pie y medidas en teléfono y escritorio.')
