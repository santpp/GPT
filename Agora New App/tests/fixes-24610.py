#!/usr/bin/env python3
# © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt.
"""Tarjetas del Inicio móvil con cifras de la cuenta local simulada, en tema claro y oscuro."""
import os
import re
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

BASE = os.environ.get('TEST_BASE_URL', 'http://127.0.0.1:8090')
OUT = os.environ.get('SCREENSHOT_DIR')


def abrir(page, ruta):
    page.goto(BASE + ruta)
    page.locator('#app[data-erp-view]').wait_for(state='attached')
    page.locator('#ag-entrada').wait_for(state='hidden')
    page.evaluate('document.fonts.ready')


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH', '/usr/bin/chromium'), args=['--no-sandbox'])
    for ancho, alto, tema in [(390, 844, 'light'), (320, 700, 'dark')]:
        ctx = browser.new_context(viewport={'width': ancho, 'height': alto}, has_touch=True, is_mobile=True,
                                  color_scheme=tema, service_workers='block', device_scale_factor=2)
        csrf = ctx.request.get(BASE + '/api/session/csrf').json()['csrf']
        sesion = ctx.request.post(BASE + '/api/login', headers={'X-CSRF-Token': csrf},
                                 data={'correo': 'admin.asocim@agora.test', 'clave': 'Agora-Pruebas-2026!'})
        assert sesion.ok
        p = ctx.new_page()
        for ruta in ('/contratos', '/bandeja', '/contactos', '/oportunidades'):
            p.goto(BASE + ruta)
            if ruta == '/bandeja':
                p.locator('#live-list .live-conversation').first.wait_for()
            p.locator('#app[data-erp-view]').wait_for(state='attached')
        abrir(p, '/centro')
        cifras = p.locator('.inicio-resumen-g')
        valores = cifras.locator('.inicio-resumen-v')
        expect(valores).to_have_count(3)
        expect(valores.first).to_have_text(re.compile(r'\d'))
        central = cifras.locator('[data-erp-mobile-primary]')
        expect(central).to_have_attribute('data-ir', 'espera')
        caja = cifras.bounding_box()
        hero = central.bounding_box()
        assert abs(hero['width'] - caja['width']) <= 1, (hero, caja)
        assert central.evaluate('el => getComputedStyle(el).display === "grid" && parseFloat(getComputedStyle(el).borderRadius) >= 14')
        assert central.locator('.inicio-resumen-l').evaluate('el => getComputedStyle(el).color === "rgb(255, 255, 255)"')
        assert central.locator('.inicio-resumen-v').evaluate('el => parseFloat(getComputedStyle(el).fontSize) >= 32')
        for normal in cifras.locator('.inicio-resumen-c:not([data-erp-mobile-primary])').all():
            otra = normal.bounding_box()
            assert otra['y'] > hero['y'] + hero['height'] and otra['width'] < hero['width'], (hero, otra)
        assert p.evaluate('document.documentElement.scrollWidth <= innerWidth && visualViewport.scale === 1')
        modulos = p.locator('.mod-tile-link:visible').count()
        assert modulos > 0
        expect(p.locator('.mod-tile-end:visible')).to_have_count(modulos)
        if OUT:
            p.screenshot(path=Path(OUT) / f'inicio-{tema}-{ancho}.png', animations='disabled')
        if tema == 'light':
            p.get_by_role('button', name='Editar Dashboard', exact=True).click()
            expect(p.get_by_role('dialog')).to_be_visible()
            p.keyboard.press('Escape')
            p.get_by_role('link', name='Entrar a Ventas', exact=True).click()
            p.wait_for_url('**/modulos/ventas')
            expect(p.locator('.operation-card').first).to_be_visible()
            if OUT:
                p.screenshot(path=Path(OUT) / 'modulo-ventas.png', animations='disabled')
            p.get_by_role('link', name='Volver a Inicio', exact=True).click()
            p.wait_for_url('**/centro')
        ctx.close()
    browser.close()
print('PASS Inicio móvil: cifras reales, tarjeta principal, navegación y edición a 390 px en claro y 320 px en oscuro.')
