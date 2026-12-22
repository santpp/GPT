#!/usr/bin/env python3
# © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt.
"""Cada consulta pasa por la cuenta ficticia. La interfaz mantiene la carga ante un 429."""
import re
import os
from pathlib import Path
from urllib.parse import parse_qs, urlparse
from playwright.sync_api import expect, sync_playwright

BASE = os.environ.get('TEST_BASE_URL', 'http://127.0.0.1:8090')
LOG = Path(os.environ.get('TEST_GHL_LOG', Path(__file__).resolve().parent.parent / 'fake-ghl.log'))
OUT = os.environ.get('SCREENSHOT_DIR')


def entrar(ctx, user, clave='Agora-Pruebas-2026!'):
    csrf = ctx.get(BASE + '/api/session/csrf').json()['csrf']
    r = ctx.post(BASE + '/api/login', data={'correo': user, 'clave': clave}, headers={'X-CSRF-Token': csrf})
    assert r.ok, r.status
    return {'X-CSRF-Token': csrf, 'X-Workspace-ID': str(r.json()['activeTenantId'])}


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH', '/opt/pw-browsers/chromium'), args=['--no-sandbox'])
    ctx = browser.new_context(viewport={'width': 390, 'height': 850}, is_mobile=True, has_touch=True, service_workers='block')
    headers = entrar(ctx.request, 'ejecutivo1.asocim@agora.test')
    owner = pw.request.new_context()
    cabecera = entrar(owner, 'duena@example.test', 'Clave-Local-2026!')
    ws = int(headers['X-Workspace-ID'])
    prev = owner.get(BASE + f'/api/agency/accounts/modulos?id={ws}').json()
    mods = BASE + '/api/agency/accounts/modulos'
    def configurar(plantilla, apagados):
        r = owner.put(mods, headers=cabecera, data={'id': ws, 'plantilla': plantilla, 'apagados': apagados})
        assert r.ok, r.text()
    configurar({'id': 'asocim', 'datos': {}}, [m for m in prev['apagados'] if m != 'convenios'])
    try:
        # Dos búsquedas idénticas deben llegar dos veces al proveedor en las tres rutas.
        rutas = [('ghl/contactos/buscar', 'POST', 'Lucía', 'contactos'),
                 ('workspace/contacts', 'GET', 'Lucía', 'items'),
                 ('workspace/inbox', 'GET', 'Lucía', 'items')]
        for ruta, method, termino, clave in rutas:
            antes = LOG.read_text().splitlines() if LOG.exists() else []
            for _ in range(2):
                kwargs = {'data': {'consulta': termino}} if method == 'POST' else {'params': {'query': termino}}
                r = ctx.request.fetch(BASE + '/api/' + ruta, method=method, headers=headers, **kwargs)
                assert r.ok and r.json()[clave], (ruta, r.status, r.text()[:320])
            nuevas = LOG.read_text().splitlines()[len(antes):]
            if ruta == 'workspace/inbox':
                assert sum('/conversations/search?' in a and 'query=Luc%C3%ADa' in a for a in nuevas) == 2, nuevas
            else:
                assert sum(a.startswith('POST /contacts/search ') and 'query' in a and 'Luc' in a for a in nuevas) == 2, nuevas

        casos = [
            ('/contratos/nuevo', '**/api/ghl/contactos/buscar', '[data-form="buscar-nuevo"] input', '.nv-busca', '[data-pick]'),
            ('/contactos', '**/api/workspace/contacts?*', '#contact-search', '#contact-results .sk-wrap', '[data-contact]'),
            ('/bandeja', '**/api/workspace/inbox?*', '#live-search', '#live-list .sk-wrap', '[data-live-id]'),
        ]
        for ruta, pattern, input_sel, loading, results in casos:
            page = ctx.new_page()
            page.goto(BASE + ruta)
            campo = page.locator(input_sel)
            expect(campo).to_be_visible()
            page.locator('#ag-entrada').wait_for(state='hidden')
            if ruta != '/contratos/nuevo':
                expect(page.locator(results).first).to_be_visible()
            intentos = []
            def pausa(route):
                termino = ((route.request.post_data_json or {}).get('consulta') if route.request.method == 'POST'
                           else parse_qs(urlparse(route.request.url).query).get('query', [''])[0])
                if termino != 'Lucía':
                    return route.continue_()
                intentos.append(termino)
                if len(intentos) <= 2:
                    return route.fulfill(status=429, headers={'Retry-After': '2', 'X-Agora-Espera': '1'},
                                         json={'error': 'Esperando turno para buscar en la cuenta.', 'retryAfter': 2})
                route.continue_()
            page.route(pattern, pausa)
            campo.fill('Lucía')
            if ruta == '/contratos/nuevo':
                page.get_by_role('button', name='Buscar', exact=True).click()
            # 2.50.5 · La espera no se anuncia: la pantalla solo sigue cargando.
            expect(page.locator(loading)).to_be_visible()
            assert page.locator(results).count() == 0
            assert page.get_by_text(re.compile('Esperando turno|respetar la cuota|pidió esperar|en espera', re.I)).count() == 0
            if OUT:
                page.screenshot(path=Path(OUT) / (ruta.strip('/').replace('/', '-') + '-en-espera.png'), animations='disabled')
            expect(page.locator(loading)).to_have_count(0, timeout=10000)
            expect(page.locator(results).filter(has_text='Lucía')).to_be_visible()
            assert len(intentos) == 3, intentos
            if ruta == '/bandeja':
                page.locator(results).filter(has_text='Lucía').click()
                expect(page.locator('#live-bubbles .bubble').first).to_be_visible()
            page.close()
    finally:
        configurar(prev['plantilla'], prev['apagados'])
        browser.close()
print('PASS búsqueda en vivo: cada consulta llega a la cuenta, conserva la carga durante la cuota y permite abrir el chat.')
