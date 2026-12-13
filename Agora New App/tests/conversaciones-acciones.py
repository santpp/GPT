#!/usr/bin/env python3
# © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt.
"""Cabecera, acciones de chat y canales de la cuenta simulada con AGORA_TEST_CHAT_ACTIONS=1."""
import json
import os
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

BASE = os.environ.get('TEST_BASE_URL', 'http://127.0.0.1:8090')
OUT = os.environ.get('SCREENSHOT_DIR')
PHOTO = 'https://scontent.example.fbcdn.net/agora-test-avatar.svg'
SVG = '<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32"><rect width="32" height="32" fill="#683865"/><circle cx="16" cy="12" r="6" fill="#fff"/><path d="M5 32a11 11 0 0 1 22 0" fill="#fff"/></svg>'


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH', '/opt/pw-browsers/chromium'), args=['--no-sandbox'])
    for width in (390, 1366):
        context = browser.new_context(viewport={'width': width, 'height': 850}, service_workers='block',
                                      is_mobile=width == 390, has_touch=width == 390, reduced_motion='reduce')
        csrf = context.request.get(BASE + '/api/session/csrf').json()['csrf']
        response = context.request.post(BASE + '/api/login', headers={'X-CSRF-Token': csrf},
                                        data={'correo': 'admin.asocim@agora.test', 'clave': 'Agora-Pruebas-2026!'})
        assert response.ok, response.text()
        me = context.request.get(BASE + '/api/me').json()
        workspace = me['activeTenantId']
        tour_key = f'agora.tutorial.{me["user"]["id"]}.bandeja'
        context.add_init_script(f"localStorage.setItem({json.dumps(tour_key)}, '1');"
                                f"localStorage.setItem({json.dumps(tour_key.replace('.bandeja', '.contactos'))}, '1');"
                                f"localStorage.setItem({json.dumps(tour_key.replace('.bandeja', '.contactos.directorio.2.46.45'))}, '1');"
                                "localStorage.setItem('agora.tutorial.auto', '1');")
        context.route(PHOTO, lambda route: route.fulfill(content_type='image/svg+xml', body=SVG))
        page = context.new_page()
        page.goto(BASE + '/bandeja')
        page.locator('#ag-entrada').wait_for(state='hidden', timeout=25000)
        inbox_photo = page.locator('[data-live-id="c0"] .contact-avatar.has-photo img')
        expect(inbox_photo).to_have_attribute('src', PHOTO, timeout=15000)
        expect(inbox_photo).to_have_attribute('loading', 'lazy')
        if OUT and width == 390:
            Path(OUT).mkdir(parents=True, exist_ok=True)
            page.screenshot(path=str(Path(OUT) / 'lista-conversaciones.png'))
        page.locator('[data-live-id="c0"]').click()
        tour = page.get_by_role('dialog', name='Tutorial', exact=True)
        expect(tour.get_by_role('heading', name='Más acciones en el chat')).to_be_visible(timeout=15000)
        expect(page.locator('#live-bubbles .bubble').first).to_be_visible(timeout=15000)
        page.wait_for_function("""() => {
            const highlight = document.querySelector('#ag-tour .tour-hueco').getBoundingClientRect();
            const button = document.querySelector('.live-chat-more summary').getBoundingClientRect();
            return Math.abs(highlight.top + 6 - button.top) < 1;
        }""")
        if OUT and width == 390:
            Path(OUT).mkdir(parents=True, exist_ok=True)
            page.screenshot(path=str(Path(OUT) / 'tutorial.png'))
        tour.get_by_role('button', name='Siguiente').click()
        expect(tour.get_by_role('heading', name='Plantillas de WhatsApp')).to_be_visible()
        tour.get_by_role('button', name='Siguiente').click()
        expect(tour.get_by_role('heading', name='Atajos del contacto')).to_be_visible()
        tour.get_by_role('button', name='Terminar').click()
        expect(tour).to_be_hidden()
        header = page.locator('.live-chat-header')
        expect(header.get_by_role('heading', name='Lucía Fernández')).to_be_visible(timeout=20000)
        expect(header.locator('.live-chat-avatar img')).to_have_attribute('src', PHOTO, timeout=15000)
        expect(header.locator('.live-chat-avatar img')).to_have_attribute('referrerpolicy', 'no-referrer')
        expect(header.locator('#live-call')).to_have_attribute('href', 'tel:+584140000000')
        expect(header.get_by_role('button', name='Videollamada')).to_be_visible()
        assert header.locator('button[id]').evaluate_all('(buttons) => buttons.map(button => button.id)') == [
            'live-back', 'live-tags-shortcut', 'live-focus', 'live-contact-toggle']
        focus = header.locator('#live-focus')
        if width == 390:
            expect(focus).to_be_hidden()
        else:
            expect(focus).to_be_visible()
            focus.click()
            expect(focus).to_have_attribute('aria-pressed', 'true')
            focus.click()
            expect(focus).to_have_attribute('aria-pressed', 'false')
        channel = page.locator('.channel-current')
        template = page.locator('#live-template-toggle')
        more = page.locator('.live-chat-more summary')
        expect(channel).to_be_visible()
        hint = page.locator('#live-window-hint')
        expect(hint).to_contain_text('plantilla aprobada')
        expect(hint).to_contain_text('cuando la persona te responda por WhatsApp')
        assert template.bounding_box()['x'] < channel.bounding_box()['x'] < more.bounding_box()['x']
        template.click()
        expect(page.locator('#tpl-close')).to_be_visible()
        page.locator('#tpl-close').click()
        expect(template).to_be_visible()
        if width == 390:
            assert channel.bounding_box()['height'] >= 44
            page.set_viewport_size({'width': 320, 'height': 820})
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
            page.set_viewport_size({'width': 390, 'height': 850})
        channel.click()
        expect(page.locator('.channel-list')).to_be_visible()
        expect(page.locator('.channel-list [data-channel="SMS"]')).to_have_count(0)
        expect(page.locator('#live-channel-filters').get_by_text('SMS', exact=True)).to_have_count(0)
        page.locator('.channel-list [data-channel="Email"]').click()
        expect(template).to_be_hidden()
        expect(hint).to_be_hidden()
        for key, label in [('IG', 'Instagram'), ('FB', 'Messenger')]:
            channel.click()
            page.locator(f'.channel-list [data-channel="{key}"]').click()
            expect(hint).to_contain_text(f'la persona tiene que escribirte de nuevo por {label}')
            expect(hint).not_to_contain_text('plantilla')
        channel.click()
        page.locator('.channel-list [data-channel="WhatsApp"]').click()
        expect(template).to_be_visible()

        more.click()
        actions = page.locator('.live-chat-more-actions')
        expect(actions.get_by_role('button', name='¿Venta ganada?', exact=False)).to_be_visible()
        expect(actions.get_by_role('button', name='Lead perdido', exact=False)).to_be_visible()
        expect(actions.get_by_role('button', name='Recordatorio de seguimiento')).to_be_visible()
        if OUT:
            Path(OUT).mkdir(parents=True, exist_ok=True)
            expect(page.locator('#toast.on')).to_have_count(0)
            page.screenshot(path=str(Path(OUT) / f'conversaciones-{"movil" if width == 390 else "web"}.png'))
        actions.get_by_role('button', name='Notas del contacto').click()
        expect(page.locator('#live-note-body')).to_be_focused(timeout=15000)
        page.locator('#live-profile-close').click()
        expect(page.locator('#live-contact-toggle')).to_have_attribute('aria-expanded', 'false')
        header.get_by_role('button', name='Etiquetas del contacto').click()
        expect(page.locator('#live-new-tag')).to_be_focused(timeout=15000)
        page.locator('#live-edit-cancel').click()
        page.locator('#live-profile-close').click()

        sms = context.request.post(BASE + f'/api/workspace/send?connectionId={workspace}&conversationId=c0',
                                   headers={'X-CSRF-Token': me.get('csrf', csrf), 'X-Workspace-ID': str(workspace)},
                                   data={'channel': 'SMS', 'message': 'Mensaje de prueba', 'requestId': 'sms-no-disponible'})
        assert sms.status == 422 and sms.json().get('code') == 'unsupported_channel', sms.text()

        header.get_by_role('button', name='Volver a conversaciones').click()
        page.locator('[data-live-id="c1"]').click()
        expect(tour).to_be_hidden()
        expect(header.locator('.live-chat-avatar > span').first).to_have_text('MO')
        expect(header.locator('.live-chat-avatar img')).to_have_count(0)
        page.goto(BASE + '/contactos')
        page.locator('#ag-entrada').wait_for(state='hidden', timeout=25000)
        search = page.get_by_role('searchbox', name='Buscar contactos')
        search.fill('Lucía Fernández')
        contact_photo = page.locator('[data-contact="k0"] .contact-avatar.has-photo img')
        expect(contact_photo).to_have_attribute('src', PHOTO, timeout=20000)
        expect(contact_photo).to_have_attribute('loading', 'lazy')
        if OUT and width == 390:
            page.screenshot(path=str(Path(OUT) / 'lista-contactos.png'))
        search.fill('Marcos Ortega')
        expect(page.locator('[data-contact="k1"] .contact-avatar > span')).to_have_text('MO', timeout=20000)

print('Conversaciones móvil y escritorio: foto e iniciales, cabecera, etiquetas, notas, menú y SMS desactivado.')
