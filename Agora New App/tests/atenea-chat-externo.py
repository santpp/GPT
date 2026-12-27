#!/usr/bin/env python3
# © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt.
"""Avisos de Atenea y acciones de llamada con el canal simulado AGORA_TEST_EXTERNAL_CHAT=1."""
import json
import os
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

BASE = os.environ.get('TEST_BASE_URL', 'http://127.0.0.1:8090')
OUT = os.environ.get('SCREENSHOT_DIR')
NOTICE = ('Atenea detecta que existen mensajes en esta conversación enviados por el equipo fuera de la app. '
          'Ágora no se hace responsable de la comunicación fuera de la misma ni sobre aquello que no se relacione en la bitácora')
NO_PHONE = 'El contacto no tiene número de teléfono agregado en la ficha.'


def login(context, email, password='Agora-Pruebas-2026!'):
    csrf = context.request.get(BASE + '/api/session/csrf').json()['csrf']
    result = context.request.post(BASE + '/api/login', headers={'X-CSRF-Token': csrf},
                                  data={'correo': email, 'clave': password})
    assert result.ok, result.text()
    me = context.request.get(BASE + '/api/me').json()
    keys = ['bandeja', 'bandeja.chat.2.46.42', 'contactos', 'contactos.directorio.2.46.45']
    for key in keys:
        stored = json.dumps(f'agora.tutorial.{me["user"]["id"]}.{key}')
        context.add_init_script(f"localStorage.setItem({stored}, '1');")
    context.add_init_script("localStorage.setItem('agora.tutorial.auto', '1');")
    return me['activeTenantId']


def notices(context):
    response = context.request.get(BASE + '/api/notificaciones')
    assert response.ok, response.text()
    return [item for item in response.json()['items'] if item['titulo'] == 'Atención · Atenea']


def capture(page, name):
    if OUT:
        Path(OUT).mkdir(parents=True, exist_ok=True)
        page.screenshot(path=str(Path(OUT) / name), animations='disabled')


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH', '/opt/pw-browsers/chromium'), args=['--no-sandbox'])
    executive = browser.new_context(viewport={'width': 390, 'height': 850}, is_mobile=True, has_touch=True,
                                    service_workers='block', reduced_motion='reduce')
    admin = browser.new_context()
    owner = browser.new_context()
    ws = login(executive, 'ejecutivo1.asocim@agora.test')
    assert ws == login(admin, 'admin.asocim@agora.test')
    login(owner, 'duena@example.test', 'Clave-Local-2026!')
    # 2.46.59 · se avisa una vez por conversación y queda anotado: se parte sin avisos de corridas o pruebas anteriores
    import subprocess
    subprocess.run(['mysql', '--socket=/tmp/mdb/run/mysql.sock', 'agora_erp', '-e',
                    "delete from agora_external_chat_alerts; delete from agora_notifications where clave like 'atenea:fuera:%'"], check=True)
    assert not notices(admin)
    page = executive.new_page()
    page.goto(BASE + '/bandeja')
    page.locator('#ag-entrada').wait_for(state='hidden', timeout=25000)
    page.locator('[data-live-id="c2"]').click(timeout=25000)
    dialog = page.locator('#action-dialog')
    expect(page.locator('#live-contact-toggle')).to_be_visible(timeout=25000)
    expect(dialog).to_be_hidden()
    page.locator('#live-contact-toggle').click()
    aviso = page.locator('.live-contact-panel .live-external-notice')
    expect(aviso.locator('summary')).to_have_text('Mensajes enviados fuera de Ágora', timeout=25000)
    expect(aviso).to_be_visible(timeout=25000)  # el aviso llega con los mensajes; si la cuenta tarda, unos segundos después
    expect(aviso.locator('p')).to_be_hidden()
    aviso.locator('summary').click()
    expect(aviso.locator('p')).to_contain_text(NOTICE)
    capture(page, 'atenea-chat-externo.png')
    page.locator('#live-profile-close').click()
    expect(dialog).to_be_hidden()
    call = page.locator('#live-call')
    expect(call).to_have_attribute('data-call-notice', NO_PHONE, timeout=25000)
    call.click()
    expect(dialog.get_by_text(NO_PHONE, exact=True)).to_be_visible()
    capture(page, 'llamada-sin-numero.png')
    dialog.get_by_role('button', name='Entendido').click()

    page.locator('.live-chat-header').get_by_role('button', name='Videollamada').click()
    expect(dialog.get_by_text('Próximamente con integración Google Meet', exact=True)).to_be_visible()
    capture(page, 'videollamada-google-meet.png')
    dialog.get_by_role('button', name='Entendido').click()
    page.locator('#live-contact-toggle').click()
    profile = page.locator('.live-contact-panel')
    expect(profile.get_by_role('button', name='Videollamada')).to_be_visible(timeout=20000)
    expect(profile.get_by_label('Llamar al contacto')).to_have_attribute('data-call-notice', NO_PHONE, timeout=20000)
    page.locator('#live-profile-close').click()

    for cid, expected in [('c2', True), ('c0', False), ('c2', True)]:
        endpoint = BASE + f'/api/workspace/messages?connectionId={ws}&conversationId={cid}'
        result = executive.request.get(endpoint, headers={'X-Workspace-ID': str(ws)})
        assert result.ok and result.json()['avisoChatExterno'] is expected, result.text()
    received = notices(admin)
    assert len(received) == 1 and received[0]['enlace'] == '/bandeja?c=c2', received
    assert not notices(owner) and not notices(executive)
    page.goto(BASE + '/contactos')
    page.locator('#ag-entrada').wait_for(state='hidden', timeout=25000)
    expect(page.get_by_role('searchbox', name='Buscar contactos')).to_be_visible(timeout=20000)
    expect(page.locator('[data-contact-filter="unassigned"]')).to_be_hidden()
    browser.close()

print('Atenea: aviso discreto en la ficha, aviso para administración y modales de llamada y videollamada.')
