#!/usr/bin/env python3
# © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt.
"""Pruebas del ERP según lo que cambió (desde la refactorización, cada módulo vive en su archivo).

  python3 tools/pruebas.py                 # lo cambiado contra main (commits, cambios sin guardar y archivos nuevos)
  python3 tools/pruebas.py --desde HEAD~1  # contra otro punto
  python3 tools/pruebas.py --listar        # solo dice qué correría y por qué
  python3 tools/pruebas.py --todas         # la regresión completa (antes de actualizar main)
  python3 tools/pruebas.py x.py y.py       # esas pruebas

Qué entra: el grupo «siempre», las pruebas que cambiaron, y por cada archivo cambiado lo que diga tools/pruebas-mapa.json
(pruebas cuyo texto contiene sus claves, su grupo y sus pruebas fijas). Un CSS suma el grupo «estilos»; un archivo
que el mapa no conoce suma «nucleo». Entre una prueba y otra: cuenta simulada limpia, límites borrados, 1 s de pausa.
Deja una línea por prueba con su tiempo y el detalle en el directorio de salidas (AGORA_SALIDAS, por defecto /tmp/agora-pruebas)."""
import fnmatch, json, os, re, subprocess, sys, time
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
TESTS = RAIZ / 'tests'
MAPA = json.loads((RAIZ / 'tools' / 'pruebas-mapa.json').read_text())
DB = os.environ.get('TEST_DB_CMD', 'mysql --socket=/tmp/mdb/run/mysql.sock agora_erp -N')
SALIDAS = Path(os.environ.get('AGORA_SALIDAS', '/tmp/agora-pruebas'))
NO_SON = {'fake-ghl.py', 'redundancias.py', 'venta-cuenta.py'}  # herramientas y la prueba que no se puede repetir
ARGS = {'motor-puente.py': ['duena@example.test', 'Clave-Local-2026!'], 'permisos.py': ['duena@example.test', 'Clave-Local-2026!']}

def todas():
    return sorted(p.name for p in TESTS.glob('*.py') if '_' not in p.name and p.name not in NO_SON)

def git(*a):
    return subprocess.run(['git', *a], cwd=RAIZ, capture_output=True, text=True).stdout.split('\n')

def cambiados(desde):
    base = desde or (git('merge-base', 'HEAD', 'origin/main')[0].strip() or 'main')
    pref = 'Agora New App/'
    fs = set(git('diff', '--name-only', '--relative', base)) | set(git('ls-files', '--others', '--exclude-standard'))
    return sorted(f.removeprefix(pref) for f in fs if f and not f.endswith(('.zip', '.sha256', '.md')))

def regla(f):
    for k, v in MAPA['archivos'].items():
        if f == k or (k.endswith('/') and f.startswith(k)): return v
    return None

def elegir(fs):
    textos = {t: (TESTS / t).read_text(errors='ignore') for t in todas()}
    elegidas = {t: 'siempre' for t in MAPA['siempre']}
    def sumar(ts, porque):
        for t in ts:
            if t in textos: elegidas.setdefault(t, porque)
    for f in fs:
        if f.startswith('tests/') and f.endswith('.py'):
            sumar([Path(f).name], 'la prueba cambió'); continue
        if f.startswith('tests/') or f.startswith('tools/') or f.startswith('docs'): continue
        if f.endswith('.css'):
            sumar(MAPA['estilos'], f'estilos ({Path(f).name})'); continue
        r = regla(f)
        if r is None:
            sumar(MAPA['nucleo'], f'núcleo ({f})'); continue
        if r.get('grupo'): sumar(MAPA[r['grupo']], f'{r["grupo"]} ({Path(f).name})')
        sumar(r.get('pruebas', []), Path(f).name)
        for c in r.get('claves', []):
            sumar([t for t, x in textos.items() if c in x], f'{Path(f).name}: «{c}»')
    return elegidas

def correr(lista):
    SALIDAS.mkdir(parents=True, exist_ok=True)
    env = os.environ | {'CHROMIUM_PATH': os.environ.get('CHROMIUM_PATH', '/opt/pw-browsers/chromium'), 'TEST_DB_CMD': DB}
    esc = json.loads((TESTS / 'escenarios-fake.json').read_text()) if (TESTS / 'escenarios-fake.json').exists() else {}
    malas, t_total = [], time.time()
    for i, t in enumerate(lista, 1):
        for p in subprocess.run(['pgrep', '-f', 'fake-ghl.py 8099'], capture_output=True, text=True).stdout.split():
            subprocess.run(['kill', p])
        time.sleep(0.5)
        subprocess.Popen(['python3', 'tests/fake-ghl.py', '8099'], cwd=RAIZ, env=os.environ | esc.get(t, {}),
                         stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, start_new_session=True)
        time.sleep(1.5)
        subprocess.run(DB.split() + ['-e', "delete from agora_rate_limits; update ghl_sync_state set request_not_before=0, failures=0; delete from app_state where name like 'creados:%'"])
        t0 = time.time()
        try:
            r = subprocess.run(['python3', t, *ARGS.get(t, [])], cwd=TESTS, env=env, capture_output=True, text=True, timeout=900)
            out, rc = r.stdout + r.stderr, r.returncode
        except subprocess.TimeoutExpired as e:
            out, rc = (e.stdout or b'').decode(errors='ignore') + '\nTIEMPO AGOTADO (900 s)', 124
        (SALIDAS / (t + '.log')).write_text(out)
        primera = next((l for l in out.splitlines() if re.search(r'FALLA|^FAIL|Error|AGOTADO', l)), '')
        ok = rc == 0 and not re.search(r'^FALLA|^FAIL|Traceback', out, re.M)
        if not ok: malas.append(t)
        print(f'[{i}/{len(lista)}] {"OK   " if ok else "FALLA"} {t} · {time.time() - t0:.0f} s{"" if ok else " · " + primera[:160]}', flush=True)
        time.sleep(1)
    print(f'\n{len(lista) - len(malas)} de {len(lista)} bien en {(time.time() - t_total) / 60:.1f} min' + (f' · fallaron: {", ".join(malas)}' if malas else ''))
    return 1 if malas else 0

if __name__ == '__main__':
    a = sys.argv[1:]
    desde = a[a.index('--desde') + 1] if '--desde' in a else None
    nombres = [x for x in a if x.endswith('.py')]
    if '--todas' in a: elegidas = {t: 'todas' for t in todas()}
    elif nombres: elegidas = {t: 'pedida' for t in nombres}
    else:
        fs = cambiados(desde)
        print(f'{len(fs)} archivos cambiados')
        elegidas = elegir(fs)
    print(f'{len(elegidas)} de {len(todas())} pruebas')
    if '--listar' in a:
        for t, p in sorted(elegidas.items()): print(f'  {t:34} {p}')
        sys.exit(0)
    # El grupo «siempre» primero (es rápido y avisa de lo más básico); el resto en orden alfabético.
    orden = [t for t in MAPA['siempre'] if t in elegidas] + sorted(t for t in elegidas if t not in MAPA['siempre'])
    sys.exit(correr(orden))
