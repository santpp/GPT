#!/usr/bin/env python3
# © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt.
"""Agora New App 2.46.56 · Refactorización, paso 1: une fuente/app/*.js en public_html/assets/agora-app.js.

La fuente del ERP del navegador vive en fuente/app/, un archivo por módulo (orden en fuente/app/orden.json).
El navegador sigue recibiendo un solo agora-app.js: los archivos se unen en ese orden dentro de la misma función
que se llama sola de siempre ((() => { … })();), así nada sale a window sin querer y no hay esperas entre scripts.

  python3 tools/unir-app.py            escribe public_html/assets/agora-app.js
  python3 tools/unir-app.py --check    sale con 1 si agora-app.js no corresponde a la fuente (lo usa package.py)

Cada archivo de fuente/app empieza con 3 líneas fijas (derechos, "use strict", qué es); se quitan al unir."""
import os,sys,json
RAIZ=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FUENTE=os.path.join(RAIZ,'fuente','app');DESTINO=os.path.join(RAIZ,'public_html','assets','agora-app.js')
DERECHOS='/* © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt. */'
def unir():
    orden=json.load(open(os.path.join(FUENTE,'orden.json'),encoding='utf-8'));cuerpos=[]
    for n in orden:
        t=open(os.path.join(FUENTE,n),encoding='utf-8').read();l=t.split('\n',3)
        if len(l)<4 or l[0]!=DERECHOS or l[1]!='"use strict";' or not l[2].startswith('/* Ágora · '):sys.exit(f'fuente/app/{n}: las 3 primeras líneas deben ser derechos, "use strict" y la descripción')
        c=l[3]
        if c.endswith('\n'):c=c[:-1]   # el generador añade un salto final a cada archivo
        cuerpos.append(c)
    return (DERECHOS+'\n"use strict";\n/* GENERADO por tools/unir-app.py desde fuente/app/ ('+', '.join(orden)+'). No se edita aquí: se edita la fuente y se vuelve a unir. */\n(() => {'
            +''.join(cuerpos)+'\n})();\n')
t=unir()
if '--check' in sys.argv:
    actual=open(DESTINO,encoding='utf-8').read() if os.path.exists(DESTINO) else ''
    if actual!=t:sys.exit('agora-app.js no corresponde a fuente/app: corre python3 tools/unir-app.py')
    print('agora-app.js corresponde a fuente/app');sys.exit(0)
open(DESTINO,'w',encoding='utf-8').write(t);print(f'agora-app.js: {t.count(chr(10))} líneas desde fuente/app')
