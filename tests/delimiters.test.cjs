const assert = require('node:assert/strict');
const test = require('node:test');
const katex = require('katex');
const { parseDocument } = require('../dist/document/document');
const { highlights } = require('../dist/document/highlighting');
const { matchesAt } = require('../dist/document/matching');
const { exportDocument } = require('../dist/export/tex');
const { parseMath } = require('../dist/parser/parser');
const { bracketSizes } = require('../dist/parser/symbols');
const { mathOptions, previewLatex } = require('../dist/preview/math');
const legacy = require('./reference-parser.cjs');

function check(body, expected) {
  const source = '$' + body + '$';
  const doc = parseDocument(source);
  const [formula] = doc.formulas;
  assert.equal(formula.latex, expected, body);
  assert.deepEqual(formula.diagnostics, [], body);
  assert.ok(exportDocument(doc).tex.includes('\\(' + expected + '\\)'), body);
  assert.doesNotThrow(() => katex.renderToString(previewLatex(expected), mathOptions(false)), body);
  return doc;
}

test('spaces preserve literal l and r, escapes give ordinary parentheses', () => {
  check('l(r)', '\\left(\\right)');
  check('l ( r )', 'l\\left(r\\right)');
  check('l §( r §)', 'l(r)');
  check('§(x§)', '(x)');
  check('§(', '(');
  check('§)', ')');
});

test('each attached size selects just its own delimiter, including standalone marks', () => {
  assert.deepEqual(bracketSizes, ['big', 'Big', 'bigg', 'Bigg']);
  for (const size of bracketSizes) {
    for (const [left, right, open = left, close = right] of [
      ['(', ')'], ['[', ']'], ['{', '}', '\\{', '\\}'], ['<', '>'],
      ['|_', '_|', '\\lfloor', '\\rfloor'], ['|~', '~|', '\\lceil', '\\rceil'],
      ['[[', ']]', '\\llbracket', '\\rrbracket'],
    ]) {
      const prefix = '\\' + size;
      check(size + left, prefix + open);
      check(size + right, prefix + close);
      const body = /[a-z]$/.test(open) ? ' x' : 'x';
      const doc = check(size + left + 'x ' + size + right, prefix + open + body + prefix + close);
      assert.deepEqual(highlights(doc).filter(t => t.type === 'keyword')
        .map(t => doc.source.slice(t.from, t.to)), [size, size]);
      assert.deepEqual(matchesAt(doc, 2).map(t => doc.source.slice(t.from, t.to)), [size + left, size + right]);
    }
    check(size + '|', '\\' + size + '|');
    check(size + '||', '\\' + size + '\\Vert');
  }
});

test('automatic delimiters retain their own sizing when mixed with fixed ones', () => {
  check('big(x)', '\\left.\\big(x\\right)');
  check('(x Bigg)', '\\left(x\\Bigg)\\right.');
  check('big(x Bigg)', '\\big(x\\Bigg)');
  check('big(x§)', '\\big(x)');
  check('big[[x]]', '\\left.\\big\\llbracket x\\right\\rrbracket');
  check('[[x Big]]', '\\left\\llbracket x\\Big\\rrbracket\\right.');
  const doc = check('a over Big(x + y Big)', '\\frac{a}{\\Big(x+y\\Big)}');
  assert.deepEqual(matchesAt(doc, 4).map(t => doc.source.slice(t.from, t.to)), ['a', 'Big(x + y Big)']);
});

test('a size spelling requires a boundary and a complete adjacent bracket token', () => {
  for (const input of ['big', 'Bigg', 'big+1', 'big (x)', 'Bigg  (x)', 'big2', 'abig(x)', 'bigger(x)',
    'big<=', 'big|->', 'big>>', 'big[: 1 & 2 :]', 'big{: a :}', '"big("', 'big\\alpha', 'BIG(x)']) {
    assert.equal(parseMath(input), legacy.parseMath(input), input);
  }
});
