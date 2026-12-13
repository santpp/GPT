#!/usr/bin/env python3
# © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt.
"""El alta manual usa Ventas. El globo mantiene el total y la llamada aparece con la ficha en carga."""
from datetime import datetime, timezone
import os
import time
from pathlib import Path
import re

from playwright.sync_api import expect, sync_playwright

BASE = os.environ.get('TEST_BASE_URL', 'http://127.0.0.1:8090')
OUT = os.environ.get('SCREENSHOT_DIR')


def login(context, email, password='Agora-Pruebas-2026!'):
    csrf = context.request.get(BASE + '/api/session/csrf').json()['csrf']
    result = context.request.post(BASE + '/api/login', headers={'X-CSRF-Token': csrf},
                                  data={'correo': email, 'clave': password})
    assert result.ok, result.text()
    return context.request.get(BASE + '/api/me').json()


def open_page(page, path):
    page.goto(BASE + path)
    page.locator('#ag-entrada').wait_for(state='hidden', timeout=25000)


def capture(page, name):
    if OUT:
        Path(OUT).mkdir(parents=True, exist_ok=True)
        page.screenshot(path=str(Path(OUT) / name), animations='disabled')


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH', '/opt/pw-browsers/chromium'), args=['--no-sandbox'])
    owner = browser.new_context()
    master = login(owner, 'duena@example.test', 'Clave-Local-2026!')
    phone = browser.new_context(viewport={'width': 390, 'height': 850}, is_mobile=True, has_touch=True, service_workers='block')
    executive = login(phone, 'ejecutivo1.asocim@agora.test')
    ws = executive['activeTenantId']
    headers = {'X-Workspace-ID': str(ws), 'X-CSRF-Token': executive['csrf']}
    modulos = BASE + '/api/agency/accounts/modulos'
    original = owner.request.get(modulos + f'?id={ws}').json()
    owner_headers = {'X-CSRF-Token': master['csrf']}

    def set_modules(disabled):
        result = owner.request.put(modulos, headers=owner_headers, data={'id': ws, 'apagados': disabled})
        assert result.ok, result.text()

    try:
        set_modules(list((set(original['apagados']) | {'migracion'}) - {'ventas'}))
        page = phone.new_page()
        page.emulate_media(color_scheme='dark')
        page.add_init_script("localStorage.setItem('agora_periodo', JSON.stringify('2023-12'));")
        requests = []
        page.on('request', lambda request: requests.append(request.url))
        current = datetime.now(timezone.utc).strftime('%Y-%m')
        with page.expect_response(lambda r: f'/api/workspace/ventas?mes={current}' in r.url) as loaded:
            open_page(page, '/ventas')
        assert loaded.value.ok, loaded.value.text()
        period = page.locator('main nav[aria-label="Periodo"]')
        expect(period.locator(f'[data-mes="{current}"][aria-current="true"]')).to_contain_text(current[:4])
        assert not any('/api/workspace/ventas?mes=2023-12' in url for url in requests)
        year = period.get_by_role('combobox', name='Año de ventas')
        expect(year).to_have_value(current[:4])
        target = f'{int(current[:4]) + 1}{current[4:]}'
        with page.expect_response(lambda r: f'/api/workspace/ventas?mes={target}' in r.url) as changed:
            year.select_option(target[:4])
        assert changed.value.ok, changed.value.text()
        expect(period.locator(f'[data-mes="{target}"][aria-current="true"]')).to_be_visible()
        with page.expect_response(lambda r: f'/api/workspace/ventas?mes={current}' in r.url):
            period.get_by_role('button', name='Mes en curso').click()
        expect(year).to_have_value(current[:4])
        page.set_viewport_size({'width': 320, 'height': 850})
        assert period.evaluate('(nav) => nav.getBoundingClientRect().right <= innerWidth')
        page.set_viewport_size({'width': 390, 'height': 850})
        page.get_by_role('button', name='Agregar manual').first.click(timeout=25000)
        form = page.locator('.te-form')
        expect(form).to_be_visible(timeout=20000)
        form.locator('[name="fecha"]').fill(datetime.now(timezone.utc).date().isoformat())
        NOMBRE = f'Prueba manual {int(time.time())}'  # único por corrida: la prueba se puede repetir
        form.locator('[name="cliente"]').fill(NOMBRE)
        form.locator('[name="monto"]').fill('60')
        with page.expect_response(lambda r: '/api/workspace/migracion/importar' in r.url) as manual:
            form.get_by_role('button', name=re.compile('Guardar|Agregar')).click()
        assert manual.value.ok and manual.value.json()['creados'] == 1, manual.value.text()
        expect(page.get_by_role('table').get_by_text(NOMBRE, exact=True)).to_be_visible(timeout=20000)
        expect(page.locator('#toast')).not_to_contain_text('Este módulo no está activo')
        expect(page.locator('#toast.on')).to_have_count(0)
        capture(page, 'ventas-activas.png')
        rejected = phone.request.post(BASE + '/api/workspace/migracion/importar', headers=headers,
                                      data={'modulo': 'ventas', 'modo': 'crear', 'manual': True, 'filas':[{}, {}]})
        assert rejected.status == 403, rejected.text()

        set_modules(list(set(original['apagados']) | {'migracion', 'ventas'}))
        denied = phone.request.get(BASE + '/api/workspace/campos?modulo=ventas', headers=headers)
        assert denied.status == 403, denied.text()
        rejected = phone.request.post(BASE + '/api/workspace/migracion/importar', headers=headers,
                                      data={'modulo': 'ventas', 'modo': 'crear', 'manual': True, 'filas':[{}]})
        assert rejected.status == 403, rejected.text()
    finally:
        set_modules(original['apagados'])

    page = phone.new_page()
    page.emulate_media(color_scheme='light')
    with page.expect_response(lambda r: '/api/workspace/inbox?' in r.url) as inbox:
        open_page(page, '/bandeja')
    total = inbox.value.json()['unreadBadge']
    assert total >= 2
    badge = page.locator('#tabbar a[href$="/bandeja"] .tab-n')
    expect(badge).to_have_text(str(total))
    search = page.get_by_role('searchbox', name='Buscar conversaciones en la cuenta')
    with page.expect_response(lambda r: '/api/workspace/inbox?' in r.url and 'query=' in r.url) as search_response:
        search.fill('Lucía Fernández')
    assert search_response.value.json()['unreadBadge'] == total
    expect(badge).to_have_text(str(total))
    capture(page, 'contador-conversaciones.png')
    # Hold the profile briefly to verify the phone control exists before any contact details arrive.
    pending_profile = []
    page.route(re.compile(r'/api/workspace/contact\?'), lambda route: pending_profile.append(route))
    with page.expect_response(lambda r: '/api/workspace/read?' in r.url) as marked:
        page.locator('[data-live-id="c0"]').click(timeout=25000)
    assert marked.value.ok and marked.value.json()['unreadBadge'] < total
    call = page.locator('#live-call')
    expect(call).to_be_visible()
    expect(call).to_have_attribute('data-call-notice', 'La ficha del contacto se está cargando.')
    assert page.locator('.live-chat-header').evaluate('(node) => getComputedStyle(node).animationName') == 'launch-in'
    assert pending_profile
    pending_profile.pop().continue_()
    expect(call).to_have_attribute('href', 'tel:+584140000000', timeout=20000)
    page.unroute(re.compile(r'/api/workspace/contact\?'))
    page.locator('.live-chat-more summary').click()
    assert page.locator('.live-chat-more-actions').evaluate('(node) => getComputedStyle(node).animationName') == 'mdmIn'
    capture(page, 'menu-conversacion.png')
    page.locator('.live-chat-more summary').click()
    page.get_by_role('button', name='Volver a conversaciones').click()
    expect(badge).to_have_text(str(marked.value.json()['unreadBadge']))
    page.get_by_role('button', name='Atenea y ayuda').click()
    assert page.locator('#athena-options').evaluate('(node) => getComputedStyle(node).animationName') == 'mdmIn'
    browser.close()

print('Ventas con Migración apagada, permisos, globo global y llamada en móvil verificados.')
