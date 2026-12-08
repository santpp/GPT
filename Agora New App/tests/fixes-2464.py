#!/usr/bin/env python3
# © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt.
"""Contrato de StreamingNet con datos sintéticos. Ejecutar contra una base local desechable."""
import os
import re
import subprocess
from pathlib import Path
from tempfile import TemporaryDirectory

from playwright.sync_api import sync_playwright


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


def pdf_check(pdf, paginas, presentes=()):
    with TemporaryDirectory() as d:
        path = Path(d) / 'contrato.pdf'
        path.write_bytes(pdf)
        info = subprocess.check_output(['pdfinfo', path], text=True)
        assert int(re.search(r'^Pages:\s+(\d+)', info, re.M)[1]) == paginas
        texto = subprocess.check_output(['pdftotext', '-layout', path, '-'], text=True)
    assert 'TELECOMUNICACIONES' in texto and 'Titular de Prueba' in texto
    for valor in CAMPOS.values():
        assert (valor in texto) == (valor in presentes), valor
    if paginas == 9:
        assert 'Certificado de firma electrónica' in texto


def captura(page, nombre, *, completa=True):
    if CAPTURAS:
        carpeta = Path(CAPTURAS)
        carpeta.mkdir(parents=True, exist_ok=True)
        page.screenshot(path=carpeta / nombre, full_page=completa, animations='disabled')


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH', '/usr/bin/chromium'), args=['--no-sandbox'])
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
        api(escritorio.request, ruta + '/editar', 'POST', CAMPOS, workspace=ws, status=409)
        assert not errores, errores
        print('PASS StreamingNet: crear y firmar en blanco, editar y borrar como ejecutivo, consulta bloqueada, PDF de 8 páginas y certificado.')
    finally:
        api(owner, 'agency/accounts/modulos', 'PUT', {'id': ws, 'apagados': prev['apagados'], 'plantilla': prev['plantilla']})
