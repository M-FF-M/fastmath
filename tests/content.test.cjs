const test = require('node:test');
const assert = require('node:assert/strict');
const { parseDocument } = require('../dist/document/document');
const { contentBlocks } = require('../dist/document/content');
const render = source => contentBlocks(parseDocument(source)).map(b => b.body);

test('headings, emphasis, entities and code become text and known elements', () => {
  const [title, body, code] = render('# Hi *there* ##\n\n**A** &amp; `$x$`  \nnext\n\n~~~\n<b>x</b>\n~~~');
  assert.deepEqual(title, {tag:'h1', children:['Hi ', {tag:'em', children:['there']}]});
  assert.deepEqual(body.children.map(x => x.tag || x), ['strong',' ','&',' ','code','br','next']);
  assert.deepEqual(code.children[0].children, ['<b>x</b>']);
  assert.equal(render('<script>alert(1)</script>')[0], '<script>alert(1)</script>');
});

test('links resolve references, unsafe destinations stay inert and whitespace separates words', () => {
  const [p] = render('[label][id] [missing] [go](javascript:bad) For   x   now.\n\n[id]: https://example.com');
  assert.equal(p.children[0].href, 'https://example.com');
  assert.ok(p.children.includes('[missing]'));
  const label = render('[a $x$][unknown]')[0].children;
  assert.equal(label.map(item => item.latex ?? item).join(''), '[a x][unknown]');
  assert.ok(p.children.includes('go'));
  assert.equal(p.children.map(c => typeof c === 'string' ? c : c.tag).join(''), 'a [missing] go For math now.');
});

test('lists and tables retain numbering, nested math, alignment and empty cells', () => {
  const [list, quote, table] = render('3. x\n   - $y$\n\n> ![alt](https://img)\n\n|A|B|\n|:--|--:|\n| |$x |-> y$|');
  assert.equal(list.start, 3);
  assert.equal(list.children[0].children[1].tag, 'ul');
  assert.deepEqual(quote.children[0].children, ['alt']);
  const [empty, value] = table.children[1].children[0].children;
  assert.deepEqual(empty.children, []);
  assert.equal(value.align, 'right');
  assert.equal(value.children[0].latex, 'x\\mapsto y');
});
