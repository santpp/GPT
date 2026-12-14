# © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt.
"""Abre la pantalla Tú desde la cabecera o la barra móvil."""
import re


def abrir_cuenta(pg, espera=600):
    if not re.search(r'/perfil(?:[?#]|$)', pg.url):
        b = pg.locator('#b-acct')
        if b.is_visible():
            b.click()
        else:
            pg.locator('#tabbar [data-nav-profile]').click()
    pg.wait_for_selector('.pf-you .cu', timeout=10000)
    pg.wait_for_timeout(espera)
