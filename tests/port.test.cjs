const test = require('node:test');
const assert = require('node:assert/strict');
const reference = require('./reference-parser.cjs');
const output = require('./expected-output.cjs');
const { table, HEADERS, TO_OF_GROUP, bracketSizes } = require('../dist/parser/symbols.js');
const { readToken, tokenizeMath } = require('../dist/parser/tokenize.js');
const { describeTree } = require('./capture.cjs');
const symbols = require('../dist/parser/symbols.js');
const inputs = [...require('./reference.json').map(({ source }) => source),
  ...require('./symbols.json').map(([, source]) => source)];

test('all lexical ranges and bracket qualifiers match the original parser', () => {
  for (const source of inputs) {
    const actual = describeTree(source, tokenizeMath(source), symbols);
    const original = describeTree(source, reference.tokenizeMath(source));
    assert.deepEqual(actual, output.tree(source, 'tokens', original), source);
  }
});

// Serialize across VM realms. Exercise both branches of computed mappings.
function definitions(symbols) {
  return JSON.parse(JSON.stringify(symbols, (_, value) =>
    typeof value === 'function' ? [value('1'), value('x')] : value));
}

test('symbol definitions, ordering, bracket pairs and reserved words', () => {
  const count = reference.table.symbols.length;
  const expected = definitions(reference.table.symbols);
  Object.assign(expected[table.ids.get('sup')], { latex: '\\sup', type: symbols.FUNCTIONS });
  assert.deepEqual(definitions(table.symbols.slice(0, count)), expected);
  assert.deepEqual(table.symbols.slice(count, count + bracketSizes.length).map(s => s.str), bracketSizes);
  assert.deepEqual(HEADERS, Array.from(reference.categories));
  assert.equal(TO_OF_GROUP, reference.bounds);
  for (const key of ['leftQ', 'middleQ', 'rightQ', 'dotBracket', 'escapeChar', 'stringDelim']) {
    assert.equal(table[key], reference.table[key]);
  }
  assert.ok(!table.ids.has('to') && !table.ids.has('of'));
});

test('raw matches respect boundaries, longest spellings and attached arguments', () => {
  for (const source of ['<==>x', 'hatx', 'hatxy', 'bb1', 'bb12', 'alpha2', 'abc',
    '123x', '\\alpha2', '\\,x', '\\ ', '"a b"', '"abc', '$[', '$', '\t\t', '\u03b1']) {
    const [expected] = reference.tokenizeMath(source).groups;
    delete expected.wSpaceSkip;
    assert.deepEqual(readToken(source, 0), JSON.parse(JSON.stringify(expected)), source);
  }
});

const { groupTokens } = require('../dist/parser/group.js');

test('group boundaries, nesting and recovery match the JavaScript parser', () => {
  for (const source of [...inputs, '()', '([x)]', '][:x', 'x)) + y', '({:a & b', '[x r]']) {
    const grouped = groupTokens(tokenizeMath(source));
    const original = reference.groupTokens(source, reference.tokenizeMath(source));
    assert.deepEqual(describeTree(source, grouped, symbols),
      output.tree(source, 'grouped', describeTree(source, original)), source);
  }
});

const { bindBounds } = require('../dist/parser/arguments.js');

test('bounds are assigned right to left, with independent optional slots', () => {
  for (const source of ['sum i to n of x', 'int to n of x', 'prod k of x', 'sum of x',
    'sum i to n', 'sum i to n of sum j to i of x', 'oint of x', 'int 0 to 1', 'lim to x']) {
    const grouped = groupTokens(tokenizeMath(source));
    const actual = { ...grouped, groups: bindBounds(source, grouped.groups) };
    const original = reference.groupTokens(source, reference.tokenizeMath(source));
    reference.applyArguments(source, original);
    assert.deepEqual(describeTree(source, actual, symbols).slice(1),
      describeTree(source, original).slice(1), source);
  }
});

const { applyArguments } = require('../dist/parser/arguments.js');

test('ordinary arguments, missing slots and script order preserve both trees', () => {
  for (const source of [...inputs, 'root', 'x_^', 'sqrt sum i to n of k', 'over x', 'sqrt hatx']) {
    const grouped = groupTokens(tokenizeMath(source));
    const before = describeTree(source, grouped, symbols);
    const actual = applyArguments(source, grouped);
    assert.deepEqual(describeTree(source, grouped, symbols), before, source);
    const expected = reference.groupTokens(source, reference.tokenizeMath(source));
    reference.applyArguments(source, expected);
    assert.deepEqual(describeTree(source, actual, symbols),
      output.tree(source, 'bound', describeTree(source, expected)), source);
  }
});

const { parseMath } = require('../dist/parser/parser.js');

test('both output modes preserve exact LaTeX, including spacing and control word boundaries', () => {
  for (const source of [...inputs, 'alpha y', '123 456', 'x^[i+1]', 'bb 12', 'x_i^2_y']) {
    for (const spaced of [true, false]) {
      assert.equal(parseMath(source, spaced), output(source, reference.parseMath(source, spaced)), source);
    }
  }
});
