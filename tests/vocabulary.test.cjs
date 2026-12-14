const test = require('node:test');
const assert = require('node:assert/strict');
const katex = require('katex');
const { parseMath } = require('../dist/parser/parser');
const { parseDocument } = require('../dist/document/document');
const { exportDocument } = require('../dist/export/tex');
const { previewLatex, mathOptions } = require('../dist/preview/math');

function check(body, expected) {
  const doc = parseDocument('$' + body + '$');
  const [formula] = doc.formulas;
  assert.equal(parseMath(body), expected, body);
  assert.equal(formula.latex, expected, body);
  assert.deepEqual(formula.diagnostics, [], body);
  const { tex, diagnostics } = exportDocument(doc);
  assert.deepEqual(diagnostics, [], body);
  assert.ok(tex.includes('\\(' + expected + '\\)'), body);
  for (const display of [true, false])
    assert.doesNotThrow(() => katex.renderToString(previewLatex(expected), mathOptions(display)), body);
  return tex;
}

test('bold, transpose and imaginary unit use distinct math alphabets', () => {
  check('bf1', '\\mathbf{1}');
  check('bf A', '\\mathbf{A}');
  check('bf [x + 1]', '\\mathbf{x+1}');
  check('bf [12]', '\\mathbf{12}');
  check('ii', '\\mathbf{i}');
  check('TT', '{\\scriptscriptstyle \\mathsf{T}}');
  check('A^TT', 'A^{{\\scriptscriptstyle \\mathsf{T}}}');
});

test('named extrema support ordinary scripts and leave longer superset operators intact', () => {
  for (const word of ['max', 'min', 'inf', 'sup']) check(word + ' x', '\\' + word + ' x');
  for (const op of ['min', 'max'])
    check('arg' + op + '_i', '\\operatorname*{arg\\,' + op + '}_{i}');
  check('x sup y', 'x\\sup y');
  check('x supset y', 'x\\supset y');
  check('x sup= y', 'x\\supseteq y');
  check('x sup!= y', 'x\\supsetneq y');
  check('x !sup y', 'x\\not\\supset y');
  check('x !sup= y', 'x\\nsupseteq y');
  check('maximum', 'maximum');
  check('a*h*i', 'a\\cdot h\\cdot i');
  check('[norm A]_oo = max_[i = 1, ..., m ]', '\\left\\lVert A\\right\\rVert_{\\infty}=\\max_{i=1, \\ldots, m}');
});

test('named functions leave the following variable outside the operator', () => {
  for (const name of ['limsup', 'liminf', 'log', 'ln', 'exp', 'det', 'ker', 'dim', 'gcd'])
    check(name + ' x', '\\' + name + ' x');
  for (const name of ['rank', 'tr', 'lcm']) check(name + ' x', '\\operatorname{' + name + '}x');
});

test('qualifier letters remain variables before punctuation and non-bracket tokens', () => {
  check('P(r, s)', 'P\\left(r, s\\right)');
  check('P(r,s)', 'P\\left(r,s\\right)');
  check('l? m; r,', 'l?m;r,');
  check('r\\alpha', 'r\\alpha');
  check('m+1', 'm+1');
  check('l[x r]', '\\left[x\\right]');
  check('l(x m| y r)', '\\left(x\\midd|y\\right)');
});

test('differentials can stand alone or take one attached letter without splitting words', () => {
  check('dd', '\\mathrm{d}');
  check('ddd', '\\,\\mathrm{d}');
  check('ddx', '\\mathrm{d}x');
  check('dddY', '\\,\\mathrm{d}Y');
  check('dd over ddx', '\\frac{\\mathrm{d}}{\\mathrm{d}x}');
  check('dd1', '\\mathrm{d}1');
  check('ddxy', 'ddxy');
  check('ddag', '\\ddagger');
  check('ddotx', '\\ddot{x}');
  check('ddots', '\\ddots');
  check('partial x', '\\partial x');
  check('part x', '\\partial x');
});

test('runs of four and eight spaces match tab tokens and never cross lines or quotes', () => {
  for (const [width, command] of [[4, '\\quad'], [8, '\\qquad'], [12, '\\qquad\\quad']]) {
    const gap = ' '.repeat(width);
    check('x' + gap + 'y', 'x' + command + ' y');
    assert.equal(parseMath('x' + gap + 'y'), parseMath('x' + '\t'.repeat(width / 4) + 'y'));
    assert.equal(parseMath('x' + gap + '  y'), 'x' + command + ' y');
  }
  check('x   y', 'x y');
  check('x,    y', 'x,\\quad y');
  assert.equal(parseMath('x  \n  y'), 'x y');
  assert.equal(parseMath('"x    y"'), 'x    y');
  assert.equal(parseDocument('For   a    b   here').formulas[0].latex, 'a\\quad b');
});

test('the horizontal pipe uses graphicx in TeX and a centered rule only in KaTeX', () => {
  const pipe = '\\rotatebox[origin=c]{90}{$|$}';
  assert.throws(() => katex.renderToString(pipe, mathOptions(false)), katex.ParseError);
  const tex = check('a--b--c', 'a' + pipe + 'b' + pipe + 'c');
  assert.equal(tex.split('\\usepackage{graphicx}').length, 2);
  assert.doesNotMatch(tex, /\\rule/);
  assert.match(katex.renderToString(previewLatex(pipe), mathOptions(false)), /katex-rule/);
  assert.doesNotMatch(check('-->', '\\longrightarrow'), /graphicx/);
  check('<--', '\\longleftarrow');
  check('<-->', '\\longleftrightarrow');
  check('|-->', '\\longmapsto');
});
