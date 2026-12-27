#!/usr/bin/env python3
# © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt.
"""Visibilidad de ventas nuevas e históricas en la base de desarrollo."""
from datetime import date
import os
from pathlib import Path
import shlex
import subprocess
from uuid import uuid4

from playwright.sync_api import sync_playwright

BASE = os.environ.get('TEST_BASE_URL', 'http://127.0.0.1:8090')
DB = shlex.split(os.environ.get('TEST_DB_CMD', 'mysql --socket=/tmp/mdb/run/mysql.sock agora_erp'))
migration = Path(__file__).resolve().parents[1] / 'servidor/app/database/migrations/026_vendedores_importados.sql'
prefix = f'Visibilidad {uuid4().hex}'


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
    endpoint = 'workspace/migracion/importar'
    # el producto de una venta es siempre uno de los creados
    producto = next(p['nombre'] for p in admin.call('workspace/productos').json()['productos'] if p.get('activo') is not False)
    row = {'fecha': date.today().isoformat(), 'producto': producto, 'monto': 1}

    def import_sale(account, name, vendor, **options):
        return account.call(endpoint, {'modulo': 'ventas', 'modo': 'crear',
                                       'filas': [{**row, 'cliente': f'{prefix} {name}', 'vendedor': vendor}], **options})

    try:
        assert import_sale(admin, 'existente', seller.name).json()['creados'] == 1
        historical = admin.sales()['existente']
        uid = historical['id']
        assert uid.isalnum()
        sql(f"UPDATE agora_records SET owner_id={admin.id}, data=JSON_REMOVE(data,'$.vendedorId') WHERE uid='{uid}' AND tenant_id={admin.tenant} AND kind='venta';")
        assert 'existente' not in seller.sales() and 'existente' in admin.sales()
        sql(migration.read_text())
        recovered = seller.sales()['existente']
        assert recovered['id'] == uid and int(recovered['vendedorId']) == seller.id
        assert 'existente' not in other.sales()
        allowed = seller.call('workspace/ventas/contexto?ventaId=' + uid)
        denied = other.call('workspace/ventas/contexto?ventaId=' + uid)
        assert allowed.ok and denied.status == 404, (allowed.status, denied.status)
        version = seller.sales()['existente']['version']
        sql(migration.read_text())
        assert seller.sales()['existente']['version'] == version

        assert import_sale(admin, 'por-correo', 'EJECUTIVO1.ASOCIM@AGORA.TEST').json()['creados'] == 1
        assert import_sale(admin, 'sin-coincidencia', 'Persona sin cuenta 24651').json()['creados'] == 1
        assert import_sale(seller, 'manual', other.name, manual=True).json()['creados'] == 1
        assert set(seller.sales()) == {'existente', 'por-correo', 'manual'}
        assert set(admin.sales()) == {'existente', 'por-correo', 'sin-coincidencia', 'manual'}
        assert not other.sales()

        duplicate_email = prefix.replace(' ', '') + '@ejemplo.test'
        sql(f"INSERT INTO agora_users(name,email,password_hash,role,local_tenant_id,active) "
            f"SELECT name,'{duplicate_email}','disabled','EJECUTIVO',local_tenant_id,0 FROM agora_users WHERE id={seller.id};")
        try:
            assert import_sale(admin, 'homónimo', seller.name).json()['creados'] == 1
            ambiguous = admin.sales()['homónimo']
            sql(migration.read_text())
            assert 'homónimo' not in seller.sales() and not ambiguous.get('vendedorId')
        finally:
            sql(f"DELETE FROM agora_users WHERE email='{duplicate_email}';")
    finally:
        sql(f"DELETE FROM agora_records WHERE tenant_id={admin.tenant} AND kind='venta' AND label LIKE '{prefix} %';")

print('Ventas importadas e históricas: administración, vendedor correcto, acceso al detalle y aislamiento comprobados.')
