const assert = require('node:assert/strict');
const test = require('node:test');
const { planExamples, fixtureSources } = require('./examples.cjs');
const parser = require('../dist/parser/parser.js');
const { describeTree } = require('./describe-tree.cjs');
const fixtures = require('./reference.json');
const symbolCases = require('./symbols.json');
const { exampleFor, recognized } = require('../tools/symbol-examples.cjs');

test('all symbol examples exercise the intended token and preserve both output modes', () => {
  assert.deepEqual(symbolCases.map(row => row[0]), Array.from(parser.table.symbols, s => s.str));
  for (const [index, [symbol, source, compact, spaced]] of symbolCases.entries()) {
    assert.equal(exampleFor(parser.table.symbols[index], parser), source);
    assert.ok(recognized(parser, source, symbol), JSON.stringify({ symbol, source }));
    assert.equal(parser.parseMath(source), compact, source);
    assert.equal(parser.parseMath(source, true), spaced, source);
  }
});

test('the parser initializes with 280 valid, unique symbols', () => {
  const { symbols } = parser.table;
  assert.equal(symbols.length, 280);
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
      assert.deepEqual(describeTree(source, actual[stage], parser), expected[stage], stage);
    }
    assert.equal(actual.latex, expected.compact);
    assert.equal(parser.generateLatex(source, actual.bound, true), expected.spaced);
    assert.equal(parser.parseMath(source), expected.compact);
    assert.equal(parser.parseMath(source, true), expected.spaced);
  });
}
