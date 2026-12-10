#!/usr/bin/env python3
# © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt.
"""Bandeja y API bloquean adjuntos si la conexión no admite notas nativas."""
import os
import uuid

from playwright.sync_api import expect, sync_playwright

base = os.environ.get('TEST_BASE_URL', 'http://127.0.0.1:8090')
fake = os.environ.get('AGORA_GHL_FAKE', 'http://127.0.0.1:8099')

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH', '/usr/bin/chromium'),
                                 args=['--no-sandbox'])
    context = browser.new_context(viewport={'width': 390, 'height': 850}, service_workers='block')
    csrf = context.request.get(base + '/api/session/csrf').json()['csrf']
    login = context.request.post(base + '/api/login', headers={'X-CSRF-Token': csrf},
                                 data={'correo': 'admin.asocim@agora.test', 'clave': 'Agora-Pruebas-2026!'})
    assert login.ok, login.text()
    me = context.request.get(base + '/api/me').json()
    page = context.new_page()
    page.goto(base + '/bandeja')
    page.locator('#ag-entrada').wait_for(state='hidden', timeout=25000)
    page.get_by_role('button', name='Abrir conversación de Lucía Fernández').click()
    mic = page.get_by_role('button', name='Mensaje de Voz del Ejecutivo')
    expect(mic).to_be_visible(timeout=20000)
    mic.click()
    expect(page.locator('#live-send-status')).to_have_text(
        'Mensaje de Voz del Ejecutivo. Esta conexión de WhatsApp no permite enviar notas de voz nativas.')
    expect(page.locator('#live-voice-panel')).to_be_hidden()

    ws = me['activeTenantId']
    headers = {'X-CSRF-Token': me.get('csrf', csrf), 'X-Workspace-ID': str(ws)}
    endpoint = base + f'/api/workspace/send?connectionId={ws}&conversationId=c0'
    recording = {'requestId': str(uuid.uuid4()), 'audio': {'name': 'demo.ogg', 'mimeType': 'audio/ogg', 'buffer': b'OggS'}}
    rejected = context.request.post(endpoint, headers=headers, multipart=recording)
    assert rejected.status == 422 and rejected.json()['code'] == 'native_voice_unavailable', rejected.text()
    fake_headers = {'Authorization': 'Bearer pit-fixture'}
    assert context.request.get(fake + '/__sent', headers=fake_headers).json()['sent'] == []
    text = context.request.post(endpoint, headers=headers, data={
        'requestId': str(uuid.uuid4()), 'channel': 'WhatsApp', 'message': 'Texto de prueba'})
    assert text.ok, text.text()
    assert context.request.get(fake + '/__sent', headers=fake_headers).json()['sent'] == [
        {'type': 'WhatsApp', 'contactId': 'k0', 'message': 'Texto de prueba'}]
    print('PASS título, bloqueo de adjuntos y envío de texto por WhatsApp.')
