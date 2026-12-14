#!/usr/bin/env python3
# © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt.
"""Navegación móvil y escritorio, filtro por asesor y ficha desde el mensaje."""
import os
import re
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

BASE = os.environ.get('TEST_BASE_URL', 'http://127.0.0.1:8090')
OUT = os.environ.get('SCREENSHOT_DIR')


def entrar(context, user, password='Agora-Pruebas-2026!'):
    csrf = context.request.get(BASE + '/api/session/csrf').json()['csrf']
    result = context.request.post(BASE + '/api/login', headers={'X-CSRF-Token': csrf},
                                  data={'correo': user, 'clave': password})
    assert result.ok, result.text()
    return context.request.get(BASE + '/api/me').json()['activeTenantId']


def abrir(page, path):
    page.goto(BASE + path)
    page.locator('#ag-entrada').wait_for(state='hidden', timeout=25000)


def captura(page, name):
    if OUT:
        expect(page.locator('#toast.on')).to_have_count(0)
        Path(OUT).mkdir(parents=True, exist_ok=True)
        page.screenshot(path=str(Path(OUT) / name), animations='disabled')


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH', '/opt/pw-browsers/chromium'), args=['--no-sandbox'])
    mobile = browser.new_context(viewport={'width': 390, 'height': 850}, is_mobile=True, has_touch=True, service_workers='block', reduced_motion='reduce')
    ws = entrar(mobile, 'admin.asocim@agora.test')
    endpoint = BASE + f'/api/workspace/inbox?connectionId={ws}'
    for role, status in [('supervisor', 403), ('ejecutivo1', 403)]:
        context = browser.new_context()
        assert entrar(context, f'{role}.asocim@agora.test') == ws
        denied = context.request.get(endpoint + '&advisor=u-admin', headers={'X-Workspace-ID': str(ws)})
        assert denied.status == status, denied.text()
        context.close()
    owner = browser.new_context()
    entrar(owner, 'duena@example.test', 'Clave-Local-2026!')
    allowed = owner.request.get(endpoint + '&advisor=u-admin', headers={'X-Workspace-ID': str(ws)})
    assert allowed.ok and allowed.json()['canFilterAdvisor'] is True, allowed.text()
    owner.close()

    page = mobile.new_page()
    abrir(page, '/bandeja')
    tabbar = page.locator('#tabbar')
    expect(tabbar.get_by_role('link')).to_have_count(4)
    for index, name in enumerate(['Conversaciones', 'Ventas', 'Inicio', 'Tú']):  # 2.48.0 · Inicio en el centro
        expect(tabbar.get_by_role('link').nth(index)).to_have_accessible_name(re.compile('^' + name))
    expect(page.locator('#tb .brand')).to_be_hidden()
    expect(page.locator('#tb-notif-left #b-notif')).to_be_visible()
    expect(page.locator('#b-ayuda')).to_have_count(0)
    expect(page.locator('#b-acct')).to_be_hidden()
    advisor = page.get_by_role('combobox', name='Filtrar por asesor')
    expect(advisor).to_be_visible(timeout=20000)
    with page.expect_response(lambda response: '/workspace/inbox?' in response.url and 'advisor=u-paola' in response.url) as received:
        advisor.select_option('u-paola')
    result = received.value.json()
    assert result['items'] and all(row['assignedTo'] == 'u-paola' for row in result['items']), result
    expect(page.locator('[data-live-id="c1"]')).to_have_count(0)
    page.get_by_role('button', name='Atenea y ayuda').click()
    expect(page.get_by_role('button', name='Preguntarle a Atenea')).to_be_visible()
    expect(page.get_by_role('button', name='Ver el manual')).to_be_visible()
    captura(page, 'atenea-y-ayuda.png')
    page.get_by_role('button', name='Tutorial de navegación').click()
    tutorial = page.get_by_role('dialog', name='Tutorial')
    expect(tutorial.get_by_role('heading', name='Atenea y ayuda')).to_be_visible()
    tutorial.get_by_role('button', name='Siguiente').click()
    expect(tutorial.get_by_role('heading', name='Navegación en móvil')).to_be_visible()
    tutorial.get_by_role('button', name='Siguiente').click()
    expect(tutorial.get_by_role('heading', name='Tu perfil está en Tú')).to_be_visible()
    tutorial.locator('.tour-sig').click()
    expect(tutorial).to_be_hidden()

    page.locator('[data-live-id="c0"]').click()
    incoming = page.get_by_role('button', name='Abrir ficha de Lucía Fernández').first
    expect(incoming).to_be_visible(timeout=25000)
    page.wait_for_function("""
        () => {
            const row = document.querySelector('.live-message-row.is-outbound');
            const bubble = row?.querySelector('.bubble');
            const author = row?.querySelector('.msg-who');
            return bubble && author && author.getBoundingClientRect().left > bubble.getBoundingClientRect().left;
        }
    """)
    send = page.get_by_role('button', name='Enviar mensaje', exact=True)
    expect(send.locator('svg')).to_be_visible()
    captura(page, 'burbujas-movil.png')
    incoming.click()
    expect(page.locator('#live-contact-toggle')).to_have_attribute('aria-expanded', 'true')
    page.locator('#live-profile-close').click()
    page.get_by_role('button', name='Volver a conversaciones').click()
    tabbar.get_by_role('link', name='Ventas', exact=True).click()
    expect(page).to_have_url(BASE + '/ventas')
    expect(page.get_by_role('heading', name=re.compile('^Ventas( registradas)?$'), level=1)).to_be_visible(timeout=25000)
    more = tabbar.get_by_role('button', name='Más', exact=True)
    more.click()
    expect(more).to_have_attribute('aria-expanded', 'true')
    menu = page.get_by_role('dialog', name='Menú Inicio')
    search_menu = menu.get_by_role('searchbox', name='Buscar en el menú')
    search_menu.fill('Oportunidades')
    expect(menu.locator('[data-mi-ir="/oportunidades"]')).to_be_visible()
    captura(page, 'mas-modulos.png')
    page.keyboard.press('Escape')
    expect(menu).to_be_hidden()
    expect(more).to_be_focused()
    captura(page, 'barra-ventas.png')
    tabbar.get_by_role('link', name='Tú').click()
    expect(page.get_by_role('heading', name='Tú', exact=True)).to_be_visible()
    expect(page.get_by_role('link', name='Contactos', exact=True)).to_be_visible()
    expect(page.get_by_role('button', name='Editar datos personales')).to_be_visible()
    captura(page, 'tu-movil.png')
    expect(page.locator('.cu-pop')).to_have_count(0)
    expect(page.locator('.pf-you .cu-t')).to_have_text(['Cuenta', 'Preferencias', 'Accesos', 'Soporte', 'Estado del espacio'])
    expect(page.locator('#personal-details')).to_be_hidden()
    page.get_by_role('button', name='Editar datos personales').click()
    expect(page.locator('#personal-details')).to_be_visible()
    page.get_by_role('button', name='Editar datos personales').click()
    expect(page.locator('#personal-details')).to_be_hidden()
    page.locator('[data-cu-tema]').click()  # 2.47.0 · el menú «Tú» despliega el tema desde su fila
    expect(page.get_by_role('radiogroup', name='Tema')).to_be_visible()
    page.locator('[data-tema="dark"]').click()
    expect(page.locator('html')).to_have_attribute('data-theme', 'dark')
    page.locator('[data-cu-tema]').click()
    page.locator('.pf-you .cu').evaluate('e => e.scrollIntoView({block:"start"})')
    captura(page, 'tu-preferencias.png')

    desktop = browser.new_context(viewport={'width': 1366, 'height': 900}, service_workers='block', reduced_motion='reduce')
    entrar(desktop, 'ejecutivo1.asocim@agora.test')
    page = desktop.new_page()
    abrir(page, '/bandeja')
    expect(page.locator('[data-live-id="c0"]')).to_be_visible(timeout=25000)
    expect(page.get_by_role('combobox', name='Filtrar por asesor')).to_be_hidden()
    expect(page.locator('#b-acct')).to_have_text('Tú')
    page.locator('#b-acct').click()
    expect(page).to_have_url(BASE + '/perfil')
    expect(page.locator('.pf-you .cu')).to_be_visible()
    expect(page.locator('.cu-pop')).to_have_count(0)
    captura(page, 'tu-escritorio.png')
    abrir(page, '/bandeja')
    page.locator('[data-live-id="c0"]').click()
    expect(page.get_by_role('button', name='Abrir ficha de Lucía Fernández').first).to_be_visible(timeout=25000)
    captura(page, 'burbujas-escritorio.png')
    browser.close()

print('Navegación móvil, visor de mensajes, acciones de Atenea y permisos del filtro comprobados.')
