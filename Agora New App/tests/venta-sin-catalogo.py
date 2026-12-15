#!/usr/bin/env python3
# © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt.
"""Una oportunidad ganada se puede registrar sin producto, haya o no catálogo activo."""
import json
import os
import secrets
import socket
import sqlite3
import subprocess
import time
from pathlib import Path
from tempfile import TemporaryDirectory

from playwright.sync_api import expect, sync_playwright

APP = Path(__file__).resolve().parent.parent


def probar(base, db_path, navegador):
    contexto = navegador.new_context(viewport={'width': 1280, 'height': 850}, service_workers='block', reduced_motion='reduce')
    contexto.add_init_script("localStorage.setItem('agora.instalar.no','1');")
    try:
        csrf = contexto.request.get(base + '/api/session/csrf').json()['csrf']
        login = contexto.request.post(base + '/api/login', headers={'X-CSRF-Token': csrf},
                                      data={'correo': 'admin.asocim@agora.test', 'clave': '123456789'})
        assert login.ok, login.text()
        tenant = int(login.json()['activeTenantId'])
        pagina = contexto.new_page()
        pagina.goto(base + '/ventas')
        expect(pagina.get_by_role('heading', name='Ventas registradas')).to_be_visible(timeout=12000)
        for catalogo_activo, nombre in ((False, ''), (True, ''), (False, 'Servicio de prueba')):
            with sqlite3.connect(db_path) as db:
                op, = db.execute("SELECT uid FROM agora_records WHERE tenant_id=? AND kind='opportunity' AND status='won' AND json_extract(data,'$.ventaId') IS NULL LIMIT 1", (tenant,)).fetchone()
                catalogo = {'rubros': [], 'productos': [{'id': 'curso', 'nombre': 'Curso', 'cobro': 'recurrente',
                            'precio': 80, 'activo': catalogo_activo}]}
                db.execute("UPDATE agora_settings SET data=? WHERE tenant_id=? AND setting_key='catalogo.productos'", (json.dumps(catalogo), tenant))
            pagina.evaluate('(id) => { window.agoraVentaGanada(id); }', op)
            formulario = pagina.locator('.vg-form')
            expect(formulario).to_be_visible(timeout=20000)
            siguiente = formulario.locator('[data-siguiente]')
            siguiente.click()
            if catalogo_activo:
                formulario.locator('[name=productoId]').select_option('')
            producto = formulario.locator('[name=producto]')
            expect(producto).to_be_visible()
            if nombre:
                producto.fill(nombre)
            formulario.locator('[name=monto]').fill('130,00')
            formulario.locator('[name=fechaInicio]').fill('2026-12-13')
            formulario.locator('[name=cuotas]').fill('1')
            siguiente.click()
            expect(formulario.locator('[data-paso="2"]')).to_be_visible()
            siguiente.click()
            expect(formulario.locator('[data-resumen]')).to_contain_text(nombre or 'Sin producto')
            with pagina.expect_response(lambda r: r.url.endswith('/api/workspace/ventas') and r.request.method == 'POST') as guardada:
                formulario.locator('[data-guardar]').click()
            assert guardada.value.ok, guardada.value.text()
            venta = guardada.value.json()['venta']
            assert venta['productoId'] == '' and venta['producto'] == nombre
            assert venta['monto'] == 130 and venta['fechaInicio'] == '2026-12-13'
            assert venta['plan'][0]['fecha'] == '2026-12-13' and venta['plan'][0]['monto'] == 130
            expect(formulario).to_be_hidden()
            # Una oferta para crear convenio puede aparecer según la plantilla de la subcuenta.
            if pagina.locator('.scrim [data-close]').count():
                pagina.keyboard.press('Escape')
            print(f'PASS catálogo activo={catalogo_activo} · producto={nombre or "(en blanco)"} · monto y fecha guardados')
    finally:
        contexto.close()


with TemporaryDirectory(prefix='agora-venta-sin-catalogo-') as directorio, sync_playwright() as pw:
    tmp = Path(directorio)
    with socket.socket() as sock:
        sock.bind(('127.0.0.1', 0))
        puerto = sock.getsockname()[1]
    base = f'http://127.0.0.1:{puerto}'
    db_path = tmp / 'pruebas.sqlite'
    config = tmp / 'config.php'
    config.write_text(f"<?php return ['env'=>'pruebas','modo_pruebas'=>true,'app_url'=>'{base}',"
                      f"'app_key'=>'{secrets.token_hex(32)}','db'=>['driver'=>'sqlite','path'=>'{db_path}'],"
                      "'cookie_secure'=>false,'session_seconds'=>28800,'page_size'=>100,'ghl'=>['tenants'=>[]]];")
    navegador = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH', '/usr/bin/chromium'), args=['--no-sandbox'])
    with (tmp / 'php.log').open('w+') as log:
        proceso = subprocess.Popen([os.environ.get('PHP_BIN', 'php'), '-S', f'127.0.0.1:{puerto}', '-t', 'public_html', 'dev-router.php'],
                                   cwd=APP, env=os.environ | {'AGORA_CONFIG': str(config)}, stdout=log, stderr=log)
        try:
            for _ in range(60):
                try:
                    with socket.create_connection(('127.0.0.1', puerto), timeout=.2):
                        break
                except OSError:
                    time.sleep(.1)
            else:
                raise RuntimeError('No se pudo arrancar el servidor de pruebas del ERP.')
            probar(base, db_path, navegador)
        except Exception:
            log.seek(0)
            print('\n'.join(log.read().splitlines()[-12:]))
            raise
        finally:
            proceso.terminate()
            proceso.wait(timeout=10)
            navegador.close()
