#!/usr/bin/env python3
# © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt.
"""Contrato de StreamingNet con datos sintéticos. Ejecutar contra una base local desechable."""
import os
import re
import subprocess
from pathlib import Path
from tempfile import TemporaryDirectory

from playwright.sync_api import expect, sync_playwright


BASE = os.environ.get('TEST_BASE_URL', 'http://127.0.0.1:8090')
CAPTURAS = os.environ.get('SCREENSHOT_DIR')
CLAVE = 'Agora-Pruebas-2026!'
CAMPOS = {'numero': 'SN-204', 'factura': 'FAC-078', 'abonado': 'AB-901'}


def api(ctx, path, method='GET', body=None, workspace=None, status=200):
    csrf = ctx.get(BASE + '/api/session/csrf').json()['csrf'] if method != 'GET' else ''
    headers = {'X-CSRF-Token': csrf}
    if workspace:
        headers['X-Workspace-ID'] = str(workspace)
    r = ctx.fetch(BASE + '/api/' + path, method=method, data=body, headers=headers)
    assert r.status == status, (path, r.status, r.text()[:400])
    return r


def login(ctx, usuario, clave=CLAVE):
    return api(ctx, 'login', 'POST', {'correo': usuario, 'clave': clave}).json()


def pdf_check(pdf, paginas, presentes=(), administrativo=False):
    with TemporaryDirectory() as d:
        path = Path(d) / 'contrato.pdf'
        path.write_bytes(pdf)
        info = subprocess.check_output(['pdfinfo', path], text=True)
        assert int(re.search(r'^Pages:\s+(\d+)', info, re.M)[1]) == paginas
        texto = subprocess.check_output(['pdftotext', '-layout', path, '-'], text=True)
    assert 'TELECOMUNICACIONES' in texto and 'Titular de Prueba' in texto
    for valor in CAMPOS.values():
        assert (valor in texto) == (valor in presentes), valor
    assert ('Certificado de firma electrónica' in texto) == (paginas == 9)
    if administrativo:
        assert texto.count('Copia administrativa sin firma') == paginas


def captura(page, nombre, *, completa=True):
    if CAPTURAS:
        carpeta = Path(CAPTURAS)
        carpeta.mkdir(parents=True, exist_ok=True)
        page.screenshot(path=carpeta / nombre, full_page=completa, animations='disabled')


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH', '/opt/pw-browsers/chromium'), args=['--no-sandbox'])
    owner = pw.request.new_context()
    login(owner, 'duena@example.test', 'Clave-Local-2026!')
    escritorio = browser.new_context(viewport={'width': 1280, 'height': 800}, service_workers='block')
    perfil = login(escritorio.request, 'ejecutivo1.streamingnet@agora.test')
    ws = perfil['activeTenantId']
    prev = api(owner, f'agency/accounts/modulos?id={ws}').json()
    assert any(p['id'] == 'streamingnet' for p in prev['plantillas'])
    activar = {'id': ws, 'apagados': [m for m in prev['apagados'] if m != 'convenios'],
               'plantilla': {'id': 'streamingnet', 'datos': {}}}
    api(owner, 'agency/accounts/modulos', 'PUT', activar)
    try:
        page = escritorio.new_page()
        errores = []
        page.on('pageerror', lambda e: errores.append(str(e)))
        page.goto(BASE + '/contratos/nuevo')
        page.get_by_role('button', name='Escribir los datos a mano').click()
        for k, valor in {'nombre': 'Titular de Prueba', 'cedula': 'V-12345678', 'correo': 'titular@example.test'}.items():
            page.locator(f'input[name="{k}"]').fill(valor)
        for k in CAMPOS:
            campo = page.locator(f'input[name="sn_{k}"]')
            assert campo.input_value() == '' and campo.get_attribute('required') is None
        captura(page, 'streamingnet-01-borrador.png')
        page.get_by_role('button', name='Crear contrato', exact=True).click()
        page.wait_for_url(re.compile(r'/contratos/[a-f0-9]{24}$'))
        uid = page.url.rsplit('/', 1)[1]
        ruta = 'contratos/' + uid
        datos = api(escritorio.request, ruta, workspace=ws).json()
        assert 'numero' not in datos and all(datos['streamingnet'][k] == '' for k in CAMPOS)
        pdf = api(escritorio.request, ruta + '/pdf/previa', workspace=ws).body()
        pdf_check(pdf, 8)
        if CAPTURAS:
            base = Path(CAPTURAS) / 'streamingnet-02-pdf'
            subprocess.run(['pdftoppm', '-f', '1', '-l', '1', '-r', '144', '-singlefile', '-png', '-',
                            str(base)], input=pdf, check=True)

        consulta = pw.request.new_context()
        login(consulta, 'consulta.streamingnet@agora.test')
        api(consulta, ruta + '/editar', 'POST', CAMPOS, workspace=ws, status=403)
        movil = browser.new_context(viewport={'width': 390, 'height': 844}, has_touch=True, is_mobile=True,
                                    device_scale_factor=2, storage_state=escritorio.storage_state(), service_workers='block')
        phone = movil.new_page()
        phone.on('pageerror', lambda e: errores.append(str(e)))
        phone.goto(page.url)
        phone.get_by_role('button', name='Editar contrato').click()
        for k, valor in CAMPOS.items():
            campo = phone.locator(f'input[name="sn_{k}"]')
            assert campo.input_value() == ''
            campo.fill(valor)
        assert phone.evaluate('document.documentElement.scrollWidth <= 391')
        captura(phone, 'streamingnet-03-edicion-movil.png', completa=False)
        phone.get_by_role('button', name='Guardar cambios').click()
        phone.get_by_role('button', name='Editar contrato').wait_for()
        phone.get_by_role('button', name='Editar contrato').click()
        for k, valor in CAMPOS.items():
            campo = phone.locator(f'input[name="sn_{k}"]')
            assert campo.input_value() == valor
        pdf_check(api(escritorio.request, ruta + '/pdf/previa', workspace=ws).body(), 8, CAMPOS.values())
        for k in CAMPOS:
            phone.locator(f'input[name="sn_{k}"]').fill('')
        phone.get_by_role('button', name='Guardar cambios').click()
        phone.locator('input[name="sn_numero"]').wait_for(state='detached')

        enlace = api(escritorio.request, ruta + '/enlace', 'POST', {}, workspace=ws).json()['enlace']
        anterior = enlace.rsplit('#', 1)[1]
        version = api(escritorio.request, ruta + '/editar', 'POST', {'numero': ''}, workspace=ws).json()
        assert version['version'] == 2
        api(pw.request.new_context(), 'sign?token=' + anterior, status=410)
        enlace = api(escritorio.request, ruta + '/enlace', 'POST', {}, workspace=ws).json()['enlace']
        firma = browser.new_context(viewport={'width': 390, 'height': 844}, has_touch=True).new_page()
        firma.on('pageerror', lambda e: errores.append(str(e)))
        firma.goto(enlace)
        firma.get_by_role('heading', name='Contrato de servicios').wait_for()
        assert all(label not in firma.locator('#datos').inner_text() for label in ('Número de contrato', 'Número de factura', 'Número de abonado'))
        firma.locator('input[name="name"]').fill('Titular de Prueba')
        firma.locator('input[name="accept"]').check()
        lienzo = firma.locator('#lienzo')
        lienzo.scroll_into_view_if_needed()
        box = lienzo.bounding_box()
        firma.mouse.move(box['x'] + 20, box['y'] + 20)
        firma.mouse.down()
        firma.mouse.move(box['x'] + 120, box['y'] + 55, steps=12)
        firma.mouse.move(box['x'] + 190, box['y'] + 25, steps=12)
        firma.mouse.up()
        firma.get_by_role('button', name='Firmar el contrato').click()
        firma.locator('#finPdf').wait_for()
        pdf_firmado = api(escritorio.request, ruta + '/pdf/firmado', workspace=ws).body()
        pdf_check(pdf_firmado, 9)
        token = enlace.rsplit('#', 1)[1]
        copia_cliente = api(firma.request, 'sign/pdf?token=' + token).body()
        pdf_check(copia_cliente, 9)
        original = api(escritorio.request, ruta, workspace=ws).json()
        api(escritorio.request, ruta + '/pdf/administrativo', workspace=ws, status=404)
        api(consulta, ruta + '/editar', 'POST', CAMPOS, workspace=ws, status=403)
        api(escritorio.request, ruta + '/editar', 'POST', {'numero': 'INVÁLIDO', 'mensualidad': '45'}, workspace=ws, status=409)
        api(escritorio.request, ruta + '/editar', 'POST', {'numero': '0' * 21}, workspace=ws, status=422)

        phone.reload()
        phone.get_by_role('button', name='Editar identificadores').click()
        assert phone.locator('input[name^="sn_"]').count() == 3
        for k, valor in CAMPOS.items():
            campo = phone.locator(f'input[name="sn_{k}"]')
            assert campo.input_value() == '' and campo.get_attribute('required') is None
            campo.fill(valor)
        captura(phone, 'streamingnet-posfirma-edicion.png', completa=False)
        phone.get_by_role('button', name='Guardar identificadores').click()
        expect(phone.locator('#toast')).to_have_text('Identificadores guardados.')
        administrativo = phone.get_by_role('link', name='PDF administrativo sin firma')
        expect(administrativo).to_be_visible()
        for valor in CAMPOS.values():
            expect(phone.get_by_text(valor, exact=True)).to_be_visible()
        datos = api(escritorio.request, ruta, workspace=ws).json()
        assert datos['estado'] == 'FIRMADO' and datos['version'] == original['version']
        assert datos['signature'] == original['signature'] and datos['streamingnet'] == original['streamingnet']
        assert datos['streamingnetPosfirma'] == CAMPOS
        assert api(escritorio.request, ruta + '/pdf/firmado', workspace=ws).body() == pdf_firmado
        assert api(firma.request, 'sign/pdf?token=' + token).body() == copia_cliente
        pdf_administrativo = phone.request.get(BASE + administrativo.get_attribute('href'))
        assert pdf_administrativo.ok
        pdf_check(pdf_administrativo.body(), 8, CAMPOS.values(), administrativo=True)
        if CAPTURAS:
            (Path(CAPTURAS) / 'streamingnet-copia-administrativa.pdf').write_bytes(pdf_administrativo.body())
            (Path(CAPTURAS) / 'streamingnet-original-firmado.pdf').write_bytes(pdf_firmado)

        api(escritorio.request, ruta + '/editar', 'POST', {'factura': ''}, workspace=ws)
        datos = api(escritorio.request, ruta, workspace=ws).json()
        assert datos['streamingnetPosfirma'] == {k: v for k, v in CAMPOS.items() if k != 'factura'}
        api(escritorio.request, ruta + '/editar', 'POST', {k: '' for k in CAMPOS}, workspace=ws)
        api(escritorio.request, ruta + '/pdf/administrativo', workspace=ws, status=404)
        assert api(escritorio.request, ruta + '/pdf/firmado', workspace=ws).body() == pdf_firmado

        # Firmar ambas plantillas en la misma subcuenta y comprobar que el bloqueo depende del formato guardado.
        png = firma.evaluate("""() => {
            const c = document.createElement('canvas');
            c.width = 200; c.height = 60;
            const x = c.getContext('2d');
            x.lineWidth = 3; x.moveTo(5, 40); x.lineTo(175, 20); x.stroke();
            return c.toDataURL('image/png');
        }""")
        cliente = {'nombre': 'Titular de Prueba', 'cedula': 'V-12345678', 'correo': 'titular@example.test'}
        otros = {
            'asocim': {'curso': {'mes_inicio': '2026-12', 'cuota_mensual': '25', 'meses': 2}},
            'ieso': {'ieso': {'plan': 'individual', 'inicio': '2026-12-01', 'cuota': '20'}},
        }
        for formato, terminos in otros.items():
            api(owner, 'agency/accounts/modulos', 'PUT', {**activar, 'plantilla': {'id': formato, 'datos': {}}})
            otro_uid = api(escritorio.request, 'contratos', 'POST', {'cliente': cliente, **terminos}, workspace=ws).json()['uid']
            otro = 'contratos/' + otro_uid
            otro_token = api(escritorio.request, otro + '/enlace', 'POST', {}, workspace=ws).json()['enlace'].rsplit('#', 1)[1]
            api(firma.request, 'sign', 'POST', {'token': otro_token, 'accept': True, 'name': cliente['nombre'], 'firma': png})
            api(escritorio.request, otro + '/editar', 'POST', CAMPOS, workspace=ws, status=409)
            api(escritorio.request, otro + '/pdf/administrativo', workspace=ws, status=404)
            phone.goto(BASE + '/' + otro)
            expect(phone.get_by_role('heading', name=cliente['nombre'])).to_be_visible()
            expect(phone.locator('[data-act="editar"]')).to_have_count(0)
        assert not errores, errores
        print('PASS StreamingNet: edición posfirma restringida, PDF administrativo, original y enlace intactos, ASOCIM e IESO bloqueados.')
    finally:
        api(owner, 'agency/accounts/modulos', 'PUT', {'id': ws, 'apagados': prev['apagados'], 'plantilla': prev['plantilla']})
