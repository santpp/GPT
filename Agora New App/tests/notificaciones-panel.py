#!/usr/bin/env python3
# © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt.
"""Campana y panel de notificaciones en Agencia y subcuentas."""
import os
import re
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

BASE = os.environ.get('TEST_BASE_URL', 'http://127.0.0.1:8090')
CAPTURAS = os.environ.get('SCREENSHOT_DIR')


def entrar(contexto, correo, clave):
    csrf = contexto.request.get(BASE + '/api/session/csrf').json()['csrf']
    r = contexto.request.post(BASE + '/api/login', headers={'X-CSRF-Token': csrf},
                              data={'correo': correo, 'clave': clave})
    assert r.ok, r.text()


def captura(page, nombre):
    if CAPTURAS:
        destino = Path(CAPTURAS)
        destino.mkdir(parents=True, exist_ok=True)
        page.screenshot(path=str(destino / nombre), animations='disabled')


with sync_playwright() as pw:
    navegador = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH', '/usr/bin/chromium'), args=['--no-sandbox'])
    for ancho, tema, ruta in ((390, 'light', '/agencia'), (320, 'dark', '/centro'), (1280, 'light', '/centro')):
        movil = ancho != 1280
        contexto = navegador.new_context(viewport={'width': ancho, 'height': 844 if movil else 740}, color_scheme=tema,
                                         is_mobile=movil, has_touch=movil, reduced_motion='reduce', service_workers='block')
        contexto.add_init_script("localStorage.setItem('agora.instalar.no','1'); localStorage.setItem('agora_admin_tour_seen','true');")
        contexto.add_init_script("Object.defineProperty(Notification,'permission',{get:()=> 'default',configurable:true});")
        origen = ('duena@example.test', 'Clave-Local-2026!') if ruta == '/agencia' else ('admin.asocim@agora.test', 'Agora-Pruebas-2026!')
        entrar(contexto, *origen)
        pagina = contexto.new_page()
        textos = [
            ('reporte', 'Reporte de un problema (R-16)', 'No se pudieron cargar los mensajes anteriores.'),
            ('mensaje', 'Nuevo mensaje de Lucía', 'Hola, quisiera confirmar la inscripción.'),
            ('agenda', 'Reunión mañana', 'El equipo revisará las inscripciones.'),
            ('buzon', 'Horario de fin de año', 'Ya está disponible el horario de atención.'),
        ]
        avisos = [dict(id=80-i, tipo=textos[i % 4][0], titulo=textos[i % 4][1], texto=textos[i % 4][2],
                       fecha='2026-12-14T20:00:00Z', leida=i >= 2, enlace='/centro') for i in range(10)]
        recibidas = []

        def api(route):
            if route.request.method == 'POST':
                recibidas.append(route.request.post_data_json)
                for aviso in avisos:
                    aviso['leida'] = True
                route.fulfill(json={'ok': True})
            else:
                route.fulfill(json={'items': avisos, 'noLeidas': sum(not x['leida'] for x in avisos)})

        pagina.route(re.compile(r'/api/notificaciones(?:/leidas|\?|$)'), api)
        pagina.goto(BASE + ruta)
        pagina.locator('#ag-entrada').wait_for(state='hidden', timeout=25000)
        campana = pagina.locator('#b-notif')
        etiqueta = campana.get_by_text('Notificación nueva', exact=True)
        ancha = pagina.viewport_size['width'] > 600  # 2.50.9 · en el teléfono queda el número en la campana
        expect(etiqueta).to_be_visible(visible=ancha)
        expect(campana).to_have_accessible_name('Notificaciones, 2 sin leer')
        if ancha:
            assert etiqueta.bounding_box()['x'] > campana.locator('.tb-notif-ic').bounding_box()['x']
        if movil:
            expect(pagina.locator('#tb-notif-left #b-notif')).to_be_visible()
        assert pagina.evaluate('document.documentElement.scrollWidth <= innerWidth')
        (etiqueta if ancha else campana).click()
        panel = pagina.get_by_role('region', name='Notificaciones')
        expect(panel.get_by_role('heading', name='Notificaciones')).to_be_visible()
        expect(panel.locator('.ntf-i.nueva')).to_have_count(2)
        expect(panel.locator('[data-ntf-push]')).to_be_visible()
        probar = panel.get_by_role('button', name='Probar notificación')
        expect(probar).to_be_visible()
        expect(probar).to_be_disabled()
        expect(panel.locator('[data-ntf-ajustes]')).to_be_visible()
        assert panel.locator('.ntf-l').evaluate('e => e.scrollHeight > e.clientHeight')
        assert panel.evaluate('e => e.scrollHeight === e.clientHeight')
        caja = panel.bounding_box()
        if ancho == 390:
            assert caja['x'] == 12 and caja['width'] == 366
        if not movil:
            assert caja['width'] == 490 and caja['y'] + caja['height'] <= 728
            titulo = panel.get_by_role('heading', name='Notificaciones').bounding_box()
            todas = panel.get_by_role('button', name='Marcar todas como leídas').bounding_box()
            assert todas['x'] > titulo['x'] and abs(titulo['y'] - todas['y']) < 20
        captura(pagina, f'notificaciones-{ancho}-{tema}.png')
        panel.get_by_role('button', name='Marcar todas como leídas').click()
        expect(panel.locator('.ntf-i.nueva')).to_have_count(0)
        expect(etiqueta).to_be_hidden()
        expect(panel.get_by_text('Al día', exact=True)).to_be_visible()
        assert recibidas == [{'todas': True}]
        panel.get_by_role('button', name='Cerrar notificaciones').press('Escape')
        expect(panel).to_be_hidden()
        expect(campana).to_be_focused()
        contexto.close()
        print(f'PASS {ancho}px · {tema} · etiqueta, lectura, desplazamiento y cierre')
    navegador.close()
