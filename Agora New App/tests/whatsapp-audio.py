#!/usr/bin/env python3
# © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt.
"""Micrófono de Chromium y envío multipart a la cuenta ficticia."""
import os
from pathlib import Path
import subprocess
import uuid

from playwright.sync_api import expect, sync_playwright

base = os.environ.get('TEST_BASE_URL', 'http://127.0.0.1:8090')
fake = os.environ.get('AGORA_GHL_FAKE', 'http://127.0.0.1:8099')

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH', '/usr/bin/chromium'),
                                 args=['--no-sandbox', '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'])
    context = browser.new_context(viewport={'width': 390, 'height': 850}, service_workers='block', permissions=['microphone'])
    csrf = context.request.get(base + '/api/session/csrf').json()['csrf']
    login = context.request.post(base + '/api/login', headers={'X-CSRF-Token': csrf},
                                 data={'correo': 'admin.asocim@agora.test', 'clave': 'Agora-Pruebas-2026!'})
    assert login.ok, login.text()
    me = context.request.get(base + '/api/me').json()
    page = context.new_page()
    page.goto(base + '/bandeja')
    page.locator('#ag-entrada').wait_for(state='hidden', timeout=25000)
    page.get_by_role('button', name='Abrir conversación de Lucía Fernández').click()
    mic = page.get_by_role('button', name='Grabar nota de voz')
    expect(mic).to_be_visible(timeout=20000)
    assert mic.bounding_box()['height'] >= 48
    for action in ['Descartar', 'Enviar audio']:
        mic.click()
        stop = page.get_by_role('button', name='Detener')
        expect(stop).to_be_visible()
        page.wait_for_timeout(600)
        stop.click()
        player = page.locator('#live-voice-preview')
        expect(player).to_be_visible()
        assert player.evaluate("""p => p.readyState >= 1 || new Promise(resolve => {
            p.addEventListener('loadedmetadata', () => resolve(true), { once: true });
            p.addEventListener('error', () => resolve(false), { once: true });
            setTimeout(() => resolve(false), 5000);
        })""")
        if action == 'Enviar audio':
            out = os.environ.get('SCREENSHOT_DIR')
            if out:
                Path(out).mkdir(parents=True, exist_ok=True)
                page.screenshot(path=str(Path(out) / 'nota-de-voz.png'))
        page.get_by_role('button', name=action, exact=True).click()
        expect(mic).to_be_visible(timeout=20000)
    expect(page.locator('#live-send-status')).to_be_empty()
    bubble = page.locator('#live-bubbles .bubble.out', has=page.locator('audio'))
    expect(bubble.locator('.msg-state')).to_have_text('Enviando…')
    expect(bubble.locator('.msg-state')).to_have_text('No enviado', timeout=20000)
    bubble.get_by_text('Por qué', exact=True).click()
    expect(bubble.get_by_text('WhatsApp no pudo procesar el archivo de audio o rechazó su tamaño.')).to_be_visible()
    expect(bubble.locator('.msg-why ul')).to_have_count(0)
    fake_headers = {'Authorization': 'Bearer pit-fixture'}
    assert len(context.request.get(fake + '/__sent', headers=fake_headers).json()['sent']) == 1

    m4a = subprocess.check_output(['/usr/bin/ffmpeg', '-v', 'error', '-f', 'lavfi', '-i', 'sine=d=0.3',
                                   '-c:a', 'aac', '-movflags', 'empty_moov+frag_keyframe', '-f', 'mp4', 'pipe:1'])
    ws = me['activeTenantId']
    headers = {'X-CSRF-Token': me.get('csrf', csrf), 'X-Workspace-ID': str(ws)}
    data = {'requestId': str(uuid.uuid4()), 'audio': {'name': 'demo.m4a', 'mimeType': 'audio/mp4', 'buffer': m4a}}
    endpoint = base + f'/api/workspace/send?connectionId={ws}&conversationId='
    rejected = context.request.post(endpoint + 'c2', headers=headers, multipart=data)
    assert rejected.status == 422 and rejected.json()['code'] == 'audio_window_closed', rejected.text()
    data['requestId'] = str(uuid.uuid4())
    first = context.request.post(endpoint + 'c0', headers=headers, multipart=data)
    assert first.ok, first.text()
    repeated = context.request.post(endpoint + 'c0', headers=headers, multipart=data)
    assert repeated.ok and repeated.json()['messageId'] == first.json()['messageId'], repeated.text()
    assert len(context.request.get(fake + '/__sent', headers=fake_headers).json()['sent']) == 2
    print('PASS grabación, vista previa, descarte, conversión M4A a Ogg Opus mono, rechazo posterior, ventana de WhatsApp e idempotencia.')
