#!/usr/bin/env python3
# © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt.
"""Navegación por subcuentas y acceso a las herramientas en una sesión local de Agencia."""
import os
import re
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

BASE = os.environ.get('TEST_BASE_URL', 'http://127.0.0.1:8090')
OUT = os.environ.get('SCREENSHOT_DIR')


def entrar(context):
    csrf = context.request.get(BASE + '/api/session/csrf').json()['csrf']
    response = context.request.post(BASE + '/api/login', headers={'X-CSRF-Token': csrf},
                                    data={'correo': 'duena@example.test', 'clave': 'Clave-Local-2026!'})
    assert response.ok, response.text()
    context.add_init_script("localStorage.setItem('agora_admin_tour_seen', 'true')")


def sin_desborde(page):
    assert page.evaluate('document.documentElement.scrollWidth <= window.innerWidth')


def captura(page, nombre):
    if OUT:
        carpeta = Path(OUT)
        carpeta.mkdir(parents=True, exist_ok=True)
        page.screenshot(path=str(carpeta / nombre), animations='disabled')


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH', '/opt/pw-browsers/chromium'), args=['--no-sandbox'])
    mobile = browser.new_context(viewport={'width': 390, 'height': 850}, has_touch=True, is_mobile=True,
                                 reduced_motion='reduce', service_workers='block')
    entrar(mobile)
    page = mobile.new_page()
    page.goto(BASE + '/agencia')
    page.locator('#ag-entrada').wait_for(state='hidden', timeout=20000)
    grid = page.locator('#agency-cards-grid')
    cards = grid.locator('.agency-card:visible')
    expect(cards.first).to_be_visible(timeout=20000)
    total = cards.count()
    assert total >= 2, total
    accounts = mobile.request.get(BASE + '/api/agency/accounts').json()['items']
    for account in accounts:
        card = grid.locator(f'[data-id="{account["id"]}"]')
        facts = card.locator('.agency-mobile-facts')
        expect(card.locator('.agency-tipo')).to_be_hidden()
        expect(card.locator('.agency-mobile-users')).to_be_visible()
        expect(facts.locator('dt')).to_have_text(['Plan', 'Pago recurrente', 'Fecha de corte'])
        plan = (account['cobros'] or {}).get('plan', {})
        saved = plan.get('monto')
        if saved is None:
            expect(facts.locator('dd').nth(0)).to_have_text('Sin monto registrado')
        else:
            amount = page.evaluate("""value => new Intl.NumberFormat('es-VE', {
                minimumFractionDigits: 2, maximumFractionDigits: 2
            }).format(value)""", saved)
            expect(facts.locator('dd').nth(0)).to_contain_text(amount)
    sin_desborde(page)
    captura(page, 'subcuentas.png')
    page.set_viewport_size({'width': 320, 'height': 820})
    sin_desborde(page)
    page.set_viewport_size({'width': 390, 'height': 850})
    expect(page.locator('#tabbar').get_by_role('link', name='Subcuentas')).to_be_visible()
    expect(page.locator('#tabbar').get_by_role('link', name='Actividad')).to_be_visible()
    advanced = page.get_by_role('button', name='Filtros avanzados')
    advanced.click()
    drawer = page.locator('[data-adv-drawer]')
    expect(drawer).to_have_attribute('aria-hidden', 'false')
    expect(drawer.get_by_role('button', name='Cerrar filtros')).to_be_focused()
    page.keyboard.press('Escape')
    expect(drawer).to_have_attribute('aria-hidden', 'true')
    expect(advanced).to_be_focused()

    counter = page.locator('[data-agency-position]')
    expect(counter).to_have_text(f'1 de {total}')
    page.get_by_role('button', name='Subcuenta siguiente').click()
    expect(counter).to_have_text(f'2 de {total}')
    page.get_by_role('button', name='Subcuenta anterior').click()
    expect(counter).to_have_text(f'1 de {total}')
    # Un gesto táctil desplaza la tarjeta, además de las flechas.
    session = mobile.new_cdp_session(page)
    bounds = grid.bounding_box()
    x, y = bounds['x'] + 235, bounds['y'] + 80
    session.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': x, 'y': y}]})
    for dx in (35, 75, 120, 170, 205):
        session.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': [{'x': x - dx, 'y': y}]})
    session.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
    expect(counter).to_have_text(f'2 de {total}')

    page.get_by_role('button', name='Ver lista').click()
    expect(grid).to_have_class('agency-grid has-multiple is-list')
    expect(counter).to_be_hidden()
    assert cards.nth(1).bounding_box()['y'] > cards.first.bounding_box()['y']
    page.get_by_role('button', name='Ver tarjetas').click()
    expect(counter).to_have_text(f'1 de {total}')
    expect(grid).to_have_css('animation-name', 'none')
    page.emulate_media(reduced_motion='no-preference')
    grid.evaluate("""node => {
        let starts = 0;
        node.addEventListener('animationstart', event => {
            if (event.target === node && event.animationName === 'launch-in') {
                node.dataset.testAnimationStarts = String(++starts);
            }
        });
    }""")
    for index, label in enumerate(('Ver lista', 'Ver tarjetas'), start=1):
        page.get_by_role('button', name=label).click()
        expect(grid).to_have_attribute('data-test-animation-starts', str(index))
        expect(grid).to_have_css('animation-name', 'none')
    page.emulate_media(reduced_motion='reduce')
    expect(counter).to_have_text(f'1 de {total}')
    search = page.locator('#agency-search-input')
    search_toggle = page.get_by_role('button', name=re.compile('^Buscar subcuentas'))
    expect(search).to_be_hidden()
    search_toggle.click()
    expect(search_toggle).to_have_attribute('aria-expanded', 'true')
    expect(search).to_be_focused()
    captura(page, 'buscador.png')
    name = cards.first.locator('h2').inner_text()
    search.fill('texto sin coincidencias 999')
    expect(page.locator('#agency-filter-empty')).to_be_visible()
    expect(cards).to_have_count(0)
    search.fill(name)
    expect(cards).to_have_count(1)
    assert grid.evaluate('(e) => e.scrollWidth === e.clientWidth')
    search.press('Escape')
    expect(search_toggle).to_have_attribute('aria-expanded', 'false')
    expect(search_toggle).to_have_accessible_name('Buscar subcuentas (búsqueda activa)')
    expect(search_toggle).to_be_focused()
    expect(search).to_be_hidden()
    expect(cards).to_have_count(1)
    search_toggle.click()
    expect(search).to_have_value(name)
    search.fill('')
    search_toggle.click()
    expect(search).to_be_hidden()
    expect(counter).to_have_text(f'1 de {total}')

    acceso = page.get_by_role('link', name='Funciones de Agencia', exact=True)
    acceso.scroll_into_view_if_needed()
    token = page.locator('[data-agency-conn]')
    correo = page.locator('[data-correo-editar]')
    expect(token).to_have_count(0)
    assert acceso.bounding_box()['y'] >= grid.bounding_box()['y'] + grid.bounding_box()['height']
    captura(page, 'acceso-funciones.png')
    acceso.click()
    expect(page).to_have_url(BASE + '/agencia/funciones')
    expect(page.get_by_role('heading', name='Funciones de Agencia')).to_be_visible()
    expect(cards).to_have_count(0)
    expect(token).to_be_visible(timeout=10000)
    expect(correo).to_be_visible(timeout=10000)
    funciones = page.locator('.agency-functions-page')
    expect(funciones.locator('.agency-conn')).to_have_count(3)
    expect(funciones.locator('a[href^="/agencia/"]:not([href="/agencia/consumos"])')).to_have_count(0)
    menu = page.locator('#tabbar [data-open-modules]')
    menu.click()
    buscar = page.locator('#mi-q')
    buscar.fill('Gestión de usuarios')
    expect(page.locator('#mi-panel [data-mi-ir="/agencia/usuarios"]')).to_be_visible()
    page.keyboard.press('Escape')
    for button in (token, correo):
        assert button.bounding_box()['height'] >= 44
    page.set_viewport_size({'width': 320, 'height': 820})
    sin_desborde(page)
    page.set_viewport_size({'width': 390, 'height': 850})
    sin_desborde(page)
    captura(page, 'funciones.png')
    token.click()
    expect(page.get_by_label('Token de agencia')).to_be_visible()
    page.get_by_role('button', name='Cancelar', exact=True).click()
    correo.click()
    expect(page.get_by_label('Subcuenta que envía')).to_be_visible()
    page.get_by_role('button', name='Cancelar', exact=True).click()

    page.get_by_role('link', name='Volver a Agencia').click()
    expect(page).to_have_url(BASE + '/agencia')
    page.locator('#tabbar [data-nav-profile]').click()
    page.get_by_role('link', name='Funciones de Agencia').click()
    expect(page).to_have_url(BASE + '/agencia/funciones')
    expect(token).to_be_visible()
    page.get_by_role('link', name='Volver a Agencia').click()

    cards.first.get_by_role('button', name='Administrar').click()
    expect(page).to_have_url(re.compile(r'/agencia/subcuenta/\d+$'))
    profile = page.locator('.agency-account-page')
    expect(profile.get_by_role('link', name='Volver', exact=True)).to_be_visible()
    billing = profile.get_by_role('button', name='Cobros y fecha de corte', exact=True)
    data = profile.get_by_role('button', name='Datos de la empresa', exact=True)
    expect(billing).to_have_attribute('aria-expanded', 'true')
    expect(data).to_have_attribute('aria-expanded', 'false')
    expect(profile.get_by_role('button', name='Editar datos')).to_be_hidden()
    sin_desborde(page)
    captura(page, 'administrar.png')
    data.click()
    expect(profile.get_by_role('button', name='Editar datos')).to_be_visible()
    data.click()
    expect(profile.get_by_role('button', name='Editar datos')).to_be_hidden()

    desktop = browser.new_context(viewport={'width': 1366, 'height': 900}, service_workers='block')
    entrar(desktop)
    wide = desktop.new_page()
    wide.goto(page.url)
    expect(wide.get_by_role('button', name='Editar datos')).to_be_visible(timeout=20000)
    expect(wide.locator('.agency-section-toggle').first).to_be_hidden()
    wide.goto(BASE + '/agencia')
    expect(wide.locator('#agency-cards-grid .agency-card').first).to_be_visible(timeout=20000)
    expect(wide.locator('.agency-card .agency-tipo').first).to_be_visible()
    expect(wide.locator('.agency-card .agency-mobile-facts').first).to_be_hidden()
    expect(wide.get_by_role('link', name='Funciones de Agencia', exact=True)).to_be_visible()
    expect(wide.locator('[data-agency-conn]')).to_have_count(0)
    expect(wide.locator('#agency-search-input')).to_be_visible()
    expect(wide.locator('[data-agency-search]')).to_be_hidden()
    wide.goto(BASE + '/agencia?funciones=1')
    expect(wide).to_have_url(BASE + '/agencia/funciones')
    wide.locator('#ag-entrada').wait_for(state='hidden', timeout=25000)
    expect(wide.get_by_role('heading', name='Funciones de Agencia')).to_be_visible()
    expect(wide.locator('[data-agency-conn]')).to_be_visible()
    expect(wide.locator('.agency-functions-page .agency-conn')).to_have_count(3)
    expect(wide.get_by_role('heading', name='Herramientas', exact=True)).to_have_count(0)
    captura(wide, 'funciones-escritorio.png')

    wide.goto(BASE + '/agencia/control')
    expect(wide.locator('[data-agency-conn]')).to_be_visible(timeout=20000)
    expect(wide.locator('[data-correo-editar]')).to_be_visible()

    cliente = browser.new_context(service_workers='block')
    csrf = cliente.request.get(BASE + '/api/session/csrf').json()['csrf']
    response = cliente.request.post(BASE + '/api/login', headers={'X-CSRF-Token': csrf},
                                    data={'correo': 'admin.asocim@agora.test', 'clave': 'Agora-Pruebas-2026!'})
    assert response.ok, response.text()
    restringida = cliente.new_page()
    restringida.goto(BASE + '/agencia/funciones')
    expect(restringida.get_by_text('Acceso restringido', exact=True)).to_be_visible()
    expect(restringida.locator('[data-agency-conn]')).to_have_count(0)
    assert restringida.evaluate('window.AgoraHost.menuDatos().contexto') == 'subcuenta'

print('Agencia móvil y escritorio: carrusel táctil, lista, filtros, formularios y ficha verificados.')
