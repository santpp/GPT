#!/usr/bin/env python3
# © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt.
"""Buscador de Contratos con la cuenta ficticia en AGORA_TEST_CONTRACT_SEARCH=1."""
import os
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

BASE = os.environ.get('TEST_BASE_URL', 'http://127.0.0.1:8090')
OUT = os.environ.get('SCREENSHOT_DIR')


def api(ctx, path, body=None, method=None, workspace=None, status=200):
    headers = {'X-CSRF-Token': ctx.get(BASE + '/api/session/csrf').json()['csrf']} if body is not None else {}
    if workspace:
        headers['X-Workspace-ID'] = str(workspace)
    response = ctx.fetch(BASE + '/api/' + path, method=method or ('POST' if body is not None else 'GET'),
                         data=body, headers=headers)
    assert response.status == status, (path, response.status, response.text()[:280])
    return response.json()


def login(ctx, usuario, clave='Agora-Pruebas-2026!'):
    return api(ctx, 'login', {'correo': usuario + '@agora.test' if '@' not in usuario else usuario,
                              'clave': clave})['activeTenantId']


def buscar(page, consulta):
    form = page.locator('[data-form="buscar-nuevo"]')
    form.locator('[name="consulta"]').fill(consulta)
    form.get_by_role('button', name='Buscar', exact=True).click()


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH', '/usr/bin/chromium'), args=['--no-sandbox'])
    owner = pw.request.new_context()
    login(owner, 'duena@example.test', 'Clave-Local-2026!')
    admin = browser.new_context(viewport={'width': 1280, 'height': 820}, service_workers='block')
    ws = login(admin.request, 'admin.asocim')
    ejecutivo = browser.new_context(viewport={'width': 390, 'height': 844}, has_touch=True, is_mobile=True, service_workers='block')
    login(ejecutivo.request, 'ejecutivo1.asocim')
    otro = pw.request.new_context()
    otra_ws = login(otro, 'ejecutivo1.streamingnet')
    prev = api(owner, f'agency/accounts/modulos?id={ws}')
    api(owner, 'agency/accounts/modulos', {'id': ws, 'apagados': [m for m in prev['apagados'] if m != 'convenios'],
        'plantilla': {'id': 'asocim', 'datos': {}}}, 'PUT')

    def resultados(ctx, consulta):
        return api(ctx, 'ghl/contactos/buscar', {'consulta': consulta}, workspace=ws)['contactos']

    try:
        display = admin.new_page()
        display.goto(BASE + '/contratos/nuevo')
        buscar(display, '  Eduard   Alberto  ')
        picks = display.locator('[data-pick]')
        expect(picks).to_have_count(2)
        expect(picks.first).to_contain_text('Eduard Alberto')
        assert 'Jiménez' not in picks.first.inner_text()
        expect(picks.nth(1)).to_contain_text('Eduard Alberto Jiménez')
        buscar(display, 'No Existe Este Contacto')
        expect(display.get_by_text('No hay contactos con esa búsqueda')).to_be_visible()
        expect(picks).to_have_count(0)

        movil = ejecutivo.new_page()
        movil.goto(BASE + '/contratos/nuevo')
        buscar(movil, 'eduard alberto')
        visible = movil.locator('[data-pick]')
        expect(visible).to_have_count(1)
        expect(visible).to_contain_text('Eduard Alberto Jiménez')
        if OUT:
            movil.screenshot(path=Path(OUT) / 'contratos-busqueda-movil.png', animations='disabled')
        visible.click()
        expect(movil.locator('[data-form="nuevo"] [name="nombre"]')).to_have_value('Eduard Alberto Jiménez')

        for q in ['JIMENEZ', 'eduard@ejemplo.test', '+58 (412) 555-1234']:
            assert [r['id'] for r in resultados(admin.request, q)] == ['contrato-titular'], q
        orden = resultados(admin.request, 'Lina Maria')
        assert len(orden) == 25 and orden[0]['id'] == 'contrato-orden', orden[:2]
        api(ejecutivo.request, 'ghl/contactos/buscar', {'consulta': 'Eduard Alberto'}, workspace=otra_ws, status=403)
        buscar(display, 'Consulta fallida')
        expect(display.locator('.note-gold')).to_contain_text('No se pudo consultar la lista de contactos')
        expect(display.get_by_text('No hay contactos con esa búsqueda')).to_have_count(0)
        expect(display.get_by_role('button', name='Escribir los datos a mano')).to_be_visible()
    finally:
        api(owner, 'agency/accounts/modulos', {'id': ws, 'apagados': prev['apagados'], 'plantilla': prev['plantilla']}, 'PUT')
        browser.close()

print('PASS Contratos: coincidencias, búsqueda adicional, filtros, orden, permisos y aviso de fallo.')
