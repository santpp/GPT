#!/usr/bin/env python3
# © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt.
"""Contrato ASOCIM enviado por correo y por un disparador de firma simulado."""
import os
import shlex
import subprocess

from playwright.sync_api import expect, sync_playwright

BASE = os.environ.get('TEST_BASE_URL', 'http://127.0.0.1:8090')
FAKE = os.environ.get('TEST_FAKE_URL', 'http://127.0.0.1:8099')
DB = shlex.split(os.environ['TEST_DB_CMD'])
LOC = 'LOCasocim000000001'
ENDPOINT = f'https://services.leadconnectorhq.com/hooks/{LOC}/webhook-trigger/'
RUTA = 'agency/accounts/flujo-firma'


def request(http, path, body=None, method=None, workspace=None, status=200):
    headers = {'X-CSRF-Token': http.get(BASE + '/api/session/csrf').json()['csrf']} if body is not None else {}
    if workspace:
        headers['X-Workspace-ID'] = str(workspace)
    response = http.fetch(BASE + '/api/' + path, method=method or ('POST' if body is not None else 'GET'),
                          data=body, headers=headers)
    assert response.status == status, (path, response.status, response.text()[:230])
    return response.json()


def sql(statement):
    return subprocess.check_output(DB, input=statement, text=True)


with sync_playwright() as pw:
    account = pw.request.new_context()
    executive = pw.request.new_context()
    fake = pw.request.new_context(base_url=FAKE, extra_http_headers={
        'Authorization': 'Bearer pit-prueba', 'Version': '2021-07-28'})
    request(account, 'login', {'correo': 'duena@example.test', 'clave': 'Clave-Local-2026!'})
    login = request(executive, 'login', {'correo': 'ejecutivo1.asocim@agora.test', 'clave': 'Agora-Pruebas-2026!'})
    tenant = int(login['activeTenantId'])
    settings = request(account, f'agency/accounts/modulos?id={tenant}')
    previous = sql(f"SELECT HEX(data) FROM agora_settings WHERE tenant_id={tenant} AND setting_key='contratos.flujoFirma';").strip()
    ids = []

    def config(flow, url=''):
        return {'id': tenant, 'flujo': flow, 'disparador': url}

    def create(email='camila@ejemplo.test', linked=True, contact='k2'):
        cliente = {'contact_id': contact} if linked else {}
        body = {'cliente': {**cliente, 'nombre': 'Cliente de prueba', 'cedula': 'V-12345678', 'correo': email},
                'curso': {'mes_inicio': '2026-12', 'cuota_mensual': 100, 'meses': 3}}
        uid = request(executive, 'contratos', body, workspace=tenant)['uid']
        ids.append(uid)
        return uid

    def send(uid, action='enviar', status=200):
        sql(f'UPDATE ghl_sync_state SET rate_window_count=0,request_not_before=0 WHERE connection_id={tenant};')
        return request(executive, f'contratos/{uid}/{action}', {}, workspace=tenant, status=status)

    def deliveries():
        return fake.get('/__firma-solicitudes').json()['solicitudes']

    try:
        sql(f'UPDATE ghl_sync_state SET rate_window_count=0,request_not_before=0 WHERE connection_id={tenant};')
        request(account, 'agency/accounts/modulos', {'id': tenant, 'apagados': [m for m in settings['apagados'] if m != 'convenios'],
                'plantilla': {'id': 'asocim', 'datos': {}}}, 'PUT')
        request(executive, f'{RUTA}?id={tenant}', status=403)
        request(executive, RUTA, config('', ENDPOINT + 'firma-pruebas-0001'), status=403)
        sample_url = ENDPOINT + 'muestra-firma-pruebas'
        request(account, RUTA, config('', sample_url.replace(LOC, 'otra-cuenta')), status=422)
        request(account, RUTA, config('wf-borrador', ENDPOINT + 'firma-pruebas-0001'), 'PUT', status=422)
        request(account, RUTA, config('wf-bienvenida', ENDPOINT.replace(LOC, 'otra-cuenta') + 'firma-pruebas-0001'), 'PUT', status=422)
        browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH', '/usr/bin/chromium'), args=['--no-sandbox'])
        for width in (390, 1366):
            ctx = browser.new_context(storage_state=account.storage_state(), viewport={'width': width, 'height': 850},
                                      is_mobile=width == 390, has_touch=width == 390, service_workers='block')
            page = ctx.new_page()
            page.goto(f'{BASE}/agencia/subcuenta/{tenant}')
            button = page.locator('[data-acc-flujo-firma]')
            if width == 390:
                page.locator('[aria-controls=agency-section-sidebar]').click()
            button.click()
            form = page.locator('[data-flujo-firma]')
            expect(form.locator('[name=flujo]')).to_be_visible()
            assert form.locator('option[value=wf-borrador]').count() == 0
            if width == 390:
                sent = len(deliveries())
                form.locator('[name=disparador]').fill(sample_url)
                form.get_by_role('button', name='Enviar muestra para mapeo').click()
                expect(form.locator('[data-muestra-estado]')).to_contain_text('Muestra aceptada')
                sample = deliveries()[-1]
                assert len(deliveries()) == sent + 1 and sample['correo'] == 'muestra-firma@example.invalid'
                assert sample['enlace'] == 'https://example.invalid/firmar' and sample['eventoId'].startswith('muestra-')
                assert request(account, f'{RUTA}?id={tenant}')['flujo'] is None
                form.locator('[name=flujo]').select_option('wf-bienvenida')
                form.locator('[name=disparador]').fill(ENDPOINT + 'firma-pruebas-0001')
                with page.expect_response(lambda r: r.request.method == 'PUT' and '/api/' + RUTA in r.url) as reply:
                    form.get_by_role('button', name='Guardar automatización').click()
                assert reply.value.ok, reply.value.text()
                expect(form).to_be_hidden()
            else:
                expect(form.locator('[name=flujo]')).to_have_value('wf-bienvenida')
                expect(form.locator('[name=disparador]')).to_have_value('')
            ctx.close()
        browser.close()
        saved = request(account, f'{RUTA}?id={tenant}')
        request(account, RUTA, config('', ENDPOINT + 'rechazo-pruebas-0001'), status=424)
        assert saved['flujo'] == 'wf-bienvenida' and 'disparador' not in saved and 'cifrado' not in saved
        assert 'firma-pruebas-0001' not in sql(f"SELECT data FROM agora_settings WHERE tenant_id={tenant} AND setting_key='contratos.flujoFirma';")

        uid = create()
        result = send(uid)
        assert result['delivery'] == 'correo' and result['flujoFirma']['estado'] == 'aceptado', result
        event = deliveries()[-1]
        assert event['contratoId'] == uid and event['contactoId'] == 'k2'
        assert event['enlace'] == result['enlace'] and event['vence'] == result['vence']
        assert request(executive, f'contratos/{uid}', workspace=tenant)['ultimoFlujoFirma']['estado'] == 'aceptado'
        sent = len(deliveries())
        send(uid, status=409)
        assert len(deliveries()) == sent
        renewed = send(uid, 'enlace')
        assert renewed['enlace'] != result['enlace'] and deliveries()[-1]['eventoId'] != event['eventoId']

        before = len(deliveries())
        mismatch = send(create('representante@ejemplo.test'))
        assert mismatch['delivery'] == 'correo' and mismatch['flujoFirma']['estado'] == 'omitido', mismatch
        assert 'distinto' in mismatch['flujoFirma']['motivo'], mismatch
        missing = send(create('representante@ejemplo.test', contact='contacto-inexistente'))
        assert 'ya no está disponible' in missing['flujoFirma']['motivo'], missing
        other = fake.get('/contacts/k1').json()['contact']
        try:
            assert fake.put('/contacts/k1', data={'email': 'camila@ejemplo.test'}).ok
            repeated = send(create())
            assert 'varias fichas' in repeated['flujoFirma']['motivo'], repeated
            assert fake.put('/contacts/k2', data={'email': ''}).ok
            blank = send(create())
            assert 'Otra ficha' in blank['flujoFirma']['motivo'], blank
            assert fake.get('/contacts/k2').json()['contact']['email'] == ''
        finally:
            fake.put('/contacts/k1', data={'email': other['email']})
            fake.put('/contacts/k2', data={'email': 'camila@ejemplo.test'})
        assert send(create(linked=False))['flujoFirma']['estado'] == 'omitido'
        outside = send(create('marcos@ejemplo.test', contact='k1'))
        assert outside['flujoFirma']['estado'] == 'omitido' and 'alcance' in outside['flujoFirma']['motivo']
        assert len(deliveries()) == before

        try:
            assert fake.put('/contacts/k2', data={'email': ''}).ok
            completed = send(create('correo-firma-nuevo@ejemplo.test'))
            assert completed['delivery'] == 'correo' and completed['flujoFirma']['estado'] == 'aceptado', completed
            assert completed['flujoFirma']['correoAgregado'] is True
            event = deliveries()[-1]
            assert event['contactoId'] == 'k2'
            assert event['correoFichaAlDisparar'] == event['correo'] == 'correo-firma-nuevo@ejemplo.test'
            contact = fake.get('/contacts/k2').json()['contact']
            assert contact['email'] == event['correo'] and contact['firstName'] == 'Camila'
        finally:
            fake.put('/contacts/k2', data={'email': 'camila@ejemplo.test'})

        request(account, RUTA, config('wf-bienvenida', ENDPOINT + 'rechazo-pruebas-0001'), 'PUT')
        rejected = send(create())
        assert rejected['delivery'] == 'correo' and rejected['flujoFirma']['estado'] == 'rechazado', rejected
        request(account, RUTA, config(''), 'PUT')
        disabled = send(create())
        assert disabled['delivery'] == 'correo' and disabled['flujoFirma'] is None, disabled
        print('PASS configuración reservada, enlace por emisión, reenvío, omisiones, rechazo y correo independiente')
    finally:
        if ids:
            values = ','.join(f"'{uid}'" for uid in ids if uid.isalnum())
            sql(f'DELETE FROM agora_signatures WHERE contract_uid IN ({values}); DELETE FROM agora_records WHERE uid IN ({values});')
        sql(f"DELETE FROM agora_settings WHERE tenant_id={tenant} AND setting_key='contratos.flujoFirma';")
        if previous:
            sql(f"INSERT INTO agora_settings(tenant_id,setting_key,data) VALUES({tenant},'contratos.flujoFirma',UNHEX('{previous}'));")
        request(account, 'agency/accounts/modulos', {'id': tenant, 'apagados': settings['apagados'],
                'plantilla': settings['plantilla']}, 'PUT')
