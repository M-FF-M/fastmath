const assert = require('node:assert/strict');
const test = require('node:test');
const { parseMath } = require('../dist/parser/parser');
const { parseDocument } = require('../dist/document/document');

function examples(cases) {
  for (const [source, latex] of cases) {
    assert.equal(parseMath(source), latex, source);
    const [formula] = parseDocument('$' + source + '$').formulas;
    assert.equal(formula.latex, latex, source);
    assert.deepEqual(formula.diagnostics, [], source);
  }
}

test('prefix arguments complete recursively inside the current list', () => {
  examples([
    ['a over sqrt b', '\\frac{a}{\\sqrt{b}}'],
    ['sqrt sqrt x', '\\sqrt{\\sqrt{x}}'],
    ['a over root 3 sqrt b+c', '\\frac{a}{\\sqrt[3]{\\sqrt{b+c}}}'],
    ['sqrt sqrt x + 1', '\\sqrt{\\sqrt{x}}+1'],
    ['sqrt sqrt x+1', '\\sqrt{\\sqrt{x+1}}'],
    ['a over sqrt b over c', '\\frac{\\frac{a}{\\sqrt{b}}}{c}'],
    ['sqrt hatx + y', '\\sqrt{\\hat{x}}+y'],
    ['sqrt sin x', '\\sqrt{\\sin}x'],
    ['sqrt [sqrt x]', '\\sqrt{\\sqrt{x}}'],
  ]);
  assert.equal(parseMath('sqrt [sqrt] x'), '\\sqrt{\\sqrt{}}x');
  const source = '$a over sqrt$';
  const [issue] = parseDocument(source).formulas[0].diagnostics;
  assert.equal(source.slice(issue.from, issue.to), 'sqrt');
});

test('complementary scripts share a base and repeated scripts start a new one', () => {
  examples([
    ['x^2_i', 'x_{i}^{2}'],
    ['x_i^2', 'x_{i}^{2}'],
    ['x^[a+b]_[c+d]', 'x_{c+d}^{a+b}'],
    ['x^2_i^3', '{x_{i}^{2}}^{3}'],
    ['x_i^2_j', '{x_{i}^{2}}_{j}'],
    ['x^2^3', '{x^{2}}^{3}'],
    ['[x_i]^2', '{x_{i}}^{2}'],
    ['[x_i]^[y]', '{x_{i}}^{{y}}'],
    ['[x+y]^2', 'x+y^{2}'],
  ]);
});

test('repeated to keeps all words and a nested operator owns its own markers', () => {
  examples([
    ['sum a to b to c of d', '\\sum_{a}^{b to c}d'],
    ['sum a to b to c', '\\sum_{a}^{b to c}'],
    ['sum a + sum of c', '\\sum a+\\sum c'],
    ['sum i to n of sum j to i of a_j', '\\sum_{i}^{n}\\sum_{j}^{i}a_{j}'],
  ]);
});

test('double bars select a single direction and blackboard digits survive grouping', () => {
  examples([
    ['l||x r||', '\\left\\lVert x\\right\\rVert'],
    ['||x||', '\\Vert x\\Vert'],
    ['norm x', '\\left\\lVert x\\right\\rVert'],
    ['l(x m|| y r)', '\\left(x\\midd\\Vert y\\right)'],
    ['bb1', '\\mathbbm{1}'],
    ['bb [1]', '\\mathbbm{1}'],
    ['bb [12 34]', '\\mathbbm{12 34}'],
    ['bb [1 [3] 5]', '\\mathbbm{1{3}5}'],
    ['bb [ [1] ]', '\\mathbbm{1}'],
    ['bb [1+2]', '\\mathbb{1+2}'],
    ['bb [1 x]', '\\mathbb{1x}'],
    ['bb (1)', '\\mathbb{\\left(1\\right)}'],
  ]);
});
