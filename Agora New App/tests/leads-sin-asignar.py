#!/usr/bin/env python3
# © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt.
"""Valida la cifra, el alcance y la preferencia del widget con la cuenta simulada."""
from datetime import datetime, timedelta, timezone
import os
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

BASE = os.environ.get('TEST_BASE_URL', 'http://127.0.0.1:8090')
TITLE = 'Leads entrantes sin asignar'
PREFS = BASE + '/api/workspace/preferencias?vista=g_comercial'
TODAY = datetime.now(timezone.utc).date()


def login(context, email):
    csrf = context.request.get(BASE + '/api/session/csrf').json()['csrf']
    response = context.request.post(BASE + '/api/login', headers={'X-CSRF-Token': csrf},
                                    data={'correo': email, 'clave': 'Agora-Pruebas-2026!'})
    assert response.ok, response.text()
    me = context.request.get(BASE + '/api/me').json()
    return {'X-CSRF-Token': me.get('csrf', csrf), 'X-Workspace-ID': str(me['activeTenantId'])}


def dashboard(context, headers, start):
    response = context.request.get(BASE + '/api/workspace/dashboard', headers=headers,
                                   params={'includeUnassigned': '1', 'tz': 'UTC', 'from': str(start), 'to': str(TODAY)})
    assert response.ok, response.text()
    return response.json()


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH', '/opt/pw-browsers/chromium'), args=['--no-sandbox'])
    admin = browser.new_context(viewport={'width': 390, 'height': 850}, service_workers='block', timezone_id='UTC')
    headers = login(admin, 'admin.asocim@agora.test')
    old = admin.request.get(PREFS, headers=headers).json()['mia']
    old_visibility = old['tarjetas'] if old else None
    try:
        # Una preferencia guardada antes de que existiera la nueva tarjeta.
        response = admin.request.put(PREFS, headers=headers, data={'tarjetas': ['conversaciones']})
        assert response.ok, response.text()
        page = admin.new_page()
        page.goto(BASE + '/comercial')
        card = page.locator('#dashboard-body .micro[data-tg-default="off"]').filter(has_text=TITLE)
        expect(card).to_have_count(1, timeout=25000)
        expect(card).to_be_hidden()
        editor = page.locator('[data-tg-editar]')
        editor.click()
        toggle = page.get_by_role('checkbox', name=TITLE, exact=True)
        expect(toggle).not_to_be_checked()
        toggle.check()
        page.locator('[data-tg-ok]').click()
        expect(card).to_be_visible(timeout=20000)
        expect(card.locator('.t-metric')).to_have_text('1')
        page.reload()
        expect(card).to_be_visible(timeout=25000)
        expect(card.locator('.t-metric')).to_have_text('1')
        expect(page.locator('#board-month .sk-wrap')).to_have_count(0, timeout=25000)
        page.locator('#ag-entrada').wait_for(state='hidden', timeout=25000)
        if out := os.environ.get('SCREENSHOT_DIR'):
            Path(out).mkdir(parents=True, exist_ok=True)
            card.scroll_into_view_if_needed()
            page.screenshot(path=str(Path(out) / 'leads-sin-asignar.png'), animations='disabled')
        editor.click()
        page.locator('[data-tg-def]').click()
        expect(page.locator('[data-tg-def]')).to_be_hidden(timeout=20000)
        expect(card).to_be_hidden()
        page.close()
        assert dashboard(admin, headers, TODAY - timedelta(days=1))['leads']['unassigned'] == 2
        member = browser.new_context(service_workers='block')
        restricted = dashboard(member, login(member, 'ejecutivo1.asocim@agora.test'), TODAY)
        assert restricted['restricted'] and restricted['leads']['unassigned'] is None, restricted
    finally:
        response = admin.request.put(PREFS, headers=headers, data={'tarjetas': old_visibility})
        assert response.ok, response.text()
    print('PASS widget oculto por defecto, activación persistente, restauración, período y alcance.')
