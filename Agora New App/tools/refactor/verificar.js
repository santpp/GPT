#!/usr/bin/env node
// © 2026-2027 Santiago Rafael Pérez Pérez · Ágora Digital App (Agora New App). Todos los derechos reservados. Software propietario: ver LICENSE.txt.
/* Agora New App 2.41.0 · Verificación estática de la refactorización (preparada, no aplicada).
   node tools/refactor/verificar.js <carpeta de módulos>
   1. Sintaxis de cada archivo (como módulo ES).
   2. Nombres sin definir: identificadores que no son de ningún import, declaración ni del navegador. Se comparan con los del
      archivo original (agora-app.js): solo cuentan los NUEVOS.
   3. Imports sobrantes (importados y nunca usados).
   4. Escrituras sobre un nombre importado (x = … con x de otro módulo): en módulos ES fallan; van por su set_x(…).
   Sale con 1 si hay errores de sintaxis, nombres nuevos sin definir o imports sobrantes. */
'use strict';
const fs = require('fs'), path = require('path'), cp = require('child_process');
let ts; try { ts = require('typescript'); } catch { ts = require(path.join(cp.execSync('npm root -g').toString().trim(), 'typescript')); }
const RAIZ = path.resolve(__dirname, '..', '..'), ORIGEN = path.join(RAIZ, 'public_html', 'assets', 'agora-app.js');
const dir = process.argv[2]; if (!dir) { console.error('Uso: verificar.js <carpeta>'); process.exit(2); }
const archivos = (function lista(d) { return fs.readdirSync(d, {withFileTypes: true}).flatMap(e => e.isDirectory() ? lista(path.join(d, e.name)) : /\.js$/.test(e.name) ? [path.join(d, e.name)] : []); })(path.resolve(dir));

function sinDefinir(files, modulo) {
  const p = ts.createProgram(files, {allowJs: true, checkJs: false, noEmit: true, target: ts.ScriptTarget.ES2022,
    module: modulo ? ts.ModuleKind.ESNext : ts.ModuleKind.None, lib: ['lib.es2022.d.ts', 'lib.dom.d.ts', 'lib.dom.iterable.d.ts']});
  const ch = p.getTypeChecker(), out = {}, sintaxis = [], sobrantes = [], escribeImport = [];
  for (const f of files) {
    const sf = p.getSourceFile(f); if (!sf) continue;
    for (const d of p.getSyntacticDiagnostics(sf)) sintaxis.push(`${path.relative(RAIZ, f)}: ${ts.flattenDiagnosticMessageText(d.messageText, ' ')}`);
    const usados = new Set();
    const visitar = n => {
      if (ts.isIdentifier(n) && n.parent) {
        const pa = n.parent;
        const esNombre = (ts.isPropertyAccessExpression(pa) && pa.name === n) || (ts.isPropertyAssignment(pa) && pa.name === n) || (ts.isMethodDeclaration(pa) && pa.name === n)
          || (ts.isPropertyDeclaration(pa) && pa.name === n) || ts.isLabeledStatement(pa) || ts.isBreakOrContinueStatement(pa) || (ts.isGetAccessor(pa) || ts.isSetAccessor(pa)) && pa.name === n
          || ts.isImportSpecifier(pa) || ts.isExportSpecifier(pa) || (ts.isBindingElement(pa) && pa.propertyName === n) || ts.isMetaProperty(pa);
        if (!esNombre) {
          const sym = ts.isShorthandPropertyAssignment(pa) ? ch.getShorthandAssignmentValueSymbol(pa) : ch.getSymbolAtLocation(n);
          if (!sym && !['undefined', 'arguments', 'globalThis'].includes(n.text)) (out[n.text] ||= new Set()).add(path.relative(RAIZ, f));
          else if (sym) {
            usados.add(sym);
            /* escribir sobre un import rompe en tiempo de ejecución: debe pasar por su set_… */
            const al = sym.flags & ts.SymbolFlags.Alias, pa2 = pa;
            const escribe = (ts.isBinaryExpression(pa2) && pa2.left === n && pa2.operatorToken.kind >= ts.SyntaxKind.FirstAssignment && pa2.operatorToken.kind <= ts.SyntaxKind.LastAssignment)
              || ((ts.isPrefixUnaryExpression(pa2) || ts.isPostfixUnaryExpression(pa2)) && (pa2.operator === ts.SyntaxKind.PlusPlusToken || pa2.operator === ts.SyntaxKind.MinusMinusToken));
            if (al && escribe) escribeImport.push(`${path.relative(RAIZ, f)}:${sf.getLineAndCharacterOfPosition(n.getStart()).line + 1} ${n.text}`);
          }
        }
      }
      ts.forEachChild(n, visitar);
    };
    visitar(sf);
    if (modulo) for (const s of sf.statements) if (ts.isImportDeclaration(s) && s.importClause?.namedBindings && ts.isNamedImports(s.importClause.namedBindings))
      for (const e of s.importClause.namedBindings.elements) { const sym = ch.getSymbolAtLocation(e.name); if (sym && !usados.has(sym)) sobrantes.push(`${path.relative(RAIZ, f)}: ${e.name.text}`); }
  }
  return {out, sintaxis, sobrantes, escribeImport};
}
const base = sinDefinir([ORIGEN], false).out;
const r = sinDefinir(archivos, true);
const nuevos = Object.entries(r.out).filter(([n]) => !(n in base));
console.log(`Verificación: ${archivos.length} archivos · sintaxis ${r.sintaxis.length} · sin definir nuevos ${nuevos.length} (el original ya tenía ${Object.keys(base).length}) · imports sobrantes ${r.sobrantes.length} · escrituras sobre imports ${r.escribeImport.length}`);
for (const s of r.escribeImport.slice(0, 20)) console.log('ESCRIBE IMPORT', s);
for (const s of r.sintaxis.slice(0, 20)) console.log('SINTAXIS', s);
for (const [n, f] of nuevos.slice(0, 40)) console.log('SIN DEFINIR', n, '·', [...f].join(', '));
for (const s of r.sobrantes.slice(0, 20)) console.log('SOBRANTE', s);
process.exit(r.sintaxis.length || nuevos.length || r.sobrantes.length || r.escribeImport.length ? 1 : 0);
