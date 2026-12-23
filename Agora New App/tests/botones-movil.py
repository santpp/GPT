#!/usr/bin/env python3
# © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt.
"""Dimensiones y acciones de botones en las rutas normales del ERP con una cuenta ficticia."""
import json
import os
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

BASE = os.environ.get('TEST_BASE_URL', 'http://127.0.0.1:8090')
OUT = os.environ.get('SCREENSHOT_DIR')


def entrar(ctx, correo, clave):
    csrf = ctx.get(BASE + '/api/session/csrf').json()['csrf']
    r = ctx.post(BASE + '/api/login', headers={'X-CSRF-Token': csrf}, data={'correo': correo, 'clave': clave})
    assert r.ok, r.text()
    return csrf, ctx.get(BASE + '/api/me').json()


def comprobar(controles, alto):
    expect(controles.first).to_be_visible(timeout=20000)
    for control in controles.all():
        ancho, altura = control.evaluate('(e) => [e.offsetWidth, e.offsetHeight]')
        assert altura >= alto and ancho >= 48, (control.inner_text(), ancho, altura)


def abrir(page, ruta):
    page.goto(BASE + ruta)
    page.locator('#ag-entrada').wait_for(state='hidden', timeout=25000)


def captura(page, nombre, ancho):
    if OUT and ancho == 390:
        carpeta = Path(OUT)
        carpeta.mkdir(parents=True, exist_ok=True)
        page.screenshot(path=str(carpeta / nombre), animations='disabled')


with sync_playwright() as pw:
    navegador = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH', '/opt/pw-browsers/chromium'), args=['--no-sandbox'])
    owner = pw.request.new_context()
    csrf, _ = entrar(owner, 'duena@example.test', 'Clave-Local-2026!')
    ctx = navegador.new_context(viewport={'width': 390, 'height': 850}, service_workers='block', has_touch=True, is_mobile=True)
    _, me = entrar(ctx.request, 'admin.asocim@agora.test', 'Agora-Pruebas-2026!')
    ws = int(me['activeTenantId'])
    ruta_modulos = BASE + '/api/agency/accounts/modulos'
    previa = owner.get(ruta_modulos, params={'id': ws}).json()

    def configurar(plantilla, apagados):
        r = owner.put(ruta_modulos, headers={'X-CSRF-Token': csrf, 'X-Workspace-ID': str(ws)},
                      data={'id': ws, 'plantilla': plantilla, 'apagados': apagados})
        assert r.ok, r.text()

    configurar({'id': 'asocim', 'datos': {}}, [m for m in previa['apagados'] if m != 'convenios'])
    try:
        history_key = f'agora_historial:{me["user"]["id"]}:{ws}'
        recents = [{'p': p} for p in ['/bandeja', '/ayuda', '/inicio', '/comercial']]
        ctx.add_init_script(f'localStorage.setItem({json.dumps(history_key)}, {json.dumps(json.dumps(recents))})')
        page = ctx.new_page()

        def mock_won(route):
            row = {'id': 'v1', 'name': 'Venta · Andrea Salas', 'contactName': 'Andrea Salas',
                   'assignedTo': 'a1', 'assignedName': 'Andrea Soto', 'wonAt': '2026-12-08T16:00:00Z',
                   'value': 0, 'missing': True}
            route.fulfill(json={'items': [row], 'totals': {'count': 1, 'sum': 0, 'missing': 1},
                                'partial': False, 'canEdit': True, 'canSeeAll': True,
                                'bySeller': [{'id': 'a1', 'name': 'Andrea Soto', 'count': 1, 'missing': 1}]})

        page.route('**/api/workspace/won?*', mock_won)
        for ancho in [390, 320, 1280]:
            page.set_viewport_size({'width': ancho, 'height': 850})
            abrir(page, '/centro')
            recientes = page.locator('.operations-home .launch-recent .launch-chip')
            expect(recientes).to_have_count(4)
            bandeja = recientes.get_by_text('Bandeja de conversaciones', exact=True)
            expect(bandeja).to_be_visible()
            assert bandeja.evaluate('(e) => e.scrollWidth <= e.clientWidth')
            if ancho == 1280:
                assert recientes.first.bounding_box()['height'] < 64
                continue
            resumen = page.locator('.tb-inicio .inicio-resumen-g')
            expect(resumen).to_have_css('background-color', 'rgb(255, 255, 255)')
            # 2.49.0 · bordes.css: la caja no lleva borde; sus líneas de arriba y abajo son franjas ::before/::after de 4 px
            assert resumen.evaluate("g => ['::before', '::after'].every(p => getComputedStyle(g, p).display !== 'none' && getComputedStyle(g, p).height === '4px')")
            expect(resumen).not_to_have_attribute('data-erp-mobile-three', '')
            filas = resumen.locator('.inicio-resumen-c:visible')
            expect(filas.first.locator('.inicio-resumen-v')).not_to_have_text('', timeout=20000)
            assert filas.evaluate_all('filas => filas.length > 1 && filas.every(f => f.offsetWidth >= f.parentElement.clientWidth - 2 && getComputedStyle(f).backgroundImage === "none" && getComputedStyle(f.querySelector(".inicio-resumen-v")).textAlign === "center")')
            comprobar(filas.locator('[data-cel-ed]'), 48)
            captura(page, 'resumen.png', ancho)
            comprobar(recientes, 64)
            assert page.evaluate('document.documentElement.scrollWidth === innerWidth'), ancho
            recientes.first.scroll_into_view_if_needed()
            captura(page, 'acceso-reciente.png', ancho)

            recientes.first.click()
            page.wait_for_url('**/bandeja')
            comprobar(page.locator('#live-search, [data-live-filter]:visible'), 36)
            page.locator('#live-filtrar').click()  # 2.50.6: compactos, como los del colega
            expect(page.locator('#live-channel-select')).to_be_visible(timeout=20000)
            comprobar(page.locator('#live-channel-select'), 36)
            page.get_by_role('button', name='No leídas').click()
            expect(page.get_by_role('button', name='No leídas')).to_have_attribute('aria-pressed', 'true')
            filtros = page.locator('[data-live-filter]:visible')
            activo = filtros.locator('xpath=self::*[@aria-pressed="true"]')
            page.wait_for_timeout(400)  # termina la transición del color
            # 2.50.1 · vista del colega: el filtro activo va relleno, los demás en blanco.
            assert activo.evaluate('(b) => getComputedStyle(b).backgroundColor !== getComputedStyle(b.parentElement.querySelector("[aria-pressed=false]")).backgroundColor')
            expect(page.locator('#live-list [data-live-id]').first).to_be_visible(timeout=20000)
            captura(page, 'bandeja.png', ancho)

            abrir(page, '/oportunidades')
            comprobar(page.locator('.opp-tabs button'), 48)
            page.get_by_role('tab', name='Ganadas').click()
            comprobar(page.locator('#won-month, #won-seller, #wv-v1'), 48)
            comprobar(page.get_by_role('button', name='Guardar', exact=True), 52)
            assert page.evaluate('document.documentElement.scrollWidth === innerWidth'), ancho
            captura(page, 'oportunidades.png', ancho)

            abrir(page, '/contratos/nuevo')
            comprobar(page.locator('[data-nv-mano], [data-form="buscar-nuevo"] input'), 48)
            comprobar(page.get_by_role('button', name='Buscar', exact=True), 52)
            assert page.evaluate('document.documentElement.scrollWidth === innerWidth'), ancho
            captura(page, 'nuevo-convenio.png', ancho)
            page.locator('[data-nv-mano]').click()
            expect(page.locator('[data-cambiar]')).to_be_visible()
            comprobar(page.locator('[data-cambiar]'), 48)
    finally:
        configurar(previa['plantilla'], previa['apagados'])
        navegador.close()

print('PASS Acceso reciente, Bandeja, Ganadas y Nuevo convenio a 320/390 px. Acceso reciente de escritorio conserva su tamaño.')
