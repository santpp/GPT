#!/usr/bin/env python3
# © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt.
"""ASOCIM: el formulario refleja la ficha elegida, incluso si hay un alias anterior o un correo compartido."""
import os
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

BASE = os.environ.get('TEST_BASE_URL', 'http://127.0.0.1:8090')
CAPTURAS = os.environ.get('SCREENSHOT_DIR')
REPRESENTANTE = 'Gabriel Núñez de Prueba'


def api(ctx, path, body=None, method=None, workspace=None):
    headers = {'X-CSRF-Token': ctx.get(BASE + '/api/session/csrf').json()['csrf']} if body is not None else {}
    if workspace:
        headers['X-Workspace-ID'] = str(workspace)
    response = ctx.fetch(BASE + '/api/' + path, method=method or ('POST' if body is not None else 'GET'),
                         data=body, headers=headers)
    assert response.ok, (path, response.status, response.text()[:220])
    return response.json()


def indice_atrasado(route):
    route.fulfill(json={'contactos': [{'id': 'k1', 'nombre': 'Nombre anterior del índice',
                                       'correo': 'marcos@ejemplo.test', 'telefono': '0000', 'cedula': ''}]})


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH', '/opt/pw-browsers/chromium'), args=['--no-sandbox'])
    context = browser.new_context(viewport={'width': 390, 'height': 844}, has_touch=True, is_mobile=True,
                                  service_workers='block', device_scale_factor=2)
    sesion = api(context.request, 'login', {'correo': 'admin.asocim@agora.test', 'clave': 'Agora-Pruebas-2026!'})
    workspace = sesion['activeTenantId']
    owner = pw.request.new_context()
    api(owner, 'login', {'correo': 'duena@example.test', 'clave': 'Clave-Local-2026!'})
    prev = api(owner, f'agency/accounts/modulos?id={workspace}')
    api(owner, 'agency/accounts/modulos', {'id': workspace, 'apagados': [m for m in prev['apagados'] if m not in ('convenios', 'conConvenio')],
                                          'plantilla': {'id': 'asocim', 'datos': {}}}, 'PUT')
    uid = None
    try:
        page = context.new_page()
        page.goto(BASE + '/contactos/k1')  # 2.46.59 · ficha directa: con muchos contactos de otras pruebas, k1 no sale en la primera página
        
        h2 = page.locator('.record-header h2')
        expect(h2).to_be_visible()
        nombre_ficha = h2.inner_text()
        page.route('**/api/ghl/contactos/buscar', indice_atrasado)
        page.goto(BASE + '/contratos/nuevo')
        buscador = page.locator('[data-form="buscar-nuevo"]')
        buscador.locator('[name="consulta"]').fill('Marcos')
        buscador.get_by_role('button', name='Buscar', exact=True).click()
        page.locator('[data-pick]').filter(has_text='Nombre anterior del índice').click()
        expect(page.locator('[data-form="nuevo"] [name="nombre"]')).to_have_value(nombre_ficha)
        expect(page.locator('.chosen .tx b')).to_have_text(nombre_ficha)
        expect(page.locator('[data-form="nuevo"] [name="telefono"]')).not_to_have_value('0000')

        uid = api(context.request, 'contratos', {'cliente': {'contact_id': 'k1', 'nombre': REPRESENTANTE,
                    'correo': 'marcos@ejemplo.test', 'cedula': 'V-15556666', 'telefono': '+584140000001'},
                  'curso': {'cuota_mensual': '75.00', 'meses': 3, 'mes_inicio': '2027-01', 'cuotas_por_mes': 1}},
                  workspace=workspace)['uid']
        page.goto(BASE + '/con-convenio')
        abrir_ficha = page.locator('[data-ficha="marcos@ejemplo.test"]')
        expect(abrir_ficha).to_be_visible(timeout=7000)
        abrir_ficha.click()
        ficha = page.get_by_role('dialog').filter(has_text=REPRESENTANTE)
        expect(ficha.get_by_role('heading', name=REPRESENTANTE)).to_be_visible()
        ficha.get_by_role('button', name='Nuevo convenio', exact=True).click()
        page.wait_for_url('**/contratos/nuevo')
        form = page.locator('[data-form="nuevo"]')
        expect(form.locator('[name="nombre"]')).to_have_value(REPRESENTANTE)
        expect(form.locator('[name="cedula"]')).to_have_value('V-15556666')
        expect(form.locator('[name="correo"]')).to_have_value('marcos@ejemplo.test')
        expect(page.locator('[data-form="buscar-nuevo"]')).to_have_count(0)
        if CAPTURAS:
            out = Path(CAPTURAS)
            out.mkdir(parents=True, exist_ok=True)
            page.locator('#ag-entrada').wait_for(state='hidden')
            page.locator('input[name="nombre"]').scroll_into_view_if_needed()
            page.screenshot(path=out / 'asocim-formulario-representante.png', animations='disabled')
    finally:
        if uid:
            api(context.request, 'contratos/' + uid, {}, 'DELETE', workspace=workspace)
        api(owner, 'agency/accounts/modulos', {'id': workspace, 'apagados': prev['apagados'],
                                              'plantilla': prev['plantilla']}, 'PUT')
        browser.close()

print('PASS ASOCIM: el formulario toma el nombre de la ficha y conserva al representante de un convenio anterior.')
