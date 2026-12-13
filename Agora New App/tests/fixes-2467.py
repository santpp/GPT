#!/usr/bin/env python3
# © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt.
"""Navegación y presentación móvil del ERP en una base local con datos sintéticos."""
import os
from pathlib import Path
from urllib.parse import urlparse

from playwright.sync_api import sync_playwright

BASE = os.environ.get('TEST_BASE_URL', 'http://127.0.0.1:8090')
OUT = os.environ.get('SCREENSHOT_DIR')
GRUPOS = ('ventas', 'facturacion', 'clientes', 'gestion', 'contratos', 'administracion')
RUTAS = (
    '/inicio', '/comercial', '/ventas', '/productos', '/catalogo', '/cobros', '/facturas',
    '/libro-ventas', '/datos-fiscales', '/tasas', '/bandeja', '/contactos', '/oportunidades',
    '/tareas', '/equipo', '/publicidad', '/costos', '/tendencias', '/calidad', '/redes',
    '/contratos', '/con-convenio', '/registro', '/auditoria', '/configuracion', '/usuarios',
    '/ajustes', '/ayuda', '/personalizar', '/migracion',
)
AGENCIA = ('/agencia', '/agencia/control', '/agencia/usuarios', '/agencia/actividad',
           '/agencia/accesos', '/agencia/errores', '/agencia/consumos', '/agencia/consolidado')
CAPTURAS = ('/centro', '/modulos/ventas', '/comercial', '/ventas', '/facturas', '/oportunidades',
            '/contratos', '/agencia', '/agencia/control')


def api(c, path, body=None, method=None, workspace=None):
    csrf = c.get(BASE + '/api/session/csrf').json()['csrf'] if body is not None else ''
    headers = {'X-CSRF-Token': csrf}
    if workspace:
        headers['X-Workspace-ID'] = str(workspace)
    response = c.fetch(BASE + '/api/' + path, method=method or ('POST' if body is not None else 'GET'),
                       data=body, headers=headers)
    assert response.ok, (path, response.status, response.text()[:250])
    return response.json()


def abrir(page, ruta):
    page.goto(BASE + ruta)
    page.locator('#app[data-erp-view]').wait_for(state='attached')
    page.evaluate("document.getElementById('layer')?.replaceChildren()")
    assert urlparse(page.url).path == ruta, (ruta, page.url)
    m = page.evaluate('''() => ({vw: innerWidth, doc: document.documentElement.scrollWidth,
      zoom: visualViewport.scale, pan: getComputedStyle(document.body).touchAction})''')
    assert m['doc'] <= m['vw'] + 1 and m['zoom'] == 1, (ruta, m)
    assert m['pan'] == 'pan-x pan-y', (ruta, m)
    if OUT and ruta in CAPTURAS:
        page.locator('#ag-entrada').wait_for(state='hidden', timeout=15000)
        page.evaluate('document.fonts.ready')
        page.locator('#app [data-placeholder]:not([data-final])').first.wait_for(state='detached', timeout=15000)
        page.screenshot(path=Path(OUT) / (ruta.strip('/').replace('/', '-') + '.png'), animations='disabled')


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH', '/opt/pw-browsers/chromium'), args=['--no-sandbox'])
    owner = pw.request.new_context()
    api(owner, 'login', {'correo': 'duena@example.test', 'clave': 'Clave-Local-2026!'})
    phone = browser.new_context(viewport={'width': 390, 'height': 844}, has_touch=True, is_mobile=True, service_workers='block', device_scale_factor=2)
    login = api(phone.request, 'login', {'correo': 'admin.asocim@agora.test', 'clave': 'Agora-Pruebas-2026!'})
    ws = login['activeTenantId']
    prev = api(owner, f'agency/accounts/modulos?id={ws}')
    api(owner, 'agency/accounts/modulos', {'id': ws, 'apagados': [], 'plantilla': {'id': 'asocim', 'datos': {}}}, 'PUT')
    try:
        p = phone.new_page()
        abrir(p, '/centro')
        assert p.locator('.mod-tiles').evaluate("(el) => getComputedStyle(el).gridTemplateColumns.split(' ').length") == 2
        p.get_by_role('link', name='Entrar a Ventas', exact=True).click()
        p.wait_for_url('**/modulos/ventas')
        p.get_by_role('link', name='Volver a Inicio', exact=True).click()
        p.wait_for_url('**/centro')
        for ruta in (*('/modulos/' + g for g in GRUPOS), *RUTAS):
            abrir(p, ruta)
            if ruta not in ('/bandeja',):
                assert p.locator('.erp-mobile-back a').count() <= 1

        # La página del módulo es estática; una carga de datos pendiente no reemplaza la tabla de prueba.
        abrir(p, '/modulos/ventas')
        p.evaluate('''() => {
          const rows = Array.from({length: 11}, (_, i) => `<tr><td>Venta ${i+1}</td><td>US$ 25</td></tr>`).join('');
          document.querySelector('#app').insertAdjacentHTML('beforeend', `<div class="tw" id="prueba-paginar"><table><thead><tr><th>Venta</th><th>Monto</th></tr></thead><tbody>${rows}</tbody></table></div>`);
        }''')
        pagebar = p.locator('#prueba-paginar + .erp-mobile-pages')
        pagebar.wait_for()
        assert p.locator('#prueba-paginar tbody tr:visible').count() == 8
        pagebar.get_by_role('button', name='Siguiente').click()
        assert p.locator('#prueba-paginar tbody tr:visible').count() == 3
        pagebar.get_by_role('button', name='Anterior').click()
        assert p.locator('#prueba-paginar tbody tr:visible').count() == 8
        p.set_viewport_size({'width': 1280, 'height': 800})
        assert p.locator('#prueba-paginar tbody tr:visible').count() == 11
        assert pagebar.is_hidden()
        p.goto(BASE + '/centro')
        p.locator('.mod-tiles').wait_for()
        assert p.locator('.mod-tiles').evaluate("(el) => getComputedStyle(el).gridTemplateColumns.split(' ').length") == 3

        agency = browser.new_context(viewport={'width': 390, 'height': 844}, has_touch=True, is_mobile=True, service_workers='block', device_scale_factor=2)
        api(agency.request, 'login', {'correo': 'duena@example.test', 'clave': 'Clave-Local-2026!'})
        agency.add_init_script("localStorage.setItem('agora_admin_tour_seen', 'true')")
        ap = agency.new_page()
        for ruta in AGENCIA:
            abrir(ap, ruta)
        browser.close()
    finally:
        api(owner, 'agency/accounts/modulos', {'id': ws, 'apagados': prev['apagados'], 'plantilla': prev['plantilla']}, 'PUT')

print(f'PASS ERP móvil: {1 + len(GRUPOS) + len(RUTAS) + len(AGENCIA)} rutas, Volver, paginación y escritorio.')
