#!/usr/bin/env python3
# © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt.
"""Venta ganada desde la ficha de Contactos, con las reglas de embudo de la cuenta simulada."""
import os
import time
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
        for _ in range(6):  # la cuenta pide esperar entre acciones; la pantalla repite sola
            r = ctx.request.fetch(BASE + '/api/' + ruta, method='POST' if datos is not None else 'GET', data=datos, headers=headers)
            if r.status != 429:
                break
            time.sleep(3)
        return r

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
        # 2.50.20: entra directo con la oportunidad abierta y no crea otra.
        form = p.locator('.vg-form')
        expect(form.locator('.vf-oport')).to_contain_text(next(o['name'] for o in antes.json()['items'] if o['id'] == 'o0'))
        expect(p.locator('.vgw-form')).to_have_count(0)
        cuerpo = {'name': 'Repetida', 'pipelineId': 'p1', 'status': 'open', 'requestId': uuid4().hex}
        denegada = api(nueva, cuerpo)
        assert denegada.status == 422 and denegada.json()['code'] == 'opportunity_duplicate', denegada.text()
        assert 'existingId' not in denegada.json()
        repetida = api(nueva, cuerpo)
        assert repetida.status == 422 and repetida.json()['code'] == 'opportunity_duplicate', repetida.text()
        leida = api(lectura)
        assert leida.ok, leida.text()
        assert {o['id']: o['status'] for o in leida.json()['items']} == iniciales
        regla('responsable')
        rechazo = api(nueva, {'name': 'Prueba de permisos', 'pipelineId': 'p1', 'status': 'won',
                              'assignedTo': 'u-admin', 'requestId': uuid4().hex})
        assert rechazo.status == 422 and rechazo.json()['code'] == 'opportunity_owner_forbidden', rechazo.text()
        assert 'responsable no tiene acceso a este embudo' in rechazo.json()['error']
        assert api(lectura).ok

        regla('')
        creada = api(nueva, {'name': 'Venta nueva de prueba', 'pipelineId': 'p1', 'status': 'open', 'requestId': uuid4().hex})
        assert creada.ok, creada.text()
        uid = creada.json()['id']
        contexto = api(f'workspace/ventas/contexto?oportunidadId={uid}')
        assert contexto.ok, contexto.text()
        datos = contexto.json()
        assert datos['oportunidad']['id'] == uid and datos['contacto']['id'] == 'k0' and not datos['venta']
    finally:
        regla('')
        if uid:
            api(f'workspace/opportunity/status?connectionId={ws}&opportunityId={uid}',
                {'status': 'abandoned', 'requestId': uuid4().hex})
        browser.close()

print('PASS Venta ganada: abre con la oportunidad del contacto, duplicado y acceso al embudo.')
