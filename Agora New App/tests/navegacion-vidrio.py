#!/usr/bin/env python3
# © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt.
"""Navegación flotante del ERP con la cuenta simulada. SCREENSHOT_DIR guarda las capturas."""
import os
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

BASE = os.environ.get('TEST_BASE_URL', 'http://127.0.0.1:8090')
OUT = os.environ.get('SCREENSHOT_DIR')


def entrar(context, correo, clave):
    csrf = context.request.get(BASE + '/api/session/csrf').json()['csrf']
    response = context.request.post(BASE + '/api/login', headers={'X-CSRF-Token': csrf},
                                    data={'correo': correo, 'clave': clave})
    assert response.ok, response.text()
    return context.storage_state()


def abrir(page, ruta):
    page.goto(BASE + ruta)
    page.locator('#ag-entrada').wait_for(state='hidden', timeout=25000)


def captura(page, nombre):
    if OUT:
        directory = Path(OUT)
        directory.mkdir(parents=True, exist_ok=True)
        page.screenshot(path=str(directory / nombre), animations='disabled')


def comprobar_barra(page, accesos, actual):
    barra = page.locator('#tabbar')
    expect(barra).to_be_visible()
    assert barra.locator('.tab-label').all_inner_texts() == accesos
    expect(barra.locator('[aria-current=page] .tab-label')).to_have_text(actual)
    assert barra.evaluate("(e) => getComputedStyle(e).backdropFilter.includes('blur(')")
    box = barra.bounding_box()
    width, height = page.evaluate('() => [innerWidth, innerHeight]')
    assert box['x'] >= 10 and width - box['x'] - box['width'] >= 10
    assert height - box['y'] - box['height'] >= 12
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    assert barra.evaluate("""e => [...e.children].every(tab => {
      const t = tab.getBoundingClientRect(), label = tab.querySelector('.tab-label').getBoundingClientRect();
      return t.height >= 44 && label.left >= t.left && label.right <= t.right;
    })""")
    assert barra.evaluate("""e => {
      const s = getComputedStyle(e, '::before'), cell = e.querySelector('[aria-current=page]');
      const left = parseFloat(s.left) + new DOMMatrix(s.transform).m41;
      return Number(s.opacity) > .99 && Math.abs(left - cell.offsetLeft) <= 1;
    }""")


def comprobar_menu(page, consulta="Ventas", captura_menu=None):
    menu = page.locator('#tabbar [data-open-modules]')
    panel = page.locator('#mi-panel')
    campo = panel.locator('#mi-q')
    menu.tap()
    expect(panel).to_be_focused()
    expect(campo).not_to_be_focused()
    expect(menu).to_have_attribute('aria-expanded', 'true')
    expect(page.locator('#tb')).to_be_hidden()
    expect(page.locator('#app')).to_be_hidden()
    expect(page.locator('#tabbar')).to_be_visible()
    assert panel.evaluate("""e => {
      const r = e.getBoundingClientRect(), footer = e.querySelector('.mi-ft').getBoundingClientRect();
      const dock = document.querySelector('#tabbar').getBoundingClientRect();
      return r.top === 0 && r.left === 0 && r.right === innerWidth &&
        Math.abs(dock.top - r.bottom - 6) <= 1 && footer.bottom <= r.bottom &&
        e.querySelector('.mi-body').scrollHeight > 0;
    }""")
    expect(panel.locator('.mi-pins')).to_be_visible()
    expect(panel.locator('.mi-ft')).to_be_visible()
    if captura_menu:
        captura(page, captura_menu)
    panel.locator('.mi-body').evaluate('e => e.scrollTop = e.scrollHeight')
    expect(panel.locator('.mi-cats')).to_be_in_viewport()
    panel.locator('.mi-body').evaluate('e => e.scrollTop = 0')
    campo.tap()
    expect(campo).to_be_focused()
    campo.fill(consulta)
    expect(panel.locator('.mi-it').first).to_be_visible()
    page.keyboard.press('Escape')
    expect(panel).to_be_hidden()
    expect(page.locator('#tb')).to_be_visible()
    expect(page.locator('#app')).to_be_visible()
    expect(menu).to_be_focused()
    menu.tap()
    expect(panel).to_be_visible()
    menu.tap()
    expect(panel).to_be_hidden()


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH', '/usr/bin/chromium'), args=['--no-sandbox'])
    ctx = browser.new_context()
    session = entrar(ctx, 'admin.asocim@agora.test', 'Agora-Pruebas-2026!')
    ctx.close()
    opciones = ['Conversaciones', 'Ventas', 'Inicio', 'Tú', 'Más']  # 2.48.0 · orden del usuario: Inicio en el centro

    for width, theme, route, active in ((390, 'light', '/centro', 'Inicio'),
                                        (390, 'dark', '/bandeja', 'Conversaciones'),
                                        (320, 'light', '/bandeja', 'Conversaciones')):
        context = browser.new_context(storage_state=session, viewport={'width': width, 'height': 760},
                                      color_scheme=theme, device_scale_factor=2, is_mobile=True,
                                      has_touch=True, service_workers='block', reduced_motion='reduce')
        context.add_init_script("sessionStorage.setItem('agora.push.preguntado','1');"
                                "sessionStorage.setItem('agora.bio.preguntado','1');"
                                "localStorage.setItem('agora.instalar.no','1');")
        page = context.new_page()
        pendientes = [
            {'id':66,'titulo':'Comunicado del equipo','texto':'Detalle interno del comunicado',
             'enlace':'/centro','fecha':'2026-12-14T20:00:00Z','leida':False},
            {'id':65,'titulo':'Hay una reunión próxima','texto':'Detalle de la reunión',
             'enlace':'/ventas','fecha':'2026-12-14T19:00:00Z','leida':False},
        ]
        page.route('**/api/notificaciones*', lambda r: r.fulfill(json={'items': pendientes, 'noLeidas': 2}))
        abrir(page, route)
        expect(page.locator('#tb .brand')).to_be_hidden()
        expect(page.locator('#tb-notif-left #b-notif')).to_be_visible()
        expect(page.locator('#tb .tb-notif-vistas button')).to_have_count(2)
        expect(page.locator('#tb .tb-notif-vistas')).to_be_visible()
        medidas = page.locator('#tb .tb-notif-vistas').evaluate('e => [e.scrollWidth, e.clientWidth]')
        assert medidas[0] > medidas[1], medidas
        assert page.locator('#tabbar .tab-inicio svg path').first.get_attribute('d') == 'M3 11l9-7 9 7'
        if route == '/bandeja':
            expect(page.locator('[data-live-id]').first).to_be_visible(timeout=15000)
            expect(page.locator('#tabbar .tab-n').first).to_be_visible()
        else:
            expect(page.locator('.home-portada')).to_be_visible()
        expect(page.locator('html')).to_have_attribute('data-theme', theme)
        comprobar_barra(page, opciones, active)
        if width == 390:
            captura(page, f'barra-liquida-{theme}.png')

        if width == 390 and theme == 'dark':
            page.locator('#tabbar [data-open-modules]').tap()
            captura(page, 'menu-mas-movil.png')
            page.locator('#mi-panel [data-mi-cerrar]').tap()
            page.locator('#b-notif').tap()
            expect(page.locator('.pop.ntf')).to_be_visible()
            expect(page.locator('.pop.ntf')).to_contain_text('Detalle interno del comunicado')
            page.locator('#b-notif').tap()
            ticker = page.locator('.tb-notif-vistas')
            expect(ticker).not_to_contain_text('Detalle interno')
            ticker.locator('button').nth(1).tap()
            expect(page).to_have_url(BASE + '/ventas')
            expect(ticker.locator('button')).to_have_count(1)
            page.locator('#tabbar [href="/bandeja"]').tap()
            page.locator('[data-live-id]').first.click()
            expect(page.locator('#live-bubbles .bubble').first).to_be_visible()
            expect(page.locator('#tabbar')).to_be_hidden()
            page.locator('#live-back').click()
            expect(page.locator('#tabbar')).to_be_visible()

        if theme == 'light':
            comprobar_menu(page)

        if width == 390 and theme == 'light':
            page.locator('#tabbar [data-nav-profile]').click()
            expect(page.locator('#tabbar [data-nav-profile]')).to_have_attribute('aria-current', 'page')
            assert page.locator('#tabbar').evaluate("e => parseFloat(getComputedStyle(e,'::before').transitionDuration) <= 0.001")
            page.emulate_media(reduced_motion='no-preference')
            assert page.locator('#tabbar').evaluate("e => getComputedStyle(e,'::before').transitionProperty").startswith('transform')
            page.locator('#tabbar a').filter(has_text='Inicio').click()
            expect(page.locator('#tabbar [aria-current=page] .tab-label')).to_have_text('Inicio')
            assert page.locator('#tabbar').evaluate("""async e => {
              getComputedStyle(e, '::before').transform;
              await Promise.all(e.getAnimations({subtree:true}).map(a => a.finished.catch(() => {})));
              // 2.48.0 · Inicio va en el centro (tercera pestaña): la lente queda sobre ella.
              const i = [...e.children].findIndex(t => t.getAttribute('aria-current') === 'page');
              const w = parseFloat(getComputedStyle(e, '::before').width);
              return i === 2 && Math.abs(new DOMMatrix(getComputedStyle(e, '::before').transform).m41 - i * w) < 1;
            }""")
        context.close()
        print(f'PASS {width}px · {theme} · {active}')

    transparencia = browser.new_context(storage_state=session, viewport={'width': 390, 'height': 760},
                                       is_mobile=True, service_workers='block', reduced_motion='reduce')
    page = transparencia.new_page()
    transparencia.new_cdp_session(page).send('Emulation.setEmulatedMedia', {
        'features': [{'name': 'prefers-reduced-transparency', 'value': 'reduce'}]
    })
    abrir(page, '/centro')
    if page.evaluate("matchMedia('(prefers-reduced-transparency: reduce)').matches"):
        assert page.locator('#tabbar').evaluate("e => getComputedStyle(e).backdropFilter") == 'none'
        print('PASS transparencia reducida')
    transparencia.close()

    agency = browser.new_context(viewport={'width': 390, 'height': 760}, color_scheme='light',
                                 device_scale_factor=2, is_mobile=True, has_touch=True, service_workers='block',
                                 reduced_motion='reduce')
    entrar(agency, 'duena@example.test', 'Clave-Local-2026!')
    agency.add_init_script("localStorage.setItem('agora_admin_tour_seen', 'true')")
    page = agency.new_page()
    abrir(page, '/agencia')
    comprobar_barra(page, ['Subcuentas', 'Actividad', 'Menú', 'Tú'], 'Subcuentas')
    comprobar_menu(page, 'Subcuentas', captura_menu='menu-agencia-movil.png')
    captura(page, 'barra-liquida-agencia.png')
    agency.close()
    print('PASS Agencia móvil')

    desktop = browser.new_context(storage_state=session, viewport={'width': 1366, 'height': 850}, service_workers='block')
    page = desktop.new_page()
    abrir(page, '/centro')
    expect(page.locator('#tb .brand')).to_be_visible()
    expect(page.locator('#tb-notif-right #b-notif')).to_be_visible()
    page.locator('#b-start').click()
    expect(page.locator('#mi-q')).to_be_focused()
    expect(page.locator('#tb')).to_be_visible()
    expect(page.locator('#tabbar')).to_be_hidden()
    desktop.close()
    browser.close()
    print('PASS escritorio conserva su cabecera')
