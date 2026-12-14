const test = require('node:test');
const assert = require('node:assert/strict');
const port = require('../dist/parser/parser.js');
const { capture, describeTree } = require('./capture.cjs');
const fixtures = require('./reference.json');
const symbolCases = require('./symbols.json');

const seed = process.env.FASTMATH_STRESS ? 0xeca3d9 : 0xf45a71;
function* combinations(count) {
  // A fixed seed keeps counterexamples reproducible across Node versions.
  let state = seed;
  function choose(items) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return items[Math.floor(state / 0x100000000 * items.length)];
  }
  const keywords = symbolCases.map(([str]) => str);
  const fragments = ['x', 'i', '1', '123', 'to', 'of', 'sum', 'int', 'sqrt', 'bb', 'hat',
    'over', '(', ')', '[', ']', '[:', ':]', 'l', 'm', 'r', '|', '||', '^', '_', '&',
    'a+b', '==>', 'alpha', 'abc', 'a^2', '$', '"', '\\', '\\alpha', '\t', '\u03b1'];
  const separators = ['', '', '', ' ', ' ', '  ', '\n', '\r\n'];
  for (let i = 0; i < count; i++) {
    const length = choose([2, 4, 6, 8, 12, 16]);
    let input = '';
    for (let j = 0; j < length; j++) {
      input += choose(separators) + choose(choose([keywords, fragments, fragments]));
    }
    yield input;
  }
}

function compare(source) {
  const expected = capture(source);
  const parsed = port.parseFormula(source);
  const label = `seed ${seed}, input ${JSON.stringify(source)}`;
  for (const stage of ['tokens', 'grouped', 'bound']) {
    assert.deepEqual(describeTree(source, parsed[stage], port), expected[stage], `${label}, ${stage}`);
  }
  assert.equal(parsed.latex, expected.compact, `${label}, compact`);
  assert.equal(port.generateLatex(source, parsed.bound, true), expected.spaced, `${label}, spaced`);
}

test('typing prefixes preserve every stage of the reference parser', t => {
  const prefixes = new Set();
  for (const source of [...fixtures.map(f => f.source), ...symbolCases.map(row => row[1])]) {
    for (let i = 0; i <= source.length; i++) prefixes.add(source.slice(0, i));
  }
  for (const prefix of prefixes) compare(prefix);
  t.diagnostic(`${prefixes.size} distinct prefixes`);
});

test('seeded expressions preserve every stage of the reference parser', () => {
  for (const source of combinations(process.env.FASTMATH_STRESS ? 50000 : 5000)) compare(source);
});
