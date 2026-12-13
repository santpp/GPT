#!/usr/bin/env python3
# © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt.
"""Ganadas en la ruta normal del ERP. La cuenta y las ventas de este escenario son ficticias."""
import os
from pathlib import Path
from urllib.parse import parse_qs, urlparse

from playwright.sync_api import expect, sync_playwright

BASE = os.environ.get('TEST_BASE_URL', 'http://127.0.0.1:8090')
OUT = os.environ.get('SCREENSHOT_DIR')


def entrar(context, user):
    csrf = context.request.get(BASE + '/api/session/csrf').json()['csrf']
    response = context.request.post(BASE + '/api/login', headers={'X-CSRF-Token': csrf},
                                    data={'correo': user + '.asocim@agora.test', 'clave': 'Agora-Pruebas-2026!'})
    assert response.ok, response.status


def sale(i, value=25):
    contact = 'Andrea Salas' if i == 1 else 'Cliente de prueba ' + str(i)
    return {'id': f'v{i}', 'name': 'Venta · ' + contact, 'contactName': contact,
            'assignedTo': 'a1', 'assignedName': 'Andrea Soto', 'wonAt': '2026-12-08T16:00:00Z',
            'value': value, 'missing': not value}


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH', '/opt/pw-browsers/chromium'), args=['--no-sandbox'])
    for width, user in [(320, 'ejecutivo1'), (390, 'ejecutivo1'), (1280, 'admin')]:
        mobile = width < 600
        context = browser.new_context(viewport={'width': width, 'height': 850}, service_workers='block',
                                      is_mobile=mobile, has_touch=mobile)
        entrar(context, user)
        page = context.new_page()
        month_loaded = []
        rendered = [sale(1)] if mobile else [sale(1, 0), *[sale(i) for i in range(2, 11)]]

        def mock_won(route):
            query = parse_qs(urlparse(route.request.url).query)
            month_loaded.append(query['period'][0])
            rows = rendered if query['period'][0] == month_loaded[0] else []
            route.fulfill(json={'items': rows, 'totals': {'count': len(rows), 'sum': sum(r['value'] for r in rows),
                                'missing': sum(r['missing'] for r in rows)}, 'partial': False, 'canEdit': not mobile,
                                'canSeeAll': not mobile, 'bySeller': [] if mobile else
                                [{'id': 'a1', 'name': 'Andrea Soto', 'count': len(rows), 'missing': sum(r['missing'] for r in rows)}]})

        page.route('**/api/workspace/won?*', mock_won)
        page.goto(BASE + '/oportunidades')
        page.locator('#ag-entrada').wait_for(state='hidden')
        page.get_by_role('tab', name='Ganadas').click()
        expect(page.locator('.won-stat-total dd')).to_have_text('US$ 25,00' if mobile else 'US$ 225,00')
        expect(page.locator('.won-stats')).to_have_css('display', 'grid')
        expect(page.locator('[data-won-id="v1"] h3')).to_have_text('Venta · Andrea Salas')
        expect(page.locator('[data-won-id="v1"] .won-sale-contact')).to_have_count(0)
        expect(page.locator('#won-seller-box')).to_be_hidden() if mobile else expect(page.locator('#won-seller-box')).to_be_visible()
        assert page.evaluate('document.documentElement.scrollWidth === innerWidth'), width
        if OUT and width != 320:
            page.screenshot(path=Path(OUT) / ('ganadas-movil.png' if mobile else 'ganadas-escritorio.png'), animations='disabled')
        if not mobile:
            expect(page.locator('.won-sale')).to_have_count(8)
            page.get_by_role('button', name='Siguiente').click()
            expect(page.locator('.won-sale')).to_have_count(2)
            page.get_by_role('button', name='Anterior').click()

            def save(route):
                assert route.request.post_data_json['monetaryValue'] == 32.5
                rendered[0] = sale(1, 32.5)
                route.fulfill(json={'ok': True})

            page.route('**/api/workspace/opportunity/edit?*', save)
            page.locator('#wv-v1').fill('32.50')
            page.locator('[data-won-form="v1"] button').click()
            expect(page.locator('#toast')).to_have_text('Monto guardado.')
            expect(page.locator('[data-won-id="v1"] .won-sale-amount')).to_have_text('US$ 32,50')
            page.locator('#won-seller').select_option('a1')
            expect(page.locator('[data-won-id="v1"] .won-sale-amount')).to_have_text('US$ 32,50')
        page.locator('#won-month').select_option(index=1)
        expect(page.locator('.won-state')).to_have_text('No hay ventas ganadas para estos filtros.')
        page.get_by_role('tab', name='Embudos').click()
        expect(page.locator('.won-dashboard')).to_have_count(0)
        context.close()
    browser.close()

print('PASS Ganadas: móvil a 320/390 px, escritorio, filtros, paginación, guardado y regreso a Embudos.')
