#!/usr/bin/env python3
# © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt.
"""Nuevo convenio: un 520 temporal y uno persistente, con datos ficticios."""
import os
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

BASE = os.environ.get('TEST_BASE_URL', 'http://127.0.0.1:8090')
OUT = os.environ.get('SCREENSHOT_DIR')


def api(ctx, path, body=None, method=None):
    headers = {'X-CSRF-Token': ctx.get(BASE + '/api/session/csrf').json()['csrf']} if body is not None else {}
    r = ctx.fetch(BASE + '/api/' + path, method=method or ('POST' if body is not None else 'GET'), data=body, headers=headers)
    assert r.ok, (path, r.status, r.text()[:200])
    return r.json()


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH', '/opt/pw-browsers/chromium'), args=['--no-sandbox'])
    ctx = browser.new_context(viewport={'width': 1280, 'height': 800}, service_workers='block')
    login = api(ctx.request, 'login', {'correo': 'admin.asocim@agora.test', 'clave': 'Agora-Pruebas-2026!'})
    workspace = login['activeTenantId']
    owner = pw.request.new_context()
    api(owner, 'login', {'correo': 'duena@example.test', 'clave': 'Clave-Local-2026!'})
    prev = api(owner, f'agency/accounts/modulos?id={workspace}')
    api(owner, 'agency/accounts/modulos', {'id': workspace, 'apagados': [m for m in prev['apagados'] if m != 'convenios'],
        'plantilla': {'id': 'asocim', 'datos': {}}}, 'PUT')
    llamadas = []

    def fallo(route):
        llamadas.append(route.request.post_data_json['consulta'])
        if llamadas == ['Marcos'] or llamadas[-1] == 'Sin respuesta':
            route.fulfill(status=520, content_type='text/html', body='<h1>520</h1>')
        else:
            route.continue_()

    try:
        page = ctx.new_page()
        page.route('**/api/ghl/contactos/buscar', fallo)
        page.goto(BASE + '/contratos/nuevo')
        page.locator('#ag-entrada').wait_for(state='hidden')
        form = page.locator('[data-form="buscar-nuevo"]')
        campo = form.locator('[name="consulta"]')
        buscar = form.get_by_role('button', name='Buscar', exact=True)
        campo.fill('Marcos')
        buscar.click()
        expect(page.locator('[data-pick]').filter(has_text='Marcos')).to_be_visible(timeout=12000)
        assert llamadas == ['Marcos', 'Marcos'], llamadas
        campo.fill('Sin respuesta')
        buscar.click()
        expect(page.get_by_text('La búsqueda no respondió.', exact=False)).to_be_visible(timeout=12000)
        expect(campo).to_have_value('Sin respuesta')
        assert llamadas == ['Marcos', 'Marcos', 'Sin respuesta', 'Sin respuesta'], llamadas
        if OUT:
            page.screenshot(path=Path(OUT) / 'busqueda-convenio-520.png', animations='disabled')
        page.get_by_role('button', name='Escribir los datos a mano').click()
        nombre = page.locator('[data-form="nuevo"] [name="nombre"]')
        nombre.fill('Representante de prueba')
        expect(nombre).to_have_value('Representante de prueba')
    finally:
        api(owner, 'agency/accounts/modulos', {'id': workspace, 'apagados': prev['apagados'],
            'plantilla': prev['plantilla']}, 'PUT')
        browser.close()

print('PASS Nuevo convenio: recuperación automática de un 520, dos intentos máximos, consulta conservada e ingreso manual.')
