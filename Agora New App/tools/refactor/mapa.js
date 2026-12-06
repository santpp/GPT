#!/usr/bin/env node
// © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt.
/* Agora New App 2.41.0 · Motor de la refactorización de agora-app.js (PREPARADO, NO APLICADO).
   Pedido del usuario: «prepara el motor para la refactorización (no se hará todavía)». Plan: docs/decisiones.md (Etapa 1).

   Lee public_html/assets/agora-app.js con el analizador de TypeScript (sin cambiarlo) y escribe TODO en tools/refactor/salida/:
     node tools/refactor/mapa.js              mapa.json + PLAN.md: secciones, módulo de cada una (plan.json), qué declara cada
                                              módulo, qué importa y exporta, variables de estado que se escriben desde otro
                                              módulo (necesitan «setter»), pantallas envueltas varias veces, efectos que cambian
                                              de orden, nombres que usan otros archivos o el HTML (hay que dejarlos en window).
     node tools/refactor/mapa.js --trozos     paso 1a: parte el archivo EN ORDEN y sin imports (salida/trozos/NN-modulo.js)
                                              y comprueba que unidos dan el archivo original byte a byte.
     node tools/refactor/mapa.js --modulos    paso 1b: módulos ES de prueba (salida/modulos/) con imports, exports, setters y el
                                              router agora-app.mod.js; después corre verificar.js sobre ellos.
   Nunca escribe en public_html. Aplicar la refactorización es otra entrega, cuando el usuario avise. */
'use strict';
const fs = require('fs'), path = require('path'), cp = require('child_process');
let ts; try { ts = require('typescript'); } catch { ts = require(path.join(cp.execSync('npm root -g').toString().trim(), 'typescript')); }

const RAIZ = path.resolve(__dirname, '..', '..');
const ORIGEN = path.join(RAIZ, 'public_html', 'assets', 'agora-app.js');
const SALIDA = path.join(__dirname, 'salida');
const PLAN = JSON.parse(fs.readFileSync(path.join(__dirname, 'plan.json'), 'utf8'));
const args = process.argv.slice(2);

function programa(archivos) {
  const opciones = {allowJs: true, checkJs: false, noEmit: true, target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext,
    lib: ['lib.es2022.d.ts', 'lib.dom.d.ts', 'lib.dom.iterable.d.ts']};
  const p = ts.createProgram(archivos, opciones);
  return {p, ch: p.getTypeChecker()};
}
const esFuncion = n => ts.isFunctionLike(n) || ts.isClassStaticBlockDeclaration(n);
const nombresDeEnlace = (n, out = []) => {
  if (ts.isIdentifier(n)) out.push(n);
  else if (ts.isObjectBindingPattern(n) || ts.isArrayBindingPattern(n)) n.elements.forEach(e => !ts.isOmittedExpression(e) && nombresDeEnlace(e.name, out));
  return out;
};
const ASIG = new Set([ts.SyntaxKind.EqualsToken, ts.SyntaxKind.PlusEqualsToken, ts.SyntaxKind.MinusEqualsToken, ts.SyntaxKind.AsteriskEqualsToken,
  ts.SyntaxKind.SlashEqualsToken, ts.SyntaxKind.PercentEqualsToken, ts.SyntaxKind.BarBarEqualsToken, ts.SyntaxKind.AmpersandAmpersandEqualsToken,
  ts.SyntaxKind.QuestionQuestionEqualsToken, ts.SyntaxKind.BarEqualsToken, ts.SyntaxKind.AmpersandEqualsToken]);
/* ¿Este identificador se escribe? (x = …, x += …, x++, ++x, [x] = …) */
function escritura(id) {
  let n = id, p = id.parent;
  while (p && (ts.isParenthesizedExpression(p))) { n = p; p = p.parent; }
  if (ts.isBinaryExpression(p) && p.left === n && ASIG.has(p.operatorToken.kind)) return {tipo: 'asig', nodo: p};
  if ((ts.isPrefixUnaryExpression(p) || ts.isPostfixUnaryExpression(p)) && (p.operator === ts.SyntaxKind.PlusPlusToken || p.operator === ts.SyntaxKind.MinusMinusToken)) return {tipo: ts.isPrefixUnaryExpression(p) ? 'pre' : 'post', nodo: p};
  for (let x = p; x; x = x.parent) {
    if (ts.isBinaryExpression(x) && x.operatorToken.kind === ts.SyntaxKind.EqualsToken && (ts.isArrayLiteralExpression(x.left) || ts.isObjectLiteralExpression(x.left)) && id.pos >= x.left.pos && id.end <= x.left.end) return {tipo: 'desestructura', nodo: x};
    if (ts.isStatement(x)) break;
  }
  return null;
}
function rotulo(trivia) {
  const m = [...trivia.matchAll(/\/\*\s*(?:-{6,}\s*([^\n*]+?)\s*(?:-{3,}|\n)|={6,}\s*\n\s*([^\n]+))/g)].pop();
  return m ? (m[1] || m[2]).replace(/[-=]+\s*$/, '').trim() : null;
}

/* ---------- 1. Leer y mapear ---------- */
function mapear() {
  const texto = fs.readFileSync(ORIGEN, 'utf8');
  const {p, ch} = programa([ORIGEN]);
  const sf = p.getSourceFile(ORIGEN);
  const linea = pos => sf.getLineAndCharacterOfPosition(pos).line + 1;
  const regla = t => { for (const [mod, re] of PLAN.reglas) if (new RegExp(re, 'i').test(t)) return mod; return null; };
  const decl = new Map(); // símbolo → {nombre, i, mutable}
  let seccion = '(inicio del archivo)', modulo = 'comunes/nucleo.js';
  /* El archivo es una función que se llama sola: (() => { … })(). Se mapea lo de adentro. */
  const lista = sf.statements.flatMap(s => {
    const e = ts.isExpressionStatement(s) && ts.isCallExpression(s.expression) ? s.expression.expression : null;
    const f = e && ts.isParenthesizedExpression(e) ? e.expression : null;
    return f && (ts.isArrowFunction(f) || ts.isFunctionExpression(f)) && ts.isBlock(f.body) && f.body.statements.length > 50 ? [...f.body.statements] : [s];
  });
  const st = lista.map((s, i) => {
    const trivia = texto.slice(s.getFullStart(), s.getStart(sf));
    const r = rotulo(trivia); if (r) { seccion = r; modulo = regla(r) || modulo; }
    const nombres = [];
    if (ts.isVariableStatement(s)) {
      const mutable = !(s.declarationList.flags & ts.NodeFlags.Const);
      for (const d of s.declarationList.declarations) for (const id of nombresDeEnlace(d.name)) nombres.push({id, mutable, var: !(s.declarationList.flags & (ts.NodeFlags.Let | ts.NodeFlags.Const))});
    } else if ((ts.isFunctionDeclaration(s) || ts.isClassDeclaration(s)) && s.name) nombres.push({id: s.name, mutable: false, var: ts.isFunctionDeclaration(s)});
    for (const n of nombres) { const sym = ch.getSymbolAtLocation(n.id); if (sym) decl.set(sym, {nombre: n.id.text, i, mutable: n.mutable, var: n.var}); }
    return {i, desde: s.getFullStart(), hasta: s.end, lineas: [linea(s.getStart(sf)), linea(s.end)], seccion, modulo,
      declara: nombres.map(n => n.id.text), efecto: !nombres.length && !ts.isEmptyStatement(s), usa: new Map(), lee: new Set(), escribe: [], inmediato: new Set()};
  });
  // referencias
  lista.forEach((s, i) => {
    const visitar = n => {
      if (ts.isIdentifier(n)) {
        let sym = ch.getSymbolAtLocation(n);
        if (n.parent && ts.isShorthandPropertyAssignment(n.parent)) sym = ch.getShorthandAssignmentValueSymbol(n.parent) || sym;
        const d = sym && decl.get(sym);
        if (d && !(st[i].declara.includes(n.text) && d.i === i)) {
          st[i].usa.set(d.nombre, d.i);
          const w0 = escritura(n); if (!(w0 && w0.tipo === 'asig' && w0.nodo.operatorToken.kind === ts.SyntaxKind.EqualsToken)) st[i].lee.add(d.nombre);
          let diferido = false; for (let x = n.parent; x && x !== s.parent; x = x.parent) if (esFuncion(x)) { diferido = true; break; }
          if (!diferido) st[i].inmediato.add(d.nombre);
          const w = escritura(n); if (w) st[i].escribe.push({nombre: d.nombre, dueno: d.i, tipo: w.tipo, nodo: w.nodo, id: n});
        } else if (d && d.i === i) {
          const w = escritura(n); if (w && !ts.isVariableDeclaration(n.parent)) st[i].escribe.push({nombre: d.nombre, dueno: i, tipo: w.tipo, nodo: w.nodo, id: n});
        }
      }
      ts.forEachChild(n, visitar);
    };
    ts.forEachChild(s, visitar);
  });
  return {texto, sf, st, decl};
}

/* ---------- 2. Resumen por módulo ---------- */
function resumir({texto, st}) {
  const mods = {};
  const M = m => mods[m] ||= {lineas: 0, declara: [], importa: {}, exporta: new Set(), tramos: 0, efectos: 0};
  let prev = null;
  for (const s of st) {
    const m = M(s.modulo); m.lineas += s.lineas[1] - s.lineas[0] + 1; m.declara.push(...s.declara); if (s.efecto) m.efectos++;
    if (s.modulo !== prev) m.tramos++; prev = s.modulo;
    for (const [nombre, j] of s.usa) {
      const otro = st[j].modulo; if (otro === s.modulo) continue;
      if (s.lee.has(nombre)) { (m.importa[otro] ||= new Set()).add(nombre); M(otro).exporta.add(nombre); }
      else (m.importa[otro] ||= new Set());
    }
  }
  // estado: variables (let/var) que se escriben desde un módulo que no es el suyo
  const estado = {};
  for (const s of st) for (const w of s.escribe) if (st[w.dueno].modulo !== s.modulo) (estado[w.nombre] ||= {dueno: st[w.dueno].modulo, desde: new Set(), formas: new Set()}).desde.add(s.modulo), estado[w.nombre].formas.add(w.tipo);
  // pantallas envueltas: V.x.mounted / V.x.render / V.x = … asignados en varios sitios
  const envueltas = {};
  for (const s of st) for (const m of texto.slice(s.desde, s.hasta).matchAll(/\bV\.([A-Za-z_]\w*)(?:\.(mounted|render))?\s*=(?!=)/g)) (envueltas[m[1] + (m[2] ? '.' + m[2] : '')] ||= []).push(`${s.modulo}:${s.lineas[0]}`);
  for (const k of Object.keys(envueltas)) if (envueltas[k].length < 2) delete envueltas[k];
  // riesgos: código que corre al cargar y usa algo de un módulo que, con imports, todavía no se evaluó
  const orden = []; for (const s of st) if (!orden.includes(s.modulo)) orden.push(s.modulo);
  const riesgos = [];
  for (const s of st) for (const n of s.inmediato) { const j = s.usa.get(n); const otro = st[j].modulo;
    if (otro !== s.modulo && orden.indexOf(otro) > orden.indexOf(s.modulo)) riesgos.push(`${s.modulo}:${s.lineas[0]} usa «${n}» de ${otro} al cargar`); }
  /* Como todo vive dentro de la función, ningún otro archivo ni el HTML ve sus nombres: lo que sale a window ya se escribe
     explícito (window.AgoraUI = …) y viaja tal cual. Igual se listan esas salidas para revisarlas. */
  const fuera = {};
  for (const s of st) for (const m of texto.slice(s.desde, s.hasta).matchAll(/\bwindow\.([A-Za-z_$][\w$]*)\s*=(?!=)/g)) (fuera[m[1]] ||= []).push(`${s.modulo}:${s.lineas[0]}`);
  return {mods, estado, envueltas, riesgos, orden, fuera};
}

function escribirPlan(mapa, res) {
  fs.mkdirSync(SALIDA, {recursive: true});
  const secciones = []; let ult = null;
  for (const s of mapa.st) if (!ult || ult.titulo !== s.seccion) secciones.push(ult = {titulo: s.seccion, modulo: s.modulo, lineas: [s.lineas[0], s.lineas[1]]}); else ult.lineas[1] = s.lineas[1];
  const json = {origen: path.relative(RAIZ, ORIGEN), lineas: mapa.texto.split('\n').length, sentencias: mapa.st.length, secciones,
    modulos: Object.fromEntries(Object.entries(res.mods).map(([k, m]) => [k, {lineas: m.lineas, tramos: m.tramos, efectos: m.efectos, declara: m.declara.length,
      importa: Object.fromEntries(Object.entries(m.importa).map(([a, b]) => [a, [...b].sort()])), exporta: [...m.exporta].sort()}])),
    estado: Object.fromEntries(Object.entries(res.estado).map(([k, e]) => [k, {dueno: e.dueno, desde: [...e.desde], formas: [...e.formas]}])),
    envueltas: res.envueltas, riesgos: res.riesgos, usadosFuera: res.fuera, ordenDeCarga: res.orden};
  fs.writeFileSync(path.join(SALIDA, 'mapa.json'), JSON.stringify(json, null, 1));
  const L = [];
  L.push(`# Plan de refactorización · Etapa 1 (propuesta, sin aplicar)`, '', `Generado por \`tools/refactor/mapa.js\` el ${new Date().toISOString().slice(0, 16).replace('T', ' ')}.`,
    `Archivo: \`${json.origen}\` · ${json.lineas} líneas · ${json.sentencias} sentencias de primer nivel · ${secciones.length} secciones.`, '',
    '## Módulos propuestos', '', '| Módulo | Líneas | Tramos | Declara | Exporta | Importa de | Efectos al cargar |', '|---|---:|---:|---:|---:|---|---:|');
  for (const [k, m] of Object.entries(json.modulos)) L.push(`| ${k} | ${m.lineas} | ${m.tramos} | ${m.declara} | ${m.exporta.length} | ${Object.entries(m.importa).map(([a, b]) => `${a} (${b.length})`).join(', ') || '—'} | ${m.efectos} |`);
  L.push('', '«Tramos» > 1: el módulo está repartido en varios trozos del archivo. Al juntarlos cambia el orden de sus efectos al cargar; revisar las pantallas envueltas.', '',
    `## Estado compartido (${Object.keys(json.estado).length} variables se escriben desde otro módulo: necesitan setter)`, '');
  for (const [k, e] of Object.entries(json.estado)) L.push(`- \`${k}\` · de ${e.dueno} · la escriben ${e.desde.join(', ')} (${e.formas.join(', ')})`);
  L.push('', `## Pantallas envueltas varias veces (${Object.keys(json.envueltas).length})`, '');
  for (const [k, v] of Object.entries(json.envueltas)) L.push(`- \`V.${k}\`: ${v.join(' → ')}`);
  L.push('', `## Riesgos de orden al cargar (${json.riesgos.length})`, '', ...json.riesgos.slice(0, 200).map(r => '- ' + r));
  L.push('', `## Lo que el archivo publica en window (${Object.keys(json.usadosFuera).length}: viaja tal cual con su módulo)`, '');
  for (const [k, v] of Object.entries(json.usadosFuera)) L.push(`- \`${k}\`: ${v.join(', ')}`);
  L.push('', '## Secciones', '', '| Líneas | Sección | Módulo |', '|---|---|---|', ...secciones.map(s => `| ${s.lineas[0]}–${s.lineas[1]} | ${s.titulo.replace(/\|/g, '/')} | ${s.modulo} |`));
  fs.writeFileSync(path.join(SALIDA, 'PLAN.md'), L.join('\n') + '\n');
  console.log(`Mapa: ${json.lineas} líneas · ${json.sentencias} sentencias · ${Object.keys(json.modulos).length} módulos · ${Object.keys(json.estado).length} variables de estado · ${Object.keys(json.envueltas).length} envueltas · ${json.riesgos.length} riesgos · ${Object.keys(json.usadosFuera).length} salidas a window`);
  console.log('→ ' + path.relative(RAIZ, path.join(SALIDA, 'PLAN.md')));
}

/* ---------- 3a. Trozos en orden, sin imports (comprobación byte a byte) ---------- */
function trozos({texto, st}) {
  const dir = path.join(SALIDA, 'trozos'); fs.rmSync(dir, {recursive: true, force: true}); fs.mkdirSync(dir, {recursive: true});
  const partes = []; let cur = null;
  st.forEach((s, k) => { const desde = k === 0 ? 0 : st[k - 1].hasta; if (!cur || cur.modulo !== s.modulo) partes.push(cur = {modulo: s.modulo, desde, hasta: s.hasta}); else cur.hasta = s.hasta; });
  partes.at(-1).hasta = texto.length;
  const nombres = partes.map((p, i) => `${String(i + 1).padStart(3, '0')}-${p.modulo.replace(/\//g, '_')}`);
  partes.forEach((p, i) => fs.writeFileSync(path.join(dir, nombres[i]), texto.slice(p.desde, p.hasta)));
  const unido = nombres.map(n => fs.readFileSync(path.join(dir, n), 'utf8')).join('');
  const igual = unido === texto;
  console.log(`Trozos: ${partes.length} archivos en ${path.relative(RAIZ, dir)} · unidos = original: ${igual ? 'SÍ' : 'NO'}`);
  if (!igual) process.exitCode = 1;
}

/* ---------- 3b. Módulos ES de prueba ---------- */
function modulos(mapa, res) {
  const {texto, st} = mapa, dir = path.join(SALIDA, 'modulos');
  fs.rmSync(dir, {recursive: true, force: true});
  const set = n => `set_${n}`;
  // reescrituras de escrituras ajenas (x = v → set_x(v)) sobre el texto original, por posición
  const src = mapa.sf, cambios = [];
  for (const s of st) for (const w of s.escribe) if (w.nombre in res.estado && st[w.dueno].modulo !== s.modulo) cambios.push({a: w.nodo.getStart(src), b: w.nodo.end, w});
  cambios.sort((x, y) => x.a - y.a || y.b - x.b);
  /* Texto de [a, b) con las escrituras de adentro ya cambiadas (también las anidadas: x = (y = 1)). */
  const pintar = (a, b) => {
    let t = '', desde = a;
    for (const c of cambios) { if (c.a < desde || c.b > b) continue; t += texto.slice(desde, c.a) + cambiar(c); desde = c.b; }
    return t + texto.slice(desde, b);
  };
  const cambiar = ({w}) => {
    const n = w.nodo, id = w.nombre;
    if (w.tipo === 'asig') {
      const op = n.operatorToken.getText(src), der = pintar(n.right.getFullStart(), n.right.end).trim();
      return `${set(id)}(${op === '=' ? der : `${id} ${op.slice(0, -1)} (${der})`})`;
    }
    if (w.tipo === 'pre') return `${set(id)}(${id} ${n.operator === ts.SyntaxKind.PlusPlusToken ? '+' : '-'} 1)`;
    if (w.tipo === 'post') { const s1 = n.operator === ts.SyntaxKind.PlusPlusToken ? ['+', '-'] : ['-', '+']; return `(${set(id)}(${id} ${s1[0]} 1) ${s1[1]} 1)`; }
    return `/* REFACTOR: desestructuración que escribe ${id}: hacerla a mano */ ${pintar(n.getStart(src), n.end)}`;
  };
  const cuerpo = {};
  for (const s of st) (cuerpo[s.modulo] ||= []).push(pintar(s.desde, s.hasta));
  const cab = '// © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt.\n// GENERADO por tools/refactor/mapa.js --modulos (prueba de la Etapa 1). No editar a mano.\n';
  const rel = (de, a) => { let r = path.relative(path.dirname(de), a).replace(/\\/g, '/'); return r.startsWith('.') ? r : './' + r; };
  for (const [m, partes] of Object.entries(cuerpo)) {
    const info = res.mods[m], f = path.join(dir, m);
    const imps = Object.entries(info.importa).map(([o, ns]) => {
      const lista = [...ns].sort(); const extra = Object.entries(res.estado).filter(([, e]) => e.dueno === o && e.desde.has(m)).map(([n]) => set(n)).sort();
      return `import {${[...lista, ...extra].join(', ')}} from '${rel(f, path.join(dir, o))}';`;
    });
    const propios = Object.entries(res.estado).filter(([, e]) => e.dueno === m).map(([n]) => n);
    const setters = propios.map(n => `export function ${set(n)}(v) { return (${n} = v); }`);
    const exps = [...info.exporta].sort();
    let t = cab + imps.join('\n') + '\n' + partes.join('').replace(/^\s*"use strict";\s*$/m, '') + '\n' + setters.join('\n') + (exps.length ? `\nexport {${exps.join(', ')}};\n` : '\n');
    fs.mkdirSync(path.dirname(f), {recursive: true}); fs.writeFileSync(f, t);
  }
  const router = path.join(dir, 'agora-app.mod.js');
  fs.writeFileSync(router, cab + res.orden.map(m => `import '${rel(router, path.join(dir, m))}';`).join('\n') + '\n');
  console.log(`Módulos de prueba: ${Object.keys(cuerpo).length} + router en ${path.relative(RAIZ, dir)} · ${cambios.length} escrituras pasadas a setter`);
  const r = cp.spawnSync(process.execPath, [path.join(__dirname, 'verificar.js'), dir], {stdio: 'inherit'});
  if (r.status) process.exitCode = r.status;
}

const mapa = mapear(), res = resumir(mapa);
escribirPlan(mapa, res);
if (args.includes('--trozos')) trozos(mapa);
if (args.includes('--modulos')) modulos(mapa, res);
