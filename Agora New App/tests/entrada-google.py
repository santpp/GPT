#!/usr/bin/env python3
# © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt.
"""2.47.0 · Entrada nueva y «Continuar con Google».
Firma tokens con una llave RSA propia, publica su JWKS en un servidor local y prueba que el servidor:
 acepta solo tokens válidos de usuarios existentes, rechaza firma, audiencia, emisor, vencimiento y correo sin verificar,
 y que la pantalla muestra el botón solo con google_client_id. Restaura config.php al terminar."""
import base64, http.server, json, os, re, subprocess, sys, threading, time
from cryptography.hazmat.primitives.asymmetric import rsa, padding
from cryptography.hazmat.primitives import hashes
from playwright.sync_api import sync_playwright

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
B = os.environ.get('TEST_BASE_URL', 'http://127.0.0.1:8090')
DB = os.environ.get('TEST_DB_CMD', 'mysql --socket=/tmp/mdb/run/mysql.sock agora_erp -N').split()
CFG = os.path.join(RAIZ, 'servidor', 'config', 'config.php')
CACHE = os.path.join(RAIZ, 'servidor', 'storage', 'cache-vivo', 'jwks-google.json')
CLIENTE = 'prueba-123.apps.googleusercontent.com'
fallos = []
def ok(c, m, extra=''):
    print(('OK   ' if c else 'FALLA') + ' ' + m + ('' if c else f' · {extra}'))
    if not c: fallos.append(m)
def sql(q): return subprocess.run(DB + ['-e', q], capture_output=True, text=True, check=True).stdout.strip()
b64 = lambda b: base64.urlsafe_b64encode(b).rstrip(b'=').decode()
def entero(n): return b64(n.to_bytes((n.bit_length() + 7) // 8, 'big'))

llave = rsa.generate_private_key(public_exponent=65537, key_size=2048)
otra = rsa.generate_private_key(public_exponent=65537, key_size=2048)
pub = llave.public_key().public_numbers()
JWKS = json.dumps({'keys': [{'kty': 'RSA', 'kid': 'k1', 'alg': 'RS256', 'use': 'sig', 'n': entero(pub.n), 'e': entero(pub.e)}]}).encode()

class H(http.server.BaseHTTPRequestHandler):
    def do_GET(self):
        self.send_response(200); self.send_header('Content-Type', 'application/json'); self.end_headers(); self.wfile.write(JWKS)
    def log_message(self, *a): pass
srv = http.server.HTTPServer(('127.0.0.1', 8097), H); threading.Thread(target=srv.serve_forever, daemon=True).start()

def token(correo, aud=CLIENTE, iss='https://accounts.google.com', exp=3600, verificado=True, firma=None, kid='k1'):
    h = b64(json.dumps({'alg': 'RS256', 'kid': kid, 'typ': 'JWT'}).encode())
    ahora = int(time.time())
    c = b64(json.dumps({'iss': iss, 'aud': aud, 'email': correo, 'email_verified': verificado, 'iat': ahora - 5, 'exp': ahora + exp, 'sub': '1'}).encode())
    s = (firma or llave).sign(f'{h}.{c}'.encode(), padding.PKCS1v15(), hashes.SHA256())
    return f'{h}.{c}.{b64(s)}'

original = open(CFG, encoding='utf-8').read()
def config(activo):
    txt = original if not activo else re.sub(r"\n\];\s*$", f"\n 'google_client_id'=>'{CLIENTE}','google_jwks'=>'http://127.0.0.1:8097/jwks.json',\n];\n", original)
    open(CFG, 'w', encoding='utf-8').write(txt)

try:
    if os.path.exists(CACHE): os.remove(CACHE)
    sql("delete from agora_rate_limits")
    with sync_playwright() as pw:
        def llamar(ruta, body=None):
            ctx = pw.request.new_context()
            csrf = ctx.get(B + '/api/session/csrf').json()['csrf']
            r = ctx.fetch(B + '/api/' + ruta, method='POST' if body is not None else 'GET', headers={'X-CSRF-Token': csrf, 'Content-Type': 'application/json'}, data=json.dumps(body) if body is not None else None)
            try: j = r.json()
            except Exception: j = {}
            return r.status, j, ctx
        # Sin configurar: apagado
        config(False)
        st, j, _ = llamar('login/opciones')
        ok(st == 200 and j.get('google') is None, 'sin google_client_id, Google está apagado', j)
        st, j, _ = llamar('login/google', {'token': token('admin.asocim@agora.test')})
        ok(st == 409, 'sin configurar, entrar con Google responde 409 (no un error del servidor)', (st, j))
        br = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH', '/opt/pw-browsers/chromium'), args=['--no-sandbox'])
        pg = br.new_page(viewport={'width': 1280, 'height': 800}); pg.goto(B + '/entrar'); pg.wait_for_timeout(1500)
        ok(pg.locator('[data-pv="google"]').is_visible() and pg.locator('.lg-bio').is_visible(), 'pantalla: Google y Acceso biométrico se ven siempre'); pg.click('[data-pv="google"]'); pg.wait_for_timeout(500); ok('todavía no está activado' in pg.inner_text('.lg-card .fld-err'), 'pantalla: sin configurar, Google dice que falta activarlo'); pg.click('.lg-bio'); pg.wait_for_timeout(500); ok('no tiene huella' in pg.inner_text('.lg-card .fld-err'), 'pantalla: sin sensor, la biometría lo explica')
        ok(pg.locator('.lg-legal a[href="/terminos.html"]').count() == 1 and pg.locator('.lg-pie').count() == 1, 'pantalla: pie legal y pie de Ágora')
        ok(pg.locator('text=Apple').count() == 0 and pg.locator('text=Llave de acceso').count() == 0 and pg.locator('video').count() == 0, 'sin Apple, sin llave de acceso y sin video')
        # Configurado
        config(True)
        st, j, _ = llamar('login/opciones')
        ok(j.get('google') == CLIENTE, 'con google_client_id, opciones lo publica', j)
        pg.goto(B + '/entrar'); pg.wait_for_timeout(1500)
        ok(pg.locator('[data-pv="google"]').is_visible() and pg.locator('.lg-otros').is_visible(), 'pantalla: aparece «Google» en «o continúa con»')
        for n, w in (('teléfono', 390), ('ordenador', 1280)):
            pg.set_viewport_size({'width': w, 'height': 844}); pg.wait_for_timeout(300)
            ok(pg.evaluate("document.documentElement.scrollWidth<=innerWidth+1"), f'{n}: nada se desborda')
        br.close()
        st, j, ctx = llamar('login/google', {'token': token('admin.asocim@agora.test'), 'recordar': False})
        ok(st == 200 and (j.get('usuario') or {}).get('correo') == 'admin.asocim@agora.test' or j.get('codigo') is True, 'token válido de un usuario existente: entra (o pide el código si toca)', (st, j))
        if st == 200 and j.get('usuario'):
            ok(ctx.get(B + '/api/me').status == 200, 'queda la sesión abierta')
        casos = [
            ('firma de otra llave', token('admin.asocim@agora.test', firma=otra), 401),
            ('otra audiencia', token('admin.asocim@agora.test', aud='otro.apps.googleusercontent.com'), 401),
            ('otro emisor', token('admin.asocim@agora.test', iss='https://evil.example'), 401),
            ('vencido', token('admin.asocim@agora.test', exp=-3600), 401),
            ('correo sin verificar', token('admin.asocim@agora.test', verificado=False), 401),
            ('kid desconocido', token('admin.asocim@agora.test', kid='zz'), 401),
            ('correo sin usuario en Ágora', token('nadie@example.test'), 401),
            ('token roto', 'no.es-un.token-valido', 401),
        ]
        for nombre, t, esperado in casos:
            sql("delete from agora_rate_limits")
            st, j, _ = llamar('login/google', {'token': t})
            ok(st == esperado and 'codigo' in j, f'rechaza: {nombre} ({esperado} con código de error)', (st, j))
        ok(sql("select count(*) from agora_access_log where uso='google' and evento='invalido'") != '0', 'el intento con un correo sin acceso queda en Accesos')
        st, j, _ = llamar('login/google', {'token': token('nadie@example.test')})
        ok('GoogleUser' not in json.dumps(j) and 'googleapis' not in json.dumps(j), 'los mensajes no muestran datos técnicos', j)
finally:
    open(CFG, 'w', encoding='utf-8').write(original)
    if os.path.exists(CACHE): os.remove(CACHE)
    sql("delete from agora_rate_limits"); srv.shutdown()
print(f'\n{"Todo en orden" if not fallos else str(len(fallos)) + " fallas"}')
sys.exit(1 if fallos else 0)
