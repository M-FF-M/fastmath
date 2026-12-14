const test = require('node:test');
const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const { isDeepStrictEqual } = require('node:util');
const output = require('./expected-output.cjs');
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

function compare(source, changes) {
  const expected = capture(source);
  const parsed = port.parseFormula(source);
  const label = `seed ${seed}, input ${JSON.stringify(source)}`;
  for (const stage of ['tokens', 'grouped']) {
    assert.deepEqual(describeTree(source, parsed[stage], port), expected[stage], `${label}, ${stage}`);
  }
  const bound = describeTree(source, parsed.bound, port);
  const spaced = port.generateLatex(source, parsed.bound, true);
  const changedTree = !isDeepStrictEqual(bound, expected.bound);
  const compactExpected = output(source, expected.compact);
  const spacedExpected = output(source, expected.spaced);
  if (changes && (changedTree || parsed.latex !== compactExpected || spaced !== spacedExpected)) {
    // A changed tree requires a nested command or repeated bound marker.
    // Emission alone can also change for norms, paired scripts or grouped bb.
    const symbols = parsed.tokens.groups.filter(t => t.type === 'token')
      .map(t => port.table.symbols[t.tokenID]);
    const has = name => symbols.some(s => s.str === name);
    const binding = symbols.filter(s => Array.isArray(s.symbol)).length >= 2
      || (source.match(/to/g) ?? []).length >= 2;
    const rendering = has('||') || (has('^') && has('_')) || has('bb');
    assert.ok(binding || (!changedTree && rendering), label);
    // Keep an exact regression check for changed random cases too. Hash only
    // the differences, avoiding a large duplicate corpus of mostly malformed
    // inputs. Set FASTMATH_SHOW_CHANGES to inspect every difference.
    const change = JSON.stringify([source, changedTree ? bound : null, parsed.latex, spaced]);
    if (process.env.FASTMATH_SHOW_CHANGES) console.log(change);
    changes.hash.update(change + '\n');
    changes.outputs++;
    if (changedTree) changes.trees++;
    return;
  }
  assert.deepEqual(bound, expected.bound, `${label}, bound`);
  assert.equal(parsed.latex, compactExpected, `${label}, compact`);
  assert.equal(spaced, spacedExpected, `${label}, spaced`);
}

test('typing prefixes preserve the reference trees and reviewed output', t => {
  const prefixes = new Set();
  for (const source of [...fixtures.map(f => f.source), ...symbolCases.map(row => row[1])]) {
    for (let i = 0; i <= source.length; i++) prefixes.add(source.slice(0, i));
  }
  for (const prefix of prefixes) compare(prefix);
  t.diagnostic(`${prefixes.size} distinct prefixes`);
});

test('seeded expressions preserve lexical grouping and match the reviewed binding and output changes', () => {
  const changes = { hash: createHash('sha256'), outputs: 0, trees: 0 };
  for (const source of combinations(process.env.FASTMATH_STRESS ? 50000 : 5000)) compare(source, changes);
  const actual = [changes.outputs, changes.trees, changes.hash.digest('hex')];
  assert.deepEqual(actual, process.env.FASTMATH_STRESS
    ? [7153, 949, 'e5e61d0a74264fd127397dedfb3659f6ee928dfa15c5bada03f022e20eb76472']
    : [733, 76, '263596767e415329b8c791206f5c0015399bc541005e0753eee3edc1777a03aa']);
});
