#!/usr/bin/env python3
# © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt.
"""Venta ganada desde la ficha de Contactos, con las reglas de embudo de la cuenta simulada."""
import os
from pathlib import Path
from uuid import uuid4

from playwright.sync_api import expect, sync_playwright

BASE = os.environ.get('TEST_BASE_URL', 'http://127.0.0.1:8090')
FAKE = os.environ.get('TEST_GHL_URL', 'http://127.0.0.1:8099')
OUT = os.environ.get('SCREENSHOT_DIR')

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH', '/opt/pw-browsers/chromium'), args=['--no-sandbox'])
    ctx = browser.new_context(viewport={'width': 390, 'height': 844}, has_touch=True, is_mobile=True,
                              service_workers='block', device_scale_factor=2)
    token = ctx.request.get(BASE + '/api/session/csrf').json()['csrf']
    login = ctx.request.post(BASE + '/api/login', headers={'X-CSRF-Token': token},
                             data={'correo': 'admin.asocim@agora.test', 'clave': 'Agora-Pruebas-2026!'})
    assert login.ok, login.status
    ws = login.json()['activeTenantId']
    p = ctx.new_page()
    p.set_default_timeout(12000)
    control = pw.request.new_context(extra_http_headers={'Authorization': 'Bearer pit-pruebas-locales'})

    def regla(valor):
        respuesta = control.get(FAKE + '/__regla-oportunidades', params={'regla': valor})
        assert respuesta.ok, respuesta.status

    def api(ruta, datos=None):
        headers = {'X-Workspace-ID': str(ws)}
        if datos is not None:
            headers['X-CSRF-Token'] = ctx.request.get(BASE + '/api/session/csrf').json()['csrf']
        return ctx.request.fetch(BASE + '/api/' + ruta, method='POST' if datos is not None else 'GET',
                                 data=datos, headers=headers)

    nueva = f'workspace/opportunity/new?connectionId={ws}&contactId=k0'
    lectura = f'workspace/opportunities?connectionId={ws}&contactId=k0'
    uid = None
    try:
        antes = api(lectura)
        assert antes.ok, antes.text()
        iniciales = {o['id']: o['status'] for o in antes.json()['items']}
        assert iniciales.get('o0') == 'open', iniciales
        regla('duplicados')
        p.goto(BASE + '/contactos')
        p.locator('#ag-entrada').wait_for(state='hidden', timeout=25000)
        p.get_by_role('searchbox', name='Buscar contactos').fill('Lucía Fernández')
        p.locator('[data-contact="k0"]').click()
        p.locator('#record-win').click()
        form = p.locator('.vgw-form')
        nueva_venta = form.locator('[name="op"][value="new"]')
        nueva_venta.check()
        continuar = form.get_by_role('button', name='Continuar con la venta')
        with p.expect_response(lambda r: '/api/workspace/opportunity/new?' in r.url) as respuesta:
            continuar.click()
        denegada = respuesta.value
        assert denegada.status == 422 and denegada.json()['code'] == 'opportunity_duplicate', denegada.text()
        assert 'existingId' not in denegada.json()
        error = form.get_by_role('alert')
        expect(error).to_contain_text('El contacto ya tiene una oportunidad en este embudo.')
        usar = form.get_by_role('button', name='Usar oportunidad existente')
        expect(usar).to_be_visible()
        if OUT:
            p.screenshot(path=Path(OUT) / 'venta-ganada-oportunidad-existente.png', animations='disabled')
        repetida = api(nueva, denegada.request.post_data_json)
        assert repetida.status == 422 and repetida.json()['code'] == 'opportunity_duplicate', repetida.text()
        leida = api(lectura)
        assert leida.ok, leida.text()
        assert {o['id']: o['status'] for o in leida.json()['items']} == iniciales
        usar.click()
        expect(form.locator('[name="op"]:checked')).to_have_value('o0')
        expect(usar).to_be_hidden()

        regla('responsable')
        rechazo = api(nueva, {'name': 'Prueba de permisos', 'pipelineId': 'p1', 'status': 'won',
                              'assignedTo': 'u-admin', 'requestId': uuid4().hex})
        assert rechazo.status == 422 and rechazo.json()['code'] == 'opportunity_owner_forbidden', rechazo.text()
        assert 'responsable no tiene acceso a este embudo' in rechazo.json()['error']
        assert api(lectura).ok

        regla('')
        nueva_venta.check()
        form.locator('[name="nombre"]').fill('Venta nueva de prueba')
        with p.expect_response(lambda r: '/api/workspace/ventas/contexto?' in r.url) as contexto:
            with p.expect_response(lambda r: '/api/workspace/opportunity/new?' in r.url) as creada:
                continuar.click()
            assert creada.value.ok, creada.value.text()
            uid = creada.value.json()['id']
        expect(p.locator('.vg-form')).to_be_visible()
        expect(p.locator('.vg-form [data-vg-riel]')).to_contain_text('Venta nueva de prueba')
        assert contexto.value.ok, contexto.value.text()
        datos = contexto.value.json()
        assert datos['oportunidad']['id'] == uid and datos['oportunidad']['status'] == 'won'
        assert datos['contacto']['id'] == 'k0' and not datos['venta']
        ganada = control.get(FAKE + f'/opportunities/{uid}').json()['opportunity']
        assert ganada['status'] == 'won' and ganada['assignedTo'] == 'u-paola'
        if OUT:
            p.screenshot(path=Path(OUT) / 'venta-ganada-responsable.png', animations='disabled')
    finally:
        regla('')
        if uid:
            api(f'workspace/opportunity/status?connectionId={ws}&opportunityId={uid}',
                {'status': 'abandoned', 'requestId': uuid4().hex})
        browser.close()

print('PASS Venta ganada: duplicado, recuperación desde la ficha, acceso al embudo y apertura del paso 2 para una venta nueva.')
