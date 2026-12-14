const assert = require('node:assert/strict');
const test = require('node:test');
const { planExamples, fixtureSources } = require('./examples.cjs');
const parser = require('../dist/parser/parser.js');
const { bracketSizes } = require('../dist/parser/symbols.js');
const { describeTree } = require('./describe-tree.cjs');
const fixtures = require('./reference.json');
const symbolCases = require('./symbols.json');
const { exampleFor, recognized } = require('../tools/symbol-examples.cjs');
const output = require('./expected-output.cjs');

test('all symbol examples exercise the intended token and preserve both output modes', () => {
  assert.deepEqual([...symbolCases.map(row => row[0]), ...bracketSizes,
    'bf', 'max', 'min', 'argmax', 'argmin', 'inf', 'supset', 'TT', 'ii', 'partial',
    'dd', 'ddd', '    ', '        ', '--', 'limsup', 'liminf', 'log', 'ln', 'exp',
    'det', 'rank', 'tr', 'ker', 'dim', 'gcd', 'lcm'], parser.table.symbols.map(s => s.str));
  for (const [index, [symbol, source, compact, spaced]] of symbolCases.entries()) {
    assert.equal(exampleFor(parser.table.symbols[index], parser), symbol === 'sup' ? 'sup(x)' : source);
    assert.ok(recognized(parser, source, symbol), JSON.stringify({ symbol, source }));
    assert.equal(parser.parseMath(source), output(source, compact), source);
    assert.equal(parser.parseMath(source, true), output(source, spaced), source);
  }
});

test('the parser initializes with one entry per spelling', () => {
  const { symbols } = parser.table;
  assert.equal(symbols.length, 311);
  assert.equal(new Set(symbols.map(symbol => symbol.str)).size, symbols.length);
});

for (const [source, expected] of planExamples) {
  test(`parseMath(${JSON.stringify(source)})`, () => {
    assert.equal(parser.parseMath(source), expected);
  });
}

test('each requested input has exactly one recorded fixture', () => {
  assert.equal(new Set(fixtureSources).size, fixtureSources.length);
  assert.deepEqual(fixtures.map(record => record.source), fixtureSources);
});

for (const expected of fixtures) {
  const { source } = expected;
  test(`reference stages and both spacing modes for ${JSON.stringify(source)}`, () => {
    const actual = parser.parseFormula(source);
    for (const stage of ['tokens', 'grouped', 'bound']) {
      assert.deepEqual(describeTree(source, actual[stage], parser), output.tree(source, stage, expected[stage]), stage);
    }
    assert.equal(actual.latex, output(source, expected.compact));
    assert.equal(parser.generateLatex(source, actual.bound, true), output(source, expected.spaced));
    assert.equal(parser.parseMath(source), output(source, expected.compact));
    assert.equal(parser.parseMath(source, true), output(source, expected.spaced));
  });
}
