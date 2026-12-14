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
  const stages = {};
  for (const stage of ['tokens', 'grouped', 'bound']) {
    const actual = describeTree(source, parsed[stage], port);
    const original = output.tree(source, stage, expected[stage]);
    if (!changes) assert.deepEqual(actual, original, `${label}, ${stage}`);
    else if (!isDeepStrictEqual(actual, original)) stages[stage] = actual;
  }
  const spaced = port.generateLatex(source, parsed.bound, true);
  const changedTree = Object.keys(stages).length > 0;
  const compactExpected = output(source, expected.compact);
  const spacedExpected = output(source, expected.spaced);
  if (changes && (changedTree || parsed.latex !== compactExpected || spaced !== spacedExpected)) {
    // Only new tokens and letters formerly qualifying a non-bracket may
    // change the lexical stages. Keep checking binding and emission separately.
    const symbols = parsed.tokens.groups.filter(t => t.type === 'token')
      .map(t => port.table.symbols[t.tokenID]);
    const has = name => symbols.some(s => s.str === name);
    const lexical = expected.tokens.some(line => line.includes('unexpected') || /latex .* (open|middle|close)/.test(line))
      || symbols.some(s => port.table.ids.get(s.str) >= symbolCases.length);
    if (stages.tokens || stages.grouped) assert.ok(lexical, label);
    const binding = symbols.filter(s => Array.isArray(s.symbol)).length >= 2
      || (source.match(/to/g) ?? []).length >= 2;
    const rendering = has('||') || (has('^') && has('_')) || has('bb') || has('sup') || source.includes(', ');
    assert.ok(lexical || binding || (!changedTree && rendering), label);
    // Keep an exact regression check for changed random cases too. Hash only
    // the differences, avoiding a large duplicate corpus of mostly malformed
    // inputs. Set FASTMATH_SHOW_CHANGES to inspect every difference.
    const change = JSON.stringify([source, stages, parsed.latex, spaced]);
    if (process.env.FASTMATH_SHOW_CHANGES) console.log(change);
    changes.hash.update(change + '\n');
    changes.outputs++;
    if (changedTree) changes.trees++;
    return;
  }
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

test('seeded expressions match the reviewed vocabulary, binding and output changes', () => {
  const changes = { hash: createHash('sha256'), outputs: 0, trees: 0 };
  for (const source of combinations(process.env.FASTMATH_STRESS ? 50000 : 5000)) compare(source, changes);
  const actual = [changes.outputs, changes.trees, changes.hash.digest('hex')];
  assert.deepEqual(actual, process.env.FASTMATH_STRESS
    ? [7822, 1437, 'd6d4ebff3b772fadf2e7d76e073829c2716db6684b92b472775910bbcaf45058']
    : [790, 118, '0e9f5a7e2308fff331a4220403b6658c9a33a9bf5437d0784b5fc82ef7dd7e41']);
});
