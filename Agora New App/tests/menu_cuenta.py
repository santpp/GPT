# © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt.
"""Abre el menú de la cuenta igual en ordenador y teléfono.

Desde 2.46.47 el teléfono no tiene #b-acct en la barra de arriba: se llega por Tú → Opciones.
"""


def abrir_cuenta(pg, espera=600):
    b = pg.locator('#b-acct')
    if b.count() and b.first.is_visible():
        b.first.click()
    else:
        if not pg.locator('[data-nav-account]').count():
            pg.locator('[data-nav-profile]').first.click()
            pg.wait_for_selector('[data-nav-account]', timeout=10000)
        pg.locator('[data-nav-account]').first.click()
    pg.wait_for_timeout(espera)
