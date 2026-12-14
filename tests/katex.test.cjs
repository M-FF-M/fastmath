const test = require('node:test');
const assert = require('node:assert/strict');
const katex = require('katex');
const cases = require('./symbols.json');

test('KaTeX coverage of the original 280 symbol examples is reviewed on upgrade', () => {
  const unsupported = [];
  for (const [symbol, , latex] of cases) {
    try {
      katex.renderToString(latex, { displayMode: true, trust: false, strict: 'error' });
    } catch (error) {
      assert.ok(error instanceof katex.ParseError);
      unsupported.push(symbol);
    }
  }
  // lims by itself lacks the preceding operator that TeX requires.
  assert.deepEqual(unsupported, ['[[', ']]', 'bcup.', 'cup.', 'lims', 'm']);
  assert.doesNotThrow(() => katex.renderToString('\\sum\\limits_{i=1}^{n} x'));
  assert.throws(() => katex.renderToString('\\mathbbm{1}'), katex.ParseError);
});

const { previewLatex, mathOptions } = require('../dist/preview/math.js');

test('numeric bb has a visible HTML approximation and keeps the bbm package in TeX', () => {
  const { parseDocument } = require('../dist/document/document');
  const { exportDocument } = require('../dist/export/tex');
  const doc = parseDocument('$bb1$ and $bb [12 34]$ and $bb R$');
  const html = doc.formulas.map(f => katex.renderToString(previewLatex(f.latex), mathOptions(false)));
  assert.match(html[0], /mathbf">1</);
  assert.match(html[1], /mathbf">1234</);
  assert.match(html[2], /mathbb">R</);
  const { tex } = exportDocument(doc);
  assert.match(tex, /\\DeclareMathAlphabet\{\\mathbbm\}\{U\}\{bboldx\}/);
  assert.match(tex, /\\mathbbm\{1\}/);
  assert.match(tex, /\\mathbbm\{12 34\}/);
  assert.doesNotMatch(tex.split('\\begin{document}')[1], /\\mathbf/);
  assert.match(exportDocument(parseDocument('$bb [1 2]$')).tex, /\\usepackage\{bbm\}/);
  assert.doesNotMatch(exportDocument(parseDocument('$bb R$')).tex, /\\usepackage\{bbm\}/);
});

test('HTML adapters preserve emitted TeX and limit untrusted commands', () => {
  const rejected = [];
  for (const [symbol, , latex] of cases) {
    try {
      katex.renderToString(previewLatex(latex), mathOptions(true));
    } catch { rejected.push(symbol); }
  }
  assert.deepEqual(rejected, ['lims']);
  assert.equal(previewLatex('\\middle'), '\\middle');
  assert.equal(previewLatex('\\middleton'), '\\middleton');
  const html = katex.renderToString('\\href{https://example.com}{x}', mathOptions(false));
  assert.doesNotMatch(html, /<a[ >]/);
  assert.notEqual(mathOptions(false).macros, mathOptions(false).macros);
});
