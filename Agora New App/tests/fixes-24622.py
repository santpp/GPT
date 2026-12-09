#!/usr/bin/env python3
# © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt.
"""Verifica las escrituras directamente en la cuenta ficticia, antes de leer de nuevo el ERP."""
import datetime
import os
import time
from uuid import uuid4

from playwright.sync_api import sync_playwright

BASE = os.environ.get('TEST_BASE_URL', 'http://127.0.0.1:8090')
GHL = os.environ.get('TEST_FAKE_URL', 'http://127.0.0.1:8099')


def sesion(ctx, correo, clave='Agora-Pruebas-2026!'):
    csrf = ctx.get(BASE + '/api/session/csrf').json()['csrf']
    headers = {'X-CSRF-Token': csrf}
    r = ctx.post(BASE + '/api/login', headers=headers, data={'correo': correo, 'clave': clave})
    assert r.ok, r.text()
    return headers | {'X-Workspace-ID': str(r.json()['activeTenantId'])}


with sync_playwright() as pw:
    admin = pw.request.new_context()
    headers = sesion(admin, 'admin.asocim@agora.test')
    ws = headers['X-Workspace-ID']
    fake = pw.request.new_context(extra_http_headers={'Authorization': 'Bearer pit-fixture'})

    def cuenta(path):
        r = fake.get(GHL + path)
        assert r.ok, (path, r.status, r.text())
        return r.json()

    def api(path, body=None, method=None, status=200, ctx=admin, auth=headers):
        for _ in range(3):
            r = ctx.fetch(BASE + '/api/' + path, method=method or ('POST' if body is not None else 'GET'),
                          headers=auth, data=body)
            if r.status != 429 or status == 429:
                break
            time.sleep(int(r.headers.get('retry-after', '1')) + .1)
        assert r.status == status, (path, r.status, r.text()[:400])
        return r.json()

    token = uuid4().hex[:12]
    contacto = api('workspace/contactos/nuevo', {'nombre': 'Ada', 'apellido': 'Prueba',
                   'correo': f'ada-{token}@ejemplo.test', 'requestId': uuid4().hex})['id']
    assert cuenta(f'/contacts/{contacto}')['contact']['firstName'] == 'Ada'
    api(f'workspace/record?connectionId={ws}&contactId={contacto}',
        {'fields': {'lastName': 'Confirmada'}, 'requestId': uuid4().hex})
    assert cuenta(f'/contacts/{contacto}')['contact']['lastName'] == 'Confirmada'
    api(f'workspace/record?connectionId={ws}&contactId={contacto}',
        {'fields': {'assignedTo': 'u-paola'}, 'requestId': uuid4().hex})

    nuevo = api(f'workspace/opportunity/new?connectionId={ws}&contactId={contacto}',
                {'name': f'Oportunidad {token}', 'pipelineId': 'p1', 'pipelineStageId': 's1',
                 'monetaryValue': 5, 'assignedTo': 'u-admin', 'requestId': uuid4().hex})['id']
    assert cuenta(f'/opportunities/{nuevo}')['opportunity']['status'] == 'open'
    api(f'workspace/opportunity/edit?connectionId={ws}&opportunityId={nuevo}',
        {'monetaryValue': 12, 'requestId': uuid4().hex})
    assert cuenta(f'/opportunities/{nuevo}')['opportunity']['monetaryValue'] == 12
    api(f'workspace/opportunity/status?connectionId={ws}&opportunityId={nuevo}',
        {'status': 'lost', 'requestId': uuid4().hex})
    assert cuenta(f'/opportunities/{nuevo}')['opportunity']['status'] == 'lost'

    api(f'workspace/inbox?connectionId={ws}')
    asignada = api(f'workspace/assign?connectionId={ws}&conversationId=c0',
                   {'assignedTo': 'u-admin', 'requestId': uuid4().hex})
    assert asignada['assignedTo'] == 'u-admin'
    assert cuenta('/contacts/k0')['contact']['assignedTo'] == 'u-admin'

    contexto = api(f'workspace/ventas/contexto?oportunidadId={nuevo}')
    productos = contexto['catalogo']['productos']
    producto = next((p for p in productos if p.get('cobro') == 'unico'), productos[0])
    hoy = datetime.date.today().isoformat()
    venta = {'oportunidadId': nuevo, 'contactoId': contacto,
             'cliente': {'nombre': 'Ada Confirmada', 'correo': f'ada-{token}@ejemplo.test'},
             'productoId': producto['id'], 'cobro': 'unico', 'monto': 35, 'moneda': 'USD',
             'cuotas': 1, 'cantidad': 1, 'fechaInicio': hoy, 'fecha': hoy, 'customFields': []}
    cuenta(f'/__rechaza-monto?id={nuevo}')
    api('workspace/ventas', venta, status=424)
    original = cuenta(f'/opportunities/{nuevo}')['opportunity']
    assert original['status'] == 'lost' and original['monetaryValue'] == 12 and original['assignedTo'] == 'u-admin'
    assert api(f'workspace/ventas/contexto?oportunidadId={nuevo}')['venta'] is None
    cuenta('/__rechaza-monto')
    creada = api('workspace/ventas', venta)['venta']
    confirmada = cuenta(f'/opportunities/{nuevo}')['opportunity']
    assert confirmada['status'] == 'won' and confirmada['monetaryValue'] == 35 and confirmada['assignedTo'] == 'u-paola'
    ejecutivo = pw.request.new_context()
    ejecutivo_auth = sesion(ejecutivo, 'ejecutivo1.asocim@agora.test')
    responsable = api('me', ctx=ejecutivo, auth=ejecutivo_auth)['id']
    assert creada['vendedorId'] == responsable

    cuenta(f'/__rechaza-monto?id={nuevo}')
    api('workspace/ventas', {**venta, 'id': creada['id'], 'monto': 42}, 'PUT', status=424)
    assert api(f'workspace/ventas/contexto?oportunidadId={nuevo}')['venta']['monto'] == 35
    assert cuenta(f'/opportunities/{nuevo}')['opportunity']['monetaryValue'] == 35
    cuenta('/__rechaza-monto')

    def crear_oportunidad(nombre, **campos):
        return api(f'workspace/opportunity/new?connectionId={ws}&contactId={contacto}',
                   {'name': f'{nombre} {token}', 'pipelineId': 'p1', 'requestId': uuid4().hex, **campos})['id']

    por_ganar = crear_oportunidad('En gestión', assignedTo='u-admin')
    consulta = f'workspace/opportunities?connectionId={ws}&contactId={contacto}'
    assert por_ganar not in {o['id'] for o in api(consulta, ctx=ejecutivo, auth=ejecutivo_auth)['items']}
    assert por_ganar in {o['id'] for o in api(consulta + '&paraGanar=1', ctx=ejecutivo, auth=ejecutivo_auth)['items']}
    editar = f'workspace/opportunity/edit?connectionId={ws}&opportunityId={por_ganar}'
    api(editar, {'status': 'won', 'name': 'Edición ajena', 'requestId': uuid4().hex},
        ctx=ejecutivo, auth=ejecutivo_auth, status=403)
    api(editar, {'status': 'won', 'monetaryValue': 29, 'requestId': uuid4().hex}, ctx=ejecutivo, auth=ejecutivo_auth)
    ganada = cuenta(f'/opportunities/{por_ganar}')['opportunity']
    assert ganada['status'] == 'won' and ganada['assignedTo'] == 'u-paola' and ganada['monetaryValue'] == 29

    ganada_nueva = crear_oportunidad('Ganada nueva', status='won', monetaryValue=31)
    ganada = cuenta(f'/opportunities/{ganada_nueva}')['opportunity']
    assert ganada['status'] == 'won' and ganada['assignedTo'] == 'u-paola'
    por_estado = crear_oportunidad('Cambiar estado')
    api(f'workspace/opportunity/status?connectionId={ws}&opportunityId={por_estado}',
        {'status': 'won', 'requestId': uuid4().hex})
    ganada = cuenta(f'/opportunities/{por_estado}')['opportunity']
    assert ganada['status'] == 'won' and ganada['assignedTo'] == 'u-paola'

    sin_cuenta = pw.request.new_context()
    sin_headers = sesion(sin_cuenta, 'ejecutivo1.streamingnet@agora.test')
    api('workspace/opportunity/status', {'status': 'lost'}, status=409, ctx=sin_cuenta, auth=sin_headers)
    api('workspace/record', {'fields': {'firstName': 'Cambio'}}, status=409, ctx=sin_cuenta, auth=sin_headers)
print('PASS escrituras en la cuenta: Won con responsable del lead al crear, cerrar y registrar una venta, alcance del ejecutivo, Lost y rechazos sin venta local.')
