# © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt.
"""Pruebas locales: una subcuenta «sin reporte mensual» mientras dura la prueba.

Los datos de ejemplo (Sinteticos) dan reporte a todas las subcuentas, así que el modo «sin reporte» (el de toda
subcuenta nueva) no tenía dónde probarse. `with sin_reporte(2):` aparta los reportes de esa subcuenta y los
devuelve al salir, aunque la prueba falle. Si una corrida anterior quedó cortada, los devuelve antes de empezar.
Solo para la base local (/tmp/mdb)."""
import contextlib,glob,os,subprocess
SQL=['mysql','--socket=/tmp/mdb/run/mysql.sock','agora_erp','-e']
CACHE=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','servidor','storage','cache-vivo')
def _sql(q):subprocess.run(SQL+[q],check=True)
def _limpiar_copias():
    for f in glob.glob(os.path.join(CACHE,'*')):
        try:os.remove(f)
        except OSError:pass
def devolver(ws):
    _sql(f"update agora_records set kind='report' where tenant_id={int(ws)} and kind='report-oculto'");_limpiar_copias()
@contextlib.contextmanager
def sin_reporte(ws=2):
    devolver(ws)
    _sql(f"update agora_records set kind='report-oculto' where tenant_id={int(ws)} and kind='report'");_limpiar_copias()
    try:yield int(ws)
    finally:devolver(ws)
