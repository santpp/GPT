#!/usr/bin/env python3
# © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt.
"""Conversaciones y Venta ganada → convenio ASOCIM, con la cuenta simulada."""
import os
import shlex
import subprocess
from datetime import date
from uuid import uuid4

from playwright.sync_api import expect, sync_playwright

BASE = os.environ.get('TEST_BASE_URL', 'http://127.0.0.1:8090')
DB = shlex.split(os.environ['TEST_DB_CMD'])
RENAMED = 'Petronila Sinforosa del Carmen Valles'
NOTE = 'Primera cuota acordada.\nEntrega el comprobante en recepción.'


def api(http, path, body=None, *, method=None, workspace=None):
    headers = {'X-CSRF-Token': http.get(BASE + '/api/session/csrf').json()['csrf']} if body is not None else {}
    if workspace is not None:
        headers['X-Workspace-ID'] = str(workspace)
    result = http.fetch(BASE + '/api/' + path, method=method or ('POST' if body is not None else 'GET'),
                        headers=headers, data=body)
    assert result.ok, (path, result.status, result.text()[:300])
    return result


def reset_burst(tenant):
    subprocess.run(DB, input=f'UPDATE ghl_sync_state SET rate_window_count=0,request_not_before=0 WHERE connection_id={int(tenant)};',
                   text=True, check=True)


def opportunity(fake, contact):
    result = fake.post('/opportunities/', data={'name': 'Piloto ' + uuid4().hex, 'contactId': contact['id'],
                       'locationId': contact['locationId'], 'pipelineId': 'p1', 'pipelineStageId': 's1',
                       'assignedTo': 'u-paola', 'status': 'open'})
    assert result.ok, result.text()
    return result.json()['opportunity']['id']


with sync_playwright() as pw:
    fake = pw.request.new_context(base_url='http://127.0.0.1:8099',
                                  extra_http_headers={'Authorization': 'Bearer pit-prueba', 'Version': '2021-07-28'})
    owner = pw.request.new_context()
    api(owner, 'login', {'correo': 'duena@example.test', 'clave': 'Clave-Local-2026!'})
    browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH', '/usr/bin/chromium'), args=['--no-sandbox'])
    old = fake.get('/contacts/k0').json()['contact']
    settings = None
    ids = []
    try:
        for width in (390, 1366):
            context = browser.new_context(viewport={'width': width, 'height': 850}, service_workers='block',
                                          is_mobile=width == 390, has_touch=width == 390, reduced_motion='reduce')
            http = context.request
            login = api(http, 'login', {'correo': 'ejecutivo1.asocim@agora.test', 'clave': 'Agora-Pruebas-2026!'}).json()
            tenant = login['activeTenantId']
            reset_burst(tenant)
            if settings is None:
                settings = api(owner, f'agency/accounts/modulos?id={tenant}').json()
                api(owner, 'agency/accounts/modulos', {'id': tenant, 'apagados': [m for m in settings['apagados'] if m != 'convenios'],
                                                      'plantilla': {'id': 'asocim', 'datos': {}}}, method='PUT')
            page = context.new_page()
            page.set_default_timeout(12000)
            page.goto(BASE + '/bandeja')
            row = page.locator('[data-live-id="c0"]')
            if width == 1366:
                expect(row).to_contain_text(RENAMED)
            row.click()
            expect(page.locator('#live-bubbles .bubble').first).to_be_visible()
            channel = page.locator('.channel-current')
            email = page.locator('.channel-list [data-channel="Email"]')
            for _ in range(3):
                if not email.is_visible():
                    channel.click()
                if email.is_visible():
                    email.click()
                    break
            expect(page.locator('#live-subject')).to_be_visible()
            reply = page.locator('#live-reply')
            reply.fill('Piloto ' + str(width))
            reply.press('Shift+Enter')
            expect(reply).to_have_value('Piloto ' + str(width) + '\n')
            reply.press('End')
            reply.press('Enter')  # Required email subject prevents the submission.
            expect(reply).to_have_value('Piloto ' + str(width) + '\n')
            page.locator('#live-subject').fill('Piloto Ágora')
            reply.dispatch_event('keydown', {'key': 'Enter', 'isComposing': True})
            expect(reply).to_have_value('Piloto ' + str(width) + '\n')
            with page.expect_response(lambda r: '/api/workspace/send?' in r.url) as sent:
                reply.press('Enter')
            assert sent.value.ok, sent.value.text()
            assert sent.value.request.post_data_json['message'].strip() == 'Piloto ' + str(width)
            expect(reply).to_have_value('')
            print(f'PASS Enter, Shift+Enter, asunto requerido y composición a {width}px')

            if width == 390:
                reset_burst(tenant)
                op = opportunity(fake, old)
                page.evaluate('(op) => window.agoraVentaGanada(op)', op)
                sale = page.locator('.vg-form')
                sale.locator('[name=nombre]').fill(RENAMED)
                expect(sale.locator('[name=actualizarNombreContacto]')).to_be_checked()
                sale.locator('[name=documento]').fill('V-12345678')
                sale.locator('[name=correo]').fill('lucia.piloto@ejemplo.test')
                sale.locator('[data-siguiente]').click()
                sale.locator('[name=cobro][value=recurrente]').check()
                sale.locator('[name=monto]').fill('125')
                sale.locator('[name=moneda]').select_option('USD')
                sale.locator('[name=frecuencia]').select_option('mensual')
                sale.locator('[name=cuotas]').fill('6')
                start = f'{date.today().year + 2}-02-01'
                sale.locator('[name=fechaInicio]').fill(start)
                sale.locator('[data-siguiente]').click()
                sale.locator('[name=notas]').fill('Solo para el equipo')
                sale.locator('[name=observacionesConvenio]').fill(NOTE)
                sale.locator('[data-siguiente]').click()
                with page.expect_response(lambda r: r.url.endswith('/api/workspace/ventas') and r.request.method == 'POST') as saved:
                    sale.locator('[data-guardar]').click()
                result = saved.value.json()
                assert saved.value.ok, result
                ids.append(result['venta']['id'])
                assert result['venta']['observacionesConvenio'] == NOTE
                assert result['contactoActualizado']['name'] == RENAMED
                assert fake.get('/contacts/k0').json()['contact']['lastName'] == 'Sinforosa del Carmen Valles'
                expect(page.locator('.live-chat-identity h2')).to_have_text(RENAMED)
                expect(row).to_contain_text(RENAMED)
                page.locator('[data-ok]').click()
                contract = page.locator('.ct-venta')
                expect(contract.locator('[name=nombre]')).to_have_value(RENAMED)
                expect(contract.locator('[name=cedula]')).to_have_value('V-12345678')
                expect(contract.locator('[name=observaciones]')).to_have_value(NOTE)
                expect(contract.locator('[name=anio]')).to_have_value(start[:4])
                expect(contract.locator('[name=mes]')).to_have_value('2')
                expect(contract.locator('[name=meses]')).to_have_value('6')
                expect(contract.locator('[name=cuota]')).to_have_value('125')
                with page.expect_response(lambda r: r.url.endswith('/api/contratos') and r.request.method == 'POST') as created:
                    contract.locator('[type=submit]').click()
                assert created.value.ok, created.value.text()
                uid = created.value.json()['uid']
                ids.append(uid)
                detail = api(http, f'contratos/{uid}', workspace=tenant).json()
                assert detail['observaciones'] == NOTE and detail['venta'] == ids[0]
                pdf = api(http, f'contratos/{uid}/pdf/previa', workspace=tenant).body()
                text = subprocess.check_output(['pdftotext', '-layout', '-', '-'], input=pdf).decode()
                assert all(line in text for line in NOTE.splitlines()) and 'Solo para el equipo' not in text
                print('PASS nombre en la cuenta y en el chat, datos de la venta y observación en el PDF')

                reset_burst(tenant)
                sale_body = saved.value.request.post_data_json
                representative = {**sale_body, 'oportunidadId': opportunity(fake, old),
                                  'cliente': {**sale_body['cliente'], 'nombre': 'Representante de prueba'},
                                  'actualizarNombreContacto': False}
                result = api(http, 'workspace/ventas', representative, workspace=tenant).json()
                ids.append(result['venta']['id'])
                assert result['venta']['cliente']['nombre'] == 'Representante de prueba'
                assert 'contactoActualizado' not in result
                assert fake.get('/contacts/k0').json()['contact']['lastName'] == 'Sinforosa del Carmen Valles'
                print('PASS el titular distinto queda en la venta y se conserva la ficha del contacto')

                # Closing an opportunity already assigned to the seller does not grant edit rights over another person's contact.
                other = fake.get('/contacts/k1').json()['contact']
                other_op = opportunity(fake, other)
                data = api(http, f'workspace/ventas/contexto?oportunidadId={other_op}', workspace=tenant).json()
                assert data['puedeRenombrarContacto'] is False
                result = api(http, 'workspace/ventas', {**sale_body, 'oportunidadId': other_op, 'contactoId': other['id']},
                             workspace=tenant).json()
                ids.append(result['venta']['id'])
                assert 'contactoActualizado' not in result and 'Tu acceso' in result['aviso']
                assert fake.get('/contacts/k1').json()['contact']['lastName'] == other['lastName']
                print('PASS el permiso de cerrar la oportunidad no permite renombrar una ficha ajena')
            context.close()
    finally:
        if ids:
            id_list = ','.join("'" + uid + "'" for uid in ids if uid.isalnum())
            subprocess.run(DB, input=f'DELETE FROM agora_signatures WHERE contract_uid IN ({id_list});'
                           f'DELETE FROM agora_records WHERE uid IN ({id_list});', text=True, check=True)
        if settings is not None:
            api(owner, 'agency/accounts/modulos', {'id': tenant, 'apagados': settings['apagados'],
                                                  'plantilla': settings['plantilla']}, method='PUT')
        fake.put('/contacts/k0', data={key: old[key] for key in ('firstName', 'lastName')})
        if settings is not None:
            subprocess.run(DB, input=f"DELETE FROM contact_profile_cache WHERE connection_id={int(tenant)} AND contact_id='k0';",
                           text=True, check=True)
