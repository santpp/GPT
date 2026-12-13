#!/usr/bin/env python3
# © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt.
"""Seguimiento en escritorio, directorio móvil y alcance del ejecutivo."""
from datetime import datetime, timedelta, timezone
import json
import os
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

BASE = os.environ.get('TEST_BASE_URL', 'http://127.0.0.1:8090')
OUT = os.environ.get('SCREENSHOT_DIR')


def entrar(context, user):
    csrf = context.request.get(BASE + '/api/session/csrf').json()['csrf']
    result = context.request.post(BASE + '/api/login', headers={'X-CSRF-Token': csrf},
                                  data={'correo': user, 'clave': 'Agora-Pruebas-2026!'})
    assert result.ok, result.text()
    me = context.request.get(BASE + '/api/me').json()
    key = f'agora.tutorial.{me["user"]["id"]}.contactos'
    context.add_init_script(f"localStorage.setItem({json.dumps(key)}, '1');"
                            "localStorage.setItem('agora.tutorial.auto', '1');")
    return me['activeTenantId'], {'X-CSRF-Token': me.get('csrf', csrf), 'X-Workspace-ID': str(me['activeTenantId'])}


def captura(page, name):
    if OUT:
        Path(OUT).mkdir(parents=True, exist_ok=True)
        page.screenshot(path=str(Path(OUT) / name), animations='disabled')


def abrir(page, ruta):
    page.goto(BASE + ruta)
    page.locator('#ag-entrada').wait_for(state='hidden', timeout=25000)


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH', '/opt/pw-browsers/chromium'), args=['--no-sandbox'])
    mobile = browser.new_context(viewport={'width': 390, 'height': 850}, is_mobile=True, has_touch=True,
                                 service_workers='block', reduced_motion='reduce')
    ws, headers = entrar(mobile, 'ejecutivo1.asocim@agora.test')
    directory = BASE + f'/api/workspace/contacts?connectionId={ws}'
    scope = mobile.request.get(directory, headers=headers).json()
    assert scope['restricted'] is True
    assert {row['assignedTo'] for row in scope['items']} == {'u-paola'}, scope['items']
    foreign = mobile.request.get(directory + '&query=Marcos&seguimiento=1', headers=headers)
    assert foreign.json()['canViewUnassigned'] is False
    assert foreign.ok and all(row['assignedTo'] == 'u-paola' and row['id'] != 'k1' for row in foreign.json()['items'])
    mobile.request.get(BASE + f'/api/workspace/inbox?connectionId={ws}', headers=headers)
    reminder_endpoint = BASE + f'/api/workspace/reminders?connectionId={ws}&conversationId=c0'
    scheduled = mobile.request.post(reminder_endpoint, headers=headers, data={
        'at': (datetime.now(timezone.utc) + timedelta(days=2)).replace(microsecond=0).isoformat(),
        'nota': 'Seguimiento de prueba',
    })
    assert scheduled.ok, scheduled.text()
    try:
        page = mobile.new_page()
        abrir(page, '/contactos')
        tour = page.get_by_role('dialog', name='Tutorial', exact=True)
        expect(tour.get_by_role('heading', name='Ver más datos en móvil')).to_be_visible(timeout=20000)
        captura(page, 'tutorial-contactos.png')
        tour.get_by_role('button', name='Terminar').click()
        row = page.locator('[data-contact="k0"]')
        expect(row).to_be_visible()
        expect(page.locator('[data-contact="k1"]')).to_have_count(0)
        expect(page.locator('.contact-follow-heading')).to_be_hidden()
        expect(row.locator('.contact-row-extra')).to_be_hidden()
        page.get_by_text('Ver más datos', exact=True).click()
        expect(row.locator('.contact-row-extra')).to_be_visible()
        expect(row.locator('.contact-row-extra')).to_contain_text('Paola Rojas')
        expect(row.locator('.record-row-tags .tag').first).to_be_visible()
        expect(page.locator('#toast.on')).to_have_count(0)
        captura(page, 'contactos-movil.png')
        page.set_viewport_size({'width': 320, 'height': 820})
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        row.click()
        expect(page.locator('#contact-record h2')).to_have_text('Lucía Fernández', timeout=15000)
        page.locator('#record-back').click()
        expect(row).to_be_visible()
        expect(row.locator('.contact-row-extra')).to_be_visible()
        expect(tour).to_be_hidden()

        admin = browser.new_context(viewport={'width': 1366, 'height': 900}, service_workers='block', reduced_motion='reduce')
        entrar(admin, 'admin.asocim@agora.test')
        web = admin.new_page()
        abrir(web, '/contactos')
        guide = web.get_by_role('dialog', name='Tutorial', exact=True)
        expect(guide.get_by_role('heading', name='Seguimiento en escritorio')).to_be_visible(timeout=20000)
        guide.get_by_role('button', name='Siguiente').click()
        expect(guide.get_by_role('heading', name='Datos de seguimiento')).to_be_visible()
        guide.get_by_role('button', name='Terminar').click()
        expect(web.locator('.contact-follow-heading')).to_contain_text('Próximo recordatorio')
        expect(web.get_by_text('Ver más datos', exact=True)).to_be_hidden()
        web.get_by_role('button', name='Con seguimiento', exact=True).click()
        contact = web.locator('[data-contact="k0"]')
        expect(contact).to_be_visible()
        expect(contact.locator('.contact-stage')).to_have_text('Lead nuevo')
        expect(contact.locator('.contact-follow-cell').nth(1)).not_to_have_text('—')
        expect(web.locator('[data-contact="k1"]')).to_have_count(0)
        expect(web.locator('#toast.on')).to_have_count(0)
        captura(web, 'contactos-seguimiento.png')
        web.locator('[data-contact-filter=""]').click()
        expect(web.locator('[data-contact="k1"]')).to_be_visible()
        web.get_by_role('button', name='Sin asignar', exact=True).click()
        expect(web.locator('[data-contact="k3"]')).to_be_visible()
        expect(contact).to_have_count(0)
        web.locator('[data-contact-filter=""]').click()
        expect(contact).to_be_visible()
        expect(web.locator('#toast.on')).to_have_count(0)
        captura(web, 'contactos-escritorio.png')
    finally:
        mobile.request.delete(reminder_endpoint, headers=headers)

print('Contactos: seguimiento, filtros, directorio móvil, tutorial y permiso de asignación verificados.')
