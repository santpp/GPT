#!/usr/bin/env python3
# © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt.
"""Agora New App 2.39.1 · Convenio de ASOCIM (pedidos del usuario):
 1. Ningún párrafo deja una línea sola en la página siguiente («fecha efectiva del pago.» quedaba sola en la página 2).
 2. La columna «Firma/Sello Admón.» del cronograma es un solo cuadro con el sello de Administración, la firma del
    Director de Finanzas y su nombre (también con pocos meses, sin salirse del cuadro).
 3. La vista previa se ve dentro de la app (pdf.js desde nuestro servidor), sin marco que en el iPhone dice «Open».
 4. «Descargar PDF» y «Ocultar vista previa» alineados.
 5. Productos → Rubros: una descripción larga no ensancha el panel ni la página.
Requiere la API local en :8090. Borra los convenios de prueba.
Uso: python3 tests/fixes-2391.py"""
import os,re,json
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'fixes-2370.py'),encoding='utf-8').read().split('creados=[]')[0])
creados=[]
E='ejecutivo1.asocim@agora.test'
def convenio(c,meses,cpm=1):
    st,d=c.call('contratos','POST',{'cliente':{'nombre':'Yuly Eunice Navas Callaspo','cedula':'V-14.943.155','telefono':'+58 414 1234567','correo':'vista.2391@example.test'},
        'curso':{'cuota_mensual':'105','meses':meses,'mes_inicio':'2027-01','cuotas_por_mes':cpm,'inscripcion':'20','descuento':'0'}})
    creados.append(d.get('uid'));return st,d
def paginas(pdf):
    f=tempfile.NamedTemporaryFile(suffix='.pdf',delete=False);f.write(pdf);f.close();out=[]
    n=int(re.search(r'Pages:\s+(\d+)',subprocess.run(['pdfinfo',f.name],capture_output=True,text=True).stdout).group(1))
    for i in range(1,n+1):out.append(subprocess.run(['pdftotext','-f',str(i),'-l',str(i),'-layout',f.name,'-'],capture_output=True,text=True).stdout)
    os.unlink(f.name);return out
try:
    a=C(E)
    for meses,cpm in ((10,1),(12,1),(3,1),(5,2)):
        st,d=convenio(a,meses,cpm);U=d['uid']
        st,pdf=crudo(a,f'contratos/{U}/pdf/previa');pp=paginas(pdf)
        ok(st==200 and len(pp)==6,f'{meses} meses ({cpm} por mes): el convenio sigue en 6 páginas ({len(pp)})')
        # ninguna página (después de la 1) empieza con una sola línea suelta que termina un párrafo
        suelta=[]
        for i,t in enumerate(pp[1:],2):
            lin=[l.strip() for l in t.splitlines() if l.strip() and not l.strip().startswith(('ACUERDO','EDUCATIVOS','ASOCIM'))]
            if len(lin)>1 and re.match(r'^[a-záéíóúñ]',lin[0]) and lin[0].endswith('.') and len(lin[0])<70:suelta.append((i,lin[0]))
        ok(not suelta,f'{meses} meses: ninguna página empieza con la última línea suelta de un párrafo {suelta}')
        an=pp[-1]
        ok('Morgado Ramírez' in an and 'Director de Finanzas' in an,f'{meses} meses: el cronograma lleva el nombre del Director de Finanzas')
        _,im=pdf_txt(pdf)
        ok(im.count('\n')-2>=6,f'{meses} meses: el PDF trae las imágenes de los sellos y firmas ({im.count(chr(10))-2})')
        if meses==10:  # 2.46.19 · la firma de la página 1 reserva su alto: el párrafo de la mora puede pasar entero a la 2, pero nunca partido
            pag=next((p for p in pp if 'fecha efectiva del pago.' in p),'');lin=[l.strip() for l in pag.splitlines() if l.strip() and not l.strip().startswith(('ACUERDO','EDUCATIVOS','ASOCIM'))]
            k=next((i for i,l in enumerate(lin) if 'fecha efectiva del pago.' in l),0)
            ok(k>0,f'el párrafo de la mora termina en la misma página donde sigue el texto anterior (no queda «fecha efectiva del pago.» suelta) ({lin[max(0,k-1)][:60] if lin else ""})')
    # Vista previa en la app
    st,d=convenio(a,10);U=d['uid'];errs=[];reqs=[]
    with sync_playwright() as p:
        br=p.chromium.launch(executable_path='/opt/pw-browsers/chromium',args=['--no-sandbox'])
        for w,h,nom in ((390,844,'teléfono'),(1280,800,'escritorio')):
            ctx=br.new_context(viewport={'width':w,'height':h});pg=ctx.new_page()
            pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('request',lambda r:reqs.append(r.url))
            pg.goto(B+'/entrar');pg.wait_for_timeout(1200);pg.locator('input').first.fill(E);pg.locator('input[type=password]').fill(P);pg.keyboard.press('Enter');pg.wait_for_timeout(3500)
            pg.goto(B+'/contratos/'+U);pg.wait_for_selector('agora-pdf canvas',timeout=25000);pg.wait_for_timeout(2500)
            ok(pg.locator('agora-pdf canvas').count()==6 and pg.locator('iframe.pdf-frame').count()==0,f'{nom}: la vista previa se ve en la app, 6 páginas dibujadas, sin marco')
            bx=[pg.locator('.pdf-acts .btn').nth(i).bounding_box() for i in range(pg.locator('.pdf-acts .btn').count())]
            ok(len(bx)==2 and abs(bx[0]['y']-bx[1]['y'])<1 and abs(bx[0]['height']-bx[1]['height'])<1,f'{nom}: «Descargar PDF» y «Ocultar vista previa» alineados {[(round(b["y"]),round(b["height"])) for b in bx]}')
            ok(pg.evaluate('document.documentElement.scrollWidth')<=w,f'{nom}: sin desborde')
            pg.locator('[data-pdf-toggle]').click();pg.wait_for_timeout(300)
            ok(pg.locator('agora-pdf').count()==0 and 'Ver vista previa' in pg.locator('[data-pdf-toggle]').inner_text(),f'{nom}: «Ocultar vista previa» la cierra')
            pg.locator('[data-pdf-toggle]').click();pg.wait_for_selector('agora-pdf canvas',timeout=10000)
            ctx.close()
        # 5. Rubros con descripción larga (reporte del usuario): no ensancha el panel ni la página
        def largo(route):
            r=route.fetch();d=r.json()
            if d.get('rubros'):d['rubros'][0]['descripcion']='Programas de aprendizaje, talleres y certificaciones en idiomas extranjeros para toda la familia y empresas'
            route.fulfill(response=r,body=json.dumps(d))
        for w,h in ((1366,768),(390,844)):
            ctx=br.new_context(viewport={'width':w,'height':h});pg=ctx.new_page();pg.on('pageerror',lambda e:errs.append(str(e)))
            pg.goto(B+'/entrar');pg.wait_for_timeout(1200);pg.locator('input').first.fill('admin.asocim@agora.test');pg.locator('input[type=password]').fill(P);pg.keyboard.press('Enter');pg.wait_for_timeout(3500)
            pg.route('**/api/workspace/productos*',largo);pg.goto(B+'/productos');pg.wait_for_selector('.prod-rubros .prod-rub-ed',timeout=15000);pg.wait_for_timeout(800)
            m=pg.evaluate("()=>{const s=document.querySelector('.prod-rubros');const b=[...s.querySelectorAll('.prod-rub b')].map(x=>Math.round(x.getBoundingClientRect().right));return {sw:s.scrollWidth,cw:s.clientWidth,doc:document.documentElement.scrollWidth,b}}")
            ok(m['sw']<=m['cw'] and m['doc']<=w,f'{w}px: Rubros con descripción larga no se desborda {m}')
            ok(len(set(m['b']))==1,f'{w}px: los números de cada rubro quedan alineados {m["b"]}')
            ctx.close()
        br.close()
    ok(sum(1 for r in reqs if '/pdf/previa' in r)==2,'al ocultar y volver a ver no se descarga otra vez (una vez por sesión)')
    ok(any('/assets/pdfjs/pdf.worker.min.js' in r for r in reqs) and not any('cdn' in r for r in reqs),'el visor sale de nuestro servidor (sin CDN)')
    ok(not errs,f'sin errores en la página ({errs[:3]})')
finally:
    for u in creados:
        if u:db(f"delete from agora_records where kind='contract' and uid='{u}'");db(f"delete from agora_signatures where contract_uid='{u}'")
print(n,'comprobaciones')
