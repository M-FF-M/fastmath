const test = require('node:test');
const assert = require('node:assert/strict');
const { parseDocument } = require('../dist/document/document');
const { highlights } = require('../dist/extension/highlighting');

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
    ['sum', 'function'], ['i', 'variable'], ['=', 'operator'], ['1', 'number'],
    ['to', 'keyword'], ['n', 'variable'], ['of', 'keyword'], ['hat', 'function'],
    ['x', 'variable'], ['to', 'variable'], ['+', 'operator'], ['of', 'variable'],
  ]);
});

test('qualifiers, invisible brackets, escapes, TeX and multiline strings have exact ranges', () => {
  const source = '> $$\r\n> (l|x r|) + \\foo §* "a\r\n> b"\r\n> $$';
  assert.deepEqual(tokens(source).map(([v]) => v), ['(', 'l', '|', 'x', 'r', '|', ')', '+', '\\foo', '§', '*', '"a', 'b"']);
  assert.deepEqual(tokens('  sqrt [x+1]').map(([v]) => v), ['sqrt', '[', 'x', '+', '1', ']']);
  assert.deepEqual(tokens('~~~\n$x$\n~~~'), []);
});
