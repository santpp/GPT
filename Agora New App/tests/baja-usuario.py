#!/usr/bin/env python3
# © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt.
"""Baja y reparto verificados en la cuenta ficticia. Solo contra una base de pruebas."""
import os
import re
import time
from pathlib import Path
from uuid import uuid4

from playwright.sync_api import expect, sync_playwright

BASE = os.environ.get('TEST_BASE_URL', 'http://127.0.0.1:8090')
GHL = os.environ.get('TEST_FAKE_URL', 'http://127.0.0.1:8099')
LOCATION = 'LOCasocim000000001'


with sync_playwright() as pw:
    admin = pw.request.new_context()
    csrf = admin.get(BASE + '/api/session/csrf').json()['csrf']
    auth = {'X-CSRF-Token': csrf}
    r = admin.post(BASE + '/api/login', headers=auth,
                   data={'correo': 'admin.asocim@agora.test', 'clave': 'Agora-Pruebas-2026!'})
    assert r.ok, r.text()
    auth['X-Workspace-ID'] = str(r.json()['activeTenantId'])
    fake = pw.request.new_context(extra_http_headers={'Authorization': 'Bearer pit-fixture'})

    def cuenta(path, body=None, status=200):
        r = fake.fetch(GHL + path, method='GET' if body is None else 'POST', data=body)
        assert r.status == status, (path, r.status, r.text())
        return r.json()

    def api(path, body=None, status=200, method=None):
        for _ in range(5):
            r = admin.fetch(BASE + '/api/' + path,
                            method=method or ('GET' if body is None else 'POST'), headers=auth, data=body)
            if r.status != 429:
                break
            time.sleep(int(r.headers.get('retry-after', '1')) + .1)
        assert r.status == status, (path, r.status, r.text())
        return r.json()

    def persona(nombre, ubicaciones):
        correo = f'baja-{uuid4().hex}@ejemplo.test'
        local = api('workspace/usuarios',
                    {'nombre': nombre, 'correo': correo, 'rol': 'EJECUTIVO', 'clave': 'Agora-Pruebas-2026!'})['id']
        externo = cuenta('/users/', {'type': 'account', 'role': 'user', 'companyId': 'fake-company',
                        'email': correo, 'firstName': nombre, 'lastName': 'Ficticio', 'password': 'Solo-Pruebas-2026!',
                        'locationIds': ubicaciones}, 201)['id']
        return local, externo

    def confirmar(local, repartir):
        d = api('workspace/usuarios/borrar/desafio', {'id': local})
        a, op, b = re.search(r'(\d+) (\S) (\d+)', d['pregunta']).groups()
        a, b = int(a), int(b)
        return {'id': local, 'token': d['token'], 'reasignar': repartir,
                'respuesta': {'+': a+b, '−': a-b, '×': a*b}[op]}

    def baja(confirmacion, status=200):
        return api('workspace/usuarios', confirmacion, status, 'DELETE')

    def existe(local):
        return any(u['id'] == local for u in api('workspace/usuarios')['items'])

    def asignado(contacto):
        return cuenta('/contacts/' + contacto)['contact']['assignedTo']

    saliente, origen = persona('Saliente', [LOCATION])
    destino_a, externo_a = persona('Destino A', [LOCATION])
    destino_b, externo_b = persona('Destino B', [LOCATION])
    compartido, externo_compartido = persona('Compartido', [LOCATION, 'OTRA_SUBCUENTA'])
    api('workspace/usuarios/equipo', {})
    api('workspace/usuarios/estado', {'id': compartido, 'estado': 'inactivo'})

    prefijo = uuid4().hex[:8]
    contactos = [f'{prefijo}-{n}' for n in range(6)]
    for cid, dias in zip(contactos, [0, 1, 2, 3, 5, 15]):
        cuenta('/__baja-contacto', {'id': cid, 'assignedTo': origen, 'dias': dias}, 201)
    validacion = confirmar(saliente, True)
    cuenta('/__baja-rechazar', {'id': contactos[1]})
    baja(validacion, 424)
    assert existe(saliente) and cuenta('/users/' + origen)['id'] == origen
    assert asignado(contactos[0]) != origen and asignado(contactos[1]) == origen
    cuenta('/__baja-rechazar', {})
    for _ in range(5):
        resultado = baja(validacion)
        if not resultado['pendiente']:
            break
    assert resultado['eliminadoEnCuenta'] and resultado['reasignados'] == 5, resultado
    cuenta('/users/' + origen, status=404)
    assert not existe(saliente)
    destinos = [asignado(cid) for cid in contactos[:5]]
    assert destinos[:2] == destinos[3:]
    assert len(set(destinos[:3])) == 3 and {externo_a, externo_b} <= set(destinos)
    assert asignado(contactos[5]) == origen

    cid = prefijo + '-directo'
    cuenta('/__baja-contacto', {'id': cid, 'assignedTo': externo_a, 'dias': 2}, 201)
    directo = baja(confirmar(destino_a, False))
    assert directo['eliminadoEnCuenta'] and not directo['pendiente'] and directo['reasignados'] == 0
    assert asignado(cid) == externo_a and not existe(destino_a)
    cuenta('/users/' + externo_a, status=404)
    baja(confirmar(compartido, False), 409)
    assert existe(compartido) and cuenta('/users/' + externo_compartido)['id'] == externo_compartido
    protegido, externo_protegido = persona('Protegido', [LOCATION])
    assert fake.put(GHL + '/users/' + externo_protegido, data={'type': 'account', 'role': 'admin'}).ok
    baja(confirmar(protegido, False), 403)
    assert existe(protegido) and cuenta('/users/' + externo_protegido)['id'] == externo_protegido
    auditoria = api('workspace/auditoria')['items']
    assert any(e['accion'] == 'usuario.borrado' and e['objetoId'] == str(saliente) and '5' in e['detalle']
               for e in auditoria)

    browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH', '/opt/pw-browsers/chromium'), args=['--no-sandbox'])
    ctx = browser.new_context(storage_state=admin.storage_state(), viewport={'width': 390, 'height': 844},
                              service_workers='block')
    page = ctx.new_page()
    page.set_default_timeout(10000)
    page.goto(BASE + '/usuarios')
    expect(page.locator('#ag-entrada')).to_be_hidden(timeout=25000)
    page.get_by_placeholder('Nombre o correo').fill('Destino B')
    page.locator(f'[data-usuario="{destino_b}"]:visible').first.click()
    page.get_by_role('button', name='Eliminar', exact=True).click()
    expect(page.get_by_role('combobox', name=re.compile('Reasignar los leads de los últimos 14 días'))).to_be_visible()
    pregunta = page.locator('.op-preg').inner_text()
    a, op, b = re.search(r'(\d+) (\S) (\d+)', pregunta).groups()
    a, b = int(a), int(b)
    page.locator('input[name=respuesta]').fill(str({'+': a+b, '−': a-b, '×': a*b}[op]))
    boton = page.get_by_role('button', name='Eliminar usuario', exact=True)
    expect(boton).to_be_disabled()
    page.locator('select[name=reasignar]').select_option('no')
    shots = os.environ.get('SCREENSHOT_DIR')
    if shots:
        Path(shots).mkdir(parents=True, exist_ok=True)
        page.screenshot(path=str(Path(shots) / 'baja-usuario-movil.png'), animations='disabled')
    boton.click()
    expect(page.locator('.op-conf')).to_have_count(0, timeout=30000)
    assert not existe(destino_b)
    cuenta('/users/' + externo_b, status=404)
    browser.close()

print('PASS baja doble, reparto por turnos, ventana de 14 días, reanudación, baja directa y protección de otras subcuentas.')
