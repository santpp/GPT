#!/usr/bin/env python3
# © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt.
"""Recordatorios en Bandeja con conversaciones de la cuenta simulada."""
from datetime import datetime, timedelta, timezone
import os
import re
from pathlib import Path
import time
import uuid

from playwright.sync_api import expect, sync_playwright

base = os.environ.get('TEST_BASE_URL', 'http://127.0.0.1:8090')

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH', '/opt/pw-browsers/chromium'), args=['--no-sandbox'])
    context = browser.new_context(viewport={'width': 390, 'height': 850}, timezone_id='America/Panama', service_workers='block')
    csrf = context.request.get(base + '/api/session/csrf').json()['csrf']
    login = context.request.post(base + '/api/login', headers={'X-CSRF-Token': csrf},
                                 data={'correo': 'ejecutivo1.asocim@agora.test', 'clave': 'Agora-Pruebas-2026!'})
    assert login.ok, login.text()
    me = context.request.get(base + '/api/me').json()
    ws = me['activeTenantId']
    headers = {'X-CSRF-Token': me.get('csrf', csrf), 'X-Workspace-ID': str(ws)}
    endpoint = base + f'/api/workspace/reminders?connectionId={ws}&conversationId='
    tasks_url = base + '/api/workspace/tareas'
    inbox_url = base + f'/api/workspace/inbox?connectionId={ws}'
    at = (datetime.now(timezone.utc) + timedelta(days=1)).replace(microsecond=0)

    def reminder_tasks():
        return [task for task in context.request.get(tasks_url, headers=headers).json()['items']
                if task.get('origen') == 'recordatorio' and task.get('conversationId') == 'c0']

    page = context.new_page()
    page.goto(base + '/bandeja')
    page.locator('#ag-entrada').wait_for(state='hidden', timeout=25000)
    conversation = page.locator('[data-live-id="c0"]')
    conversation.click()
    cleared = context.request.delete(endpoint + 'c0', headers=headers)
    assert cleared.ok, cleared.text()
    page.reload()
    conversation.click()
    page.locator('#live-mas').click()
    page.locator('#live-recordar').click()
    form = page.locator('#rec-form')
    form.get_by_role('button', name='Mañana').click()
    form.locator('[name=nota]').fill('Confirmar el cupo con el representante')
    form.get_by_role('button', name='Poner el recordatorio').click()
    due_dialog = page.get_by_role('heading', name='Tienes un seguimiento pendiente')
    expect(form).to_be_hidden()
    expect(due_dialog).to_be_hidden()
    task, = reminder_tasks()
    assert task['hora'] == '10:00' and task['estado'] == 'pendiente', task
    foreign = context.request.post(endpoint + 'c1', headers=headers, data={'at': at.isoformat(), 'nota': ''})
    assert foreign.status == 404, foreign.text()
    invalid = context.request.post(endpoint + 'c0', headers=headers, data={'at': '2027-02-31T12:00', 'nota': ''})
    assert invalid.status == 422, invalid.text()
    inbox = context.request.get(inbox_url, headers=headers).json()
    assert inbox['reminders']['c0']['nota'] == 'Confirmar el cupo con el representante', inbox

    due = datetime.fromisoformat(inbox['reminders']['c0']['at'])
    page.clock.install(time=due - timedelta(seconds=30))
    page.reload()
    conversation.click()
    expect(page.locator('#live-recordar')).to_have_class(re.compile(r'\bon\b'))
    expect(due_dialog).to_be_hidden()
    page.clock.fast_forward(31_000)
    expect(due_dialog).to_be_visible()
    expect(page.locator('#dialog-content')).to_contain_text('Confirmar el cupo con el representante')
    if out := os.environ.get('SCREENSHOT_DIR'):
        Path(out).mkdir(parents=True, exist_ok=True)
        page.screenshot(path=str(Path(out) / 'recordatorio-pendiente.png'))
    page.get_by_role('button', name='Reprogramar').click()
    form.get_by_role('button', name='Mañana').click()
    form.locator('[name=nota]').fill('Coordinar la llamada')
    form.get_by_role('button', name='Guardar el recordatorio').click()
    expect(form).to_be_hidden()
    edited, = reminder_tasks()
    assert edited['id'] == task['id'] and edited['detalle'] == 'Coordinar la llamada', edited

    page.locator('#live-mas').click()
    page.locator('#live-recordar').click()
    expect(form.locator('[name=nota]')).to_have_value('Coordinar la llamada')
    form.get_by_role('button', name='Quitar').click()
    expect(form).to_be_hidden()
    assert reminder_tasks() == []
    assert 'c0' not in context.request.get(inbox_url, headers=headers).json()['reminders']

    saved = context.request.post(endpoint + 'c0', headers=headers, data={'at': at.isoformat(), 'nota': 'Seguimiento final'})
    assert saved.ok, saved.text()
    page.close()

    def let_quota_recover(action):
        for _ in range(4):
            response = action()
            if response.status != 429:
                return response
            delay = response.headers.get('retry-after') or response.json().get('retryAfter') or 1
            time.sleep(int(delay) + 0.1)
        return response

    message = {'requestId': str(uuid.uuid4()), 'channel': 'WhatsApp',
               'message': 'Hola, te escribo para confirmar el cupo.'}
    sent = let_quota_recover(lambda: context.request.post(
        base + f'/api/workspace/send?connectionId={ws}&conversationId=c0', headers=headers, data=message))
    assert sent.ok, sent.text()
    history = let_quota_recover(lambda: context.request.get(
        base + f'/api/workspace/messages?connectionId={ws}&conversationId=c0&refresh=1', headers=headers))
    assert history.ok and history.json()['reminder'] is None, history.text()
    completed, = reminder_tasks()
    assert completed['estado'] == 'hecha', completed
    assert 'c0' not in context.request.get(inbox_url, headers=headers).json()['reminders']
    print('PASS guardar, editar, quitar, reapertura, zona horaria, permisos y completar al responder.')
