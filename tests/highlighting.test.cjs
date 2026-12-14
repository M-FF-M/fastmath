const test = require('node:test');
const assert = require('node:assert/strict');
const { parseDocument } = require('../dist/document/document');
const { highlights } = require('../dist/document/highlighting');

function tokens(source) {
  let last = 0;
  return highlights(parseDocument(source)).map(({ from, to, type }) => {
    assert.ok(from >= last && from < to && to <= source.length);
    last = to;
    const value = source.slice(from, to);
    assert.doesNotMatch(value, /[\r\n]/);
    return [value, type];
  });
}

test('semantic tokens distinguish commands, contextual keywords and attached arguments', () => {
  const values = tokens('😀 $sum i=1 to n of hatx$ and   to + of   here. `$sqrt x$`');
  assert.deepEqual(values, [
    ['sum', 'operator'], ['i', 'variable'], ['=', 'operator'], ['1', 'number'],
    ['to', 'keyword'], ['n', 'variable'], ['of', 'keyword'], ['hat', 'function'],
    ['x', 'variable'], ['to', 'variable'], ['+', 'operator'], ['of', 'variable'],
  ]);
});

test('qualifiers, invisible brackets, escapes, TeX and multiline strings have exact ranges', () => {
  const source = '> $$\r\n> (l|x r|) + \\foo §* "a\r\n> b"\r\n> $$';
  assert.deepEqual(tokens(source).map(([v]) => v), ['(', 'l|', 'x', 'r|', ')', '+', '\\foo', '§', '*', '"a', 'b"']);
  assert.deepEqual(tokens('$l||x r|| + l<x r>$').filter(([, type]) => type === 'bracket').map(([v]) => v),
    ['l||', 'r||', 'l<', 'r>']);
  assert.deepEqual(tokens('  sqrt [x+1]').map(([v]) => v), ['sqrt', '[', 'x', '+', '1', ']']);
  assert.deepEqual(tokens('~~~\n$x$\n~~~'), []);
});

const { matchesAt } = require('../dist/document/matching');

function matches(marked) {
  const pos = marked.indexOf('`');
  const source = marked.replace('`', '');
  return matchesAt(parseDocument(source), pos).map(({ from, to }) => source.slice(from, to));
}

test('operator words receive the wordlike operator color, brackets retain native colors', () => {
  const source = '$[a] over (b) + n binom k$';
  const ranges = highlights(parseDocument(source));
  const spellings = type => ranges.filter(t => t.type === type).map(t => source.slice(t.from, t.to));
  assert.deepEqual(spellings('bracket'), ['[', ']', '(', ')']);
  assert.deepEqual(spellings('operator'), ['over', '+', 'binom']);
  assert.deepEqual(tokens('$sqrt x in RR and alpha -> sin x$'), [
    ['sqrt', 'operator'], ['x', 'variable'], ['in', 'operator'], ['RR', 'enumMember'],
    ['and', 'operator'], ['alpha', 'enumMember'], ['->', 'operator'], ['sin', 'function'], ['x', 'variable'],
  ]);
});

test('match only consumed arguments, including full roots, limits, quoted and joined arguments', () => {
  assert.deepEqual(matches('$a+b o`ver sqrt c+d$'), ['a+b', 'sqrt c+d']);
  assert.deepEqual(matches('$a + b over` sqrt c + d$'), ['b', 'sqrt c']);
  assert.deepEqual(matches('$sr`t x$'), []);
  assert.deepEqual(matches('$s`qrt sqrt x$'), ['sqrt x']);
  assert.deepEqual(matches('$sqrt s`qrt x$'), ['x']);
  assert.deepEqual(matches('$r`oot 3 [x + 1]$'), ['3', '[x + 1]']);
  assert.deepEqual(matches('$s`qrt l||x r||$'), ['l||x r||']);
  assert.deepEqual(matches('$h`atx$'), ['x']);
  assert.deepEqual(matches('$hat`x$'), []);
  assert.deepEqual(matches('$s`qrt "x y"$'), ['"x y"']);
  assert.deepEqual(matches('$s`qrt §*$'), ['§*']);
  assert.deepEqual(matches('$s`um a to b to c of d$'), ['a', 'b to c']);
  assert.deepEqual(matches('$s`um a + sum of c$'), []);
  assert.deepEqual(matches('$a ov`er$'), ['a']);
  assert.deepEqual(matches('$s`in x + cos y$'), []);
  assert.deepEqual(matches('$x^`sin x$'), []);
  assert.deepEqual(matches('$c`os(y)$'), []);
  assert.deepEqual(matches('$sqrt s`in x$'), []);
  assert.deepEqual(matches('`sqrt x'), []);
  assert.deepEqual(matches('§`§'), []);
  assert.deepEqual(matches('😀 > test   sq`rt 4   done'), ['4']);
  assert.deepEqual(matches('> $$\r\n> ro`ot 3 [a\r\n> + b]\r\n> $$'), ['3', '[a', '+ b]']);
});

test('new spellings have separate semantic ranges and highlight only real arguments', () => {
  assert.deepEqual(tokens('Final   ddx    dddY        bf1'), [
    ['dd', 'enumMember'], ['x', 'variable'], ['    ', 'operator'],
    ['ddd', 'enumMember'], ['Y', 'variable'], ['        ', 'operator'],
    ['bf', 'function'], ['1', 'number'],
  ]);
  assert.deepEqual(tokens('$TT ii partial -- supset sup= r,$').slice(0, 7), [
    ['TT', 'enumMember'], ['ii', 'enumMember'], ['partial', 'enumMember'], ['--', 'enumMember'],
    ['supset', 'operator'], ['sup=', 'operator'], ['r', 'variable'],
  ]);
  for (const word of ['max', 'min', 'inf', 'sup', 'argmax', 'argmin']) {
    assert.deepEqual(tokens('$' + word + ' x$')[0], [word, 'function']);
    assert.deepEqual(matches('$`' + word + ' x$'), []);
  }
  assert.deepEqual(matches('$b`f1$'), ['1']);
  assert.deepEqual(matches('$b`f [a + b]$'), ['[a + b]']);
  assert.deepEqual(matches('$d`dx$'), ['x']);
  assert.deepEqual(matches('Final   dd`dY'), ['Y']);
  for (const body of ['d`d', 'd`d x', 'd`d1', 'd`d over ddx', 'dd`d x'])
    assert.deepEqual(matches('$' + body + '$'), [], body);
});

test('bracket partners include their qualifiers and never include synthetic delimiters', () => {
  assert.deepEqual(matches('$sqrt `[(x)]$'), ['[', ']']);
  assert.deepEqual(matches('$sqrt [(x)]`$'), ['[', ']']);
  assert.deepEqual(matches('$sqrt [`(x)]$'), ['(', ')']);
  assert.deepEqual(matches('$l|`|x r||$'), ['l||', 'r||']);
  assert.deepEqual(matches('$l[0,1 r`)$'), ['l[', 'r)']);
  assert.deepEqual(matches('$[: 1 & 2 `:]$'), ['[:', ':]']);
  assert.deepEqual(matches('$`[x$'), []);
  assert.deepEqual(matches('$x`)$'), []);
});

test('every spelling has a non-prose category and every argument pattern returns its actual groups', () => {
  const { table, TO_OF_GROUP, FUNCTIONS, OPERATORS, EXPRESSIONS, ARROWS, RELATIONS } =
    require('../dist/parser/symbols');
  for (const [spelling, body] of require('./symbols.json')) {
    const { type, symbol } = table.symbols[table.ids.get(spelling)];
    const source = '$$\n' + body + '\n$$';
    const doc = parseDocument(source);
    const start = 3 + body.indexOf(spelling);
    const mark = highlights(doc).find(t => t.from <= start && t.to > start);
    assert.ok(mark && mark.type !== 'variable', JSON.stringify([spelling, body, mark]));
    if ([OPERATORS, EXPRESSIONS, ARROWS, RELATIONS].includes(type)) {
      assert.equal(mark.type, 'operator', spelling);
    }
    const selected = matchesAt(doc, start).map(r => source.slice(r.from, r.to));
    if (type === FUNCTIONS) assert.deepEqual(selected, [], spelling);
    if (!Array.isArray(symbol)) continue;
    // The full vocabulary fixture supplies x then y for positional slots,
    // a real lower and upper limit for bounds, and simple examples for scripts.
    const expected = symbol.includes(TO_OF_GROUP) ? ['i=1', 'n']
      : spelling === '^' ? ['x', '2'] : spelling === '_' ? ['x', 'i']
      : symbol.filter(slot => typeof slot === 'number').map(slot => ['x', 'y'][slot]);
    assert.deepEqual(selected, expected, spelling);
  }
});
