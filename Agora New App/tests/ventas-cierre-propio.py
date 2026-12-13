#!/usr/bin/env python3
# © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt.
"""Un ejecutivo conserva una venta propia cuando el contacto pertenece a otro usuario."""
from datetime import date
import os
from pathlib import Path
import shlex
import subprocess
from uuid import uuid4

from playwright.sync_api import sync_playwright

BASE = os.environ.get('TEST_BASE_URL', 'http://127.0.0.1:8090')
DB = shlex.split(os.environ.get('TEST_DB_CMD', 'mysql --socket=/tmp/mdb/run/mysql.sock agora_erp'))
migration = Path(__file__).resolve().parents[1] / 'servidor/app/database/migrations/027_ventas_registradas_ejecutivo.sql'
prefix = f'Cierre {uuid4().hex}'


def sql(statement):
    return subprocess.check_output(DB, input=statement, text=True)


class Account:
    def __init__(self, pw, email):
        self.http = pw.request.new_context()
        csrf = self.http.get(BASE + '/api/session/csrf').json()['csrf']
        login = self.http.post(BASE + '/api/login', headers={'X-CSRF-Token': csrf},
                               data={'correo': email, 'clave': 'Agora-Pruebas-2026!'})
        assert login.ok, login.text()
        profile = self.http.get(BASE + '/api/me').json()
        self.id = int(profile['user']['id'])
        self.name = profile['user']['name']
        self.tenant = int(profile['activeTenantId'])
        self.headers = {'X-CSRF-Token': profile['csrf'], 'X-Workspace-ID': str(self.tenant)}

    def call(self, endpoint, payload=None):
        path = BASE + '/api/' + endpoint
        if payload is None:
            return self.http.get(path, headers=self.headers)
        return self.http.post(path, headers=self.headers, data=payload)

    def sales(self):
        response = self.call('workspace/ventas?mes=' + date.today().strftime('%Y-%m'))
        assert response.ok, response.text()
        return {row['cliente']['nombre'][len(prefix) + 1:]: row for row in response.json()['items']
                if row['cliente']['nombre'].startswith(prefix + ' ')}



with sync_playwright() as pw:
    admin = Account(pw, 'admin.asocim@agora.test')
    seller = Account(pw, 'ejecutivo1.asocim@agora.test')
    other = Account(pw, 'ejecutivo2.asocim@agora.test')
    assert admin.tenant == seller.tenant == other.tenant and len({admin.id, seller.id, other.id}) == 3
    fake = pw.request.new_context(base_url='http://127.0.0.1:8099',
                                  extra_http_headers={'Authorization': 'Bearer pit-prueba', 'Version': '2021-07-28'})
    try:
        # The contact belongs to administration, but the opportunity already belongs to the executive.
        contact = fake.get('/contacts/k1').json()['contact']
        assert contact['assignedTo'] == 'u-admin'
        created = fake.post('/opportunities/', data={'name': prefix, 'contactId': 'k1',
                            'locationId': contact['locationId'], 'pipelineId': 'p1', 'pipelineStageId': 's1',
                            'assignedTo': 'u-paola', 'status': 'open'})
        assert created.ok, created.text()
        opportunity = created.json()['opportunity']['id']
        close = seller.call(f'workspace/opportunity/edit?connectionId={seller.tenant}&opportunityId={opportunity}',
                            {'status': 'won', 'requestId': uuid4().hex})
        assert close.ok, close.text()
        won = fake.get('/opportunities/' + opportunity).json()['opportunity']
        assert won['status'] == 'won' and won['assignedTo'] == 'u-paola', won
        context = seller.call('workspace/ventas/contexto?oportunidadId=' + opportunity)
        assert context.ok, context.text()
        data = context.json()
        assert int(data['oportunidad']['ownerId']) == seller.id
        products = data['catalogo']['productos']
        product = next(item for item in products if item.get('activo', True) and item.get('cobro') == 'unico')
        day = date.today().isoformat()
        body = {'oportunidadId': opportunity, 'contactoId': 'k1',
                'cliente': {'nombre': prefix + ' propia', 'correo': contact['email'], 'telefono': contact['phone']},
                'productoId': product['id'], 'cobro': 'unico', 'monto': 15, 'moneda': 'USD', 'cuotas': 1,
                'cantidad': 1, 'fechaInicio': day, 'fecha': day, 'vendedorId': seller.id, 'customFields': []}
        rejected = seller.call('workspace/ventas', {**body, 'vendedorId': admin.id})
        assert rejected.status == 403, rejected.text()
        result = seller.call('workspace/ventas', body)
        assert result.ok, result.text()
        uid = result.json()['venta']['id']
        assert uid.isalnum() and seller.sales()['propia']['id'] == uid
        assert 'propia' not in other.sales() and admin.sales()['propia']['id'] == uid

        # Reproduce an older record written under the contact owner, keeping the real audit event.
        sql(f"UPDATE agora_records SET owner_id={admin.id}, data=JSON_SET(data,'$.vendedorId',{admin.id}) "
            f"WHERE tenant_id={admin.tenant} AND uid='{uid}' AND kind='venta';")
        assert 'propia' not in seller.sales() and admin.sales()['propia']['id'] == uid
        sql(migration.read_text())
        recovered = seller.sales()['propia']
        assert recovered['id'] == uid and int(recovered['vendedorId']) == seller.id
        assert 'propia' not in other.sales()
        sql(migration.read_text())
        assert seller.sales()['propia']['version'] == recovered['version']
    finally:
        sql(f"DELETE FROM agora_records WHERE tenant_id={admin.tenant} AND kind IN ('venta','task') AND label LIKE '%{prefix}%';")
        if 'uid' in locals():
            sql(f"DELETE FROM agora_audit WHERE tenant_id={admin.tenant} AND target='{uid}' AND module='ventas';")

print('Cierre propio con contacto de otro usuario, visibilidad, auditoría histórica y aislamiento comprobados.')
