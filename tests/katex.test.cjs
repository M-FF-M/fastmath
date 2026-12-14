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
