#!/usr/bin/env python3
# © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt.
"""El historial se actualiza aunque el envío de una respuesta siga esperando al canal."""
import os
import re
from playwright.sync_api import expect, sync_playwright

BASE = os.environ.get('TEST_BASE_URL', 'http://127.0.0.1:8090')


with sync_playwright() as pw:
    navegador = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH', '/usr/bin/chromium'), args=['--no-sandbox'])
    ctx = navegador.new_context(viewport={'width': 1280, 'height': 820}, service_workers='block', reduced_motion='reduce')
    csrf = ctx.request.get(BASE + '/api/session/csrf').json()['csrf']
    login = ctx.request.post(BASE + '/api/login', headers={'X-CSRF-Token': csrf},
                             data={'correo': 'ejecutivo1.asocim@agora.test', 'clave': 'Agora-Pruebas-2026!'})
    assert login.ok, login.text()
    ctx.add_init_script("localStorage.setItem('agora.instalar.no','1');")
    pagina = ctx.new_page()
    fecha = '2026-12-15T12:05:00Z'
    chat = dict(id='chat-prueba', contactId='contacto-prueba', contactName='Contacto de prueba',
                lastMessageDate=fecha, lastMessageBody='Mensaje inicial', unreadCount=0, lastMessageType='TYPE_WHATSAPP')
    historial = [dict(id='inicio', direction='inbound', body='Mensaje inicial', dateAdded=fecha, messageType='TYPE_WHATSAPP')]
    pendientes = []
    sondeos = []

    def canal(route):
        endpoint = route.request.url.split('/workspace/')[1].split('?', 1)[0]
        if endpoint == 'send':
            pendientes.append(route)
            return
        if endpoint == 'inbox':
            respuesta = dict(items=[chat], total=1, limit=20)
        elif endpoint == 'messages':
            if 'vivo=1' in route.request.url:
                sondeos.append(route.request.url)
            respuesta = dict(items=historial, hasMore=False)
        elif endpoint == 'pulse':
            respuesta = dict(token='sin-cambios-en-el-indice', unread=0, intervalSeconds=10)
        elif endpoint == 'contact':
            respuesta = dict(contact=dict(id=chat['contactId'], name=chat['contactName'], tags=[], customFields=[]), fields=[])
        else:
            respuesta = dict(items=[])
        route.fulfill(json=respuesta)

    rutas = 'inbox|messages|pulse|send|contact|activity|opportunities|contact-fields'
    pagina.route(re.compile(r'/api/workspace/(?:'+rutas+r')(?:\?|$)'), canal)
    pagina.goto(BASE + '/bandeja')
    pagina.locator('[data-live-id="chat-prueba"]').click(timeout=15000)
    expect(pagina.get_by_text('Mensaje inicial', exact=True).last).to_be_visible()
    texto = pagina.locator('#live-reply')
    texto.fill('Respuesta de prueba')
    texto.press('Enter')
    expect(pagina.locator('#live-send-status')).to_have_text('Enviando…')
    historial.append(dict(id='entrada', direction='inbound', body='Respuesta entrante', dateAdded=fecha, messageType='TYPE_WHATSAPP'))
    expect(pagina.locator('#live-bubbles')).to_contain_text('Respuesta entrante', timeout=6500)
    assert len(pendientes) == 1 and sondeos
    expect(pagina.locator('#live-send-status')).to_have_text('Enviando…')
    pendientes.pop().fulfill(json=dict(state='accepted', messageId='salida', deliveryStatus='pending'))
    expect(pagina.locator('[data-mid="salida"]')).to_contain_text('En cola del canal')
    expect(pagina.locator('#live-send-status')).to_have_text('Mensaje aceptado por el canal.')
    historial.append(dict(id='salida', direction='outbound', body='Respuesta de prueba', dateAdded=fecha,
                          messageType='TYPE_WHATSAPP', status='delivered'))
    expect(pagina.locator('[data-mid="salida"]')).to_contain_text('Entregado', timeout=6500)
    expect(pagina.locator('[data-mid="salida"]')).to_have_count(1)
    print('PASS llegada con el envío en curso, estado de cola y confirmación de entrega sin duplicados')
    navegador.close()
