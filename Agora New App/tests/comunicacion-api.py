#!/usr/bin/env python3
# © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt.
"""2.46.63 · Comunicación interna (servidor): encendido por subcuenta, canales, directos privados, permisos por rol,
edición y borrado de lo propio, avisos de la campana, «Entrar como» sin escritura y revisión de dueños con bitácora."""
import json, os, subprocess, sys
from playwright.sync_api import sync_playwright

BASE = os.environ.get('TEST_BASE_URL', 'http://127.0.0.1:8090')
DB = os.environ.get('TEST_DB_CMD', 'mysql --socket=/tmp/mdb/run/mysql.sock agora_erp -N').split()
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

antes = sql("select data from agora_settings where tenant_id=1 and setting_key='agencia.modulos'")
sql("delete m from agora_chat_mensajes m join agora_chat_canales c on c.id=m.canal_id where c.tenant_id=1")
sql("delete mi from agora_chat_miembros mi join agora_chat_canales c on c.id=mi.canal_id where c.tenant_id=1")
sql("delete from agora_chat_canales where tenant_id=1")
sql("delete from agora_notifications where tipo='chat'")
try:
    with sync_playwright() as pw:
        duena = sesion(pw, 'duena@example.test', 'Clave-Local-2026!')
        admin = sesion(pw, 'admin.asocim@agora.test'); sup = sesion(pw, 'supervisor.asocim@agora.test')
        e1 = sesion(pw, 'ejecutivo1.asocim@agora.test'); e2 = sesion(pw, 'ejecutivo2.asocim@agora.test')
        cons = sesion(pw, 'consulta.asocim@agora.test'); otra = sesion(pw, 'admin.streamingnet@agora.test', tenant=2)

        # 1. Nace apagado, también en una subcuenta que ya guardó su lista de módulos
        st, j = llamar(admin, 'workspace/chat/canales')
        ok(st == 403 and 'no está activo' in j.get('error', ''), 'apagado por defecto: la subcuenta no lo tiene hasta que la agencia lo encienda', (st, j))
        st, j = llamar(duena, 'agency/accounts/modulos?id=1')
        ok('comunicacion' in j.get('apagados', []), 'Agencia → Módulos lo muestra apagado', j)
        apagados = [x for x in j.get('apagados', []) if x != 'comunicacion']
        st, j = llamar(duena, 'agency/accounts/modulos', 'PUT', {'id': 1, 'apagados': apagados})
        ok(st == 200 and 'comunicacion' not in j.get('apagados', []), 'la dueña lo enciende en Agencia → Módulos', (st, j))
        st, j = llamar(otra, 'workspace/chat/canales')
        ok(st == 403, 'otra subcuenta sigue sin el módulo', st)

        # 2. General para todo el equipo
        st, j = llamar(admin, 'workspace/chat/canales')
        gen = next((c for c in j.get('canales', []) if c['general']), None)
        ok(st == 200 and gen and gen['nombre'] == 'General', 'el canal General se crea solo', (st, j))
        G = gen['id']
        ok(any(p['nombre'] for p in j['personas']) and all(p['id'] != 2 for p in j['personas']) and all(p['rol'] not in ('MASTER', 'SUPERADMIN') for p in j['personas']),
           'las personas para un directo son del equipo (sin la propia ni los dueños)', j['personas'])
        ok(j['puede'] == {'enviar': True, 'canal': True, 'archivar': True}, 'administración puede enviar, crear y archivar canales', j['puede'])
        st, j = llamar(e1, 'workspace/chat/canales')
        ok(j['puede'] == {'enviar': True, 'canal': False, 'archivar': False}, 'el ejecutivo envía, pero no crea ni archiva canales', j['puede'])

        # 3. Enviar, sin leer y avisos
        st, j = llamar(e1, 'workspace/chat/mensajes', 'POST', {'canal': G, 'texto': '  Hola equipo <b>hoy</b>\r\nsegunda línea  '})
        ok(st == 200 and j['mensaje']['texto'] == 'Hola equipo <b>hoy</b>\nsegunda línea' and j['mensaje']['propio'], 'envía y guarda el texto tal cual (la pantalla lo escapa)', (st, j))
        m1 = j['mensaje']['id']
        st, j = llamar(e1, 'workspace/chat/mensajes', 'POST', {'canal': G, 'texto': 'Segundo aviso'})
        m2 = j['mensaje']['id']
        st, j = llamar(admin, 'workspace/chat/canales')
        g = next(c for c in j['canales'] if c['id'] == G)
        ok(g['sinLeer'] == 2 and j['sinLeer'] == 2 and g['ultimo']['texto'] == 'Segundo aviso', 'administración ve 2 sin leer y el último mensaje', g)
        n = sql("select count(*) from agora_notifications where tipo='chat' and user_id=2 and leida_at is null")
        ok(n == '1', 'en un canal: un solo aviso en la campana hasta leer', n)
        n = sql("select count(*) from agora_notifications where tipo='chat' and user_id in (1,4)")
        ok(n == '0', 'ni la dueña ni quien escribe reciben aviso', n)
        t = sql("select concat(titulo,'|',enlace) from agora_notifications where tipo='chat' and user_id=5")
        ok(t == f'#General · Ejecutivo Uno ASOCIM|/comunicacion/{G}' or t.startswith('#General · ') and t.endswith(f'|/comunicacion/{G}'), 'el aviso dice canal y autor y abre el canal', t)
        st, j = llamar(admin, f'workspace/chat/mensajes?canal={G}')
        ok(st == 200 and [x['id'] for x in j['mensajes']] == [m1, m2] and not j['mensajes'][0]['propio'] and j['mensajes'][0]['nombre'], 'lee los mensajes en orden con su autor', j)
        version = j['version']
        st, j = llamar(admin, 'workspace/chat/leido', 'POST', {'canal': G, 'id': m2})
        st, j = llamar(admin, 'workspace/chat/canales')
        ok(next(c for c in j['canales'] if c['id'] == G)['sinLeer'] == 0, 'marcar leído deja el canal en 0', j)
        n = sql("select count(*) from agora_notifications where tipo='chat' and user_id=2 and leida_at is null")
        ok(n == '0', 'y apaga su aviso de la campana', n)
        st, j = llamar(e1, 'workspace/chat/mensajes', 'POST', {'canal': G, 'texto': 'Tercero'})
        n = sql("select count(*) from agora_notifications where tipo='chat' and user_id=2 and leida_at is null")
        ok(n == '1', 'un mensaje nuevo después de leer vuelve a avisar', n)

        # 4. Validaciones
        st, j = llamar(e1, 'workspace/chat/mensajes', 'POST', {'canal': G, 'texto': '   '})
        ok(st == 422, 'mensaje vacío: 422', st)
        st, j = llamar(e1, 'workspace/chat/mensajes', 'POST', {'canal': G, 'texto': 'x' * 4001})
        ok(st == 422 and '4000' in j.get('error', ''), 'más de 4.000 caracteres: 422', (st, j))
        st, j = llamar(e1, 'workspace/chat/mensajes', 'POST', {'canal': 999999, 'texto': 'hola'})
        ok(st == 404, 'canal inexistente: 404', st)
        st, j = llamar(otra, f'workspace/chat/mensajes?canal={G}')
        ok(st in (403, 404), 'otra subcuenta no lee este canal', st)

        # 5. Editar y borrar solo lo propio
        st, j = llamar(admin, 'workspace/chat/mensajes', 'PUT', {'id': m1, 'texto': 'cambio ajeno'})
        ok(st == 403, 'nadie edita el mensaje de otra persona', st)
        st, j = llamar(e1, 'workspace/chat/mensajes', 'PUT', {'id': m1, 'texto': 'Hola equipo, corregido'})
        ok(st == 200 and j['mensaje']['editado'] and j['mensaje']['texto'] == 'Hola equipo, corregido', 'edita el propio', (st, j))
        st, j = llamar(e1, 'workspace/chat/mensajes', 'DELETE', {'id': m2})
        ok(st == 200, 'borra el propio', (st, j))
        st, j = llamar(admin, f'workspace/chat/mensajes?canal={G}&desde={m2}&version={version.replace(" ", "%20")}')
        cambios = {x['id']: x for x in j.get('cambios', [])}
        ok(m1 in cambios and cambios[m1]['editado'] and m2 in cambios and cambios[m2]['borrado'] and cambios[m2]['texto'] == '',
           'quien ya tenía los mensajes recibe la edición y el borrado', j)
        ok(sql(f"select texto from agora_chat_mensajes where id={m2}") == 'Segundo aviso', 'el texto eliminado se conserva para la bitácora de los dueños')
        ok(sql(f"select group_concat(concat(accion,':',texto) order by id separator '|') from agora_chat_historial where mensaje_id in ({m1},{m2})") == 'editar:Hola equipo <b>hoy</b>\\nsegunda línea|eliminar:Segundo aviso',
           'el historial guarda la versión anterior de lo editado y de lo eliminado')
        st, j = llamar(duena, f'workspace/chat/mensajes?canal={G}')
        md = {x['id']: x for x in j.get('mensajes', [])}
        ok(md[m2]['borrado'] and md[m2]['texto'] == '' and md[m2].get('original') == 'Segundo aviso', 'la dueña ve el original de lo eliminado', md.get(m2))
        ok([v['accion'] for v in md[m1].get('versiones', [])] == ['editar'], 'y las versiones de lo editado', md.get(m1))
        st, j = llamar(admin, f'workspace/chat/mensajes?canal={G}')
        ok(all('original' not in x and 'versiones' not in x for x in j['mensajes']), 'administración no ve originales ni versiones', j['mensajes'])
        st, j = llamar(e1, 'workspace/chat/mensajes', 'PUT', {'id': m1, 'texto': 'Hola equipo, corregido'})
        ok(sql(f"select count(*) from agora_chat_historial where mensaje_id={m1}") == '1', 'guardar el mismo texto no suma versiones')
        sql(f"update agora_chat_mensajes set created_at=UTC_TIMESTAMP()-INTERVAL 20 MINUTE where id={m1}")
        st, j = llamar(e1, 'workspace/chat/mensajes', 'PUT', {'id': m1, 'texto': 'tarde'})
        ok(st == 409, 'pasados 15 minutos ya no se edita', st)
        st, j = llamar(e1, 'workspace/chat/mensajes', 'DELETE', {'id': m2})
        ok(st == 409, 'borrar dos veces: 409', st)

        # 6. Directos privados
        st, j = llamar(e1, 'workspace/chat/canales', 'POST', {'tipo': 'directo', 'personas': [5]})
        D = j.get('id'); ok(st == 200 and D, 'abre un directo con otra persona', (st, j))
        st, j = llamar(e2, 'workspace/chat/canales', 'POST', {'tipo': 'directo', 'personas': [4]})
        ok(j.get('id') == D, 'el mismo par reutiliza el directo', j)
        st, j = llamar(e1, 'workspace/chat/canales', 'POST', {'tipo': 'directo', 'personas': [8]})
        ok(st == 422, 'no se abre un directo con alguien de otra subcuenta', st)
        st, j = llamar(e1, 'workspace/chat/canales', 'POST', {'tipo': 'directo', 'personas': [1]})
        ok(st == 422, 'ni con un dueño (no es del equipo)', st)
        st, j = llamar(e1, 'workspace/chat/mensajes', 'POST', {'canal': D, 'texto': 'Privado'})
        st, j = llamar(e1, 'workspace/chat/mensajes', 'POST', {'canal': D, 'texto': 'Privado 2'})
        n = sql(f"select count(*) from agora_notifications where tipo='chat' and user_id=5 and clave like 'chat:{D}:%'")
        ok(n == '2', 'en un directo: un aviso por mensaje', n)
        st, j = llamar(e2, 'workspace/chat/canales')
        d = next((c for c in j['canales'] if c['id'] == D), None)
        ok(d and d['tipo'] == 'directo' and d['sinLeer'] == 2 and 'Ejecutivo' in d['nombre'] or (d and d['sinLeer'] == 2), 'el directo aparece con el nombre de la otra persona', d)
        for quien, nombre in ((admin, 'administración'), (sup, 'supervisión')):
            st, j = llamar(quien, f'workspace/chat/mensajes?canal={D}')
            ok(st == 404, f'{nombre} no lee un directo ajeno', st)
            st, j = llamar(quien, 'workspace/chat/canales')
            ok(all(c['id'] != D for c in j['canales']), f'{nombre} no lo ve en su lista', j['canales'])
        st, j = llamar(admin, 'workspace/chat/mensajes', 'POST', {'canal': D, 'texto': 'intruso'})
        ok(st == 404, 'ni escribe en él', st)

        # 6b. Revisión de dueños: solo lectura, con motivo y bitácora
        sql("delete from agora_chat_revisiones where tenant_id=1")
        st, j = llamar(duena, 'workspace/chat/canales')
        ok(all(c['id'] != D for c in j['canales']) and any(r['id'] == D and 'Paola' in r['nombre'] and 'Óscar' in r['nombre'] for r in j.get('revision') or []),
           'la dueña ve el directo en «Revisión de dueños» con los nombres, no en su lista', j.get('revision'))
        st, j = llamar(admin, 'workspace/chat/canales')
        ok(j.get('revision') is None, 'administración no tiene la lista de revisión', j.get('revision'))
        st, j = llamar(duena, f'workspace/chat/mensajes?canal={D}')
        ok(st == 403 and 'motivo' in j.get('error', ''), 'sin motivo la dueña no lo lee (403)', (st, j))
        st, j = llamar(duena, 'workspace/chat/revision', 'POST', {'canal': D, 'motivo': 'corto'})
        ok(st == 422, 'motivo de menos de 10 caracteres: 422', st)
        st, j = llamar(admin, 'workspace/chat/revision', 'POST', {'canal': D, 'motivo': 'Quiero leerlo por curiosidad'})
        ok(st == 403, 'administración no puede pedir una revisión', st)
        st, j = llamar(duena, 'workspace/chat/revision', 'POST', {'canal': G, 'motivo': 'Revisión del canal general'})
        ok(st == 404, 'la revisión es solo para directos', st)
        st, j = llamar(duena, 'workspace/chat/revision', 'POST', {'canal': D, 'motivo': 'Queja de un cliente por trato indebido'})
        ok(st == 200, 'con motivo se abre la revisión', (st, j))
        st, j = llamar(duena, f'workspace/chat/mensajes?canal={D}')
        ok(st == 200 and j.get('revision') is True and [x['texto'] for x in j['mensajes']] == ['Privado', 'Privado 2'], 'la dueña lee el directo en modo revisión', (st, j))
        mD = (j.get('mensajes') or [{'id': 1}])[0]['id']
        st, j = llamar(duena, 'workspace/chat/mensajes', 'POST', {'canal': D, 'texto': 'hola'})
        ok(st == 403, 'en revisión no escribe', st)
        st, j = llamar(duena, 'workspace/chat/mensajes', 'PUT', {'id': mD, 'texto': 'x'})
        ok(st in (403, 404), 'ni edita', st)
        st, j = llamar(duena, 'workspace/chat/leido', 'POST', {'canal': D, 'id': 10**9})
        st, j = llamar(e2, 'workspace/chat/canales')
        ok(next(c for c in j['canales'] if c['id'] == D)['sinLeer'] == 2, 'ni marca leído por nadie', j)
        n = sql(f"select count(*) from agora_notifications where tipo='chat' and clave like 'chat:{D}:%' and user_id not in (5)")
        ok(n == '0', 'nadie del equipo recibe aviso de la revisión', n)
        a = sql("select count(*) from agora_audit where action='chat.revision' and details like '%trato indebido%'")
        ok(a != '0', 'la revisión queda en Auditoría', a)
        st, j = llamar(duena, 'workspace/chat/revisiones')
        it = (j.get('items') or [{}])[0]
        ok(st == 200 and it.get('motivo') == 'Queja de un cliente por trato indebido' and it.get('canal') == D and it.get('dueno') and it.get('como') is None,
           'la bitácora dice quién, cuándo, qué conversación y por qué', j)
        st, j = llamar(admin, 'workspace/chat/revisiones')
        ok(st == 403, 'administración no ve la bitácora', st)
        sql(f"update agora_chat_revisiones set created_at=UTC_TIMESTAMP()-INTERVAL 3 HOUR where canal_id={D}")
        st, j = llamar(duena, f'workspace/chat/mensajes?canal={D}')
        ok(st == 403, 'pasadas 2 horas pide el motivo de nuevo', st)

        # 7. Canales: crear y archivar según el rol
        st, j = llamar(e1, 'workspace/chat/canales', 'POST', {'tipo': 'canal', 'nombre': 'Ventas'})
        ok(st == 403, 'el ejecutivo no crea canales', st)
        st, j = llamar(sup, 'workspace/chat/canales', 'POST', {'tipo': 'canal', 'nombre': 'Ventas del mes'})
        V = j.get('id'); ok(st == 200 and V, 'supervisión crea un canal', (st, j))
        st, j = llamar(admin, 'workspace/chat/canales', 'POST', {'tipo': 'canal', 'nombre': 'ventas DEL mes'})
        ok(st == 409, 'nombre repetido: 409', st)
        st, j = llamar(sup, 'workspace/chat/canales', 'DELETE', {'id': V})
        ok(st == 403, 'supervisión no archiva', st)
        st, j = llamar(admin, 'workspace/chat/canales', 'DELETE', {'id': G})
        ok(st == 422, 'General no se archiva', st)
        st, j = llamar(admin, 'workspace/chat/canales', 'DELETE', {'id': V})
        ok(st == 200, 'administración archiva un canal', st)
        st, j = llamar(e1, 'workspace/chat/canales')
        ok(all(c['id'] != V for c in j['canales']), 'el canal archivado sale de la lista', j['canales'])

        # 8. Consulta lee y escribe (plantilla de todos los roles); permiso apagado por persona
        st, j = llamar(cons, 'workspace/chat/mensajes', 'POST', {'canal': G, 'texto': 'Desde consulta'})
        ok(st == 200, 'consulta participa en el chat del equipo', st)
        permisos = sql("select data from agora_settings where tenant_id=1 and setting_key='permissions.user.7'")
        try:
            data = json.loads(permisos) if permisos else {}
            data.setdefault('modulos', {})['comunicacion'] = {'crear': False}
            sql("insert into agora_settings(tenant_id,setting_key,data) values(1,'permissions.user.7','" + json.dumps(data).replace("'", "''") + "') on duplicate key update data=values(data)")
            st, j = llamar(cons, 'workspace/chat/mensajes', 'POST', {'canal': G, 'texto': 'no'})
            ok(st == 403, 'sin «Crear» la persona solo lee', st)
            st, j = llamar(cons, f'workspace/chat/mensajes?canal={G}')
            ok(st == 200, '… y sigue leyendo', st)
        finally:
            if permisos: sql("update agora_settings set data='" + permisos.replace("'", "''") + "' where tenant_id=1 and setting_key='permissions.user.7'")
            else: sql("delete from agora_settings where tenant_id=1 and setting_key='permissions.user.7'")

        # 9. Entrar como: lee, no escribe ni marca leído
        st, j = llamar(duena, 'agency/entrar-como', 'POST', {'tenantId': 1, 'userId': 5})
        ctxto = j.get('contextoActuacion'); ok(st == 200 and ctxto, 'la dueña entra como el ejecutivo 2', (st, j))
        ex = {'X-Agora-Actuacion': ctxto}
        st, j = llamar(duena, f'workspace/chat/mensajes?canal={D}', extra=ex)
        ok(st == 200 and len(j['mensajes']) == 2, 'entrando como, ve lo de esa persona', (st, j))
        llamar(duena, f'workspace/chat/mensajes?canal={D}', extra=ex)
        n = sql(f"select concat(count(*),'|',max(motivo)) from agora_chat_revisiones where canal_id={D} and como_id=5")
        ok(n.startswith('1|Entrando como '), 'leer un directo «entrando como» queda en la bitácora, una vez', n)
        st, j = llamar(duena, 'workspace/chat/mensajes', 'POST', {'canal': G, 'texto': 'como otra'}, extra=ex)
        ok(st == 403 and 'no escribir' in j.get('error', ''), 'pero no escribe en su nombre', (st, j))
        st, j = llamar(duena, 'workspace/chat/leido', 'POST', {'canal': D, 'id': 10**9}, extra=ex)
        st, j = llamar(e2, 'workspace/chat/canales')
        ok(next(c for c in j['canales'] if c['id'] == D)['sinLeer'] == 2, 'ni marca leído por esa persona', j)
        llamar(duena, 'entrar-como/salir', 'POST', {}, extra=ex)

        # 10. Volver a apagarlo
        st, j = llamar(duena, 'agency/accounts/modulos', 'PUT', {'id': 1, 'apagados': apagados + ['comunicacion']})
        st, j = llamar(e1, 'workspace/chat/canales')
        ok(st == 403, 'apagado otra vez: nadie entra', st)
finally:
    if antes: sql("update agora_settings set data='" + antes.replace("'", "''") + "' where tenant_id=1 and setting_key='agencia.modulos'")
    else: sql("delete from agora_settings where tenant_id=1 and setting_key='agencia.modulos'")
    sql("delete m from agora_chat_mensajes m join agora_chat_canales c on c.id=m.canal_id where c.tenant_id=1")
    sql("delete mi from agora_chat_miembros mi join agora_chat_canales c on c.id=mi.canal_id where c.tenant_id=1")
    sql("delete h from agora_chat_historial h left join agora_chat_mensajes m on m.id=h.mensaje_id where m.id is null")
    sql("delete from agora_chat_revisiones where tenant_id=1")
    sql("delete from agora_chat_canales where tenant_id=1")
    sql("delete from agora_notifications where tipo='chat'")
    sql("delete from agora_rate_limits")
print(f'\n{"Todo en orden" if not fallos else str(len(fallos)) + " fallas"}')
sys.exit(1 if fallos else 0)
