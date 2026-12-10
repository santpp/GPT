#!/usr/bin/env python3
# © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt.
"""Micrófono de Chromium y envío multipart a la cuenta ficticia."""
import os
from pathlib import Path
import subprocess
import time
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
    mic = page.get_by_role('button', name='Mensaje de Voz del Ejecutivo')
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
    endpoint = base + f'/api/workspace/send?connectionId={ws}&conversationId='

    def send_audio(conversation, data):
        for _ in range(3):
            response = context.request.post(endpoint + conversation, headers=headers, multipart=data)
            if response.status != 429:
                return response
            time.sleep(int(response.json()['retryAfter']) + 0.1)
        return response

    data = {'requestId': str(uuid.uuid4()), 'audio': {'name': 'demo.m4a', 'mimeType': 'audio/mp4', 'buffer': m4a}}
    rejected = send_audio('c2', data)
    assert rejected.status == 422 and rejected.json()['code'] == 'audio_window_closed', rejected.text()
    data['requestId'] = str(uuid.uuid4())
    first = send_audio('c0', data)
    assert first.ok, first.text()
    repeated = send_audio('c0', data)
    assert repeated.ok and repeated.json()['messageId'] == first.json()['messageId'], repeated.text()
    large_ogg = subprocess.check_output(['/usr/bin/ffmpeg', '-v', 'error', '-f', 'lavfi', '-i', 'sine=d=40',
                                         '-ac', '1', '-c:a', 'libopus', '-b:a', '128k', '-vbr', 'off', '-f', 'ogg', 'pipe:1'])
    assert 512_000 < len(large_ogg) < 1_500_000
    data = {'requestId': str(uuid.uuid4()), 'audio': {'name': 'demo.ogg', 'mimeType': 'audio/ogg', 'buffer': large_ogg}}
    compressed = send_audio('c0', data)
    assert compressed.ok, compressed.text()
    assert compressed.json()['audio']['name'] == 'Mensaje de Voz del Ejecutivo.ogg'
    assert len(context.request.get(fake + '/__sent', headers=fake_headers).json()['sent']) == 3
    long_webm = subprocess.check_output(['/usr/bin/ffmpeg', '-v', 'error', '-f', 'lavfi', '-i', 'sine=d=150',
                                          '-ac', '1', '-c:a', 'libopus', '-b:a', '16k', '-vbr', 'off', '-f', 'webm', 'pipe:1'])
    data = {'requestId': str(uuid.uuid4()), 'audio': {'name': 'demo.webm', 'mimeType': 'audio/webm', 'buffer': long_webm}}
    oversized = send_audio('c0', data)
    assert oversized.status == 422 and oversized.json()['code'] == 'audio_too_large', oversized.text()
    assert len(context.request.get(fake + '/__sent', headers=fake_headers).json()['sent']) == 3
    print('PASS grabación, vista previa, nombre, conversión M4A, compresión a 512 KB, rechazo por tamaño, ventana e idempotencia.')
