#!/usr/bin/env python3
# © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt.
"""ASOCIM: cambiar el nombre en la ficha, crear el convenio y comprobar el PDF. Solo con la cuenta simulada."""
import os
import re
import subprocess
from pathlib import Path
from uuid import uuid4

from playwright.sync_api import expect, sync_playwright

BASE = os.environ.get('TEST_BASE_URL', 'http://127.0.0.1:8090')
CAPTURAS = os.environ.get('SCREENSHOT_DIR')
PADRE = 'Gabriel Núñez de Prueba'
ANTERIOR = 'Marcos Ortega'


def api(ctx, path, body=None, method=None, workspace=None):
    headers = {'X-CSRF-Token': ctx.get(BASE + '/api/session/csrf').json()['csrf']} if body is not None else {}
    if workspace:
        headers['X-Workspace-ID'] = str(workspace)
    response = ctx.fetch(BASE + '/api/' + path, method=method or ('POST' if body is not None else 'GET'),
                         data=body, headers=headers)
    assert response.ok, (path, response.status, response.text()[:250])
    return response


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH', '/opt/pw-browsers/chromium'), args=['--no-sandbox'])
    context = browser.new_context(viewport={'width': 390, 'height': 844}, has_touch=True, is_mobile=True,
                                  service_workers='block', device_scale_factor=2)
    login = api(context.request, 'login', {'correo': 'admin.asocim@agora.test', 'clave': 'Agora-Pruebas-2026!'}).json()
    workspace = login['activeTenantId']
    owner = pw.request.new_context()
    api(owner, 'login', {'correo': 'duena@example.test', 'clave': 'Clave-Local-2026!'})
    prev = api(owner, f'agency/accounts/modulos?id={workspace}').json()
    api(owner, 'agency/accounts/modulos', {'id': workspace, 'apagados': [m for m in prev['apagados'] if m != 'convenios'],
                                          'plantilla': {'id': 'asocim', 'datos': {}}}, 'PUT')
    uid = None
    try:
        page = context.new_page()
        page.goto(BASE + '/contactos/k1')  # 2.46.59 · ficha directa: con muchos contactos de otras pruebas, k1 no sale en la primera página
        
        expect(page.locator('#contact-record').get_by_role('link', name='Llamar al contacto')).to_have_attribute('href', 'tel:+584140000001')
        page.locator('#record-edit').click()
        form = page.locator('#live-contact-form')
        assert form.locator('[name="name"]').count() == 0
        form.locator('[name="firstName"]').fill('Gabriel')
        form.locator('[name="lastName"]').fill('Núñez de Prueba')
        with page.expect_response(lambda r: '/api/workspace/record?' in r.url and r.request.method == 'POST') as guardado:
            form.locator('#live-save-contact').click()
        assert guardado.value.ok, guardado.value.text()
        assert guardado.value.json()['confirmedName'] == {'firstName': 'Gabriel', 'lastName': 'Núñez de Prueba'}
        expect(page.locator('.record-header h2')).to_have_text(PADRE)
        expect(page.locator('#toast')).to_have_text('Ficha actualizada en la cuenta.')
        contactos = api(context.request, 'ghl/contactos/buscar', {'consulta': 'marcos@ejemplo.test'}, workspace=workspace).json()['contactos']
        assert next(c for c in contactos if c['id'] == 'k1')['nombre'] == PADRE
        venta = api(context.request, 'workspace/ventas/contexto?oportunidadId=o2', workspace=workspace).json()
        assert venta['contacto']['name'] == PADRE
        page.goto(BASE + '/contratos/nuevo')
        buscador = page.locator('[data-form="buscar-nuevo"]')
        buscador.locator('[name="consulta"]').fill('Gabriel')
        buscador.get_by_role('button', name='Buscar', exact=True).click()
        page.locator('[data-pick]').filter(has_text=PADRE).click()
        convenio = page.locator('[data-form="nuevo"]')
        expect(convenio.locator('[name="nombre"]')).to_have_value(PADRE)
        convenio.locator('[name="cedula"]').fill('V-15556666')
        convenio.locator('[name="correo"]').fill('representante@example.test')
        convenio.locator('[name="cuota"]').fill('75')
        # Simula un valor visible que el navegador confirmó sin disparar el evento input.
        convenio.locator('[name="nombre"]').evaluate("(campo, nombre) => campo.value = ' ' + nombre + ' '", PADRE + ' II')
        convenio.get_by_role('button', name='Crear convenio', exact=True).click()
        page.wait_for_url(re.compile(r'/contratos/[a-f0-9]{24}$'))
        uid = page.url.rsplit('/', 1)[1]
        detalle = api(context.request, 'contratos/' + uid, workspace=workspace).json()
        assert detalle['cliente']['nombre'] == PADRE + ' II'
        assert detalle['cliente']['contact_id'] == 'k1'
        assert detalle['creadoPor'] != detalle['cliente']['nombre']
        pdf = api(context.request, f'contratos/{uid}/pdf/previa', workspace=workspace).body()
        contenido = subprocess.check_output(['pdftotext', '-layout', '-', '-'], input=pdf).decode()
        assert contenido.count((PADRE + ' II').upper()) == 2, contenido[:900]
        assert ANTERIOR.upper() not in contenido
        cierre = contenido.split('CIERRE Y FIRMAS', 1)[1]
        assert re.search(r'ESTUDIANTE/REPRESENTANTE\s+POR ASOCIM C\.A.*?\n\s*' + re.escape((PADRE + ' II').upper())
                         + r'\s+' + re.escape(detalle['creadoPor']), cierre, flags=re.DOTALL), cierre[:700]
        if CAPTURAS:
            out = Path(CAPTURAS)
            out.mkdir(parents=True, exist_ok=True)
            (out / 'convenio-asocim-prueba.pdf').write_bytes(pdf)
            subprocess.run(['pdftoppm', '-f', '1', '-l', '1', '-r', '144', '-singlefile', '-png', '-',
                            str(out / 'asocim-nombre-representante')], input=pdf, check=True)

        # El guardado queda confirmado incluso si ambas lecturas posteriores fallan.
        page.goto(BASE + '/contactos/k1')  # 2.46.59 · ficha directa: con muchos contactos de otras pruebas, k1 no sale en la primera página
        page.locator('#ag-entrada').wait_for(state='hidden')
        
        page.locator('#record-edit').click()
        escrituras, lecturas = [], []
        rechazar = True

        def simular_lectura_tardia(route):
            if route.request.method == 'POST':
                if rechazar:
                    return route.fulfill(status=400, json={'error': 'action_rejected'})
                escrituras.append(route.request.post_data_json)
                response = route.fetch()
                data = response.json()
                data.pop('confirmedName', None)
                route.fulfill(response=response, json=data)
            elif 'refresh=1' in route.request.url:
                lecturas.append(route.request.url)
                route.fulfill(status=503, json={'error': 'Lectura temporalmente indisponible'})
            else:
                route.continue_()

        page.route('**/api/workspace/record?*', simular_lectura_tardia)
        form.locator('[name="lastName"]').fill('Núñez Confirmado')
        form.locator('#live-save-contact').click()
        expect(form.locator('#live-contact-status')).to_have_attribute('data-state', 'error')
        expect(form.locator('[name="lastName"]')).to_have_value('Núñez Confirmado')
        if CAPTURAS:
            page.screenshot(path=out / 'ficha-error.png', animations='disabled')
        rechazar = False
        form.locator('#live-save-contact').click()
        expect(page.locator('.record-header h2')).to_have_text('Gabriel Núñez Confirmado')
        expect(page.locator('#record-save-status')).to_have_text('Ficha actualizada en la cuenta.')
        expect(page.get_by_role('button', name='Verificar ficha')).to_have_count(0)
        assert len(lecturas) == 2 and len(escrituras) == 1
        assert escrituras[0]['fields'] == {'lastName': 'Núñez Confirmado'}
        if CAPTURAS:
            page.screenshot(path=out / 'ficha-guardada.png', animations='disabled')
    finally:
        if uid:
            api(context.request, 'contratos/' + uid, {}, 'DELETE', workspace=workspace)
        api(context.request, f'workspace/record?contactId=k1&connectionId={workspace}',
            {'fields': {'name': ANTERIOR}, 'requestId': uuid4().hex}, workspace=workspace)
        api(owner, 'agency/accounts/modulos', {'id': workspace, 'apagados': prev['apagados'],
                                              'plantilla': prev['plantilla']}, 'PUT')
        browser.close()

print('PASS ASOCIM: guardado confirmado, lectura automática sin repetir la escritura, búsqueda, contexto de venta y PDF.')
