#!/usr/bin/env python3
# © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt.
"""2.48.0 · Buzón de comunicados y Agenda del equipo (servidor): encendido por subcuenta, permisos por rol,
destinatarios fijados al publicar, leído y retirar, reuniones con invitados, conflicto de versión, respuesta,
cancelación, recordatorio del cron y «Entrar como» sin escritura."""
import json, os, subprocess
from datetime import datetime, timedelta, timezone
from playwright.sync_api import sync_playwright

BASE = os.environ.get('TEST_BASE', 'http://127.0.0.1:8090')
DB = os.environ.get('TEST_DB_CMD', 'mysql --socket=/tmp/mdb/run/mysql.sock agora_erp -N').split()
RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CLAVE = 'Agora-Pruebas-2026!'
fallos = []
def ok(c, m, extra=''):
    print(('OK   ' if c else 'FALLA') + ' ' + m + ('' if c else f' · {extra}'))
    if not c: fallos.append(m)
def sql(q):
    return subprocess.run(DB + ['-e', q], capture_output=True, text=True, check=True).stdout.strip()

def sesion(pw, correo, clave=CLAVE, tenant=1):
    ctx = pw.request.new_context()
    sql("delete from agora_rate_limits")
    csrf = ctx.get(BASE + '/api/session/csrf').json()['csrf']
    h = {'X-CSRF-Token': csrf, 'Content-Type': 'application/json'}
    r = ctx.post(BASE + '/api/login', headers=h, data={'correo': correo, 'clave': clave})
    assert r.ok, r.text()
    h['X-Workspace-ID'] = str(tenant)
    return ctx, h

def llamar(s, ruta, metodo='GET', body=None, extra=None):
    ctx, h = s
    r = ctx.fetch(BASE + '/api/' + ruta, method=metodo, headers=h | (extra or {}), data=json.dumps(body) if body is not None else None)
    try: j = r.json()
    except Exception: j = {}
    return r.status, j

def iso(d): return d.strftime('%Y-%m-%dT%H:%M:%S') + 'Z'

import urllib.request
try: urllib.request.urlopen(BASE + '/api/health', timeout=30).read()  # aplica la migración 031 si falta
except Exception: pass
antes = sql("select data from agora_settings where tenant_id=1 and setting_key='agencia.modulos'")
sql("delete d from agora_comunicado_dest d join agora_comunicados c on c.id=d.comunicado_id where c.tenant_id in (1,2)")
sql("delete from agora_comunicados where tenant_id in (1,2)")
sql("delete i from agora_reunion_invitados i join agora_reuniones r on r.id=i.reunion_id where r.tenant_id in (1,2)")
sql("delete from agora_reuniones where tenant_id in (1,2)")
sql("delete from agora_notifications where tipo in ('buzon','agenda')")
try:
    with sync_playwright() as pw:
        duena = sesion(pw, 'duena@example.test', 'Clave-Local-2026!')
        admin = sesion(pw, 'admin.asocim@agora.test'); sup = sesion(pw, 'supervisor.asocim@agora.test')
        e1 = sesion(pw, 'ejecutivo1.asocim@agora.test'); e2 = sesion(pw, 'ejecutivo2.asocim@agora.test')
        cons = sesion(pw, 'consulta.asocim@agora.test'); otra = sesion(pw, 'admin.streamingnet@agora.test', tenant=2)

        # 1. Nacen apagados; la agencia los enciende
        for ruta in ('workspace/buzon', 'workspace/agenda'):
            st, j = llamar(admin, ruta)
            ok(st == 403 and 'no está activo' in j.get('error', ''), f'{ruta}: apagado por defecto', (st, j))
        st, j = llamar(duena, 'agency/accounts/modulos?id=1')
        ok('buzon' in j.get('apagados', []) and 'agenda' in j.get('apagados', []), 'Agencia → Módulos los muestra apagados', j)
        apagados = [x for x in j.get('apagados', []) if x not in ('buzon', 'agenda')]
        st, j = llamar(duena, 'agency/accounts/modulos', 'PUT', {'id': 1, 'apagados': apagados})
        ok(st == 200 and 'buzon' not in j.get('apagados', []) and 'agenda' not in j.get('apagados', []), 'la dueña los enciende', (st, j))
        st, _ = llamar(otra, 'workspace/buzon'); ok(st == 403, 'otra subcuenta sigue sin el Buzón', st)

        # 2. Buzón: quién publica
        st, j = llamar(admin, 'workspace/buzon')
        ok(st == 200 and j['puedePublicar'] and j['puedeRetirar'] and j['recibidos'] == [], 'administración puede publicar y retirar', (st, j))
        st, j = llamar(sup, 'workspace/buzon'); ok(j.get('puedePublicar') and not j.get('puedeRetirar'), 'supervisión publica pero no retira lo ajeno', j)
        st, j = llamar(e1, 'workspace/buzon'); ok(st == 200 and not j['puedePublicar'], 'el ejecutivo solo lee', j)
        st, j = llamar(e1, 'workspace/buzon', 'POST', {'titulo': 'x', 'cuerpo': 'y'})
        ok(st == 403, 'el ejecutivo no puede publicar', (st, j))

        # 3. Validaciones
        st, j = llamar(admin, 'workspace/buzon', 'POST', {'titulo': '', 'cuerpo': 'y'}); ok(st == 422, 'sin título: rechazado', (st, j))
        st, j = llamar(admin, 'workspace/buzon', 'POST', {'titulo': 't', 'cuerpo': 'x' * 4001}); ok(st == 422, 'cuerpo de más de 4000: rechazado', (st, j))
        st, j = llamar(admin, 'workspace/buzon', 'POST', {'titulo': 't', 'cuerpo': 'y', 'para': ['MASTER']}); ok(st == 422, 'rol de dueño: rechazado', (st, j))
        st, j = llamar(admin, 'workspace/buzon', 'POST', {'titulo': 't', 'cuerpo': 'y', 'importancia': 'urgente'}); ok(st == 422, 'importancia inventada: rechazada', (st, j))

        # 4. Publicar para todos
        st, j = llamar(admin, 'workspace/buzon', 'POST', {'titulo': 'Cierre del mes <b>', 'cuerpo': 'Recuerden cargar\nlas ventas.', 'importancia': 'alta', 'para': 'todos'})
        c = j.get('comunicado', {})
        activos = int(sql("select count(*) from agora_users where active=1 and local_tenant_id=1 and role not in ('MASTER','SUPERADMIN') and id<>2"))
        ok(st == 200 and c.get('destinatarios') == activos and c.get('leidos') == 0 and c['titulo'] == 'Cierre del mes <b>', 'publica para todo el equipo activo (sin la autora ni los dueños)', (st, j, activos))
        C1 = c['id']
        n = sql(f"select count(*) from agora_notifications where clave='buzon:{C1}'")
        ok(n == str(activos), 'cada destinatario recibe el aviso en la campana', n)
        ok(sql(f"select titulo from agora_notifications where clave='buzon:{C1}' and user_id=4") == 'Importante · Cierre del mes <b>', 'el aviso marca lo importante', '')
        ok(sql("select count(*) from agora_notifications where clave='buzon:%d' and user_id in (1,2,8)" % C1) == '0', 'ni la autora, ni la dueña, ni otra subcuenta lo reciben', '')
        st, j = llamar(e1, 'workspace/buzon')
        r = next((x for x in j.get('recibidos', []) if x['id'] == C1), None)
        ok(r and r['leido'] is None and j['sinLeer'] == 1 and r['autor'] and r['importancia'] == 'alta', 'el ejecutivo lo ve sin leer', j)
        st, j = llamar(otra, 'workspace/buzon/leido', 'POST', {'id': C1})
        ok(st in (403, 404), 'otra subcuenta no puede tocarlo', (st, j))

        # 5. Solo para algunos roles
        st, j = llamar(sup, 'workspace/buzon', 'POST', {'titulo': 'Solo ejecutivos', 'cuerpo': 'Reunión de ventas', 'para': ['EJECUTIVO']})
        C2 = j['comunicado']['id']
        ok(st == 200 and j['comunicado']['para'] == ['EJECUTIVO'], 'supervisión publica para un rol', (st, j))
        st, j = llamar(cons, 'workspace/buzon'); ok(all(x['id'] != C2 for x in j['recibidos']), 'consulta no lo recibe', j)
        st, j = llamar(e2, 'workspace/buzon'); ok(any(x['id'] == C2 for x in j['recibidos']), 'el ejecutivo 2 sí', j)

        # 6. Leído
        st, j = llamar(e1, 'workspace/buzon/leido', 'POST', {'id': C1})
        ok(st == 200 and j['marcado'], 'marca leído', (st, j))
        ok(sql(f"select leida_at is not null from agora_notifications where clave='buzon:{C1}' and user_id=4") == '1', '… y apaga su aviso de la campana', '')
        st, j = llamar(e1, 'workspace/buzon/leido', 'POST', {'id': C1}); ok(not j.get('marcado'), 'marcar dos veces no cambia nada', j)
        st, j = llamar(admin, 'workspace/buzon')
        e = next(x for x in j['enviados'] if x['id'] == C1)
        ok(e['leidos'] == 1 and e['destinatarios'] == activos, 'quien publica ve cuántos lo leyeron', e)

        # 7. Retirar
        st, j = llamar(sup, 'workspace/buzon', 'DELETE', {'id': C1}); ok(st == 403, 'supervisión no retira lo de otra persona', (st, j))
        st, j = llamar(sup, 'workspace/buzon', 'DELETE', {'id': C2}); ok(st == 200, 'pero sí lo suyo', (st, j))
        st, j = llamar(e2, 'workspace/buzon'); ok(all(x['id'] != C2 for x in j['recibidos']), 'lo retirado desaparece del buzón', j)
        ok(sql(f"select count(*) from agora_notifications where clave='buzon:{C2}' and leida_at is null") == '0', 'y sus avisos quedan leídos', '')
        ok(int(sql("select count(*) from agora_audit where action in ('buzon.publicado','buzon.retirado')")) >= 3, 'publicar y retirar quedan en la auditoría', '')

        # 8. Agenda: crear con validaciones
        ini = (datetime.now(timezone.utc) + timedelta(days=1)).replace(minute=0, second=0, microsecond=0)
        base = {'titulo': 'Revisión semanal', 'inicio': iso(ini), 'fin': iso(ini + timedelta(hours=1)), 'lugar': 'Sala 1', 'invitados': [4, 5]}
        st, j = llamar(admin, 'workspace/agenda', 'POST', base | {'fin': iso(ini)}); ok(st == 422, 'termina antes de empezar: rechazada', (st, j))
        st, j = llamar(admin, 'workspace/agenda', 'POST', base | {'fin': iso(ini + timedelta(hours=13))}); ok(st == 422, 'más de 12 horas: rechazada', (st, j))
        st, j = llamar(admin, 'workspace/agenda', 'POST', base | {'enlace': 'javascript:alert(1)'}); ok(st == 422, 'enlace que no es https: rechazado', (st, j))
        st, j = llamar(admin, 'workspace/agenda', 'POST', base | {'invitados': [8]}); ok(st == 422, 'no se invita a gente de otra subcuenta', (st, j))
        st, j = llamar(admin, 'workspace/agenda', 'POST', base | {'inicio': '2026-13-01T10:00:00Z'}); ok(st == 422, 'fecha imposible: rechazada', (st, j))
        st, j = llamar(cons, 'workspace/agenda', 'POST', base); ok(st == 403, 'consulta no crea reuniones', (st, j))
        st, j = llamar(admin, 'workspace/agenda', 'POST', base | {'enlace': 'https://meet.example/abc'})
        R1 = j.get('reunion', {})
        ok(st == 200 and R1.get('organizo') and [i['id'] for i in R1['invitados']] == [4, 5] and R1['inicio'] == iso(ini), 'administración crea una reunión con dos invitados', (st, j))
        ok(sql(f"select count(*) from agora_notifications where tipo='agenda' and clave='agenda:{R1['id']}:1'") == '2', 'los invitados reciben la invitación', '')
        st, j = llamar(e1, 'workspace/agenda', 'POST', base | {'titulo': 'Choque', 'invitados': [5]})
        ok(st == 200 and j.get('choques'), 'una reunión a la misma hora avisa del choque', (st, j))
        R2 = j['reunion']

        # 9. Quién ve qué
        desde, hasta = iso(ini - timedelta(days=1)), iso(ini + timedelta(days=2))
        st, j = llamar(e2, f'workspace/agenda?desde={desde}&hasta={hasta}'); ok({r['id'] for r in j['reuniones']} == {R1['id'], R2['id']}, 'el invitado ve sus reuniones', j)
        st, j = llamar(cons, f'workspace/agenda?desde={desde}&hasta={hasta}'); ok(j['reuniones'] == [], 'quien no está invitado no las ve', j)
        st, j = llamar(admin, f'workspace/agenda?desde={desde}&hasta={hasta}'); ok(len(j['reuniones']) == 2 and j['veTodo'], 'administración ve toda la agenda', j)
        st, j = llamar(cons, f'workspace/agenda?id={R1["id"]}'); ok(st == 404, 'ni abriendo el enlace directo', (st, j))
        st, j = llamar(e1, f'workspace/agenda?id={R1["id"]}'); ok(st == 200 and j['reuniones'][0]['id'] == R1['id'], 'el invitado la abre desde el aviso', (st, j))
        st, j = llamar(e1, f'workspace/agenda?desde={desde}&hasta={iso(ini + timedelta(days=90))}'); ok(st == 422, 'rango de más de 62 días: rechazado', (st, j))

        # 10. Responder, editar con versión, cancelar
        st, j = llamar(e1, 'workspace/agenda/respuesta', 'POST', {'id': R1['id'], 'respuesta': 'si'}); ok(st == 200 and j['reunion']['miRespuesta'] == 'si', 'el invitado confirma', (st, j))
        st, j = llamar(e2, 'workspace/agenda/respuesta', 'POST', {'id': R1['id'], 'respuesta': 'no'}); ok(st == 200, 'otro dice que no', (st, j))
        ok(sql(f"select count(*) from agora_notifications where user_id=2 and clave like 'agenda-resp:{R1['id']}:%'") == '1', 'la organizadora recibe el «no asistirá»', '')
        st, j = llamar(cons, 'workspace/agenda/respuesta', 'POST', {'id': R1['id'], 'respuesta': 'si'}); ok(st == 403, 'quien no está invitado no responde', (st, j))
        st, j = llamar(e1, 'workspace/agenda', 'PUT', base | {'id': R1['id'], 'version': R1['version']}); ok(st == 403, 'un invitado no cambia la reunión', (st, j))
        nueva = base | {'id': R1['id'], 'version': R1['version'], 'inicio': iso(ini + timedelta(hours=2)), 'fin': iso(ini + timedelta(hours=3)), 'invitados': [4, 6]}
        st, j = llamar(admin, 'workspace/agenda', 'PUT', nueva)
        ok(st == 200 and j['reunion']['version'] == R1['version'] + 1 and all(i['respuesta'] == 'pendiente' for i in j['reunion']['invitados']), 'cambiar la hora deja a todos por confirmar', (st, j))
        ok([i['id'] for i in j['reunion']['invitados']] == [4, 6], 'quita y suma invitados', j['reunion']['invitados'])
        st, j = llamar(admin, 'workspace/agenda', 'PUT', nueva); ok(st == 409, 'guardar sobre una versión vieja: conflicto', (st, j))
        st, j = llamar(e1, 'workspace/agenda', 'DELETE', {'id': R1['id']}); ok(st == 403, 'un invitado no la cancela', (st, j))
        st, j = llamar(e1, 'workspace/agenda', 'DELETE', {'id': R2['id'], 'motivo': 'Se movió'}); ok(st == 200 and j['reunion']['estado'] == 'cancelada', 'quien organiza cancela la suya', (st, j))
        ok(sql(f"select count(*) from agora_notifications where clave='agenda:{R2['id']}:cancelada'") == '1', 'avisa la cancelación al invitado (no a quien la cancela)', '')
        st, j = llamar(e2, 'workspace/agenda/respuesta', 'POST', {'id': R2['id'], 'respuesta': 'si'}); ok(st == 422, 'una cancelada no se responde', (st, j))

        # 11. Recordatorio del cron (15 min antes)
        sql(f"update agora_reuniones set inicio=UTC_TIMESTAMP()+INTERVAL 10 MINUTE, fin=UTC_TIMESTAMP()+INTERVAL 40 MINUTE where id={R1['id']}")
        env = os.environ | {'APP_ENV': 'development', 'AGORA_GHL_FAKE': 'http://127.0.0.1:8099'}
        for _ in range(2): subprocess.run(['php', '-r', f'require "{RAIZ}/servidor/bootstrap.php"; echo \\Agora\\Controllers\\Agenda::recordatorios(new \\Agora\\Core\\DB($config["db"]));'], env=env, capture_output=True, text=True)
        n = sql(f"select count(*) from agora_notifications where clave like 'agenda-rec:{R1['id']}:%'")
        ok(n == '3', 'el recordatorio llega una vez a la organizadora y a los invitados', n)

        # 12. Entrar como: ve, pero no actúa
        st, j = llamar(duena, 'agency/entrar-como', 'POST', {'tenantId': 1, 'userId': 5})
        ex = {'X-Agora-Actuacion': j.get('contextoActuacion', '')}
        st, j = llamar(duena, 'workspace/buzon', extra=ex); ok(st == 200 and not j['puedePublicar'], 'entrando como, ve su buzón sin publicar', (st, j))
        st, j = llamar(duena, 'workspace/buzon/leido', 'POST', {'id': C1}, extra=ex); ok(st == 403, 'ni marca leído por esa persona', (st, j))
        st, j = llamar(duena, 'workspace/agenda/respuesta', 'POST', {'id': R1['id'], 'respuesta': 'si'}, extra=ex); ok(st == 403, 'ni responde una reunión en su nombre', (st, j))
        llamar(duena, 'entrar-como/salir', 'POST', {}, extra=ex)

        # 13. Permisos por persona: quitarle «crear» de la Agenda al ejecutivo
        permisos = sql("select data from agora_settings where tenant_id=1 and setting_key='permissions.user.4'")
        try:
            sql("""insert into agora_settings(tenant_id,setting_key,data) values(1,'permissions.user.4','{"modulos":{"agenda":{"crear":false}}}') on duplicate key update data=values(data)""")
            st, j = llamar(e1, 'workspace/agenda', 'POST', base); ok(st == 403, 'sin «Crear» en la Agenda no crea reuniones', (st, j))
            st, j = llamar(e1, 'workspace/agenda'); ok(st == 200 and not j['puedeCrear'], '… y la pantalla lo sabe', j)
        finally:
            if permisos: sql("update agora_settings set data='" + permisos.replace("'", "''") + "' where tenant_id=1 and setting_key='permissions.user.4'")
            else: sql("delete from agora_settings where tenant_id=1 and setting_key='permissions.user.4'")

        # 14. Apagar otra vez
        st, j = llamar(duena, 'agency/accounts/modulos', 'PUT', {'id': 1, 'apagados': apagados + ['buzon', 'agenda']})
        st, _ = llamar(e1, 'workspace/buzon'); ok(st == 403, 'apagado otra vez: nadie entra', st)
finally:
    if antes: sql("update agora_settings set data='" + antes.replace("'", "''") + "' where tenant_id=1 and setting_key='agencia.modulos'")
    else: sql("delete from agora_settings where tenant_id=1 and setting_key='agencia.modulos'")

print('\n' + ('TODO BIEN' if not fallos else f'{len(fallos)} FALLAS'))
raise SystemExit(1 if fallos else 0)
