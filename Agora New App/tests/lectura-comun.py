#!/usr/bin/env python3
# © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt.
"""2.50.28 · El lector de números del navegador y el del servidor dan lo mismo, y el mes de Venezuela tiene sus límites en UTC."""
import json, re, subprocess
from pathlib import Path
R = Path(__file__).resolve().parent.parent
CASOS = [('1.234,56', {}, 1234.56), ('1,234.56', {}, 1234.56), ('1,500.00', {}, 1500), ('1.500', {}, 1500), ('1,500', {}, 1500), ('3.5', {}, 3.5),
         ('25,5', {}, 25.5), ('0.125', {}, .125), ('1.245.670,10', {}, 1245670.1), ('1,245,670', {}, 1245670), ('US$ 1.500,50', {}, 1500.5), ('Bs. 300', {}, 300),
         ('256,432', {'tasa': True}, 256.432), ('256.432', {'tasa': True}, 256.432), ('16,000', {'pct': True}, 16), ('3.5 %', {'pct': True}, 3.5),
         ('', {}, None), ('abc', {}, 'NaN'), ('1.2.3', {}, 'NaN'), ('1,23,456', {}, 'NaN'), ('-40,5', {}, -40.5), ('1e5', {}, 'NaN'), ('12.34,56', {}, 'NaN')]
js = re.search(r'function numeroVE\(.*?\n}\n', (R / 'fuente/app/nucleo-base.js').read_text(), re.S)[0]
n = json.loads(subprocess.run(['node', '-e', js + 'console.log(JSON.stringify(JSON.parse(process.argv[1]).map(([v,o])=>{const n=numeroVE(v,o);return Number.isNaN(n)?"NaN":n})))', json.dumps(CASOS)], capture_output=True, text=True, check=True).stdout)
php = "require 'servidor/app/src/Core/Lectura.php';use Agora\\Core\\Lectura as L;echo json_encode([array_map(function($c){$n=L::numero($c[0],!empty($c[1]['tasa']),!empty($c[1]['pct']));return is_float($n)&&is_nan($n)?'NaN':$n;},json_decode($argv[1],true)),L::limitesMes('2026-12'),L::ahora(strtotime('2027-01-01T02:00:00Z'))->format('Y-m-d')]);"
p, lim, noche = json.loads(subprocess.run(['php', '-r', php, json.dumps(CASOS)], cwd=R, capture_output=True, text=True, check=True).stdout)
mal = 0
def ok(x, t, d=''):
    global mal; mal += not x; print(('PASS ' if x else 'FALLA ') + t + ('' if x else f' {d}'))
for (v, o, e), a, b in zip(CASOS, n, p): ok(a == e and b == e, f'«{v}» {o or ""} = {e}', (a, b))
ok(lim == ['2026-12-01 04:00:00', '2027-01-01 04:00:00'], 'diciembre va de las 4:00 UTC del 1 a las 4:00 UTC del 1 de enero', lim)
ok(noche == '2026-12-31', 'a las 10 p. m. del 31 de diciembre sigue siendo 31', noche)
raise SystemExit(1 if mal else 0)
