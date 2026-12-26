#!/usr/bin/env python3
# © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt.
"""Comprueba la actuación del dueño en el ERP con la cuenta ficticia."""
import os
from pathlib import Path
from uuid import uuid4

from playwright.sync_api import expect, sync_playwright

BASE = os.environ.get('TEST_BASE_URL', 'http://127.0.0.1:8090')
GHL = os.environ.get('TEST_FAKE_URL', 'http://127.0.0.1:8099')


def sesion(ctx, correo, clave='Agora-Pruebas-2026!'):
    csrf = ctx.get(BASE + '/api/session/csrf').json()['csrf']
    headers = {'X-CSRF-Token': csrf}
    r = ctx.post(BASE + '/api/login', headers=headers, data={'correo': correo, 'clave': clave})
    assert r.ok, r.text()
    return headers, r.json()


def api(ctx, path, headers, body=None, status=200):
    r = ctx.fetch(BASE + '/api/' + path, method='GET' if body is None else 'POST',
                  headers=headers, data=body)
    assert r.status == status, (path, r.status, r.text()[:400])
    return r.json()


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH', '/opt/pw-browsers/chromium'),
                                 args=['--no-sandbox'])
    owner = browser.new_context(viewport={'width': 390, 'height': 844}, service_workers='block')
    admin = pw.request.new_context()
    admin_auth, admin_user = sesion(admin, 'admin.asocim@agora.test')
    tenant = admin_user['activeTenantId']
    admin_auth['X-Workspace-ID'] = str(tenant)
    owner_auth, _ = sesion(owner.request, 'duena@example.test', 'Clave-Local-2026!')
    owner_auth['X-Workspace-ID'] = str(tenant)
    owner_user = api(owner.request, 'me', owner_auth)
    api(owner.request, 'workspace/active', owner_auth, {'connectionId': tenant})
    route = 'agency/entrar-como'
    listado = route + '?tenantId=' + str(tenant)
    api(admin, listado, admin_auth, status=403)
    users = api(owner.request, listado, owner_auth)['items']
    assert all(user['rol'] not in ('MASTER', 'SUPERADMIN') for user in users)
    ejecutivo = next(user for user in users if user['correo'] == 'ejecutivo1.asocim@agora.test')
    consulta = next(user for user in users if user['rol'] == 'CONSULTA')
    api(owner.request, route, owner_auth, {'tenantId': tenant, 'userId': owner_user['id']}, status=404)
    elegir = {'tenantId': tenant, 'userId': ejecutivo['id']}
    contexto = api(owner.request, route, owner_auth, elegir)['contextoActuacion']
    delegado = owner_auth | {'X-Agora-Actuacion': contexto}
    me = api(owner.request, 'me', owner_auth)
    assert me['viendoComo']['contexto'] == contexto and me['correo'] == ejecutivo['correo']
    api(owner.request, 'workspace/usuarios', delegado, status=403)
    api(owner.request, 'biometria/opciones', delegado, {}, status=403)
    api(owner.request, 'workspace/contactos/nuevo', owner_auth, {}, status=409)
    api(owner.request, route, delegado, elegir, status=409)
    otro = pw.request.new_context()
    _, otro_user = sesion(otro, 'ejecutivo1.streamingnet@agora.test')
    api(owner.request, 'workspace/contactos/nuevo',
        delegado | {'X-Workspace-ID': str(otro_user['activeTenantId'])}, {}, status=403)

    page = owner.new_page()
    page.goto(BASE + '/contactos')
    expect(page.locator('#vc-bar')).to_contain_text('Estás actuando como', timeout=20000)
    expect(page.locator('#ag-entrada')).to_be_hidden(timeout=25000)
    assert page.evaluate('document.documentElement.scrollWidth') <= 390
    shots = os.environ.get('SCREENSHOT_DIR')
    if shots:
        Path(shots).mkdir(parents=True, exist_ok=True)
        page.screenshot(path=str(Path(shots) / 'entrar-como-movil.png'))

    contacto = page.evaluate("""async ({nombre, correo, requestId}) => {
        const r = await fetch('/api/workspace/contactos/nuevo', {
            method: 'POST', headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({nombre, correo, requestId})
        });
        return {status: r.status, data: await r.json()};
    }""", {'nombre': 'Ada delegada', 'correo': f'delegada-{uuid4().hex}@ejemplo.test',
           'requestId': uuid4().hex})
    assert contacto['status'] == 200, contacto
    contacto_id = contacto['data']['id']
    fake = pw.request.new_context(extra_http_headers={'Authorization': 'Bearer pit-fixture'})
    r = fake.get(GHL + '/contacts/' + contacto_id)
    assert r.ok, r.text()
    assert r.json()['contact']['assignedTo'] == 'u-paola'
    audit = api(admin, 'workspace/auditoria', admin_auth)['items']
    entry = next(row for row in audit if row['accion'] == 'contacto.creado' and row['objetoId'] == contacto_id)
    assert entry['actor'] == me['viendoComo']['dueno'] and ejecutivo['nombre'] in entry['detalle'], entry
    assert any(row['accion'] == 'entrar_como.accion' and row['actor'] == entry['actor'] for row in audit)

    page.get_by_role('button', name='Volver a mi cuenta').click()
    page.wait_for_url('**/usuarios', timeout=15000)
    assert api(owner.request, 'me', owner_auth)['viendoComo'] is None
    api(owner.request, 'workspace/contactos/nuevo', delegado, {}, status=409)
    menu = page.locator(f'[data-usuario="{ejecutivo["id"]}"]').first
    expect(menu).to_be_visible(timeout=20000)
    menu.click()
    page.get_by_role('button', name='Entrar como', exact=True).click()
    expect(page.locator('.form .dialog-copy').last).to_contain_text('con sus permisos y datos')
    page.locator('[data-vc-ir]').click()
    page.wait_for_url('**/centro', timeout=15000)
    volver = api(owner.request, 'me', owner_auth)['viendoComo']['contexto']
    assert volver != contexto
    api(owner.request, 'workspace/contactos/nuevo', delegado, {}, status=409)
    api(owner.request, 'entrar-como/salir', owner_auth | {'X-Agora-Actuacion': volver}, {})

    contexto = api(owner.request, route, owner_auth, {'tenantId': tenant, 'userId': consulta['id']})['contextoActuacion']
    delegado = owner_auth | {'X-Agora-Actuacion': contexto}
    api(owner.request, 'workspace/contactos/nuevo', delegado, {'nombre': 'Consulta'}, status=403)
    api(owner.request, 'entrar-como/salir', delegado, {})
    audit = api(admin, 'workspace/auditoria', admin_auth)['items']
    assert any(row['accion'] == 'entrar_como.fin' and row['actor'] == entry['actor'] for row in audit)
    browser.close()

print('PASS Entrar como: escritura en la cuenta, alcance por rol y subcuenta, auditoría y sesiones obsoletas.')
